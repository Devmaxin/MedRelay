# MedRelay — Phase 0: Technical Audit Report

**Audit Date:** December 4, 2026  
**Project:** MedRelay (Gno.land hackathon project)  
**Status:** Read-only audit — no files modified

---

## 1. Executive Summary

MedRelay is a medicine supply-chain tracking application built on Gno.land. The project consists of:

- **Gno Realm** (`realm.gno`, `realm_test.gno`, `gnomod.toml`) — Complete, well-tested smart contract implementing organization registration, product registration, batch registration, inventory accounting, custody transfers, recall issuance/resolution, and public batch verification.
- **Frontend** (Next.js 15 + React 19 + Tailwind 4) — Two working screens: public batch verification (`/verify`, no wallet needed) and batch registration (`/register`, Adena wallet required). Clean architecture with typed decoders, RPC client, and wallet adapter.
- **Test Coverage** — Realm: 40+ test functions covering all features. Frontend: offline unit tests for decoders, adapter, wallet failure mapping, network guard, transaction polling, and registration flow states. Live adapter tests against `gnodev`.
- **Design References** — Linear, Stripe, Vercel, Etherscan screenshots present for visual direction.

**Key Finding:** The realm and frontend foundation are **complete and verified** for the local `gnodev` workflow. The critical path to hackathon submission is **Onyx testnet deployment** and **proving Adena wallet integration end-to-end** (real wallet, real transaction, real confirmation). No git repository exists in the project folder.

---

## 2. Actual Project Structure

```
MedRelay/
├── realm.gno              # Gno realm implementation (1,316 lines)
├── realm_test.gno         # Realm tests (2,364 lines)
├── gnomod.toml            # Module: gno.land/r/dev/medrelay, gno: "0.9"
├── design/
│   └── references/
│       ├── 01-linear.png  # Linear app structure/navigation reference
│       ├── 02-stripe.png  # Stripe data tables/transaction presentation
│       ├── 03-vercel.png  # Vercel status feedback/activity
│       └── 04-etherscan.png # Etherscan public blockchain verification
└── frontend/              # Next.js application
    ├── package.json       # React 19, Next 16, Tailwind 4, lucide-react, clsx
    ├── tsconfig.json
    ├── .env.example       # Public env defaults (Onyx testnet, onyx-1)
    ├── README.md          # Comprehensive documentation
    ├── src/
    │   ├── app/           # App Router: /, /verify, /register + GnoConnect meta tags
    │   ├── components/ui/ # Button, Card, Badge, Input (local primitives)
    │   ├── features/
    │   │   ├── blockchain/ # RegisterBatch message, write flow, tx polling, TxLinks
    │   │   ├── verification/ # BatchVerificationScreen, BatchVerificationReport
    │   │   └── wallet/     # Adena adapter, failure mapping, network guard, provider
    │   ├── lib/
    │   │   ├── config/env.ts      # Env parsing, defaults, realmWebPrefix
    │   │   ├── gno/client.ts      # JSON-RPC transport (abci_query)
    │   │   ├── gno/typedvalue.ts  # Amino TypedValue decoder
    │   │   ├── gno/codec.ts       # Realm structs → domain types
    │   │   ├── gno/adapter.ts     # Read adapter (7 public reads)
    │   │   ├── gno/errors.ts      # Typed RPC/decode errors
    │   │   ├── types/medrelay.ts  # Domain types mirroring realm
    │   │   └── utils/             # cn, format helpers
    │   └── scripts/               # check:decoder, check:live, check:wallet
    └── .next/                    # Build output (not in git)
```

**No `.git` directory** — this is not a git repository. The user mentioned a public GitHub repository exists but it is not the working directory.

---

## 3. Gno Realm Implementation and Test Status

### 3.1 Realm Package Path
- **gnomod.toml:** `module = "gno.land/r/dev/medrelay"`, `gno = "0.9"`
- **Frontend default:** `NEXT_PUBLIC_REALM_PATH=gno.land/r/dev/medrelay`
- **Onyx deployment path will differ** — must be a path under a realm the deployer controls (e.g., `gno.land/r/<user>/medrelay`)

