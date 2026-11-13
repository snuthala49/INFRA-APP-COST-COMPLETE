import { test, expect } from '@playwright/test';

test('static quick estimate is labeled as an example', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Example Estimate' })).toBeVisible();
});

test('aws dropdown selection with reserved pricing', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByTestId('calculate-btn')).toBeVisible({ timeout: 15000 });
  await page.getByLabel('Required vCPU per instance').fill('2');
  await page.getByLabel('Required RAM per instance (GB)').fill('8');
  await page.getByLabel('Storage scenario total (GB)').fill('100');
  await page.getByText('Advanced options', { exact: true }).click();
  await page.getByRole('button', { name: /aws/i }).click();
  await page.getByRole('button', { name: 'General Purpose' }).click();

  const familySelect = page.getByLabel('AWS family');
  await expect(familySelect.locator('option[value="m5"]')).toHaveCount(1, { timeout: 15000 });
  await familySelect.selectOption('m5');

  const skuSelect = page.getByLabel('AWS SKU');
  await expect(skuSelect.locator('option[value="m5.xlarge"]')).toHaveCount(1, { timeout: 15000 });
  await skuSelect.selectOption('m5.xlarge');
  await expect(page.getByLabel('Required vCPU per instance')).toHaveValue('2');
  await expect(page.getByLabel('Required RAM per instance (GB)')).toHaveValue('8');

  await page.getByRole('button', { name: /1-Yr Reserved/i }).click();
  await page.getByLabel('Monthly cross-region transfer (GB)').fill('100');
  await page.getByLabel('Source region').fill('us-east');
  await page.getByLabel('Destination region').fill('us-west');

  await page.getByTestId('calculate-btn').click();

  const awsCard = page.locator('[data-testid="card-aws"]').first();
  await expect(awsCard).toBeVisible({ timeout: 15000 });
  await expect(awsCard).toContainText('m5.xlarge');
  await expect(awsCard).toContainText('1-Yr Reserved');
  await expect(awsCard).toContainText('network_cross_region');
  await expect(page.getByText('Network egress', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Annual total (x12)', exact: true }).click();
  await expect(page.getByText('Estimated annual cost').first()).toBeVisible();
});

test('calculator validates required inputs without silently converting empty text to zero', async ({ page }) => {
  await page.goto('/');
  const calculateButton = page.getByTestId('calculate-btn');
  await expect(page.getByLabel('Required vCPU per instance')).toHaveValue('');
  await expect(page.getByLabel('Required vCPU per instance')).toHaveAttribute('placeholder', 'e.g. 2, 4, or 8');
  await expect(page.getByLabel('Required RAM per instance (GB)')).toHaveAttribute('placeholder', 'e.g. 4, 8, or 16');
  await expect(page.getByLabel('Storage scenario total (GB)')).toHaveAttribute('placeholder', 'e.g. 100, 200, or 500');
  await expect(page.getByText('Advanced options', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Egress (GB/month)')).toBeHidden();
  await calculateButton.click();
  await expect(page.getByRole('alert').filter({ hasText: 'vCPU must be a non-negative number' })).toBeVisible();
  await page.getByLabel('Required vCPU per instance').fill('bad');
  await calculateButton.click();
  await expect(page.getByRole('alert').filter({ hasText: 'vCPU must be a non-negative number' })).toBeVisible();
  await page.getByLabel('Required vCPU per instance').fill('2');
  await page.getByLabel('Required RAM per instance (GB)').fill('8');
  await page.getByLabel('Storage scenario total (GB)').fill('0');
  await calculateButton.click();
  await expect(page.getByTestId('card-aws').first()).toBeVisible({ timeout: 15000 });
});

test('calculator compares cloud providers with monthly network inputs', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Required vCPU per instance').fill('2');
  await page.getByLabel('Required RAM per instance (GB)').fill('8');
  await page.getByLabel('Storage scenario total (GB)').fill('100');
  await page.getByText('Advanced options', { exact: true }).click();
  await page.getByLabel('Egress (GB/month)').fill('100');
  const responsePromise = page.waitForResponse((response) => response.url().endsWith('/api/calculate') && response.request().method() === 'POST');
  await page.getByTestId('calculate-btn').click();
  const response = await responsePromise;
  expect(response.ok()).toBeTruthy();
  expect(response.request().postDataJSON().network_egress_gb_month).toBe(100);
  const result = await response.json();
  expect(result.aws.breakdown.network_egress).toBe(9);
  expect(result.azure.breakdown.network_egress).toBe(8.7);
  expect(result.gcp.breakdown.network_egress).toBe(8.5);
  for (const provider of ['aws', 'azure', 'gcp']) {
    await expect(page.getByTestId(`card-${provider}`)).toBeAttached();
    await expect(page.getByTestId(`card-${provider}`)).not.toHaveClass(/card-accent-left/);
  }
  const egressRow = page.getByRole('row').filter({ has: page.getByRole('cell', { name: 'Network egress', exact: true }) });
  await expect(egressRow.locator('td').nth(1)).toHaveText('$9.00');
  await page.getByRole('button', { name: 'Annual total (x12)' }).click();
  await expect(egressRow.locator('td').nth(1)).toHaveText('$108.00');
  const annualRow = page.getByRole('row').filter({ has: page.getByRole('cell', { name: 'Annual', exact: true }) });
  await expect(annualRow.locator('td').nth(1)).toHaveText(new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(result.aws.total * 12));
});

test('mobile layout and dark mode remain usable', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Example Estimate' })).toBeVisible();
  const toggle = page.getByRole('button', { name: 'Dark Mode' });
  await toggle.click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(page.getByRole('button', { name: 'Light Mode' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('calculate-btn')).toBeVisible();
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 812 });
    await expect(page.getByTestId('calculate-btn')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBeTruthy();
  }
});

