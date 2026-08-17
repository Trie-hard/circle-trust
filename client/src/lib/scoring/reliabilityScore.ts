// client/src/lib/scoring/reliabilityScore.ts
/**
 * Client-side reliability score calculator.
 * Mirrors server-side scoringService.ts.
 */

export interface ContributionRecord {
  dueDate: string | Date;
  paidDate: string | Date | null;
}

export interface ScoreBreakdown {
  score: number;
  onTimeRate: number;
  longestStreak: number;
  tenureMonths: number;
  onTimeWeight: number;
  streakWeight: number;
  tenureWeight: number;
  totalContributions: number;
  onTimeCount: number;
}

function toMs(d: string | Date): number {
  return new Date(d).getTime();
}

function calculateLongestOnTimeStreak(history: ContributionRecord[]): number {
  let longest = 0;
  let current = 0;
  for (const r of history) {
    const onTime = r.paidDate !== null && toMs(r.paidDate) <= toMs(r.dueDate);
    if (onTime) {
      current++;
      if (current > longest) longest = current;
    } else {
      current = 0;
    }
  }
  return longest;
}

function monthsBetween(a: string | Date, b: string | Date): number {
  const da = new Date(a);
  const db = new Date(b);
  return (db.getFullYear() - da.getFullYear()) * 12 + (db.getMonth() - da.getMonth());
}

export function calculateReliabilityScore(history: ContributionRecord[]): ScoreBreakdown {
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