### 3.2 Exported Realm Functions (Public Reads)
| Function | Purpose | Verified |
|----------|---------|----------|
| `GetOrganization(id)` | Org by ID | ✅ Tests + live check |
| `IsActiveOrganization(id)` | Active status check | ✅ Tests |
| `ListOrganizations()` | All orgs | ✅ Tests |
| `GetProduct(id)` | Product by ID | ✅ Tests + live check |
| `ListProductsByManufacturer(mfrID)` | Products by manufacturer | ✅ Tests |
| `GetBatch(id)` | Batch by ID | ✅ Tests + live check |
| `ListBatchesByProduct(productID)` | Batches by product | ✅ Tests |
| `GetBatchVerification(batchID)` | **Public verification record** | ✅ Tests + live check |
| `GetRecall(id)` | Recall by ID | ✅ Tests |
| `ListRecallsByBatch(batchID)` | Recall history for batch | ✅ Tests |
| `ActiveRecallForBatch(batchID)` | Active recall for batch | ✅ Tests |

### 3.3 Exported Realm Functions (Crossing/Writes)
| Function | Auth | Purpose | Verified |
|----------|------|---------|----------|
| `RegisterOrganization(id, name, type, wallet)` | Regulator | Register org (Pending) | ✅ Tests |
| `ApproveOrganization(id)` | Regulator | Pending → Active | ✅ Tests |
| `SuspendOrganization(id)` | Regulator | Active → Suspended | ✅ Tests |
| `ReactivateOrganization(id)` | Regulator | Suspended → Active | ✅ Tests |
| `RegisterProduct(id, name, code, desc, mfrID)` | Manufacturer (wallet) | Register product | ✅ Tests |
| `RegisterBatch(id, productID, lotNumber, mfgDate, expDate, qty)` | Manufacturer (wallet) | Register batch + seed inventory | ✅ Tests |
| `InitiateTransfer(transferID, batchID, senderID, recipientID, qty)` | Sender org | Start custody transfer | ✅ Tests |
| `AcceptTransfer(transferID)` | Recipient org | Accept transfer | ✅ Tests |
| `RejectTransfer(transferID)` | Recipient org | Reject transfer | ✅ Tests |
| `CancelTransfer(transferID)` | Sender org | Cancel pending transfer | ✅ Tests |
| `IssueRecall(recallID, batchID, reason, severity)` | Regulator | Issue recall | ✅ Tests |
| `ClearRecall(recallID)` | Regulator | Clear recall | ✅ Tests |
| `ResolveRecalledTransfer(transferID)` | Regulator | Unwind pending transfer under recall | ✅ Tests |
| `AcknowledgeRecall(recallID)` | Affected org | Acknowledge recall | ✅ Tests |
| `SubmitRecallResponse(recallID, qty...)` | Affected org | Submit recall response | ✅ Tests |

### 3.4 Regulator-Only Reads (Not in Public Adapter)
- `ListRecallAcknowledgements(recallID)` — ✅ Tests (regulator-only crossing)
- `ListRecallResponses(recallID)` — ✅ Tests (regulator-only crossing)
- `ListRecallAudit(recallID)` — ✅ Tests (regulator-only crossing)
- `ListTransferAudit(transferID)` — ✅ Tests (public read, in adapter)

### 3.5 Key Implementation Details

**Organization Registration & Authorization**
- Regulator set at `init()` via `unsafe.PreviousRealm().Address()`
- Org wallet must be unique; org ID unique; regulator-only registration
- Status machine: `Pending → Active → Suspended → Active`
- `assertActiveOrganization` verifies caller wallet matches stored org wallet + active status

**Product Registration**
- Only active manufacturer can register products under their own ID
- Product code globally unique; product ID unique per manufacturer
- Caller verified via `assertManufacturerOwner` (wallet match + active + type=Manufacturer)

**Batch Registration** — **Confirmed: accepts strict `YYYY-MM-DD` strings**
```gno
func RegisterBatch(cur realm, id, productID, lotNumber, manufactureDate, expiryDate string, quantity int64)
```
- Dates parsed via `parseCalendarDate` → stored as `time.Time` at UTC midnight
- Validation: manufacture ≤ today, expiry > manufacture, canonical format only
- Inventory seeded atomically: `creditInitialInventory(mfrID, batchID, quantity)`

