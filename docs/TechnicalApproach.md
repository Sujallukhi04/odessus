# Technical Approach & Architecture Specification

## 1. System Architecture Overview

The Discount / Pricing Rule Engine is structured as a modular Next.js App Router application with clear separation between API routes, domain evaluation services, and persistence layers.

```
[ Client / Tester UI ]
          │
          ▼
┌─────────────────────────────────────────────────────────┐
│ Next.js API Route (/api/evaluate)                      │
│ - Request Validation & Error Handling                   │
└─────────────────────────┬───────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────┐
│ RuleEngine Service (Domain Logic)                      │
│ - Condition Matching                                    │
│ - Category Best-Selection & Conflict Resolution         │
│ - Non-Stackable Overrides & Stacking Math               │
│ - Audit Log Payload Generator                           │
└─────────────────────────┬───────────────────────────────┘
                          │
            ┌─────────────┴─────────────┐
            ▼                           ▼
┌───────────────────────┐   ┌─────────────────────────┐
│ Prisma ORM            │   │ EvaluationLog Model     │
└───────────┬───────────┘   └─────────────────────────┘
            │
            ▼
┌───────────────────────┐
│ PostgreSQL Database   │
└───────────────────────┘
```

---

## 2. Schema Design & JSON Conditions Rationale

### Why JSON `conditions` Field?
Storing rule evaluation criteria inside a structured JSON column on the `Rule` model rather than normalized relational tables (`CustomerCondition`, `PurchaseContextCondition`) provides key technical advantages:
1. **Schema Flexibility**: New filtering attributes (e.g., promo codes, geographical region, customer tenure) can be added without database schema migrations.
2. **Performance**: Matching logic operates on pre-fetched JSON rules in-memory, avoiding expensive multi-table joins per price evaluation.
3. **Engine-Focused Budget**: Reduces schema boilerplate in a time-boxed environment to prioritize rule engine correctness and conflict resolution explainability.

### Structured `conditions` JSON Schema
```json
{
  "customerType": ["LOYALTY_MEMBER"],
  "loyaltyTier": ["GOLD", "PLATINUM"],
  "channel": ["CALL_CENTER", "MOBILE_APP"],
  "minQuantity": 3,
  "dateRange": {
    "start": "2026-01-01T00:00:00.000Z",
    "end": "2026-12-31T23:59:59.999Z"
  }
}
```

#### Matching Rules for `conditions` Attributes:
- **`customerType`** *(optional array)*: Customer type in purchase context must match any item in the array (OR match).
- **`loyaltyTier`** *(optional array)*: Required only if `customerType = LOYALTY_MEMBER`. Customer tier must match any item in the array (OR match).
- **`channel`** *(optional array)*: Purchase channel must match any item in array (OR match).
- **`minQuantity`** *(optional integer)*: Purchase quantity must satisfy `quantity >= minQuantity` (inclusive threshold).
- **`dateRange`** *(optional object)*: Overrides top-level `startDate`/`endDate` if present. Purchase date must satisfy `start <= purchaseDate <= end`.
- **Absent Key Rule**: Any key omitted from `conditions` (or set to `null`/`undefined`) is treated as wildcard / no restriction and automatically matches.

### Rule Categorization Strategy & Justification
- **`SEASONAL` Category for Promotional Windows**: Rules defined by a specific time frame with channel restrictions (e.g. Call Center + promo date range) are assigned the `SEASONAL` category. Because the primary business trigger is a seasonal/promotional window (with channel as an additional condition filter), categorizing as `SEASONAL` enables clear cross-category stacking against pure `CHANNEL` or `LOYALTY` rules without category conflict.

---

## 3. Prisma Schema Reference

