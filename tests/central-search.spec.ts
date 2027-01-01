import { expect, test } from '@playwright/test';
import { createSupplierInvoiceScenario } from '../scripts/mock/supplier-invoices.mjs';
import { openFixtureWorkspace, scope } from './support/fixture';
import {
  closeWorkspaceSearch,
  openWorkspaceSearch,
  searchPage,
  workspaceSearchDialog,
} from './support/workspace-search';
import { openWorkspaceHome } from './support/workspace-preferences';

// The central search must keep each page's own link rules: pages that accept
// only their scope keep the search in memory instead of adding `q`.
const scopeQuery = `tenant=${scope.tenant_id}&organization=${scope.organization_id}`;
const denied = 'This link belongs to a company where you may not open this.';
const orderId = '00000002-0000-4000-8000-000000000001';
const lineId = '00000003-0000-4000-8000-000000000001';
const number = 'PO-00000001';
const eur = (amount: string) => ({ amount, currency: 'EUR' });
const ea = (value: string) => ({ value, unit: 'EA' });
const purchaseOrder = {
  purchase_order_id: orderId,
  purchase_order_number: number,
  sales_order_id: null,
  revision: 2,
  state: 'issued',
  supplier: {
    id: '00000004-0000-4000-8000-000000000001',
    code: 'FIX-SUP',
    name: 'Reference Supplier',
  },
  currency: 'EUR',
  total: eur('8.00'),
  expected_date: '2026-12-20',
  due_date: '2026-12-20',
  due_date_source: 'expected',
  overdue: false,
  lines: [
    {
      line_id: lineId,
      sku: 'FIX-A',
      product_revision: 'A',
      name: 'Fixture part',
      quantity: ea('4'),
      unit_price: { ...eur('2.00'), per: ea('1') },
      net: eur('8.00'),
      lead_time_days: 7,
    },
  ],
  created_at: '2026-12-10T09:00:00Z',
  issued_at: '2026-12-10T09:46:40Z',
  issued_by: '00000004-0000-4000-8000-000000000009',
  issued_by_name: 'Alex Example',
  cancellation: null,
};
const warehouse = {
  id: '49e7372b-0b8d-4363-b610-99ce38348825',
  code: 'A-MAIN',
  name: 'Main store',
  active: true,
  revision: 1,
  linked_existing: true,
};
// The only warehouse would open at once; the overview needs two.
const secondWarehouse = {
  ...warehouse,
  id: '5b1f0a52-6f0e-4c1c-9d53-1d1a7f6a4c11',
  code: 'B-SIDE',
  name: 'Side store',
};

test('fixture: repeated directory visits and verified records are suggested once, and reset keeps recent records', async ({
  page,
  baseURL,
}) => {
  const unexpected = await openFixtureWorkspace(
    page,
    baseURL,
    ['procurement.purchase-order.read'],
    (route, url) => {
      if (route.request().method() !== 'GET') return undefined;
      if (url.pathname.startsWith('/v1/procurement/order-purchase-orders'))
        return url.pathname.includes('/by-number/')
          ? route.fulfill({ json: purchaseOrder })
          : route.fulfill({
              json: { items: [purchaseOrder], next_cursor: null },
            });
      return undefined;
    },
  );
  const nav = page.getByRole('navigation', { name: 'Modules' });
  const main = page.getByRole('main');
  const dialog = workspaceSearchDialog(page);
  const frequent = dialog.getByRole('group', { name: 'Frequently used' });
  for (let visit = 1; visit <= 2; visit++) {
    await nav
      .getByRole('link', { name: 'Purchase orders', exact: true })
      .click();
    await main.getByRole('link', { name: number }).click();
    await expect(main.getByRole('heading', { name: number })).toBeVisible();
    await nav.getByRole('link', { name: 'Workspace', exact: true }).click();
    await openWorkspaceSearch(page);
    if (visit === 1) {
      await expect(frequent).toHaveCount(0);
      await closeWorkspaceSearch(page);
    }
  }
  await expect(frequent.getByRole('option')).toHaveCount(2);
  await expect(frequent).toContainText(number);
  await expect(
    dialog.getByRole('option').filter({ hasText: number }),
  ).toHaveCount(1);
  const saved = () =>
    page.evaluate(() =>
      Object.keys(localStorage)
        .filter((key) => key.startsWith('nabs.search.'))
        .map((key) => localStorage.getItem(key)),
    );
  expect(await saved()).toEqual(['["purchase-orders","purchase-orders"]']);
  await dialog
    .getByRole('button', { name: 'Reset frequently used suggestions' })
    .press('Enter');
  await expect(frequent).toHaveCount(0);
  await expect(dialog.getByRole('combobox')).toBeFocused();
  await expect(
    dialog.getByRole('group', { name: 'Recently opened' }),
  ).toContainText(number);
  expect(await saved()).toEqual(['[]']);
  expect(unexpected).toEqual([]);
});

