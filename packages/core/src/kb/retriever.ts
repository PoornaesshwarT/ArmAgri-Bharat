import { ActionItem, DiseaseInfo, RetrievedFact, SeverityBand } from '../types';

import actionsData from './data/actions.json';
import diseasesData from './data/diseases.json';
import cropsData from './data/crops.json';

export const CROPS_CATALOG = cropsData.crops;

const actionsList: ActionItem[] = actionsData.actions as ActionItem[];
const diseasesList: DiseaseInfo[] = diseasesData.diseases as DiseaseInfo[];

const actionsMap = new Map<string, ActionItem>();
for (const act of actionsList) {
  actionsMap.set(act.id, act);
}

const diseasesMap = new Map<string, DiseaseInfo>();
for (const dis of diseasesList) {
  diseasesMap.set(dis.id, dis);
}

// Extracted chemical terms whitelist for validator
const KNOWN_CHEMICAL_WHITELIST: Record<string, string[]> = {
  RICE_BLAST: ['tricyclazole', 'copper', 'copper oxychloride', 'pseudomonas', 'pseudomonas fluorescens', 'urea', 'nitrogen', 'potassium', 'potash'],
  RICE_BROWN_SPOT: ['mancozeb', 'copper', 'copper oxychloride', 'pseudomonas', 'pseudomonas fluorescens'],
  TOMATO_EARLY_BLIGHT: ['mancozeb', 'copper', 'copper oxychloride', 'trichoderma', 'trichoderma harzianum', 'pseudomonas'],
  TOMATO_LATE_BLIGHT: ['copper', 'copper oxychloride', 'mancozeb'],
  TOMATO_LEAF_CURL: ['neem', 'neem oil', 'nske', 'neem seed kernel extract', 'soap'],
  POTATO_EARLY_BLIGHT: ['copper', 'copper oxychloride', 'mancozeb', 'trichoderma'],
  POTATO_LATE_BLIGHT: ['copper', 'copper oxychloride', 'mancozeb'],
  HEALTHY_LEAF: ['pseudomonas', 'water', 'fertilizer'],
  OUT_OF_SCOPE: [],
};

const ACTION_CHEMICAL_MAP: Record<string, string[]> = {
  BIO_PSEUDOMONAS_SPRAY: ['pseudomonas', 'pseudomonas fluorescens'],
  BIO_TRICHODERMA_SOIL: ['trichoderma', 'trichoderma harzianum', 'trichoderma viride'],
  BIO_NEEM_OIL_SPRAY: ['neem', 'neem oil', 'nske', 'neem seed kernel extract', 'soap'],
  BIO_BACILLUS_SUBTILIS: ['bacillus', 'bacillus subtilis'],
  BIO_BEAUVERIA_BASSIANA: ['beauveria', 'beauveria bassiana'],
  BIO_VERTICILLIUM_LECANI: ['lecanicillium', 'verticillium', 'verticillium lecanii'],
  CHEM_COPPER_OXYCHLORIDE: ['copper', 'copper oxychloride'],
  CHEM_TRICYCLAZOLE: ['tricyclazole'],
  CHEM_MANCOZEB_SPRAY: ['mancozeb'],
  CHEM_CARBENDAZIM_SPRAY: ['carbendazim'],
  CHEM_PROPICONAZOLE_SPRAY: ['propiconazole'],
  CHEM_HEXACONAZOLE_SPRAY: ['hexaconazole'],
  CHEM_STREPTOCYCLINE_COPPER: ['streptocycline', 'streptomycin', 'copper', 'copper oxychloride'],
  CHEM_IMIDACLOPRID_SPRAY: ['imidacloprid'],
  CHEM_CHLORANTRANILIPROLE: ['chlorantraniliprole'],
  CHEM_SULPHUR_WETTABLE: ['sulphur', 'wettable sulphur', 'sulfur'],
  CHEM_BORDEAUX_MIXTURE_1_PERCENT: ['bordeaux', 'bordeaux mixture', 'copper sulphate', 'quicklime'],
  CHEM_DIMETHOATE_SPRAY: ['dimethoate'],
  CULTURAL_AVOID_EXCESS_NITROGEN: ['urea', 'nitrogen', 'potassium', 'potash'],
  CULTURAL_BALANCED_POTASH: ['potash', 'potassium', 'muriate of potash', 'zinc'],
};

/**
 * Deterministic RAG retriever. Exact key lookup on disease ID and severity band.
 */
export function retrieveKnowledge(
  diseaseId: string,
  severityBand: SeverityBand
): RetrievedFact | null {
  const disease = diseasesMap.get(diseaseId);
  if (!disease) {
    return null;
  }

  const actionIds = disease.severityBands[severityBand] || [];
  const actions: ActionItem[] = [];

  for (const id of actionIds) {
    const act = actionsMap.get(id);
    if (act) {
      actions.push(act);
    }
  }

  const summaryTemplateEn =
    disease.summaryTemplatesEn[severityBand] ||
    `${disease.nameEn} detected at ${severityBand.toLowerCase()} severity. Follow recommended agricultural actions.`;

  const summaryTemplateTa =
    disease.summaryTemplatesTa[severityBand] ||
    `${disease.nameTa} (${disease.cropTa}) கண்டறியப்பட்டுள்ளது. பரிந்துரைக்கப்பட்ட விவசாய வழிமுறைகளைப் பின்பற்றவும்.`;

  const baseChemicals = KNOWN_CHEMICAL_WHITELIST[diseaseId] || [];
  const actionChemicals: string[] = [];
  for (const act of actions) {
    const list = ACTION_CHEMICAL_MAP[act.id];
    if (list) {
      actionChemicals.push(...list);
    }
  }
  const allowedChemicals = Array.from(new Set([...baseChemicals, ...actionChemicals]));

  return {
    crop: disease.crop,
    cropTa: disease.cropTa,
    diseaseId: disease.id,
    diseaseNameEn: disease.nameEn,
    diseaseNameTa: disease.nameTa,
    severityBand,
    descriptionEn: disease.descriptionEn,
    descriptionTa: disease.descriptionTa,
    symptomsEn: disease.symptomsEn,
    symptomsTa: disease.symptomsTa,
    actions,
    summaryTemplateEn,
    summaryTemplateTa,
    sources: disease.sources,
    allowedChemicals,
  };
}

/**
 * Helper to get all diseases.
 */
export function getAllDiseases(): DiseaseInfo[] {
  return diseasesList;
}

/**
 * Helper to get all diseases for a specific crop.
 */
export function getDiseasesForCrop(cropNameOrId: string): DiseaseInfo[] {
  if (!cropNameOrId) return diseasesList;
  const norm = cropNameOrId.toLowerCase().trim().replace(/_/g, ' ');
  return diseasesList.filter((d) => {
    const cNorm = d.crop.toLowerCase().trim();
    return (
      cNorm === norm ||
      cNorm.includes(norm) ||
      norm.includes(cNorm) ||
      d.id.toLowerCase().startsWith(cropNameOrId.toLowerCase().replace(/[- ]/g, '_'))
    );
  });
}

/**
 * Helper to get all actions.
 */
export function getAllActions(): ActionItem[] {
  return actionsList;
}
