/**
 * Decoder for the Amino `TypedValue` payloads that `vm/qeval_json` returns.
 *
 * The encoding is positional: a struct arrives as an array of field values in
 * declaration order, with no field names, and *zero values omit their `V`/`N`
 * entry entirely. Field order therefore has to come from the realm source, and
 * a missing entry always means "zero value", never "absent field".
 *
 * Encodings confirmed against a local `gnodev` node running this realm:
 *   string    -> V {@type: /gno.StringValue, value}
 *   address   -> V {@type: /gno.StringValue, value: "g1..."}   (RefType .uverse.address)
 *   enum      -> V {@type: /gno.StringValue, value}            (RefType to a named string type)
 *   bool/int  -> N, base64 of little-endian bytes ("AQAAAAAAAAA=" is true)
 *   struct    -> V {@type: /gno.StructValue, Fields: TypedValue[]}
 *   slice     -> V {@type: /gno.SliceValue, Base {"@type": /gno.ArrayValue, List: TypedValue[]}}
 *   time.Time -> struct of exactly three fields: [int64 secSinceYear1, int32 nsec, *time.Location]
 */

import { GnoDecodeError } from "./errors";

export interface AminoPrimitiveType {
  "@type": "/gno.PrimitiveType";
  value: string;
}

export interface AminoRefType {
  "@type": "/gno.RefType";
  ID: string;
}

export interface AminoSliceType {
  "@type": "/gno.SliceType";
  Elt: AminoType;
  Vrd: boolean;
}

export interface AminoPointerType {
  "@type": "/gno.PointerType";
  Elt: AminoType;
}

export type AminoType =
  | AminoPrimitiveType
  | AminoRefType
  | AminoSliceType
  | AminoPointerType
  | { "@type": string; [key: string]: unknown };

export interface AminoTypedValue {
  T?: AminoType;
  V?: { "@type": string; [key: string]: unknown };
  /** Primitive payload: base64 little-endian bytes, or a bare number. */
  N?: string | number;
}

/** Seconds between the Go zero time (year 1) and the Unix epoch. */
const SECONDS_YEAR_1_TO_UNIX_EPOCH = 62_135_596_800;

function typeName(tv: AminoTypedValue): string {
  const t = tv.T;
  if (!t || typeof t["@type"] !== "string") return "unknown";
  if (t["@type"] === "/gno.RefType" && typeof (t as AminoRefType).ID === "string") {
    return (t as AminoRefType).ID;
  }
  return t["@type"];
}

export function isStruct(tv: AminoTypedValue): boolean {
  return tv.V?.["@type"] === "/gno.StructValue";
}

/** Reads the field values of a struct; throws when the value is not a struct. */
export function readStructFields(tv: AminoTypedValue, expected: string): AminoTypedValue[] {
  if (tv.V === undefined && tv.N === undefined) {
    // A fully zero struct is still returned as a StructValue with zeroed fields,
    // so a genuinely absent payload means the response shape changed.
    throw new GnoDecodeError(`expected struct ${expected}, got an empty value`);
  }
  const fields = tv.V?.["Fields"];
  if (!Array.isArray(fields)) {
    throw new GnoDecodeError(`expected struct ${expected}, got ${typeName(tv)}`);
  }
  return fields as AminoTypedValue[];
}

