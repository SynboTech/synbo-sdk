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

export type ControlFrame =
  | { bridge: 'peer_joined' }
  | { bridge: 'peer_left' }
  | { bridge: 'error'; code: 'PEER_OFFLINE' | 'RATE_LIMITED' | string };

/** Returns the control frame or null when the text is not one. */
export function parseControlFrame(text: string): ControlFrame | null {
  if (!text.startsWith('{')) return null;
  try {
    const parsed = JSON.parse(text) as { bridge?: unknown; code?: unknown };
    if (parsed?.bridge === 'peer_joined') return { bridge: 'peer_joined' };
    if (parsed?.bridge === 'peer_left') return { bridge: 'peer_left' };
    if (parsed?.bridge === 'error' && typeof parsed.code === 'string') {
      return { bridge: 'error', code: parsed.code };
    }
  } catch {
    /* ciphertext frames are base64, not JSON */
  }
  return null;
}

const NONCE_BYTES = 12;

export async function generateSessionKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
}

export async function exportSessionKey(key: CryptoKey): Promise<string> {
  const raw = await crypto.subtle.exportKey('raw', key);
  return toBase64Url(new Uint8Array(raw));
}

export async function importSessionKey(b64url: string): Promise<CryptoKey> {
  const raw = fromBase64Url(b64url);
  return crypto.subtle.importKey('raw', raw as BufferSource, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

export async function encryptFrame(key: CryptoKey, payload: BridgeRequest | BridgeResponse): Promise<string> {
  const nonce = crypto.getRandomValues(new Uint8Array(NONCE_BYTES));
  const plaintext = new TextEncoder().encode(JSON.stringify(payload));
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce as BufferSource }, key, plaintext as BufferSource);
  const frame = new Uint8Array(NONCE_BYTES + ciphertext.byteLength);
  frame.set(nonce, 0);
  frame.set(new Uint8Array(ciphertext), NONCE_BYTES);
  return toBase64(frame);
}

export async function decryptFrame(key: CryptoKey, frame: string): Promise<BridgeRequest | BridgeResponse> {
  const bytes = fromBase64(frame);
  if (bytes.length <= NONCE_BYTES) throw new Error('frame too short');
  const nonce = bytes.slice(0, NONCE_BYTES);
  const ciphertext = bytes.slice(NONCE_BYTES);
  const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce as BufferSource }, key, ciphertext as BufferSource);
  return JSON.parse(new TextDecoder().decode(plaintext));
}

/** Pairing URI embedded in the QR code / deep link shown to the user. */
export function buildPairingURI(sessionId: string, keyB64url: string, scheme = 'synbo'): string {
  return `${scheme}://bridge?sid=${encodeURIComponent(sessionId)}&key=${encodeURIComponent(keyB64url)}`;
}

// --- base64 helpers (browser-safe, no Buffer) ---

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function fromBase64(text: string): Uint8Array {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function toBase64Url(bytes: Uint8Array): string {
  return toBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array {
  const padded = text.replace(/-/g, '+').replace(/_/g, '/');
  return fromBase64(padded + '='.repeat((4 - (padded.length % 4)) % 4));
}
