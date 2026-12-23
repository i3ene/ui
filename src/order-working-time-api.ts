import {
  ownerRead,
  ownerRequest,
  ownerWrite,
  writeOutcome,
  type OwnerCall,
} from './owner-client';

// Working time on the lines of an order (core#730). Sales adds the hours up.
export interface Work {
  id: string;
  lineId: string;
  /** Decimal hours. */
  hours: string;
  day: string;
  note: string | null;
}
export interface WorkEntry extends Work {
  person: string | null;
}
export interface WorkingTime {
  total: string;
  lines: { lineId: string; hours: string }[];
  items: WorkEntry[];
}

const object = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const text = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= 500;

const decodeHours = (value: unknown) =>
  object(value) &&
  value['unit'] === 'H' &&
  typeof value['value'] === 'string' &&
  /^\d{1,9}(?:\.\d{1,2})?$/.test(value['value'])
    ? value['value']
    : null;

function decodeEntry(value: unknown): WorkEntry | null {
  if (!object(value)) return null;
  const { id, line_id: lineId, worked_on: day } = value;
  const { note, worked_by_name: person } = value;
  const hours = decodeHours(value['hours']);
  return text(id) && text(lineId) && text(day) && hours !== null
    ? {
        id,
        lineId,
        hours,
        day,
        note: text(note) ? note : null,
        person: text(person) ? person : null,
      }
    : null;
}

function decodeLine(value: unknown) {
  const hours = object(value) ? decodeHours(value['hours']) : null;
  return object(value) && text(value['line_id']) && hours !== null
    ? { lineId: value['line_id'], hours }
    : null;
}

export function decodeWorkingTime(value: unknown): WorkingTime | null {
  if (
    !object(value) ||
    !Array.isArray(value['lines']) ||
    !Array.isArray(value['items'])
  )
    return null;
  const total = decodeHours(value['total']);
  const lines = value['lines'].map(decodeLine);
  const items = value['items'].map(decodeEntry);
  return total !== null &&
    lines.every((line) => line !== null) &&
    items.every((item) => item !== null)
    ? { total, lines, items }
    : null;
}

const path = (order: string) =>
  `/v1/sales/orders/${encodeURIComponent(order)}/working-time`;

export const readWorkingTime = (order: string, call: OwnerCall) =>
  ownerRead(path(order), call, decodeWorkingTime);

/** The same ID again returns the entry it made, so a lost answer is safe to
 * repeat. */
export const recordWork = (order: string, work: Work, call: OwnerCall) =>
  ownerWrite(
    path(order),
    {
      id: work.id,
      line_id: work.lineId,
      hours: { value: work.hours, unit: 'H' },
      worked_on: work.day,
      ...(work.note ? { note: work.note } : {}),
    },
    call,
    decodeEntry,
  );

/** Whether the entry is gone now; one already gone is, too. */
export async function removeWork(order: string, id: string, call: OwnerCall) {
  try {
    const response = await ownerRequest(
      `${path(order)}/${encodeURIComponent(id)}`,
      { ...call, method: 'DELETE' },
    );
    if (response.status === 204) return 'ok';
    return (await writeOutcome(response, () => null)).kind;
  } catch {
    return 'unknown';
  }
}
