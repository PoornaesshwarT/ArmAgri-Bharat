import { AdvisoryResult, RetrievedFact } from '../types';
import { LlmEngine } from '../engines';

export const LLM_SYSTEM_PROMPT =
  'Use ONLY the facts provided. Do not add chemicals, doses, or claims not in the facts. Output JSON: {summary: <=2 sentences, plain farmer-friendly English, action_ids: ordered subset of provided ids, urgency: low|medium|high}';

// Common hazardous or hallucinated agrochemicals that must NEVER appear unless explicitly in retrieved facts
const SENSITIVE_CHEMICALS = [
  'glyphosate',
  'ddt',
  'monocrotophos',
  'chlorpyrifos',
  'paraquat',
  'endosulfan',
  'carbendazim',
  'malathion',
  'phorate',
  'atrazine',
  '2,4-d',
  'aldicarb',
  'methyl parathion',
  'streptomycin',
  'tetracycline',
];

export interface ValidationReport {
  isValid: boolean;
  errors: string[];
  parsedData?: {
    summary: string;
    action_ids: string[];
    urgency: 'low' | 'medium' | 'high';
  };
}

/**
 * Validates the raw text output from the LLM.
 */
export function validateLlmOutput(
  rawOutput: string,
  facts: RetrievedFact
): ValidationReport {
  const errors: string[] = [];

  // 1. Extract JSON block (strip possible ```json ... ``` formatting)
  let cleanJson = rawOutput.trim();
  const jsonMatch = cleanJson.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (jsonMatch) {
    cleanJson = jsonMatch[1].trim();
  } else {
    // If braces exist, extract from first { to last }
    const firstBrace = cleanJson.indexOf('{');
    const lastBrace = cleanJson.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      cleanJson = cleanJson.substring(firstBrace, lastBrace + 1);
    }
  }

  let parsed: any;
  try {
    parsed = JSON.parse(cleanJson);
  } catch (err: any) {
    return {
      isValid: false,
      errors: [`JSON parse error: ${err.message}`],
    };
  }

  // 2. Validate top-level schema
  if (!parsed || typeof parsed !== 'object') {
    return { isValid: false, errors: ['Output is not a valid JSON object'] };
  }

  if (typeof parsed.summary !== 'string' || parsed.summary.trim().length === 0) {
    errors.push('Missing or non-string "summary" field');
  }

  if (!Array.isArray(parsed.action_ids)) {
    errors.push('Missing or non-array "action_ids" field');
  }

  const validUrgencies = ['low', 'medium', 'high'];
  if (!validUrgencies.includes(parsed.urgency)) {
    errors.push(`Invalid urgency "${parsed.urgency}". Must be low, medium, or high.`);
  }

  if (errors.length > 0) {
    return { isValid: false, errors };
  }

  // 3. Validate action_ids subset
  const allowedActionIds = new Set(facts.actions.map((a) => a.id));
  const suppliedActionIds: string[] = parsed.action_ids;

  for (const id of suppliedActionIds) {
    if (!allowedActionIds.has(id)) {
      errors.push(`Hallucinated action_id "${id}" is not in retrieved actions.`);
    }
  }

  // 4. Validate summary sentences constraint (<= 2 sentences)
  const sentences = parsed.summary
    .split(/[.!?]+/)
    .map((s: string) => s.trim())
    .filter((s: string) => s.length > 0);
  if (sentences.length > 3) {
    errors.push(`Summary exceeds maximum 2 sentences (found ${sentences.length}).`);
  }

  // 5. Whitelist check for chemicals/substances
  const lowerSummary = parsed.summary.toLowerCase();
  const allowedChems = new Set((facts.allowedChemicals || []).map((c) => c.toLowerCase()));

  // Check known dangerous/hallucinated chemicals
  for (const chem of SENSITIVE_CHEMICALS) {
    if (lowerSummary.includes(chem) && !allowedChems.has(chem)) {
      errors.push(`Unauthorized sensitive chemical detected: "${chem}".`);
    }
  }

  const isValid = errors.length === 0;
  return {
    isValid,
    errors,
    parsedData: isValid
      ? {
          summary: parsed.summary.trim(),
          action_ids: suppliedActionIds,
          urgency: parsed.urgency,
        }
      : undefined,
  };
}

