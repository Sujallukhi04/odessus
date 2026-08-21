import { z } from 'zod';

export const RuleCategoryEnum = z.enum(['LOYALTY', 'CHANNEL', 'QUANTITY', 'SEASONAL']);
export const DiscountTypeEnum = z.enum(['PERCENTAGE', 'FIXED']);
export const CustomerTypeEnum = z.enum(['NEW', 'RETURNING', 'LOYALTY_MEMBER']);
export const LoyaltyTierEnum = z.enum(['SILVER', 'GOLD', 'PLATINUM']);
export const SalesChannelEnum = z.enum(['WEB', 'MOBILE_APP', 'CALL_CENTER', 'AGENT']);

export const RuleConditionsSchema = z
  .object({
    customerType: z.array(CustomerTypeEnum).optional(),
    loyaltyTier: z.array(LoyaltyTierEnum).optional(),
    channel: z.array(SalesChannelEnum).optional(),
    minQuantity: z.number().int().min(1).optional(),
    dateRange: z
      .object({
        start: z.string().optional(),
        end: z.string().optional(),
      })
      .optional(),
  })
  .passthrough();

export const CreateRuleSchema = z.object({
  name: z.string().min(1, 'Rule name is required'),
  category: RuleCategoryEnum,
  conditions: RuleConditionsSchema.default({}),
  discountType: DiscountTypeEnum,
  discountValue: z.number().positive('Discount value must be greater than 0'),
  priority: z.number().int().default(0),
  stackable: z.boolean().default(true),
  active: z.boolean().default(true),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
});

export const UpdateRuleSchema = CreateRuleSchema.partial();

export const PurchaseContextSchema = z.object({
  customerType: CustomerTypeEnum.optional(),
  loyaltyTier: LoyaltyTierEnum.optional(),
  channel: SalesChannelEnum.optional(),
  quantity: z.number().int().min(1).optional(),
  purchaseDate: z.string().optional(),
});

export const EvaluateRequestSchema = z.object({
  basePrice: z.number().min(0, 'Base price must be greater than or equal to 0'),
  context: PurchaseContextSchema.default({}),
});
