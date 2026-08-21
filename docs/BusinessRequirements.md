# Business Requirements & Rule Engine Specification

## 1. Business Problem
In e-commerce and booking platforms, different customers receive variable final pricing for the same product based on customer attributes and purchase context (such as sales channel, order volume, or date range). This Rule Engine dynamically evaluates a given purchase context against configured discount rules, resolves conflicts deterministically across rule categories, and computes the final price. Every evaluation generates a comprehensive evaluation log detailing matched, applied, and rejected rules along with explicit decision rationale for auditability.

---

## 2. Attribute Groups & Enums

### Customer Attributes
| Attribute | Type / Enum Values | Description |
| :--- | :--- | :--- |
| `customerType` | `NEW` \| `RETURNING` \| `LOYALTY_MEMBER` | Type/status of the customer placing the order. |
| `loyaltyTier` | `SILVER` \| `GOLD` \| `PLATINUM` \| `NULL` | Tier of loyalty membership. Mandatory when `customerType` is `LOYALTY_MEMBER`; ignored/null otherwise. |

### Purchase Context Attributes
| Attribute | Type / Enum Values | Description |
| :--- | :--- | :--- |
| `salesChannel` | `WEB` \| `MOBILE_APP` \| `CALL_CENTER` \| `AGENT` | Sales channel where the transaction originates. |
| `quantity` | `Integer` (>= 1) | Number of items being purchased in the order. |
| `purchaseDate` | `DateTime` / `Date` | Timestamp of the purchase, matched against rule date windows. |

### Rule Categories
| Category Enum | Description |
| :--- | :--- |
| `LOYALTY` | Rules targeting loyalty tiers or customer types. |
| `CHANNEL` | Rules targeting specific sales channels (e.g. Mobile App promo). |
| `QUANTITY` | Bulk purchase rules based on item count thresholds. |
| `SEASONAL` | Date-restricted promotional or holiday rules. |

---

## 3. Explicit Assumptions & Business Logic

1. **Deterministic Tie-Breaking**:
   - When evaluating rules within the same category or comparing non-stackable rule candidates, ties (equal discount amount or equal priority) are resolved deterministically:
     - **Primary criteria**: Rule priority (`priority` descending; higher value wins).
     - **Secondary criteria**: Discount value (higher calculated discount wins).
     - **Tertiary criteria**: Rule ID (`id` ascending; lower ID wins).

2. **Definition of "Best Price for Customer"**:
   - Rather than evaluating all combinations of rules to find an arbitrary global minimum, the engine enforces **category exclusivity combined with cross-category stacking**.
   - Within each rule category (`LOYALTY`, `CHANNEL`, `QUANTITY`, `SEASONAL`), at most **one** best rule is selected.
   - All selected stackable category rules are then combined (sum of percentage/fixed discounts calculated against the original base price).
   - If any selected category rule has `stackable = false`, it overrides all other rules, and only that single rule applies.
   - *Rationale*: This approach guarantees predictable, transparent business logic that prevents unintended double-dipping within the same marketing domain while allowing clear cross-promotional stacking.

3. **Time-Limited Rules**:
   - Rules can optionally specify `startDate` and `endDate`.
   - A rule matches `purchaseDate` if `startDate <= purchaseDate <= endDate` (inclusive).
   - If `startDate` and `endDate` are `null`, the rule is active indefinitely ("always-on").

4. **Quantity Thresholds**:
   - Quantity conditions (e.g., "3+ items") are evaluated as inclusive lower bounds (`quantity >= threshold`).

5. **Loyalty Tier Requirements**:
   - `loyaltyTier` is **required** when `customerType` is `LOYALTY_MEMBER`.
   - If `customerType` is `NEW` or `RETURNING`, `loyaltyTier` is ignored even if passed in the request context.

6. **Price Computation & Rounding**:
   - Percentage discounts apply against the original base price.
   - Total discount is capped such that `finalPrice` cannot drop below `0.00` (or a configured minimum price of 0.00).
   - All calculated discount amounts and `finalPrice` values are rounded to **2 decimal places** using round-half-up rounding.

7. **Rule Conditions Storage Structure (Single JSON Field)**:
   - Rather than normalizing rule criteria into separate relational tables (`CustomerCondition`, `PurchaseContextCondition`), conditions are stored in a single structured JSON `conditions` column on the `Rule` model (e.g. `{ "customerType": "LOYALTY_MEMBER", "loyaltyTier": "GOLD", "salesChannel": "MOBILE_APP", "minQuantity": 3 }`).
   - *Rationale*: Optimizes engineering time during this time-boxed exercise to focus on core conflict resolution logic, evaluation speed, and audit logging.

---

## 4. Out of Scope

- **Multi-currency support**: All prices are computed in a single unified currency.
- **Tax handling**: Sales tax, VAT, duties, and regional tax computations are excluded.
- **User Authentication / Authorization**: Authentication and role-based access control are omitted.
- **Payment Gateway / Order Execution**: Processing payments or creating order records is out of scope.
- **Dynamic Inventory / Catalog**: Product catalog management and stock tracking are omitted (base price is supplied directly in the input context).
