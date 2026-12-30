import { ownerRead, type OwnerCall } from './owner-client';
import type { WorkStep } from './working-time-api';

// Reports from the workshop that do not fit together (registry-v1,
// checkOrders). Nothing is blocked; a person looks and corrects.
export const orderCheckKinds = [
  'step_skipped',
  'steps_open',
  'pieces_open',
  'same_time_twice',
  'too_little_time',
  'too_much_time',
] as const;
export type OrderCheckKind = (typeof orderCheckKinds)[number];

export interface OrderCheck {
  kind: OrderCheckKind;
  orderId: string;
  orderNumber: string | null;
  customer: string | null;
  steps: WorkStep[];
  minutes: number | null;
  plannedMinutes: number | null;
  day: string | null;
  person: string | null;
}

type Fields = Record<string, unknown>;
const object = (value: unknown): value is Fields =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const text = (value: unknown) =>
  typeof value === 'string' && value ? value : null;
const count = (value: unknown) =>
  Number.isSafeInteger(value) ? (value as number) : null;

function decodeCheck(value: unknown): OrderCheck[] {
  if (!object(value)) return [];
  const kind = orderCheckKinds.find((known) => known === value['kind']);
  const orderId = text(value['order_id']);
  if (!kind || !orderId) return [];
  const steps = Array.isArray(value['steps']) ? value['steps'] : [];
  return [
    {
      kind,
      orderId,
      orderNumber: text(value['order_number']),
      customer: text(value['customer']),
      steps: steps.filter(object).flatMap((step) => {
        const [id, title] = [text(step['id']), text(step['title'])];
        return id && title ? [{ id, title }] : [];
      }),
      minutes: count(value['minutes']),
      plannedMinutes: count(value['planned_minutes']),
      day: text(value['day']),
      person: text(value['person']),
    },
  ];
}

export const readOrderChecks = (call: OwnerCall) =>
  ownerRead('/v1/workspace/order-checks', call, (value) =>
    object(value) && Array.isArray(value['items'])
      ? value['items'].flatMap(decodeCheck)
      : null,
  );
