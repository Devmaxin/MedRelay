/**
 * Builds the `/vm.m_call` message for `RegisterBatch`.
 *
 * The realm takes its dates as strict `YYYY-MM-DD` strings. Values from an
 * `<input type="date">` are already in that form, so they are passed through
 * untouched: turning them into a `Date` and back would shift the calendar day
 * for anyone east or west of UTC.
 */

import type { AdenaContractMessage } from "@/features/wallet/adena";
import { buildRealmCallMessage } from "@/features/wallet/adena";

const CALENDAR_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return leap ? 29 : 28;
  }
  return [31, 0, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] ?? 0;
}

/** Whether `value` is a real calendar date in exactly `YYYY-MM-DD` form. */
export function isCalendarDate(value: string): boolean {
  const match = CALENDAR_DATE_PATTERN.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1) return false;
  return day <= daysInMonth(year, month);
}

export interface RegisterBatchInput {
  caller: string;
  realmPath: string;
  batchId: string;
  productId: string;
  lotNumber: string;
  /** `YYYY-MM-DD`, as typed or picked. */
  manufactureDate: string;
  /** `YYYY-MM-DD`, as typed or picked. */
  expiryDate: string;
  quantity: number;
}

export function buildRegisterBatchMessage(input: RegisterBatchInput): AdenaContractMessage {
  if (!isCalendarDate(input.manufactureDate)) {
    throw new Error(`manufactureDate must be a real date in YYYY-MM-DD form (got "${input.manufactureDate}")`);
  }
  if (!isCalendarDate(input.expiryDate)) {
    throw new Error(`expiryDate must be a real date in YYYY-MM-DD form (got "${input.expiryDate}")`);
  }
  if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
    throw new Error(`quantity must be a positive whole number (got ${input.quantity})`);
  }

  return buildRealmCallMessage({
    caller: input.caller,
    realmPath: input.realmPath,
    func: "RegisterBatch",
    args: [
      input.batchId,
      input.productId,
      input.lotNumber,
      input.manufactureDate,
      input.expiryDate,
      String(input.quantity),
    ],
  });
}