test('fixture: stored preferences cannot suggest a denied area or an arbitrary route', async ({
  page,
  baseURL,
}) => {
  await page.addInitScript(({ tenant_id, organization_id }) => {
    const key = `nabs.search.areas.${tenant_id}.${organization_id}.b068aac8-d2e9-4eba-bd35-d0fbadc70d34`;
    localStorage.setItem(
      key,
      JSON.stringify([
        'products',
        'products',
        '/other',
        '/other',
        'warehouse',
        'warehouse',
      ]),
    );
  }, scope);
  const unexpected = await openFixtureWorkspace(
    page,
    baseURL,
    ['inventory.warehouse.read'],
    (route, url) =>
      url.pathname === '/v1/inventory/warehouses'
        ? route.fulfill({
            json: { rows: [warehouse, secondWarehouse], next_after: null },
          })
        : undefined,
  );
  const input = await openWorkspaceSearch(page);
  const options = workspaceSearchDialog(page)
    .getByRole('group', { name: 'Frequently used' })
    .getByRole('option');
  await expect(options).toHaveCount(1);
  await expect(options).toHaveAccessibleName(/^Warehouse overview/);
  await input.press('ArrowDown');
  await input.press('Enter');
  await expect(page.getByText(warehouse.name).first()).toBeVisible();
  expect(unexpected).toEqual([]);
});

test('fixture: searching purchase orders from the header keeps the scoped link; an order number opens the order', async ({
  page,
  baseURL,
}) => {
  const reads: Record<string, string>[] = [];
  const unexpected = await openFixtureWorkspace(
    page,
    baseURL,
    ['procurement.purchase-order.read'],
    async (route, url) => {
      if (route.request().method() !== 'GET') return undefined;
      if (url.pathname.includes('/order-purchase-orders/by-number/'))
        return route.fulfill({ json: purchaseOrder });
      if (url.pathname !== '/v1/procurement/order-purchase-orders')
        return undefined;
      const query = Object.fromEntries(url.searchParams);
      reads.push(query);
      const match = !query['sku'] || query['sku'] === 'FIX-A';
      return route.fulfill({
        json: { items: match ? [purchaseOrder] : [], next_cursor: null },
      });
    },
  );
  await page
    .getByRole('navigation', { name: 'Modules' })
    .getByRole('link', { name: 'Purchase orders' })
    .click();
  await expect(page.getByRole('link', { name: number })).toBeVisible();

  await expect(
    page.getByRole('button', { name: 'Search purchase orders' }),
  ).toBeVisible();
  let goal = await openWorkspaceSearch(page);
  await goal.fill('fix-a');
  await goal.press('Enter');
  await expect
    .poll(() => reads.at(-1))
    .toEqual(expect.objectContaining({ sku: 'FIX-A' }));
  await expect(page).not.toHaveURL(/[?&]q=/);
  await expect(page.getByText(denied)).toHaveCount(0);
  await expect(page.getByRole('link', { name: number })).toBeVisible();

  // The exact number is a goal, not a page filter, and opens the order.
  goal = await openWorkspaceSearch(page);
  await goal.fill(number);
  await goal.press('Enter');
  await expect(page).toHaveURL(`/purchase-orders/${number}?${scopeQuery}`);
  await expect(page.getByRole('heading', { name: number })).toBeVisible();

  // The German goal reaches the same directory.
  goal = await openWorkspaceSearch(page);
  await goal.fill('Bestellungen finden');
  await goal.press('Enter');
  await expect(page).toHaveURL(`/purchase-orders?${scopeQuery}`);
  expect(unexpected).toEqual([]);
});