function base64ToBytes(input: string): Uint8Array | null {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(normalized)) return null;
  try {
    const binary = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

function decodePrimitive(tv: AminoTypedValue, expected: string): number | null {
  let raw: number | bigint | null = null;

  if (typeof tv.N === "number") {
    raw = tv.N;
  } else if (typeof tv.N === "string") {
    if (/^-?\d+$/.test(tv.N)) {
      raw = Number(tv.N);
    } else {
      const bytes = base64ToBytes(tv.N);
      if (bytes) {
        // Integers are stored little-endian in 1/2/4/8-byte units.
        if (bytes.length === 0 || bytes.length > 8) raw = null;
        else {
          let value = 0n;
          for (let i = bytes.length - 1; i >= 0; i -= 1) value = (value << 8n) | BigInt(bytes[i]);
          const bits = BigInt(bytes.length * 8);
          const signBit = 1n << (bits - 1n);
          raw = (value & signBit) !== 0n ? value - (1n << bits) : value;
        }
      }
    }
  }

  if (raw === null) {
    const stringValue = tv.V?.["value"];
    if (typeof stringValue === "string" && /^-?\d+$/.test(stringValue)) {
      raw = Number(stringValue);
    }
  }

  if (raw === null) return 0;
  if (typeof raw === "bigint") {
    if (raw > BigInt(Number.MAX_SAFE_INTEGER) || raw < BigInt(Number.MIN_SAFE_INTEGER)) {
      throw new GnoDecodeError(`${expected} value ${raw.toString()} exceeds JavaScript's safe integer range`);
    }
    return Number(raw);
  }
  return raw;
}

export function readString(tv: AminoTypedValue): string {
  const value = tv.V?.["value"];
  return typeof value === "string" ? value : "";
}

/**
 * Reads a bool. Gno widens it to an 8-byte word and leaves the upper bytes
 * uninitialised, so `false` can arrive as e.g. `0x0EE2787800` — only the low
 * byte carries the value, and treating the whole word as the number flips every
 * false to true.
 */
export function readBool(tv: AminoTypedValue): boolean {
  if (typeof tv.N === "number") {
    return (tv.N & 0xff) !== 0;
  }
  if (typeof tv.N === "string") {
    if (/^\d+$/.test(tv.N)) {
      return (Number(tv.N) & 0xff) !== 0;
    }
    const bytes = base64ToBytes(tv.N);
    return bytes !== null && bytes.length > 0 && bytes[0] !== 0;
  }
  return false;
}

export function readInt(tv: AminoTypedValue, label: string): number {
  return decodePrimitive(tv, label) ?? 0;
}

export function readAddress(tv: AminoTypedValue): string {
  return readString(tv);
}

/** Reads a `time.Time` as an ISO-8601 UTC string; the zero time becomes `null`. */
export function readTime(tv: AminoTypedValue, label: string): string | null {
  if (tv.V === undefined && tv.N === undefined) return null;
  const fields = readStructFields(tv, `time.Time (${label})`);
  const seconds = fields[0] ? readInt(fields[0], `${label}.sec`) : 0;
  const nanos = fields[1] ? readInt(fields[1], `${label}.nsec`) : 0;
  if (seconds === 0 && nanos === 0) return null;
  const unixMillis = (seconds - SECONDS_YEAR_1_TO_UNIX_EPOCH) * 1000 + Math.floor(nanos / 1_000_000);
  const date = new Date(unixMillis);
  if (Number.isNaN(date.getTime())) {
    throw new GnoDecodeError(`${label} is not a decodable time.Time (sec=${seconds}, nsec=${nanos})`);
  }
  return date.toISOString();
}

export function readSlice(tv: AminoTypedValue, label: string): AminoTypedValue[] {
  if (tv.V === undefined && tv.N === undefined) return [];
  const sliceValue = tv.V as { Base?: unknown; Length?: string; Offset?: string };
  const base = sliceValue.Base;
  if (base === null || base === undefined) {
    // nil slice
    return [];
  }
  const arrayValue = base as { List?: unknown };
  const list = arrayValue.List;
  if (list === null || list === undefined) return [];
  if (!Array.isArray(list)) throw new GnoDecodeError(`${label} is not a list`);
  // Respect the Length field: slices created with make([]T, 0, cap) have length 0
  // but the Amino encoder may include zero-value elements in the List array.
  // Length is at the SliceValue level (tv.V), not the ArrayValue level (Base).
  const length = sliceValue.Length !== undefined ? parseInt(sliceValue.Length, 10) : list.length;
  return (list as AminoTypedValue[]).slice(0, length);
}
