/**
 * Minimal EIP-1193 provider backed by a BridgeSession, so dApp code can use
 * the bridge exactly like an injected wallet:
 *
 *   const provider = new BridgeProvider(session);
 *   const accounts = await provider.request({ method: 'eth_requestAccounts' });
 */
export class BridgeProvider {
    constructor(session) {
        this.session = session;
        this.listeners = new Map();
        this.isSynboWallet = true;
        session.on('wallet_connected', () => this.emit('connect', {}));
        session.on('wallet_disconnected', () => this.emit('disconnect', { code: 4900, message: 'wallet disconnected' }));
        session.on('session_closed', () => this.emit('disconnect', { code: 4900, message: 'session closed' }));
        session.on('notification', (payload) => {
            const note = payload;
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
    async request(args) {
        return this.session.request(args.method, args.params);
    }
    on(event, handler) {
        if (!this.listeners.has(event))
            this.listeners.set(event, new Set());
        this.listeners.get(event).add(handler);
        return this;
    }
    removeListener(event, handler) {
        this.listeners.get(event)?.delete(handler);
        return this;
    }
    emit(event, payload) {
        this.listeners.get(event)?.forEach((handler) => handler(payload));
    }
}
