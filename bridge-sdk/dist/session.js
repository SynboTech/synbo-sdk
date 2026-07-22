import { buildPairingURI, decryptFrame, encryptFrame, exportSessionKey, generateSessionKey, parseControlFrame, } from './protocol.js';
export class BridgeRequestError extends Error {
    constructor(code, message) {
        super(message);
        this.code = code;
        this.name = 'BridgeRequestError';
    }
}
/** EIP-1193 style error codes surfaced by the SDK itself. */
const CODE_DISCONNECTED = 4900;
const CODE_TIMEOUT = -32603;
const DEFAULT_TIMEOUT_MS = 5 * 60 * 1000;
const CLOSE_SESSION_EXPIRED = 4001;
export class SynboBridge {
    constructor(options) {
        this.options = options;
    }
    /**
     * Creates a relay session, generates the local E2E key and opens the
     * WebSocket. The returned session's `uri` should be rendered as a QR
     * code (or opened as a deep link on mobile).
     */
    async createSession() {
        const base = this.options.baseUrl.replace(/\/+$/, '');
        const response = await fetch(`${base}/bridge-api/v1/sessions`, { method: 'POST' });
        if (!response.ok) {
            const body = await response.json().catch(() => ({}));
            throw new BridgeRequestError(response.status, body.message ?? `session create failed (${response.status})`);
        }
        const created = await response.json();
        const key = await generateSessionKey();
        const keyB64 = await exportSessionKey(key);
        const session = new BridgeSession(base, created.sessionId, created.dappToken, new Date(created.expiresAt), key, buildPairingURI(created.sessionId, keyB64, this.options.scheme ?? 'synbo'), this.options.requestTimeoutMs ?? DEFAULT_TIMEOUT_MS);
        await session.connect();
        return session;
    }
}
export class BridgeSession {
    constructor(baseUrl, sessionId, dappToken, expiresAt, key, 
    /** Pairing URI for the QR code / deep link. Contains the E2E key. */
    uri, requestTimeoutMs) {
        this.baseUrl = baseUrl;
        this.sessionId = sessionId;
        this.dappToken = dappToken;
        this.expiresAt = expiresAt;
        this.key = key;
        this.uri = uri;
        this.requestTimeoutMs = requestTimeoutMs;
        this.ws = null;
        this.nextId = 1;
        this.pending = new Map();
        this.listeners = new Map();
        this.closed = false;
    }
    /** @internal Opens the relay socket; called by SynboBridge.createSession. */
    connect() {
        const wsBase = this.baseUrl.replace(/^http/, 'ws');
        const url = `${wsBase}/bridge-api/v1/ws?sid=${encodeURIComponent(this.sessionId)}&role=dapp&token=${encodeURIComponent(this.dappToken)}`;
        return new Promise((resolve, reject) => {
            const ws = new WebSocket(url);
            ws.onopen = () => resolve();
            ws.onerror = () => reject(new BridgeRequestError(CODE_DISCONNECTED, 'bridge connection failed'));
            ws.onmessage = (event) => void this.handleFrame(String(event.data));
            ws.onclose = (event) => this.handleClose(event.code);
            this.ws = ws;
        });
    }
    /** Sends one JSON-RPC style request to the wallet and awaits the result. */
    async request(method, params) {
        if (this.closed || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
            throw new BridgeRequestError(CODE_DISCONNECTED, 'bridge session is not connected');
        }
        const id = this.nextId++;
        const frame = await encryptFrame(this.key, { id, method, params });
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                this.pending.delete(id);
                reject(new BridgeRequestError(CODE_TIMEOUT, `request ${method} timed out`));
            }, this.requestTimeoutMs);
            this.pending.set(id, { resolve, reject, timer });
            this.ws.send(frame);
        });
    }
    on(event, handler) {
        if (!this.listeners.has(event))
            this.listeners.set(event, new Set());
        this.listeners.get(event).add(handler);
    }
    off(event, handler) {
        this.listeners.get(event)?.delete(handler);
    }
    close() {
        this.closed = true;
        this.rejectAllPending(new BridgeRequestError(CODE_DISCONNECTED, 'session closed'));
        this.ws?.close(1000, 'client closed');
        this.ws = null;
    }
    emit(event, payload) {
        this.listeners.get(event)?.forEach((handler) => handler(payload));
    }
    async handleFrame(text) {
        const control = parseControlFrame(text);
        if (control) {
            switch (control.bridge) {
                case 'peer_joined':
                    this.emit('wallet_connected');
                    break;
                case 'peer_left':
                    this.emit('wallet_disconnected');
                    break;
                case 'error':
                    if (control.code === 'PEER_OFFLINE') {
                        this.rejectAllPending(new BridgeRequestError(CODE_DISCONNECTED, 'wallet is offline'));
                    }
                    break;
            }
            return;
        }
        let payload;
        try {
            payload = await decryptFrame(this.key, text);
        }
        catch {
            return; // tampered or foreign frame: drop silently
        }
        if ('method' in payload) {
            // Wallet-initiated notification (e.g. accountsChanged).
            this.emit('notification', payload);
            return;
        }
        const entry = this.pending.get(payload.id);
        if (!entry)
            return;
        this.pending.delete(payload.id);
        clearTimeout(entry.timer);
        if (payload.error) {
            entry.reject(new BridgeRequestError(payload.error.code, payload.error.message));
        }
        else {
            entry.resolve(payload.result);
        }
    }
    handleClose(code) {
        if (this.closed)
            return;
        this.closed = true;
        this.rejectAllPending(new BridgeRequestError(CODE_DISCONNECTED, 'bridge connection closed'));
        if (code === CLOSE_SESSION_EXPIRED)
            this.emit('session_expired');
        this.emit('session_closed');
    }
    rejectAllPending(error) {
        for (const [, entry] of this.pending) {
            clearTimeout(entry.timer);
            entry.reject(error);
        }
        this.pending.clear();
    }
}
