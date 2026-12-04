/**
 * Network validation.
 *
 * Adena reports the wallet's chain in `GetAccount().data.chainId`; there is no
 * documented `GetNetwork` request shape, so the account is the source of truth.
 * A wallet on another chain would sign a transaction the configured node never
 * sees, so submission is refused while the two disagree.
 *
 * Adena does support `SwitchNetwork`, but it is never called automatically: the
 * app names the mismatch and leaves the choice to the user.
 */

export type NetworkStatus =
  | { kind: "unknown"; reason: string }
  | { kind: "match"; chainId: string }
  | { kind: "mismatch"; expected: string; actual: string };

export function checkNetwork(expected: string, actual: string | null | undefined): NetworkStatus {
  const expectedId = expected.trim();
  if (!expectedId) return { kind: "unknown", reason: "no expected chain is configured" };
  if (!actual || !actual.trim()) {
    return { kind: "unknown", reason: "the wallet did not report a chain" };
  }
  if (actual.trim() !== expectedId) return { kind: "mismatch", expected: expectedId, actual: actual.trim() };
  return { kind: "match", chainId: expectedId };
}

export function describeNetworkStatus(status: NetworkStatus): string | null {
  if (status.kind === "match") return null;
  if (status.kind === "mismatch") {
    return `Adena is on "${status.actual}", but this app writes to "${status.expected}". Switch networks in Adena to continue.`;
  }
  return `Cannot confirm the wallet's network: ${status.reason}.`;
}
