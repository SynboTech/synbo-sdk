import { BridgeSession } from './session.js';
type ProviderEvent = 'connect' | 'disconnect' | 'accountsChanged' | 'chainChanged' | 'message';
/**
 * Minimal EIP-1193 provider backed by a BridgeSession, so dApp code can use
 * the bridge exactly like an injected wallet:
 *
 *   const provider = new BridgeProvider(session);
 *   const accounts = await provider.request({ method: 'eth_requestAccounts' });
 */
export declare class BridgeProvider {
    private readonly session;
    private readonly listeners;
    readonly isSynboWallet = true;
    constructor(session: BridgeSession);
    request(args: {
        method: string;
        params?: unknown[] | object;
    }): Promise<unknown>;
    on(event: ProviderEvent, handler: (payload: unknown) => void): this;
    removeListener(event: ProviderEvent, handler: (payload: unknown) => void): this;
    private emit;
}
export {};
