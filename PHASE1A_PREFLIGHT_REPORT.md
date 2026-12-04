# MedRelay — Phase 1A: Onyx Deployment Preflight Report

**Status:** Read-only preflight analysis — no files modified, no deployment executed  
**Date:** December 4, 2026

---

## 1. Files Requiring Update for Address-Based Namespace Migration

The current module path `gno.land/r/dev/medrelay` appears in **11 files** across the project. All must be updated to the Onyx deployment path (e.g., `gno.land/r/<DEPLOYER_ADDRESS>/medrelay`).

### 1.1 Realm Configuration (Root)

| File | Line(s) | Current Value | Action |
|------|---------|---------------|--------|
| `gnomod.toml` | 1 | `module = "gno.land/r/dev/medrelay"` | **Must change** — new Onyx module path |

### 1.2 Frontend Configuration

| File | Line(s) | Current Value | Action |
|------|---------|---------------|--------|
| `frontend/.env.example` | 16 | `NEXT_PUBLIC_REALM_PATH=gno.land/r/dev/medrelay` | **Must change** — default for Onyx |
| `frontend/src/lib/config/env.ts` | 14, 22 | `DEFAULT_REALM_PATH = "gno.land/r/dev/medrelay"` | **Must change** — fallback default |
| `frontend/src/lib/config/env.ts` | 24 | `REALM_PATH_PATTERN = /^gno\.land\/[rp]\/[\w.-]+(\/[\w.-]+)*$/` | **Review** — pattern accepts both `/r/` and `/p/` paths; address-based paths use `/r/<address>/...` which matches |
| `frontend/src/lib/gno/adapter.ts` | 45 | Comment only: `e.g. \`gno.land/r/dev/medrelay\`` | Update comment |
| `frontend/src/app/layout.tsx` | 8, 16, 18, 52-53 | Uses `getGnoConfig()` → derives from env | **No code change** — reads from env at runtime |

### 1.3 Test & Fixture Files (Must Update for Post-Deployment Verification)

| File | Line(s) | Current Value | Action |
|------|---------|---------------|--------|
| `frontend/scripts/check-live.ts` | 14 | `realmPath = process.env.GNO_REALM_PATH ?? "gno.land/r/dev/medrelay"` | **Must change** default or rely on `GNO_REALM_PATH` env var |
| `frontend/scripts/check-decoder.ts` | 80, 111, 114, 147, 175 | Hardcoded in test fixtures and stub | **Must change** — test fixtures encode module path in type names |
| `frontend/scripts/fixtures/medrelay.ts` | 21 | `const MODULE = "gno.land/r/dev/medrelay"` | **Must change** — used in all `gnoStruct` type names |

### 1.4 Documentation

| File | Line(s) | Current Value | Action |
|------|---------|---------------|--------|
| `frontend/README.md` | 3, 33, 83, 251 | Multiple references | **Must update** — documentation accuracy |

---

## 2. Impact Analysis: What the Module Path Change Affects

### 2.1 Realm Internal (No Changes Needed)
- **Realm code (`realm.gno`)**: No references to its own module path. The realm is self-contained.
- **Imports**: Only standard library (`strings`, `time`, `chain/runtime/unsafe`).
- **Regulator capture**: `unsafe.PreviousRealm().Address()` at `init()` — captures deployer automatically.

### 2.2 Frontend RPC Reads (`adapter.ts`)
- **Expression building**: Line 116: `const expression = \`${realmPath}.${fn}(...)\``
- **Impact**: Reads `realmPath` from `MedRelayReaderOptions` → sourced from `getGnoConfig()` → `NEXT_PUBLIC_REALM_PATH` env var.
- **Result**: **No code change needed** — fully configurable via environment.

### 2.3 Transaction Message Building (`batchRegistration.ts` → `adenia.ts`)
- **`buildRealmCallMessage`**: Uses `params.realmPath` as `pkg_path` in `/vm.m_call` message (adenia.ts line 213).
- **Source**: `useRegisterBatch.ts` line 86 passes `config.realmPath` from `getGnoConfig()`.
- **Result**: **No code change needed** — fully configurable via environment.

