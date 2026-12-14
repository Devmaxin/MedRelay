/**
 * The nine-stage MedRelay lifecycle shown on the landing page and in the
 * "How it works" editorial. Every identifier that begins with `demo-` is a
 * fictional illustration; it is not read from the realm.
 */

export type LifecycleActor = "Regulator" | "Manufacturer" | "Distributor" | "Public";

export interface LifecycleStage {
  id: number;
  actor: LifecycleActor;
  title: string;
  summary: string;
  action: string;
  records: [string, string][];
  ledger: string;
  next: string;
  verifiable: string;
  /** Inventory held by each party after this stage. */
  custody: { manufacturer: number; distributor: number; reserved: number };
}

export const lifecycleStages: LifecycleStage[] = [
  {
    id: 1,
    actor: "Regulator",
    title: "Register an organization",
    summary:
      "The regulator creates the organization and binds it to exactly one wallet. The binding cannot be changed later.",
    action: "RegisterOrganization",
    records: [
      ["Organization ID", "demo-mfr-northwind"],
      ["Name", "Northwind Fictional Manufacturing"],
      ["Type", "Manufacturer"],
      ["Bound wallet", "g1ymvk…d8grvx"],
    ],
    ledger: "Organization stored in Pending status; the wallet is bound to this ID.",
    next: "Regulator approves the organization",
    verifiable: "The organization directory is a public read.",
    custody: { manufacturer: 0, distributor: 0, reserved: 0 },
  },
  {
    id: 2,
    actor: "Regulator",
    title: "Approve the organization",
    summary:
      "Approval is a separate step. Only an Active organization can register products or accept custody.",
    action: "ApproveOrganization",
    records: [
      ["Organization", "demo-mfr-northwind"],
      ["Previous status", "Pending"],
      ["New status", "Active"],
    ],
    ledger: "Status moves Pending → Active. The registration record and wallet binding are unchanged.",
    next: "Manufacturer registers a product",
    verifiable: "IsActiveOrganization is a public boolean.",
    custody: { manufacturer: 0, distributor: 0, reserved: 0 },
  },
  {
    id: 3,
    actor: "Manufacturer",
    title: "Register a product",
    summary:
      "The manufacturer defines the product identity. The signing wallet must be the bound wallet of an Active manufacturer.",
    action: "RegisterProduct",
    records: [
      ["Product ID", "demo-prod-001"],
      ["Name", "Demo Placebo Tablets 10 mg"],
      ["Code", "DEMO-PLACEBO-10"],
      ["Manufacturer", "demo-mfr-northwind"],
    ],
    ledger: "Product stored in Registered status. The product code is reserved and cannot repeat.",
    next: "Manufacturer creates a batch",
    verifiable: "Product name, code and manufacturer are public.",
    custody: { manufacturer: 0, distributor: 0, reserved: 0 },
  },
  {
    id: 4,
    actor: "Manufacturer",
    title: "Create a batch",
    summary:
      "A batch records the lot, manufacture and expiry dates, and the initial quantity. Creating it credits the manufacturer's inventory.",
    action: "RegisterBatch",
    records: [
      ["Batch ID", "demo-batch-001"],
      ["Product", "demo-prod-001"],
      ["Lot", "DEMO-LOT-2026-A"],
      ["Quantity", "1000"],
    ],
    ledger: "Batch stored with recalled=false. Inventory credited: 1000 available, 0 reserved.",
    next: "Manufacturer initiates a custody transfer",
    verifiable: "The batch record and its dates are public.",
    custody: { manufacturer: 1000, distributor: 0, reserved: 0 },
  },
  {
    id: 5,
    actor: "Manufacturer",
    title: "Initiate a custody transfer",
    summary:
      "The sender offers a quantity to another Active organization. The units are reserved, not moved, until the recipient accepts.",
    action: "InitiateTransfer",
    records: [
      ["Transfer ID", "demo-tr-001"],
      ["Batch", "demo-batch-001"],
      ["Recipient", "demo-dist-lakeside"],
      ["Quantity", "400"],
    ],
    ledger: "Transfer stored as Pending. Sender inventory: 600 available, 400 reserved.",
    next: "Distributor accepts or rejects",
    verifiable: "The pending transfer and both parties are public.",
    custody: { manufacturer: 600, distributor: 0, reserved: 400 },
  },
  {
    id: 6,
    actor: "Distributor",
    title: "Accept custody",
    summary:
      "Only the recipient organization can accept. Acceptance releases the reservation and credits the recipient's inventory.",
    action: "AcceptTransfer",
    records: [
      ["Transfer", "demo-tr-001"],
      ["Status", "Pending → Accepted"],
      ["Accepted by", "demo-dist-lakeside"],
    ],
    ledger: "Reservation released. Manufacturer 600 available, distributor 400 available.",
    next: "Anyone can verify the batch",
    verifiable: "Transfer status and both inventory positions are public.",
    custody: { manufacturer: 600, distributor: 400, reserved: 0 },
  },
  {
    id: 7,
    actor: "Public",
    title: "Verify the batch",
    summary:
      "A pharmacy, hospital, auditor or member of the public reads the batch record. No wallet, account or permission is required.",
    action: "GetBatchVerification",
    records: [
      ["Batch", "demo-batch-001"],
      ["Product", "Demo Placebo Tablets 10 mg"],
      ["Manufacturer", "Northwind Fictional Manufacturing"],
      ["Recalled", "false"],
    ],
    ledger: "No state change. Verification is a read, not a transaction.",
    next: "Regulator may issue a recall",
    verifiable: "Product, manufacturer, lot, dates, quantity and recall state.",
    custody: { manufacturer: 600, distributor: 400, reserved: 0 },
  },
  {
    id: 8,
    actor: "Regulator",
    title: "Issue a recall",
    summary:
      "The regulator flags the batch. The public record shows the recall immediately; new transfers for the batch are refused.",
    action: "IssueRecall",
    records: [
      ["Recall ID", "demo-recall-001"],
      ["Batch", "demo-batch-001"],
      ["Severity", "High"],
      ["State", "Active"],
    ],
    ledger: "Recall stored as Active; the batch is now recalled=true and blocked from transfer.",
    next: "Affected organizations acknowledge",
    verifiable: "Recall reason, severity, state and issuing regulator.",
    custody: { manufacturer: 600, distributor: 400, reserved: 0 },
  },
  {
    id: 9,
    actor: "Distributor",
    title: "Acknowledge and report",
    summary:
      "Organizations holding the batch acknowledge the recall and report what they did with the units. Those quantities are self-reported.",
    action: "AcknowledgeRecall / SubmitRecallResponse",
    records: [
      ["Recall", "demo-recall-001"],
      ["Organization", "demo-dist-lakeside"],
      ["Acknowledged", "yes"],
      ["Reported disposition", "400 units quarantined"],
    ],
    ledger: "Acknowledgement and response are stored against the recall for oversight.",
    next: "Regulator reviews oversight",
    verifiable: "Who responded, and what they reported, is public.",
    custody: { manufacturer: 600, distributor: 400, reserved: 0 },
  },
];

export const lifecycleActors: LifecycleActor[] = ["Regulator", "Manufacturer", "Distributor", "Public"];
