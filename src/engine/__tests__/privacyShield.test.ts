import {
  createAnonymizedToken,
  generateSaltHex,
  hashWithSaltAndPepper,
  scrubPersonalIdentifiers,
  verifySaltedPepperedDigest,
} from '../privacyShield';

describe('Salt & Pepper Privacy Shield', () => {
  const testPepper = 'test-ephemeral-pepper-material-64bits-plus';

  it('produces distinct digests with unique random salts for identical input', async () => {
    const a = await hashWithSaltAndPepper('creator-identity-record', testPepper);
    const b = await hashWithSaltAndPepper('creator-identity-record', testPepper);

    expect(a.saltHex).not.toBe(b.saltHex);
    expect(a.digestHex).not.toBe(b.digestHex);
    expect(a.algorithm).toBe('HMAC-SHA256-SALT-PEPPER');
  });

  it('verifies matching pepper & input and rejects altered input or wrong pepper', async () => {
    const salt = generateSaltHex(16);
    const record = await hashWithSaltAndPepper('publisher-attestation', testPepper, salt);

    expect(await verifySaltedPepperedDigest('publisher-attestation', testPepper, record)).toBe(true);
    expect(await verifySaltedPepperedDigest('tampered-input', testPepper, record)).toBe(false);
    expect(await verifySaltedPepperedDigest('publisher-attestation', 'wrong-pepper-key', record)).toBe(false);
  });

  it('creates anonymized tokens without leaking raw identifiers', async () => {
    const token = await createAnonymizedToken('sensitive-identifier-value', testPepper);
    expect(token.startsWith('eld_')).toBe(true);
    expect(token).not.toContain('sensitive');
    expect(token.length).toBeGreaterThan(20);
  });

  it('scrubs plaintext email strings safely', () => {
    const dirty = 'Contact: owner.name@example.com or second@gmail.com';
    const clean = scrubPersonalIdentifiers(dirty);
    expect(clean).not.toContain('@');
    expect(clean).toContain('[PRIVACY-SHIELDED-SUPPORT]');
  });
});