### 2.4 GnoConnect Meta Tags (`layout.tsx`)
- **`gnoconnect:rpc`**, **`gnoconnect:chainid`**: From `getGnoConfig()` → env vars.
- **`gnoconnect:txdomains`: "auto"`**: Uses current origin.
- **Result**: **No code change needed**.

### 2.5 TxLink Building (`txLink.ts`)
- **`realmWebPrefix`**: Derived from `realmPath` via `realmWebPrefix()` function (env.ts line 45-48).
- **Example**: `gno.land/r/g1abc.../medrelay` → `/r/g1abc.../medrelay`
- **Result**: **No code change needed** — function handles any valid realm path.

### 2.6 Test Fixtures — **Critical: Must Update**
- **Wire format type names**: Amino `TypedValue` encodes struct types as fully qualified: `gno.land/r/dev/medrelay.Organization`
- **Fixtures** (`medrelay.ts`, `check-decoder.ts`): Hardcode `MODULE` in `gnoStruct()` calls.
- **Post-deployment**: Fixtures will **fail to decode** real Onyx responses because type names won't match.
- **Action**: Update `MODULE` constant in `medrelay.ts`; update all hardcoded references in `check-decoder.ts`.

---

## 3. Gno Toolchain & Deployment Command

### 3.1 Toolchain Version
- **Project declares**: `gnomod.toml` → `gno = "0.9"`
- **Required tools**: `gnokey` (CLI for keys/tx), `gnodev` (local dev node) — **not installed in current environment**
- **Install**: `go install github.com/gnolang/gno/cmd/gnokey@latest` and `go install github.com/gnolang/gno/cmd/gnodev@latest`

### 3.2 Deployment Command: `gnokey maketx addpkg`

```bash
gnokey maketx addpkg \
  --pkgpath gno.land/r/<DEPLOYER_ADDRESS>/medrelay \
  --chainid onyx-1 \
  --rpc https://rpc.onyx.testnets.gno.land:443 \
  --gas-fee 0.01ugnot \
  --gas-wanted 5000000 \
  --signer <WALLET_NAME> \
  --remote <PACKAGE_DIRECTORY>
```

#### Argument Details

| Argument | Value | Notes |
|----------|-------|-------|
| `--pkgpath` | `gno.land/r/<DEPLOYER_ADDRESS>/medrelay` | **Address-based namespace**; deployer's gno address (e.g., `g1abc123...`) |
| `--chainid` | `onyx-1` | Onyx testnet chain ID |
| `--rpc` | `https://rpc.onyx.testnets.gno.land:443` | Onyx public RPC |
| `--gas-fee` | `0.01ugnot` | Minimum fee; adjust for network conditions |
| `--gas-wanted` | `5000000` | **Estimate** — realm is ~1,300 lines; start high, simulate to refine |
| `--signer` | `<WALLET_NAME>` | Local `gnokey` keyring name (e.g., `medrelay-deployer`) |
| `--remote` | `<PACKAGE_DIRECTORY>` | Path to realm source directory (repo root with `realm.gno`, `gnomod.toml`) |

#### Package Directory Structure
```
<PACKAGE_DIRECTORY>/
├── realm.gno
├── realm_test.gno
├── gnomod.toml
```
The `--remote` flag expects a directory containing the package. For local deployment, this is the repository root.

### 3.3 Alternative: `gnodev deploy` (Local Node Only)
```bash
gnodev deploy --pkgpath gno.land/r/<DEPLOYER_ADDRESS>/medrelay --signer <WALLET_NAME>
```
**Not applicable for Onyx** — `gnodev` targets local node only.

---

## 4. Testnet Funding & Storage-Deposit Considerations

### 4.1 Required Balances (Deployer Wallet)
| Purpose | Estimated Amount | Notes |
|---------|------------------|-------|
| **Deployment tx fee** | ~0.01–0.05 GNOT | `gas-wanted * gas-fee`; simulate first |
| **Storage deposit** | ~1–5 GNOT | Realm state: orgs, products, batches, inventory, transfers, recalls, audit log. Gno charges storage per byte. |
| **Regulator operations** | ~0.01 GNOT/tx | Future `IssueRecall`, `ClearRecall`, `ApproveOrganization`, etc. |
| **Buffer** | +20% | Network congestion, retries |

**Total recommended**: **≥10 GNOT** in deployer wallet before deployment.

### 4.2 Funding Source
- **Onyx faucet**: Check `https://faucet.onyx.testnets.gno.land` or Discord #faucet channel
- **No mainnet funds** — testnet only

