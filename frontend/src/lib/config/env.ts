/**
 * Runtime configuration for the MedRelay frontend.
 *
 * Every value here is public by design: `NEXT_PUBLIC_*` variables are inlined
 * into the client bundle. Never put a private key, mnemonic or API secret in
 * this file or in any `NEXT_PUBLIC_*` variable.
 */

export interface GnoConfig {
  /** JSON-RPC endpoint of a Gno node (no trailing slash). */
  rpcUrl: string;
  /** Chain ID the app expects the wallet and node to be on. */
  chainId: string;
  /** Realm package path, e.g. `gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay`. */
  realmPath: string;
  /** Browser path prefix of the realm on gnoweb, e.g. `/r/dev/medrelay`. */
  realmWebPrefix: string;
}

const DEFAULT_RPC_URL = "https://rpc.onyx.testnets.gno.land:443";
const DEFAULT_CHAIN_ID = "onyx-1";
const DEFAULT_REALM_PATH = "gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay";

const REALM_PATH_PATTERN = /^gno\.land\/[rp]\/[\w.-]+(\/[\w.-]+)*$/;

type PublicEnvName = "NEXT_PUBLIC_GNO_RPC_URL" | "NEXT_PUBLIC_GNO_CHAIN_ID" | "NEXT_PUBLIC_REALM_PATH";

/**
 * Next only inlines `process.env.NEXT_PUBLIC_*` into client bundles when the
 * member expression is static — a computed `process.env[name]` is left as-is
 * and silently resolves to undefined in the browser.
 */
const PUBLIC_ENV: Record<PublicEnvName, string | undefined> = {
  NEXT_PUBLIC_GNO_RPC_URL: process.env.NEXT_PUBLIC_GNO_RPC_URL,
  NEXT_PUBLIC_GNO_CHAIN_ID: process.env.NEXT_PUBLIC_GNO_CHAIN_ID,
  NEXT_PUBLIC_REALM_PATH: process.env.NEXT_PUBLIC_REALM_PATH,
};

function readPublicEnv(name: PublicEnvName): string | undefined {
  const trimmed = PUBLIC_ENV[name]?.trim();
  return trimmed ? trimmed : undefined;
}

/** Derives the gnoweb path prefix (`/r/dev/medrelay`) from the package path. */
export function realmWebPrefix(realmPath: string): string {
  const withoutDomain = realmPath.startsWith("gno.land/") ? realmPath.slice("gno.land/".length) : realmPath;
  return `/${withoutDomain}`;
}

export function getGnoConfig(): GnoConfig {
  const realmPath = readPublicEnv("NEXT_PUBLIC_REALM_PATH") ?? DEFAULT_REALM_PATH;
  if (!REALM_PATH_PATTERN.test(realmPath)) {
    throw new Error(
      `NEXT_PUBLIC_REALM_PATH must look like "gno.land/r/<pkg>/<name>" (got "${realmPath}")`,
    );
  }

  const rpcUrl = (readPublicEnv("NEXT_PUBLIC_GNO_RPC_URL") ?? DEFAULT_RPC_URL).replace(/\/+$/, "");
  const chainId = readPublicEnv("NEXT_PUBLIC_GNO_CHAIN_ID") ?? DEFAULT_CHAIN_ID;

  return { rpcUrl, chainId, realmPath, realmWebPrefix: realmWebPrefix(realmPath) };
}
