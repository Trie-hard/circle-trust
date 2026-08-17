// server/src/services/scoringService.ts

export interface ContributionRecord {
  dueDate: string | Date;   // UTC midnight
  paidDate: string | Date | null;
}

/** Helper: compare two date values as epoch ms. */
function toMs(d: string | Date): number {
  return new Date(d).getTime();
}

/** Count the longest streak of consecutive on-time contributions. */
function calculateLongestOnTimeStreak(history: ContributionRecord[]): number {
  let longest = 0;
  let current = 0;

  for (const record of history) {
    const onTime =
      record.paidDate !== null &&
      toMs(record.paidDate) <= toMs(record.dueDate);

    if (onTime) {
      current++;
      if (current > longest) longest = current;
    } else {
      current = 0;
    }
  }

  return longest;
}

/** Approximate months between two date strings. */
function monthsBetween(a: string | Date, b: string | Date): number {
  const da = new Date(a);
  const db = new Date(b);
  return (
    (db.getFullYear() - da.getFullYear()) * 12 +
    (db.getMonth() - da.getMonth())
  );
}

export interface ScoreBreakdown {
  score: number;          // 0–100
  onTimeRate: number;     // 0–1
  longestStreak: number;  // count
  tenureMonths: number;   // count
  onTimeWeight: number;   // 70
  streakWeight: number;   // 20
  tenureWeight: number;   // 10
  totalContributions: number;
  onTimeCount: number;
}

/**
 * Calculate a member's reliability score from their sorted contribution history.
 * `history` must be sorted by dueDate ascending.
 */
export function calculateReliabilityScore(
  history: ContributionRecord[]
): ScoreBreakdown {
  if (history.length === 0) {
    return {
      score: 0,
      onTimeRate: 0,
      longestStreak: 0,
      tenureMonths: 0,
      onTimeWeight: 70,
      streakWeight: 20,
      tenureWeight: 10,
      totalContributions: 0,
      onTimeCount: 0,
    };
  }

  const onTimeCount = history.filter(
    (r) => r.paidDate !== null && toMs(r.paidDate) <= toMs(r.dueDate)
  ).length;
  const onTimeRate = onTimeCount / history.length;

  const longestStreak = calculateLongestOnTimeStreak(history);
  const tenureMonths = monthsBetween(
    history[0].dueDate,
    history[history.length - 1].dueDate
  );

  const onTimeWeight = 70;
  const streakWeight = 20;
  const tenureWeight = 10;

  const score =
    onTimeRate * onTimeWeight +
    Math.min(longestStreak / 12, 1) * streakWeight +
    Math.min(tenureMonths / 24, 1) * tenureWeight;

  return {
    score: Math.round(score),
    onTimeRate,
    longestStreak,
    tenureMonths,
    onTimeWeight,
    streakWeight,
    tenureWeight,
    totalContributions: history.length,
    onTimeCount,
  };
}
