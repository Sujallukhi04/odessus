export type RuleCategory = 'LOYALTY' | 'CHANNEL' | 'QUANTITY' | 'SEASONAL';
export type DiscountType = 'PERCENTAGE' | 'FIXED';
export type CustomerType = 'NEW' | 'RETURNING' | 'LOYALTY_MEMBER';
export type LoyaltyTier = 'SILVER' | 'GOLD' | 'PLATINUM';
export type SalesChannel = 'WEB' | 'MOBILE_APP' | 'CALL_CENTER' | 'AGENT';

export interface RuleConditions {
  customerType?: CustomerType[];
  loyaltyTier?: LoyaltyTier[];
  channel?: SalesChannel[];
  minQuantity?: number;
  dateRange?: {
    start?: string | Date;
    end?: string | Date;
  };
}

export interface Rule {
  id: string;
  name: string;
  category: RuleCategory;
  conditions: RuleConditions | any;
  discountType: DiscountType;
  discountValue: number;
  priority: number;
  stackable: boolean;
  active: boolean;
  startDate?: string | Date | null;
  endDate?: string | Date | null;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface PurchaseContext {
  customerType?: CustomerType;
  loyaltyTier?: LoyaltyTier;
  channel?: SalesChannel;
  quantity?: number;
  purchaseDate?: string | Date;
}

export interface RejectedRuleReason {
  ruleId: string;
  reason: string;
}

export interface AppliedRuleDetail {
  id: string;
  name: string;
  category: RuleCategory;
  discountType: DiscountType;
  discountValue: number;
  calculatedDiscount: number;
}

export interface EvaluationResult {
  matchedRuleIds: string[];
  appliedRuleIds: string[];
  rejectedRules: RejectedRuleReason[];
  totalDiscount: number;
  finalPrice: number;
  appliedRulesDetails?: AppliedRuleDetail[];
}

/**
 * Rounds a monetary value to 2 decimal places using round-half-up math.
 */
export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Calculates the raw un-capped discount amount for a single rule against a base price.
 */
export function calculateRuleDiscount(rule: Rule, basePrice: number): number {
  if (basePrice <= 0 || rule.discountValue <= 0) return 0;
  if (rule.discountType === 'PERCENTAGE') {
    return (basePrice * rule.discountValue) / 100;
  }
  if (rule.discountType === 'FIXED') {
    return rule.discountValue;
  }
  return 0;
}

/**
 * Evaluates whether a rule's conditions match the provided purchase context.
 */
export function matchesConditions(rule: Rule, context: PurchaseContext): boolean {
  if (!rule.active) {
    return false;
  }

  const evalDate = context.purchaseDate ? new Date(context.purchaseDate) : new Date();
  const evalTime = evalDate.getTime();

  if (isNaN(evalTime)) {
    return false;
  }

  const condDateRange = rule.conditions?.dateRange || {};

  // Extract start date candidate from dateRange (start / startDate / from) or top-level rule.startDate
  const rawStart = condDateRange.start ?? condDateRange.startDate ?? condDateRange.from ?? rule.startDate;
  if (rawStart) {
    const startTime = new Date(rawStart).getTime();
    if (!isNaN(startTime) && evalTime < startTime) {
      return false;
    }
  }

  // Extract end date candidate from dateRange (end / endDate / to) or top-level rule.endDate
  const rawEnd = condDateRange.end ?? condDateRange.endDate ?? condDateRange.to ?? rule.endDate;
  if (rawEnd) {
    const endTime = new Date(rawEnd).getTime();
    if (!isNaN(endTime) && evalTime > endTime) {
      return false;
    }
  }

  const cond = rule.conditions || {};

  // Customer Type check
  if (Array.isArray(cond.customerType) && cond.customerType.length > 0) {
    if (!context.customerType || !cond.customerType.includes(context.customerType)) {
      return false;
    }
  }

  // Loyalty Tier check (loyaltyTier is evaluated if customerType = LOYALTY_MEMBER)
  if (Array.isArray(cond.loyaltyTier) && cond.loyaltyTier.length > 0) {
    if (context.customerType === 'LOYALTY_MEMBER') {
      if (!context.loyaltyTier || !cond.loyaltyTier.includes(context.loyaltyTier)) {
        return false;
      }
    } else {
      // Rule requires specific loyalty tier, but customer is not a loyalty member
      return false;
    }
  }

  // Channel check
  if (Array.isArray(cond.channel) && cond.channel.length > 0) {
    if (!context.channel || !cond.channel.includes(context.channel)) {
      return false;
    }
  }

  // Minimum Quantity check
  if (typeof cond.minQuantity === 'number') {
    const qty = context.quantity ?? 1;
    if (qty < cond.minQuantity) {
      return false;
    }
  }

  return true;
}

/**
 * Pure evaluation function for computing final prices, applied rules, and rejected rule audit logs.
 */
export function evaluatePurchase(
  context: PurchaseContext,
  rules: Rule[],
  basePrice: number
): EvaluationResult {
  const safeBasePrice = Math.max(0, basePrice);

  if (safeBasePrice === 0) {
    return {
      matchedRuleIds: [],
      appliedRuleIds: [],
      rejectedRules: [],
      totalDiscount: 0,
      finalPrice: 0,
      appliedRulesDetails: [],
    };
  }

  // Step 1: Collect matching rules
  const matchedRules = rules.filter((rule) => matchesConditions(rule, context));
  const matchedRuleIds = matchedRules.map((rule) => rule.id);

  if (matchedRules.length === 0) {
    return {
      matchedRuleIds: [],
      appliedRuleIds: [],
      rejectedRules: [],
      totalDiscount: 0,
      finalPrice: roundCurrency(safeBasePrice),
      appliedRulesDetails: [],
    };
  }

  const rejectedRules: RejectedRuleReason[] = [];

  // Step 2: Group matched rules by category and select 1 winner per category
  const categories: RuleCategory[] = ['LOYALTY', 'CHANNEL', 'QUANTITY', 'SEASONAL'];
  const categoryWinners: Rule[] = [];

  for (const cat of categories) {
    const catRules = matchedRules.filter((r) => r.category === cat);
    if (catRules.length === 0) continue;

    // Sort by: calculated discount desc -> priority desc -> id asc (deterministic)
    catRules.sort((a, b) => {
      const discountA = calculateRuleDiscount(a, safeBasePrice);
      const discountB = calculateRuleDiscount(b, safeBasePrice);
      if (discountB !== discountA) {
        return discountB - discountA;
      }
      if (b.priority !== a.priority) {
        return b.priority - a.priority;
      }
      return a.id.localeCompare(b.id);
    });

    const winner = catRules[0];
    categoryWinners.push(winner);

    // Reject all other rules in this category
    for (let i = 1; i < catRules.length; i++) {
      rejectedRules.push({
        ruleId: catRules[i].id,
        reason: `Replaced by higher-value rule in category ${cat}`,
      });
    }
  }

  // Step 3: Apply non-stackable-wins-outright check
  const nonStackableWinners = categoryWinners.filter((r) => !r.stackable);
  let appliedRules: Rule[] = [];

  if (nonStackableWinners.length > 0) {
    // Sort non-stackable winners: discount desc -> priority desc -> id asc
    nonStackableWinners.sort((a, b) => {
      const discountA = calculateRuleDiscount(a, safeBasePrice);
      const discountB = calculateRuleDiscount(b, safeBasePrice);
      if (discountB !== discountA) {
        return discountB - discountA;
      }
      if (b.priority !== a.priority) {
        return b.priority - a.priority;
      }
      return a.id.localeCompare(b.id);
    });

    const nonStackableWinner = nonStackableWinners[0];
    appliedRules = [nonStackableWinner];

    // Reject all other category winners
    for (const rule of categoryWinners) {
      if (rule.id !== nonStackableWinner.id) {
        rejectedRules.push({
          ruleId: rule.id,
          reason: `Overridden by non-stackable rule ${nonStackableWinner.id}`,
        });
      }
    }
  } else {
    // All category winners are stackable
    appliedRules = categoryWinners;
  }

  // Step 4: Compute discount amounts
  let sumDiscount = 0;
  const appliedRulesDetails: AppliedRuleDetail[] = [];

  for (const rule of appliedRules) {
    const rawDiscount = calculateRuleDiscount(rule, safeBasePrice);
    sumDiscount += rawDiscount;
    appliedRulesDetails.push({
      id: rule.id,
      name: rule.name,
      category: rule.category,
      discountType: rule.discountType,
      discountValue: rule.discountValue,
      calculatedDiscount: roundCurrency(rawDiscount),
    });
  }

  // Cap total discount at basePrice
  const totalDiscountAmount = Math.min(safeBasePrice, sumDiscount);
  const rawFinalPrice = Math.max(0, safeBasePrice - totalDiscountAmount);

  // Step 5: Round total discount & final price to 2 decimals, floor at 0
  const totalDiscount = roundCurrency(totalDiscountAmount);
  const finalPrice = roundCurrency(rawFinalPrice);

  return {
    matchedRuleIds,
    appliedRuleIds: appliedRules.map((r) => r.id),
    rejectedRules,
    totalDiscount,
    finalPrice,
    appliedRulesDetails,
  };
}
