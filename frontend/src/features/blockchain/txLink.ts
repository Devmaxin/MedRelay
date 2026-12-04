/**
 * GnoConnect transaction links.
 *
 * GnoConnect is the URL-based integration documented at
 * https://docs.gno.land/resources/gnoconnect/ : a page advertises its node via
 * meta tags or headers, and a "TxLink" is a realm path with a `$help&func=...`
 * suffix plus prefilled arguments, e.g.
 *
 *   /r/dev/medrelay$help&func=RegisterProduct&id=prod-1
 *
 * A link is only expected to work against a domain listed in the page's
 * `gnoconnect:txdomains` value. The spec does not define a callback, a
 * serialised-transaction parameter, or a response format; anything beyond
 * building the link is out of scope here.
 */

export interface TxLinkParams {
  /** Browser path prefix of the realm, e.g. `/r/dev/medrelay`. */
  realmWebPrefix: string;
  func: string;
  /** Prefilled arguments, passed through as-is. */
  args?: Record<string, string>;
}

export function buildTxLink({ realmWebPrefix, func, args = {} }: TxLinkParams): string {
  const query = new URLSearchParams();
  query.set("func", func);
  for (const [key, value] of Object.entries(args)) query.set(key, value);
  return `${realmWebPrefix}$help&${query.toString()}`;
}

export function buildAbsoluteTxLink(origin: string, params: TxLinkParams): string {
  return new URL(buildTxLink(params), origin).toString();
}
