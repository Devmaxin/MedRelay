/**
 * Adena wallet adapter.
 *
 * Adena injects a global `window.adena` object. The provider documents no
 * TypeScript typings, so the shapes below were transcribed from
 * https://docs.adena.app (AddEstablish, GetAccount, DoContract, On) and are
 * asserted structurally: every response is checked before it is trusted.
 *
 * Verified here: detection of the provider, the shape guards, and the mapping of
 * documented failure codes onto `AdenaError` kinds.
 * NOT verified here: any call that needs the browser extension and a funded
 * account — connect, DoContract and confirmation cannot be exercised without it.
 */

export interface AdenaResponse<TData> {
  code?: number;
  status?: "success" | "failure";
  type?: string;
  message?: string;
  data?: TData;
}

/**
 * Documented failure codes:
 *   1000 not connected, 2000 locked, 3001 caller/account mismatch,
 *   4000 the user rejected the request (five `type`s share this code),
 *   4001 runtime/state failure, 9000 unexpected.
 * There is no single "wrong network" code: the network errors are
 * UNADDED_NETWORK / NOT_INITIALIZED_NETWORK, so those map to `network`.
 */
export type AdenaErrorKind =
  | "rejected"
  | "not_connected"
  | "locked"
  | "account_mismatch"
  | "network"
  | "failed";

const NETWORK_FAILURE_TYPES = new Set([
  "UNADDED_NETWORK",
  "NOT_INITIALIZED_NETWORK",
  "REDUNDANT_CHANGE_REQUEST",
  "NETWORK_ALREADY_EXISTS",
  "SWITCH_NETWORK_REJECTED",
  "ADD_NETWORK_REJECTED",
]);

export class AdenaError extends Error {
  readonly kind: AdenaErrorKind;
  readonly code: number | undefined;
  readonly type: string | undefined;

  constructor(kind: AdenaErrorKind, message: string, code?: number, type?: string) {
    super(message);
    this.name = "AdenaError";
    this.kind = kind;
    this.code = code;
    this.type = type;
  }
}

function classifyFailure(code: number | undefined, type: string | undefined): AdenaErrorKind {
  if (type && /_REJECTED$/.test(type)) return "rejected";
  if (code === 4000) return "rejected";
  if (code === 1000) return "not_connected";
  if (code === 2000) return "locked";
  if (code === 3001) return "account_mismatch";
  if (type && NETWORK_FAILURE_TYPES.has(type)) return "network";
  return "failed";
}

/** Turns a documented Adena failure into a typed error; `null` when it succeeded. */
export function toAdenaError(response: AdenaResponse<unknown>, operation: string): AdenaError | null {
  const succeeded = response.status === "success" && (response.code === undefined || response.code === 0);
  if (succeeded) return null;
  const detail = response.message?.trim() || `status ${String(response.status ?? "unknown")}`;
  return new AdenaError(
    classifyFailure(response.code, response.type),
    `Adena ${operation} failed: ${detail}`,
    response.code,
    response.type,
  );
}

export interface AdenaAccount {
  address: string;
  /** e.g. `"3618115104ugnot"` */
  coins: string;
  chainId: string;
  sequence: string;
  accountNumber: string;
  status: string;
  publicKey?: { "@type": string; value: string };
}

export interface AdenaContractResult {
  height: string;
  hash: string;
}

export interface AdenaContractMessage {
  type: string;
  value: Record<string, unknown>;
}

/** The two subscription keys Adena documents; there are no others. */
export type AdenaEventName = "changedAccount" | "changedNetwork";

export interface AdenaProvider {
  AddEstablish(name: string): Promise<AdenaResponse<Record<string, never>>>;
  GetAccount(): Promise<AdenaResponse<Record<string, unknown>>>;
  DoContract(
    request: { messages: AdenaContractMessage[]; memo?: string },
    isNotification?: boolean,
  ): Promise<AdenaResponse<Record<string, unknown>>>;
  /** `adena.On("changedAccount", (address) => …)`; docs show no matching `Off`. */
  On?(event: AdenaEventName, callback: (value: string) => void): void;
  SignTx?(tx: unknown, isNotification?: boolean): Promise<AdenaResponse<{ encodedTransaction: string }>>;
}

declare global {
  interface Window {
    adena?: AdenaProvider;
  }
}

export function getAdenaProvider(): AdenaProvider | null {
  if (typeof window === "undefined") return null;
  return window.adena ?? null;
}

export function isAdenaAvailable(): boolean {
  return getAdenaProvider() !== null;
}

