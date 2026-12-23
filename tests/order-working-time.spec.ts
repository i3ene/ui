import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { openFixtureWorkspace, scope } from './support/fixture';

// Working time on the lines of an order (core#730). Synthetic data only.
const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const orderId = id(5401);
const machine = id(5402);
const commissioning = id(5403);
const eur = (amount: string) => ({ amount, currency: 'EUR' });
const line = (lineId: string, sku: string, name: string, unit: string) => ({
  id: lineId,
  sku,
  name,
  quantity: { value: '8', unit },
  unit_price: { ...eur('100'), per: { value: '1', unit } },
  net: eur('800.00'),
});
const order = (lines: object[]) => ({
  id: orderId,
  status: 'confirmed',
  revision: 2,
  customer: {
    id: id(5404),
    revision: 1,
    name: 'Atlas GmbH',
    code: 'CUS-ATLAS',
    profile: {},
  },
  currency: 'EUR',
  lines,
  subtotal: eur('800.00'),
  total: eur('800.00'),
});
const goods = line(machine, 'NM-1000', 'Linear module', 'EA');
const service = line(commissioning, 'SRV-1', 'Commissioning', 'H');
const reader = ['sales.order.read'];
const worker = [...reader, 'sales.order.service-done'];
const hours = (value: string) => ({ value, unit: 'H' });

interface Work {
  id: string;
  line_id: string;
  hours: { value: string };
  worked_on: string;
  note?: string;
}

/** Sales as far as this page needs it: it keeps the entries and adds up. */
async function openOrder(
  page: Page,
  baseURL: string | undefined,
  permissions: string[],
  lines: object[] = [goods, service],
  lost = 0,
) {
  const items: (Work & object)[] = [];
  const posts: Work[] = [];
  const reads: string[] = [];
  const path = `/v1/sales/orders/${orderId}/working-time`;
  await openFixtureWorkspace(page, baseURL, permissions, (route, url) => {
    const method = route.request().method();
    if (method === 'GET' && url.pathname === '/v1/sales/order-directory')
      return route.fulfill({
        json: {
          items: [{ order_number: 'SO-00000002', order: order(lines) }],
          next_after: null,
        },
      });
    if (method === 'GET' && url.pathname === path) {
      reads.push(url.pathname);
      const sum = (rows: Work[]) =>
        hours(String(rows.reduce((all, row) => all + +row.hours.value, 0)));
      return route.fulfill({
        json: {
          total: sum(items),
          lines: [...new Set(items.map((item) => item.line_id))].map((of) => ({
            line_id: of,
            hours: sum(items.filter((item) => item.line_id === of)),
          })),
          items,
        },
      });
    }
    if (method === 'POST' && url.pathname === path) {
      const work = route.request().postDataJSON() as Work;
      posts.push(work);
      const entry = {
        ...work,
        worked_by: id(5405),
        worked_by_name: 'Mara Lind',
        recorded_at: '2026-12-23T09:00:00Z',
      };
      if (!items.some((item) => item.id === work.id)) items.unshift(entry);
      return posts.length <= lost
        ? route.abort()
        : route.fulfill({ status: 201, json: entry });
    }
    if (method === 'DELETE' && url.pathname.startsWith(`${path}/`)) {
      const gone = url.pathname.split('/').pop();
      items.splice(
        items.findIndex((item) => item.id === gone),
        1,
      );
      return route.fulfill({ status: 204 });
    }
    return undefined;
  });
  await page.evaluate((target) => {
    history.pushState(null, '', target);
    dispatchEvent(new PopStateEvent('popstate'));
  }, `/sales/orders/${orderId}?tenant=${scope.tenant_id}&organization=${scope.organization_id}`);
  await expect(
    page.getByRole('heading', { name: 'SO-00000002' }).first(),
  ).toBeVisible();
  return {
    posts,
    reads,
    section: page.getByRole('region', { name: 'Working time', exact: true }),
    dialog: page.getByRole('dialog', { name: 'Record time' }),
  };
}

test('fixture: a person records their hours on a service and takes a wrong entry back', async ({
  page,
  baseURL,
}) => {
  const { posts, section, dialog } = await openOrder(page, baseURL, worker);
  await expect(section).toContainText('No working time recorded yet.');
  await section.getByRole('button', { name: 'Record time' }).click();
  // The service is chosen, the day is today.
  await expect(dialog.getByLabel('Order line')).toHaveValue(commissioning);
  await dialog.getByLabel('Hours').fill('25');
  await dialog.getByRole('button', { name: 'Save time' }).click();
  await expect(dialog).toContainText('at most 24');
  expect(posts).toEqual([]);
  const { violations } = await new AxeBuilder({ page })
    .include('[role=dialog]')
    .analyze();
  expect(violations).toEqual([]);

  await dialog.getByLabel('Hours').fill('2.5');
  await dialog.getByLabel('Note').fill('First run');
  await dialog.getByRole('button', { name: 'Save time' }).click();
  await expect(dialog).toBeHidden();
  const row = section.getByRole('row', { name: /First run/ });
  await expect(row).toContainText('Commissioning');
  await expect(row).toContainText('Mara Lind');
  await expect(section.getByRole('definition')).toHaveText('2.5 h of 8 h sold');
  expect(posts).toEqual([
    {
      id: expect.any(String),
      line_id: commissioning,
      hours: hours('2.5'),
      worked_on: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      note: 'First run',
    },
  ]);

  await row.getByRole('button', { name: /^Remove/ }).click();
  const confirm = page.getByRole('dialog', { name: 'Remove this entry?' });
  await expect(confirm).toContainText('2.5 h');
  await confirm.getByRole('button', { name: 'Remove' }).click();
  await expect(section).toContainText('No working time recorded yet.');
});

test('fixture: a lost answer is repeated as the same entry', async ({
  page,
  baseURL,
}) => {
  const { posts, section, dialog } = await openOrder(
    page,
    baseURL,
    worker,
    [goods, service],
    1,
  );
  await section.getByRole('button', { name: 'Record time' }).click();
  await dialog.getByLabel('Order line').selectOption('Linear module');
  await dialog.getByLabel('Hours').fill('1');
  await dialog.getByRole('button', { name: 'Save time' }).click();
  await expect(dialog).toContainText('the entry is not saved twice');
  await dialog.getByRole('button', { name: 'Save time' }).click();
  await expect(dialog).toBeHidden();
  expect(posts).toHaveLength(2);
  expect(posts[1]).toEqual(posts[0]);
  expect(posts[0]).toMatchObject({ line_id: machine, hours: hours('1') });
  await expect(section.getByRole('definition')).toHaveText('1 h');
});

test('fixture: who may only read orders sees the working time without recording it', async ({
  page,
  baseURL,
}) => {
  const { section } = await openOrder(page, baseURL, reader);
  await expect(section).toContainText('No working time recorded yet.');
  await expect(section.getByRole('button')).toHaveCount(0);
});

test('fixture: an order of traded goods only shows nothing about working time', async ({
  page,
  baseURL,
}) => {
  const { reads, section } = await openOrder(page, baseURL, worker, [goods]);
  await expect(section).toBeHidden();
  expect(reads).toEqual([]);
});