test('fixture: a delivery note number opens the order it was shipped for', async ({
  page,
  baseURL,
}) => {
  const asked: string[] = [];
  await openFixtureWorkspace(
    page,
    baseURL,
    ['sales.order.read'],
    (route, url) => {
      const note = url.searchParams.get('delivery_note_number');
      if (url.pathname !== '/v1/sales/order-directory' || !note)
        return undefined;
      asked.push(note);
      return route.fulfill({
        json: {
          items: [
            {
              order_number:
                note === 'DN-00000008' ? 'SO-00000013' : 'SO-00000012',
              order: {
                id: '7c1e2d3f-4a5b-4c6d-8e7f-9a0b1c2d3e50',
                customer: { name: 'Synthetic Bakery' },
              },
            },
          ],
          next_after: null,
        },
      });
    },
  );
  let goal = await openWorkspaceSearch(page);
  await goal.fill('dn-7');
  const hit = workspaceSearchDialog(page)
    .getByRole('group', { name: 'Delivery notes' })
    .getByRole('option');
  await expect(hit).toContainText('DN-00000007');
  await expect(hit).toContainText('SO-00000012 · Synthetic Bakery');
  expect(asked).toEqual(['DN-00000007']);
  // The only record of this number opens without choosing it first.
  await goal.press('Enter');
  await expect(page).toHaveURL(/\/sales\/orders\/SO-00000012/);
  // A scanner sends Enter before any suggestion is there.
  goal = await openWorkspaceSearch(page);
  await goal.fill('DN-00000008');
  await goal.press('Enter');
  await expect(page).toHaveURL(/\/sales\/orders\/SO-00000013/);
});

test("fixture: the customer's own order number opens the order", async ({
  page,
  baseURL,
}) => {
  const asked: string[] = [];
  await openFixtureWorkspace(
    page,
    baseURL,
    ['sales.order.read'],
    (route, url) => {
      if (url.pathname !== '/v1/sales/order-directory/combined')
        return undefined;
      const reference = url.searchParams.get('customer_reference');
      if (reference) asked.push(reference);
      return route.fulfill({
        json: {
          items:
            reference && 'BE-4500012345' === reference.toUpperCase()
              ? [
                  {
                    kind: 'legacy',
                    order_number: 'SO-00000012',
                    late: false,
                    order: {
                      id: '7c1e2d3f-4a5b-4c6d-8e7f-9a0b1c2d3e50',
                      status: 'confirmed',
                      revision: 2,
                      created_at: '2026-12-20T09:00:00Z',
                      customer_reference: 'BE-4500012345',
                      customer: {
                        id: '7c1e2d3f-4a5b-4c6d-8e7f-9a0b1c2d3e51',
                        code: 'BAKERY',
                        name: 'Synthetic Bakery',
                      },
                      currency: 'EUR',
                      total: { amount: '22.00', currency: 'EUR' },
                      lines: [
                        {
                          id: '7c1e2d3f-4a5b-4c6d-8e7f-9a0b1c2d3e52',
                          sku: 'BOOK-1',
                          name: 'Synthetic novel',
                          quantity: { value: '1', unit: 'EA' },
                          unit_price: {
                            amount: '22',
                            currency: 'EUR',
                            per: { value: '1', unit: 'EA' },
                          },
                          net: { amount: '22.00', currency: 'EUR' },
                        },
                      ],
                    },
                  },
                ]
              : [],
          next_after: null,
        },
      });
    },
  );
  let goal = await openWorkspaceSearch(page);
  await goal.fill('be-4500012345');
  const hit = workspaceSearchDialog(page)
    .getByRole('group', { name: 'Sales orders' })
    .getByRole('option');
  await expect(hit).toContainText('SO-00000012');
  await expect(hit).toContainText('BE-4500012345 · Synthetic Bakery');
  await goal.press('Enter');
  await expect(page).toHaveURL(/\/sales\/orders\/SO-00000012/);
  // A word without a digit is no order number.
  goal = await openWorkspaceSearch(page);
  await goal.fill('bakery');
  await expect(hit).toHaveCount(0);
  await page.waitForTimeout(400);
  expect(asked).toEqual(['be-4500012345']);
});

