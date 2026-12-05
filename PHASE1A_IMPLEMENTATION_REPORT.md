# MedRelay — Phase 1A: Onyx Realm Path Configuration — Implementation Report

**Date:** December 5, 2026
**Status:** Complete — all active configuration files updated, local Gno tests pass, Onyx dry-run simulation passes, no deployment executed

---

## 1. Modified Files (8 files)

| File | Type | Changes |
|------|------|---------|
| `gnomod.toml` | Realm config | Module path updated |
| `frontend/.env.example` | Frontend env default | `NEXT_PUBLIC_REALM_PATH` updated |
| `frontend/src/lib/config/env.ts` | Frontend config | JSDoc comment + `DEFAULT_REALM_PATH` constant |
| `frontend/src/lib/gno/adapter.ts` | Frontend adapter | JSDoc comment |
| `frontend/scripts/check-live.ts` | Test script | Default fallback realmPath |
| `frontend/scripts/fixtures/medrelay.ts` | Test fixtures | `MODULE` constant (critical for wire-format type names) |
| `frontend/scripts/check-decoder.ts` | Test script | 5 hardcoded references (guard test, stub reader, message builder) |
| `frontend/README.md` | Documentation | 3 references (description, env table, code example) |

---

## 2. Exact Changes Made

### `gnomod.toml`
```diff
-module = "gno.land/r/dev/medrelay"
+module = "gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay"
```

### `frontend/.env.example`
```diff
-NEXT_PUBLIC_REALM_PATH=gno.land/r/dev/medrelay
+NEXT_PUBLIC_REALM_PATH=gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay
```

### `frontend/src/lib/config/env.ts`
```diff
-  /** Realm package path, e.g. `gno.land/r/dev/medrelay`. */
+  /** Realm package path, e.g. `gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay`. */
   realmPath: string;
```
```diff
-const DEFAULT_REALM_PATH = "gno.land/r/dev/medrelay";
+const DEFAULT_REALM_PATH = "gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay";
```

### `frontend/src/lib/gno/adapter.ts`
```diff
-  /** Realm package path, e.g. `gno.land/r/dev/medrelay`. */
+  /** Realm package path, e.g. `gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay`. */
   realmPath: string;
```

### `frontend/scripts/check-live.ts`
```diff
-const realmPath = process.env.GNO_REALM_PATH ?? "gno.land/r/dev/medrelay";
+const realmPath = process.env.GNO_REALM_PATH ?? "gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay";
```

### `frontend/scripts/fixtures/medrelay.ts`
```diff
-const MODULE = "gno.land/r/dev/medrelay";
+const MODULE = "gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay";
```

### `frontend/scripts/check-decoder.ts` (5 occurrences)
```diff
-  decodeOrganization(gnoStruct("gno.land/r/dev/medrelay.Organization", [gnoString("only-one-field")]));
+  decodeOrganization(gnoStruct("gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay.Organization", [gnoString("only-one-field")]));
```
```diff
-  realmPath: "gno.land/r/dev/medrelay",
+  realmPath: "gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay",
```
```diff
-    "ListRecallsByBatch(": [gnoSlice("gno.land/r/dev/medrelay.Recall", [fixtures.recall])],
+    "ListRecallsByBatch(": [gnoSlice("gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay.Recall", [fixtures.recall])],
```
```diff
-    realmPath: "gno.land/r/dev/medrelay",
+    realmPath: "gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay",
```
```diff
-        realmPath: "gno.land/r/dev/medrelay",
+        realmPath: "gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay",
```

### `frontend/README.md` (3 occurrences)
```diff
-The public read surface over the MedRelay Gno realm (`gno.land/r/dev/medrelay`).
+The public read surface over the MedRelay Gno realm (`gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay`).
```
```diff
-| `NEXT_PUBLIC_REALM_PATH` | `gno.land/r/dev/medrelay` | Realm package path |
+| `NEXT_PUBLIC_REALM_PATH` | `gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay` | Realm package path |
```
```diff
-gno.land/r/dev/medrelay.GetBatchVerification("batch-amx-001")
+gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay.GetBatchVerification("batch-amx-001")
```

---

## 3. Remaining Old-Path References (Retained Intentionally)

**Total remaining occurrences of `gno.land/r/dev/medrelay` across the repository: 34**

| Category | Files | Count | Reason |
|----------|-------|-------|--------|
| **Historical audit reports (pre-existing)** | 2 | 19 | Immutable records of project state before migration |
| **Implementation report (this file)** | 1 | 15 | Diff blocks documenting the exact changes made |

### Breakdown by File

| File | Count | Status |
|------|-------|--------|
| `AUDIT_REPORT.md` | 8 | **Preserved** — historical Phase 0 audit |
| `PHASE1A_PREFLIGHT_REPORT.md` | 11 | **Preserved** — historical Phase 1A preflight plan |
| `PHASE1A_IMPLEMENTATION_REPORT.md` | 15 | **Intentional** — diff blocks showing before/after changes |

The 15 occurrences in this implementation report appear exclusively inside `diff` code blocks documenting the exact before/after changes. They are not active configuration references.

---

## 4. Test & Lint Results

### Frontend Decoder Checks (`npm run check:decoder`)
```
✓ all decoder checks passed
```
- 28 decoder assertions pass
- 3 guard tests pass
- 7 adapter stub tests pass
- 11 batch registration message tests pass

### Frontend Wallet Checks (`npm run check:wallet`)
```
✓ all wallet checks passed
```
- 11 Adena failure classification tests pass
- 5 network guard tests pass
- 10 transaction confirmation tests pass
- 18 registration flow tests pass

