# SANTACO FairPay — Distribution Portal Build Documentation

**Document Version:** 2.0  
**Last Updated:** July 2026  
**Classification:** Technical Reference Documentation

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Business Context & Purpose](#2-business-context--purpose)
3. [System Architecture](#3-system-architecture)
4. [Feature Modules](#4-feature-modules)
5. [Database Schema](#5-database-schema)
6. [API Reference](#6-api-reference)
7. [Frontend Pages & Components](#7-frontend-pages--components)
8. [Security & Compliance](#8-security--compliance)
9. [External Integrations](#9-external-integrations)
10. [Access Control & Authentication](#10-access-control--authentication)
11. [Technical Implementation Notes](#11-technical-implementation-notes)

---

## 1. Executive Summary

The **Distribution Portal** is a standalone enterprise portal within the SANTACO FairPay ecosystem, purpose-built for the FairPay distribution team and its network of agents. It manages the full operational lifecycle of card distribution, top-up services, and field agent management.

### Key Statistics (July 2026)

| Metric | Count |
|--------|-------|
| **Frontend Pages** | 30+ |
| **API Endpoints** | ~130 |
| **Database Tables** | ~37 |
| **Nav Sections** | 5 (Field Ops, Analytics, Commerce, Admin, Help) |
| **Access Levels** | EXECUTIVE, TDR, AGENT |

### Core Capability Areas

- **Agent Network Management** — Org records, onboarding applications, team, locations, shifts
- **Transport Card Operations** — Card inventory, sales, assignment, balance lookup, top-up sync
- **Wallet & Finance** — Agent wallets, bulk deposits, deposit slips, commissions, manual top-ups
- **Customer CRM** — Customer registry, card lookup, queries, refunds, bulk SMS campaigns
- **Daily Operations** — POS transactions, daily reconciliation, card stock takes
- **Analytics & Reporting** — MOS analytics, card analytics, customer growth, executive reports
- **Field Tools** — Route surveys, task management, route survey assignments
- **Commerce** — Product catalogue, supplier catalogue, quote requests, budget requests

---

## 2. Business Context & Purpose

### 2.1 Business Problem

The FairPay distribution operation requires a centralised system to manage:
- A field agent network selling and distributing transport cards across taxi ranks
- Real-time tracking of card inventory, sales, and top-up activity
- Cash collection, daily reconciliation, and wallet top-ups for agents
- Customer registration, support, and SMS communication
- Executive visibility into 12-month distribution performance

### 2.2 User Personas

| Persona | Access Level | Primary Tasks |
|---------|-------------|---------------|
| **Executive** | `EXECUTIVE` | Full portal access, approve deposits/refunds, manage agents, view all analytics |
| **TDR (Territory Dev Rep)** | `TDR` | Field surveys, agent support, customer management, limited analytics |
| **Agent** | `AGENT` | Card sales, POS transactions, daily recon, own wallet |

### 2.3 Portal URL

**Login:** `/distribution-portal/login`  
**Dashboard:** `/distribution-portal/dashboard`

---

## 3. System Architecture

### 3.1 Technology Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 18, TypeScript, Tailwind CSS, shadcn/ui, Wouter routing |
| **Backend** | Node.js, Express.js, TypeScript |
| **Database** | PostgreSQL (Neon Serverless) via Drizzle ORM |
| **Authentication** | JWT — `portal: 'distribution'` claim, stored in `distribution_portal_token` |
| **Background Jobs** | Redis + BullMQ |
| **Validation** | Zod schema validation |
| **SMS** | Twilio (bulk SMS campaigns, individual messages) |
| **Email** | Resend (invite emails, password resets) |

### 3.2 Authentication Flow

```
User → /distribution-portal/login
     → POST /api/distribution-portal/auth/login { email, password }
     → Server validates distribution_user credentials (bcrypt)
     → JWT generated: { id, email, distributionId, role, accessLevel, portal:'distribution' }
     → Stored: localStorage['distribution_portal_token']
     → Redirect → /distribution-portal/dashboard
```

**Token expiry:** 24 hours  
**Middleware:** `requireDistributionAuth` validates JWT and attaches `req.distributionUser` and `req.distributionOrg` to every protected request.

### 3.3 Access Level Hierarchy

```
EXECUTIVE ──► Full access (all pages, approve/reject actions)
    │
    └── TDR ──► Field + customer pages, route surveys, limited analytics
          │
          └── AGENT ──► POS, stock take, daily recon, own wallet, customers
```

### 3.4 Data Scoping

Every database query is scoped to `distributionId` from the authenticated user's JWT. Cross-org data leakage is prevented at the query level.

---

## 4. Feature Modules

### 4.1 Dashboard

**Page:** `Dashboard.tsx`  
**Route:** `/distribution-portal/dashboard`

Displays high-level KPI cards and the 12-month executive summary:
- Active agents, total customers, cards sold MTD, wallet balance
- Quick links to key workflows
- Month-on-month trend charts

---

### 4.2 Agent Management

**Page:** `Agents.tsx`  
**Route:** `/distribution-portal/agents`

Manages the full agent organisation registry.

**Features:**
- List all agent orgs with status, KYC status, org type, and commission rate
- Create new agent org records
- Set FairPay Dash API `userCode` for each agent (used for automatic transaction sync)
- Send portal invite emails to agent users
- Batch check wallet registration status against CHIPS
- Allocate agents to work locations

**Agent Entity Fields (key):**

| Field | Description |
|-------|-------------|
| `orgCode` | Unique registration code |
| `legalName` / `tradingName` | Business names |
| `orgType` | `HQ` (FairPay management) or `AGENT` |
| `entityKind` | `COMPANY`, `SOLE_PROPRIETOR`, `INDIVIDUAL` |
| `agentSource` | `INTERNAL`, `EXTERNAL`, `APPLICATION` |
| `commissionRate` | Commission % set by executives |
| `fairpayUserCode` | FairPay Dash API sync identifier |
| `walletUuid` | Omnea/CHIPS wallet reference |
| `status` | `active`, `inactive`, `suspended` |

---

### 4.3 Agent Applications

**Page:** `Applications.tsx`  
**Route:** `/distribution-portal/applications`

Manages onboarding applications for new agents.

**Application Statuses:**

| Status | Description |
|--------|-------------|
| `APPLICANT` | Initial submission |
| `IN_REVIEW` | Under internal review |
| `APPROVED` | Application accepted, org activated |
| `REJECTED` | Application declined |

**Application Types:** `INDIVIDUAL`, `SOLE_PROP`, `COMPANY`

**Features:**
- Create new applications with reference number auto-generation
- Search by reference number, email, mobile
- Filter by status, type
- TDR assignment (single and bulk)
- Decision recording (approve/reject with comments)

---

### 4.4 Locations

**Page:** `Locations.tsx`  
**Route:** `/distribution-portal/locations` *(EXECUTIVE only)*

Manages agent work locations (taxi ranks, depots).

**Features:**
- Create/edit/delete locations with GPS coordinates
- Allocate agents to locations
- View agents currently at each location

---

### 4.5 Devices & Fitment Jobs

**Pages:** `Devices.tsx`, `FitmentJobs.tsx`  
**Routes:** `/distribution-portal/devices`, `/distribution-portal/fitment-jobs`

**Devices:** POS terminal inventory — serial number, model, status (AVAILABLE, ASSIGNED, FAULTY, RETIRED), SIM/SAM numbers, vehicle and agent assignments. Bulk CSV import supported.

**Fitment Jobs:** Device installation/removal scheduling — job type (INSTALL, REMOVE, REPLACE), vehicle, device serial, scheduled date, completion status.

---

### 4.6 Transport Cards

**Page:** `TransportCards.tsx`  
**Route:** `/distribution-portal/transport-cards`

Core card inventory management.

**Card Statuses:** `AVAILABLE` → `ASSIGNED` → `SOLD`

**Features:**
- Card inventory list with PAN search (hashed lookup)
- Assign cards to agents for selling
- Record card sales to customers
- Bulk upload card stock from CSV/Excel
- Live balance lookup per PAN (FairPay Dash API)
- Bulk balance lookup
- Top-up and trip history per PAN
- Sync cards from sales transaction data
- Card batch management

---

### 4.7 Card Stock Take

**Page:** `StockTake.tsx`  
**Route:** `/distribution-portal/stock-take`

Physical card count verification — agents capture PAN+PIN of cards in hand. Records go into `card_stock_take` for reconciliation against inventory.

---

### 4.8 Card Transactions

**Page:** `CardTransactions.tsx`  
**Route:** `/distribution-portal/card-analytics` / `/distribution-portal/card-transactions` (internal)

External card transaction data from FairPay Dash API.

**Features:**
- Upload transaction export files (CSV/Excel) — parsed into `distribution_card_transaction`
- Per-PAN transaction history
- Stats: total value by type (cardSale, cash), date range analysis
- Reconciliation view — sales vs top-ups vs SANRAL remittances
- Batch upload history

---

### 4.9 Card Lookup

**Page:** `CardLookup.tsx`  
**Route:** `/distribution-portal/card-lookup`

Quick search across cards and transactions by partial PAN or customer name. Shows card status, linked customer, assigned agent, and latest transaction.

---

### 4.10 Wallet & Finance

**Pages:** `Wallet.tsx`, `WalletDeposits.tsx`  
**Routes:** `/distribution-portal/wallet`, `/distribution-portal/wallet-deposits`

**Wallet (EXECUTIVE/TDR):**
- HQ org balance and live CHIPS wallet balance
- Agent wallet summaries — balance per agent org
- Add funds to agent wallet (executive action)
- Manual wallet adjustment entries
- Full wallet transaction ledger

**Bulk Deposits (EXECUTIVE):**
- Record a single bank payment to be split across agents
- Per-agent allocation rows
- Approve → disburses funds to agent wallets
- Reject with reason

**Wallet Deposits (all roles):**
- Agents submit deposit slips with amount, bank reference, date
- Upload deposit slip photo
- Executive reviews and approves/rejects
- Status: `pending` → `approved` / `rejected`

**Manual Top-ups (EXECUTIVE):**
- Record manual top-up credit to an agent org outside normal wallet flow
- Separate topup date and deposit date fields

---

### 4.11 Commissions

**Page:** `Commissions.tsx`  
**Route:** `/distribution-portal/commissions` *(EXECUTIVE only)*

**Features:**
- Commission summary per agent — rate, earned amount, period
- Per-sale commission line items
- Rate management — override commission % per agent
- Month-on-month commission trends

---

### 4.12 Customers

**Page:** `Customers.tsx`  
**Route:** `/distribution-portal/customers`

Cardholder (commuter) CRM.

**Features:**
- Customer list — searchable by name, mobile, ID number
- Customer detail — linked cards, transaction history
- Bulk CSV upload
- Export to CSV
- Duplicate detection and merge (same mobile / ID number)
- Individual SMS — send a one-off message to a customer
- Bulk SMS campaigns — audience filters, message template, Twilio delivery

**Customer Fields:**

| Field | Description |
|-------|-------------|
| `firstName` / `surname` | Name |
| `idNumber` | South African ID (optional) |
| `mobile` | Phone number (stored as local format e.g. 0821234567) |
| `whatsappConsent` | Consent flag for WhatsApp messages |

> **Note:** `mobile` is stored in local `0xx` format — normalise to E.164 (`+27xx`) before sending SMS or doing CHIPS lookups.

---

### 4.13 Customer Queries

**Page:** `CustomerQueries.tsx`  
**Route:** `/distribution-portal/customer-queries`

Customer support ticket management.

**Query Types:** `GENERAL`, `COMPLAINT`, `CARD_ISSUE`, `PAYMENT`, `TECHNICAL`, `OTHER`  
**Statuses:** `OPEN` → `IN_PROGRESS` → `RESOLVED` → `CLOSED`  
**Priority:** `LOW`, `MEDIUM`, `HIGH`, `URGENT`

**Features:**
- Log new customer queries (linked or unlinked to customer record)
- Update status and resolution
- Filter by status, type, priority

---

### 4.14 Refunds

**Page:** `Refunds.tsx`  
**Route:** `/distribution-portal/refunds`

Customer refund request workflow.

**Statuses:** `PENDING` → `APPROVED` / `REJECTED`

**Features:**
- Submit refund request (card PAN last 4, amount, reason)
- Executive approve or reject with reason
- Summary stats — pending count, total value

---

### 4.15 Daily Reconciliation

**Page:** `DailyRecon.tsx`  
**Route:** `/distribution-portal/daily-recon`

End-of-day cash reconciliation by agents.

**Features:**
- Agent submits: transaction count, transaction value, cash received, starting balance, ending balance
- Auto-calculates variance
- Executive approves or declines
- Previous balance lookup for continuity
- Filter by agent, location, date, status

**Statuses:** `PENDING` → `APPROVED` / `DECLINED`

---

### 4.16 Agent POS Transactions

**Page:** `AgentPOS.tsx`  
**Route:** `/distribution-portal/pos-transactions` (internal)

Individual point-of-sale transaction records captured by agents.

**Product Types:** `CARD_SALE`, `WALLET_TOP_UP`, `TRANSPORT_CARD_TOP_UP`

**Features:**
- Record new POS transaction with customer details and product selection
- Transaction history per agent/location
- WhatsApp consent capture during transaction

---

### 4.17 Analytics

**Page:** `Analytics.tsx`  
**Route:** `/distribution-portal/analytics`

**Sections:**
- **MOS (Month-on-Month):** Revenue, card sales, agent performance trends
- **MOS by Location:** Break down MOS metrics per work location
- **Card Analytics:** Card sales volume, top-up values, active card counts
- **Customer Growth:** Cumulative registration chart over time
- **Executive Report:** 12-month executive summary — all key distribution metrics

---

### 4.18 Route Surveys

**Page:** `RouteSurveys.tsx`, `SurveyDetail.tsx`  
**Route:** `/distribution-portal/route-surveys` *(EXECUTIVE, TDR)*

GPS-tracked field route assessment surveys.

**Workflow:**
1. Executive creates a survey template with questions (text, number, choice, GPS, photo)
2. Executive assigns the survey to a TDR with a route name and due date
3. TDR completes the survey in the field — responses include GPS coordinates and photo uploads
4. Executive views completed survey results
5. Results can be shared via WhatsApp

**Tables:** `distribution_survey_template`, `distribution_survey_question`, `distribution_survey_assignment`, `distribution_survey_response`

---

### 4.19 Tasks

**Page:** `Tasks.tsx`  
**Route:** `/distribution-portal/tasks`

Task assignment from executives/managers to TDR agents.

**Priority:** `LOW`, `MEDIUM`, `HIGH`, `URGENT`  
**Status:** `PENDING` → `IN_PROGRESS` → `COMPLETED` / `CANCELLED`

---

### 4.20 SMS History

**Page:** `SmsHistory.tsx`  
**Route:** `/distribution-portal/sms-history` *(EXECUTIVE only)*

Bulk SMS campaign management via Twilio.

**Features:**
- Campaign list with delivery stats (sent, delivered, failed, undelivered)
- Campaign detail — per-message delivery status
- Audience filters (all customers, specific segment)
- Message template with variable substitution
- Twilio status callback webhook updates delivery status in real time

---

### 4.21 Documents

**Page:** `Documents.tsx`  
**Route:** `/distribution-portal/documents`

Organisation document library — contracts, compliance docs, certificates, training materials. Stores name, type, expiry date, and file URI.

---

### 4.22 Team Management

**Page:** `Team.tsx`  
**Route:** `/distribution-portal/team` *(EXECUTIVE, TDR)*

Internal distribution staff management.

**Access Levels:** `EXECUTIVE`, `TDR`, `AGENT`

**Features:**
- Add team members with email invite
- Update role, access level, manager hierarchy
- Reset password (sends reset email)
- Deactivate accounts
- Last-admin protection (cannot remove last EXECUTIVE)

---

### 4.23 Audit Log

**Page:** `AuditLog.tsx`  
**Route:** `/distribution-portal/audit-log` *(EXECUTIVE only)*

Immutable write audit trail — actor, action, entity type, description, metadata, IP address, timestamp.

---

### 4.24 Commerce (Feature-Flagged)

**Pages:** `Products.tsx`, `Catalogue.tsx`, `QuoteRequests.tsx`, `BudgetRequests.tsx`

| Page | Route | Flag | Description |
|------|-------|------|-------------|
| Products | `/distribution-portal/products` | *(EXECUTIVE)* | Distribution product catalogue — items agents can sell, with pricing and commission config |
| Supplier Catalogue | `/distribution-portal/catalogue` | — | Cross-portal shared supplier catalogue (read-only browser) |
| Quote Requests | `/distribution-portal/quote-requests` | `FEATURE_SUPPLIER_CATALOGUE` | Supplier quote requests |
| Budget Requests | `/distribution-portal/budget-requests` | `FEATURE_BUDGET_REQUESTS` | Internal budget request workflow |

---

### 4.25 Reports

**Page:** `Reports.tsx`  
**Route:** `/distribution-portal/reports` *(EXECUTIVE only)*

AI-generated Gamma slide reports for distribution analytics. Polls generation status asynchronously.

---

### 4.26 Profile

**Page:** `Profile.tsx`  
**Route:** `/distribution-portal/profile`

Organisation profile and personal user details — update name, email, mobile, change password.

---

## 5. Database Schema

### 5.1 Table Overview

| Category | Tables |
|----------|--------|
| **Core Entities** | `distribution_org`, `distribution_user`, `distribution_bank_account`, `distribution_document`, `distribution_settings` |
| **Agent Applications** | `agent_application` |
| **Locations & Shifts** | `distribution_location`, `distribution_agent_location`, `agent_shift`, `taxi_rank`, `rank_stakeholder` |
| **Devices & Fitment** | `distribution_device`, `distribution_fitment_job`, `distribution_job` |
| **POS & Daily Recon** | `distribution_pos_transaction`, `distribution_product`, `distribution_sale_line_item`, `distribution_daily_recon` |
| **Transport Cards** | `distribution_transport_card`, `distribution_card_upload_batch`, `distribution_card_transaction`, `distribution_card_txn_upload_batch`, `card_stock_take` |
| **Wallet & Finance** | `distribution_wallet_txn`, `distribution_wallet_deposit`, `distribution_manual_topup`, `distribution_bulk_deposit`, `distribution_bulk_deposit_allocation`, `distribution_refund` |
| **Customers & CRM** | `distribution_customer`, `distribution_customer_query`, `distribution_sms_campaign`, `distribution_sms_message` |
| **Tasks & Surveys** | `distribution_task`, `distribution_survey_template`, `distribution_survey_question`, `distribution_survey_assignment`, `distribution_survey_response` |
| **Operations** | `distribution_notification`, `distribution_audit_log` |

---

### 5.2 Key Table Definitions

#### distribution_org

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID PK | Primary key |
| `org_code` | TEXT UNIQUE | Unique registration code |
| `legal_name` | TEXT | Legal entity name |
| `trading_name` | TEXT | Trading as name |
| `phone` / `email` | TEXT | Contact details |
| `wallet_uuid` | TEXT | Omnea/CHIPS wallet reference |
| `status` | TEXT | `active`, `inactive`, `suspended` |
| `onboarding_status` | TEXT | `PENDING`, `IN_PROGRESS`, `COMPLETED` |
| `is_headquarters` | BOOLEAN | FairPay HQ org flag |
| `org_type` | TEXT | `HQ` or `AGENT` |
| `entity_kind` | TEXT | `COMPANY`, `SOLE_PROPRIETOR`, `INDIVIDUAL` |
| `agent_source` | TEXT | `INTERNAL`, `EXTERNAL`, `APPLICATION` |
| `commission_rate` | DECIMAL(5,2) | Commission % |
| `fairpay_user_code` | TEXT | FairPay Dash API sync identifier |
| `client_id` | FK | Multi-tenant platform_client reference |
| `created_at` / `updated_at` | TIMESTAMP | Audit timestamps |

#### distribution_user

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID PK | Primary key |
| `distribution_id` | FK | Links to distribution_org |
| `role` | TEXT | TDR, MANAGER, EXECUTIVE, etc. |
| `access_level` | TEXT | `EXECUTIVE`, `TDR`, `AGENT` |
| `manager_id` | FK | Manager hierarchy (self-referential) |
| `name` / `surname` | TEXT | Full name |
| `email` | TEXT UNIQUE | Login email |
| `mobile_number` | TEXT | Contact phone |
| `password_hash` | TEXT | bcrypt hashed password |
| `email_verified` | BOOLEAN | Email verification status |
| `last_login_at` | TIMESTAMP | Last login |
| `fairpay_user_code` | TEXT | FairPay Dash API identifier |
| `status` | TEXT | `ACTIVE`, `INACTIVE` |

#### agent_application

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID PK | Primary key |
| `distribution_id` | FK | Owning distribution org |
| `kind` | TEXT | `INDIVIDUAL`, `SOLE_PROP`, `COMPANY` |
| `status` | TEXT | `APPLICANT`, `IN_REVIEW`, `APPROVED`, `REJECTED` |
| `reference_number` | TEXT UNIQUE | Auto-generated (e.g. AGT-001234) |
| `mobile` / `email` | TEXT | Applicant contact |
| `tdr_id` | FK | Assigned TDR |
| `allocated_tdr_id` | FK | Allocation TDR |
| `reviewed_by` / `reviewed_at` | FK/TIMESTAMP | Reviewer details |
| `review_comments` | TEXT | Decision notes |
| `taxi_rank_id` | FK | Linked taxi rank |
| `client_id` / `tenant_id` | FK | Multi-tenant references |

#### distribution_transport_card

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID PK | Primary key |
| `distribution_id` | FK | Owning org |
| `pan_number` | VARCHAR(16) | 16-digit PAN |
| `pan_hash` | TEXT | SHA-256 hash for indexed search |
| `pin` | VARCHAR(4) | Card PIN |
| `status` | TEXT | `AVAILABLE`, `ASSIGNED`, `SOLD` |
| `customer_id` | FK | Linked customer on sale |
| `assigned_to_agent_id` | FK | Assigned agent user |
| `sold_by_agent_id` | FK | Agent who completed the sale |
| `sold_at` | TIMESTAMP | Sale timestamp |
| `upload_batch_id` | VARCHAR | Batch import reference |

#### distribution_card_transaction

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID PK | Primary key |
| `distribution_id` | FK | Owning org |
| `pan_id` | VARCHAR(16) | Card PAN |
| `amount` | DECIMAL(18,2) | Transaction amount |
| `type` | TEXT | `cardSale`, `cash` |
| `facs_transaction_id` | VARCHAR | External FACS ID (unique per org) |
| `user_code` | VARCHAR | FairPay agent user code |
| `topup_date` | TIMESTAMP | Date of the transaction |
| `upload_batch_id` | VARCHAR | Upload batch reference |

#### distribution_wallet_deposit

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID PK | Primary key |
| `distribution_id` | FK | Owning org |
| `agent_user_id` | FK | Agent who submitted |
| `amount` | DECIMAL(18,2) | Deposit amount |
| `reference_number` | TEXT | Bank reference |
| `deposit_date` | TIMESTAMP | Date of deposit |
| `deposit_slip_uri` | TEXT | Document URI |
| `status` | TEXT | `pending`, `approved`, `rejected` |
| `reviewed_by` / `reviewed_at` | FK/TIMESTAMP | Reviewer details |

#### distribution_daily_recon

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID PK | Primary key |
| `distribution_id` | FK | Owning org |
| `agent_id` | FK | Submitting agent |
| `location_id` | FK | Work location |
| `recon_date` | DATE | Reconciliation date |
| `transaction_count` | INTEGER | Number of transactions |
| `transaction_value` | DECIMAL(12,2) | Total transaction value |
| `cash_received` | DECIMAL(12,2) | Cash collected |
| `variance` | DECIMAL(12,2) | Difference (auto-calculated) |
| `starting_balance` | DECIMAL(12,2) | Opening balance |
| `ending_balance` | DECIMAL(12,2) | Closing balance |
| `status` | TEXT | `PENDING`, `APPROVED`, `DECLINED` |

#### distribution_customer

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID PK | Primary key |
| `distribution_id` | FK | Owning org |
| `first_name` / `surname` | TEXT | Customer name |
| `id_number` | TEXT | SA ID (optional) |
| `mobile` | TEXT | Phone number (local `0xx` format) |
| `whatsapp_consent` | BOOLEAN | Consent for WhatsApp |

#### distribution_refund

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID PK | Primary key |
| `distribution_id` | FK | Owning org |
| `card_id` | FK | Linked card (optional) |
| `customer_id` | FK | Linked customer (optional) |
| `customer_name` | TEXT | Customer name (denormalised) |
| `pan_last_4` | TEXT | Last 4 digits of card PAN |
| `refund_amount` | DECIMAL(18,2) | Amount to refund |
| `reason` | TEXT | Refund reason |
| `status` | TEXT | `PENDING`, `APPROVED`, `REJECTED` |
| `requested_by_id` / `approved_by_id` | FK | Actor references |

#### distribution_survey_assignment

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID PK | Primary key |
| `template_id` | FK | Survey template |
| `assigned_to_id` | FK | TDR agent |
| `assigned_by_id` | FK | Executive |
| `distribution_id` | FK | Owning org |
| `route_name` | VARCHAR | Route being surveyed |
| `status` | TEXT | `PENDING`, `IN_PROGRESS`, `COMPLETED` |
| `priority` | TEXT | `LOW`, `MEDIUM`, `HIGH`, `URGENT` |
| `due_date` | TIMESTAMP | Deadline |
| `whatsapp_phone` | VARCHAR | Number for result sharing |

---

## 6. API Reference

**Base URL:** `/api/distribution-portal/`  
**Auth header:** `Authorization: Bearer <distribution_portal_token>`

---

### 6.1 Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/auth/login` | Login — returns JWT |
| `POST` | `/auth/register` | Register new user with org code |
| `POST` | `/auth/set-password` | Set password via reset token |
| `GET` | `/auth/me` | Current user and org profile |

---

### 6.2 Dashboard & Analytics

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/dashboard` | All | KPI cards — agents, customers, cards sold MTD, balance |
| `GET` | `/executive-report` | EXECUTIVE | 12-month executive metrics |
| `GET` | `/analytics/mos` | All | Month-on-month analytics |
| `GET` | `/analytics/mos/by-location` | All | MOS analytics by location |
| `GET` | `/card-analytics` | All | Card sales and top-up analytics |
| `GET` | `/customer-growth` | All | Cumulative customer registration chart |
| `GET` | `/commissions` | EXECUTIVE | Commission summary per agent |
| `GET` | `/commissions/sales` | EXECUTIVE | Per-sale commission line items |
| `GET` | `/commissions/rates` | EXECUTIVE | Commission rate overrides |
| `PATCH` | `/commissions/rates/:agentId` | EXECUTIVE | Update commission rate |

---

### 6.3 Agent Management

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/agents` | EXECUTIVE | List all agent orgs |
| `POST` | `/agents/create` | EXECUTIVE | Create new agent org |
| `GET` | `/allocatable-agents` | EXECUTIVE | Agents eligible for location allocation |
| `POST` | `/agents/check-wallets` | EXECUTIVE | Batch check CHIPS wallet status |
| `PATCH` | `/agents/:orgId/fairpay-user-code` | EXECUTIVE | Set FairPay Dash userCode |
| `POST` | `/agents/:orgId/send-invite` | EXECUTIVE | Send invite email to agent user |
| `PUT` | `/agents/:agentId/locations` | EXECUTIVE | Set agent location assignments |

---

### 6.4 Agent Applications

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/applications` | List applications (paginated, filterable) |
| `POST` | `/applications` | Create new application |
| `GET` | `/applications/:id` | Application detail |
| `PATCH` | `/applications/:id` | Update application fields |
| `DELETE` | `/applications/:id` | Delete draft application |
| `POST` | `/applications/:id/decision` | Approve or reject with comments |

**Query Parameters for GET /applications:**

| Parameter | Description |
|-----------|-------------|
| `status` | Filter by status (APPLICANT, IN_REVIEW, APPROVED, REJECTED) |
| `kind` | Filter by type (INDIVIDUAL, SOLE_PROP, COMPANY) |
| `search` | Search by reference number, email, mobile |
| `page` / `limit` | Pagination |

---

### 6.5 Locations

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/locations` | All | List all locations |
| `POST` | `/locations` | EXECUTIVE | Create location |
| `PUT` | `/locations/:id` | EXECUTIVE | Update location |
| `DELETE` | `/locations/:id` | EXECUTIVE | Delete location |
| `GET` | `/locations/:locationId/agents` | All | Agents at location |
| `PUT` | `/locations/:locationId/agents` | EXECUTIVE | Set agent allocations |
| `GET` | `/my-locations` | All | Locations assigned to current user |
| `GET` | `/association-routes` | All | Association routes (for survey route selection) |

---

### 6.6 Devices & Fitment

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/devices` | List device inventory |
| `POST` | `/devices` | Register new device |
| `PUT` | `/devices/:id` | Update device |
| `DELETE` | `/devices/:id` | Remove device |
| `POST` | `/devices/import` | Bulk CSV import |
| `GET` | `/fitment-jobs` | List fitment jobs |
| `POST` | `/fitment-jobs` | Create fitment job |
| `PUT` | `/fitment-jobs/:id` | Update fitment job |
| `DELETE` | `/fitment-jobs/:id` | Delete fitment job |

---

### 6.7 Transport Cards

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/transport-cards` | Card inventory (paginated) |
| `GET` | `/transport-cards/search` | Search by PAN or customer |
| `GET` | `/transport-cards/stats` | Inventory stats |
| `GET` | `/transport-cards/batches` | Upload batch list |
| `POST` | `/transport-cards/upload` | Bulk upload from CSV/Excel |
| `POST` | `/transport-cards/assign` | Assign card to agent |
| `POST` | `/transport-cards/sell` | Record card sale |
| `GET` | `/transport-cards/balance/:panNumber` | Live balance from FairPay API |
| `POST` | `/transport-cards/balance/bulk` | Bulk balance lookup |
| `GET` | `/transport-cards/active-commuter-topup` | Active commuter top-up stats |
| `GET` | `/transport-cards/sync-status` | Card sync job status |
| `POST` | `/transport-cards/sync-from-sales` | Sync cards from sales data |
| `GET` | `/transport-cards/:pan/topups` | Top-up history per PAN |
| `GET` | `/transport-cards/:pan/trips` | Trip history per PAN |

---

### 6.8 Card Transactions

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/card-transactions` | Transaction list (filterable) |
| `GET` | `/card-transactions/stats` | Aggregated stats |
| `GET` | `/card-transactions/per-pan` | Transactions grouped per PAN |
| `GET` | `/card-transactions/batches` | Upload batch history |
| `GET` | `/card-transactions/reconciliation` | Reconciliation view |
| `POST` | `/card-transactions/upload` | Upload transaction export file |
| `GET` | `/card-lookup` | Quick card search |
| `POST` | `/sync` | Manual sync from FairPay Dash API |
| `POST` | `/sync-topups` | Manual top-up sync |

---

### 6.9 Wallet & Finance

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/wallet` | EXECUTIVE/TDR | HQ wallet summary |
| `GET` | `/wallet/transactions` | All | Wallet transaction ledger |
| `GET` | `/wallet/chips-balance` | EXECUTIVE | Live CHIPS balance |
| `GET` | `/wallet/agents/:agentId` | EXECUTIVE | Agent wallet detail |
| `POST` | `/wallet/agents/:agentId/add-funds` | EXECUTIVE | Add funds to agent |
| `POST` | `/wallet/agents/:agentId/adjust` | EXECUTIVE | Manual wallet adjustment |
| `GET` | `/wallet/bulk-deposits` | EXECUTIVE | Bulk deposit list |
| `POST` | `/wallet/bulk-deposits` | EXECUTIVE | Create bulk deposit |
| `PUT` | `/wallet/bulk-deposits/:id/approve` | EXECUTIVE | Approve & disburse |
| `PUT` | `/wallet/bulk-deposits/:id/reject` | EXECUTIVE | Reject deposit |
| `GET` | `/wallet-deposits` | All | Deposit slip list |
| `POST` | `/wallet-deposits` | All | Submit deposit slip |
| `PUT` | `/wallet-deposits/:id` | All | Update deposit slip |
| `DELETE` | `/wallet-deposits/:id` | All | Delete deposit slip |
| `GET` | `/wallet-deposits/:id/slip` | All | Download slip document |
| `POST` | `/wallet-deposits/:id/upload-slip` | All | Upload slip document |
| `GET` | `/manual-topups` | EXECUTIVE | Manual top-up list |
| `POST` | `/manual-topups` | EXECUTIVE | Record manual top-up |
| `PUT` | `/manual-topups/:id` | EXECUTIVE | Update manual top-up |
| `DELETE` | `/manual-topups/:id` | EXECUTIVE | Delete manual top-up |

---

### 6.10 Customers & CRM

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/customers` | Customer list (paginated, searchable) |
| `GET` | `/customers/search` | Quick search |
| `GET` | `/customers/export` | Export as CSV |
| `GET` | `/customers/duplicates` | Suspected duplicates |
| `POST` | `/customers/merge` | Merge duplicate records |
| `POST` | `/customers/upload` | Bulk upload from CSV |
| `GET` | `/customers/:id` | Customer profile |
| `POST` | `/customers/:customerId/sms` | Send one-off SMS |
| `GET` | `/customers/bulk-sms/preview` | Preview recipient count |
| `POST` | `/customers/bulk-sms` | Send bulk SMS campaign |
| `GET` | `/sms-campaigns` | Campaign list |
| `GET` | `/sms-campaigns/:id` | Campaign detail with delivery status |
| `POST` | `/sms/status-callback` | Twilio delivery webhook (internal) |
| `GET` | `/customer-queries` | Support ticket list |
| `POST` | `/customer-queries` | Log new query |
| `GET` | `/customer-queries/:id` | Query detail |
| `PATCH` | `/customer-queries/:id` | Update status/resolution |

---

### 6.11 Daily Reconciliation

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/daily-recons` | List submissions (filterable) |
| `GET` | `/daily-recons/previous-balance` | Last approved ending balance |
| `POST` | `/daily-recons` | Submit daily recon |
| `POST` | `/daily-recons/:id/approve` | Approve or decline |

---

### 6.12 Refunds

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/refunds` | All | Refund request list |
| `GET` | `/refunds/stats` | All | Summary stats |
| `POST` | `/refunds` | All | Submit refund request |
| `PUT` | `/refunds/:id/approve` | EXECUTIVE | Approve refund |
| `PUT` | `/refunds/:id/reject` | EXECUTIVE | Reject with reason |

---

### 6.13 POS Transactions

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/pos-transactions` | List POS transactions |
| `POST` | `/pos-transactions` | Record new POS transaction |
| `GET` | `/pos-transactions/:id` | Transaction detail |

---

### 6.14 Route Surveys

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/survey-templates` | List templates |
| `POST` | `/survey-templates` | Create template |
| `PUT` | `/survey-templates/:templateId` | Update template |
| `PATCH` | `/survey-templates/:templateId/archive` | Archive/unarchive |
| `GET` | `/survey-templates/:templateId/questions` | Template questions |
| `GET` | `/survey-tdr-users` | TDR agents available for assignment |
| `GET` | `/survey-assignments` | Assignment list |
| `POST` | `/survey-assignments` | Create assignment |
| `GET` | `/survey-assignments/:assignmentId` | Assignment detail + responses |
| `PATCH` | `/survey-assignments/:assignmentId` | Update assignment |
| `PATCH` | `/survey-assignments/:assignmentId/status` | Update status |
| `DELETE` | `/survey-assignments/:assignmentId` | Delete assignment |
| `POST` | `/survey-assignments/:assignmentId/responses` | Submit responses |
| `POST` | `/survey-assignments/:assignmentId/share` | Share via WhatsApp |

---

### 6.15 Documents, Team & Tasks

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/documents` | Document list |
| `POST` | `/documents` | Upload document |
| `DELETE` | `/documents/:documentId` | Delete document |
| `GET` | `/team` | Team member list |
| `POST` | `/team` | Add team member |
| `PUT` | `/team/:memberId` | Update team member |
| `DELETE` | `/team/:memberId` | Deactivate account |
| `POST` | `/team/:memberId/reset-password` | Send password reset email |
| `POST` | `/team/:memberId/send-invite` | Re-send invite email |
| `GET` | `/tasks` | Task list |
| `POST` | `/tasks` | Create task |
| `PATCH` | `/tasks/:taskId` | Update task status/details |

---

### 6.16 Reports, Notifications & Audit

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `POST` | `/reports/generate` | EXECUTIVE | Generate Gamma AI report |
| `GET` | `/reports/status/:generationId` | EXECUTIVE | Poll report generation status |
| `GET` | `/notifications` | All | In-app notifications |
| `GET` | `/notifications/count` | All | Unread badge count |
| `PUT` | `/notifications/:id/read` | All | Mark as read |
| `PUT` | `/notifications/mark-all-read` | All | Mark all as read |
| `GET` | `/audit-log` | EXECUTIVE | Paginated audit log |

---

## 7. Frontend Pages & Components

### 7.1 Page Inventory

```
client/src/pages/distribution-portal/
├── Login.tsx                  Portal login
├── Register.tsx               New user registration with org code
├── SetPassword.tsx            Password set from reset token
├── PortalLayout.tsx           Sidebar nav, header, auth context
├── Dashboard.tsx              KPI overview
├── Agents.tsx                 Agent org management
├── Applications.tsx           Onboarding applications
├── Locations.tsx              Work locations & agent allocation
├── Devices.tsx                POS device inventory
├── FitmentJobs.tsx            Device installation jobs
├── TransportCards.tsx         Card inventory & sales
├── StockTake.tsx              Physical card stock count
├── CardTransactions.tsx       External card transaction uploads
├── CardLookup.tsx             Quick card search
├── Customers.tsx              Customer CRM
├── CustomerQueries.tsx        Support tickets
├── Refunds.tsx                Customer refunds
├── DailyRecon.tsx             End-of-day reconciliation
├── AgentPOS.tsx               POS transaction recording
├── Wallet.tsx                 Agent wallets & bulk deposits
├── WalletDeposits.tsx         Deposit slip management
├── Commissions.tsx            Commission tracking
├── Analytics.tsx              MOS, card analytics, executive report
├── RouteSurveys.tsx           Survey template & assignment management
├── SurveyDetail.tsx           Survey response viewer
├── Tasks.tsx                  Task management
├── SmsHistory.tsx             Bulk SMS campaigns
├── Documents.tsx              Document library
├── Team.tsx                   Staff management
├── AuditLog.tsx               Audit trail
├── Products.tsx               Distribution product catalogue
├── Catalogue.tsx              Shared supplier catalogue browser
├── QuoteRequests.tsx          Supplier quote requests (feature flag)
├── BudgetRequests.tsx         Budget requests (feature flag)
├── Reports.tsx                AI-generated reports
├── Profile.tsx                User & org profile
├── Help.tsx                   Help & documentation
└── PortalUsers.tsx            Portal user management
```

### 7.2 Navigation Structure

The sidebar is organised into 5 sections:

| Section | Pages |
|---------|-------|
| **Field Ops** | Dashboard, Agents, Applications, Documents, Daily Recon, Locations *(EX)*, Devices *(EX)*, Card Stock Take, Transport Cards, Customers, Card Lookup, Refunds, Route Surveys *(EX/TDR)* |
| **Analytics** | Analytics (MOS, Card Analytics, Customer Growth, Executive Report) |
| **Commerce** | Products *(EX)*, Supplier Catalogue, Quote Requests *(flag)*, Budget Requests *(flag)*, Wallet *(EX/TDR)*, Wallet Deposits, Commissions *(EX)*, Team *(EX/TDR)*, Tasks, SMS History *(EX)*, Customer Queries, Audit Log *(EX)*, Reports *(EX)* |
| **Profile** | Profile |
| **Help** | Help |

### 7.3 UI Component Library

Built with **shadcn/ui** components — `Table`, `Card`, `Dialog`, `Select`, `Input`, `Button`, `Badge`, `Tabs`, `Sheet`, `Drawer`, `DropdownMenu`. Icons from `lucide-react`.

---

## 8. Security & Compliance

### 8.1 JWT Authentication

```json
{
  "id": "distribution-user-uuid",
  "email": "user@example.com",
  "distributionId": "org-uuid",
  "role": "EXECUTIVE",
  "accessLevel": "EXECUTIVE",
  "portal": "distribution",
  "iat": 1753000000,
  "exp": 1753086400
}
```

Every protected endpoint validates `portal === 'distribution'` in addition to JWT signature.

### 8.2 Org-Level Data Isolation

All database queries include:
```typescript
eq(table.distributionId, req.distributionUser.distributionId)
```

No cross-org data is accessible regardless of role.

### 8.3 Role Guards

```typescript
// Access level guard
function requireAccessLevel(level: AccessLevel) {
  return (req, res, next) => {
    const order = ['AGENT', 'TDR', 'EXECUTIVE'];
    if (order.indexOf(req.distributionUser.accessLevel) >= order.indexOf(level)) {
      return next();
    }
    return res.status(403).json({ error: 'Insufficient access level' });
  };
}
```

### 8.4 Audit Logging

Every write operation logs to `distribution_audit_log`:

```typescript
await db.insert(distributionAuditLog).values({
  distributionId: req.distributionUser.distributionId,
  actorUserId:    req.distributionUser.id,
  actorName:      `${user.name} ${user.surname}`,
  action:         'CREATE',           // CREATE, UPDATE, DELETE
  entityType:     'distribution_task',
  entityId:       newTask.id,
  description:    'Created task: Review route survey results',
  metadata:       { before: null, after: newTask },
  ipAddress:      req.ip
});
```

### 8.5 Password Security

- bcrypt with 10 salt rounds
- Password reset via email token (Resend integration)
- Last-admin protection — cannot deactivate or demote the last EXECUTIVE
- Self-deactivation prevention

---

## 9. External Integrations

### 9.1 FairPay Dash API

**Purpose:** Sync card transactions and top-ups from the FairPay Dash external platform.

| Endpoint | Use |
|----------|-----|
| `POST /sync` | Pull latest transactions per agent `userCode` |
| `POST /sync-topups` | Pull top-up records |
| `GET /transport-cards/balance/:pan` | Live card balance |
| `GET /transport-cards/:pan/topups` | Top-up history |
| `GET /transport-cards/:pan/trips` | Trip history |

**Sync mechanism:** `fairpayUserCode` on both `distribution_org` and `distribution_user` identifies the agent in the FairPay Dash API. Transactions are deduped on `(distributionId, facsTransactionId)`.

### 9.2 Twilio SMS

**Purpose:** Bulk SMS campaigns and individual customer messages.

| Feature | Implementation |
|---------|----------------|
| Bulk campaigns | Queued via BullMQ, sent per recipient |
| Individual SMS | Direct Twilio API call |
| Delivery status | Webhook at `POST /sms/status-callback` |
| Phone normalisation | SA numbers: `0xx` → `+27xx` |

**Environment variables required:** `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`

### 9.3 Resend Email

**Purpose:** Portal invite emails and password reset emails.

- Team member invite: sent on `POST /team/:memberId/send-invite`
- Password reset: sent on `POST /team/:memberId/reset-password`

### 9.4 Omnea / CHIPS Wallet

**Purpose:** Agent wallet management and live balance queries.

- `GET /wallet/chips-balance` — live balance from CHIPS for the HQ org wallet
- `POST /agents/check-wallets` — batch wallet registration status check
- Wallet UUID stored on `distribution_org.wallet_uuid`

### 9.5 Gamma AI Reports

**Purpose:** AI-generated executive slide reports.

- `POST /reports/generate` — triggers async generation
- `GET /reports/status/:generationId` — polls until complete
- Report link stored in `gamma_report_cache` table

---

## 10. Access Control & Authentication

### 10.1 Access Levels Summary

| Level | Scope | Examples |
|-------|-------|---------|
| `EXECUTIVE` | Full portal access, all approve/reject actions | Head of Distribution, Operations Manager |
| `TDR` | Field ops, customer management, surveys, limited analytics | Territory Development Reps |
| `AGENT` | Own POS, stock take, daily recon, own wallet deposits | Field sales agents |

### 10.2 Login Credentials (Demo)

| Email | Password | Access Level |
|-------|----------|-------------|
| `admin@santaco.co.za` | `Admin123!` | EXECUTIVE |

### 10.3 Token Storage

| Key | Value |
|-----|-------|
| `distribution_portal_token` | JWT — stored in `localStorage` |

### 10.4 Feature Flags

| Flag | Default | Controls |
|------|---------|---------|
| `FEATURE_SUPPLIER_CATALOGUE` | off | Quote Requests page |
| `FEATURE_BUDGET_REQUESTS` | off | Budget Requests page |

Enable via environment variables.

---

## 11. Technical Implementation Notes

### 11.1 Backend Route File

All distribution portal routes are in:  
`server/routes/distribution-portal.ts`

Key middleware used:
```typescript
requireDistributionAuth          // Validates JWT, attaches user/org to req
requireExecutiveAccess           // EXECUTIVE access level required
requireDistributionAuthOrTDR     // EXECUTIVE or TDR required
```

### 11.2 Frontend Auth Context

```
client/src/contexts/DistributionAuthContext.tsx
```

Provides: `user`, `org`, `login()`, `logout()`, `isAuthenticated`

Consumed via `useDistributionAuth()` hook in all portal pages.

### 11.3 Query Client Token Selection

`client/src/lib/queryClient.ts` auto-selects the correct localStorage token based on the current URL path:

```typescript
if (location.includes('/distribution-portal/')) {
  token = localStorage.getItem('distribution_portal_token');
}
```

This allows the portal to share the global TanStack Query client without auth token confusion.

### 11.4 Customer Mobile Format

`distribution_customer.mobile` is stored in **local SA format** (e.g. `0821234567`), not E.164.  
Normalise to `+27xx` before SMS sends or CHIPS lookups:
```typescript
mobile.startsWith('0') ? `+27${mobile.slice(1)}` : mobile
```

### 11.5 Card PAN Search

`distribution_transport_card.pan_number` is not indexed directly — search uses `pan_hash` (SHA-256) for efficient lookups. Never log raw PAN values.

### 11.6 FairPay Transaction Deduplication

`distribution_card_transaction` has a unique index on `(distribution_id, facs_transaction_id)`. Upload jobs use `ON CONFLICT DO NOTHING` to safely re-process the same export file.

### 11.7 Wallet Balance Caching

Live CHIPS balance calls are expensive. Cache responses for at least 30 seconds per wallet UUID in Redis to avoid hammering the CHIPS API during dashboard loads.

---

*Document End*

**SANTACO FairPay Distribution Portal — Complete Build Documentation**  
**Version 2.0 | July 2026**