test('network and database navigation open their existing workflows', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'network', exact: true }).click();
  await expect(page.getByLabel('Egress (GB/month)')).toBeVisible();
  await page.getByRole('button', { name: 'database', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Database estimate' })).toBeVisible();
});

test('network validation shows a clear backend error', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Required vCPU per instance').fill('2');
  await page.getByLabel('Required RAM per instance (GB)').fill('8');
  await page.getByLabel('Storage scenario total (GB)').fill('100');
  await page.getByRole('button', { name: 'network', exact: true }).click();
  await page.getByLabel('Monthly cross-region transfer (GB)').fill('100');
  await page.getByTestId('calculate-btn').click();
  await expect(page.getByRole('alert').filter({ hasText: 'Source and destination regions are required' })).toBeVisible();
});

test('calculator ignores responses for inputs changed while a request is pending', async ({ page }) => {
  let releaseResponse: (() => void) | undefined;
  const pendingResponse = new Promise<void>((resolve) => { releaseResponse = resolve; });
  await page.route('**/api/calculate', async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    await pendingResponse;
    await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({
      aws: { provider: 'aws', total: 10 },
      azure: { provider: 'azure', total: 10 },
      gcp: { provider: 'gcp', total: 10 },
      onprem: { provider: 'onprem', total: 10 },
      kubernetes: { provider: 'kubernetes', total: 10 },
    }) });
  });
  await page.goto('/');
  await page.getByLabel('Required vCPU per instance').fill('2');
  await page.getByLabel('Required RAM per instance (GB)').fill('8');
  await page.getByLabel('Storage scenario total (GB)').fill('100');
  const request = page.waitForRequest((request) => request.url().endsWith('/api/calculate') && request.method() === 'POST');
  await page.getByTestId('calculate-btn').click();
  await request;
  await page.getByLabel('Required vCPU per instance').fill('4');
  releaseResponse!();
  await expect(page.getByTestId('calculate-btn')).toBeEnabled();
  await expect(page.getByTestId('card-aws')).toHaveCount(0);
});

test('release updates require consent and analytics contains only event names', async ({ page }) => {
  const analyticsPayloads: unknown[] = [];
  await page.route('**/api/analytics', async (route) => {
    if (route.request().method() === 'POST') analyticsPayloads.push(route.request().postDataJSON());
    await route.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*' } });
  });
  await page.route('**/api/release-updates', async (route) => {
    expect(route.request().postDataJSON()).toEqual({ email: 'reader@example.com', consent: true });
    await route.fulfill({ status: 201, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ status: 'subscribed' }) });
  });
  await page.goto('/');
  await page.getByLabel('Email address', { exact: true }).fill('reader@example.com');
  const consent = page.getByRole('checkbox', { name: /I agree to receive InfraCostIQ release updates/ });
  await expect(consent).not.toBeChecked();
  await consent.check();
  await page.getByRole('button', { name: 'Sign up', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: "signed up for release updates" })).toBeVisible();
  expect(analyticsPayloads).toContainEqual({ event: 'page_view' });
  expect(analyticsPayloads.every((payload) => JSON.stringify(payload) === '{"event":"page_view"}' || JSON.stringify(payload) === '{"event":"estimate_created"}')).toBeTruthy();
});