### 4.3 Storage Deposit Mechanics
- Gno `addpkg` pays initial storage deposit for the package code.
- Subsequent state writes (org registration, batch registration, etc.) increment storage usage.
- Deployer (as regulator) may need to top up storage if realm grows significantly.
- Monitor with `gnokey query realm <pkgpath>` after deployment.

---

## 5. Recommended Wallet Setup & Security Precautions

### 5.1 Dedicated Deployment Wallet (Required)
- **Create new key**: `gnokey add medrelay-deployer --recover` (with **new, never-used mnemonic**) OR `gnokey add medrelay-deployer` (generates new)
- **Never reuse**: Old dev wallets, previously exposed mnemonics, or wallets used for other projects.
- **Hardware wallet preferred**: `gnokey add medrelay-deployer --ledger` if Ledger supported.

### 5.2 Wallet Roles
| Role | Wallet | Purpose |
|------|--------|---------|
| **Deployer/Regulator** | `medrelay-deployer` (new) | Deploys realm → becomes `regulator`; signs all regulator txs (`ApproveOrganization`, `IssueRecall`, `ClearRecall`) |
| **Frontend Demo Manufacturer** | Separate wallet (Adena) | Registers products/batches via `/register` UI; **not** the deployer |

### 5.3 Security Checklist
- [ ] Generate **new mnemonic** offline; store in password manager + physical backup
- [ ] Fund **only** the deployer wallet for deployment + initial regulator ops
- [ ] **Never** commit mnemonic, private key, or keystore to git
- [ ] Use `gnokey` keyring (encrypted) — not plaintext keys
- [ ] Verify deployer address: `gnokey show medrelay-deployer` → confirm `g1...` address
- [ ] After deployment, **transfer excess funds out** of deployer wallet to cold storage

### 5.4 Adena Integration for Deployer
- **Regulator operations** (approve orgs, issue recalls) are **crossing functions** requiring wallet signature.
- **Adena supports custom networks**: `AddNetwork({ chainId: "onyx-1", chainName: "Onyx Testnet", rpcUrl: "https://rpc.onyx.testnets.gno.land:443" })`
- **Deployer wallet must be imported into Adena** (via mnemonic/private key) to sign regulator txs from the UI — or use `gnokey maketx call` CLI for regulator ops.
- **Recommendation**: Keep deployer wallet **out of Adena** for security; use `gnokey` CLI for regulator operations. Demo manufacturer wallet goes in Adena.

---

## 6. Post-Deployment Verification Steps

### 6.1 Immediate Verification (CLI)
```bash
# 1. Query realm existence and code
gnokey query realm gno.land/r/<DEPLOYER_ADDRESS>/medrelay --chainid onyx-1 --rpc https://rpc.onyx.testnets.gno.land:443

# 2. Verify regulator address matches deployer
gnokey query eval "gno.land/r/<DEPLOYER_ADDRESS>/medrelay.GetOrganization('test')" --chainid onyx-1 --rpc https://rpc.onyx.testnets.gno.land:443
# (Will return not_found — but confirms realm responds)

# 3. Check realm state (empty initially)
gnokey query eval "gno.land/r/<DEPLOYER_ADDRESS>/medrelay.ListOrganizations()" --chainid onyx-1 --rpc https://rpc.onyx.testnets.gno.land:443
```

### 6.2 Frontend Verification (Browser)
1. Update `frontend/.env.local`:
   ```env
   NEXT_PUBLIC_REALM_PATH=gno.land/r/<DEPLOYER_ADDRESS>/medrelay
   NEXT_PUBLIC_GNO_RPC_URL=https://rpc.onyx.testnets.gno.land:443
   NEXT_PUBLIC_GNO_CHAIN_ID=onyx-1
   ```
2. Run `npm run build && npm run start` (or `npm run dev`)
3. Visit `/verify` — should show "No batch with ID X exists" (not RPC error)
4. Visit `/register` — connect Adena with **manufacturer wallet** (not deployer)

### 6.3 Automated Test Verification
```bash
# Update test fixtures MODULE constant first (see Section 7)
# Then run:
cd frontend
GNO_RPC_URL=https://rpc.onyx.testnets.gno.land:443 GNO_REALM_PATH=gno.land/r/<DEPLOYER_ADDRESS>/medrelay npm run check:live
npm run check:decoder
npm run check:wallet
npm run typecheck
npm run lint
```

