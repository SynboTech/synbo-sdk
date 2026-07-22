import { SYNBO_WALLET } from './walletMeta.js';
/** True when the page already runs inside SynboWallet's injected Browser. */
export function isSynboWalletInjected(provider = typeof window !== 'undefined'
    ? window.ethereum
    : undefined) {
    return Boolean(provider?.isSynboWallet);
}
/**
 * Deep link / Universal Link that opens `dappUrl` in SynboWallet Browser
 * (injected `window.ethereum`). Does **not** create a Bridge session.
 *
 * This is “open a website inside the wallet”, not “App A calls Wallet A” for signing.
 */
export function buildOpenInWalletUrl(dappUrl, options) {
    const encoded = encodeURIComponent(dappUrl);
    if (options?.universal) {
        return `https://${SYNBO_WALLET.universalLinkHost}/open?url=${encoded}`;
    }
    return `${SYNBO_WALLET.scheme}://open?url=${encoded}`;
}
