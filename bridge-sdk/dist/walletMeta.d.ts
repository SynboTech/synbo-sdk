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
export declare const SYNBO_WALLET: SynboWalletMeta;
/** Alias for Connect-wallet list rows. */
export declare function getSynboWalletMeta(): SynboWalletMeta;
/**
 * Deep link that opens WalletConnect pairing in SynboWallet
 * (`App A` / WC modal → Wallet A).
 */
export declare function buildWalletConnectDeepLink(wcUri: string, options?: {
    universal?: boolean;
}): string;
/**
 * Mobile-friendly open of an existing Bridge pairing URI
 * (usually already `synbo://bridge?sid=&key=` from `session.uri`).
 */
export declare function buildBridgeLaunchUrl(pairingUri: string, options?: {
    universal?: boolean;
}): string;
