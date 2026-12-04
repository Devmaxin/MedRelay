/**
 * Builders for Amino TypedValues in the exact shape `vm/qeval_json` produced,
 * captured from a local gnodev node. These let the decoders be exercised
 * without a chain, and let the *expected* field layout be written down once.
 */

import type { AminoTypedValue } from "../../src/lib/gno/typedvalue";

export const SECONDS_YEAR_1_TO_UNIX_EPOCH = 62_135_596_800;

const primitive = (bits: string) => ({ "@type": "/gno.PrimitiveType", value: bits });
const refType = (id: string) => ({ "@type": "/gno.RefType", ID: id });

function intBytes(value: bigint | number): string {
  const buffer = Buffer.alloc(8);
  buffer.writeBigInt64LE(BigInt(value));
  return buffer.toString("base64");
}

export function gnoString(value: string): AminoTypedValue {
  const T = primitive("16");
  if (value === "") return { T };
  return { T, V: { "@type": "/gno.StringValue", value } };
}

export function gnoNamedString(typeId: string, value: string): AminoTypedValue {
  const T = refType(typeId);
  if (value === "") return { T };
  return { T, V: { "@type": "/gno.StringValue", value } };
}

export function gnoAddress(value: string): AminoTypedValue {
  const T = refType(".uverse.address");
  if (value === "") return { T };
  return { T, V: { "@type": "/gno.StringValue", value } };
}

export function gnoBool(value: boolean): AminoTypedValue {
  const T = primitive("4");
  if (!value) return { T };
  return { T, N: intBytes(1) };
}

export function gnoInt(value: number): AminoTypedValue {
  const T = primitive("1024");
  if (value === 0) return { T };
  return { T, N: intBytes(value) };
}

/** Encodes `time.Time` as [int64 seconds since year 1, int32 nanoseconds, *Location]. */
export function gnoTime(iso: string | null): AminoTypedValue {
  const T = refType("time.Time");
  const fields: AminoTypedValue[] = [
    { T: primitive("1024") },
    { T: primitive("512") },
    { T: { "@type": "/gno.PointerType", Elt: refType("time.Location") } },
  ];
  if (iso === null) return { T, V: { "@type": "/gno.StructValue", Fields: fields } };

  const date = new Date(iso);
  const seconds = Math.floor(date.getTime() / 1000) + SECONDS_YEAR_1_TO_UNIX_EPOCH;
  fields[0] = { T: primitive("1024"), N: intBytes(seconds) };
  const nanos = date.getUTCMilliseconds() * 1_000_000;
  if (nanos > 0) fields[1] = { T: primitive("512"), N: intBytes(nanos) };
  return { T, V: { "@type": "/gno.StructValue", Fields: fields } };
}

export function gnoStruct(typeId: string, fields: AminoTypedValue[]): AminoTypedValue {
  return {
    T: refType(typeId),
    V: {
      "@type": "/gno.StructValue",
      ObjectInfo: { ID: "fixture:0", ModTime: "0", RefCount: "0", LastObjectSize: "0" },
      Fields: fields,
    },
  };
}

export function gnoSlice(typeId: string, items: AminoTypedValue[]): AminoTypedValue {
  return {
    T: { "@type": "/gno.SliceType", Elt: refType(typeId), Vrd: false },
    V: {
      "@type": "/gno.SliceValue",
      Base: {
        "@type": "/gno.ArrayValue",
        ObjectInfo: { ID: "fixture:1", ModTime: "0", RefCount: "0", LastObjectSize: "0" },
        List: items,
      },
      Offset: "0",
      Length: String(items.length),
      Maxcap: String(items.length),
    },
  };
}

/** Wrap values the way `vm/qeval_json` does. */
export function qevalJsonPayload(results: readonly unknown[]): string {
  return JSON.stringify({ results });
}
