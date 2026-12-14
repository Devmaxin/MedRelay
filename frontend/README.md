# MedRelay frontend

The user interface over the MedRelay Gno realm (`gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay`),
which is **live on the Onyx testnet (`onyx-1`)**. It has three surfaces:

- **Public** (no wallet): landing page, `/about`, `/how-it-works`, `/recalls`,
  and batch verification at `/verify` and `/verify/<batchId>`.
- **Workspace** (an approved organization's wallet): `/app` overview,
  `/app/organization`, `/app/products`, `/app/batches`, `/app/inventory`,
  `/app/transfers`, `/app/recalls`, and organization registration at
  `/register`.
- **Regulator** (the deployer's wallet): `/regulator` overview,
  `/regulator/organizations`, `/regulator/recalls`, `/regulator/transfers`.

Writes are signed with an [Adena](https://adena.app) wallet and broadcast as
`vm.m_call` messages; reads are wallet-free `abci_query` calls.

The Gno realm lives in the repository root (`realm.gno`, `realm_test.gno`,
`gnomod.toml`) and is not touched by this package. See the root `README.md` for
the realm's data model, roles, and deployment status.

## Requirements

- Node.js 20+ (developed on 24.22.1)
- npm 10+ (developed on 11.19.1)
- Optional: [Adena](https://adena.app) browser extension, for the wallet parts
- Optional: a Gno node with the realm deployed (or `gnodev` for local work)

## Setup

```bash
cd frontend
npm install
cp .env.example .env.local     # then edit if needed
npm run dev                    # http://localhost:3000
```

### Environment

| Variable | Default | Meaning |
| --- | --- | --- |
| `NEXT_PUBLIC_GNO_RPC_URL` | `https://rpc.onyx.testnets.gno.land:443` | Gno JSON-RPC endpoint |
| `NEXT_PUBLIC_GNO_CHAIN_ID` | `onyx-1` | Chain the wallet is checked against |
| `NEXT_PUBLIC_REALM_PATH` | `gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay` | Realm package path |

Every value is **public** — `NEXT_PUBLIC_*` is inlined into the browser bundle.
No private key, mnemonic or API secret belongs in these variables or in any
committed file. Chain IDs in use: `onyx-1` (Onyx testnet), `gnoland-1`
(mainnet), `dev` (local `gnodev`).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run check:decoder` | Offline checks: wire-format fixtures → domain values, plus adapter behaviour against a stubbed transport |
| `npm run check:live` | Runs the read adapter against a real node; defaults to `http://127.0.0.1:26657` (`GNO_RPC_URL`, `GNO_REALM_PATH`) |
| `npm run check:wallet` | Offline checks: Adena failure mapping, network guard, tx polling, registration states |
| `npm run check:role` | Offline checks: role resolution, wallet switching, stale-role handling |
| `npm run check:writes` | Offline checks: every write message builder's argument order and validation |

### Running the live check

`npm run check:live` is read-only: it queries the realm and never signs or
broadcasts a transaction. With no environment override it targets a local
`gnodev` node at `http://127.0.0.1:26657`, so it fails if no local node is
running.

To run the same checks against the live Onyx deployment, set `GNO_RPC_URL`:

```bash
# POSIX
GNO_RPC_URL=https://rpc.onyx.testnets.gno.land:443 npm run check:live

# PowerShell
$env:GNO_RPC_URL='https://rpc.onyx.testnets.gno.land:443'; npm run check:live
```

`GNO_REALM_PATH` overrides the realm path in the same way; the default is the
Onyx realm path. The app itself always uses `NEXT_PUBLIC_GNO_RPC_URL`, not
`GNO_RPC_URL` — the latter is only for this check script.

## Layout

```
src/
  app/                     App Router route groups and the GnoConnect meta tags
    (public)/              /, /about, /how-it-works, /recalls, /verify[/batchId]
    (workspace)/           /register, /app[/organization|products|batches|inventory|transfers|recalls]
    (regulator)/           /regulator[/organizations|recalls|transfers]
  components/layout/       Public header, workspace/regulator sidebars, topbar, mobile nav
  components/ui/           Local primitives (button, card, badge, input, table, dialog, toast, …)
  features/
    blockchain/            Write builders, message signatures, tx confirmation, TxLinks
    public/                Landing, about, how-it-works, public recall list
    recalls/               Recall detail, acknowledgement, response, oversight views
    regulator/             Regulator dashboards and actions
    shared/                Cross-surface read hooks and presentational pieces
    verification/          Batch verification screen and report
    wallet/                Adena adapter, role resolution, network guard, wallet provider
    workspace/             Organization workspace screens
  hooks/                   Shared React hooks
  lib/
    config/env.ts          Environment parsing and defaults
    gno/client.ts          JSON-RPC transport (abci_query)
    gno/typedvalue.ts      Amino TypedValue decoder
    gno/codec.ts           Realm structs → domain types
    gno/derived.ts         Derived read helpers
    gno/adapter.ts         The MedRelay read adapter
    types/medrelay.ts      Domain types mirroring the realm
scripts/                   check:decoder / live / wallet / role / writes harnesses
```

The `(regulator)` and `(workspace)` route groups are guarded by the connected
wallet's role, resolved from the realm (`GetRegulator`, `GetOrganization`).

## How reads work

`src/lib/gno/adapter.ts` is the only place the app talks to a chain. Each call
is an `abci_query` with `path: "vm/qeval_json"`, whose `data` is base64 of an
expression such as:

```
gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay.GetBatchVerification("batch-amx-001")
```

Wrapped functions: `GetBatchVerification`, `GetBatch`, `GetProduct`,
`GetOrganization`, `IsActiveOrganization`, `ListOrganizations`,
`ListProductsByManufacturer`, `ListBatchesByProduct`, `GetInventory`,
`ListInventoryByOrganization`, `GetTransfer`, `ListTransfersByOrganization`,
`ListTransferAudit`, `GetRecall`, `ListRecallsByBatch`, `ActiveRecallForBatch`,
`GetRecallOversight`, `GetRegulator`.

Public reads use the non-crossing functions. The regulator-gated crossing
functions `ListRecallAcknowledgements`, `ListRecallResponses` and
`ListRecallAudit` are deliberately **not** wrapped: the regulator surface reads
the same records through the public `GetRecallOversight`, so the UI never
depends on a caller-gated read and the accountability data stays readable
without a wallet.

Every call resolves to a discriminated result — `ok`, `not_found`, `rpc_error`
or `malformed` — so "the realm has no such batch" never looks like "the node
failed", and a failed evaluation (which the node returns as HTTP 200 with an
error string inside `ResponseBase.Error`) never looks like an empty success.

### The wire format

`vm/qeval_json` returns Amino `TypedValue` structures: structs are **positional**
arrays of field values with no field names, and a zero value omits its `V`/`N`
entry entirely. Field order therefore comes from `realm.gno`, and
`src/lib/gno/codec.ts` must be updated whenever a realm struct changes.

Encodings confirmed against a live node:

| Gno type | Wire form |
| --- | --- |
| `string`, named string types, `address` | `V {"@type": "/gno.StringValue", value}` |
| `int64`, `int32` | `N`, base64 of little-endian bytes |
| `bool` | `N`, 8 bytes: only the low byte is the value; the other seven are uninitialised |
| struct | `V {"@type": "/gno.StructValue", Fields: [...]}` |
| slice | `V /gno.SliceValue` → `Base.List` |
| `time.Time` | 3-field struct: `[int64 seconds since year 1, int32 nanoseconds, *time.Location]` |

`time.Time` uses the pre-Go-1.9 layout (seconds from year 1), not the current
Go `wall`/`ext` encoding. `typedvalue.ts` converts via a 62,135,596,800-second
offset, which was cross-checked against a node's own block timestamps.

A `false` bool in a struct field was observed as
`N: 0x0EE2787800` — a value whose high bytes are leftover stack contents — while
the same record rendered as `false` through `vm/qeval`. Reading the whole word as
a number turns every false into true, so `readBool` reads only the low byte.
`check:decoder` pins both observations.

## Writing to the realm

`RegisterBatch` takes its dates as strict `YYYY-MM-DD` strings —
`RegisterBatch(cur, id, productID, lotNumber, manufactureDate, expiryDate string,
quantity int64)`. A `time.Time` argument cannot cross the VM's argument converter
(`panic: unexpected type in contract arg: time.Time`), so the realm parses the
strings itself and enforces the same rules as before: canonical form only, real
calendar dates, no future manufacture date, expiry strictly after manufacture,
UTC calendar midnight internally.

`features/blockchain/batchRegistration.ts` builds that message and repeats the
date check on the client, without ever constructing a `Date` — a `Date` round
trip moves the calendar day for anyone not on UTC.

## Wallet

`src/features/wallet/adena.ts` wraps the documented Adena provider API:

| Call | Use |
| --- | --- |
| `window.adena.AddEstablish(name)` | whitelists this origin; without it every other call answers error 1000 |
| `window.adena.GetAccount()` | active address, `chainId`, coins, `accountNumber`, `sequence` |
| `window.adena.DoContract({ messages })` | `/vm.m_call` etc., signed in the wallet's popup |
| `window.adena.On("changedAccount" \| "changedNetwork", cb)` | account and network switches |

Failure codes are mapped once, in `toAdenaError`, onto kinds the UI can act on:
`4000`/`*_REJECTED` → `rejected` (a user decision, not an error), `1000` →
`not_connected`, `2000` → `locked`, `3001` → `account_mismatch`, the
`UNADDED_NETWORK` / `NOT_INITIALIZED_NETWORK` family → `network`, everything else
→ `failed`.

`AdenaWalletProvider` holds the one wallet state every feature reads. It
restores an already-whitelisted session with a silent `GetAccount` (that call
needs no popup; error 1000 just means "not connected yet"), checks for a late
wallet injection by polling for `window.adena`, and shares a single in-flight
connect request so repeated clicks cannot open a second popup. `adena.On`
documents no matching "off", so the subscription is made once per page and its
handlers are detached on cleanup — later events reach no React state.

The app also publishes GnoConnect discovery meta tags (`gnoconnect:rpc`,
`gnoconnect:chainid`, `gnoconnect:txdomains=auto`), and
`features/blockchain/txLink.ts` builds GnoConnect TxLinks.

### Network guard

The expected chain comes from `NEXT_PUBLIC_GNO_CHAIN_ID`; the wallet's chain
comes from `GetAccount().data.chainId` (there is no documented `GetNetwork`
request shape, so the account is the source of truth). While the two disagree the
registration form says so and stays disabled. `SwitchNetwork` exists in Adena and
is deliberately never called: switching silently would sign for a chain the user
did not choose.

### The write flow

`/register` calls `RegisterBatch`, signed by the connected wallet. The states are
in `features/blockchain/registrationFlow.ts`:

```
awaiting wallet → submitted (hash only) → confirmed (node has it in a block)
                                       → failed (node rejected) / unconfirmed (no block in time)
        ↳ rejected (user said no, nothing sent) / failed (wallet could not send)
```

A hash is **not** a confirmation — Adena's own docs say a broadcast success only
means the transaction reached the mempool — so `confirmed` is set only after the
`tx` RPC reports the transaction in a block. After that the batch is read back
with `GetBatchVerification`, retried a few times because the node can lag the
wallet; a confirmed transaction whose record cannot be read is still reported as
confirmed, with the read-back problem named, and never the other way round.
State lives in memory only, so reloading the page cannot resurrect a success.

`features/blockchain/tx.ts` polls the `tx` RPC method by base64 transaction
hash. Gno's JSON-RPC has no `tx_search` or `subscribe`, so confirmation is
polling; `-32603 "Could not find tx result for hash #…"` means "not in a block
yet", which is why it is not treated as failure.

## What is verified, and what is not

### Last run: 2026-12-13 (this repository, Onyx configured)

| Command | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run build` | Pass — 33/33 pages, TypeScript clean |
| `npm run check:decoder` | Pass |
| `npm run check:wallet` | Pass |
| `npm run check:role` | Pass |
| `npm run check:writes` | Pass |
| `npm run check:live` (against Onyx) | Pass — read adapter, empty-state and `not_found` paths, `GetRegulator()` = deployer |
| `npm run lint` | **Fail** — 14 errors, 98 warnings (remaining errors are React Compiler structural findings; unescaped entities and internal `<a>` navigation are fixed) |

### Historical evidence (earlier local `gnodev` runs)

The following describes earlier verification against a local chain. It is kept
for context; it is **not** a claim about the current tree.

- `npm run check:live` — the read adapter against a local `gnodev` node running
  this realm, including real `GetProduct`/`GetOrganization` records, `not_found`
  paths, and an unreachable node mapping to `rpc_error`
- A **real batch registered on a live local chain**: `RegisterBatch` called
  through the VM's argument converter (`gnokey maketx call`) with string dates,
  then read back by `GetBatchVerification` — the decoded record carried the
  product and manufacturer names, the lot number, both dates at UTC midnight, the
  declared quantity, and the correct `recalled`/`expired` flags for two batches
  (one in date, one expired)
- `/verify` loaded in a browser against that node: `/verify?batch=batch-amx-001`
  prefilled the field and rendered the populated report; `batch-amx-002` rendered
  the `Expired` badge

The app uses the system font stack rather than a webfont, so it builds and runs
without fetching anything from Google Fonts.

- `npm run check:wallet` — the failure-code mapping, the network guard, the `tx`
  polling states (missing ≠ failed, deliver error = failed, unreachable node =
  timeout) and every branch of the registration flow, all without a browser
- `/register` driven in a browser against a **stub** `window.adena` (this
  environment has no Adena extension installed): triple-clicking Connect produced
  exactly one `AddEstablish`; `changedAccount` / `changedNetwork` updated the
  header; a chain mismatch disabled submission and named both chains; a 4000
  rejection rendered "Rejected in the wallet"; an invalid quantity never reached
  the wallet; a hash that never landed in a block ended as "Broadcast, not yet in
  a block" rather than success; reloading cleared the status

**Not verified — needs a real Adena extension, a funded account and a human to
approve the popup:** the wallet popup itself, `AddEstablish` approval, real
`DoContract` signing, and therefore a frontend→wallet→realm transaction. The
browser test above used a stub provider, which proves the app's handling of the
documented responses, not that Adena behaves that way. The realm side of the same
flow is proven separately with `gnokey` (see the live checks above).

Also unverified: whether Adena can be pointed at a local `gnodev` node in a way
that signs for chain `dev`. Adena documents custom networks (`AddNetwork` with
`chainId`, `chainName`, `rpcUrl`) and lists `dev` as a local chain ID, but this
could not be exercised without the extension.

## Known limitations

1. **The realm is live on the Onyx testnet, not on mainnet.** The configured
   deployment is chain `onyx-1` at
   `gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay`. Nothing is
   deployed to Gno.land mainnet (`gnoland-1`). For local work, run `gnodev` from
   the repository root and point `NEXT_PUBLIC_GNO_RPC_URL` at
   `http://127.0.0.1:26657` with `NEXT_PUBLIC_GNO_CHAIN_ID=dev`.
2. **The Onyx realm is empty.** No organizations, products, batches, transfers,
   or recalls have been created on-chain, so every list is empty and every lookup
   returns `not_found`. That is the pre-demo state, not a bug.
3. **`npm run lint` does not pass.** 14 errors and 98 warnings remain, all React
   Compiler structural findings in the wallet and data-loading hooks. Escaped
   entities and `<a>` elements used for internal navigation were cleaned up.
   `typecheck` and `build` both pass.
4. **The realm has no `Render()`.** Its gnoweb page shows the package's files and
   actions, not a product page.
5. **Adena documents no revoke/logout call and no way to remove an event
   listener.** Chain identity comes from `GetAccount().data.chainId`;
   "disconnect" clears local state only, and the domain stays whitelisted inside
   the wallet until the user removes it there. `adena.On` has no documented
   counterpart, so handlers are detached locally instead of unsubscribed.
6. **The `@gnolang/gno-js-client` reference docs are missing.**
   <https://docs.gno.land/reference/gno-js-client/> returns 404, so only its
   README-level API could be confirmed. This app therefore uses the documented
   JSON-RPC surface directly instead of that client, and does not claim any API
   of it beyond `GnoJSONRPCProvider.create` and `getRenderOutput`.
7. **GnoConnect "run calls" is a TODO in the spec.** Meta tags, TxLinks and
   domain scoping are implemented; there is no defined callback or
   serialised-transaction format to implement, so none is invented.
8. **Adena's docs are internally inconsistent** (nested `messages` in one code
   block vs top level in every sample; sample payloads with JSON syntax errors;
   `account_number` vs `accountNumber`). `parseAccount` accepts both spellings
   and every response is structurally validated before use.

## Privacy and claims

The app reads only public, non-crossing realm data. No patient data, no PHI, and
nothing regulator-only is fetched or displayed. A matching ledger record shows
what was registered for a batch ID; it is not proof that a physical package is
genuine, and the UI says so.
