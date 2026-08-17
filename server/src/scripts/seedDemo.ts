// server/src/scripts/seedDemo.ts
/**
 * Deterministic demo seed script.
 * Creates a circle with 3 members, 6 contribution cycles, and marks most as paid.
 * Run with: npm run seed
 */
import dotenv from 'dotenv';
dotenv.config();

import { PrismaClient } from '@prisma/client';
import { nanoid } from 'nanoid';
import { appendEntry, toUtcMidnight, GENESIS_HASH } from '../services/ledgerService';

const prisma = new PrismaClient();

export async function seed() {
  console.log('🌱 Seeding demo data...');

  // Clean up existing demo data
  await prisma.ledgerEntry.deleteMany({});
  await prisma.dispute.deleteMany({});
  await prisma.contributionSchedule.deleteMany({});
  await prisma.circleMembership.deleteMany({});
  await prisma.circle.deleteMany({});
  await prisma.member.deleteMany({});

  // Create 3 members
  const amara = await prisma.member.create({
    data: { phone: '+254700000001', name: 'Amara Osei' },
  });
  const fatima = await prisma.member.create({
    data: { phone: '+254700000002', name: 'Fatima Diallo' },
  });
  const kofi = await prisma.member.create({
    data: { phone: '+254700000003', name: 'Kofi Mensah' },
  });

  // Create a circle
  const circle = await prisma.circle.create({
    data: {
      name: 'Nairobi Chama',
      contributionAmount: 50,
      frequency: 'monthly',
      startDate: toUtcMidnight(new Date('2024-01-01')),
      inviteCode: nanoid(10),
    },
  });

  // Add members with payout positions
  await prisma.circleMembership.createMany({
    data: [
      { circleId: circle.id, memberId: amara.id, payoutPosition: 1 },
      { circleId: circle.id, memberId: fatima.id, payoutPosition: 2 },
      { circleId: circle.id, memberId: kofi.id, payoutPosition: 3 },
    ],
  });

  // Generate 6 monthly contribution schedules
  const schedules = [];
  for (let i = 0; i < 6; i++) {
    const d = new Date(Date.UTC(2024, i, 1)); // Jan–Jun 2024
    schedules.push({ circleId: circle.id, dueDate: d, cycleIndex: i });
  }
  await prisma.contributionSchedule.createMany({ data: schedules });

  // Build ledger entries — Amara: all 6 on-time; Fatima: 5 on-time, 1 late; Kofi: 4 on-time
  const members = [
    { member: amara, payDates: [0, 1, 2, 3, 4, 5], lateCycles: [] },
    { member: fatima, payDates: [0, 1, 2, 3, 4, 5], lateCycles: [3] },
    { member: kofi, payDates: [0, 1, 2, 3], lateCycles: [] },
  ];

  let lastEntries: Record<string, typeof import('../services/ledgerService').appendEntry extends (...args: any) => infer R ? R : never | null> = {};

  for (const { member, payDates, lateCycles } of members) {
    let previousEntry: any = null;
    for (const cycleIdx of payDates) {
      const dueDate = schedules[cycleIdx].dueDate;
      const isLate = lateCycles.includes(cycleIdx);
      const paidDate = new Date(dueDate);
      if (isLate) paidDate.setUTCDate(paidDate.getUTCDate() + 5); // 5 days late

      // Chain within the circle (global chain per circle)
      const circleLast = await prisma.ledgerEntry.findFirst({
        where: { circleId: circle.id },
        orderBy: { createdAt: 'desc' },
      });

      const prevForChain = circleLast
        ? {
            id: circleLast.id,
            circleId: circleLast.circleId,
            memberId: circleLast.memberId,
            amount: circleLast.amount,
            dueDate: circleLast.dueDate.toISOString(),
            paidDate: circleLast.paidDate.toISOString(),
            previousHash: circleLast.previousHash,
            hash: circleLast.hash,
          }
        : null;

      const entry = appendEntry(prevForChain, {
        circleId: circle.id,
        memberId: member.id,
        amount: circle.contributionAmount,
        dueDate,
        paidDate,
      });

      await prisma.ledgerEntry.create({
        data: {
          id: entry.id,
          circleId: entry.circleId,
          memberId: entry.memberId,
          amount: entry.amount,
          dueDate: new Date(entry.dueDate),
          paidDate: new Date(entry.paidDate),
          previousHash: entry.previousHash,
          hash: entry.hash,
        },
      });
    }
  }

  // Add one dispute for demo
  const firstEntry = await prisma.ledgerEntry.findFirst({
    where: { circleId: circle.id },
    orderBy: { createdAt: 'asc' },
  });
  if (firstEntry) {
    await prisma.dispute.create({
      data: {
        circleId: circle.id,
        memberId: kofi.id,
        ledgerEntryId: firstEntry.id,
        reason: 'I transferred the funds on Dec 31 but it was recorded as Jan — need clarification on the date used.',
      },
    });
  }

  const totalEntries = await prisma.ledgerEntry.count();
  console.log(`✅ Seed complete:`);
  console.log(`   Circle: "${circle.name}" (invite code: ${circle.inviteCode})`);
  console.log(`   Members: ${amara.name}, ${fatima.name}, ${kofi.name}`);
  console.log(`   Ledger entries: ${totalEntries}`);
  console.log(`   Disputes: 1`);
  console.log(`\n   Member phones for demo:`);
  console.log(`   Amara: ${amara.phone}`);
  console.log(`   Fatima: ${fatima.phone}`);
  console.log(`   Kofi: ${kofi.phone}`);
}

if (process.argv[1] && process.argv[1].includes('seedDemo')) {
  seed()
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