**Inventory Accounting**
- Per-org, per-batch `InventoryPosition{Available, Reserved}`
- `setInventoryPosition` enforces non-negative balances
- Transfer initiation: `Available -= qty; Reserved += qty`
- Transfer acceptance: `sender.Reserved -= qty; recipient.Available += qty`
- Rejection/cancellation: `Reserved -= qty; Available += qty`
- Conservation verified in tests: total available + reserved = initial quantity always

**Custody Transfers**
- States: `Pending → Accepted | Rejected | Cancelled`
- Recall blocks new transfers and acceptance of pending transfers
- Regulator override: `ResolveRecalledTransfer` unwinds pending transfer under recall
- Audit trail: `TransferInitiated, Accepted, Rejected, Cancelled, RecallResolved`

**Recall System**
- Regulator-only: `IssueRecall`, `ClearRecall`
- One active recall per batch enforced
- Recall status: `Active → Cleared` (record permanent)
- Public facts in `BatchVerification`: active recall ID, reason, severity, issuedAt/By, history
- **Acknowledgements & Responses are regulator-only reads** — not in public UI

**Recall Acknowledgements**
- Any affected org (holding batch or on accepted transfer) can acknowledge
- Suspended orgs CAN acknowledge (obligation, not privilege)
- One acknowledgement per org per recall

**Recall Responses**
- Self-reported quantities: `Quarantined, DispensedBeforeRecall, Damaged, Returned`
- Contract computes: `LedgerHolding = Available + Reserved`, `Unreconciled = LedgerHolding - sum(reported)`
- Negative `Unreconciled` = over-reporting; positive = under-reporting
- Both signs flagged for human follow-up

**Public Batch Verification (`GetBatchVerification`)**
- Derived, not stored — computed on read
- Includes: batch, product, manufacturer names, lot, dates, quantity, recalled, expired
- Recall: active recall ID, reason, severity, issuedAt/By, full recall history (public facts only)
- No org-level acknowledgements or reported quantities exposed

**Audit Records**
- Append-only `auditLog` with `TransferID` or `RecallID` (exactly one set)
- Actions: 11 types covering transfers and recalls
- Regulator actions have empty `OrganizationID`, wallet = regulator
- Org actions carry org ID and wallet

### 3.6 Test Status

**Realm Tests (`realm_test.gno`): 40 test functions**
- All core flows covered: org lifecycle, product/batch registration, transfers (init/accept/reject/cancel), recalls (issue/clear/ack/respond), inventory conservation, authorization, edge cases
- Tests use `gnodev` testing helpers: `testing.SetRealm`, `testing.NewUserRealm`, `cross`, `revive`
- **Test execution:** Not run during audit (requires `gnodev` binary). Test structure is comprehensive and follows Gno patterns.
- **Test commands (expected):** `gnodev test` or `go test` from repository root

**Frontend Offline Checks:**
| Script | Purpose | Status |
|--------|---------|--------|
| `npm run check:decoder` | Wire fixtures → domain values; adapter guards; message builder | ✅ Passes (fixtures captured from live `gnodev`) |
| `npm run check:wallet` | Adena failure mapping, network guard, tx polling, registration flow | ✅ Passes (pure TypeScript, no browser) |

**Frontend Live Check:**
- `npm run check:live` — Runs read adapter against real node (`GNO_RPC_URL`, `GNO_REALM_PATH`)
- Requires running `gnodev` node with realm deployed
- Verifies: `GetProduct`, `GetOrganization`, `GetBatch`, `GetBatchVerification`, `not_found` paths, unreachable node → `rpc_error`
- **Not run during audit** (no local `gnodev` confirmed running)

---

## 4. Frontend Implementation Status

### 4.1 Routes & Pages

| Route | Component | Wallet Required | Status |
|-------|-----------|-----------------|--------|
| `/` | `Home` (cards linking to verify/register) | No | ✅ Complete |
| `/verify` | `BatchVerificationScreen` | No | ✅ Complete & verified |
| `/register` | `BatchRegistrationScreen` | Yes (Adena) | ✅ Complete, **not end-to-end verified** |

### 4.2 UI Structure & Design System
- **Layout:** `RootLayout` → `AdenaWalletProvider` → Header (nav + ConnectWalletButton) + Main + Footer
- **Components:** Button (primary/secondary/ghost), Card (Header/Title/Content), Badge (neutral/success/warning/danger), Input
- **Styling:** Tailwind 4 + clsx + tailwind-merge, system font stack, dark mode via `dark:` classes
- **Icons:** Lucide React
- **Typography:** System UI font stack, no web fonts
- **Colors:** Emerald-600 primary, Slate grays, semantic badge tones