/** Adena reports most failures in-band; this makes them throw at the boundary. */
function unwrap<T>(response: AdenaResponse<T>, operation: string): T {
  const failure = toAdenaError(response, operation);
  if (failure) throw failure;
  if (response.data === undefined) {
    throw new Error(`Adena ${operation} returned no data`);
  }
  return response.data;
}

function readString(source: Record<string, unknown>, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.length > 0) return value;
  }
  return undefined;
}

/**
 * `GetAccount` is documented with both camelCase and snake_case field names in
 * different places, so both are accepted.
 */
export function parseAccount(raw: Record<string, unknown>): AdenaAccount {
  const address = readString(raw, ["address"]);
  const chainId = readString(raw, ["chainId", "chain_id"]);
  if (!address) throw new Error("Adena GetAccount did not return a wallet address");
  if (!chainId) throw new Error("Adena GetAccount did not return a chain ID");

  const publicKey = raw.public_key ?? raw.publicKey;
  return {
    address,
    chainId,
    coins: readString(raw, ["coins"]) ?? "",
    sequence: readString(raw, ["sequence"]) ?? "",
    accountNumber: readString(raw, ["accountNumber", "account_number"]) ?? "",
    status: readString(raw, ["status"]) ?? "",
    publicKey:
      typeof publicKey === "object" && publicKey !== null
        ? {
            "@type": readString(publicKey as Record<string, unknown>, ["@type"]) ?? "",
            value: readString(publicKey as Record<string, unknown>, ["value"]) ?? "",
          }
        : undefined,
  };
}

/**
 * Whitelists this domain in Adena.
 *
 * Required before any other call: without it Adena answers with Error 1000.
 */
export async function establishConnection(appName: string): Promise<void> {
  const provider = getAdenaProvider();
  if (!provider) throw new Error("Adena wallet extension is not installed");
  unwrap(await provider.AddEstablish(appName), "AddEstablish");
}

export async function fetchAccount(): Promise<AdenaAccount> {
  const provider = getAdenaProvider();
  if (!provider) throw new Error("Adena wallet extension is not installed");
  return parseAccount(unwrap(await provider.GetAccount(), "GetAccount"));
}

/** Builds the `/vm.m_call` message Adena expects for a realm function call. */
export function buildRealmCallMessage(params: {
  caller: string;
  realmPath: string;
  func: string;
  args: string[];
  /** ugnot to attach, e.g. `"0ugnot"`. */
  send?: string;
}): AdenaContractMessage {
  return {
    type: "/vm.m_call",
    value: {
      caller: params.caller,
      send: params.send ?? "",
      pkg_path: params.realmPath,
      func: params.func,
      args: params.args,
    },
  };
}

/**
 * Signs and broadcasts a realm call. Adena computes the gas itself and prompts
 * the user for approval; the result carries the base64 transaction hash.
 */
export async function submitRealmCall(
  messages: AdenaContractMessage[],
  memo?: string,
): Promise<AdenaContractResult> {
  const provider = getAdenaProvider();
  if (!provider) throw new Error("Adena wallet extension is not installed");

  const data = unwrap(await provider.DoContract({ messages, ...(memo ? { memo } : {}) }), "DoContract");
  const hash = readString(data, ["hash"]);
  const height = readString(data, ["height"]);
  if (!hash) throw new Error("Adena DoContract did not return a transaction hash");
  return { hash, height: height ?? "" };
}

/**
 * Subscribes to Adena's account and network changes.
 *
 * `On` is documented with no counterpart, so a listener cannot be removed from
 * the provider once added. The returned function therefore only detaches this
 * app's handlers: later events reach the callbacks but touch no React state.
 * Re-subscribing on every mount is safe because the callbacks are ignored after
 * cleanup — but it does mean a callback list that grows with each remount, so
 * the provider subscribes once for the lifetime of the page.
 */
export function subscribeToWalletEvents(handlers: {
  onChangedAccount?: (address: string) => void;
  onChangedNetwork?: (network: string) => void;
}): () => void {
  const provider = getAdenaProvider();
  if (!provider?.On) return () => {};

  let active = true;
  const guard = <T>(handler: (value: T) => void) => (value: T) => {
    if (active) handler(value);
  };

  try {
    if (handlers.onChangedAccount) provider.On("changedAccount", guard(handlers.onChangedAccount));
    if (handlers.onChangedNetwork) provider.On("changedNetwork", guard(handlers.onChangedNetwork));
  } catch {
    // An extension that injects `On` but throws on it is not a reason to fail
    // the page: the wallet simply keeps working without live change updates.
  }

  return () => {
    active = false;
  };
}
