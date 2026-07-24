import { SYNBO_WALLET_LOGO_DATA_URI } from './walletLogoData.js';

/**
 * Static SynboWallet brand + deep-link metadata for third-party Connect UIs.
 * Logo PNGs also ship under package `assets/` (see README).
 */
export type SynboWalletMeta = {
  /** Stable wallet id for Connect lists. */
  id: string;
  /** Display name. */
  name: string;
  /** Short label for compact buttons. */
  shortName: string;
  /** Reverse-DNS style id (EIP-6963 style). */
  rdns: string;
  /** Android application id (production). */
  androidPackage: string;
  /** iOS URL scheme (primary). */
  scheme: string;
  /** Alternate pairing scheme used by Bridge QR (`synbo://bridge?...`). */
  bridgeScheme: string;
  /** Universal / App Link host. */
  universalLinkHost: string;
  /** Homepage for “get the app” fallbacks. */
  homepage: string;
  /** PNG data URI (128×128 mark) — safe for `<img src>` without bundler assets. */
  icon: string;
  /** Relative paths inside the published package (`assets/…`). */
  icons: {
    mark128: string;
    mark512: string;
    appIcon: string;
  };
  /** Brand accents for Connect button styling (optional). */
  brand: {
    primary: string;
    surface: string;
  };
  links: {
    native: string;
    universal: string;
  };
};

export const SYNBO_WALLET: SynboWalletMeta = {
  id: 'synbowallet',
  name: 'SynboWallet',
  shortName: 'Synbo',
  rdns: 'club.synbo.wallet',
  androidPackage: 'com.synbowallet',
  scheme: 'synbowallet',
  bridgeScheme: 'synbo',
  universalLinkHost: 'bridge.synbo.ai',
  homepage: 'https://synbo.club',
  icon: SYNBO_WALLET_LOGO_DATA_URI,
  icons: {
    mark128: 'assets/synbo-mark-128.png',
    mark512: 'assets/synbo-mark.png',
    appIcon: 'assets/synbo-app-icon.png',
  },
  brand: {
    primary: '#0F172A',
    surface: '#FFFFFF',
  },
  links: {
    native: 'synbowallet://',
    universal: 'https://bridge.synbo.ai',
  },
};

/** Alias for Connect-wallet list rows. */
export function getSynboWalletMeta(): SynboWalletMeta {
  return SYNBO_WALLET;
}

/**
 * Deep link that opens WalletConnect pairing in SynboWallet
 * (`App A` / WC modal → Wallet A).
 */
export function buildWalletConnectDeepLink(
  wcUri: string,
  options?: { universal?: boolean },
): string {
  const encoded = encodeURIComponent(wcUri.trim());
  if (options?.universal) {
    // Keep pairing material out of HTTP access logs when the wallet is absent.
    return `https://${SYNBO_WALLET.universalLinkHost}/wc#uri=${encoded}`;
  }
  return `${SYNBO_WALLET.scheme}://wc?uri=${encoded}`;
}

/**
 * Mobile-friendly open of an existing Bridge pairing URI
 * (usually already `synbo://bridge?sid=&key=` from `session.uri`).
 */
export function buildBridgeLaunchUrl(
  pairingUri: string,
  options?: { universal?: boolean },
): string {
  const trimmed = pairingUri.trim();
  if (!options?.universal) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
    const sid = parsed.searchParams.get('sid');
    const key = parsed.searchParams.get('key');
    if (!sid || !key) {
      return trimmed;
    }
    return (
      `https://${SYNBO_WALLET.universalLinkHost}/bridge` +
      `#sid=${encodeURIComponent(sid)}&key=${encodeURIComponent(key)}`
    );
  } catch {
    return trimmed;
  }
}
