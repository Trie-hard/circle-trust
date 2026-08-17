// server/src/services/ledgerService.ts
import { createHash, randomUUID } from 'crypto';

export interface LedgerEntry {
  id: string;
  circleId: string;
  memberId: string;
  amount: number;
  dueDate: string;   // ISO date string normalized to UTC midnight
  paidDate: string;  // ISO date string normalized to UTC midnight
  previousHash: string;
  hash: string;
}

/** Normalize a date to UTC midnight (strips time component). */
export function toUtcMidnight(date: Date | string): Date {
  const d = new Date(date);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/** Convert a date to a UTC-midnight ISO string for consistent hashing. */
export function toUtcDateString(date: Date | string): string {
  return toUtcMidnight(date).toISOString();
}

/** Compute SHA-256 hash of a ledger entry (excluding the `hash` field itself). */
export function hashEntry(data: Omit<LedgerEntry, 'hash'>): string {
  const payload = JSON.stringify(data);
  return createHash('sha256').update(payload).digest('hex');
}

/** Genesis hash — the `previousHash` of the very first entry in a circle. */
export const GENESIS_HASH = '0'.repeat(64);

/**
 * Build a new ledger entry and compute its hash.
 * `previousEntry` should be the last entry in the circle's ledger, or null for the first.
 */
export function appendEntry(
  previousEntry: LedgerEntry | null,
  data: {
    circleId: string;
    memberId: string;
    amount: number;
    dueDate: Date | string;
    paidDate: Date | string;
  }
): LedgerEntry {
  const previousHash = previousEntry ? previousEntry.hash : GENESIS_HASH;
  const base: Omit<LedgerEntry, 'hash'> = {
    id: randomUUID(),
    circleId: data.circleId,
    memberId: data.memberId,
    amount: data.amount,
    dueDate: toUtcDateString(data.dueDate),
    paidDate: toUtcDateString(data.paidDate),
    previousHash,
  };
  const hash = hashEntry(base);
  return { ...base, hash };
}

/**
 * Verify the entire hash chain for a circle's ledger.
 * Returns `{ valid: true }` or `{ valid: false, brokenAtIndex: number, reason: string }`.
 */
export function verifyChain(
  entries: LedgerEntry[]
): { valid: boolean; brokenAtIndex?: number; reason?: string } {
  let expectedPreviousHash = GENESIS_HASH;

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];

    // 1. Check previousHash linkage
    if (entry.previousHash !== expectedPreviousHash) {
      return {
        valid: false,
        brokenAtIndex: i,
        reason: `Entry #${i + 1}: previousHash mismatch (chain broken between entries ${i} and ${i + 1})`,
      };
    }

    // 2. Recompute and validate the entry's own hash
    const { hash, ...rest } = entry;
    const recomputed = hashEntry(rest);
    if (recomputed !== hash) {
      return {
        valid: false,
        brokenAtIndex: i,
        reason: `Entry #${i + 1}: hash mismatch (entry data was altered)`,
      };
    }

    expectedPreviousHash = entry.hash;
  }

  return { valid: true };
}
