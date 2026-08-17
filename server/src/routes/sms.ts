// server/src/routes/sms.ts
import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { sendContributionReminder } from '../services/smsService';
import { appendEntry, toUtcMidnight } from '../services/ledgerService';
import cron from 'node-cron';

const router = Router();
const prisma = new PrismaClient();

/**
 * POST /sms/webhook — Twilio incoming SMS webhook.
 * Handles "PAID" replies from members.
 */
router.post('/webhook', async (req: Request, res: Response) => {
  try {
    const body: string = (req.body.Body || '').trim().toUpperCase();
    const fromPhone: string = req.body.From || '';

    if (!fromPhone) {
      return res.status(400).send('<Response><Message>Invalid request</Message></Response>');
    }

    if (body === 'PAID') {
      const member = await prisma.member.findUnique({ where: { phone: fromPhone } });
      if (!member) {
        return res.type('text/xml').send(
          '<Response><Message>Phone number not registered with CircleTrust. Please sign up at app.circletrust.co</Message></Response>'
        );
      }

      const today = toUtcMidnight(new Date());

      // Find all upcoming/overdue due contributions for this member
      const memberships = await prisma.circleMembership.findMany({
        where: { memberId: member.id },
        include: { circle: true },
      });

      const dueContributions: Array<{
        circle: { id: string; name: string; contributionAmount: number };
        schedule: { id: string; dueDate: Date };
      }> = [];

      for (const m of memberships) {
        const schedule = await prisma.contributionSchedule.findFirst({
          where: {
            circleId: m.circleId,
            dueDate: { lte: new Date(today.getTime() + 86400000) }, // due today or past
          },
          orderBy: { dueDate: 'asc' },
        });
        if (!schedule) continue;

        // Check not already paid
        const alreadyPaid = await prisma.ledgerEntry.findFirst({
          where: { circleId: m.circleId, memberId: member.id, dueDate: schedule.dueDate },
        });
        if (!alreadyPaid) {
          dueContributions.push({ circle: m.circle, schedule });
        }
      }

      if (dueContributions.length === 0) {
        return res.type('text/xml').send(
          '<Response><Message>No pending contributions found for your account. Thanks!</Message></Response>'
        );
      }

      if (dueContributions.length === 1) {
        // Auto-mark as paid
        const { circle, schedule } = dueContributions[0];
        await markPaidViaSms(member.id, circle, schedule);
        return res.type('text/xml').send(
          `<Response><Message>✅ Recorded! Your ${circle.name} contribution of $${circle.contributionAmount} has been marked as paid. Thank you!</Message></Response>`
        );
      }

      // Multiple due — ask which circle
      const circleList = dueContributions
        .map((d, i) => `${i + 1}. ${d.circle.name}`)
        .join(', ');
      return res.type('text/xml').send(
        `<Response><Message>You have contributions due in multiple circles: ${circleList}. Reply with the circle name or number to mark which one as paid.</Message></Response>`
      );
    }

    // Try to match a circle name or number reply
    const member = await prisma.member.findUnique({ where: { phone: fromPhone } });
    if (member) {
      // Find if the message matches a circle name
      const memberships = await prisma.circleMembership.findMany({
        where: { memberId: member.id },
        include: { circle: true },
      });
      const match = memberships.find(
        (m) => m.circle.name.toUpperCase() === body || m.payoutPosition.toString() === body
      );
      if (match) {
        const today = toUtcMidnight(new Date());
        const schedule = await prisma.contributionSchedule.findFirst({
          where: {
            circleId: match.circleId,
            dueDate: { lte: new Date(today.getTime() + 86400000) },
          },
          orderBy: { dueDate: 'asc' },
        });
        if (schedule) {
          const alreadyPaid = await prisma.ledgerEntry.findFirst({
            where: { circleId: match.circleId, memberId: member.id, dueDate: schedule.dueDate },
          });
          if (!alreadyPaid) {
            await markPaidViaSms(member.id, match.circle, schedule);
            return res.type('text/xml').send(
              `<Response><Message>✅ Recorded! Your ${match.circle.name} contribution has been marked as paid.</Message></Response>`
            );
          }
        }
      }
    }

    // Default response
    res.type('text/xml').send(
      '<Response><Message>CircleTrust: Reply PAID to mark your next due contribution as paid, or visit the app to manage your circles.</Message></Response>'
    );
  } catch (err) {
    console.error('[SMS webhook]', err);
    res.type('text/xml').send(
      '<Response><Message>Sorry, something went wrong. Please try again later.</Message></Response>'
    );
  }
});

/** POST /sms/send-reminders — Manually trigger reminders (also called by cron) */
router.post('/send-reminders', async (_req: Request, res: Response) => {
  try {
    const count = await sendDueReminders();
    res.json({ message: `Sent ${count} reminder(s)` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to send reminders' });
  }
});

// ── Cron job: send reminders daily at 9 AM ─────────────────────────────────
cron.schedule('0 9 * * *', async () => {
  console.log('[Cron] Sending daily contribution reminders...');
  const count = await sendDueReminders();
  console.log(`[Cron] Sent ${count} reminder(s)`);
});

async function sendDueReminders(): Promise<number> {
  const tomorrow = toUtcMidnight(new Date());
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);

  const schedules = await prisma.contributionSchedule.findMany({
    where: { dueDate: tomorrow },
    include: { circle: { include: { memberships: { include: { member: true } } } } },
  });

  let count = 0;
  for (const schedule of schedules) {
    for (const membership of schedule.circle.memberships) {
      const alreadyPaid = await prisma.ledgerEntry.findFirst({
        where: {
          circleId: schedule.circleId,
          memberId: membership.memberId,
          dueDate: schedule.dueDate,
        },
      });
      if (!alreadyPaid) {
        await sendContributionReminder(
          membership.member.phone,
          membership.member.name,
          schedule.circle.name,
          schedule.circle.contributionAmount,
          schedule.dueDate
        );
        count++;
      }
    }
  }
  return count;
}

async function markPaidViaSms(
  memberId: string,
  circle: { id: string; contributionAmount: number },
  schedule: { id: string; dueDate: Date }
) {
  const lastEntry = await prisma.ledgerEntry.findFirst({
    where: { circleId: circle.id },
    orderBy: { createdAt: 'desc' },
  });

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
    circleId: circle.id,
    memberId,
    amount: circle.contributionAmount,
    dueDate: schedule.dueDate,
    paidDate: toUtcMidnight(new Date()),
  });

  await prisma.ledgerEntry.create({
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
}

export default router;