The database models configured in [`prisma/schema.prisma`](file:///e:/task/prisma/schema.prisma):

```prisma
enum RuleCategory {
  LOYALTY
  CHANNEL
  QUANTITY
  SEASONAL
}

enum DiscountType {
  PERCENTAGE
  FIXED
}

enum CustomerType {
  NEW
  RETURNING
  LOYALTY_MEMBER
}

enum LoyaltyTier {
  SILVER
  GOLD
  PLATINUM
}

enum SalesChannel {
  WEB
  MOBILE_APP
  CALL_CENTER
  AGENT
}

model Rule {
  id            String       @id @default(cuid())
  name          String
  category      RuleCategory
  conditions    Json
  discountType  DiscountType
  discountValue Float
  priority      Int          @default(0)
  stackable     Boolean      @default(true)
  active        Boolean      @default(true)
  startDate     DateTime?
  endDate       DateTime?
  createdAt     DateTime     @default(now())
  updatedAt     DateTime     @updatedAt

  @@map("rules")
}

model EvaluationLog {
  id             String   @id @default(cuid())
  context        Json
  basePrice      Float
  matchedRuleIds Json
  appliedRuleIds Json
  rejectedRules  Json
  totalDiscount  Float
  finalPrice     Float
  createdAt      DateTime @default(now())

  @@map("evaluation_logs")
}
```

---

## 4. Step-by-Step Conflict Resolution Algorithm

The rule engine processes a purchase evaluation in 5 explicit steps:

```
[ Active Rules ] ──► Step 1: Filter Condition Matches
                           │
                           ▼
                    Step 2: Category Winner Selection (Highest Discount -> High Priority -> Low ID)
                           │
                           ▼
                    Step 3: Check Non-Stackable Override
                     ├── If Non-Stackable Winner exists ──► Apply only that rule
                     └── Else (All Stackable)            ──► Step 4: Stack Category Winners
                           │
                           ▼
                    Step 5: Round Final Price & Persist EvaluationLog
```

1. **Step 1 — Condition Matching**:
   Fetch all `active = true` rules. Evaluate each rule's `conditions` JSON object and top-level date range against the input purchase context. Collect all matching rules as `matchedRules`.

2. **Step 2 — Category Best-Selection**:
   Group `matchedRules` by `category` (`LOYALTY`, `CHANNEL`, `QUANTITY`, `SEASONAL`).
   Within each category:
   - Compute the potential discount value for each matching rule against `basePrice`.
   - Pick the single rule yielding the highest discount value.
   - **Tie-break**: If calculated discounts are equal, choose the rule with higher `priority`. If still tied, choose the rule with the lower `id` lexicographically.
   - Retain the category winner as `survivingCategoryRules`. Record all unselected category rules in `rejectedRules` with reason `"Replaced by higher-value rule in category <CATEGORY>"`.

3. **Step 3 — Non-Stackable Override Check**:
   Inspect `survivingCategoryRules`:
   - If any surviving rule has `stackable = false`:
     - Select the single non-stackable rule offering the highest discount value (tie-broken by higher priority, then lower ID).
     - Discard all other rules across ALL categories with reason `"Overridden by non-stackable rule <RULE_ID>"`.
     - Set `appliedRules = [winningNonStackableRule]`.
   - If all surviving rules have `stackable = true`:
     - Set `appliedRules = survivingCategoryRules`.

4. **Step 4 — Discount Stacking & Final Price Calculation**:
   Sum total discounts from `appliedRules`:
   - `PERCENTAGE` discount = `basePrice * (discountValue / 100)`
   - `FIXED` discount = `discountValue`
   - Total discount is capped such that `finalPrice` never drops below `0.00`.
   - Round `totalDiscount` and `finalPrice` to **2 decimal places** (round-half-up).

5. **Step 5 — Explainable Audit Logging**:
   Construct and save an `EvaluationLog` entry containing:
   - `context`: Input context payload
   - `basePrice`: Base price before discount
   - `matchedRuleIds`: Array of all rule IDs matching Step 1 conditions
   - `appliedRuleIds`: Array of rule IDs actually applied in Step 4
   - `rejectedRules`: Array of `{ ruleId, ruleName, category, reason }`
   - `totalDiscount`: Calculated total discount
   - `finalPrice`: Final computed price

---

## 5. Explainability & Audit Logging Rationale

Pricing logic in commercial platforms requires strict auditability and transparency:
- **`matchedRuleIds`**: Proves that the engine correctly identified all eligible rules given the customer context.
- **`appliedRuleIds`**: Identifies exactly which rules contributed to the final invoice line item.
- **`rejectedRules`**: Gives customer support and business users immediate clarity into why expected discounts were skipped (e.g. category conflict, non-stackable override), eliminating "black box" pricing mystery.

---

## 6. API Endpoint Contract (`POST /api/evaluate`)

### Request Payload
```json
{
  "basePrice": 100.00,
  "customerType": "LOYALTY_MEMBER",
  "loyaltyTier": "GOLD",
  "channel": "MOBILE_APP",
  "quantity": 3,
  "purchaseDate": "2026-08-21T17:00:00.000Z"
}
```

### Response Payload
```json
{
  "logId": "cuid...",
  "basePrice": 100.00,
  "totalDiscount": 25.00,
  "finalPrice": 75.00,
  "appliedRules": [
    {
      "id": "clx123...",
      "name": "Gold Loyalty 15% Off",
      "category": "LOYALTY",
      "discountType": "PERCENTAGE",
      "discountValue": 15,
      "calculatedDiscount": 15.00
    },
    {
      "id": "clx456...",
      "name": "Mobile App $10 Off",
      "category": "CHANNEL",
      "discountType": "FIXED",
      "discountValue": 10,
      "calculatedDiscount": 10.00
    }
  ],
  "rejectedRules": [
    {
      "ruleId": "clx789...",
      "ruleName": "Silver Loyalty 5% Off",
      "category": "LOYALTY",
      "reason": "Replaced by higher-value rule in category LOYALTY"
    }
  ],
  "timestamp": "2026-08-21T17:14:00.000Z"
}
```