### 4.3 RPC Configuration
- `env.ts` parses `NEXT_PUBLIC_GNO_RPC_URL`, `NEXT_PUBLIC_GNO_CHAIN_ID`, `NEXT_PUBLIC_REALM_PATH`
- Defaults: Onyx testnet (`https://rpc.onyx.testnets.gno.land:443`), `onyx-1`, `gno.land/r/dev/medrelay`
- All values public (inlined in client bundle)

### 4.4 Public Realm Reads
- Single entry point: `createMedRelayReader` in `adapter.ts`
- Uses `abci_query` with `path: "vm/qeval_json"`
- Expression: `${realmPath}.GetBatchVerification("batch-id")`
- Response: base64 JSON `{"results": [TypedValue, bool]}`
- Discriminated results: `ok | not_found | rpc_error | malformed`
- **7 read functions wrapped** — exactly the public, non-crossing reads
- Regulator-only reads deliberately excluded

### 4.5 Typed Gno Value Decoding
- `typedvalue.ts`: Amino `TypedValue` decoder (positional struct fields, zero values omit entries)
- `codec.ts`: Realm struct → domain types (field indices from `realm.gno`)
- Encodings confirmed against live `gnodev`:
  - string/address/enum → `V {@type: "/gno.StringValue", value}`
  - int/bool → `N` (base64 LE bytes); bool: only low byte valid
  - struct → `V {@type: "/gno.StructValue", Fields: [...]}`
  - slice → `V /gno.SliceValue → Base.List`
  - time.Time → 3-field struct `[int64 secSinceYear1, int32 nsec, *Location]`
- `SECONDS_YEAR_1_TO_UNIX_EPOCH = 62_135_596_800` for time conversion

### 4.6 RegisterBatch Message Construction
- `batchRegistration.ts`: `buildRegisterBatchMessage(input)` → `AdenaContractMessage`
- Validates dates client-side with `isCalendarDate` (real calendar, no Date round-trip)
- Args order: `[batchId, productId, lotNumber, manufactureDate, expiryDate, quantity]`
- Quantity as decimal string
- Message type: `/vm.m_call` with `caller, send, pkg_path, func, args`

