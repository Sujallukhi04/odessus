import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { GET as getRules, POST as createRule } from '../app/api/rules/route';
import { GET as getRule, PATCH as updateRule, DELETE as deleteRule } from '../app/api/rules/[id]/route';
import { POST as evaluatePurchaseRoute } from '../app/api/evaluate/route';
import { GET as getLogs } from '../app/api/logs/route';
import { prisma } from '../lib/prisma';

describe('Module 4 - API Routes Integration Tests', () => {
  beforeAll(async () => {
    // Clean up test database tables before running API tests
    await prisma.evaluationLog.deleteMany({});
    await prisma.rule.deleteMany({});
  });

  afterAll(async () => {
    // Re-seed benchmark rules so DB remains populated after test runs
    await prisma.evaluationLog.deleteMany({});
    await prisma.rule.deleteMany({});
    await prisma.rule.createMany({
      data: [
        {
          name: 'Gold Loyalty Member $10 Flat Discount',
          category: 'LOYALTY',
          discountType: 'FIXED',
          discountValue: 10,
          priority: 1,
          stackable: true,
          active: true,
          conditions: { customerType: ['LOYALTY_MEMBER'], loyaltyTier: ['GOLD'] },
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
            dateRange: { start: '2026-11-01T00:00:00.000Z', end: '2026-12-31T23:59:59.999Z' },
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
          conditions: { minQuantity: 3 },
        },
        {
          name: 'Platinum VIP $50 Exclusive Flat Rate',
          category: 'LOYALTY',
          discountType: 'FIXED',
          discountValue: 50,
          priority: 10,
          stackable: false,
          active: true,
          conditions: { customerType: ['LOYALTY_MEMBER'], loyaltyTier: ['PLATINUM'] },
        },
      ],
    });
  });

  let createdRuleId: string;

  it('POST /api/rules returns 400 on invalid payload', async () => {
    const invalidReq = new Request('http://localhost:3000/api/rules', {
      method: 'POST',
      body: JSON.stringify({
        name: '',
        category: 'INVALID_CATEGORY',
        discountType: 'PERCENTAGE',
        discountValue: -10,
      }),
    });

    const res = await createRule(invalidReq);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe('Validation failed');
    expect(body.issues).toBeDefined();
  });

  it('POST /api/rules creates a valid rule (201)', async () => {
    const validReq = new Request('http://localhost:3000/api/rules', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Gold Member Mobile Discount',
        category: 'LOYALTY',
        discountType: 'PERCENTAGE',
        discountValue: 15,
        priority: 10,
        stackable: true,
        active: true,
        conditions: {
          customerType: ['LOYALTY_MEMBER'],
          loyaltyTier: ['GOLD'],
          channel: ['MOBILE_APP'],
        },
      }),
    });

    const res = await createRule(validReq);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.id).toBeDefined();
    expect(body.name).toBe('Gold Member Mobile Discount');
    expect(body.discountValue).toBe(15);
    createdRuleId = body.id;
  });

  it('GET /api/rules lists all rules (200)', async () => {
    const res = await getRules();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBe(1);
    expect(body[0].id).toBe(createdRuleId);
  });

  it('PATCH /api/rules/[id] updates rule priority and stackable status (200)', async () => {
    const updateReq = new Request(`http://localhost:3000/api/rules/${createdRuleId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        priority: 20,
        stackable: false,
      }),
    });

    const res = await updateRule(updateReq, { params: { id: createdRuleId } });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.priority).toBe(20);
    expect(body.stackable).toBe(false);
  });

  it('POST /api/evaluate evaluates purchase and saves EvaluationLog (200)', async () => {
    const evalReq = new Request('http://localhost:3000/api/evaluate', {
      method: 'POST',
      body: JSON.stringify({
        basePrice: 200,
        context: {
          customerType: 'LOYALTY_MEMBER',
          loyaltyTier: 'GOLD',
          channel: 'MOBILE_APP',
          quantity: 2,
        },
      }),
    });

    const res = await evaluatePurchaseRoute(evalReq);
    expect(res.status).toBe(200);
    const body = await res.json();

    expect(body.logId).toBeDefined();
    expect(body.basePrice).toBe(200);
    expect(body.totalDiscount).toBe(30); // 15% of 200 = 30
    expect(body.finalPrice).toBe(170);
    expect(body.appliedRuleIds).toContain(createdRuleId);
  });

  it('GET /api/logs lists recent evaluation logs (200)', async () => {
    const res = await getLogs(new Request('http://localhost:3000/api/logs'));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBe(1);
    expect(body[0].basePrice).toBe(200);
    expect(body[0].finalPrice).toBe(170);
  });

  it('DELETE /api/rules/[id] deactivates a rule (200)', async () => {
    const delReq = new Request(`http://localhost:3000/api/rules/${createdRuleId}`, {
      method: 'DELETE',
    });

    const res = await deleteRule(delReq, { params: { id: createdRuleId } });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.message).toBe('Rule deactivated');
    expect(body.rule.active).toBe(false);
  });
});
