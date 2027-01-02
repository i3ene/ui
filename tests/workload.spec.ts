import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { workloadScenario } from '../scripts/mock/workload.mjs';
import { workingTime } from '../scripts/mock/working-time.mjs';
import { openFixtureWorkspace } from './support/fixture';

const now = new Date('2026-12-16T09:00:00Z');
const read = 'manufacturing.workload.read';
const write = 'manufacturing.workload.write';
const report = 'manufacturing.workload.report';
const setUp = 'manufacturing.settings.write';
const orderLine = '00000000-0000-4000-8000-000000000921';

async function open(
  page: Page,
  origin: string | undefined,
  permissions: string[],
  more: (path: string) => object | undefined = () => undefined,
  shifts = false,
) {
  await page.clock.install({ time: now });
  const plan = workloadScenario([], now.getTime());
  if (shifts) plan.inShifts();
  const company = workingTime(
    plan.jobs().map(({ id, number }) => ({
      kind: 'sales_order',
      id,
      number,
      label: '',
    })),
    null,
    plan.jobs,
  );
  await openFixtureWorkspace(page, origin, permissions, (route, url) => {
    const request = route.request();
    const body = request.postDataJSON() as unknown;
    const grant = { permissions };
    const answer =
      plan.handle(request.method(), url.pathname, body, grant) ??
      (/^\/v1\/(registry\/functions$|workspace\/(working-time|order-checks))/.test(
        url.pathname,
      )
        ? company.handle(
            request.method(),
            url.pathname,
            url.searchParams,
            body,
            grant,
          )
        : null);
    const other = more(url.pathname);
    return answer
      ? route.fulfill({ status: answer.status, json: answer.json })
      : other && route.fulfill({ json: other });
  });
  await page.getByRole('link', { name: 'Manufacturing', exact: true }).click();
  await page.getByRole('link', { name: 'Workload', exact: true }).click();
  await expect(page.getByRole('table').first()).toBeVisible();
  return { plan, company };
}