test("fixture: a supplier's own number opens the purchase order or the invoice", async ({
  page,
  baseURL,
}) => {
  const invoices = createSupplierInvoiceScenario(
    '2026-12-20',
    { id: purchaseOrder.supplier.id, code: 'SUP', name: 'Synthetic Supplier' },
    { name: 'End plate', sku: 'FIX-A' },
    { actor_id: purchaseOrder.supplier.id, display_name: 'Sam Example' },
  );
  const list = '/v1/procurement/supplier-invoices';
  const received = invoices.handle('GET', list, new URLSearchParams()).json as {
    items: { id: string; invoice: { number: string } }[];
  };
  const invoice = received.items[0];
  await openFixtureWorkspace(
    page,
    baseURL,
    ['procurement.purchase-order.read', 'procurement.supplier-invoice.read'],
    (route, url) => {
      if (url.pathname === '/v1/procurement/order-purchase-orders')
        return route.fulfill({
          json: {
            items:
              url.searchParams.get('supplier_reference') === 'ab-7781'
                ? [
                    {
                      ...purchaseOrder,
                      confirmation: {
                        delivery_date: '2027-01-12',
                        supplier_reference: 'AB-7781',
                        lines: [],
                        confirmed_at: '2026-12-17T09:00:00Z',
                      },
                    },
                  ]
                : [],
            next_cursor: null,
          },
        });
      if (url.pathname.startsWith(`${list}/by-number/`))
        return url.pathname.endsWith(`/${invoice?.invoice.number}`)
          ? route.fulfill({ json: invoice })
          : route.fulfill({ status: 404 });
      return undefined;
    },
  );
  const goal = await openWorkspaceSearch(page);
  const dialog = workspaceSearchDialog(page);
  await goal.fill('ab-7781');
  const order = dialog
    .getByRole('group', { name: 'Purchase orders' })
    .getByRole('option', { name: /AB-7781/ });
  await expect(order).toContainText(number);
  await goal.fill(invoice?.invoice.number ?? '');
  await expect(
    dialog
      .getByRole('group', { name: 'Supplier invoices' })
      .getByRole('option'),
  ).toContainText(invoice?.invoice.number ?? '-');
  await expect(order).toHaveCount(0);
  await goal.press('Enter');
  await expect(page).toHaveURL(
    new RegExp(`/purchasing/supplier-invoices/${invoice?.id}`),
  );
});

test('fixture: searching warehouses by name from the header keeps the scoped link', async ({
  page,
  baseURL,
}) => {
  const unexpected = await openFixtureWorkspace(
    page,
    baseURL,
    ['inventory.warehouse.read'],
    async (route, url) => {
      if (
        `${route.request().method()} ${url.pathname}` !==
        'GET /v1/inventory/warehouses'
      )
        return undefined;
      return route.fulfill({
        json: { rows: [warehouse, secondWarehouse], next_after: null },
      });
    },
  );
  await page
    .getByRole('navigation', { name: 'Modules' })
    .getByRole('link', { name: 'Warehouses' })
    .click();
  await expect(page.getByText(warehouse.name).first()).toBeVisible();
  await searchPage(page, 'Main');
  await expect(page).not.toHaveURL(/[?&]q=/);
  await expect(page.getByText(denied)).toHaveCount(0);
  await expect(page.getByText(warehouse.name).first()).toBeVisible();
  await searchPage(page, 'main');
  const input = await openWorkspaceSearch(page);
  await input.fill('');
  const frequent = workspaceSearchDialog(page).getByRole('group', {
    name: 'Frequently used',
  });
  await expect(frequent.getByRole('option')).toHaveCount(1);
  await expect(frequent).toContainText('main');
  await input.press('ArrowDown');
  await input.press('Enter');
  await expect(input).toHaveValue('main');
  await expect(input).toBeFocused();
  await closeWorkspaceSearch(page);
  await openWorkspaceHome(page);
  await expect(page.locator('.search-home-input')).toBeVisible();
  await openWorkspaceSearch(page);
  await expect(frequent).toHaveCount(0);
  expect(unexpected).toEqual([]);
});

