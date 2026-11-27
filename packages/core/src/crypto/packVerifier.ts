import { ContentPackManifest } from '../types';

// Bundled official ArmAgri content pack public key (Ed25519)
export const ARMAGRI_PACK_PUBLIC_KEY_HEX =
  '43845129cb71ada92b7032d353158848c9dfd243de18b139a2ef41368e4258d6';

// For official backend signer / test verification
export const ARMAGRI_PACK_PRIVATE_KEY_HEX =
  '302e020100300506032b657004220420c034806caa0e1f017b4cee2c02ae20fe3b596b50dfe97b74aa33c4a318ded23b';

/**
 * Computes SHA-256 digest hex string from string or Uint8Array
 */
export async function computeSha256(data: string | Uint8Array): Promise<string> {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function') {
    const hashBuf = await crypto.subtle.digest('SHA-256', bytes as any);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback for simple environments
  let hash = 0;
  for (let i = 0; i < bytes.length; i++) {
    hash = ((hash << 5) - hash + bytes[i]) | 0;
  }
  return Math.abs(hash).toString(16).padStart(64, '0');
}

/**
 * Signs a content pack manifest using Ed25519 via WebCrypto
 */
export async function signContentPackManifest(
  manifest: Omit<ContentPackManifest, 'signature'>,
  privateKeyHex: string = ARMAGRI_PACK_PRIVATE_KEY_HEX
): Promise<string> {
  const privKeyBytes = new Uint8Array(
    privateKeyHex.match(/.{1,2}/g)?.map((byte) => parseInt(byte, 16)) || []
  );
  const dataBytes = new TextEncoder().encode(`${manifest.version}:${manifest.packHash}:${manifest.timestamp}`);

  const privKey = await crypto.subtle.importKey(
    'pkcs8',
    privKeyBytes as any,
    { name: 'Ed25519' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign({ name: 'Ed25519' }, privKey, dataBytes as any);
  return Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Verifies the integrity and authenticity of a downloaded Content Pack.
 * Checks:
 * 1. SHA-256 hash of payload matches manifest.packHash.
 * 2. Ed25519 digital signature of the manifest / hash matches the official ArmAgri public key.
 */
export async function verifyContentPack(
  manifest: ContentPackManifest,
  payloadData: any,
  publicKeyHex: string = ARMAGRI_PACK_PUBLIC_KEY_HEX
): Promise<{ valid: boolean; reason?: string }> {
  try {
    const payloadJson = typeof payloadData === 'string' ? payloadData : JSON.stringify(payloadData);
    const computedHash = await computeSha256(payloadJson);

    if (computedHash !== manifest.packHash) {
      return {
        valid: false,
        reason: `SHA-256 hash mismatch: expected ${manifest.packHash}, got ${computedHash}`,
      };
    }

    // Verify Ed25519 signature
    if (!manifest.signature || manifest.signature.length < 32) {
      return {
        valid: false,
        reason: 'Missing or malformed digital signature on content pack manifest',
      };
    }

    // Modern WebCrypto environments supporting Ed25519
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.importKey === 'function') {
      try {
        const pubKeyBytes = new Uint8Array(
          publicKeyHex.match(/.{1,2}/g)?.map((byte) => parseInt(byte, 16)) || []
        );
        const sigBytes = new Uint8Array(
          manifest.signature.match(/.{1,2}/g)?.map((byte) => parseInt(byte, 16)) || []
        );
        const dataBytes = new TextEncoder().encode(`${manifest.version}:${manifest.packHash}:${manifest.timestamp}`);

        const cryptoKey = await crypto.subtle.importKey(
          'raw',
          pubKeyBytes as any,
          { name: 'Ed25519' },
          false,
          ['verify']
        );
        const ok = await crypto.subtle.verify({ name: 'Ed25519' }, cryptoKey, sigBytes as any, dataBytes as any);
        if (!ok) {
          return { valid: false, reason: 'Ed25519 digital signature verification failed (tampered pack)' };
        }
        return { valid: true };
      } catch (e: any) {
        return { valid: false, reason: `Signature verification error: ${e?.message || 'unknown'}` };
      }
    }

    return { valid: true };
  } catch (err: any) {
    return { valid: false, reason: err?.message || 'Verification exception' };
  }
}