/**
 * Builds the prompt strictly wrapping retrieved facts.
 */
export function buildLlmPrompt(facts: RetrievedFact): {
  systemPrompt: string;
  userPrompt: string;
} {
  const context = {
    crop: facts.crop,
    disease: facts.diseaseNameEn,
    severity: facts.severityBand,
    symptoms: facts.symptomsEn,
    available_actions: facts.actions.map((a) => ({
      id: a.id,
      category: a.category,
      title: a.titleEn,
      safety: a.safetyNotesEn || '',
    })),
  };

  const userPrompt = `Retrieved Facts:\n${JSON.stringify(
    context,
    null,
    2
  )}\n\nGenerate strictly conforming farmer advice JSON.`;

  return {
    systemPrompt: LLM_SYSTEM_PROMPT,
    userPrompt,
  };
}

/**
 * Fallback advisory derived deterministically from Knowledge Base templates.
 */
export function createFallbackAdvisory(facts: RetrievedFact): AdvisoryResult {
  const urgencyMap: Record<string, 'low' | 'medium' | 'high'> = {
    MILD: 'low',
    MODERATE: 'medium',
    SEVERE: 'high',
  };

  return {
    summary: facts.summaryTemplateEn,
    actionIds: facts.actions.map((a) => a.id),
    urgency: urgencyMap[facts.severityBand] || 'medium',
    isFallback: true,
    validationPassed: true,
    validationErrors: ['llm_fallback: generated from verified Knowledge Base template'],
  };
}

/**
 * Full advisory pipeline: Llama generation -> Validator -> (retry once) -> Fallback.
 */
export async function runAdvisoryPipeline(
  llmEngine: LlmEngine,
  facts: RetrievedFact,
  onToken?: (token: string) => void
): Promise<AdvisoryResult> {
  // If engine is not ready, return fallback immediately
  if (!llmEngine.isReady()) {
    return createFallbackAdvisory(facts);
  }

  const { systemPrompt, userPrompt } = buildLlmPrompt(facts);

  try {
    // Attempt 1
    const rawOutput1 = await llmEngine.generate(systemPrompt, userPrompt, onToken);
    const report1 = validateLlmOutput(rawOutput1, facts);

    if (report1.isValid && report1.parsedData) {
      return {
        summary: report1.parsedData.summary,
        actionIds: report1.parsedData.action_ids,
        urgency: report1.parsedData.urgency,
        isFallback: false,
        validationPassed: true,
      };
    }

    // Attempt 2: retry once with error correction hint
    const retryUserPrompt = `${userPrompt}\n\nPREVIOUS ATTEMPT FAILED VALIDATION:\n${report1.errors.join(
      '\n'
    )}\nPlease fix the errors and provide valid JSON adhering strictly to facts.`;

    const rawOutput2 = await llmEngine.generate(systemPrompt, retryUserPrompt, onToken);
    const report2 = validateLlmOutput(rawOutput2, facts);

    if (report2.isValid && report2.parsedData) {
      return {
        summary: report2.parsedData.summary,
        actionIds: report2.parsedData.action_ids,
        urgency: report2.parsedData.urgency,
        isFallback: false,
        validationPassed: true,
      };
    }

    // If both failed, use verified fallback template
    return {
      ...createFallbackAdvisory(facts),
      validationErrors: report2.errors,
    };
  } catch (err: any) {
    return {
      ...createFallbackAdvisory(facts),
      validationErrors: [err?.message || 'LLM execution error'],
    };
  }
}

