---
trigger: always_on
---

You are helping me build a Discount/Pricing Rule Engine as a timed technical exercise.

CONTEXT
A company runs an e-commerce/booking platform. Different customers get different final
prices for the same product depending on who they are and how they're buying. I need a
Rule Engine that, given a "purchase context," computes applicable discount(s) and the
final price.

Rules can be configured on:

- Customer attributes: Customer Type (New / Returning / Loyalty Member), Loyalty Tier
  (Silver / Gold / Platinum, only if Loyalty Member)
- Purchase context attributes: Sales Channel (Web / Mobile App / Call Center / Agent),
  Quantity threshold (e.g. "3+ items"), Date range (seasonal/promo windows)

CRITICAL REQUIREMENT — conflict resolution
More than one rule can match the same order at once (e.g. a Loyalty rule + a Channel
rule + a Seasonal rule). The engine must decide how they interact and must LOG which
rule(s) were applied and why, so the decision is explainable after the fact.

DECIDED STRATEGY (do not redesign this — implement it):

- Every rule has a `category`: LOYALTY | CHANNEL | QUANTITY | SEASONAL
- Every rule has `priority` (int, higher = stronger) and `stackable` (boolean)
- Step 1: Find all rules whose conditions match the purchase context.
- Step 2: Within each category, keep only the single highest-value matching rule
  (tie-break: higher priority wins; if still tied, lower rule id wins — deterministic).
- Step 3: If any surviving rule has stackable = false, it wins outright — discard all
  other categories' rules, apply only that one rule (tie-break among multiple
  non-stackable winners: highest priority, then highest discount value).
- Step 4: Otherwise, all surviving (stackable) rules apply and their discounts stack
  (sum of percentage/fixed discounts, computed off the original base price, capped so
  final price never goes below 0 or below a configurable minimum e.g. 0).
- Step 5: Every evaluation produces an EvaluationLog record: input context, all rules
  that matched, all rules that were applied, all rules that were rejected + why, base
  price, total discount, final price, timestamp.

TECH STACK (do not deviate)

- Next.js App Router, API routes under /app/api as the backend (no separate Express server)
- PostgreSQL as the database
- Prisma as ORM, migrations via `prisma migrate dev`
- TypeScript throughout
- Vitest or Jest for unit tests (Vitest preferred — faster with Next.js/TS)
- Keep the frontend minimal: a rule management screen + a "test evaluator" screen. Do
  not over-invest in UI polish; correctness and explainability of the engine matter
  more than visual design.

WORKING STYLE

- Work module by module in the order I give you. After each module, stop and show me
  what changed before moving to the next.
- Prefer a simple, clearly-explainable solution over a clever one. I need to be able to
  explain any part of this code to a human evaluator afterward.
- When requirements are ambiguous, state the assumption in a comment AND add it to
  BusinessRequirements.md — don't just silently pick one.
- Do not add auth, payments, or any other feature not requested.
