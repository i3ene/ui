// What an article cost over time (core `GET /v1/procurement/price-history`),
// from the purchase orders of the NovaMotion simulation. Synthetic only.
export const priceHistoryPath = '/v1/procurement/price-history';
const day = 864e5;
const months = { '1m': 1, '3m': 3, '6m': 6, '1y': 12 };
const periods = ['1w', ...Object.keys(months)];
const each = { value: '1', unit: 'EA' };

function start(today, period) {
  const date = new Date(`${today}T00:00:00Z`);
  if (period === '1w') return new Date(date.getTime() - 7 * day);
  const wanted = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() - months[period]);
  const last = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
  ).getUTCDate();
  date.setUTCDate(Math.min(wanted, last));
  return date;
}

export function priceHistory(purchaseOrders, query, today) {
  const sku = query.get('sku');
  const period = query.get('period') ?? '6m';
  if (!sku || !periods.includes(period))
    return {
      status: 400,
      json: { type: 'about:blank', title: 'Bad Request', status: 400 },
    };
  const bought = purchaseOrders
    .filter((entry) =>
      ['issued', 'partly_received', 'received'].includes(entry.state),
    )
    .flatMap((entry) =>
      entry.lines
        .filter((line) => line.sku === sku)
        .map((line) => ({
          issued_at: entry.issued_at,
          purchase_order_id: entry.purchase_order_id,
          purchase_order_number: entry.purchase_order_number,
          supplier: entry.supplier,
          quantity: line.quantity,
          unit_price: {
            ...line.unit_price,
            amount: String(Number(line.unit_price.amount)),
          },
          article_version: line.article_version ?? null,
        })),
    )
    .sort((a, b) => b.issued_at.localeCompare(a.issued_at));
  const suppliers = [
    ...new Map(bought.map(({ supplier }) => [supplier.id, supplier])).values(),
  ];
  const chosen = query.get('supplier_id');
  const purchases = bought.filter(
    ({ supplier }) => !chosen || supplier.id === chosen,
  );
  const within = (key) =>
    purchases.filter(
      ({ issued_at }) => Date.parse(issued_at) >= start(today, key).getTime(),
    );
  const points = within(period).reverse();
  const price = (amount) => ({
    amount: String(amount),
    currency: 'EUR',
    per: each,
  });
  const sorted = points
    .map(({ unit_price }) => Number(unit_price.amount))
    .sort((a, b) => a - b);
  const middle = sorted.length / 2;
  const median =
    (sorted[Math.ceil(middle) - 1] + sorted[Math.floor(middle)]) / 2;
  const current = purchases[0] ?? null;
  const deviation =
    Math.round((Number(current?.unit_price.amount) / median - 1) * 1000) / 10;
  return {
    status: 200,
    json: {
      sku,
      period,
      from: start(today, period).toISOString().slice(0, 10),
      today,
      current,
      trend:
        sorted.length > 1
          ? {
              level:
                deviation < -10 ? 'low' : deviation > 10 ? 'high' : 'normal',
              // No negative zero.
              deviation_percent: String(deviation || 0),
              low: price(sorted[0]),
              median: price(median),
              high: price(sorted.at(-1)),
            }
          : null,
      points,
      periods: periods.map((key) => ({
        period: key,
        purchases: within(key).length,
      })),
      suppliers,
      other_currencies: [],
      truncated: false,
    },
  };
}
