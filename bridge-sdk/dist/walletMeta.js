import { SYNBO_WALLET_LOGO_DATA_URI } from './walletLogoData.js';
export const SYNBO_WALLET = {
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
export function getSynboWalletMeta() {
    return SYNBO_WALLET;
}
/**
 * Deep link that opens WalletConnect pairing in SynboWallet
 * (`App A` / WC modal → Wallet A).
 */
export function buildWalletConnectDeepLink(wcUri, options) {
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
export function buildBridgeLaunchUrl(pairingUri, options) {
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
        return (`https://${SYNBO_WALLET.universalLinkHost}/bridge` +
            `#sid=${encodeURIComponent(sid)}&key=${encodeURIComponent(key)}`);
    }
    catch {
        return trimmed;
    }
}
