import { describe, it, expect } from 'vitest';
import {
  detectCapabilities,
  OFFICIAL_GOV_SCHEMES,
  TN_KVK_DIRECTORY,
  verifyContentPack,
  signContentPackManifest,
  computeSha256,
  ContentPackManifest,
} from '../src';

describe('Product Core Modules', () => {
  it('detects hardware capabilities gracefully with default fallback values', async () => {
    const caps = await detectCapabilities();
    expect(caps).toBeDefined();
    expect(caps.cores).toBeGreaterThanOrEqual(1);
    expect(caps.memoryGb).toBeGreaterThanOrEqual(1);
    expect(['Lite', 'Standard', 'Plus']).toContain(caps.tier);
    expect(caps.recommendedThreads).toBeGreaterThanOrEqual(1);
  });

  it('provides verified official government schemes with helplines and sources', () => {
    expect(OFFICIAL_GOV_SCHEMES.length).toBeGreaterThanOrEqual(5);
    const ids = OFFICIAL_GOV_SCHEMES.map((s) => s.id);
    expect(ids).toContain('pm-kisan');
    expect(ids).toContain('pmfby');
    expect(ids).toContain('soil-health-card');
    expect(ids).toContain('kcc');
    expect(ids).toContain('tn-uzhavan');

    for (const scheme of OFFICIAL_GOV_SCHEMES) {
      expect(scheme.nameEn).toBeTruthy();
      expect(scheme.nameTa).toBeTruthy();
      expect(scheme.helpline).toBeTruthy();
      expect(scheme.officialUrl).toMatch(/^https?:\/\//);
      expect(scheme.sourceUrl).toMatch(/^https?:\/\//);
      expect(scheme.eligibilityEn.length).toBeGreaterThan(0);
      expect(scheme.eligibilityTa.length).toBeGreaterThan(0);
    }
  });

  it('provides verified ICAR / TNAU KVK directory for Tamil Nadu districts', () => {
    expect(TN_KVK_DIRECTORY.length).toBeGreaterThanOrEqual(10);
    const districts = TN_KVK_DIRECTORY.map((k) => k.district);
    expect(districts).toContain('Coimbatore');
    expect(districts).toContain('Madurai');
    expect(districts).toContain('Thanjavur');

    for (const kvk of TN_KVK_DIRECTORY) {
      expect(kvk.district).toBeTruthy();
      expect(kvk.districtTa).toBeTruthy();
      expect(kvk.phone).toBeTruthy();
      expect(kvk.sourceUrl).toBeTruthy();
    }
  });

  it('verifies content pack hash and Ed25519 signature, and rejects tampered content', async () => {
    const payload = { crop: 'rice', facts: ['rice blast control with tricyclazole'] };
    const payloadJson = JSON.stringify(payload);
    const validHash = await computeSha256(payloadJson);

    const baseManifest = {
      version: '1.0.0',
      timestamp: 1700000000000,
      crops: ['rice'],
      schemesVersion: '2026.11',
      packHash: validHash,
      source: 'TNAU-Official',
    };

    const signature = await signContentPackManifest(baseManifest);
    const manifest: ContentPackManifest = {
      ...baseManifest,
      signature,
    };

    // Valid check
    const validRes = await verifyContentPack(manifest, payload);
    expect(validRes.valid).toBe(true);

    // Tampered payload (hash mismatch)
    const tamperedPayload = { crop: 'rice', facts: ['tampered fake data'] };
    const tamperedRes = await verifyContentPack(manifest, tamperedPayload);
    expect(tamperedRes.valid).toBe(false);
    expect(tamperedRes.reason).toContain('hash mismatch');

    // Tampered signature
    const badSigManifest: ContentPackManifest = {
      ...manifest,
      signature: '0'.repeat(128),
    };
    const badSigRes = await verifyContentPack(badSigManifest, payload);
    expect(badSigRes.valid).toBe(false);
    expect(badSigRes.reason).toContain('verification failed');
  });
});
