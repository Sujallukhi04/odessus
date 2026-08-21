import { describe, it, expect } from 'vitest';
import {
  evaluatePurchase,
  matchesConditions,
  Rule,
  PurchaseContext,
} from '../lib/rule-engine/evaluate';

describe('Rule Engine - matchesConditions', () => {
  const baseRule: Rule = {
    id: 'rule-1',
    name: 'Test Rule',
    category: 'LOYALTY',
    conditions: {},
    discountType: 'PERCENTAGE',
    discountValue: 10,
    priority: 1,
    stackable: true,
    active: true,
  };

  it('returns false if rule is inactive', () => {
    const rule = { ...baseRule, active: false };
    expect(matchesConditions(rule, {})).toBe(false);
  });

  it('returns true if no conditions are specified (wildcard)', () => {
    expect(matchesConditions(baseRule, { customerType: 'NEW' })).toBe(true);
  });

  it('matches customerType array', () => {
    const rule = {
      ...baseRule,
      conditions: { customerType: ['LOYALTY_MEMBER', 'RETURNING'] },
    };
    expect(matchesConditions(rule, { customerType: 'LOYALTY_MEMBER' })).toBe(true);
    expect(matchesConditions(rule, { customerType: 'NEW' })).toBe(false);
  });

  it('matches loyaltyTier only if customerType is LOYALTY_MEMBER', () => {
    const rule = {
      ...baseRule,
      conditions: {
        customerType: ['LOYALTY_MEMBER'],
        loyaltyTier: ['GOLD', 'PLATINUM'],
      },
    };
    expect(
      matchesConditions(rule, { customerType: 'LOYALTY_MEMBER', loyaltyTier: 'GOLD' })
    ).toBe(true);
    expect(
      matchesConditions(rule, { customerType: 'LOYALTY_MEMBER', loyaltyTier: 'SILVER' })
    ).toBe(false);
    expect(
      matchesConditions(rule, { customerType: 'NEW', loyaltyTier: 'GOLD' })
    ).toBe(false);
  });

  it('evaluates minQuantity inclusive >= threshold', () => {
    const rule = { ...baseRule, conditions: { minQuantity: 3 } };
    expect(matchesConditions(rule, { quantity: 3 })).toBe(true);
    expect(matchesConditions(rule, { quantity: 5 })).toBe(true);
    expect(matchesConditions(rule, { quantity: 2 })).toBe(false);
  });

  it('evaluates dateRange correctly', () => {
    const rule = {
      ...baseRule,
      conditions: {
        dateRange: {
          start: '2026-01-01T00:00:00Z',
          end: '2026-12-31T23:59:59Z',
        },
      },
    };
    expect(matchesConditions(rule, { purchaseDate: '2026-06-01T12:00:00Z' })).toBe(true);
    expect(matchesConditions(rule, { purchaseDate: '2025-12-31T23:59:59Z' })).toBe(false);
  });
});

describe('Rule Engine - evaluatePurchase Conflict Resolution', () => {
  it('selects single highest value winner per category with deterministic tie-breaks', () => {
    const rules: Rule[] = [
      {
        id: 'rule-a',
        name: 'Loyalty 10%',
        category: 'LOYALTY',
        conditions: {},
        discountType: 'PERCENTAGE',
        discountValue: 10, // $10 on $100
        priority: 1,
        stackable: true,
        active: true,
      },
      {
        id: 'rule-b',
        name: 'Loyalty $15',
        category: 'LOYALTY',
        conditions: {},
        discountType: 'FIXED',
        discountValue: 15, // $15 on $100 -> higher value wins
        priority: 1,
        stackable: true,
        active: true,
      },
    ];

    const context: PurchaseContext = {};
    const result = evaluatePurchase(context, rules, 100);

    expect(result.matchedRuleIds).toEqual(['rule-a', 'rule-b']);
    expect(result.appliedRuleIds).toEqual(['rule-b']);
    expect(result.totalDiscount).toBe(15);
    expect(result.finalPrice).toBe(85);
    expect(result.rejectedRules).toHaveLength(1);
    expect(result.rejectedRules[0]).toEqual({
      ruleId: 'rule-a',
      reason: 'Replaced by higher-value rule in category LOYALTY',
    });
  });

  it('tie-breaks by priority desc then lower ID asc', () => {
    const rules: Rule[] = [
      {
        id: 'rule-2',
        name: 'Channel 10%',
        category: 'CHANNEL',
        conditions: {},
        discountType: 'PERCENTAGE',
        discountValue: 10,
        priority: 2, // Higher priority wins
        stackable: true,
        active: true,
      },
      {
        id: 'rule-1',
        name: 'Channel $10',
        category: 'CHANNEL',
        conditions: {},
        discountType: 'FIXED',
        discountValue: 10,
        priority: 1,
        stackable: true,
        active: true,
      },
    ];

    const result = evaluatePurchase({}, rules, 100);
    expect(result.appliedRuleIds).toEqual(['rule-2']);
  });

  it('enforces non-stackable override', () => {
    const rules: Rule[] = [
      {
        id: 'rule-stackable-1',
        name: 'Loyalty 10%',
        category: 'LOYALTY',
        conditions: {},
        discountType: 'PERCENTAGE',
        discountValue: 10,
        priority: 1,
        stackable: true,
        active: true,
      },
      {
        id: 'rule-non-stackable',
        name: 'Exclusive Channel $30 Off',
        category: 'CHANNEL',
        conditions: {},
        discountType: 'FIXED',
        discountValue: 30,
        priority: 5,
        stackable: false, // Non-stackable
        active: true,
      },
    ];

    const result = evaluatePurchase({}, rules, 100);
    expect(result.appliedRuleIds).toEqual(['rule-non-stackable']);
    expect(result.totalDiscount).toBe(30);
    expect(result.finalPrice).toBe(70);
    expect(result.rejectedRules[0]).toEqual({
      ruleId: 'rule-stackable-1',
      reason: 'Overridden by non-stackable rule rule-non-stackable',
    });
  });

  it('stacks multiple category winners and rounds to 2 decimal places', () => {
    const rules: Rule[] = [
      {
        id: 'rule-loyalty',
        name: 'Gold Loyalty 12.5%',
        category: 'LOYALTY',
        conditions: {},
        discountType: 'PERCENTAGE',
        discountValue: 12.5, // $12.50
        priority: 1,
        stackable: true,
        active: true,
      },
      {
        id: 'rule-channel',
        name: 'Mobile App $5.33 Off',
        category: 'CHANNEL',
        conditions: {},
        discountType: 'FIXED',
        discountValue: 5.33, // $5.33
        priority: 1,
        stackable: true,
        active: true,
      },
    ];

    const result = evaluatePurchase({}, rules, 100);
    expect(result.appliedRuleIds).toEqual(['rule-loyalty', 'rule-channel']);
    expect(result.totalDiscount).toBe(17.83);
    expect(result.finalPrice).toBe(82.17);
  });

  it('caps total discount so final price does not go below 0', () => {
    const rules: Rule[] = [
      {
        id: 'rule-big',
        name: 'Mega Promo $150 Off',
        category: 'SEASONAL',
        conditions: {},
        discountType: 'FIXED',
        discountValue: 150,
        priority: 1,
        stackable: true,
        active: true,
      },
    ];

    const result = evaluatePurchase({}, rules, 100);
    expect(result.appliedRuleIds).toEqual(['rule-big']);
    expect(result.totalDiscount).toBe(100);
    expect(result.finalPrice).toBe(0);
  });
});
