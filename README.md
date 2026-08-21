# Dynamic Discount & Pricing Rule Engine

A production-ready, deterministic, and explainable **Discount / Pricing Rule Engine** built with **Next.js 14 (App Router)**, **TypeScript**, **PostgreSQL**, **Prisma ORM**, **Vitest**, and **Tailwind CSS**.

Given a purchase context (Customer Type, Loyalty Tier, Sales Channel, Order Quantity, Date Window), the engine evaluates active rules, resolves multi-rule conflicts using a 5-step deterministic algorithm, caps discounts so the final price never drops below $0, and records an auditable evaluation log explaining which rules applied and why others were rejected.

---

## 📋 Prerequisites

Before running the application, ensure you have the following installed:

- **Node.js**: `v18.x` or higher
- **npm**: `v9.x` or higher
- **PostgreSQL**: `v14.x` or higher (running locally on port `5432` / `5433` or via Docker)

### Running PostgreSQL via Docker (Optional)

```bash
docker run --name pricing-postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=pricing_db -p 5432:5432 -d postgres:16
```

---

## ⚙️ Environment Configuration (`.env.example`)

Copy `.env.example` to create your local `.env` file:

```bash
cp .env.example .env
```

Ensure your `.env` contains a valid PostgreSQL connection string:

```env
# Database Connection URL (PostgreSQL)
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/pricing_db?schema=public"

# Next.js Port
PORT=3000
```

---

## 🚀 Quick Start & Setup

Follow these steps to set up the database, seed benchmark rules, and launch the development server:

```bash
# 1. Install dependencies
npm install

# 2. Run Prisma database migrations
npx prisma migrate dev --name init

# 3. Seed benchmark example rules into PostgreSQL
npx prisma db seed

# 4. Start the Next.js development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to view the SaaS Dashboard.

---

## 🧪 Running Unit & Integration Tests

The project includes unit tests for the pure rule engine and integration tests for the API endpoints built with **Vitest**.

To run the test suite:

```bash
# Run all tests once
npm run test

# Run tests in watch mode
npm run test:watch
```

---

## 📡 Evaluating Purchase Context via `curl`

You can test the evaluation engine directly via REST API:

### Example Request (`POST /api/evaluate`)

```bash
curl -X POST http://localhost:3000/api/evaluate \
  -H "Content-Type: application/json" \
  -d '{
    "basePrice": 100.00,
    "context": {
      "customerType": "LOYALTY_MEMBER",
      "loyaltyTier": "GOLD",
      "channel": "CALL_CENTER",
      "quantity": 3,
      "purchaseDate": "2026-11-15T12:00:00.000Z"
    }
  }'
```

### Example Response (`200 OK`)

```json
{
  "logId": "cmt2x78zu0000btv09kn23iux",
  "basePrice": 100,
  "totalDiscount": 30,
  "finalPrice": 70,
  "matchedRuleIds": [
    "rule-gold-loyalty",
    "rule-call-center-promo",
    "rule-bulk-qty"
  ],
  "appliedRuleIds": [
    "rule-gold-loyalty",
    "rule-bulk-qty",
    "rule-call-center-promo"
  ],
  "appliedRulesDetails": [
    {
      "id": "rule-gold-loyalty",
      "name": "Gold Loyalty Member $10 Flat Discount",
      "category": "LOYALTY",
      "discountType": "FIXED",
      "discountValue": 10,
      "calculatedDiscount": 10
    },
    {
      "id": "rule-bulk-qty",
      "name": "Bulk Purchase 3+ Items 5% Discount",
      "category": "QUANTITY",
      "discountType": "PERCENTAGE",
      "discountValue": 5,
      "calculatedDiscount": 5
    },
    {
      "id": "rule-call-center-promo",
      "name": "Call Center Promotional Window 15% Discount",
      "category": "SEASONAL",
      "discountType": "PERCENTAGE",
      "discountValue": 15,
      "calculatedDiscount": 15
    }
  ],
  "rejectedRules": [],
  "timestamp": "2026-08-21T18:22:00.000Z"
}
```

---

## 🤖 AI Tools Disclosure & Code Provenance

Per the technical exercise guidelines:

- **Architectural & Conflict Resolution Strategy**: Designed and specified by the engineer (5-step category winner selection, non-stackable override logic, single JSON `conditions` schema, and deterministic tie-breaking).
- **Code & Test Scaffolding**: Generated using AI assistance (Google Antigravity AI pair programmer) under direct human pair-programming supervision.
- **Verification & Debugging**: 100% of code, edge cases, date-range normalization, database migrations, and Vitest assertions were hand-reviewed, debugged, and verified via automated test runs and build validations.