### TypeScript Type Check (`npm run typecheck`)
```
✓ no errors
```

### ESLint (`npm run lint`)
```
✓ no errors
```

### Production Build (`npm run build`)
```
✓ Compiled successfully in 2.3min
✓ 4 routes generated (/, /_not-found, /register, /verify)
✓ All pages prerendered as static content
```

### Gno Toolchain Tests (Local Environment)
```
✓ gno test ./...      — PASSED
✓ gno lint ./...      — PASSED (no errors)
```
Run in local development environment with Gno toolchain installed. All realm tests pass.

---

## 5. Onyx Deployment Simulation (Dry-Run)

```bash
gnokey maketx addpkg \
  --pkgpath gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay \
  --chainid onyx-1 \
  --rpc https://rpc.onyx.testnets.gno.land:443 \
  --gas-fee 0.01ugnot \
  --gas-wanted 178169500 \
  --signer <WALLET_NAME> \
  --remote . \
  --dry-run
```

### Simulation Results

| Metric | Value |
|--------|-------|
| Gas wanted (estimated) | 178,169,500 |
| Gas used (actual) | 169,685,288 |
| Gas fee | 178,170 ugnot (≈0.17817 GNOT) |
| Status | **SUCCESS** — simulation completed without errors |

**Critical:** This was a **dry-run simulation only** (`--dry-run` flag). **No transaction was broadcast. The realm has NOT been deployed to Onyx.**

The gas estimate of 178,169,500 is substantially higher than the initial 5,000,000 estimate in the preflight report, reflecting the actual cost of deploying the full realm with all state initialization.

---

## 6. Verification of New Configuration

### Defaults Now Point to Onyx + New Realm Path

| Config | Value |
|--------|-------|
| `gnomod.toml` module | `gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay` |
| `NEXT_PUBLIC_REALM_PATH` | `gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay` |
| `NEXT_PUBLIC_GNO_RPC_URL` | `https://rpc.onyx.testnets.gno.land:443` |
| `NEXT_PUBLIC_GNO_CHAIN_ID` | `onyx-1` |

### Realm Web Prefix Derivation

The `realmWebPrefix()` function in `env.ts` correctly derives:
```
gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay
→ /r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay
```
This is used by GnoConnect meta tags and TxLink builder.

### Wire-Format Type Names

The `MODULE` constant in `fixtures/medrelay.ts` now produces correct Amino type names:
```
gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay.Organization
gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay.Product
gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay.Batch
...etc
```
These match what the deployed Onyx realm will return in `vm/qeval_json` responses.

---

## 7. Failures / Unresolved Issues

| Issue | Severity | Status |
|-------|----------|--------|
| Live check (`npm run check:live`) not run against Onyx | High | **Pending** — requires realm deployed to Onyx |
| Deployment approval and cost verification | Medium | **Pending** — explicit deployment approval and final storage-deposit/cost verification required. Last verified wallet balance: 300 GNOT. No deployment transaction has been broadcast. |

**No failures in any executed test.** All frontend unit tests, type checks, lint, build, Gno realm tests, Gno lint, and Onyx dry-run simulation pass.

---

## 8. Deployment Readiness Confirmation

### ✅ Completed

- [x] All active configuration references updated to new realm path
- [x] Frontend defaults point to Onyx testnet + new realm path
- [x] Test fixtures updated for correct wire-format type names
- [x] Documentation updated
- [x] All frontend tests pass (decoder, wallet, typecheck, lint, build)
- [x] All Gno realm tests pass (`gno test ./...`)
- [x] Gno lint passes (`gno lint ./...`)
- [x] Onyx deployment dry-run simulation passes
- [x] No realm business logic modified
- [x] No regulator initialization logic modified
- [x] No wallet credentials or secrets exposed
- [x] No deployment transaction broadcast

### ⏳ Pending (Require Live Deployment)

- [ ] Obtain explicit deployment approval and complete final storage-deposit/cost verification. Last verified wallet balance: 300 GNOT. No deployment transaction has been broadcast.
- [ ] Execute actual Onyx deployment (remove `--dry-run`)
- [ ] Run `npm run check:live` against deployed Onyx realm
- [ ] Verify regulator address matches deployer
- [ ] Seed initial manufacturer org via regulator CLI

---

## 9. Git Diff Summary (Actual)

```diff
# git diff --stat
 8 files changed, 15 insertions(+), 15 deletions(-)
 frontend/.env.example                 |  2 +-
 frontend/README.md                    |  6 +++---
 frontend/scripts/check-decoder.ts     | 10 +++++-----
 frontend/scripts/check-live.ts        |  2 +-
 frontend/scripts/fixtures/medrelay.ts |  2 +-
 frontend/src/lib/config/env.ts        |  4 ++--
 frontend/src/lib/gno/adapter.ts       |  2 +-
 gnomod.toml                           |  2 +-
```

### `git status -sb`

```
## main...origin/main
 M frontend/.env.example
 M frontend/README.md
 M frontend/scripts/check-decoder.ts
 M frontend/scripts/check-live.ts
 M frontend/scripts/fixtures/medrelay.ts
 M frontend/src/lib/config/env.ts
 M frontend/src/lib/gno/adapter.ts
 M gnomod.toml
?? PHASE1A_IMPLEMENTATION_REPORT.md
```

### `git diff --check`

```
# Only LF/CRLF line-ending warnings (normal on Windows)
# No trailing-whitespace or other whitespace errors detected
```

**No deployment transaction was broadcast. No files outside the 8 listed were modified. Historical audit reports preserved unchanged.**

---

*End of Implementation Report — Ready for Review*