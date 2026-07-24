import { describe, expect, it } from 'vitest';
import { buildOpenInWalletUrl, isSynboWalletInjected } from './detect.js';

describe('detect', () => {
  it('detects SynboWallet injected provider', () => {
    expect(isSynboWalletInjected({ isSynboWallet: true })).toBe(true);
    expect(isSynboWalletInjected({ isSynboWallet: false })).toBe(false);
    expect(isSynboWalletInjected(undefined)).toBe(false);
  });

  it('builds open-in-wallet deep links', () => {
    const url = 'https://app.example.com/swap';
    expect(buildOpenInWalletUrl(url)).toBe(
      `synbowallet://open?url=${encodeURIComponent(url)}`,
    );
    expect(buildOpenInWalletUrl(url, { universal: true })).toBe(
      `https://bridge.synbo.ai/open#url=${encodeURIComponent(url)}`,
    );
  });
});
