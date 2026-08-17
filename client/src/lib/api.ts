// client/src/lib/api.ts
const BASE_URL = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(error.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

// ── Members ──────────────────────────────────────────────────────────────────

export interface Member {
  id: string;
  phone: string;
  name: string;
  createdAt: string;
  memberships?: CircleMembership[];
}

export function registerMember(data: { phone: string; name: string }): Promise<Member> {
  return request('/members', { method: 'POST', body: JSON.stringify(data) });
}

export function getMemberByPhone(phone: string): Promise<Member> {
  return request(`/members/by-phone/${encodeURIComponent(phone)}`);
}

export function getMember(id: string): Promise<Member> {
  return request(`/members/${id}`);
}

export function getMemberScore(id: string): Promise<ScoreData> {
  return request(`/members/${id}/score`);
}

export function getMemberCircles(id: string): Promise<CircleMembership[]> {
  return request(`/members/${id}/circles`);
}

// ── Circles ───────────────────────────────────────────────────────────────────

export interface Circle {
  id: string;
  name: string;
  contributionAmount: number;
  frequency: string;
  startDate: string;
  inviteCode: string;
  createdAt: string;
  memberships?: CircleMembership[];
  contributionSchedules?: ContributionSchedule[];
  ledgerEntries?: LedgerEntry[];
  disputes?: Dispute[];
}

export interface CircleMembership {
  id: string;
  circleId: string;
  memberId: string;
  payoutPosition: number;
  joinedAt: string;
  circle?: Circle;
  member?: Member;
}

export interface ContributionSchedule {
  id: string;
  circleId: string;
  dueDate: string;
  cycleIndex: number;
}

export function getCircles(): Promise<Circle[]> {
  return request('/circles');
}

export function getCircle(id: string): Promise<Circle> {
  return request(`/circles/${id}`);
}

export function createCircle(data: {
  name: string;
  contributionAmount: number;
  frequency: string;
  startDate: string;
  creatorPhone: string;
}): Promise<Circle> {
  return request('/circles', { method: 'POST', body: JSON.stringify(data) });
}

export function joinCircle(data: {
  inviteCode: string;
  memberPhone: string;
}): Promise<CircleMembership> {
  return request('/circles/join', { method: 'POST', body: JSON.stringify(data) });
}

export function getCircleLedger(circleId: string): Promise<LedgerEntry[]> {
  return request(`/circles/${circleId}/ledger`);
}

export function simulateTamper(circleId: string): Promise<{ message: string; tamperedEntryId: string }> {
  return request(`/circles/${circleId}/tamper`, { method: 'POST' });
}

// ── Contributions ─────────────────────────────────────────────────────────────

export interface LedgerEntry {
  id: string;
  circleId: string;
  memberId: string;
  amount: number;
  dueDate: string;
  paidDate: string;
  previousHash: string;
  hash: string;
  isTampered?: boolean;
  createdAt?: string;
}

export function markPaid(data: {
  circleId: string;
  memberId: string;
  scheduleId: string;
}): Promise<LedgerEntry> {
  return request('/contributions/mark-paid', { method: 'POST', body: JSON.stringify(data) });
}

export interface VerifyResult {
  valid: boolean;
  brokenAtIndex?: number;
  reason?: string;
  entryCount: number;
}

export function verifyChainApi(circleId: string): Promise<VerifyResult> {
  return request(`/contributions/verify/${circleId}`);
}

export function submitDispute(data: {
  circleId: string;
  memberId: string;
  ledgerEntryId: string;
  reason: string;
}): Promise<Dispute> {
  return request('/contributions/dispute', { method: 'POST', body: JSON.stringify(data) });
}

// ── Disputes ──────────────────────────────────────────────────────────────────

export interface Dispute {
  id: string;
  circleId: string;
  memberId: string;
  ledgerEntryId: string;
  reason: string;
  resolvedAt: string | null;
  createdAt: string;
  member?: Member;
}

// ── Score ─────────────────────────────────────────────────────────────────────

export interface ScoreData {
  member: Pick<Member, 'id' | 'name' | 'phone'>;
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
