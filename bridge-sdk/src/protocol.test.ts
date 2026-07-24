import { describe, expect, it } from 'vitest';

import {
  buildPairingURI,
  decryptFrame,
  encryptFrame,
  exportSessionKey,
  generateSessionKey,
  importSessionKey,
  parseControlFrame,
} from './protocol.js';

describe('protocol crypto', () => {
  it('round-trips a request through encrypt/decrypt', async () => {
    const key = await generateSessionKey();
    const frame = await encryptFrame(key, { id: 7, method: 'personal_sign', params: ['0xdead', '0xbeef'] });
    expect(frame).not.toContain('personal_sign');
    const decrypted = await decryptFrame(key, frame);
    expect(decrypted).toEqual({ id: 7, method: 'personal_sign', params: ['0xdead', '0xbeef'] });
  });

  it('exported key can be re-imported (QR handoff)', async () => {
    const key = await generateSessionKey();
    const imported = await importSessionKey(await exportSessionKey(key));
    const frame = await encryptFrame(key, { id: 1, result: 'ok' });
    expect(await decryptFrame(imported, frame)).toEqual({ id: 1, result: 'ok' });
  });

  it('rejects tampered ciphertext', async () => {
    const key = await generateSessionKey();
    const frame = await encryptFrame(key, { id: 1, result: 'ok' });
    const bytes = Uint8Array.from(atob(frame), (c) => c.charCodeAt(0));
    bytes[bytes.length - 1] ^= 0xff;
    const tampered = btoa(String.fromCharCode(...bytes));
    await expect(decryptFrame(key, tampered)).rejects.toThrow();
  });

  it('rejects frames encrypted with another key', async () => {
    const frame = await encryptFrame(await generateSessionKey(), { id: 1, result: 'ok' });
    await expect(decryptFrame(await generateSessionKey(), frame)).rejects.toThrow();
  });
});

describe('control frames and pairing URI', () => {
  it('recognizes bridge control frames only', () => {
    expect(parseControlFrame('{"bridge":"peer_joined"}')).toEqual({ bridge: 'peer_joined' });
    expect(parseControlFrame('{"bridge":"peer_joined","dapp":{"origin":"https://app.synbo.io","verified":true}}')).toEqual({ bridge: 'peer_joined' });
    expect(parseControlFrame('{"bridge":"made_up"}')).toBeNull();
    expect(parseControlFrame('{"bridge":"error","code":"PEER_OFFLINE"}')).toEqual({ bridge: 'error', code: 'PEER_OFFLINE' });
    expect(parseControlFrame('AAAA')).toBeNull();
    expect(parseControlFrame('{"id":1,"result":"x"}')).toBeNull();
  });

  it('builds the deep link with sid and key', () => {
    expect(buildPairingURI('abc123', 'k-_ey')).toBe('synbo://bridge?sid=abc123&key=k-_ey');
  });
});
