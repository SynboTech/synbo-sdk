/**
 * Wire protocol shared with SynboWallet.
 *
 * - The bridge relays opaque text frames; both ends encrypt with a session
 *   key that travels only inside the pairing QR / deep link.
 * - Frame format: base64(12-byte nonce || AES-256-GCM ciphertext).
 * - Plaintext is a JSON-RPC style envelope (BridgeRequest / BridgeResponse).
 * - Frames from the bridge itself are plain JSON with a reserved top-level
 *   "bridge" field and are never encrypted.
 */
export interface BridgeRequest {
    id: number;
    method: string;
    params?: unknown[] | object;
}
export interface BridgeErrorShape {
    code: number;
    message: string;
}
export interface BridgeResponse {
    id: number;
    result?: unknown;
    error?: BridgeErrorShape;
}
export interface BridgeDappMetadata {
    id?: string;
    origin: string;
    name?: string;
    iconUrl?: string;
    /** True only when the server resolved a listed dApp catalog entry. */
    verified: boolean;
}
export type ControlFrame = {
    bridge: 'peer_joined';
} | {
    bridge: 'peer_left';
} | {
    bridge: 'error';
    code: 'PEER_OFFLINE' | 'RATE_LIMITED' | string;
};
/** Returns the control frame or null when the text is not one. */
export declare function parseControlFrame(text: string): ControlFrame | null;
export declare function generateSessionKey(): Promise<CryptoKey>;
export declare function exportSessionKey(key: CryptoKey): Promise<string>;
export declare function importSessionKey(b64url: string): Promise<CryptoKey>;
export declare function encryptFrame(key: CryptoKey, payload: BridgeRequest | BridgeResponse): Promise<string>;
export declare function decryptFrame(key: CryptoKey, frame: string): Promise<BridgeRequest | BridgeResponse>;
/** Pairing URI embedded in the QR code / deep link shown to the user. */
export declare function buildPairingURI(sessionId: string, keyB64url: string, scheme?: string): string;
