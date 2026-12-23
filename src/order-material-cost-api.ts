import { ownerRead } from './owner-client';

// What the material a Sales order used has cost. Procurement decides which
// price counts and adds up; the browser only shows it.
export interface UsedPart {
  sku: string;
  name: string | null;
  quantity: { value: string; unit: string };
  price: { amount: string; currency: string; per: string; unit: string } | null;
  net: Amount | null;
  purchaseOrder: string | null;
}
type Amount = { amount: string; currency: string };
export interface MaterialCost {
  parts: UsedPart[];
  total: Amount | null;
}

const object = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const text = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= 200;
const decimal = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{1,18}(?:\.\d{1,6})?$/.test(value);

const decodeQuantity = (value: unknown) =>
  object(value) && decimal(value['value']) && text(value['unit'])
    ? { value: value['value'], unit: value['unit'] }
    : null;
const decodeAmount = (value: unknown): Amount | null =>
  object(value) && decimal(value['amount']) && text(value['currency'])
    ? { amount: value['amount'], currency: value['currency'] }
    : null;

function decodePart(value: unknown): UsedPart | null {
  if (!object(value) || !text(value['sku'])) return null;
  const quantity = decodeQuantity(value['quantity']);
  if (!quantity) return null;
  const { name, unit_price: price, net, purchase_order: order } = value;
  const amount = decodeAmount(price);
  const per = object(price) ? decodeQuantity(price['per']) : null;
  const number = object(order) ? order['number'] : null;
  return {
    sku: value['sku'],
    name: text(name) ? name : null,
    quantity,
    price: amount && per ? { ...amount, per: per.value, unit: per.unit } : null,
    net: decodeAmount(net),
    purchaseOrder: text(number) ? number : null,
  };
}

export function decodeMaterialCost(value: unknown): MaterialCost | null {
  if (!object(value) || !Array.isArray(value['parts'])) return null;
  const parts = value['parts'].map(decodePart);
  return parts.every((part) => part !== null)
    ? { parts, total: decodeAmount(value['total']) }
    : null;
}

export const readMaterialCost = (
  order: string,
  headers: Record<string, string>,
  signal: AbortSignal,
) =>
  ownerRead(
    `/v1/procurement/sales-orders/${encodeURIComponent(order)}/material-cost`,
    { headers, signal },
    decodeMaterialCost,
  );