test('database estimate uses cached API rate units', async ({ page }) => {
  await page.route('**/api/database/catalog?*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        provider: 'aws',
        service: 'rds',
        region: 'us-east-1',
        updated_at: '2026-10-01T00:00:00Z',
        provider_status: { status: 'current' },
        rates: [{
          rate_id: 'rds-compute-hourly',
          component: 'compute',
          sku: 'db.t3.medium',
          unit: 'Hrs',
          unit_price: 0.068,
          currency: 'USD',
          source: 'AWS Price List',
          effective_date: '2026-10-01',
        }, {
          rate_id: 'rds-request',
          component: 'read',
          sku: 'request-unit',
          unit: 'request',
          unit_price: 0.0000001,
          currency: 'USD',
          source: 'AWS Price List',
          effective_date: '2026-10-01',
        }],
      }),
    });
  });

  await page.route('**/api/database/calculate', async (route) => {
    const request = route.request().postDataJSON();
    expect(request.line_items).toEqual([{ rate_id: 'rds-compute-hourly', quantity: 730 }]);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        provider: 'aws',
        service: 'rds',
        region: 'us-east-1',
        currency: 'USD',
        total: 49.64,
        line_items: [{
          rate_id: 'rds-compute-hourly',
          component: 'compute',
          sku: 'db.t3.medium',
          quantity: 730,
          unit: 'Hrs',
          unit_price: 0.068,
          subtotal: 49.64,
          source: 'AWS Price List',
          effective_date: '2026-10-01',
        }],
        price_status: { status: 'current' },
        prices_updated_at: '2026-10-01T00:00:00Z',
      }),
    });
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Load prices' }).click();
  await expect(page.getByRole('button', { name: 'Add cost line' })).toBeVisible();
  await page.getByRole('button', { name: 'Add cost line' }).click();
  await expect(page.getByRole('option', { name: /request-unit/ })).toHaveText(/0\.0000001/);
  await expect(page.getByText(/source: AWS Price List; effective date: 2026-10-01/)).toBeVisible();
  await page.getByLabel('Quantity for database line 1').fill('730');
  await page.getByRole('button', { name: 'Calculate database cost' }).click();

  const estimate = page.getByTestId('database-estimate-result');
  await expect(estimate).toBeVisible();
  await expect(estimate).toContainText('$49.64');
  await expect(estimate).toContainText('db.t3.medium');
});

test('database panel explains missing GCP catalog credentials', async ({ page }) => {
  await page.route('**/api/database/catalog?*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        provider: 'gcp',
        service: 'cloud_sql',
        region: 'us-central1',
        provider_status: { status: 'unavailable', error: 'GOOGLE_CLOUD_BILLING_API_KEY is required' },
        rates: [],
        rate_count: 0,
      }),
    });
  });

  await page.goto('/');
  await page.getByLabel('Provider').selectOption('gcp');
  await page.getByRole('button', { name: 'Load prices' }).click();
  await expect(page.locator('p[role="alert"]')).toContainText('GOOGLE_CLOUD_BILLING_API_KEY');
});

test('SEO metadata and discovery routes are production-ready', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/InfraCostIQ/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://www.infracostiq.com');
  const imageUrl = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(imageUrl).toBeTruthy();
  const parsedImageUrl = new URL(imageUrl!);
  expect(parsedImageUrl.pathname).toBe('/opengraph-image');
  if (!['localhost', '127.0.0.1'].includes(new URL(page.url()).hostname)) {
    expect(parsedImageUrl.origin).toBe('https://www.infracostiq.com');
  }
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');

  const robots = await page.request.get('/robots.txt');
  expect(robots.ok()).toBeTruthy();
  expect(await robots.text()).toContain('https://www.infracostiq.com/sitemap.xml');

  const sitemap = await page.request.get('/sitemap.xml');
  expect(sitemap.ok()).toBeTruthy();
  expect(await sitemap.text()).toContain('https://www.infracostiq.com/');

  const indexNowKey = await page.request.get('/indexnow-key.txt');
  expect(indexNowKey.ok()).toBeTruthy();
  expect((await indexNowKey.text()).trim()).toMatch(/^[a-f0-9]{32}$/);
});
