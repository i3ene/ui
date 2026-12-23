import { expect, test, type Page } from '@playwright/test';
import { openFixtureWorkspace, scope } from './support/fixture';

// What the material of an order has cost, from Procurement, next to what its
// calculation planned (Goal 5). Synthetic data only.
const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const orderId = id(5301);
const quotationId = id(5302);
const ea = (value: string) => ({ value, unit: 'EA' });
const eur = (amount: string) => ({ amount, currency: 'EUR' });
const order = {
  id: orderId,
  status: 'confirmed',
  revision: 2,
  customer: {
    id: id(5303),
    revision: 1,
    name: 'Atlas GmbH',
    code: 'CUS-ATLAS',
    profile: {},
  },
  currency: 'EUR',
  lines: [
    {
      id: id(5304),
      sku: 'NM-1000',
      product_revision: 'A',
      name: 'Linear module',
      quantity: ea('2'),
      unit_price: { ...eur('100'), per: ea('1') },
      net: eur('200.00'),
    },
  ],
  subtotal: eur('200.00'),
  total: eur('200.00'),
  source_quotation: {
    id: quotationId,
    quotation_number: 'SQ-00000004',
    accepted_revision: 3,
  },
};
const bought = {
  sku: 'NM-1000',
  name: 'Linear module',
  quantity: ea('2'),
  unit_price: { ...eur('31.25'), per: ea('1') },
  net: eur('62.50'),
  purchase_order: { id: id(5305), number: 'PO-00000007' },
};
const unpriced = { sku: 'NM-1001', name: 'Screw', quantity: ea('8') };
const zero = '0.00';
const calculation = {
  quotation_id: quotationId,
  version: 1,
  revision: 1,
  updated_at: '2026-12-01T08:00:00Z',
  frozen_at: '2026-12-02T08:00:00Z',
  settings: {
    material_markup_percent: '15',
    reserve_percent: '5',
    rounding_step: eur('1.00'),
    allocation: 'hours',
  },
  packages: [],
  shared: [],
  figures: {
    material: eur('58.40'),
    markup: eur(zero),
    hours: '0',
    labour: eur(zero),
    other: eur(zero),
    shared: eur(zero),
    subtotal: eur('58.40'),
    reserve: eur(zero),
    before_rounding: eur('58.40'),
    price: eur('200.00'),
  },
  allocated_by: 'hours',
};
const grants = [
  'sales.order.read',
  'sales.calculation.read',
  'inventory.reservation.read',
  'procurement.purchase-order.read',
  'master-data.article.read',
  'master-data.purchase-price.read',
];

async function openOrder(
  page: Page,
  baseURL: string | undefined,
  permissions: string[],
  cost: object | null,
) {
  const asked: string[] = [];
  await openFixtureWorkspace(page, baseURL, permissions, (route, url) => {
    if (route.request().method() !== 'GET') return undefined;
    asked.push(url.pathname);
    switch (url.pathname) {
      case '/v1/sales/order-directory':
        return route.fulfill({
          json: {
            items: [{ order_number: 'SO-00000002', order }],
            next_after: null,
          },
        });
      case `/v1/procurement/sales-orders/${orderId}/material-cost`:
        return route.fulfill(
          cost
            ? { json: { sales_order_id: orderId, ...cost } }
            : { status: 503, json: {} },
        );
      case `/v1/sales/quotations/${quotationId}/calculation`:
        return route.fulfill({ json: calculation });
      default:
        return undefined;
    }
  });
  await page.evaluate((target) => {
    history.pushState(null, '', target);
    dispatchEvent(new PopStateEvent('popstate'));
  }, `/sales/orders/${orderId}?tenant=${scope.tenant_id}&organization=${scope.organization_id}`);
  await expect(
    page.getByRole('heading', { name: 'SO-00000002' }).first(),
  ).toBeVisible();
  return {
    asked,
    section: page.getByRole('region', { name: 'Material used' }),
  };
}

test('fixture: an order shows what its material has cost next to the calculation', async ({
  page,
  baseURL,
}) => {
  const { section } = await openOrder(page, baseURL, grants, {
    parts: [bought],
    total: eur('62.50'),
  });
  const row = section.getByRole('row', { name: /Linear module/ });
  await expect(row).toContainText('2 EA');
  await expect(row).toContainText('EUR 31.25');
  await expect(row).toContainText('PO-00000007');
  await expect(section.getByRole('definition').first()).toHaveText('EUR 62.50');
  await expect(
    section.getByRole('link', { name: 'EUR 58.40' }),
  ).toHaveAttribute('href', new RegExp(`/sales/calculations/${quotationId}`));
});

test('fixture: a part without a price leaves the order without a material total', async ({
  page,
  baseURL,
}) => {
  const { section } = await openOrder(page, baseURL, grants, {
    parts: [bought, unpriced],
  });
  await expect(section.getByRole('row', { name: /Screw/ })).toContainText(
    'No price',
  );
  await expect(section).toContainText('There is no total');
  await expect(section).not.toContainText('Cost so far');
});

test('fixture: the material cost stays away while nothing was used', async ({
  page,
  baseURL,
}) => {
  const path = `/v1/procurement/sales-orders/${orderId}/material-cost`;
  const { asked, section } = await openOrder(page, baseURL, grants, {
    parts: [],
  });
  await expect.poll(() => asked).toContain(path);
  await expect(section).toBeHidden();
  expect(asked).not.toContain(
    `/v1/sales/quotations/${quotationId}/calculation`,
  );
});

test('fixture: without the right to see purchase prices the material cost is not read', async ({
  page,
  baseURL,
}) => {
  const { asked, section } = await openOrder(
    page,
    baseURL,
    grants.filter((grant) => grant !== 'master-data.purchase-price.read'),
    { parts: [bought], total: eur('62.50') },
  );
  await expect(section).toBeHidden();
  expect(asked.filter((path) => path.endsWith('/material-cost'))).toEqual([]);
});

test('fixture: a material cost that cannot be read says so', async ({
  page,
  baseURL,
}) => {
  const { section } = await openOrder(page, baseURL, grants, null);
  await expect(section).toContainText('could not be read');
});
