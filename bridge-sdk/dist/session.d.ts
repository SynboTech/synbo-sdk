export interface BridgeOptions {
    /** Bridge-server base URL (product001: https://bridge.synbo.ai or http://127.0.0.1:18087). */
    baseUrl: string;
    /** Deep link scheme for the pairing URI. */
    scheme?: string;
    /** How long a single request may wait for user approval. */
    requestTimeoutMs?: number;
}
export type SessionEvent = 'wallet_connected' | 'wallet_disconnected' | 'session_expired' | 'session_closed'
/** Wallet-initiated notification (accountsChanged, chainChanged, ...). */
 | 'notification';
export declare class BridgeRequestError extends Error {
    readonly code: number;
    constructor(code: number, message: string);
}
export declare class SynboBridge {
    private readonly options;
    constructor(options: BridgeOptions);
    /**
     * Creates a relay session, generates the local E2E key and opens the
     * WebSocket. The returned session's `uri` should be rendered as a QR
     * code (or opened as a deep link on mobile).
     */
    createSession(): Promise<BridgeSession>;
}
export declare class BridgeSession {
    private readonly baseUrl;
    readonly sessionId: string;
    private readonly dappToken;
    readonly expiresAt: Date;
    private readonly key;
    /** Pairing URI for the QR code / deep link. Contains the E2E key. */
    readonly uri: string;
    private readonly requestTimeoutMs;
    private ws;
    private nextId;
    private readonly pending;
    private readonly listeners;
    private closed;
    constructor(baseUrl: string, sessionId: string, dappToken: string, expiresAt: Date, key: CryptoKey, 
    /** Pairing URI for the QR code / deep link. Contains the E2E key. */
    uri: string, requestTimeoutMs: number);
    /** @internal Opens the relay socket; called by SynboBridge.createSession. */
    connect(): Promise<void>;
    /** Sends one JSON-RPC style request to the wallet and awaits the result. */
    request(method: string, params?: unknown[] | object): Promise<unknown>;
    on(event: SessionEvent, handler: (payload?: unknown) => void): void;
    off(event: SessionEvent, handler: (payload?: unknown) => void): void;
    close(): void;
    private emit;
    private handleFrame;
    private handleClose;
    private rejectAllPending;
}