### 6.4 End-to-End Functional Test
1. **Regulator ops (CLI)**: Register + approve a manufacturer org using deployer wallet
   ```bash
   gnokey maketx call gno.land/r/<DEPLOYER_ADDRESS>/medrelay RegisterOrganization "org-mfr" "Acme Pharma" "Manufacturer" "<MFR_WALLET_ADDRESS>" --chainid onyx-1 --signer medrelay-deployer --gas-wanted 2000000
   gnokey maketx call gno.land/r/<DEPLOYER_ADDRESS>/medrelay ApproveOrganization "org-mfr" --chainid onyx-1 --signer medrelay-deployer --gas-wanted 1000000
   ```
2. **Manufacturer ops (Frontend)**: Connect manufacturer wallet in Adena → `/register` → submit batch
3. **Verification**: `/verify?batch=<BATCH_ID>` → confirms batch record with product/manufacturer names

---

## 7. Files That Must Change Before Deployment (Exact List)

### 7.1 Required Changes (Block Deployment If Not Done)

| File | Change Type | Description |
|------|-------------|-------------|
| `gnomod.toml` | **Module path** | `module = "gno.land/r/<DEPLOYER_ADDRESS>/medrelay"` |
| `frontend/.env.example` | **Default env** | `NEXT_PUBLIC_REALM_PATH=gno.land/r/<DEPLOYER_ADDRESS>/medrelay` |
| `frontend/src/lib/config/env.ts` | **Default constant** | `DEFAULT_REALM_PATH = "gno.land/r/<DEPLOYER_ADDRESS>/medrelay"` |
| `frontend/scripts/fixtures/medrelay.ts` | **Test fixture module** | `const MODULE = "gno.land/r/<DEPLOYER_ADDRESS>/medrelay"` |
| `frontend/scripts/check-decoder.ts` | **Test references** | Lines 80, 111, 114, 147, 175 — replace hardcoded path |
| `frontend/scripts/check-live.ts` | **Default fallback** | Line 14 — replace or rely on `GNO_REALM_PATH` env var |

### 7.2 Recommended Changes (Before Demo/Submission)

| File | Change Type | Description |
|------|-------------|-------------|
| `frontend/README.md` | **Documentation** | Update all `gno.land/r/dev/medrelay` references |
| `frontend/src/lib/gno/adapter.ts` | **Comment** | Line 45 — update example in JSDoc |

---

## 8. Blockers & Uncertainties

| # | Issue | Severity | Resolution |
|---|-------|----------|------------|
| 1 | **No Gno toolchain installed** in current environment | Blocker | Install `gnokey`/`gnodev` via `go install` on deployment machine |
| 2 | **Deployer address unknown** — needed for module path | Blocker | Create wallet first: `gnokey add medrelay-deployer` → get address → update all files |
| 3 | **Onyx faucet availability** — deployer needs ≥10 GNOT | Blocker | Verify faucet works; have backup funding plan |
| 4 | **Gas estimation** — `gas-wanted 5000000` is a guess | Medium | Run `gnokey maketx addpkg --simulate` (if supported) or test on local `gnodev` first |
| 5 | **Test fixture type name mismatch** post-deployment | High | Must update `medrelay.ts` MODULE constant before `check:decoder`/`check:live` will pass |
| 6 | **Adena Onyx network support** — untested | Medium | Test `AddNetwork` with Onyx params; may need custom RPC config in Adena |
| 7 | **Storage deposit exhaustion** over time | Low | Monitor; deployer can top up via `gnokey maketx send` to realm address |
| 8 | **No git repo in working dir** — can't track changes | Low | `git init` before making changes |

---

## 9. Proposed Deployment Sequence

### Phase 0: Preparation (Local Machine)
```bash
# 1. Install Gno toolchain
go install github.com/gnolang/gno/cmd/gnokey@latest
go install github.com/gnolang/gno/cmd/gnodev@latest

# 2. Create dedicated deployment wallet (NEW MNEMONIC)
gnokey add medrelay-deployer
# → Record address: g1xxxx... (this is DEPLOYER_ADDRESS)

# 3. Fund wallet via Onyx faucet (≥10 GNOT)
# 4. Verify balance
gnokey query bank balances <DEPLOYER_ADDRESS> --chainid onyx-1 --rpc https://rpc.onyx.testnets.gno.land:443
```