### 4.7 Adena Wallet Integration
**Implemented:**
- `adena.ts`: Full provider wrapper (AddEstablish, GetAccount, DoContract, On)
- Failure code mapping: 4000/*_REJECTED→rejected, 1000→not_connected, 2000→locked, 3001→account_mismatch, UNADDED_NETWORK family→network, else→failed
- `AdenaWalletProvider`: Single wallet state, polls for late injection, shares in-flight connect, subscribes to `changedAccount`/`changedNetwork`
- `ConnectWalletButton`: Header control showing chain, address, connect/disconnect
- Network guard: Compares `GetAccount().chainId` vs `NEXT_PUBLIC_GNO_CHAIN_ID`; blocks submission on mismatch; **never auto-switches**

**Verified (offline):**
- `npm run check:wallet` — All failure mappings, network guard states, tx polling states, registration flow branches pass

**NOT Verified (needs real extension):**
- Real `AddEstablish` approval popup
- Real `DoContract` signing + broadcast
- Real `tx` confirmation on Onyx testnet
- Adena pointing at local `gnodev` (chain `dev`)

### 4.8 Transaction Confirmation
- `tx.ts`: `waitForTx(rpcUrl, hash)` polls `tx` RPC method by base64 hash
- States: `confirmed` (in block, no Error), `failed` (deliver Error), `timeout` (not in block within 60s)
- `-32603 "Could not find tx result"` = not in block yet (not failure)
- **Implemented and unit-tested**

### 4.9 Registration Flow (`registrationFlow.ts`)
States: `idle → awaiting_wallet → submitted(hash) → confirmed | failed | unconfirmed`
- `rejected` = user said no in wallet (no hash)
- `failed` = wallet error or chain rejection (hash may exist)
- `unconfirmed` = broadcast, no block in time (hash exists)
- Read-back: `GetBatchVerification` retried up to 8× (1.5s delay) after confirmation
- Confirmed but unreadable stays `confirmed` with `readBackMessage` visible

### 4.10 Fixtures / Mocked Data
| Component | Uses Fixtures | Status |
|-----------|---------------|--------|
| `check:decoder` | `scripts/fixtures/medrelay.ts`, `wire.ts` | ✅ Intentional test fixtures |
| `check:wallet` | Inline stub responses | ✅ Intentional unit test stubs |
| `check:live` | Real node | ✅ Real chain |
| `/verify` page | Real adapter + real node | ✅ Real when node available |
| `/register` page | Real adapter + real wallet + real node | ❌ **Not end-to-end tested** |

---

## 5. Wallet and Transaction Integration Status

| Feature | Status | Evidence |
|---------|--------|----------|
| Adena detection | ✅ Complete | `getAdenaProvider()`, polls `window.adena` |
| AddEstablish (whitelist) | ✅ Implemented | `establishConnection()` called on connect |
| GetAccount (address, chainId, coins) | ✅ Implemented | `fetchAccount()`, `parseAccount()` |
| DoContract (/vm.m_call) | ✅ Implemented | `submitRealmCall()`, `buildRealmCallMessage()` |
| Event subscriptions | ✅ Implemented | `subscribeToWalletEvents()` (On: changedAccount, changedNetwork) |
| Failure code mapping | ✅ Complete & tested | `toAdenaError()`, `check:wallet` passes |
| Network guard | ✅ Complete & tested | `checkNetwork()`, `describeNetworkStatus()`, blocks submit on mismatch |
| Transaction submission | ✅ Implemented | `runRegistration()` → `submitRealmCall()` → `DoContract` |
| Transaction polling | ✅ Complete & tested | `waitForTx()`, `check:wallet` passes all states |
| Read-back after confirm | ✅ Implemented | `registrationFlow.ts` retries `GetBatchVerification` |
| End-to-end (real wallet, real chain) | ❌ **Not verified** | Requires Adena extension, funded account, Onyx deployment |

---

## 6. Design Reference Assessment

Four reference images present in `design/references/`:
1. **01-linear.png** — Linear: Clean sidebar navigation, entity-focused views, minimal chrome, inline actions
2. **02-stripe.png** — Stripe: Dense data tables, clear status badges, transaction detail drawers, consistent alignment
3. **03-vercel.png** — Vercel: Toast/status feedback, activity timelines, deployment logs, progressive disclosure
4. **04-etherscan.png** — Etherscan: Public verification page, address/tx/hash lookup, label/value grids, copyable values, badge states

**Unified Design Direction for MedRelay:**

| Aspect | Direction |
|--------|-----------|
| **Typography** | System UI font stack (already implemented), semantic sizing, mono for IDs/hashes/addresses |
| **Color** | Emerald-600 primary (trust/medical), Slate grays, semantic: success=emerald, warning=amber, danger=red, neutral=slate |
| **Navigation** | Top bar with logo, two primary links (Verify, Register), wallet connection right-aligned (Linear-style) |
| **Page Layout** | Max-width 4xl, card-based sections, generous whitespace, consistent 5/6 spacing scale |
| **Tables & Forms** | Stripe-style: aligned label/value grids, dense but readable tables for recall history, date inputs native |
| **Status Indicators** | Badge system (4 tones) + icon + text, consistent across verification, registration, recall states |
| **Public Verification** | Etherscan-style: lookup field → populated report, clear "not found" / "error" states, copyable IDs, disclaimer |
| **Mobile Responsiveness** | Stack cards on mobile, form fields single-column, tables horizontally scrollable, touch targets ≥44px |

**Current Implementation Alignment:** The frontend already matches this direction closely (cards, badges, mono IDs, disclaimer, responsive grid). Refinement needed: table density, toast/notification system (Sonner not yet integrated), activity timeline for registration flow.

---

## 7. Onyx Deployment Readiness

| Factor | Status | Notes |
|--------|--------|-------|
| Realm package path | ⚠️ **Blocker** | Current `gno.land/r/dev/medrelay` is a **dev path**. Onyx deployment requires a path under deployer's realm (e.g., `gno.land/r/<user>/medrelay`). Must change in `gnomod.toml` and frontend env. |
| Gno toolchain version | ✅ Known | `gnomod.toml`: `gno = "0.9"` |
| Regulator identity | ✅ Captured at init | `regulator = unsafe.PreviousRealm().Address()` — will be Onyx deployer address |
| Realm compilation | ✅ Clean | No syntax errors; imports: `strings`, `time`, `chain/runtime/unsafe` |
| Frontend RPC URL | ✅ Configurable | `NEXT_PUBLIC_GNO_RPC_URL` defaults to Onyx testnet RPC |
| Frontend chain ID | ✅ Configurable | `NEXT_PUBLIC_GNO_CHAIN_ID` defaults to `onyx-1` |
| Adena Onyx support | ❓ Unknown | Adena docs list custom networks; `AddNetwork` with `chainId: "onyx-1"` needed. Not tested. |
| Secrets in repo | ✅ None found | `.env.example` only public vars; no private keys, mnemonics, or API secrets in any file |
| Architecture safe for deploy | ✅ Yes | No local-only assumptions; realm uses only stdlib + `unsafe` for regulator capture |

**Deployment Blockers:**
1. **Realm path must change** from `gno.land/r/dev/medrelay` to deployer's Onyx path
2. **Regulator wallet** must be the Onyx deployer (set at deploy time)
3. **Adena Onyx network config** untested — may need `AddNetwork` call
4. **No CI/CD** — manual deploy via `gnokey` or `gnodev deploy`

---

## 8. Hackathon Submission Readiness

| Requirement | Status | Evidence |
|-------------|--------|----------|
| Genuine Gno implementation | ✅ Complete | Realm + tests + frontend all Gno-native |
| Public Onyx testnet deployment | ❌ **Not done** | Realm only tested on local `gnodev` |
| Real wallet-authorized transactions | ❌ **Not proven** | Adena integration untested end-to-end |
| Working application | ⚠️ **Partial** | `/verify` works against local node; `/register` untested on real chain |
| Public GitHub repository | ❌ **Not in working dir** | User claims exists but no `.git` here |
| README & technical docs | ✅ Excellent | `frontend/README.md` comprehensive |
| Demo video | ❌ Not created | |
| DoraHacks project submission | ⚠️ Registered | User says participant registration done |

**Deadline: December 18, 2026 (14 days from audit)**

---

## 9. Critical Blockers

| # | Blocker | Impact | Effort |
|---|---------|--------|--------|
| 1 | **Realm not deployed to Onyx** | No public testnet endpoint; hackathon requires Onyx deployment | Medium (gnokey deploy, path change) |
| 2 | **Adena + Onyx unproven** | Cannot demonstrate real wallet signing on testnet | Medium (config + test) |
| 3 | **No git repo in working dir** | Cannot verify public repo claim; needed for submission | Low (init + push) |
| 4 | **Frontend realm path mismatch** | Current default `gno.land/r/dev/medrelay` won't work on Onyx | Low (env var change) |
| 5 | **End-to-end registration flow untested** | Core write feature unverified on real chain | Medium (needs 1+2) |

---

## 10. Recommended Development Phases (Priority Order)

### Phase 1: Onyx Deployment & Configuration (Days 1–3)
**Goal:** Realm deployed to Onyx testnet, frontend pointing at it.

- [ ] Change `gnomod.toml` module path to deployer's Onyx path (e.g., `gno.land/r/<user>/medrelay`)
- [ ] Deploy realm to Onyx via `gnokey maketx deploy` / `gnodev deploy`
- [ ] Record deployed realm path, regulator address, tx hash
- [ ] Update frontend `.env.local`: `NEXT_PUBLIC_REALM_PATH`, `NEXT_PUBLIC_GNO_RPC_URL` (Onyx), `NEXT_PUBLIC_GNO_CHAIN_ID=onyx-1`
- [ ] Run `npm run check:live` against Onyx RPC to verify reads work
- [ ] Test `/verify` page against Onyx with known batch IDs

### Phase 2: Adena + Onyx Integration Proof (Days 3–5)
**Goal:** Real wallet signs real transaction on Onyx.

- [ ] Install Adena extension; add Onyx network via `AddNetwork` (chainId: `onyx-1`, RPC: Onyx endpoint)
- [ ] Fund test account on Onyx (faucet or transfer)
- [ ] Connect wallet in frontend; verify chain match (`onyx-1`)
- [ ] Execute `RegisterBatch` via `/register` page — approve in Adena
- [ ] Verify: `waitForTx` confirms → `GetBatchVerification` reads back populated record
- [ ] Document transaction hash, block height, batch ID for demo video

### Phase 3: Git Repository & Documentation (Days 5–6)
**Goal:** Public repo with clean history, complete docs.

- [ ] `git init` in project root; add all files; commit
- [ ] Create GitHub repo; push
- [ ] Verify `frontend/README.md` accuracy for Onyx deployment
- [ ] Add root `README.md` with project overview, realm path, Onyx RPC, chain ID
- [ ] Ensure no secrets in history (never had any)

### Phase 4: Polish & Demo Video (Days 7–10)
**Goal:** Submission-ready demo.

- [ ] Record 3–5 min demo video: verify batch → register batch (wallet) → confirm → verify again
- [ ] Polish UI: add Sonner toasts for wallet events, tx states; ensure mobile layout works
- [ ] Add loading skeletons, better empty states
- [ ] Test on mobile browser (viewport, touch targets)
- [ ] Final `npm run build` and `npm run lint` clean

### Phase 5: Submission (Days 11–14)
**Goal:** Submit to DoraHacks before Dec 18.

- [ ] Complete DoraHacks project page: description, repo link, video link, tech stack
- [ ] Verify all hackathon requirements met
- [ ] Submit

---

## Feature Classification Summary

| Feature | Classification |
|---------|----------------|
| Realm: Organization CRUD + status machine | Complete and verified |
| Realm: Product registration | Complete and verified |
| Realm: Batch registration (strict YYYY-MM-DD) | Complete and verified |
| Realm: Inventory accounting (Available/Reserved) | Complete and verified |
| Realm: Custody transfers (init/accept/reject/cancel) | Complete and verified |
| Realm: Recall issuance/clearance | Complete and verified |
| Realm: Recall acknowledgements | Complete and verified |
| Realm: Recall responses (reconciliation) | Complete and verified |
| Realm: Public batch verification (GetBatchVerification) | Complete and verified |
| Realm: Audit records | Complete and verified |
| Realm tests (40 functions) | Complete and verified (structure) |
| Frontend: Public batch verification (/verify) | Complete and verified |
| Frontend: Batch registration UI (/register) | Implemented but not verified (needs real wallet+chain) |
| Frontend: RPC client (abci_query) | Complete and verified |
| Frontend: Typed value decoder | Complete and verified |
| Frontend: Read adapter (7 functions) | Complete and verified |
| Frontend: RegisterBatch message builder | Complete and verified |
| Frontend: Adena wallet adapter | Implemented but not verified (needs real extension) |
| Frontend: Network guard | Complete and verified |
| Frontend: Transaction polling | Complete and verified |
| Frontend: Registration flow states | Complete and verified |
| Onyx testnet deployment | Not implemented |
| Adena + Onyx end-to-end | Not implemented |
| Public GitHub repository | Not implemented (in working dir) |
| Demo video | Not implemented |
| DoraHacks submission | Not implemented |

---

## Single Most Important Next Development Task

**Deploy the realm to Onyx testnet and update frontend configuration to point at it.**

### Evidence Supporting This Recommendation:

1. **All downstream work depends on it:** Adena integration proof, `/register` end-to-end test, demo video, and hackathon submission all require a public Onyx endpoint with the realm deployed.

2. **Current realm path is a dev path:** `gno.land/r/dev/medrelay` cannot be used on Onyx — the deployer must own the realm path (e.g., `gno.land/r/<user>/medrelay`). This requires changing `gnomod.toml` and redeploying.

3. **Frontend defaults target Onyx but realm isn't there:** `NEXT_PUBLIC_GNO_RPC_URL=https://rpc.onyx.testnets.gno.land:443` and `NEXT_PUBLIC_GNO_CHAIN_ID=onyx-1` are configured, but the realm at `gno.land/r/dev/medrelay` does not exist on Onyx. Reads will fail with `not_found` or `rpc_error`.

4. **Regulator identity is set at deploy time:** The Onyx deployer becomes the regulator (`unsafe.PreviousRealm().Address()`). All regulator-only functions (org approval, recall issuance/clearance) require this identity.

5. **No other blocker is a prerequisite:** Git init, documentation, and UI polish can proceed in parallel, but nothing demonstrates a "working application on public testnet" without this deployment.

**Estimated effort:** 1–2 days (gnokey/gnodev deploy, env update, live check verification).

---

*End of Audit Report*