# Unit Test Cases Specification

This document details the test matrix for the core framework-independent Rule Engine (`lib/rule-engine/evaluate.ts`). Tests cover positive matches, negative exclusions, boundary thresholds, conflict resolution strategies, and price safety bounds.

---

## Unit Test Matrix

| # | Scenario Type | Scenario | Input Summary | Expected Outcome |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **Positive** | Single rule matches | Base Price: `$100.00`<br>Context: `LOYALTY_MEMBER`, `GOLD`<br>Rule: Gold Member `$10` Fixed Off | `matchedRuleIds`: `["rule-1"]`<br>`appliedRuleIds`: `["rule-1"]`<br>`totalDiscount`: `$10.00`<br>`finalPrice`: `$90.00` |
| **2** | **Negative** | No rules match | Base Price: `$100.00`<br>Context: `NEW` customer, `WEB` channel<br>Rule: Gold Loyalty Member only | `matchedRuleIds`: `[]`<br>`appliedRuleIds`: `[]`<br>`rejectedRules`: `[]`<br>`totalDiscount`: `$0.00`<br>`finalPrice`: `$100.00` |
| **3** | **Positive (Stacking)** | Two stackable rules from different categories | Base Price: `$100.00`<br>Context: `LOYALTY_MEMBER`, `GOLD`, `MOBILE_APP`<br>Rules: `LOYALTY` (`$10` Fixed), `CHANNEL` (`15%` = `$15`) | Both rules apply.<br>`appliedRuleIds`: `["rule-loyalty", "rule-channel"]`<br>`totalDiscount`: `$25.00`<br>`finalPrice`: `$75.00` |
| **4** | **Conflict Resolution** | Two rules in SAME category match | Base Price: `$100.00`<br>Context: `LOYALTY_MEMBER`, `GOLD`<br>Rules: Loyalty `10%` (`$10`) vs Loyalty `$15` Fixed | Only higher-value rule applies.<br>`appliedRuleIds`: `["rule-fixed-15"]`<br>`rejectedRules`: `[{ ruleId: "rule-pct-10", reason: "Replaced by higher-value rule in category LOYALTY" }]` |
| **5** | **Conflict Resolution** | Non-stackable rule + stackable rules match | Base Price: `$100.00`<br>Context: `LOYALTY_MEMBER`, `GOLD`<br>Rules: Stackable Loyalty (`$10`), Non-stackable Channel (`$30` Flat) | Only non-stackable rule applies.<br>`appliedRuleIds`: `["rule-non-stackable"]`<br>`rejectedRules`: `[{ ruleId: "rule-loyalty", reason: "Overridden by non-stackable rule rule-non-stackable" }]` |
| **6** | **Negative (Date)** | Rule with expired date range | Purchase Date: `2026-08-21`<br>Rule Date Range: `2025-01-01` to `2025-12-31` | Rule does not match.<br>`matchedRuleIds`: `[]`<br>`finalPrice`: `$100.00` |
| **7** | **Negative (Tier)** | Loyalty Member with no `loyaltyTier` specified | Context: `customerType = "LOYALTY_MEMBER"`, `loyaltyTier` undefined<br>Rule: Requires `loyaltyTier = ["GOLD"]` | Rule does not match.<br>`matchedRuleIds`: `[]`<br>`finalPrice`: `$100.00` |
| **8** | **Boundary (Inclusive)** | Quantity exactly at threshold | Context: `quantity: 3`<br>Rule: `minQuantity: 3` | Matches threshold.<br>`matchedRuleIds`: `["rule-qty"]`<br>`appliedRuleIds`: `["rule-qty"]` |
| **9** | **Boundary (Below)** | Quantity one below threshold | Context: `quantity: 2`<br>Rule: `minQuantity: 3` | Does not match.<br>`matchedRuleIds`: `[]`<br>`finalPrice`: `$100.00` |
| **10** | **Safety Bound** | Stacking discounts exceeding base price | Base Price: `$100.00`<br>Rule: Fixed `$150.00` Off | Total discount capped at base price.<br>`totalDiscount`: `$100.00`<br>`finalPrice`: `$0.00` (floored at 0, not negative) |
| **11** | **Negative (Status)** | Inactive rule (`active = false`) | Context: Matches all conditions<br>Rule: `active = false` | Excluded from evaluation.<br>`matchedRuleIds`: `[]`<br>`finalPrice`: `$100.00` |
