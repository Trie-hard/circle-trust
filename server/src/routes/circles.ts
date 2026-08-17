// server/src/routes/circles.ts
import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { nanoid } from 'nanoid';
import { toUtcMidnight } from '../services/ledgerService';

const router = Router();
const prisma = new PrismaClient();

/** GET /circles — List all circles (for demo; production would scope to user) */
router.get('/', async (_req: Request, res: Response) => {
  try {
    const circles = await prisma.circle.findMany({
      include: {
        memberships: { include: { member: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(circles);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch circles' });
  }
});

/** GET /circles/:id — Get a single circle with ledger */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const circle = await prisma.circle.findUnique({
      where: { id: req.params.id },
      include: {
        memberships: { include: { member: true } },
        contributionSchedules: { orderBy: { dueDate: 'asc' } },
        ledgerEntries: { orderBy: { createdAt: 'asc' } },
        disputes: { include: { member: true } },
      },
    });
    if (!circle) return res.status(404).json({ error: 'Circle not found' });
    res.json(circle);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch circle' });
  }
});

/** POST /circles — Create a new circle */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, contributionAmount, frequency, startDate, creatorPhone } = req.body;

    if (!name || !contributionAmount || !frequency || !startDate || !creatorPhone) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Find or create the creator member
    let creator = await prisma.member.findUnique({ where: { phone: creatorPhone } });
    if (!creator) {
      return res.status(400).json({ error: 'Creator member not found. Register first.' });
    }

    const inviteCode = nanoid(10); // non-sequential, unguessable
    const normalizedStart = toUtcMidnight(startDate);

    const circle = await prisma.circle.create({
      data: {
        name,
        contributionAmount: parseFloat(contributionAmount),
        frequency,
        startDate: normalizedStart,
        inviteCode,
        memberships: {
          create: {
            memberId: creator.id,
            payoutPosition: 1, // creator gets position 1 by default
          },
        },
      },
      include: { memberships: { include: { member: true } } },
    });

    // Auto-generate contribution schedule for 12 cycles
    await generateSchedule(circle.id, normalizedStart, frequency, 12);

    res.status(201).json(circle);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create circle' });
  }
});

/** POST /circles/join — Join a circle via invite code */
router.post('/join', async (req: Request, res: Response) => {
  try {
    const { inviteCode, memberPhone } = req.body;
    if (!inviteCode || !memberPhone) {
      return res.status(400).json({ error: 'Missing inviteCode or memberPhone' });
    }

    const circle = await prisma.circle.findUnique({
      where: { inviteCode },
      include: { memberships: true },
    });
    if (!circle) return res.status(404).json({ error: 'Circle not found' });

    let member = await prisma.member.findUnique({ where: { phone: memberPhone } });
    if (!member) {
      return res.status(400).json({ error: 'Member not found. Register first.' });
    }

    const existing = await prisma.circleMembership.findUnique({
      where: { circleId_memberId: { circleId: circle.id, memberId: member.id } },
    });
    if (existing) return res.status(409).json({ error: 'Already a member of this circle' });

    // Assign next payout position
    const nextPosition = circle.memberships.length + 1;

    const membership = await prisma.circleMembership.create({
      data: {
        circleId: circle.id,
        memberId: member.id,
        payoutPosition: nextPosition,
      },
      include: { circle: true, member: true },
    });

    res.status(201).json(membership);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to join circle' });
  }
});

/** GET /circles/:id/ledger — Get ledger entries for a circle */
router.get('/:id/ledger', async (req: Request, res: Response) => {
  try {
    const entries = await prisma.ledgerEntry.findMany({
      where: { circleId: req.params.id },
      orderBy: { createdAt: 'asc' },
    });
    res.json(entries);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch ledger' });
  }
});

/** POST /circles/:id/tamper — DEV ONLY: Simulate ledger tampering */
router.post('/:id/tamper', async (req: Request, res: Response) => {
  if (process.env.DEV_MODE !== 'true') {
    return res.status(403).json({ error: 'Only available in DEV_MODE' });
  }
  try {
    const entries = await prisma.ledgerEntry.findMany({
      where: { circleId: req.params.id },
      orderBy: { createdAt: 'asc' },
    });
    if (entries.length === 0) {
      return res.status(400).json({ error: 'No ledger entries to tamper with' });
    }

    // Tamper with the first entry by altering the amount
    const target = entries[0];
    await prisma.ledgerEntry.update({
      where: { id: target.id },
      data: {
        amount: target.amount + 999, // silent mutation — breaks the chain
        isTampered: true,
      },
    });

    res.json({
      message: 'Tampered entry #1. The verify view should now show "Chain broken at entry #1".',
      tamperedEntryId: target.id,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to simulate tampering' });
  }
});

// ── Helpers ─────────────────────────────────────────────────────────────────

async function generateSchedule(
  circleId: string,
  startDate: Date,
  frequency: string,
  cycles: number
) {
  const schedules: { circleId: string; dueDate: Date; cycleIndex: number }[] = [];
  for (let i = 0; i < cycles; i++) {
    const due = new Date(startDate);
    if (frequency === 'weekly') due.setUTCDate(due.getUTCDate() + i * 7);
    else if (frequency === 'biweekly') due.setUTCDate(due.getUTCDate() + i * 14);
    else due.setUTCMonth(due.getUTCMonth() + i); // monthly

    schedules.push({ circleId, dueDate: due, cycleIndex: i });
  }
  for (const s of schedules) {
    await prisma.contributionSchedule.upsert({
      where: { circleId_cycleIndex: { circleId: s.circleId, cycleIndex: s.cycleIndex } },
      create: s,
      update: {},
    });
  }
}

export default router;
