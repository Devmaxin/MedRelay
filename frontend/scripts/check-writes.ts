/**
 * Offline tests for the write message builders.
 *
 * Each builder mirrors one `func` in `realm.gno`. These checks confirm the
 * function name, argument order, and argument serialization match the realm,
 * and that client-side validation rejects the malformed inputs the realm would
 * also reject. No wallet, browser, or network is involved.
 *
 * Run with: npm run check:writes
 */

import type { AdenaContractMessage } from "../src/features/wallet/adena";
import {
  buildRegisterOrganizationMessage,
  buildApproveOrganizationMessage,
  buildSuspendOrganizationMessage,
  buildReactivateOrganizationMessage,
  buildRegisterProductMessage,
  buildRegisterBatchWriteMessage,
  buildInitiateTransferMessage,
  buildAcceptTransferMessage,
  buildRejectTransferMessage,
  buildCancelTransferMessage,
  buildIssueRecallMessage,
  buildClearRecallMessage,
  buildResolveRecalledTransferMessage,
  buildAcknowledgeRecallMessage,
  buildSubmitRecallResponseMessage,
} from "../src/features/blockchain/writes";

let failures = 0;

function check(label: string, condition: boolean, detail?: string): void {
  if (condition) {
    console.log(`  ok   ${label}`);
    return;
  }
  failures += 1;
  console.log(`  FAIL ${label}${detail ? ` — ${detail}` : ""}`);
}

const CONTEXT = {
  caller: "g1caller0000000000000000000000000000000000",
  realmPath: "gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay",
};

const WALLET = `g1${"a".repeat(38)}`;

function funcOf(message: AdenaContractMessage): unknown {
  return message.value.func;
}

function argsOf(message: AdenaContractMessage): unknown {
  return message.value.args;
}

function expectCall(
  label: string,
  message: AdenaContractMessage,
  func: string,
  expectedArgs: (string | number)[],
): void {
  const args = argsOf(message) as string[];
  const argsMatch = Array.isArray(args) && args.length === expectedArgs.length && expectedArgs.every((value, index) => args[index] === String(value));
  check(
    label,
    message.type === "/vm.m_call" &&
      message.value.caller === CONTEXT.caller &&
      message.value.pkg_path === CONTEXT.realmPath &&
      funcOf(message) === func &&
      argsMatch,
    `func=${String(funcOf(message))} args=${JSON.stringify(argsOf(message))}`,
  );
}

function expectThrows(label: string, fn: () => unknown, contains?: string): void {
  try {
    fn();
    check(label, false, "expected a thrown error, none thrown");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    check(label, contains ? message.includes(contains) : true, message);
  }
}

console.log("Organizations");
expectCall(
  "RegisterOrganization signature",
  buildRegisterOrganizationMessage(CONTEXT, {
    id: " org-amx ",
    name: "  Apex Manufacturing ",
    type: "Manufacturer",
    wallet: WALLET.toUpperCase(),
  }),
  "RegisterOrganization",
  ["org-amx", "Apex Manufacturing", "Manufacturer", WALLET],
);
check(
  "RegisterOrganization lowercases wallet",
  (argsOf(
    buildRegisterOrganizationMessage(CONTEXT, {
      id: "org-amx",
      name: "Apex Manufacturing",
      type: "Manufacturer",
      wallet: WALLET.toUpperCase(),
    }),
  ) as string[])[3] === WALLET,
);
expectThrows("RegisterOrganization rejects bad type", () =>
  buildRegisterOrganizationMessage(CONTEXT, { id: "org", name: "N", type: "Clinic", wallet: WALLET }),
);
expectThrows("RegisterOrganization rejects bad wallet", () =>
  buildRegisterOrganizationMessage(CONTEXT, { id: "org", name: "N", type: "Manufacturer", wallet: "0xabc" }),
);
expectCall("ApproveOrganization signature", buildApproveOrganizationMessage(CONTEXT, "org-amx"), "ApproveOrganization", ["org-amx"]);
expectCall("SuspendOrganization signature", buildSuspendOrganizationMessage(CONTEXT, "org-amx"), "SuspendOrganization", ["org-amx"]);
expectCall(
  "ReactivateOrganization signature",
  buildReactivateOrganizationMessage(CONTEXT, "org-amx"),
  "ReactivateOrganization",
  ["org-amx"],
);
expectThrows("ApproveOrganization rejects empty ID", () => buildApproveOrganizationMessage(CONTEXT, "  "));