test('fixture: words typed while the next page loads stay in the search', async ({
  page,
  baseURL,
}) => {
  await openFixtureWorkspace(
    page,
    baseURL,
    ['inventory.warehouse.read'],
    (route, url) =>
      url.pathname === '/v1/inventory/warehouses'
        ? route.fulfill({
            json: { rows: [warehouse, secondWarehouse], next_after: null },
          })
        : undefined,
  );
  // The code of the next page takes its time.
  let load: () => void = () => undefined;
  const loaded = new Promise<void>((resolve) => (load = resolve));
  await page.route(/\.js(\?|$)/, async (route) => {
    await loaded;
    await route.fallback();
  });
  await page
    .getByRole('navigation', { name: 'Modules' })
    .getByRole('link', { name: 'Warehouses' })
    .click();
  const goal = await openWorkspaceSearch(page);
  await goal.fill('Main');
  load();
  await expect(page).toHaveURL(/\/warehouses/);
  await expect(page.getByText(warehouse.name).first()).toBeAttached();
  await expect(goal).toHaveValue('Main');
  await expect(goal).toBeFocused();
});

test('fixture: a reference finds the received mail that names it', async ({
  page,
  baseURL,
}) => {
  const mailId = '00000007-0000-4000-8000-000000000001';
  const queries: unknown[] = [];
  const unexpected = await openFixtureWorkspace(
    page,
    baseURL,
    ['documents.mail.read', 'documents.version.read'],
    async (route, url) => {
      if (
        `${route.request().method()} ${url.pathname}` !==
        'POST /v1/documents/search'
      )
        return undefined;
      queries.push(route.request().postDataJSON());
      return route.fulfill({
        json: {
          passages: [],
          incomplete: false,
          mails: [
            {
              mail_id: mailId,
              subject: 'Anfrage SIM-663AD5F5',
              from: 'buyer@example.test',
              received_at: '2026-12-20T08:20:00Z',
              file_name: 'request.pdf',
              snippet: 'SIM-663AD5F5: 2 × MCH-1001',
            },
          ],
        },
      });
    },
  );
  const goal = await openWorkspaceSearch(page);
  await goal.fill('SIM-663AD5F5');
  const mails = workspaceSearchDialog(page).getByRole('group', {
    name: 'Mails',
  });
  await expect(mails.getByRole('option')).toHaveCount(1);
  await expect(mails.getByRole('option')).toContainText('Anfrage SIM-663AD5F5');
  await expect(mails.getByRole('option')).toContainText('buyer@example.test');
  await mails.getByRole('option').click();
  await expect(page).toHaveURL(`/documents/mail/${mailId}?${scopeQuery}`);
  expect(queries).toEqual([{ query: 'SIM-663AD5F5', limit: 5 }]);
  expect(unexpected).toEqual([]);
});

test('fixture: a page of the menu is found by its name and by other words for it', async ({
  page,
  baseURL,
}) => {
  await openFixtureWorkspace(
    page,
    baseURL,
    ['inventory.stock-correction.read', 'inventory.stock-correction.write'],
    () => undefined,
  );
  await openWorkspaceHome(page);
  const search = await openWorkspaceSearch(page);
  await search.fill('opening stock');
  await workspaceSearchDialog(page)
    .getByRole('option', { name: /^Import/ })
    .click();
  await expect(page).toHaveURL(/\/stock\/import/);
  await expect(
    page.getByRole('heading', { name: 'Import', level: 1 }),
  ).toBeVisible();
});

test('fixture: more articles than fit lead to the full article search', async ({
  page,
  baseURL,
}) => {
  const items = Array.from({ length: 5 }, (_, n) => ({
    id: `00000000-0000-4000-8000-00000000000${n + 1}`,
    sku: `MOTOR-${n + 1}`,
    name: `Motor ${n + 1}`,
    revision: 1,
    management: { lifecycle: 'active', preferred: false },
  }));
  await openFixtureWorkspace(
    page,
    baseURL,
    ['master-data.article.read'],
    (route, url) =>
      url.pathname === '/v1/articles:catalog'
        ? route.fulfill({
            json: { items, next_after: null, truncated: false },
          })
        : undefined,
  );
  const goal = await openWorkspaceSearch(page);
  await goal.fill('motor');
  const articles = workspaceSearchDialog(page).getByRole('group', {
    name: 'Articles',
  });
  await expect(articles.getByRole('option')).toHaveCount(5);
  await articles
    .getByRole('option', { name: 'Show all articles for “motor”' })
    .click();
  await expect(page.getByRole('main')).toContainText('MOTOR-5');
  await expect(page).toHaveURL(/q=motor&type=articles$/);
});
