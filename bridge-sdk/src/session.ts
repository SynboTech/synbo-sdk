import {
  BridgeRequest,
  BridgeResponse,
  buildPairingURI,
  decryptFrame,
  encryptFrame,
  exportSessionKey,
  generateSessionKey,
  parseControlFrame,
} from './protocol.js';

export interface BridgeOptions {
  /** Bridge-server base URL (product001: https://bridge.synbo.ai or http://127.0.0.1:18087). */
  baseUrl: string;
  /** Deep link scheme for the pairing URI. */
  scheme?: string;
  /** How long a single request may wait for user approval. */
  requestTimeoutMs?: number;
}

export type SessionEvent =
  | 'wallet_connected'
  | 'wallet_disconnected'
  | 'session_expired'
  | 'session_closed'
  /** Wallet-initiated notification (accountsChanged, chainChanged, ...). */
  | 'notification';

export class BridgeRequestError extends Error {
  constructor(
    public readonly code: number,
    message: string,
  ) {
    super(message);
    this.name = 'BridgeRequestError';
  }
}

/** EIP-1193 style error codes surfaced by the SDK itself. */
const CODE_DISCONNECTED = 4900;
const CODE_TIMEOUT = -32603;

const DEFAULT_TIMEOUT_MS = 5 * 60 * 1000;
const CLOSE_SESSION_EXPIRED = 4001;

interface Pending {
  resolve: (value: unknown) => void;
  reject: (reason: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

export class SynboBridge {
  constructor(private readonly options: BridgeOptions) {}

  /**
   * Creates a relay session, generates the local E2E key and opens the
   * WebSocket. The returned session's `uri` should be rendered as a QR
   * code (or opened as a deep link on mobile).
   */
  async createSession(): Promise<BridgeSession> {
    const base = this.options.baseUrl.replace(/\/+$/, '');
    const response = await fetch(`${base}/bridge-api/v1/sessions`, { method: 'POST' });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new BridgeRequestError(response.status, body.message ?? `session create failed (${response.status})`);
    }
    const created: { sessionId: string; dappToken: string; expiresAt: string } = await response.json();
    const key = await generateSessionKey();
    const keyB64 = await exportSessionKey(key);
    const session = new BridgeSession(
      base,
      created.sessionId,
      created.dappToken,
      new Date(created.expiresAt),
      key,
      buildPairingURI(created.sessionId, keyB64, this.options.scheme ?? 'synbo'),
      this.options.requestTimeoutMs ?? DEFAULT_TIMEOUT_MS,
    );
    await session.connect();
    return session;
  }
}

export class BridgeSession {
  private ws: WebSocket | null = null;
  private nextId = 1;
  private readonly pending = new Map<number, Pending>();
  private readonly listeners = new Map<SessionEvent, Set<(payload?: unknown) => void>>();
  private closed = false;

  constructor(
    private readonly baseUrl: string,
    readonly sessionId: string,
    private readonly dappToken: string,
    readonly expiresAt: Date,
    private readonly key: CryptoKey,
    /** Pairing URI for the QR code / deep link. Contains the E2E key. */
    readonly uri: string,
    private readonly requestTimeoutMs: number,
  ) {}

  /** @internal Opens the relay socket; called by SynboBridge.createSession. */
  connect(): Promise<void> {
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
  async request(method: string, params?: unknown[] | object): Promise<unknown> {
    if (this.closed || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new BridgeRequestError(CODE_DISCONNECTED, 'bridge session is not connected');
    }
    const id = this.nextId++;
    const frame = await encryptFrame(this.key, { id, method, params } satisfies BridgeRequest);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new BridgeRequestError(CODE_TIMEOUT, `request ${method} timed out`));
      }, this.requestTimeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      this.ws!.send(frame);
    });
  }

  on(event: SessionEvent, handler: (payload?: unknown) => void): void {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)!.add(handler);
  }

  off(event: SessionEvent, handler: (payload?: unknown) => void): void {
    this.listeners.get(event)?.delete(handler);
  }

  close(): void {
    this.closed = true;
    this.rejectAllPending(new BridgeRequestError(CODE_DISCONNECTED, 'session closed'));
    this.ws?.close(1000, 'client closed');
    this.ws = null;
  }

  private emit(event: SessionEvent, payload?: unknown): void {
    this.listeners.get(event)?.forEach((handler) => handler(payload));
  }

  private async handleFrame(text: string): Promise<void> {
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
    let payload: BridgeRequest | BridgeResponse;
    try {
      payload = await decryptFrame(this.key, text);
    } catch {
      return; // tampered or foreign frame: drop silently
    }
    if ('method' in payload) {
      // Wallet-initiated notification (e.g. accountsChanged).
      this.emit('notification', payload);
      return;
    }
    const entry = this.pending.get(payload.id);
    if (!entry) return;
    this.pending.delete(payload.id);
    clearTimeout(entry.timer);
    if (payload.error) {
      entry.reject(new BridgeRequestError(payload.error.code, payload.error.message));
    } else {
      entry.resolve(payload.result);
    }
  }

  private handleClose(code: number): void {
    if (this.closed) return;
    this.closed = true;
    this.rejectAllPending(new BridgeRequestError(CODE_DISCONNECTED, 'bridge connection closed'));
    if (code === CLOSE_SESSION_EXPIRED) this.emit('session_expired');
    this.emit('session_closed');
  }

  private rejectAllPending(error: Error): void {
    for (const [, entry] of this.pending) {
      clearTimeout(entry.timer);
      entry.reject(error);
    }
    this.pending.clear();
  }
}
