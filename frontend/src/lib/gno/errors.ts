/**
 * The node reports realm-level query failures as HTTP 200 with an error string
 * inside `result.response.ResponseBase`. Anything that only checks the HTTP
 * status sees "success with no data", so every failure mode below is typed.
 */

export class GnoRpcError extends Error {
  readonly code: number | undefined;
  readonly log: string | undefined;

  constructor(message: string, options: { code?: number; log?: string } = {}) {
    super(message);
    this.name = "GnoRpcError";
    this.code = options.code;
    this.log = options.log;
  }
}

/** The node answered, but not in a shape this client understands. */
export class GnoMalformedResponseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GnoMalformedResponseError";
  }
}

/** A value decoded from the node did not match the expected realm field layout. */
export class GnoDecodeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GnoDecodeError";
  }
}

/** Client-side validation failure (empty ID, oversized ID, control characters). */
export class GnoValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GnoValidationError";
  }
}
