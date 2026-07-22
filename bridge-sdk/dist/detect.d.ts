/**
 * Helpers for choosing the right SynboWallet connection path.
 * Prefer injected ethereum inside the App Browser; use Bridge only outside.
 */
export type EthereumProviderLike = {
    isSynboWallet?: boolean;
    request?: (args: {
        method: string;
        params?: unknown;
    }) => Promise<unknown>;
};
declare global {
    interface Window {
        ethereum?: EthereumProviderLike;
    }
}
/** True when the page already runs inside SynboWallet's injected Browser. */
export declare function isSynboWalletInjected(provider?: EthereumProviderLike | undefined): boolean;
/**
 * Deep link / Universal Link that opens `dappUrl` in SynboWallet Browser
 * (injected `window.ethereum`). Does **not** create a Bridge session.
 *
 * This is “open a website inside the wallet”, not “App A calls Wallet A” for signing.
 */
export declare function buildOpenInWalletUrl(dappUrl: string, options?: {
    universal?: boolean;
}): string;
