import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding pricing rules...');

  await prisma.evaluationLog.deleteMany({});
  await prisma.rule.deleteMany({});

  const rules = [
    {
      name: 'Gold Loyalty Member $10 Flat Discount',
      category: 'LOYALTY',
      discountType: 'FIXED',
      discountValue: 10,
      priority: 1,
      stackable: true,
      active: true,
      conditions: {
        customerType: ['LOYALTY_MEMBER'],
        loyaltyTier: ['GOLD'],
      },
    },
    {
      name: 'Call Center Promotional Window 15% Discount',
      category: 'SEASONAL',
      discountType: 'PERCENTAGE',
      discountValue: 15,
      priority: 2,
      stackable: true,
      active: true,
      conditions: {
        channel: ['CALL_CENTER'],
        dateRange: {
          start: '2026-11-01T00:00:00.000Z',
          end: '2026-12-31T23:59:59.999Z',
        },
      },
    },
    {
      name: 'Bulk Purchase 3+ Items 5% Discount',
      category: 'QUANTITY',
      discountType: 'PERCENTAGE',
      discountValue: 5,
      priority: 1,
      stackable: true,
      active: true,
      conditions: {
        minQuantity: 3,
      },
    },
    {
      name: 'Platinum VIP $50 Exclusive Flat Rate',
      category: 'LOYALTY',
      discountType: 'FIXED',
      discountValue: 50,
      priority: 10,
      stackable: false,
      active: true,
      conditions: {
        customerType: ['LOYALTY_MEMBER'],
        loyaltyTier: ['PLATINUM'],
      },
    },
  ];

  for (const rule of rules) {
    const created = await prisma.rule.create({
      data: rule as any,
    });
    console.log(`Created rule: ${created.name} (${created.id})`);
  }

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
