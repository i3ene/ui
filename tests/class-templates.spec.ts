import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import {
  mockClasses,
  mockClassTemplates,
} from '../scripts/mock/article-classification.mjs';
import { openFixtureWorkspace } from './support/fixture';

const read = 'master-data.classification.read';
const define = 'master-data.classification.define';

test('fixture: ready-made classes are picked, trimmed and created', async ({
  page,
  baseURL,
}) => {
  const sent: { path: string; body: unknown }[] = [];
  let busy = true;
  const unexpected = await openFixtureWorkspace(
    page,
    baseURL,
    [read, define],
    (route, url) => {
      if (url.pathname === '/v1/classification/class-templates')
        return route.fulfill(mockClassTemplates(false));
      if (route.request().method() === 'GET')
        return url.pathname.startsWith('/v1/classification/')
          ? route.fulfill({ json: { items: [] } })
          : undefined;
      if (!url.pathname.startsWith('/v1/classification/classes'))
        return undefined;
      const body: unknown = route.request().postDataJSON();
      const create = !url.pathname.endsWith(':check');
      if (create && busy) {
        busy = false;
        return route.fulfill({ status: 503 });
      }
      sent.push({ path: url.pathname, body });
      return route.fulfill(mockClasses(body, create));
    },
  );
  await page.evaluate(() => {
    history.pushState(null, '', '/products/classifications');
    dispatchEvent(new PopStateEvent('popstate'));
  });
  await page.getByRole('link', { name: 'From template' }).click();
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: 'Mechanics' })).toBeVisible();
  const check = main.getByRole('button', { name: /^Check \d class/ }).first();
  await expect(check).toBeDisabled();
  await main.getByRole('checkbox', { name: /^Circuit breaker/ }).click();
  await main.getByRole('checkbox', { name: /^Electric motor/ }).click();
  await expect(check).toHaveText(/Check 2 classes/);
  if (process.env['SHOT'])
    await page.screenshot({ path: `${process.env['SHOT']}pick.png` });
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await check.click();

  const breaker = main.getByRole('region', { name: 'Circuit breaker' });
  await expect(breaker).toContainText('A');
  await expect(breaker).toContainText('B, C, D');
  // Nothing is required unless the company says so.
  const required = breaker.getByRole('checkbox', {
    name: 'Rated current: Required',
  });
  await expect(required).not.toBeChecked();
  await required.click();
  await breaker
    .getByRole('checkbox', { name: /^Trip curve/ })
    .first()
    .click();
  await expect(
    breaker.getByRole('checkbox', { name: 'Trip curve: Required' }),
  ).toHaveCount(0);
  if (process.env['SHOT'])
    await page.screenshot({
      path: `${process.env['SHOT']}check.png`,
      fullPage: true,
    });
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  // A class without attributes cannot be created.
  const motor = main.getByRole('region', { name: 'Electric motor' });
  const create = main.getByRole('button', { name: 'Create 2 classes' }).first();
  const taken = motor
    .getByRole('listitem')
    .getByRole('checkbox', { name: /^(?!.*Required$)/ });
  const count = await taken.count();
  for (let row = 0; row < count; row++) await taken.nth(row).click();
  await expect(main).toContainText('Keep at least one attribute');
  await expect(create).toBeDisabled();
  await taken.first().click();

  // An uncertain answer keeps everything for another try.
  await create.click();
  await expect(main).toContainText('nothing is stored twice');
  await create.click();
  await expect(main).toContainText('You can now assign articles.');
  await expect(
    main.getByRole('link', { name: 'Circuit breaker' }),
  ).toHaveAttribute('href', /\/products\/classifications\/.+\/revisions\/1/);
  expect(sent.map(({ path }) => path)).toEqual([
    '/v1/classification/classes:check',
    '/v1/classification/classes',
  ]);
  expect(sent[1].body).toEqual({
    classes: [
      {
        name: 'Circuit breaker',
        attributes: [
          {
            name: 'Rated current',
            constraint: { type: 'decimal', unit: 'A' },
            required: true,
          },
          {
            name: 'Number of poles',
            constraint: { type: 'integer' },
            required: false,
          },
          {
            name: 'Rated voltage',
            constraint: { type: 'decimal', unit: 'V' },
            required: false,
          },
        ],
      },
      {
        name: 'Electric motor',
        attributes: [
          {
            name: 'Rated power',
            constraint: { type: 'decimal', unit: 'KW' },
            required: false,
          },
        ],
      },
    ],
  });
  expect(unexpected).toEqual([]);

  // What the company has by now is left alone.
  await main
    .getByRole('button', { name: 'More classes from templates' })
    .click();
  await main.getByRole('checkbox', { name: /^Circuit breaker/ }).click();
  await main.getByRole('checkbox', { name: /^Power supply/ }).click();
  await check.click();
  await expect(breaker).toContainText('Your company already has this class.');
  await expect(
    main.getByRole('button', { name: 'Create 1 class' }).first(),
  ).toBeEnabled();
});
