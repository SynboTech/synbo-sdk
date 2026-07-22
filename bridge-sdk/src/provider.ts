import { BridgeRequest } from './protocol.js';
import { BridgeSession } from './session.js';

type ProviderEvent = 'connect' | 'disconnect' | 'accountsChanged' | 'chainChanged' | 'message';

/**
 * Minimal EIP-1193 provider backed by a BridgeSession, so dApp code can use
 * the bridge exactly like an injected wallet:
 *
 *   const provider = new BridgeProvider(session);
 *   const accounts = await provider.request({ method: 'eth_requestAccounts' });
 */
export class BridgeProvider {
  private readonly listeners = new Map<ProviderEvent, Set<(payload: unknown) => void>>();

  readonly isSynboWallet = true;

  constructor(private readonly session: BridgeSession) {
    session.on('wallet_connected', () => this.emit('connect', {}));
    session.on('wallet_disconnected', () => this.emit('disconnect', { code: 4900, message: 'wallet disconnected' }));
    session.on('session_closed', () => this.emit('disconnect', { code: 4900, message: 'session closed' }));
    session.on('notification', (payload) => {
      const note = payload as BridgeRequest;
      switch (note.method) {
        case 'accountsChanged':
        case 'chainChanged':
          this.emit(note.method, Array.isArray(note.params) ? note.params[0] : note.params);
          break;
        default:
          this.emit('message', { type: note.method, data: note.params });
      }
    });
  }

  async request(args: { method: string; params?: unknown[] | object }): Promise<unknown> {
    return this.session.request(args.method, args.params);
  }

  on(event: ProviderEvent, handler: (payload: unknown) => void): this {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)!.add(handler);
    return this;
  }

  removeListener(event: ProviderEvent, handler: (payload: unknown) => void): this {
    this.listeners.get(event)?.delete(handler);
    return this;
  }

  private emit(event: ProviderEvent, payload: unknown): void {
    this.listeners.get(event)?.forEach((handler) => handler(payload));
  }
}
