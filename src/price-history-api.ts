import { ownerRead, type OwnerRead } from './owner-client';

// What an article cost over time, from Procurement's purchase orders. The
// owner decides what counts, what is compared and when a price is low.
export const pricePeriods = ['1w', '1m', '3m', '6m', '1y'] as const;
export type PricePeriod = (typeof pricePeriods)[number];
export type PriceLevel = 'low' | 'normal' | 'high';

export interface PriceSupplier {
  id: string;
  name: string;
}

export interface PricedPurchase {
  issuedAt: string;
  orderId: string;
  orderNumber: string;
  supplier: PriceSupplier;
  quantity: string;
  /** Per piece. */
  price: string;
  currency: string;
  version: string | null;
}

export interface PriceTrend {
  level: PriceLevel;
  deviation: string;
  low: string;
  median: string;
  high: string;
}

export interface PriceHistory {
  period: PricePeriod;
  from: string;
  today: string;
  current: PricedPurchase | null;
  trend: PriceTrend | null;
  points: PricedPurchase[];
  purchases: ReadonlyMap<PricePeriod, number>;
  suppliers: PriceSupplier[];
  otherCurrencies: string[];
  truncated: boolean;
}

const object = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const text = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= 200;
const decimal = (value: unknown): value is string =>
  typeof value === 'string' && /^-?\d{1,18}(?:\.\d{1,6})?$/.test(value);
const isDate = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
const isPeriod = (value: unknown): value is PricePeriod =>
  pricePeriods.some((period) => period === value);

function decodeAll<T>(
  value: unknown,
  decode: (item: unknown) => T | null,
): T[] | null {
  if (!Array.isArray(value)) return null;
  const items: T[] = [];
  for (const item of value) {
    const decoded = decode(item);
    if (decoded === null) return null;
    items.push(decoded);
  }
  return items;
}

function decodeSupplier(value: unknown): PriceSupplier | null {
  return object(value) && text(value['id']) && text(value['name'])
    ? { id: value['id'], name: value['name'] }
    : null;
}

const amountOf = (value: unknown) =>
  object(value) && decimal(value['amount']) ? value['amount'] : null;

function decodePurchase(value: unknown): PricedPurchase | null {
  if (!object(value)) return null;
  const supplier = decodeSupplier(value['supplier']);
  const price = amountOf(value['unit_price']);
  const currency = object(value['unit_price'])
    ? value['unit_price']['currency']
    : null;
  const quantity = object(value['quantity'])
    ? value['quantity']['value']
    : null;
  const version = value['article_version'];
  const label = object(version) ? version['label'] : null;
  if (
    !supplier ||
    price === null ||
    !text(currency) ||
    !decimal(quantity) ||
    !text(value['issued_at']) ||
    Number.isNaN(Date.parse(value['issued_at'])) ||
    !text(value['purchase_order_id']) ||
    !text(value['purchase_order_number'])
  )
    return null;
  return {
    issuedAt: value['issued_at'],
    orderId: value['purchase_order_id'],
    orderNumber: value['purchase_order_number'],
    supplier,
    quantity,
    price,
    currency,
    version: text(label) ? label : null,
  };
}

function decodeTrend(value: unknown): PriceTrend | null {
  if (!object(value)) return null;
  const { level, deviation_percent: deviation } = value;
  const low = amountOf(value['low']);
  const median = amountOf(value['median']);
  const high = amountOf(value['high']);
  return (level === 'low' || level === 'normal' || level === 'high') &&
    decimal(deviation) &&
    low !== null &&
    median !== null &&
    high !== null
    ? { level, deviation, low, median, high }
    : null;
}

export function decodePriceHistory(body: unknown): PriceHistory | null {
  if (!object(body)) return null;
  const current =
    body['current'] === null ? null : decodePurchase(body['current']);
  const trend = body['trend'] === null ? null : decodeTrend(body['trend']);
  const points = decodeAll(body['points'], decodePurchase);
  const suppliers = decodeAll(body['suppliers'], decodeSupplier);
  const otherCurrencies = decodeAll(body['other_currencies'], (item) =>
    text(item) ? item : null,
  );
  const periods = decodeAll(body['periods'], (item) =>
    object(item) &&
    isPeriod(item['period']) &&
    typeof item['purchases'] === 'number'
      ? ([item['period'], item['purchases']] as const)
      : null,
  );
  if (
    !isPeriod(body['period']) ||
    !isDate(body['from']) ||
    !isDate(body['today']) ||
    (current === null && body['current'] !== null) ||
    (trend === null && body['trend'] !== null) ||
    !points ||
    !suppliers ||
    !otherCurrencies ||
    !periods ||
    typeof body['truncated'] !== 'boolean'
  )
    return null;
  return {
    period: body['period'],
    from: body['from'],
    today: body['today'],
    current,
    trend,
    points,
    purchases: new Map(periods),
    suppliers,
    otherCurrencies,
    truncated: body['truncated'],
  };
}

export function readPriceHistory(
  asked: { sku: string; period: PricePeriod; supplier: string },
  headers: Record<string, string>,
  signal: AbortSignal,
): Promise<OwnerRead<PriceHistory>> {
  const query = new URLSearchParams({ sku: asked.sku, period: asked.period });
  if (asked.supplier) query.set('supplier_id', asked.supplier);
  return ownerRead(
    `/v1/procurement/price-history?${query}`,
    { headers, signal },
    decodePriceHistory,
  );
}
