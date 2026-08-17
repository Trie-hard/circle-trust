// server/src/routes/contributions.ts
import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { appendEntry, verifyChain, toUtcMidnight } from '../services/ledgerService';

const router = Router();
const prisma = new PrismaClient();

/** POST /contributions/mark-paid — Member marks their own contribution as paid */
router.post('/mark-paid', async (req: Request, res: Response) => {
  try {
    const { circleId, memberId, scheduleId } = req.body;
    if (!circleId || !memberId || !scheduleId) {
      return res.status(400).json({ error: 'circleId, memberId, and scheduleId are required' });
    }

    // Verify membership
    const membership = await prisma.circleMembership.findUnique({
      where: { circleId_memberId: { circleId, memberId } },
    });
    if (!membership) {
      return res.status(403).json({ error: 'Not a member of this circle' });
    }

    // Verify schedule belongs to circle
    const schedule = await prisma.contributionSchedule.findFirst({
      where: { id: scheduleId, circleId },
    });
    if (!schedule) {
      return res.status(404).json({ error: 'Contribution schedule not found' });
    }

    // Check not already paid
    const existing = await prisma.ledgerEntry.findFirst({
      where: {
        circleId,
        memberId,
        dueDate: schedule.dueDate,
      },
    });
    if (existing) {
      return res.status(409).json({ error: 'Contribution already marked as paid' });
    }

    // Get circle for amount
    const circle = await prisma.circle.findUnique({ where: { id: circleId } });
    if (!circle) return res.status(404).json({ error: 'Circle not found' });

    // Get last ledger entry for this circle to form the chain
    const lastEntry = await prisma.ledgerEntry.findFirst({
      where: { circleId },
      orderBy: { createdAt: 'desc' },
    });

    // Build the new chained entry
    const previousEntry = lastEntry
      ? {
          id: lastEntry.id,
          circleId: lastEntry.circleId,
          memberId: lastEntry.memberId,
          amount: lastEntry.amount,
          dueDate: lastEntry.dueDate.toISOString(),
          paidDate: lastEntry.paidDate.toISOString(),
          previousHash: lastEntry.previousHash,
          hash: lastEntry.hash,
        }
      : null;

    const newEntry = appendEntry(previousEntry, {
      circleId,
      memberId,
      amount: circle.contributionAmount,
      dueDate: schedule.dueDate,
      paidDate: toUtcMidnight(new Date()),
    });

    // Save to DB
    const saved = await prisma.ledgerEntry.create({
      data: {
        id: newEntry.id,
        circleId: newEntry.circleId,
        memberId: newEntry.memberId,
        amount: newEntry.amount,
        dueDate: new Date(newEntry.dueDate),
        paidDate: new Date(newEntry.paidDate),
        previousHash: newEntry.previousHash,
        hash: newEntry.hash,
      },
    });

    res.status(201).json(saved);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to mark contribution as paid' });
  }
});

/** GET /contributions/verify/:circleId — Verify the hash chain for a circle */
router.get('/verify/:circleId', async (req: Request, res: Response) => {
  try {
    const entries = await prisma.ledgerEntry.findMany({
      where: { circleId: req.params.circleId },
      orderBy: { createdAt: 'asc' },
    });

    const mapped = entries.map((e) => ({
      id: e.id,
      circleId: e.circleId,
      memberId: e.memberId,
      amount: e.amount,
      dueDate: e.dueDate.toISOString(),
      paidDate: e.paidDate.toISOString(),
      previousHash: e.previousHash,
      hash: e.hash,
    }));

    const result = verifyChain(mapped);
    res.json({ ...result, entryCount: entries.length });
  } catch (err) {
    res.status(500).json({ error: 'Failed to verify chain' });
  }
});

/** POST /contributions/dispute — Flag a ledger entry as disputed */
router.post('/dispute', async (req: Request, res: Response) => {
  try {
    const { circleId, memberId, ledgerEntryId, reason } = req.body;
    if (!circleId || !memberId || !ledgerEntryId || !reason) {
      return res.status(400).json({ error: 'circleId, memberId, ledgerEntryId, and reason are required' });
    }

    const membership = await prisma.circleMembership.findUnique({
      where: { circleId_memberId: { circleId, memberId } },
    });
    if (!membership) {
      return res.status(403).json({ error: 'Not a member of this circle' });
    }

    const dispute = await prisma.dispute.create({
      data: { circleId, memberId, ledgerEntryId, reason },
      include: { member: true },
    });

    res.status(201).json(dispute);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create dispute' });
  }
});

export default router;
