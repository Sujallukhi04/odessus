import { describe, it, expect } from 'vitest';
import {
  evaluatePurchase,
  matchesConditions,
  Rule,
  PurchaseContext,
} from './evaluate';

describe('Rule Engine Unit Tests - evaluatePurchase & matchesConditions', () => {
  const baseRule: Rule = {
    id: 'rule-base',
    name: 'Base Test Rule',
    category: 'LOYALTY',
    conditions: {},
    discountType: 'PERCENTAGE',
    discountValue: 10,
    priority: 1,
    stackable: true,
    active: true,
  };

  // Test Case 1: Single rule matches -> applies correctly
  it('1. Single rule matches and applies correctly', () => {
    const rules: Rule[] = [
      {
        ...baseRule,
        id: 'rule-1',
        name: 'Gold Member $10 Flat Discount',
        category: 'LOYALTY',
        discountType: 'FIXED',
        discountValue: 10,
        conditions: {
          customerType: ['LOYALTY_MEMBER'],
          loyaltyTier: ['GOLD'],
        },
      },
    ];

    const context: PurchaseContext = {
      customerType: 'LOYALTY_MEMBER',
      loyaltyTier: 'GOLD',
    };

    const result = evaluatePurchase(context, rules, 100);
    expect(result.matchedRuleIds).toEqual(['rule-1']);
    expect(result.appliedRuleIds).toEqual(['rule-1']);
    expect(result.totalDiscount).toBe(10);
    expect(result.finalPrice).toBe(90);
  });

  // Test Case 2: No rules match -> finalPrice == basePrice, empty appliedRuleIds
  it('2. No rules match -> finalPrice equals basePrice, empty appliedRuleIds', () => {
    const rules: Rule[] = [
      {
        ...baseRule,
        id: 'rule-gold-only',
        conditions: {
          customerType: ['LOYALTY_MEMBER'],
          loyaltyTier: ['GOLD'],
        },
      },
    ];

    const context: PurchaseContext = {
      customerType: 'NEW',
    };

    const result = evaluatePurchase(context, rules, 100);
    expect(result.matchedRuleIds).toEqual([]);
    expect(result.appliedRuleIds).toEqual([]);
    expect(result.rejectedRules).toEqual([]);
    expect(result.totalDiscount).toBe(0);
    expect(result.finalPrice).toBe(100);
  });

  // Test Case 3: Two stackable rules from different categories -> both apply, discounts sum
  it('3. Two stackable rules from different categories both apply and sum discounts', () => {
    const rules: Rule[] = [
      {
        ...baseRule,
        id: 'rule-loyalty',
        name: 'Loyalty $10 Off',
        category: 'LOYALTY',
        discountType: 'FIXED',
        discountValue: 10,
        conditions: { customerType: ['LOYALTY_MEMBER'] },
      },
      {
        ...baseRule,
        id: 'rule-channel',
        name: 'Mobile Channel 15% Off',
        category: 'CHANNEL',
        discountType: 'PERCENTAGE',
        discountValue: 15, // 15% of $100 = $15
        conditions: { channel: ['MOBILE_APP'] },
      },
    ];

    const context: PurchaseContext = {
      customerType: 'LOYALTY_MEMBER',
      channel: 'MOBILE_APP',
    };

    const result = evaluatePurchase(context, rules, 100);
    expect(result.matchedRuleIds).toEqual(['rule-loyalty', 'rule-channel']);
    expect(result.appliedRuleIds).toEqual(['rule-loyalty', 'rule-channel']);
    expect(result.totalDiscount).toBe(25);
    expect(result.finalPrice).toBe(75);
  });

  // Test Case 4: Two rules in the SAME category match -> only higher-value applies
  it('4. Two rules in SAME category match -> only higher-value applies, lower-value rejected', () => {
    const rules: Rule[] = [
      {
        ...baseRule,
        id: 'rule-pct-10',
        name: 'Loyalty 10%',
        category: 'LOYALTY',
        discountType: 'PERCENTAGE',
        discountValue: 10, // $10 off $100
        priority: 1,
        conditions: { customerType: ['LOYALTY_MEMBER'] },
      },
      {
        ...baseRule,
        id: 'rule-fixed-15',
        name: 'Loyalty $15',
        category: 'LOYALTY',
        discountType: 'FIXED',
        discountValue: 15, // $15 off $100
        priority: 1,
        conditions: { customerType: ['LOYALTY_MEMBER'] },
      },
    ];

    const context: PurchaseContext = { customerType: 'LOYALTY_MEMBER' };
    const result = evaluatePurchase(context, rules, 100);

    expect(result.matchedRuleIds).toEqual(['rule-pct-10', 'rule-fixed-15']);
    expect(result.appliedRuleIds).toEqual(['rule-fixed-15']);
    expect(result.totalDiscount).toBe(15);
    expect(result.finalPrice).toBe(85);
    expect(result.rejectedRules).toEqual([
      {
        ruleId: 'rule-pct-10',
        reason: 'Replaced by higher-value rule in category LOYALTY',
      },
    ]);
  });

  // Test Case 5: A non-stackable rule + stackable rules all match -> only non-stackable applies
  it('5. Non-stackable rule + stackable rules all match -> only non-stackable applies', () => {
    const rules: Rule[] = [
      {
        ...baseRule,
        id: 'rule-loyalty',
        name: 'Stackable Loyalty $10',
        category: 'LOYALTY',
        discountType: 'FIXED',
        discountValue: 10,
        stackable: true,
      },
      {
        ...baseRule,
        id: 'rule-non-stackable',
        name: 'Exclusive $30 Channel Rate',
        category: 'CHANNEL',
        discountType: 'FIXED',
        discountValue: 30,
        priority: 5,
        stackable: false, // Non-stackable
      },
    ];

    const result = evaluatePurchase({}, rules, 100);
    expect(result.appliedRuleIds).toEqual(['rule-non-stackable']);
    expect(result.totalDiscount).toBe(30);
    expect(result.finalPrice).toBe(70);
    expect(result.rejectedRules).toEqual([
      {
        ruleId: 'rule-loyalty',
        reason: 'Overridden by non-stackable rule rule-non-stackable',
      },
    ]);
  });

  // Test Case 6: Rule with expired or future date range -> does not match, not in matchedRuleIds
  it('6. Rule outside date range (expired or future) does not match and is excluded from matchedRuleIds', () => {
    const rules: Rule[] = [
      {
        ...baseRule,
        id: 'rule-expired',
        name: 'Expired Rule',
        conditions: {
          dateRange: {
            start: '2025-01-01T00:00:00Z',
            end: '2025-12-31T23:59:59Z',
          },
        },
      },
      {
        ...baseRule,
        id: 'rule-future-promo',
        name: 'Call Center Promotional Window 15% Discount',
        conditions: {
          channel: ['CALL_CENTER'],
          dateRange: {
            start: '2026-11-01T00:00:00Z',
            end: '2026-12-31T23:59:59Z',
          },
        },
      },
    ];

    const context: PurchaseContext = {
      channel: 'CALL_CENTER',
      purchaseDate: '2026-08-21T12:00:00Z', // Before Nov 1, 2026 start date
    };

    const result = evaluatePurchase(context, rules, 100);
    expect(result.matchedRuleIds).toEqual([]);
    expect(result.appliedRuleIds).toEqual([]);
    expect(result.finalPrice).toBe(100);
  });

  // Test Case 7: Loyalty Member with no loyaltyTier specified but rule requires GOLD -> no match
  it('7. Loyalty Member with no loyaltyTier specified when rule requires GOLD -> no match', () => {
    const rules: Rule[] = [
      {
        ...baseRule,
        id: 'rule-gold-tier',
        conditions: {
          customerType: ['LOYALTY_MEMBER'],
          loyaltyTier: ['GOLD'],
        },
      },
    ];

    const context: PurchaseContext = {
      customerType: 'LOYALTY_MEMBER',
      // loyaltyTier is omitted
    };

    const result = evaluatePurchase(context, rules, 100);
    expect(result.matchedRuleIds).toEqual([]);
    expect(result.appliedRuleIds).toEqual([]);
    expect(result.finalPrice).toBe(100);
  });

  // Test Case 8: Quantity exactly at threshold (minQuantity: 3, quantity: 3) -> matches (boundary)
  it('8. Quantity exactly at threshold (minQuantity: 3, quantity: 3) -> matches', () => {
    const rules: Rule[] = [
      {
        ...baseRule,
        id: 'rule-qty-3',
        category: 'QUANTITY',
        discountType: 'PERCENTAGE',
        discountValue: 5,
        conditions: { minQuantity: 3 },
      },
    ];

    const context: PurchaseContext = { quantity: 3 };
    const result = evaluatePurchase(context, rules, 100);

    expect(result.matchedRuleIds).toEqual(['rule-qty-3']);
    expect(result.appliedRuleIds).toEqual(['rule-qty-3']);
    expect(result.totalDiscount).toBe(5);
    expect(result.finalPrice).toBe(95);
  });

  // Test Case 9: Quantity one below threshold (minQuantity: 3, quantity: 2) -> does not match (boundary)
  it('9. Quantity one below threshold (minQuantity: 3, quantity: 2) -> does not match', () => {
    const rules: Rule[] = [
      {
        ...baseRule,
        id: 'rule-qty-3',
        category: 'QUANTITY',
        discountType: 'PERCENTAGE',
        discountValue: 5,
        conditions: { minQuantity: 3 },
      },
    ];

    const context: PurchaseContext = { quantity: 2 };
    const result = evaluatePurchase(context, rules, 100);

    expect(result.matchedRuleIds).toEqual([]);
    expect(result.appliedRuleIds).toEqual([]);
    expect(result.finalPrice).toBe(100);
  });

  // Test Case 10: Discount stacking that would exceed basePrice -> final price floored at 0
  it('10. Discount stacking exceeding basePrice -> final price floored at 0', () => {
    const rules: Rule[] = [
      {
        ...baseRule,
        id: 'rule-super-discount',
        category: 'SEASONAL',
        discountType: 'FIXED',
        discountValue: 150, // $150 off $100
      },
    ];

    const result = evaluatePurchase({}, rules, 100);
    expect(result.matchedRuleIds).toEqual(['rule-super-discount']);
    expect(result.appliedRuleIds).toEqual(['rule-super-discount']);
    expect(result.totalDiscount).toBe(100);
    expect(result.finalPrice).toBe(0);
  });

  // Test Case 11: Inactive rule (active: false) -> excluded even if conditions match
  it('11. Inactive rule (active: false) -> excluded even if conditions match', () => {
    const rules: Rule[] = [
      {
        ...baseRule,
        id: 'rule-inactive',
        active: false,
        conditions: {},
      },
    ];

    const result = evaluatePurchase({}, rules, 100);
    expect(result.matchedRuleIds).toEqual([]);
    expect(result.appliedRuleIds).toEqual([]);
    expect(result.finalPrice).toBe(100);
  });

  // Test Case 12: Comprehensive Examiner Benchmark Scenario (Multi-category, same-category competition, dates, stacking)
  it('12. Comprehensive Examiner Benchmark Scenario exercising all 5 algorithm steps', () => {
    const rules: Rule[] = [
      {
        ...baseRule,
        id: 'rule-loyalty-fixed',
        name: 'Gold Loyalty Member $10 Flat Discount',
        category: 'LOYALTY',
        discountType: 'FIXED',
        discountValue: 10,
        priority: 1,
        stackable: true,
        conditions: { customerType: ['LOYALTY_MEMBER'], loyaltyTier: ['GOLD'] },
      },
      {
        ...baseRule,
        id: 'rule-loyalty-pct',
        name: 'Gold Loyalty Special 20% Discount',
        category: 'LOYALTY',
        discountType: 'PERCENTAGE',
        discountValue: 20, // $20 off $100 -> Beats $10 fixed in same category!
        priority: 2,
        stackable: true,
        conditions: { customerType: ['LOYALTY_MEMBER'], loyaltyTier: ['GOLD'] },
      },
      {
        ...baseRule,
        id: 'rule-seasonal-promo',
        name: 'Call Center Winter Promo 15% Discount',
        category: 'SEASONAL',
        discountType: 'PERCENTAGE',
        discountValue: 15, // $15 off $100
        priority: 2,
        stackable: true,
        conditions: {
          channel: ['CALL_CENTER'],
          dateRange: { start: '2026-11-01T00:00:00Z', end: '2026-12-31T23:59:59Z' },
        },
      },
      {
        ...baseRule,
        id: 'rule-qty-bulk',
        name: 'Bulk Purchase 3+ Items 5% Discount',
        category: 'QUANTITY',
        discountType: 'PERCENTAGE',
        discountValue: 5, // $5 off $100
        priority: 1,
        stackable: true,
        conditions: { minQuantity: 3 },
      },
      {
        ...baseRule,
        id: 'rule-expired-channel',
        name: 'Expired Web Promo $25 Off',
        category: 'CHANNEL',
        discountType: 'FIXED',
        discountValue: 25,
        priority: 5,
        stackable: true,
        conditions: {
          channel: ['CALL_CENTER'],
          dateRange: { start: '2025-01-01T00:00:00Z', end: '2025-12-31T23:59:59Z' },
        },
      },
    ];

    const context: PurchaseContext = {
      customerType: 'LOYALTY_MEMBER',
      loyaltyTier: 'GOLD',
      channel: 'CALL_CENTER',
      quantity: 3,
      purchaseDate: '2026-11-15T12:00:00Z',
    };

    const result = evaluatePurchase(context, rules, 100);

    // Step 1 check: Expired rule filtered out, 4 rules matched
    expect(result.matchedRuleIds).toEqual([
      'rule-loyalty-fixed',
      'rule-loyalty-pct',
      'rule-seasonal-promo',
      'rule-qty-bulk',
    ]);

    // Step 2 & 4 check: 3 category winners applied ($20 + $15 + $5 = $40 total discount)
    expect(result.appliedRuleIds).toEqual([
      'rule-loyalty-pct',
      'rule-qty-bulk',
      'rule-seasonal-promo',
    ]);

    // Step 5 check: Rule #1 rejected because Rule #2 beats it in LOYALTY category
    expect(result.rejectedRules).toEqual([
      {
        ruleId: 'rule-loyalty-fixed',
        reason: 'Replaced by higher-value rule in category LOYALTY',
      },
    ]);

    expect(result.totalDiscount).toBe(40);
    expect(result.finalPrice).toBe(60);
  });
});