### Phase 1: Update Configuration Files
```bash
# Replace all instances of gno.land/r/dev/medrelay with gno.land/r/<DEPLOYER_ADDRESS>/medrelay
# Files: gnomod.toml, frontend/.env.example, frontend/src/lib/config/env.ts,
#        frontend/scripts/fixtures/medrelay.ts, frontend/scripts/check-decoder.ts,
#        frontend/scripts/check-live.ts, frontend/README.md
```

### Phase 2: Simulate Deployment (Dry Run)
```bash
# Test locally first with gnodev
gnodev start
gnodev deploy --pkgpath gno.land/r/<DEPLOYER_ADDRESS>/medrelay --signer medrelay-deployer
# Run local tests: npm run check:live (with GNO_RPC_URL=http://127.0.0.1:26657)

# Simulate Onyx deployment (estimates gas)
gnokey maketx addpkg \
  --pkgpath gno.land/r/<DEPLOYER_ADDRESS>/medrelay \
  --chainid onyx-1 \
  --rpc https://rpc.onyx.testnets.gno.land:443 \
  --gas-fee 0.01ugnot \
  --gas-wanted 5000000 \
  --signer medrelay-deployer \
  --remote . \
  --dry-run   # if supported; otherwise use --generate-only and inspect
```

### Phase 3: Execute Deployment
```bash
gnokey maketx addpkg \
  --pkgpath gno.land/r/<DEPLOYER_ADDRESS>/medrelay \
  --chainid onyx-1 \
  --rpc https://rpc.onyx.testnets.gno.land:443 \
  --gas-fee 0.01ugnot \
  --gas-wanted 5000000 \
  --signer medrelay-deployer \
  --remote .
# → Returns tx hash; wait for inclusion
```

### Phase 4: Verify Deployment
```bash
# Query realm
gnokey query realm gno.land/r/<DEPLOYER_ADDRESS>/medrelay --chainid onyx-1 --rpc https://rpc.onyx.testnets.gno.land:443

# Verify regulator = deployer
gnokey query eval "gno.land/r/<DEPLOYER_ADDRESS>/medrelay.ListOrganizations()" --chainid onyx-1 --rpc https://rpc.onyx.testnets.gno.land:443
```

### Phase 5: Frontend Configuration & Test
```bash
cd frontend
# Create .env.local with Onyx values
cp .env.example .env.local
# Edit .env.local with actual DEPLOYER_ADDRESS

# Build and test
npm run build
npm run check:live  # Uses GNO_RPC_URL + GNO_REALM_PATH env vars
npm run check:decoder
npm run check:wallet
npm run dev
# Test /verify and /register in browser
```

### Phase 6: Seed Initial Data (Regulator Ops)
```bash
# Register manufacturer org (regulator only)
gnokey maketx call gno.land/r/<DEPLOYER_ADDRESS>/medrelay RegisterOrganization \
  "org-mfr" "Acme Pharma" "Manufacturer" "<MFR_WALLET_ADDRESS>" \
  --chainid onyx-1 --signer medrelay-deployer --gas-wanted 2000000

# Approve manufacturer org
gnokey maketx call gno.land/r/<DEPLOYER_ADDRESS>/medrelay ApproveOrganization \
  "org-mfr" --chainid onyx-1 --signer medrelay-deployer --gas-wanted 1000000
```

### Phase 7: End-to-End Demo
- Manufacturer wallet in Adena → `/register` → submit batch
- Verify at `/verify?batch=<BATCH_ID>`
- Record demo video

---

## 10. Summary: Go/No-Go Criteria

| Criterion | Status | Notes |
|-----------|--------|-------|
| Realm code complete & tested | ✅ Ready | 40 test functions, all features covered |
| Frontend reads & writes implemented | ✅ Ready | Adapter, message builder, wallet, tx polling |
| Module path migration identified | ✅ Known | 11 files, 6 critical |
| Deployment wallet created | ❌ **Blocker** | Must create new wallet first |
| Testnet funds available | ❌ **Blocker** | Need faucet access |
| Toolchain installed | ❌ **Blocker** | Install `gnokey`/`gnodev` |
| Fixtures updated for new path | ❌ **Blocker** | Required for post-deploy verification |
| Adena Onyx tested | ⚠️ Unknown | Test `AddNetwork` before demo |

**Recommendation**: Do **not** proceed to deployment until:
1. `gnokey`/`gnodev` installed and working
2. New deployment wallet created and funded (≥10 GNOT)
3. All 6 critical config files updated with deployer address
4. Local `gnodev` deployment simulation succeeds

---

*End of Phase 1A Preflight Report*