test('fixture: the week that is too full names its orders, and a step is reported as done', async ({
  page,
  baseURL,
}) => {
  await open(page, baseURL, [read, write, 'sales.order.read']);
  const full = page.getByRole('button', {
    name: '5-axis milling, week 52: 137% planned',
  });
  await full.click();
  const week = page.getByRole('region', { name: /5-axis milling · Week 52/ });
  await expect(week).toContainText('52 of 38 h planned');
  await expect(week).toContainText('SO-00000021');
  await expect(week).toContainText('Not done in time');
  expect(
    (await new AxeBuilder({ page }).include('main').analyze()).violations,
  ).toEqual([]);

  // Nobody without the right sets up machine groups.
  await expect(
    page.getByRole('button', { name: 'Machine group', exact: true }),
  ).toHaveCount(0);

  const steps = page.getByRole('button', {
    name: 'Show the steps of SO-00000021',
  });
  await steps.click();
  await page
    .getByRole('button', { name: 'Report as done: 5-axis milling' })
    .click();
  await expect(
    page.getByRole('button', { name: '5-axis milling, week 52: 37% planned' }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Done: undo “5-axis milling”' })
    .click();
  await expect(full).toBeVisible();
  await week.getByRole('link', { name: 'SO-00000021' }).click();
  await expect(page).toHaveURL(/#work-steps$/);
});

test('fixture: whoever may only report leaves the plan as it is', async ({
  page,
  baseURL,
}) => {
  await open(page, baseURL, [read, report]);
  await page
    .getByRole('button', { name: 'Show the steps of SO-00000021' })
    .click();
  await expect(page.getByRole('button', { name: 'Edit steps' })).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Report as done: 5-axis milling' })
    .click();
  await expect(
    page.getByRole('button', { name: 'Done: undo “5-axis milling”' }),
  ).toBeVisible();
});

test('fixture: the order file shows its new status when a step is reported', async ({
  page,
  baseURL,
}) => {
  const number = 'SO-00000021';
  const customer = { id: orderLine, code: 'K-1', name: 'Synthetic Customer' };
  let ends = '2027-02-16';
  let id = '';
  const { plan } = await open(
    page,
    baseURL,
    [read, write, 'sales.order.read'],
    (path) => {
      const record = { kind: 'sales-order', id, number };
      if (path === `/v1/sales/orders/${id}/file`)
        return { record, entries: [], links: [], incomplete: [] };
      if (path === '/v1/sales/order-directory')
        return {
          items: [
            {
              order_number: number,
              order: {
                id,
                revision: 2,
                status: 'confirmed',
                currency: 'EUR',
                customer,
                lines: [
                  {
                    id: orderLine,
                    sku: 'LA-800',
                    name: 'Linear axis',
                    quantity: { value: '1', unit: 'EA' },
                    unit_price: {
                      amount: '100',
                      currency: 'EUR',
                      per: { value: '1', unit: 'EA' },
                    },
                    net: { amount: '100.00', currency: 'EUR' },
                  },
                ],
                total: { amount: '100.00', currency: 'EUR' },
              },
            },
          ],
          next_after: null,
        };
      if (path === `/v1/sales/stage/sales-order/${id}`)
        return {
          stages: [{ id: 'production', key: 'x', text: 'Production' }],
          item: {
            record,
            title: customer.name,
            stage: 'production',
            severity: 'at_risk',
            reasons: [
              {
                severity: 'at_risk',
                key: 'synthetic',
                params: {},
                text: `The work steps end on ${ends}`,
              },
            ],
            file: `/v1/sales/orders/${id}/file`,
          },
          incomplete: [],
        };
      return undefined;
    },
  );
  id = plan.jobs().find((job) => job.number === number)?.id ?? '';
  const search = new URL(page.url()).search;
  await page.evaluate((path) => {
    history.pushState(null, '', path);
    dispatchEvent(new PopStateEvent('popstate'));
  }, `/sales/orders/${id}/file${search}#work-steps`);
  const main = page.getByRole('main');
  await expect(main).toContainText('The work steps end on 2027-02-16');
  ends = '2027-01-28';
  await main
    .getByRole('button', { name: /^Report as done: .*$/ })
    .first()
    .click();
  await expect(main).toContainText('The work steps end on 2027-01-28');
});

test('fixture: full weeks, empty weeks and finished pieces are told as they are', async ({
  page,
  baseURL,
}) => {
  const { plan } = await open(page, baseURL, [
    read,
    write,
    'manufacturing.assembly-order.read',
  ]);
  const top = page.getByRole('group', { name: 'Too full:' });
  await expect(top).toContainText('5-axis milling');
  await top
    .getByRole('button', { name: '5-axis milling · Week 52', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: /5-axis milling · Week 52/ }),
  ).toBeFocused();
  // A week without work is nothing to click on.
  await expect(
    page.getByRole('button', { name: /^Turning, week 52/ }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: /: \d+%, \d+% with quotations/ }),
  ).not.toHaveCount(0);
  // Parts from stock have nothing to plan.
  await expect(page.getByRole('main')).not.toContainText('SO-00000024');

  await page.getByRole('button', { name: /^Week too full \(/ }).click();
  await expect(page.getByRole('row', { name: 'SO-00000022' })).toContainText(
    'at the earliest',
  );
  await page.getByRole('button', { name: /^All \(/ }).click();
  await page
    .getByRole('button', { name: 'Show the steps of SO-00000025' })
    .click();
  const main = page.getByRole('main');
  await expect(main).toContainText('4 of 6');
  await expect(
    main.getByRole('link', { name: 'AO-00000001' }).first(),
  ).toBeVisible();
  if (process.env['SHOT'])
    await page.screenshot({
      path: `${process.env['SHOT']}steps.png`,
      fullPage: true,
    });
  await page.getByRole('button', { name: 'Edit steps' }).click();
  const box = page.getByRole('dialog', { name: 'Work steps' });
  await box.getByLabel('Finished with').selectOption({ index: 0 });
  await box.getByRole('button', { name: 'Save steps' }).click();
  await expect(box).toBeHidden();
  expect(
    plan.jobs().find(({ number }) => number === 'SO-00000025'),
  ).toBeTruthy();
});

test('fixture: steps from the calculation are to be checked and saved', async ({
  page,
  baseURL,
}) => {
  await open(page, baseURL, [read, write]);
  const hint = page.getByText('These steps come from the calculation.');
  await page
    .getByRole('button', { name: 'Show the steps of SO-00000025' })
    .click();
  await expect(hint).toBeVisible();
  await page.getByRole('button', { name: 'Edit steps' }).click();
  await page
    .getByRole('dialog', { name: 'Work steps' })
    .getByRole('button', { name: 'Save steps' })
    .click();
  await expect(hint).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Edit steps' })).toBeVisible();
});

test('fixture: an order without hours gets its steps', async ({
  page,
  baseURL,
}) => {
  const painting = 'Painting · Frame, covers, control cabinet and safety fence';
  const { plan } = await open(page, baseURL, [read, write]);
  await page.getByRole('button', { name: 'Without hours (1)' }).click();
  await page
    .getByRole('button', { name: 'Show the steps of SO-00000023' })
    .click();
  await page.getByRole('button', { name: 'Add steps' }).click();
  const box = page.getByRole('dialog', { name: 'Work steps' });
  await box.getByLabel('Work step', { exact: true }).fill('Assembly');
  await box.getByRole('button', { name: 'Save steps' }).click();
  await expect(box).toContainText('1 field still missing');
  await box.getByLabel('Hours').fill('1.255');
  await box.getByRole('button', { name: 'Save steps' }).click();
  await expect(box).toContainText(
    'Work step 1 · Hours: more than 0 hours with at most two decimals. Entered: 1.255.',
  );
  await expect(box.getByLabel('Hours')).toBeFocused();
  await box.getByLabel('Where').selectOption({ label: 'Assembly' });
  await box.getByLabel('Hours').fill('12.5');
  await box.getByRole('button', { name: 'Add step' }).click();
  await box.getByLabel('Work step', { exact: true }).nth(1).fill(painting);
  await box.getByLabel('Where').nth(1).selectOption({ label: 'Outside' });
  await box.getByLabel('Working days').fill('4');
  await box.getByRole('button', { name: 'Move up' }).nth(1).click();
  await box.getByRole('button', { name: 'Save steps' }).click();
  await expect(box).toBeHidden();
  expect(
    plan
      .jobs()
      .find(({ number }) => number === 'SO-00000023')
      ?.steps.map(({ title, hours, external_days }) => [
        title,
        hours,
        external_days,
      ]),
  ).toEqual([
    [painting, undefined, 4],
    ['Assembly', '12.5', undefined],
  ]);
  // The long name of the next step wraps instead of widening the table.
  await page.getByRole('button', { name: /^All \(/ }).click();
  const row = page.getByRole('row', { name: 'SO-00000023' }).first();
  await expect(row).toContainText(painting);
  expect(
    await row.evaluate((own) => {
      const box = own.closest('table')!.parentElement!;
      return box.scrollWidth - box.clientWidth;
    }),
  ).toBe(0);
});

test('fixture: a machine group is added with its hours and a holiday', async ({
  page,
  baseURL,
}) => {
  const { plan } = await open(page, baseURL, [read, setUp]);
  await page
    .getByRole('button', { name: 'Machine group', exact: true })
    .click();
  const box = page.getByRole('dialog', { name: 'New machine group' });
  await box.getByLabel('Name').fill('turning');
  await box.getByRole('button', { name: 'Save' }).click();
  await expect(box).toContainText('There is already a group with this name');
  await expect(box.getByLabel('Name')).toBeFocused();
  await box.getByLabel('Name').fill('Grinding');
  await box.getByLabel('Thu').fill('25');
  await box.getByRole('button', { name: 'Save' }).click();
  await expect(box).toContainText('Thu: 0–24');
  await expect(box.getByLabel('Thu')).toBeFocused();
  await box.getByLabel('Thu').fill('8');
  await box.getByLabel('How many').fill('2');
  await box.getByLabel('Fri').fill('6.5');
  await box.getByRole('button', { name: 'Add period' }).click();
  await box.getByLabel('From', { exact: true }).fill('2026-12-24');
  await box.getByLabel('Through', { exact: true }).fill('2027-01-01');
  await box.getByLabel('Reason').fill('Holidays');
  expect(
    (await new AxeBuilder({ page }).include('[role=dialog]').analyze())
      .violations,
  ).toEqual([]);
  await box.getByRole('button', { name: 'Save' }).click();
  await expect(box).toBeHidden();
  await expect(
    page.getByRole('button', { name: 'Edit Grinding' }),
  ).toBeVisible();
  expect(plan.plant().groups.at(-1)).toMatchObject({
    name: 'Grinding',
    machines: 2,
    hours: ['8', '8', '8', '8', '6.5', '0', '0'],
    exceptions: [
      {
        from: '2026-12-24',
        through: '2027-01-01',
        hours: '0',
        reason: 'Holidays',
      },
    ],
  });
});

test('fixture: a company switches the workload off and on', async ({
  page,
  baseURL,
}) => {
  const { company } = await open(page, baseURL, [
    read,
    'registry.functions.manage',
  ]);
  const menu = page.getByRole('navigation', { name: 'Modules' });
  await menu.getByRole('link', { name: 'Administration', exact: true }).click();
  await menu.getByRole('link', { name: 'Companies', exact: true }).click();
  const choice = page.getByRole('checkbox', {
    name: /^See the workload of production/,
  });
  await expect(choice).toBeChecked();
  await choice.click();
  await expect(page.getByRole('main')).toContainText('Saved.');
  expect(company.functions.workload).toBe(false);
  // Nothing else of production is open to this person.
  await expect(menu.getByRole('link', { name: 'Manufacturing' })).toHaveCount(
    0,
  );
});

test('fixture: the weeks can be seen as a chart, and the choice stays', async ({
  page,
  baseURL,
}) => {
  await open(page, baseURL, [read]);
  await page.getByRole('button', { name: 'Chart', exact: true }).click();
  await expect(page.getByText('Full week')).toBeVisible();
  const full = page.getByRole('button', {
    name: '5-axis milling, week 52: 137% planned',
  });
  await expect(full).toContainText('137%');
  if (process.env['SHOT'])
    await page.screenshot({
      path: `${process.env['SHOT']}chart.png`,
      fullPage: true,
    });
  await full.click();
  await expect(
    page.getByRole('region', { name: /5-axis milling · Week 52/ }),
  ).toContainText('52 of 38 h planned');
  expect(
    (await new AxeBuilder({ page }).include('main').analyze()).violations,
  ).toEqual([]);
  await open(page, baseURL, [read]);
  await expect(
    page.getByRole('button', { name: 'Chart', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
});

test('fixture: a step begins, on an earlier day too, and has a time per piece', async ({
  page,
  baseURL,
}) => {
  const { plan } = await open(page, baseURL, [read, write]);
  const steps = () =>
    plan.jobs().find(({ number }) => number === 'SO-00000022')?.steps ?? [];
  await page
    .getByRole('button', { name: 'Show the steps of SO-00000022' })
    .click();
  // Without another day it began today; a click on the day corrects it.
  await page.getByRole('button', { name: 'Start “5-axis milling”' }).click();
  const begun = page.getByRole('button', {
    name: /^Started .+ · 5-axis milling$/,
  });
  await begun.click();
  const day = page.getByRole('textbox', { name: 'Started on' });
  await expect(day).not.toHaveValue('');
  await day.fill('01/02/2030');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Choose today or an earlier day.')).toBeVisible();
  await day.fill('12/14/2026');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(begun).toContainText('14');
  expect(steps()[0]).toMatchObject({ begun: { day: '2026-12-14' } });
  if (process.env['SHOT'])
    await page.screenshot({
      path: `${process.env['SHOT']}begun.png`,
      fullPage: true,
    });
  // Work outside was sent away; a mistake is taken back.
  await page
    .getByRole('button', { name: /^Sent away .+ · Hardening by a supplier$/ })
    .click();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Send away “Hardening by a supplier”' }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Edit steps' }).click();
  const box = page.getByRole('dialog', { name: 'Work steps' });
  const milling = box.getByRole('group', { name: 'Work step 1' });
  // The hours of before are no minutes, and no days.
  await expect(milling.getByLabel('Hours')).not.toHaveValue('');
  await milling.getByLabel('Time per piece').click();
  await expect(milling.getByLabel('Min. per piece')).toHaveValue('');
  await milling.getByLabel('Min. per piece').fill('6');
  await milling.getByLabel('Where').selectOption('outside');
  await expect(milling.getByLabel('Working days')).toHaveValue('');
  await milling.getByLabel('Where').selectOption('5-axis milling');
  await milling.getByLabel('Min. per piece').fill('6');
  await milling.getByLabel('Set up once').fill('90');
  await expect(milling).toContainText('3.5 h for 20 pieces');
  if (process.env['SHOT'])
    await page.screenshot({ path: `${process.env['SHOT']}piece.png` });
  await milling.getByLabel('Set up once').fill('90.555');
  await box.getByRole('button', { name: 'Save steps' }).click();
  await expect(box).toContainText('Work step 1 · Set up once (min.): 0 to');
  await milling.getByLabel('Set up once').fill('90');
  await box.getByRole('button', { name: 'Save steps' }).click();
  await expect(box).toBeHidden();
  await expect(page.getByRole('main')).toContainText(
    '90 min. to set up · 20 × 6 min.',
  );
  expect(steps()[0]).toMatchObject({
    piece_minutes: '6',
    setup_minutes: '90',
    begun: { day: '2026-12-14' },
  });
});

test('fixture: hours are recorded on a step and stand beside the planned ones', async ({
  page,
  baseURL,
}) => {
  const time = 'registry.working-time.record';
  const { plan, company } = await open(page, baseURL, [read, report, time]);
  const { id, steps } = plan.jobs()[0];
  const subject = { kind: 'sales_order', id, number: 'SO-00000021', label: '' };
  company.book({ ...subject, step: steps[0] }, 0, 19 * 60);
  company.book(subject, 0, 30);
  await page
    .getByRole('button', { name: 'Show the steps of SO-00000021' })
    .click();
  const main = page.getByRole('main');
  // Turning took longer than planned; nobody said what the half hour was for.
  await expect(main).toContainText(/19:00 h worked of 18:00 h planned/);
  await expect(main).toContainText('Other hours on the order: 0:30 h');

  // Whoever works on a step has begun it.
  await main
    .getByRole('button', { name: 'I am working on this: 5-axis milling' })
    .click();
  const stop = main.getByRole('button', {
    name: /^Break or end of the day · 0:0/,
  });
  await expect(stop).toBeVisible();
  await expect(
    main.getByRole('button', { name: /^Started .* · 5-axis milling$/ }),
  ).toBeVisible();
  expect(
    (await new AxeBuilder({ page }).include('main').analyze()).violations,
  ).toEqual([]);
  await stop.click();
  await expect(stop).toHaveCount(0);
  await expect(
    main.getByRole('button', { name: 'I am working on this: 5-axis milling' }),
  ).toBeVisible();
});

test('fixture: reports that do not fit together are listed, and the foreman corrects a time', async ({
  page,
  baseURL,
}) => {
  const time = 'registry.working-time';
  const { plan, company } = await open(page, baseURL, [
    read,
    'sales.order.read',
    `${time}.record`,
    `${time}.read`,
    `${time}.correct`,
  ]);
  const list = page.getByRole('region', { name: 'Please check (2)' });
  await expect(page.getByText('Please check')).toHaveCount(0);
  await expect(page.getByRole('row', { name: /SO-00000022/ })).toContainText(
    '1 day to spare',
  );
  const { id, number, steps } = plan.jobs()[0];
  const today = Math.round((now.getTime() - Date.now()) / 86400000);
  const turning = { kind: 'sales_order', id, number, label: '' };
  company.book({ ...turning, step: steps[0] }, today, 15 * 60);
  company.book({ ...turning, step: steps[0] }, today, 15 * 60);
  // The page reads the list again with the workload.
  await page
    .getByRole('link', { name: 'Working time', exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/\/working-time/);
  await page.getByRole('link', { name: 'Manufacturing', exact: true }).click();
  await expect(list).toContainText('Turning: The same time twice: Sam Miller');
  await expect(list).toContainText(
    'Turning: Much time: 30:00 h, planned 18:00 h',
  );
  expect(
    (await new AxeBuilder({ page }).include('main').analyze()).violations,
  ).toEqual([]);

  if (process.env['SHOT'])
    await page.screenshot({
      path: `${process.env['SHOT']}checks.png`,
      fullPage: true,
    });
  await list
    .getByRole('button', { name: `Times · ${number}` })
    .first()
    .click();
  const times = page.getByRole('dialog', { name: `Times on ${number}` });
  await times
    .getByRole('button', { name: /Correct/ })
    .first()
    .click();
  const form = page.getByRole('dialog', { name: 'Correct', exact: true });
  await form.getByLabel('Duration').fill('4:00');
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(times).toContainText('Corrected by Kim Foreman');
  await expect(times).toContainText('before: 15:00');
  if (process.env['SHOT'])
    await page.screenshot({ path: `${process.env['SHOT']}times.png` });
  // The list is empty now; the times stay until they are closed.
  await times.getByRole('button', { name: 'Close' }).click();
  await expect(times).toHaveCount(0);
  await expect(list).toHaveCount(0);
});

test('fixture: a machine stands still, its hours are missing until it runs again', async ({
  page,
  baseURL,
}) => {
  await open(page, baseURL, [read, report]);
  const row = page.getByRole('row', { name: /^Assembly/ });
  await row
    .getByRole('button', { name: 'Machine stands still · Assembly' })
    .click();
  await page.getByLabel('How many of 3').fill('4');
  const save = page.getByRole('button', { name: 'Save', exact: true });
  await save.click();
  await expect(
    page.getByText('The group does not have so many machines.'),
  ).toBeVisible();
  await page.getByLabel('How many of 3').fill('1');
  await page
    .getByRole('textbox', { name: 'Probably runs again on' })
    .fill('12/21/2026');
  await page.getByLabel('Reason').fill('Lifting table');
  if (process.env['SHOT'])
    await page.screenshot({ path: `${process.env['SHOT']}stands.png` });
  expect(
    (await new AxeBuilder({ page }).include('[role=dialog]').analyze())
      .violations,
  ).toEqual([]);
  await save.click();
  const stands = row.getByRole('button', {
    name: /^1 standing still since .+ · Assembly$/,
  });
  await expect(stands).toBeVisible();
  await expect(row).toContainText('Lifting table');
  if (process.env['SHOT'])
    await page.screenshot({
      path: `${process.env['SHOT']}standing.png`,
      fullPage: true,
    });
  await stands.click();
  await page.getByRole('button', { name: 'Runs again' }).click();
  await expect(stands).toHaveCount(0);

  // Whoever is too late behind others sees where.
  await expect(page.getByRole('row', { name: /SO-00000021/ })).toContainText(
    'waits at 5-axis milling',
  );
});

test('fixture: ways are tried out, compared and one is taken over', async ({
  page,
  baseURL,
}) => {
  const { plan } = await open(page, baseURL, [read, write, setUp]);
  await page.getByRole('link', { name: 'Try out', exact: true }).click();
  await expect(page).toHaveURL(/\/manufacturing\/workload\/try/);
  const main = page.getByRole('main');
  const take = main.getByRole('button', { name: 'Take over' });
  await expect(take).toBeDisabled();
  const effect = page.getByRole('region', { name: 'What it means' });
  await expect(effect.getByRole('row', { name: /SO-00000021/ })).toBeVisible();

  // Dragged: the milling of SO-00000022 makes room in the full week.
  const chip = main.getByRole('button', {
    name: /^SO-00000022 .+: 5-axis milling, week 52$/,
  });
  const from = (await chip.boundingBox())!;
  const later = main
    .getByRole('row', { name: /^5-axis milling/ })
    .getByRole('cell')
    .nth(2);
  const to = (await later.boundingBox())!;
  await page.mouse.move(from.x + 20, from.y + 8);
  await page.mouse.down();
  await page.mouse.move(from.x + 40, from.y + 12, { steps: 4 });
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, {
    steps: 8,
  });
  await page.mouse.up();
  await expect(chip).toHaveCount(0);
  await expect(
    main.getByRole('button', {
      name: /^SO-00000022 .+: 5-axis milling, week 53$/,
    }),
  ).toBeVisible();
  await expect(take).toBeEnabled();

  // The second way starts from the first: a quotation and a Saturday.
  await main.getByRole('button', { name: 'Another way' }).click();
  await main
    .getByRole('button', {
      name: /^AN-00000031 .+: 5-axis milling, week 53$/,
    })
    .click();
  const box = page.getByRole('dialog');
  await expect(box).toContainText('This quotation is not sold yet.');
  await box.getByLabel('Start in').selectOption('2027-01-18');
  await box.getByRole('button', { name: 'Move' }).click();
  await main
    .getByRole('button', { name: 'More hours: 5-axis milling, week 52' })
    .click();
  await box.getByLabel('Hours a day, per machine').fill('30');
  await box.getByRole('button', { name: 'Add hours' }).click();
  await expect(box).toContainText('More than 0 and up to 24 hours.');
  // The same hours for two weeks in one go; one of them is taken out again.
  await box.getByLabel('Until').selectOption({ label: 'Week 53' });
  await box.getByLabel('Hours a day, per machine').fill('6');
  expect(
    (await new AxeBuilder({ page }).include('[role=dialog]').analyze())
      .violations,
  ).toEqual([]);
  await box.getByRole('button', { name: 'Add hours' }).click();
  const saturdays = main.getByRole('button', { name: /^Remove Sat 6/ });
  await expect(saturdays).toHaveCount(2);
  await saturdays.last().click();
  await expect(saturdays).toHaveCount(1);
  await expect(
    effect.getByRole('columnheader', { name: /Way B/ }),
  ).toContainText(/\d+ (earlier|later), \d+.+ in all/);
  await expect(effect.getByRole('columnheader')).toHaveCount(5);
  await expect(effect.getByRole('row', { name: /AN-00000031/ })).toBeVisible();
  if (process.env['SHOT'])
    await page.screenshot({
      path: `${process.env['SHOT']}try.png`,
      fullPage: true,
    });
  expect(
    (await new AxeBuilder({ page }).include('main').analyze()).violations,
  ).toEqual([]);

  // Nothing was saved so far; taking over saves the order and the hours.
  const order = () =>
    plan.jobs().find(({ number }) => number === 'SO-00000022');
  expect(order()?.revision).toBe(2);
  await take.click();
  await expect(box).toContainText('Orders with another start: 1.');
  await expect(box).toContainText('Quotations stay quotations.');
  await box.getByRole('button', { name: 'Take over' }).click();
  await expect(page).toHaveURL(/\/manufacturing\/workload\?/);
  expect(order()).toMatchObject({
    revision: 3,
    steps: [{ start: '2026-12-28' }, {}, {}],
  });
  expect(plan.plant().groups[0]?.['exceptions']).toContainEqual({
    from: '2026-12-26',
    through: '2026-12-26',
    hours: '6',
    reason: 'Overtime',
  });
});

test('fixture: a second shift that helps is offered and opens as a way to try', async ({
  page,
  baseURL,
}) => {
  const { plan } = await open(page, baseURL, [read, write, setUp]);
  const main = page.getByRole('main');
  const relief = main.getByRole('region', { name: 'What would help' });
  await expect(relief).toContainText(
    /Second shift at 5-axis milling, week \d+–\d+: 1 order fewer too late/,
  );
  if (process.env['SHOT'])
    await page.screenshot({ path: `${process.env['SHOT']}relief.png` });
  await relief.getByRole('link', { name: /^Try out/ }).click();
  await expect(page).toHaveURL(/workload\/try.*way=second_shift/);
  await expect(main.getByRole('button', { name: /^Remove .+16/ })).toHaveCount(
    2,
  );
  await expect(
    main
      .getByRole('region', { name: 'What it means' })
      .getByRole('columnheader', { name: /Way A/ }),
  ).toContainText('0 orders too late');
  // Offered, not decided: nothing was saved.
  expect(plan.plant().groups[0]?.['exceptions']).toHaveLength(1);
  expect(
    (await new AxeBuilder({ page }).include('main').analyze()).violations,
  ).toEqual([]);
});

test('fixture: trying out counts the calculation the workload was opened for', async ({
  page,
  baseURL,
}) => {
  await open(page, baseURL, [read, write, setUp, 'sales.calculation.read']);
  const quotation = '50000000-0000-4000-8000-000000000007';
  const asked: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (/^\/v1\/manufacturing\/workload(:try)?$/.test(url.pathname))
      asked.push(`${url.pathname.slice(26)}${url.search}`);
  });
  await page.evaluate((id) => {
    const url = new URL(location.href);
    url.searchParams.set('quotation', id);
    history.pushState(null, '', url);
    dispatchEvent(new PopStateEvent('popstate'));
  }, quotation);
  await page.getByRole('link', { name: 'Try out', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/workload/try.*${quotation}`));
  const main = page.getByRole('main');
  await main
    .getByRole('button', { name: 'More hours: 5-axis milling, week 52' })
    .click();
  const box = page.getByRole('dialog');
  await box.getByLabel('Hours a day, per machine').fill('6');
  await box.getByRole('button', { name: 'Add hours' }).click();
  await expect
    .poll(() => asked)
    .toContainEqual(expect.stringContaining(`:try?quotation=${quotation}`));
  await main.getByRole('link', { name: 'Workload', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/workload\\?.*${quotation}`));
});

test('fixture: machines have names and report what they do beside the planned hours', async ({
  page,
  baseURL,
}) => {
  const { plan } = await open(page, baseURL, [read, write, setUp]);
  const row = page.getByRole('row', { name: /5-axis milling/ }).first();
  const now = row.getByRole('button', {
    name: '1 of 1 running · 5-axis milling',
  });
  await now.click();
  const popover = page.getByRole('group', { name: '1 of 1 running' });
  await expect(popover).toContainText('Milling machine 1');
  await expect(popover).toContainText('Runs since Dec 16, 2026');
  await expect(popover).toContainText('SO-00000022 · 5-axis milling');
  if (process.env['SHOT'])
    await page.screenshot({ path: `${process.env['SHOT']}now.png` });
  expect(
    (await new AxeBuilder({ page }).include('[hlmPopoverContent]').analyze())
      .violations,
  ).toEqual([]);
  await page.keyboard.press('Escape');

  // A machine that stands still is not running, and says why.
  const lathe = '0 of 1 running · 1 standing still';
  await page.getByRole('button', { name: `${lathe} · Turning` }).click();
  const stands = page.getByRole('group', { name: lathe });
  await expect(stands).toContainText('Stands still since Dec 16, 2026');
  await expect(stands).toContainText('Tool broke');
  await expect(stands.getByRole('link')).toHaveCount(0);
  expect(
    (await new AxeBuilder({ page }).include('[hlmPopoverContent]').analyze())
      .violations,
  ).toEqual([]);
  if (process.env['SHOT'])
    await page.screenshot({ path: `${process.env['SHOT']}stands.png` });
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: /SO-00000022/ }).click();
  await expect(
    page.getByText(
      'Machine: 0:50 h set up, 3:30 h run · 14 good · 1 scrap · running',
    ),
  ).toBeVisible();
  if (process.env['SHOT'])
    await page.screenshot({
      path: `${process.env['SHOT']}steps.png`,
      fullPage: true,
    });
  // What a machine reported is not sent back with the steps.
  await page.getByRole('button', { name: 'Edit steps' }).click();
  const sent = page.waitForRequest((request) => request.method() === 'PUT');
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Save steps' })
    .click();
  expect((await sent).postData()).not.toContain('run_minutes');

  // A second name needs a second machine.
  await row.getByRole('button', { name: 'Edit 5-axis milling' }).click();
  const box = page.getByRole('dialog', { name: 'Edit machine group' });
  const first = box.getByLabel('Name of machine 1');
  await expect(first).toHaveValue('Milling machine 1');
  await first.fill('Mill East');
  await box.getByRole('button', { name: 'Name a machine' }).click();
  const second = box.getByLabel('Name of machine 2');
  await expect(second).toBeFocused();
  await second.fill('mill east');
  const save = box.getByRole('button', { name: 'Save' });
  await save.click();
  await expect(box).toContainText('Another machine has this name.');
  await expect(second).toBeFocused();
  await second.fill('Mill West');
  await save.click();
  await expect(box).toContainText('The group does not have so many machines.');
  await box.getByLabel('How many').fill('2');
  if (process.env['SHOT'])
    await page.screenshot({ path: `${process.env['SHOT']}names.png` });
  expect(
    (await new AxeBuilder({ page }).include('[role=dialog]').analyze())
      .violations,
  ).toEqual([]);
  await save.click();
  await expect(box).toBeHidden();
  const [milling] = plan.plant().groups as { units: { name: string }[] }[];
  expect(milling.units.map(({ name }) => name)).toEqual([
    'Mill East',
    'Mill West',
  ]);
});

test('fixture: a company names its shifts and taps in which one a group works', async ({
  page,
  baseURL,
}) => {
  const { plan } = await open(page, baseURL, [read, write, setUp]);
  const shot = (name: string) =>
    process.env['SHOT']
      ? page.screenshot({ path: `${process.env['SHOT']}${name}.png` })
      : undefined;
  await page.getByRole('button', { name: 'Shifts', exact: true }).click();
  const box = page.getByRole('dialog', { name: 'Shifts' });
  await shot('shifts-start');
  // Two shifts with one tap, and everything can still be changed.
  await box.getByRole('button', { name: /^2 shifts/ }).click();
  const late = box.getByRole('group', { name: 'Late' });
  await expect(late).toContainText('7.5 h');
  await late.getByLabel('To').fill('630');
  await late.getByLabel('To').blur();
  await expect(late.getByLabel('To')).toHaveValue('06:30');
  await expect(late).toContainText('until the next day');
  await late.getByLabel('To').fill('21:');
  await box.getByRole('button', { name: 'Save' }).click();
  await expect(box).toContainText('Enter from and to');
  await expect(late.getByLabel('To')).toBeFocused();
  await late.getByLabel('To').fill('21');
  await expect(late).toContainText('6.5 h');
  // Half an hour to hand over, which the group does not work twice.
  await late.getByLabel('From').fill('1330');
  await expect(late).toContainText('7 h');
  await shot('shifts');
  expect(
    (await new AxeBuilder({ page }).include('[role=dialog]').analyze())
      .violations,
  ).toEqual([]);
  await box.getByRole('button', { name: 'Save' }).click();
  await expect(box).toBeHidden();
  expect(plan.plant().shifts).toMatchObject([
    { name: 'Early', from: '06:00', to: '14:00', break_minutes: 30 },
    { name: 'Late', from: '13:30', to: '21:00', break_minutes: 30 },
  ]);

  // The group keeps its hours until somebody taps its shifts.
  await page.getByRole('button', { name: 'Edit 5-axis milling' }).click();
  const group = page.getByRole('dialog', { name: 'Edit machine group' });
  await expect(group.getByLabel('Thu')).toHaveValue('8');
  await group.getByRole('button', { name: 'Shifts', exact: true }).click();
  await expect(
    group.getByRole('button', { name: 'Early, Mon', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await group.getByRole('button', { name: /^Late: Monday to Friday/ }).click();
  await group.getByRole('button', { name: 'Late, Fri', exact: true }).click();
  await expect(group.locator('nabs-shift-week tfoot')).toContainText('14');
  await group.getByRole('button', { name: 'Add period' }).click();
  await expect(group.getByLabel('From', { exact: true })).toHaveCount(2);
  await group.getByLabel('From', { exact: true }).last().fill('2027-02-01');
  await group.getByLabel('Through', { exact: true }).last().fill('2027-02-05');
  const period = group.getByRole('group', { name: 'Shifts', exact: true });
  await expect(period.last()).toContainText('does not work');
  await period.last().getByRole('button', { name: 'Early' }).click();
  await expect(period.last()).toContainText('7.5 h');
  await shot('shift-week');
  expect(
    (await new AxeBuilder({ page }).include('[role=dialog]').analyze())
      .violations,
  ).toEqual([]);
  await group.getByRole('button', { name: 'Save' }).click();
  await expect(group).toBeHidden();
  const [early, other] = plan.plant().shifts?.map(({ id }) => id) ?? [];
  const [milling] = plan.plant().groups;
  expect(milling).toMatchObject({
    hours: ['14', '14', '14', '14', '7.5', '0', '0'],
    shifts: [
      ...Array.from({ length: 4 }, () => [early, other]),
      [early],
      [],
      [],
    ],
  });
  expect((milling?.['exceptions'] as object[]).at(-1)).toMatchObject({
    from: '2027-02-01',
    hours: '7.5',
    shifts: [early],
  });
  await expect(page.getByRole('main')).toContainText('Early, Late');
  await shot('shift-page');

  // A shift in use stays.
  await page.getByRole('button', { name: 'Shifts', exact: true }).click();
  await box.getByRole('button', { name: 'Remove Late' }).click();
  await expect(box).toContainText('5-axis milling still works in the shift');
  await expect(box.getByRole('group', { name: 'Late' })).toBeVisible();
});

test('fixture: where people work in shifts, the next one is offered and tried', async ({
  page,
  baseURL,
}) => {
  const { plan } = await open(
    page,
    baseURL,
    [read, write, setUp],
    undefined,
    true,
  );
  // A day shift beside the early one is none that comes after it.
  const { shifts = [], ...rest } = plan.plant();
  const day = { id: crypto.randomUUID(), name: 'Day' };
  plan.handle(
    'PUT',
    '/v1/manufacturing/machine-groups',
    {
      ...rest,
      expected_revision: rest.revision,
      shifts: [...shifts, { ...day, from: '07:00', to: '15:30' }],
    },
    { permissions: [setUp] },
  );
  const main = page.getByRole('main');
  const relief = main.getByRole('region', { name: 'What would help' });
  await expect(relief).toContainText('Shift "Late" on top at 5-axis milling');
  await relief.getByRole('link', { name: /^Try out/ }).click();
  await expect(
    main.getByRole('button', { name: /^Remove .+Early \+ Late/ }),
  ).toHaveCount(2);
  await main
    .getByRole('button', { name: 'More hours: 5-axis milling, week 53' })
    .click();
  const box = page.getByRole('dialog');
  const picker = box.getByRole('group', { name: 'Shifts', exact: true });
  await expect(picker).toContainText('7.5 h');
  await box.getByLabel('When').selectOption({ index: 1 });
  await expect(picker).toContainText('15 h');
  await expect(picker.getByRole('button', { name: 'Late' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  if (process.env['SHOT'])
    await page.screenshot({ path: `${process.env['SHOT']}shift-try.png` });
  expect(
    (await new AxeBuilder({ page }).include('[role=dialog]').analyze())
      .violations,
  ).toEqual([]);
  await box.getByRole('button', { name: 'Add hours' }).click();
  await expect(box).toBeHidden();
  await main.getByRole('button', { name: 'Take over' }).click();
  await box.getByRole('button', { name: 'Take over' }).click();
  await expect(page).toHaveURL(/workload(\?|$)/);
  // The company's shifts are still there, and the period names its own.
  expect(plan.plant().shifts).toHaveLength(4);
  expect(plan.plant().groups[0]?.['exceptions']).toContainEqual(
    expect.objectContaining({
      hours: '15',
      shifts: plan
        .plant()
        .shifts?.slice(0, 2)
        .map(({ id }) => id),
    }),
  );
});

test('fixture: a company picks its region once and adds its own days', async ({
  page,
  baseURL,
}) => {
  const { plan } = await open(page, baseURL, [read, write, setUp]);
  const shot = (name: string) =>
    process.env['SHOT']
      ? page.screenshot({ path: `${process.env['SHOT']}${name}.png` })
      : undefined;
  await page.getByRole('button', { name: 'Holidays' }).click();
  const box = page.getByRole('dialog', { name: 'Holidays' });
  await expect(box).toContainText('Your country is missing?');
  await expect(box.getByLabel('Region')).toHaveCount(0);
  await box.getByLabel('Country').selectOption({ label: 'Germany' });
  const next = box.getByRole('list', { name: 'The next twelve months' });
  await expect(next).toContainText('Neujahr');
  await expect(next).not.toContainText('Heilige Drei Könige');
  await box.getByLabel('Region').selectOption({ label: 'Baden-Württemberg' });
  await expect(next).toContainText('Heilige Drei Könige');
  await expect(next).not.toContainText('Reformationstag');

  const save = box.getByRole('button', { name: 'Save' });
  await box.getByRole('button', { name: 'Add days' }).click();
  await expect(box.getByLabel('Name')).toBeFocused();
  await save.click();
  await expect(box).toContainText('Say what is on these days.');
  await box.getByLabel('Name').fill('Company holidays');
  await save.click();
  await expect(box).toContainText('Enter a first day');
  await box.getByLabel('From', { exact: true }).fill('12/28/2026');
  await box.getByLabel('Through', { exact: true }).fill('12/30/2026');
  await box.getByLabel('Through', { exact: true }).blur();
  await shot('holidays');
  expect(
    (await new AxeBuilder({ page }).include('[role=dialog]').analyze())
      .violations,
  ).toEqual([]);
  await save.click();
  await expect(box).toBeHidden();
  expect(plan.plant()).toMatchObject({
    holidays: {
      calendar: 'DE-BW',
      closed: [
        { name: 'Company holidays', from: '2026-12-28', through: '2026-12-30' },
      ],
    },
  });
  // Every week says how many of its days are missing, and which.
  const heads = page.getByRole('columnheader');
  const names =
    'Dec 28, 2026 – Dec 30, 2026 Company holidays, Jan 1, 2027 Neujahr';
  await expect(heads.filter({ hasText: '4 days closed' })).toContainText(names);
  await expect(heads.filter({ hasText: 'Heilige Drei Könige' })).toContainText(
    '1 day closed',
  );
  await shot('holiday-weeks');
  // Trying out says the same, also where a step is moved.
  await page.getByRole('link', { name: 'Try out', exact: true }).click();
  await expect(heads.filter({ hasText: '4 days closed' })).toContainText(names);
  await page
    .getByRole('button', { name: /^SO-.+, week \d+$/ })
    .and(page.locator(':enabled'))
    .first()
    .click();
  await expect(page.getByLabel('Start in')).toContainText('· 4 days closed');
  await shot('holiday-try');
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Workload' }).last().click();

  await page.getByRole('button', { name: 'Holidays' }).click();
  await expect(box.getByLabel('Region')).toHaveValue('BW');
  await box.getByLabel('Country').selectOption({ label: 'No public holidays' });
  await box.getByRole('button', { name: 'Remove Company holidays' }).click();
  await save.click();
  await expect(box).toBeHidden();
  expect(plan.plant()).not.toHaveProperty('holidays');
});
