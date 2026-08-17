// client/src/lib/ledger/verifyChain.ts
/**
 * Client-side ledger chain verifier.
 * Mirrors the server-side logic but runs entirely in the browser —
 * no server round-trip needed for verification (the entries come from the API).
 */

export interface LedgerEntry {
  id: string;
  circleId: string;
  memberId: string;
  amount: number;
  dueDate: string;   // ISO date string, UTC midnight
  paidDate: string;  // ISO date string, UTC midnight
  previousHash: string;
  hash: string;
}

export const GENESIS_HASH = '0'.repeat(64);

/**
 * Compute SHA-256 of a ledger entry (excluding the `hash` field) using the Web Crypto API.
 */
async function hashEntry(data: Omit<LedgerEntry, 'hash'>): Promise<string> {
  const payload = JSON.stringify(data);
  const encoded = new TextEncoder().encode(payload);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export interface VerifyResult {
  valid: boolean;
  brokenAtIndex?: number;
  reason?: string;
  checkedCount: number;
}

/**
 * Verify the full hash chain client-side.
 * Returns a promise since Web Crypto is async.
 */
export async function verifyChain(entries: LedgerEntry[]): Promise<VerifyResult> {
  let expectedPreviousHash = GENESIS_HASH;

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];

    if (entry.previousHash !== expectedPreviousHash) {
      return {
        valid: false,
        brokenAtIndex: i,
        reason: `Entry #${i + 1}: previousHash mismatch — the chain link between entries ${i} and ${i + 1} is broken.`,
        checkedCount: i + 1,
      };
    }

    const { hash, ...rest } = entry;
    const recomputed = await hashEntry(rest);
    if (recomputed !== hash) {
      return {
        valid: false,
        brokenAtIndex: i,
        reason: `Entry #${i + 1}: hash mismatch — the data in this entry has been altered.`,
        checkedCount: i + 1,
      };
    }

    expectedPreviousHash = entry.hash;
  }

  return { valid: true, checkedCount: entries.length };
}
