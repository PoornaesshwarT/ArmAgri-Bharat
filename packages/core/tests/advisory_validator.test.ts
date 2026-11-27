import { describe, it, expect } from 'vitest';
import {
  validateLlmOutput,
  buildLlmPrompt,
  createFallbackAdvisory,
  runAdvisoryPipeline,
} from '../src/validator/advisoryValidator';
import { retrieveKnowledge } from '../src/kb/retriever';
import { LlmEngine } from '../src/engines';

describe('Advisory Validator Module', () => {
  const riceBlastFacts = retrieveKnowledge('RICE_BLAST', 'MODERATE')!;

  it('retrieves valid facts for Rice Blast Moderate', () => {
    expect(riceBlastFacts).toBeDefined();
    expect(riceBlastFacts.actions.length).toBeGreaterThan(0);
    expect(riceBlastFacts.allowedChemicals).toContain('copper');
  });

  it('accepts perfectly formatted, valid JSON within whitelist', () => {
    const validJson = JSON.stringify({
      summary: 'Moderate Rice Blast detected. Apply recommended copper protective spray and avoid excess urea.',
      action_ids: ['CULTURAL_AVOID_EXCESS_NITROGEN', 'BIO_PSEUDOMONAS_SPRAY'],
      urgency: 'medium',
    });

    const report = validateLlmOutput(validJson, riceBlastFacts);
    expect(report.isValid).toBe(true);
    expect(report.errors.length).toBe(0);
    expect(report.parsedData?.action_ids.length).toBe(2);
  });

  it('extracts JSON surrounded by markdown codeblocks', () => {
    const wrappedJson = `\`\`\`json
{
  "summary": "Moderate Rice Blast detected. Follow field sanitation rules.",
  "action_ids": ["BIO_PSEUDOMONAS_SPRAY"],
  "urgency": "medium"
}
\`\`\``;

    const report = validateLlmOutput(wrappedJson, riceBlastFacts);
    expect(report.isValid).toBe(true);
  });

  it('rejects hallucinated action_ids not in retrieved facts', () => {
    const invalidActionJson = JSON.stringify({
      summary: 'Moderate Rice Blast detected on crop.',
      action_ids: ['HALLUCINATED_ACTION_DOES_NOT_EXIST', 'BIO_PSEUDOMONAS_SPRAY'],
      urgency: 'medium',
    });

    const report = validateLlmOutput(invalidActionJson, riceBlastFacts);
    expect(report.isValid).toBe(false);
    expect(report.errors.some((e) => e.includes('Hallucinated action_id'))).toBe(true);
  });

  it('rejects unapproved hazardous chemicals in summary', () => {
    const dangerousChemicalJson = JSON.stringify({
      summary: 'Moderate Rice Blast detected. Spray with glyphosate and monocrotophos immediately.',
      action_ids: ['BIO_PSEUDOMONAS_SPRAY'],
      urgency: 'high',
    });

    const report = validateLlmOutput(dangerousChemicalJson, riceBlastFacts);
    expect(report.isValid).toBe(false);
    expect(report.errors.some((e) => e.includes('Unauthorized sensitive chemical'))).toBe(true);
  });

  it('rejects non-JSON or broken text', () => {
    const garbageText = 'Sure! Here is the advice: spray copper and avoid nitrogen.';
    const report = validateLlmOutput(garbageText, riceBlastFacts);
    expect(report.isValid).toBe(false);
  });

  it('creates deterministic fallback advisory on failure', () => {
    const fallback = createFallbackAdvisory(riceBlastFacts);
    expect(fallback.isFallback).toBe(true);
    expect(fallback.validationPassed).toBe(true);
    expect(fallback.summary).toContain('Moderate Rice Blast');
    expect(fallback.actionIds.length).toBe(riceBlastFacts.actions.length);
  });

  it('runs retry and uses fallback if LLM repeatedly outputs invalid format', async () => {
    let callCount = 0;
    const mockLlm: LlmEngine = {
      init: async () => {},
      isReady: () => true,
      getModelName: () => 'mock-llama',
      generate: async () => {
        callCount++;
        return 'Invalid response without JSON format';
      },
    };

    const res = await runAdvisoryPipeline(mockLlm, riceBlastFacts);
    expect(callCount).toBe(2); // Initial attempt + 1 retry
    expect(res.isFallback).toBe(true);
    expect(res.validationPassed).toBe(true);
    expect(res.summary).toBe(riceBlastFacts.summaryTemplateEn);
  });
});

