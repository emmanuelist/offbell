// Writes a reading's fingerprint to Solana devnet as a memo (D-008). Devnet only, signed by a
// faucet-funded key: no real funds (AGENTS rule 9). The seed lives in env, never in the repo.
import 'server-only';
import {
  appendTransactionMessageInstruction,
  createKeyPairSignerFromPrivateKeyBytes,
  createSolanaRpc,
  createTransactionMessage,
  devnet,
  getBase64EncodedWireTransaction,
  getSignatureFromTransaction,
  pipe,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransactionMessageWithSigners,
} from '@solana/kit';
import { getAddMemoInstruction } from '@solana-program/memo';
import type { Proof } from './types';
import { DEVNET_RPC } from './verify';

export { DEVNET_RPC };

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function seedBytes(): Uint8Array {
  const hex = process.env.DEVNET_SIGNER_SEED ?? '';
  if (!/^[0-9a-f]{64}$/i.test(hex)) throw new Error('DEVNET_SIGNER_SEED must be 32 bytes of hex');
  return Uint8Array.from(hex.match(/../g)!.map((b) => parseInt(b, 16)));
}

export async function devnetSigner() {
  return createKeyPairSignerFromPrivateKeyBytes(seedBytes());
}

/** Sends a memo transaction on devnet and waits for confirmation (up to about a minute). */
export async function writeMemo(memo: string): Promise<Proof> {
  const rpc = createSolanaRpc(devnet(process.env.SOLANA_DEVNET_RPC_URL || DEVNET_RPC));
  const signer = await devnetSigner();
  const { value: blockhash } = await rpc.getLatestBlockhash({ commitment: 'confirmed' }).send();

  const message = pipe(
    createTransactionMessage({ version: 0 }),
    (m) => setTransactionMessageFeePayerSigner(signer, m),
    (m) => setTransactionMessageLifetimeUsingBlockhash(blockhash, m),
    (m) => appendTransactionMessageInstruction(getAddMemoInstruction({ memo }), m),
  );
  const tx = await signTransactionMessageWithSigners(message);
  const signature = getSignatureFromTransaction(tx);
  await rpc.sendTransaction(getBase64EncodedWireTransaction(tx), { encoding: 'base64', preflightCommitment: 'confirmed' }).send();

  for (let i = 0; i < 30; i++) {
    const { value } = await rpc.getSignatureStatuses([signature]).send();
    const status = value[0];
    if (status?.err) throw new Error(`Memo transaction ${signature} failed: ${JSON.stringify(status.err)}`);
    if (status && (status.confirmationStatus === 'confirmed' || status.confirmationStatus === 'finalized')) {
      const blockTime = await rpc.getBlockTime(status.slot).send();
      return {
        network: 'devnet',
        signature,
        memo,
        slot: Number(status.slot),
        blockTime: new Date(Number(blockTime) * 1000).toISOString().replace('.000Z', 'Z'),
      };
    }
    await wait(2000);
  }
  throw new Error(`Memo transaction ${signature} was not confirmed within 60 s`);
}

export const explorerTx = (signature: string) => `https://explorer.solana.com/tx/${signature}?cluster=devnet`;
