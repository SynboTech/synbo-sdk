import { describe, expect, it } from 'vitest';
import {
  SYNBO_WALLET,
  buildBridgeLaunchUrl,
  buildWalletConnectDeepLink,
  getSynboWalletMeta,
} from './walletMeta.js';

describe('walletMeta', () => {
  it('exposes SynboWallet brand metadata with a PNG data-URI icon', () => {
    const meta = getSynboWalletMeta();
    expect(meta).toBe(SYNBO_WALLET);
    expect(meta.name).toBe('SynboWallet');
    expect(meta.scheme).toBe('synbowallet');
    expect(meta.icon.startsWith('data:image/png;base64,')).toBe(true);
    expect(meta.icons.mark128).toBe('assets/synbo-mark-128.png');
  });

  it('builds WalletConnect deep links', () => {
    const wc = 'wc:abc@2?symKey=1';
    expect(buildWalletConnectDeepLink(wc)).toBe(
      `synbowallet://wc?uri=${encodeURIComponent(wc)}`,
    );
    expect(buildWalletConnectDeepLink(wc, { universal: true })).toBe(
      `https://link.synbo.club/wc?uri=${encodeURIComponent(wc)}`,
    );
  });

  it('maps bridge pairing URIs to Universal Links', () => {
    const pairing = 'synbo://bridge?sid=abc&key=dGVzdA';
    expect(buildBridgeLaunchUrl(pairing)).toBe(pairing);
    expect(buildBridgeLaunchUrl(pairing, { universal: true })).toBe(
      'https://link.synbo.club/bridge?sid=abc&key=dGVzdA',
    );
  });
});