console.log("Products and batches");
expectCall(
  "RegisterProduct signature",
  buildRegisterProductMessage(CONTEXT, {
    id: "prod-1",
    name: "Amoxicillin 500mg",
    code: "AMX-500",
    description: "Capsules",
    manufacturerId: "org-amx",
  }),
  "RegisterProduct",
  ["prod-1", "Amoxicillin 500mg", "AMX-500", "Capsules", "org-amx"],
);
expectThrows("RegisterProduct rejects bad code", () =>
  buildRegisterProductMessage(CONTEXT, {
    id: "prod-1",
    name: "P",
    code: "bad code",
    description: "",
    manufacturerId: "org-amx",
  }),
);
expectCall(
  "RegisterBatch signature",
  buildRegisterBatchWriteMessage(CONTEXT, {
    id: "batch-1",
    productId: "prod-1",
    lotNumber: "LOT/2026-01",
    manufactureDate: "2026-01-01",
    expiryDate: "2027-01-01",
    quantity: "100",
  }),
  "RegisterBatch",
  ["batch-1", "prod-1", "LOT/2026-01", "2026-01-01", "2027-01-01", "100"],
);
expectThrows("RegisterBatch rejects impossible date", () =>
  buildRegisterBatchWriteMessage(CONTEXT, {
    id: "batch-1",
    productId: "prod-1",
    lotNumber: "LOT",
    manufactureDate: "2026-02-30",
    expiryDate: "2027-01-01",
    quantity: 100,
  }),
);
expectThrows("RegisterBatch rejects zero quantity", () =>
  buildRegisterBatchWriteMessage(CONTEXT, {
    id: "batch-1",
    productId: "prod-1",
    lotNumber: "LOT",
    manufactureDate: "2026-01-01",
    expiryDate: "2027-01-01",
    quantity: 0,
  }),
);

console.log("Transfers");
expectCall(
  "InitiateTransfer signature",
  buildInitiateTransferMessage(CONTEXT, {
    id: "tr-1",
    batchId: "batch-1",
    senderId: "org-amx",
    recipientId: "org-dist",
    quantity: 25,
  }),
  "InitiateTransfer",
  ["tr-1", "batch-1", "org-amx", "org-dist", "25"],
);
expectThrows("InitiateTransfer rejects non-integer quantity", () =>
  buildInitiateTransferMessage(CONTEXT, {
    id: "tr-1",
    batchId: "batch-1",
    senderId: "org-amx",
    recipientId: "org-dist",
    quantity: "1.5",
  }),
);
expectCall("AcceptTransfer signature", buildAcceptTransferMessage(CONTEXT, "tr-1"), "AcceptTransfer", ["tr-1"]);
expectCall("RejectTransfer signature", buildRejectTransferMessage(CONTEXT, "tr-1"), "RejectTransfer", ["tr-1"]);
expectCall("CancelTransfer signature", buildCancelTransferMessage(CONTEXT, "tr-1"), "CancelTransfer", ["tr-1"]);

console.log("Recalls");
expectCall(
  "IssueRecall signature",
  buildIssueRecallMessage(CONTEXT, { id: "recall-1", batchId: "batch-1", reason: "  Contamination  ", severity: "High" }),
  "IssueRecall",
  ["recall-1", "batch-1", "Contamination", "High"],
);
expectThrows("IssueRecall rejects bad severity", () =>
  buildIssueRecallMessage(CONTEXT, { id: "recall-1", batchId: "batch-1", reason: "R", severity: "Severe" }),
);
expectThrows("IssueRecall rejects empty reason", () =>
  buildIssueRecallMessage(CONTEXT, { id: "recall-1", batchId: "batch-1", reason: "   ", severity: "High" }),
);
expectCall("ClearRecall signature", buildClearRecallMessage(CONTEXT, "recall-1"), "ClearRecall", ["recall-1"]);
expectCall(
  "ResolveRecalledTransfer signature",
  buildResolveRecalledTransferMessage(CONTEXT, "tr-1"),
  "ResolveRecalledTransfer",
  ["tr-1"],
);
expectCall("AcknowledgeRecall signature", buildAcknowledgeRecallMessage(CONTEXT, "recall-1"), "AcknowledgeRecall", ["recall-1"]);

expectCall(
  "SubmitRecallResponse signature",
  buildSubmitRecallResponseMessage(CONTEXT, {
    recallId: "recall-1",
    quarantined: 10,
    dispensedBeforeRecall: "5",
    damaged: 0,
    returned: "2",
  }),
  "SubmitRecallResponse",
  ["recall-1", "10", "5", "0", "2"],
);
expectThrows("SubmitRecallResponse rejects negative", () =>
  buildSubmitRecallResponseMessage(CONTEXT, {
    recallId: "recall-1",
    quarantined: -1,
    dispensedBeforeRecall: 0,
    damaged: 0,
    returned: 0,
  }),
);
expectThrows("SubmitRecallResponse rejects fraction", () =>
  buildSubmitRecallResponseMessage(CONTEXT, {
    recallId: "recall-1",
    quarantined: "1.5",
    dispensedBeforeRecall: 0,
    damaged: 0,
    returned: 0,
  }),
);

console.log(failures === 0 ? "\nall write builder checks passed" : `\n${failures} check(s) failed`);
process.exit(failures === 0 ? 0 : 1);
