# MedRelay

**A public, tamper-evident custody and recall ledger for medicine batches, built on Gno.**

MedRelay makes the *paperwork* of pharmaceutical custody public, ordered, and hard to rewrite. Regulators approve organizations, manufacturers register products and batches, custody moves between organizations as explicit signed transfers, and recalls are issued, acknowledged, and answered on-chain. Every step is a signed transaction on a public chain, and every record can be read without a wallet.

MedRelay does **not** prove that a physical medicine is genuine. It records who claimed what, when, and under which authorization — and it is explicit about that boundary. See [Known limitations](#known-limitations-and-trust-boundaries).

- **Live on the Onyx testnet:** [`gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay`](https://onyx.testnets.gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay)
- **Not deployed to Gno.land mainnet.**

---

## The problem

Pharmaceutical supply chains are documented in private systems that each participant controls. When a recall happens, the questions that matter are: which batches exist, who held them, who was told, who responded, and did the story change afterwards?

Today those answers are assembled after the fact from records that individual companies can amend. There is no shared, ordered, independently readable account of the custody chain. MedRelay is a narrow experiment in providing exactly that — and nothing more:

- custody is an explicit transfer between named, approved organizations;
- recalls are permanent records, cleared rather than deleted;
- responses are stored as **claims**, clearly labelled as self-reported;
- the read side is public and requires no wallet, account, or permission.

## Roles and authorization

| Role | Who | What they can do |
| --- | --- | --- |
| **Regulator** | The address captured once at deployment (`GetRegulator()`) | Register / approve / suspend / reactivate organizations; issue, clear, and resolve recalls; read regulator-gated audit views |
| **Organization** | A wallet bound to an approved organization record | Register products (manufacturers), register batches, initiate transfers from its own inventory, accept or reject incoming transfers, acknowledge recalls, submit recall responses |
| **Public** | Anyone, no wallet | Verify a batch, read recall history, read the public accountability record of a recall |

Authorization is derived from the **caller's wallet**, never from an argument. A manufacturer ID passed to `RegisterProduct` is checked against the verified caller; it is not trusted. Organizations must be `Active` to act.

Organization types: `Manufacturer`, `Distributor`, `Pharmacy`, `Hospital`.
Organization states: `Pending` → `Active` → `Suspended` (and back to `Active`).

## How organizations register

1. The regulator calls `RegisterOrganization(id, name, orgType, wallet)`. The new organization starts **Pending**.
2. The regulator calls `ApproveOrganization(id)` to make it **Active**. Only active organizations can register products, hold inventory, or move custody.
3. `SuspendOrganization(id)` stops an organization from acting; `ReactivateOrganization(id)` restores it. Suspension does not erase history or inventory.
4. Wallet addresses and organization IDs are unique: a wallet cannot be bound to two organizations, and IDs cannot be reused.

## How products and batches are tracked

- A **manufacturer** calls `RegisterProduct(id, name, code, description, manufacturerID)`. The `manufacturerID` must belong to the caller.
- The same manufacturer calls `RegisterBatch(id, productID, lotNumber, manufactureDate, expiryDate, quantity)` with strict `YYYY-MM-DD` dates.
  - Dates are validated as real calendar dates at UTC midnight, the manufacture date cannot be in the future, and expiry must be strictly after manufacture.
  - The batch's initial quantity is credited to the manufacturer's inventory in the same transaction.
- Lot uniqueness is enforced per product: the same lot number cannot appear twice for one product.
- Products and batches are permanent once registered. Expiry is **computed at read time** (`Expired`), not stored.

## How custody transfers work

Inventory is tracked per `(organization, batch)` as `Available` and `Reserved`.

1. The holder calls `InitiateTransfer(transferID, batchID, senderID, recipientID, quantity)`. The quantity moves from `Available` to `Reserved` — it is committed, not yet delivered.
2. The recipient calls `AcceptTransfer(transferID)`: reserved quantity leaves the sender and is credited to the recipient.
3. The recipient may `RejectTransfer(transferID)` and the sender may `CancelTransfer(transferID)` while pending; in both cases the reserved quantity is released back to the sender.
4. Sender and recipient must be different, active organizations. Only the sender can initiate; only the recipient can accept or reject; only the sender can cancel.
5. Every transition appends an audit record (`TransferInitiated`, `TransferAccepted`, `TransferRejected`, `TransferCancelled`, `TransferRecallResolved`).

The ledger conserves quantity: the sum of holdings for a batch never changes through a transfer, only its distribution.

## How recalls are coordinated

1. The **regulator** issues `IssueRecall(recallID, batchID, reason, severity)` with severity `Low`, `Medium`, `High`, or `Critical`. Only one active recall per batch is allowed.
2. An active recall **blocks new transfers** of the batch and **blocks acceptance of pending transfers**.
3. Affected organizations (those with a ledger holding, or a pending transfer, involving the batch) call `AcknowledgeRecall(recallID)`.
4. Affected organizations then call `SubmitRecallResponse(recallID, quarantined, dispensedBeforeRecall, damaged, returned)`. The realm records:
   - `LedgerHolding` — computed by the contract from on-ledger inventory at submission time;
   - `Unreconciled` — computed as the difference between the ledger holding and the reported physical quantities;
   - the four quantity fields — **self-reported claims, not verified facts**.
5. `ResolveRecalledTransfer(transferID)` lets a pending transfer affected by a recall be settled without violating the block.
6. The regulator calls `ClearRecall(recallID)`. The recall is **cleared, never deleted**: its ID cannot be reused, and its history stays readable.
7. `GetRecallOversight(recallID)` returns the full public accountability record: the recall, every acknowledgement, every response, and every audit entry. Regulator-gated reads (`ListRecallAcknowledgements`, `ListRecallResponses`, `ListRecallAudit`, `ListTransferAudit`) remain available too, but the accountability data is public by design.

## Public batch verification

`GetBatchVerification(batchID)` returns a derived, read-only summary: product and manufacturer names, lot number, both dates at UTC midnight, initial quantity, `Recalled`, `Expired`, and the public recall facts (active recall ID, reason, severity, issuance time and address, plus recall history).

It deliberately excludes organization-level acknowledgements and reported quantities. No wallet, account, or signature is required, and no state is written.

In the frontend, `/verify` is a no-wallet lookup by batch ID, and `/verify/<batchId>` is a shareable link to the same report.

## Architecture

```
┌─────────────────────────────┐        JSON-RPC (abci_query)        ┌──────────────────┐
│  Next.js frontend           │ ──────────────────────────────────► │  Gno node        │
│  (read + write UI)          │                                     │  (Onyx testnet)  │
│                             │ ◄──── signed MsgCall ──── Adena ─── │                  │
└─────────────────────────────┘                                     └────────┬─────────┘
                                                                             │
                                                                    ┌────────▼─────────┐
                                                                    │  MedRelay realm  │
                                                                    │  (realm.gno)     │
                                                                    └──────────────────┘
```

There is **no backend service and no database**. The realm is the source of truth; the frontend is a static Next.js app that talks to a Gno node directly from the browser.

### Technology stack

| Layer | Choice |
| --- | --- |
| Ledger | Gno `realm` (`realm.gno`), Gno 0.9 module format |
| Realm dependencies | standard library only (`strings`, `time`, `chain/runtime/unsafe`) |
| Frontend | Next.js 16.4.6 (App Router), React 19.3.0, TypeScript 5, Tailwind CSS 4.3.3 |
| Wallet | Adena browser extension (whitelisting, signing, account/network events) |
| Chain access | Gno JSON-RPC `abci_query` with `vm/qeval_json`; transaction polling via `tx` |

### Repository layout

```
realm.gno                 The MedRelay realm: data model, authorization, transfers, recalls
realm_test.gno            53 realm tests (not deployed behaviour — tests only)
gnomod.toml               Module path and Gno version
frontend/                 Next.js app (see frontend/README.md)
  src/app/                Routes: (public), (workspace), (regulator)
  src/features/           blockchain, public, recalls, regulator, shared, verification, wallet, workspace
  src/lib/gno/            JSON-RPC client, TypedValue decoder, codec, read adapter
  scripts/                check:decoder, check:live, check:wallet, check:role, check:writes
design/references/        Visual references used during design
PHASE*.md, AUDIT_REPORT.md  Historical implementation and audit reports
```

### Realm function surface (36 public functions)

- **Organizations:** `RegisterOrganization`, `ApproveOrganization`, `SuspendOrganization`, `ReactivateOrganization`, `GetOrganization`, `IsActiveOrganization`, `ListOrganizations`
- **Products & batches:** `RegisterProduct`, `RegisterBatch`, `GetProduct`, `GetBatch`, `ListProductsByManufacturer`, `ListBatchesByProduct`, `GetBatchVerification`
- **Inventory:** `GetInventory`, `ListInventoryByOrganization`
- **Transfers:** `InitiateTransfer`, `AcceptTransfer`, `RejectTransfer`, `CancelTransfer`, `GetTransfer`, `ListTransfersByOrganization`, `ListTransferAudit`, `ResolveRecalledTransfer`
- **Recalls:** `IssueRecall`, `ClearRecall`, `AcknowledgeRecall`, `SubmitRecallResponse`, `GetRecall`, `GetRecallOversight`, `ListRecallsByBatch`, `ActiveRecallForBatch`, `ListRecallAcknowledgements`, `ListRecallResponses`, `ListRecallAudit`
- **Configuration:** `GetRegulator`

## Local development

### Frontend

Requirements: Node.js 20+ (developed on 24.22.1), npm 10+ (developed on 11.19.1).

```bash
cd frontend
npm install
cp .env.example .env.local     # optional; defaults point at Onyx
npm run dev                    # http://localhost:3000
```

Environment (all values are **public**; they are inlined into the browser bundle):

| Variable | Default | Meaning |
| --- | --- | --- |
| `NEXT_PUBLIC_GNO_RPC_URL` | `https://rpc.onyx.testnets.gno.land:443` | Gno JSON-RPC endpoint |
| `NEXT_PUBLIC_GNO_CHAIN_ID` | `onyx-1` | Chain the wallet is checked against |
| `NEXT_PUBLIC_REALM_PATH` | the Onyx realm path above | Realm package path |

Scripts:

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run check:decoder` | Offline wire-format and decoder checks |
| `npm run check:wallet` | Offline wallet, network-guard, and tx-state checks |
| `npm run check:role` | Offline role resolution and stale-role checks |
| `npm run check:writes` | Offline message-builder signature checks |
| `npm run check:live` | Read adapter against a live node; defaults to `http://127.0.0.1:26657` (set `GNO_RPC_URL` for Onyx, `GNO_REALM_PATH` for another realm) |

`npm run check:live` is read-only. It defaults to a local `gnodev` node, so it
fails when no local node is running. To run it against Onyx:

```bash
GNO_RPC_URL=https://rpc.onyx.testnets.gno.land:443 npm run check:live
```

On PowerShell: `$env:GNO_RPC_URL='https://rpc.onyx.testnets.gno.land:443'; npm run check:live`.

### Realm

Regenerating or testing the realm requires the Gno toolchain (`gno`, `gnokey`, `gnodev`), which is **not installed in this workspace**. The expected workflow on a machine that has it:

```bash
gno test ./...      # run realm_test.gno
gno lint ./...
```

For a local chain, `gnodev` from the repository root serves the realm on a `dev` chain; point the frontend at `http://127.0.0.1:26657` and set `NEXT_PUBLIC_GNO_CHAIN_ID=dev`.

### Deploying the realm

Deployment is a signed `MsgAddPackage` (`gnokey maketx addpkg`) carrying `gnomod.toml`, `realm.gno`, and optionally `realm_test.gno`. The chain stores the package inert until it is enabled by the network's package-approver process; it then typechecks and initializes it. Deploying to mainnet is a **separate, permanent action** and has not been performed.

## Deployment status (Onyx testnet)

| Property | Value |
| --- | --- |
| Network | `onyx-1` (Gno testnet) |
| Realm path | `gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay` |
| Package status | `live` |
| Creator / regulator | `g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp` |
| Deployment height | `1701653` |
| Deployed files | `gnomod.toml`, `realm.gno`, `realm_test.gno` |
| Public functions | 36 |
| Source identity | The deployed `realm.gno` and `realm_test.gno` are byte-for-byte identical to this repository (`realm.gno` SHA-256 `1de9767b6e7b0aaf133d73c21daf81bcf4b4b0ee1af2890d3dca80b32daef4e5`) |
| GPAS record | `passed`, `2026-12-08T01:31:50Z` on the Onyx package status board (the board reports itself *degraded*/stale) |
| Mainnet | **Not deployed** — `vm/qpkgmeta_json` on `gnoland-1` returns `status:"absent"` |

The realm has no `Render(path string)` function, so its gnoweb page shows the package's files and actions rather than a product page. The frontend is the intended human interface.

### Current chain state

The deployment is intentionally **empty**: no organizations, products, batches, transfers, or recalls have been created. Reads therefore return `not_found` / empty lists. This is the pre-demo state, not a fault.

## Verification status

What was actually run, and when (2026-12-13, in this workspace):

| Check | Result |
| --- | --- |
| `npm run typecheck` | **Pass** (exit 0) |
| `npm run build` | **Pass** — Next.js 16.4.6, 33/33 pages, TypeScript clean |
| `npm run check:decoder` | **Pass** |
| `npm run check:wallet` | **Pass** |
| `npm run check:role` | **Pass** |
| `npm run check:writes` | **Pass** |
| `npm run check:live` against Onyx | **Pass** (read adapter; empty-state responses as expected) |
| `npm run lint` | **Fail** — 14 errors, 98 warnings (remaining errors are React Compiler structural findings in wallet/data-loading hooks; entity and internal-link errors are fixed) |
| `gno test ./...` | **Not run** — Gno toolchain not installed |
| `gno lint ./...` | **Not run** — Gno toolchain not installed |

The realm's own test suite (53 tests) is included in the repository but has not been executed in this environment; the deployed package's correctness is evidenced by the chain's own typecheck-and-initialize on activation and by live reads.

## Known limitations and trust boundaries

1. **Records are not physical proof.** MedRelay records claims made by approved organizations. A batch registered as authentic is only as trustworthy as the manufacturer that registered it and the regulator that approved it.
2. **Recall responses are self-reported.** `Quarantined`, `DispensedBeforeRecall`, `Damaged`, and `Returned` cannot be verified by the realm, which has no warehouse or dispensing operation. Only `LedgerHolding` and `Unreconciled` are computed from ledger state.
3. **One regulator, fixed at deployment.** The regulator address is set in `init()` and never changes. There is no multi-signature governance or regulator rotation.
4. **No revocation of records.** Batches, products, transfers, and recalls are append-only. Mistakes are corrected by new records (e.g. clearing a recall), not by deletion.
5. **No `Render()` on the realm.** The gnoweb deployment link is a source/actions view, not a product page. The Next.js app is the user interface.
6. **No patient data, no PHI.** The realm stores organizations, products, batches, custody, and recall paperwork only. It is not a clinical system.
7. **Empty deployment.** Nothing has been created on-chain yet, so the public pages currently show empty/`not_found` states.
8. **Mainnet path is permanent.** Gno package paths cannot be reused; a mainnet deployment is a one-way commitment and requires GNOT for storage deposit and gas.
9. **Frontend wallet flows need a real Adena extension.** Signing, whitelisting, and popup behaviour cannot be fully exercised in an automated environment.
10. **License.** MIT, granted in `LICENSE` (copyright holder `Devmaxin`). Adjust the holder line before publishing if a different legal name is required.

## GPAS / package status

Gno.land testnets run an inert package policy: a submitted package is enabled only after an off-chain approver (`gpao`) verifies it and broadcasts `MsgEnablePackage`. The public board is at <https://gpas.onyx.testnets.gno.land/>. MedRelay's Onyx package is recorded as `passed` (2026-12-08T01:31:50Z), which is consistent with the package being `live` and serving 36 functions. This repository does not claim that the approver was re-run against the current tree; the deployed source is byte-identical to the tree, so the verified artifact and the published artifact are the same code.

## License

MIT — see [`LICENSE`](LICENSE). Copyright (c) 2026 Devmaxin.

## Historical documents

The `PHASE*.md`, `AUDIT_REPORT.md`, `MAINNET_READINESS_CHECK.md`, `SECOND_SCREENING_READINESS_REPORT.md`, and `REPOSITORY_RECOVERY_REPORT.md` files are retained as an honest record of how the project was built, audited, and prepared. They describe intermediate states and are not the project's documentation of record — this README and `frontend/README.md` are.
