// The SHA-256 fingerprint a devnet memo carries, computed on the server (the browser uses WebCrypto: verify.ts).
import { createHash } from 'node:crypto';

export { canonicalJson, fingerprintText, memoText } from './canonical';

export const sha256Hex = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex');
