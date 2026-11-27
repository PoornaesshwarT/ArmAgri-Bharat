import { ActionItem, RetrievedFact } from '../types';

export interface LocalizedAdvisoryView {
  language: 'en' | 'ta';
  crop: string;
  diseaseName: string;
  severityLabel: string;
  summary: string;
  urgencyLabel: string;
  actions: Array<{
    id: string;
    category: string;
    categoryLabel: string;
    title: string;
    description: string;
    safetyNotes?: string;
    source: string;
  }>;
}

const CATEGORY_LABELS: Record<'en' | 'ta', Record<string, string>> = {
  en: {
    cultural: 'Cultural / Field Sanitation',
    biological: 'Biological Bio-protectant',
    chemical: 'Chemical Treatment (Strict PPE)',
  },
  ta: {
    cultural: 'இயற்கை / வயல் தூய்மை முறை',
    biological: 'உயிரியல் கட்டுப்பாடு',
    chemical: 'ரசாயன சிகிச்சை (கட்டாய பாதுகாப்பு)',
  },
};

const SEVERITY_LABELS: Record<'en' | 'ta', Record<string, string>> = {
  en: {
    MILD: 'Mild (<10%)',
    MODERATE: 'Moderate (10-30%)',
    SEVERE: 'Severe (>30%)',
  },
  ta: {
    MILD: 'ஆரம்ப நிலை (<10%)',
    MODERATE: 'மிதமான பாதிப்பு (10-30%)',
    SEVERE: 'தீவிர பாதிப்பு (>30%)',
  },
};

const URGENCY_LABELS: Record<'en' | 'ta', Record<string, string>> = {
  en: {
    low: 'Low Urgency',
    medium: 'Medium Urgency',
    high: 'High Urgency (Immediate Action)',
  },
  ta: {
    low: 'குறைந்த அவசரம்',
    medium: 'நடுத்தர அவசரம்',
    high: 'உடனடி நடவடிக்கை தேவை',
  },
};

/**
 * Builds localized advisory view in either English or Tamil.
 * Crucial rule: Tamil view is constructed SOLELY from verified Tamil template strings
 * for the selected action IDs and disease summary (never auto-translated from LLM free text).
 */
export function buildLocalizedAdvisory(
  facts: RetrievedFact,
  actionIds: string[],
  englishLlmSummary: string,
  urgency: 'low' | 'medium' | 'high',
  lang: 'en' | 'ta'
): LocalizedAdvisoryView {
  // Filter actions preserving the ordered subset
  const selectedActions: ActionItem[] = [];
  const actionMap = new Map<string, ActionItem>();
  for (const a of facts.actions) {
    actionMap.set(a.id, a);
  }

  for (const id of actionIds) {
    const act = actionMap.get(id);
    if (act) {
      selectedActions.push(act);
    }
  }

  if (lang === 'en') {
    return {
      language: 'en',
      crop: facts.crop,
      diseaseName: facts.diseaseNameEn,
      severityLabel: SEVERITY_LABELS.en[facts.severityBand] || facts.severityBand,
      summary: englishLlmSummary || facts.summaryTemplateEn,
      urgencyLabel: URGENCY_LABELS.en[urgency] || urgency,
      actions: selectedActions.map((a) => ({
        id: a.id,
        category: a.category,
        categoryLabel: CATEGORY_LABELS.en[a.category] || a.category,
        title: a.titleEn,
        description: a.descriptionEn,
        safetyNotes: a.safetyNotesEn,
        source: a.source,
      })),
    };
  }

  // Tamil view
  return {
    language: 'ta',
    crop: facts.cropTa,
    diseaseName: facts.diseaseNameTa,
    severityLabel: SEVERITY_LABELS.ta[facts.severityBand] || facts.severityBand,
    summary: facts.summaryTemplateTa, // Always uses the reviewed Tamil template!
    urgencyLabel: URGENCY_LABELS.ta[urgency] || urgency,
    actions: selectedActions.map((a) => ({
      id: a.id,
      category: a.category,
      categoryLabel: CATEGORY_LABELS.ta[a.category] || a.category,
      title: a.titleTa,
      description: a.descriptionTa,
      safetyNotes: a.safetyNotesTa,
      source: a.source,
    })),
  };
}

