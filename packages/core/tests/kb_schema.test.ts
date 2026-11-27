import { describe, it, expect } from 'vitest';
import cropsData from '../src/kb/data/crops.json';
import diseasesData from '../src/kb/data/diseases.json';
import actionsData from '../src/kb/data/actions.json';
import { getAllDiseases, getAllActions } from '../src/kb/retriever';

describe('Knowledge Base Schema and Integrity for 25 Crops', () => {
  const cropsList = cropsData.crops;
  const diseasesList = diseasesData.diseases;
  const actionsList = actionsData.actions;

  it('should contain all 25 crops in the crops catalog', () => {
    expect(cropsList).toHaveLength(25);
    const expectedCrops = [
      'rice', 'wheat', 'maize', 'sorghum', 'pigeon_pea',
      'groundnut', 'soybean', 'sugarcane', 'cotton', 'tomato',
      'potato', 'chilli', 'brinjal', 'cauliflower', 'radish',
      'bell_pepper', 'okra', 'onion', 'mango', 'banana',
      'apple', 'grape', 'citrus', 'coconut', 'strawberry'
    ];
    const cropIds = cropsList.map((c: any) => c.id);
    expect(cropIds).toEqual(expectedCrops);
  });

  it('should have at least 4 diseases for each of the 25 crops', () => {
    const diseasesByCrop = new Map<string, any[]>();
    for (const d of diseasesList) {
      const list = diseasesByCrop.get(d.crop) || [];
      list.push(d);
      diseasesByCrop.set(d.crop, list);
    }

    for (const crop of cropsList) {
      const cleanName = crop.nameEn.split('(')[0].trim();
      const diseases = diseasesByCrop.get(cleanName);
      expect(
        diseases,
        `Expected crop "${cleanName}" to have disease entries in KB`
      ).toBeDefined();
      expect(
        diseases!.length,
        `Expected crop "${cleanName}" to have >= 4 diseases, got ${diseases?.length}`
      ).toBeGreaterThanOrEqual(4);
    }
  });

  it('should ensure every disease has valid citations from TNAU, ICAR, FAO, or PlantwisePlus', () => {
    for (const d of diseasesList) {
      if (d.id === 'OUT_OF_SCOPE') continue;
      expect(d.sources, `Disease ${d.id} has no sources`).toBeDefined();
      expect(d.sources.length, `Disease ${d.id} must have >= 2 sources`).toBeGreaterThanOrEqual(2);

      const hasValidCitation = d.sources.some((src: string) =>
        /TNAU|ICAR|FAO|PlantwisePlus|CIMMYT|IRRI|ICRISAT/i.test(src)
      );
      expect(
        hasValidCitation,
        `Disease ${d.id} lacks official agricultural citation (TNAU/ICAR/FAO/etc): ${d.sources.join(', ')}`
      ).toBe(true);
    }
  });

  it('should ensure all Tamil strings are marked with reviewed: false', () => {
    for (const d of diseasesList) {
      expect(d.reviewed, `Disease ${d.id} must have reviewed: false`).toBe(false);
      expect(d.nameTa, `Disease ${d.id} missing nameTa`).toBeTruthy();
      expect(d.cropTa, `Disease ${d.id} missing cropTa`).toBeTruthy();
      expect(d.descriptionTa, `Disease ${d.id} missing descriptionTa`).toBeTruthy();
      expect(d.symptomsTa, `Disease ${d.id} missing symptomsTa`).toBeDefined();
      expect(d.symptomsTa.length).toBeGreaterThanOrEqual(3);
      expect(d.summaryTemplatesTa.MILD, `Disease ${d.id} missing MILD summaryTemplateTa`).toBeTruthy();
      expect(d.summaryTemplatesTa.MODERATE, `Disease ${d.id} missing MODERATE summaryTemplateTa`).toBeTruthy();
      expect(d.summaryTemplatesTa.SEVERE, `Disease ${d.id} missing SEVERE summaryTemplateTa`).toBeTruthy();
    }

    for (const a of actionsList) {
      expect(a.reviewed, `Action ${a.id} must have reviewed: false`).toBe(false);
      expect(a.titleTa, `Action ${a.id} missing titleTa`).toBeTruthy();
      expect(a.descriptionTa, `Action ${a.id} missing descriptionTa`).toBeTruthy();
    }
  });

  it('should ensure every action ID in severityBands exists in actions.json', () => {
    const validActionIds = new Set(actionsList.map((a: any) => a.id));

    for (const d of diseasesList) {
      const bands = ['MILD', 'MODERATE', 'SEVERE'] as const;
      for (const band of bands) {
        const actionIds = d.severityBands[band];
        expect(
          actionIds,
          `Disease ${d.id} missing severity band ${band}`
        ).toBeDefined();
        expect(
          actionIds.length,
          `Disease ${d.id} severity band ${band} must have at least 1 action`
        ).toBeGreaterThanOrEqual(1);

        for (const actId of actionIds) {
          expect(
            validActionIds.has(actId),
            `Disease ${d.id} references non-existent action ID "${actId}" in band ${band}`
          ).toBe(true);
        }
      }
    }
  });

  it('should verify retriever methods work correctly with expanded KB', () => {
    const allDiseases = getAllDiseases();
    expect(allDiseases.length).toBe(diseasesList.length);

    const allActions = getAllActions();
    expect(allActions.length).toBe(actionsList.length);
  });
});
