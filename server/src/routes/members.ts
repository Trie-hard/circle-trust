// server/src/routes/members.ts
import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { calculateReliabilityScore } from '../services/scoringService';

const router = Router();
const prisma = new PrismaClient();

/** POST /members — Register a new member by phone number */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { phone, name } = req.body;
    if (!phone || !name) {
      return res.status(400).json({ error: 'phone and name are required' });
    }

    const member = await prisma.member.upsert({
      where: { phone },
      update: { name },
      create: { phone, name },
    });

    res.status(201).json(member);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to register member' });
  }
});

/** GET /members/:id — Get member profile */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const member = await prisma.member.findUnique({
      where: { id: req.params.id },
      include: {
        memberships: { include: { circle: true } },
      },
    });
    if (!member) return res.status(404).json({ error: 'Member not found' });
    res.json(member);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch member' });
  }
});

/** GET /members/by-phone/:phone — Lookup member by phone */
router.get('/by-phone/:phone', async (req: Request, res: Response) => {
  try {
    const member = await prisma.member.findUnique({
      where: { phone: decodeURIComponent(req.params.phone) },
      include: { memberships: { include: { circle: true } } },
    });
    if (!member) return res.status(404).json({ error: 'Member not found' });
    res.json(member);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch member' });
  }
});

/** GET /members/:id/score — Get reliability score for a member */
router.get('/:id/score', async (req: Request, res: Response) => {
  try {
    const memberId = req.params.id;

    // Gather all ledger entries for this member across circles, sorted by dueDate
    const entries = await prisma.ledgerEntry.findMany({
      where: { memberId },
      orderBy: { dueDate: 'asc' },
      select: { dueDate: true, paidDate: true },
    });

    const history = entries.map((e) => ({
      dueDate: e.dueDate.toISOString(),
      paidDate: e.paidDate ? e.paidDate.toISOString() : null,
    }));

    const breakdown = calculateReliabilityScore(history);

    const member = await prisma.member.findUnique({
      where: { id: memberId },
      select: { id: true, name: true, phone: true },
    });

    res.json({ member, ...breakdown });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to calculate score' });
  }
});

/** GET /members/:id/circles — Get circles a member belongs to */
router.get('/:id/circles', async (req: Request, res: Response) => {
  try {
    const memberships = await prisma.circleMembership.findMany({
      where: { memberId: req.params.id },
      include: {
        circle: {
          include: {
            contributionSchedules: { orderBy: { dueDate: 'asc' } },
          },
        },
      },
    });
    res.json(memberships);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch member circles' });
  }
});

export default router;
