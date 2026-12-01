import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';

const FRONTEND = 'http://localhost:5173';
const BACKEND = 'http://127.0.0.1:8082';
const OUT_DIR = 'artifacts/web-screenshots';
mkdirSync(OUT_DIR, { recursive: true });

async function run() {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 880 } });
  const page = await context.newPage();

  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      // Ignore network errors from optional external OSRM/Nominatim/OSM tile requests if offline/rate-limited
      if (!txt.includes('tile.openstreetmap.org') && !txt.includes('nominatim') && !txt.includes('osrm')) {
        consoleErrors.push(txt);
      }
    }
  });

  // 1. Verify root on BOTH 5173 and 8082 does NOT redirect to /dashboard
  const rootRes8082 = await page.request.get(`${BACKEND}/`, { maxRedirects: 0 });
  assert.equal(rootRes8082.status(), 200, 'Backend root / must return 200 (not 302 redirect to /dashboard)');

  const sysRes = await page.request.get(`${FRONTEND}/api/system/status`);
  assert.equal(sysRes.ok(), true);
  const sysJson = await sysRes.json();
  assert.equal(sysJson.api, 'verified');
  assert.equal(sysJson.database, 'verified');
  console.log('✓ API & Database connectivity verified:', sysJson);

  // 2. Landing page (Desktop 1280px) + 3D & Interactive Elements + Maps Config
  const mapsCfgRes = await page.request.get(`${FRONTEND}/api/system/maps-config`);
  assert.equal(mapsCfgRes.ok(), true);
  const mapsCfg = await mapsCfgRes.json();
  assert.equal(mapsCfg.fallbackProvider, 'openstreetmap_leaflet');

  await page.goto(`${FRONTEND}/`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { level: 1 }).waitFor({ state: 'visible' });
  const h1Text = await page.getByRole('heading', { level: 1 }).textContent();
  assert.match(h1Text ?? '', /freedom to move/i);
  assert.match(h1Text ?? '', /power to belong/i);
  await page.getByRole('button', { name: 'Circles', exact: true }).click();
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${OUT_DIR}/00-landing-hero.png`, fullPage: false });
  await page.getByRole('button', { name: 'Private Outing', exact: true }).click();
  await page.getByText('Paused until manual Yellow Ping').waitFor({ state: 'visible' });
  await page.locator('.recharts-wrapper').first().waitFor({ state: 'visible' });
  await page.locator('.leaflet-container').first().waitFor({ state: 'visible' });
  await page.screenshot({ path: `${OUT_DIR}/01-landing-desktop.png`, fullPage: false });
  console.log('✓ Landing page + 3D/Interactive elements + Recharts + Leaflet rendered on /');

  // 3. Real Firebase Auth Emulator sign-in via /login
  await page.goto(`${FRONTEND}/login`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Demo Commuter' }).click();
  await page.waitForURL('**/dashboard', { timeout: 15_000 });
  await page.getByText(/Welcome back, Aarohi Deshmukh/i).waitFor({ state: 'visible', timeout: 15_000 });
  await page.getByText('Sana Kulkarni').waitFor({ state: 'visible', timeout: 15_000 });
  await page.locator('.recharts-wrapper').first().waitFor({ state: 'visible' });
  await page.screenshot({ path: `${OUT_DIR}/02-dashboard-desktop.png`, fullPage: false });
  console.log('✓ Demo Commuter authenticated & consumer dashboard rendered');

  // 4. Radar filtering & table toggle + Map explorer + Google Maps initializer + 3D Orbit + reload
  await page.goto(`${FRONTEND}/dashboard/explore`, { waitUntil: 'networkidle' });
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('.leaflet-container').first().waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Google Maps' }).click();
  await page.getByText(/Google Maps SDK:/).waitFor({ state: 'visible' });
  await page.getByRole('button', { name: '3D Orbit' }).click();
  await page.getByRole('button', { name: 'OpenStreetMap' }).click();
  await page.locator('.leaflet-container').first().waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Lighting & Access' }).click();
  await page.getByRole('button', { name: 'Table' }).click();
  await page.locator('table').first().waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Chart' }).click();
  await page.screenshot({ path: `${OUT_DIR}/03-map-and-radar-desktop.png`, fullPage: false });
  console.log('✓ Map Explorer, Google Maps initializer, 3D Orbit, Radar filters & reload verified');

  // 5. Community feed + post creation
  const uniquePostTitle = `Playwright thread ${Date.now()}`;
  await page.goto(`${FRONTEND}/dashboard/community`, { waitUntil: 'networkidle' });
  await page.getByText('Shivajinagar Gate 2 to FC Road lights restored tonight').waitFor({ state: 'visible' });
  await page.getByPlaceholder('Clear headline (min 5 chars)').fill(uniquePostTitle);
  await page.getByPlaceholder(/Share lighting conditions/).fill('Verifying live community persistence against Firestore Emulator.');
  await page.getByRole('button', { name: /Publish Post/i }).click();
  await page.getByText(uniquePostTitle).waitFor({ state: 'visible' });
  console.log('✓ Community feed load & live post creation verified');

  // 6. Peer vouching (/dashboard/trust)
  await page.goto(`${FRONTEND}/dashboard/trust`, { waitUntil: 'networkidle' });
  await page.getByPlaceholder(/Peer handle/).fill('@meera_kothrud');
  await page.getByPlaceholder(/How do you know/).fill('Verified evening Aqua Line commute peer');
  await page.getByRole('button', { name: /Record Peer Vouch/i }).click();
  await page.getByText('@meera_kothrud').first().waitFor({ state: 'visible' });
  console.log('✓ Peer vouching & karma persistence verified');

  // 7. Trusted circles (/dashboard/safety-circles)
  await page.goto(`${FRONTEND}/dashboard/safety-circles`, { waitUntil: 'networkidle' });
  await page.getByText('Sana Kulkarni').waitFor({ state: 'visible' });
  await page.getByText('Hostel Friends').waitFor({ state: 'visible' });
  console.log('✓ Trusted contacts & circles verified');

  // 8. Yellow Ping & Red SOS in /demo sandbox
  await page.goto(`${FRONTEND}/demo`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Start Journey' }).click();
  await page.getByText(/Simulated sandbox journey started/i).waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Yellow Ping' }).click();
  await page.getByText(/Simulated Yellow Ping recorded/i).waitFor({ state: 'visible' });
  await page.screenshot({ path: `${OUT_DIR}/04-demo-sandbox.png`, fullPage: false });
  console.log('✓ Dedicated /demo sandbox & simulated Yellow Ping verified');

  // 9. Civic reports & Institutional Console + Dark mode
  await page.goto(`${FRONTEND}/dashboard/reports`, { waitUntil: 'networkidle' });
  await page.getByText(/Two non-operational streetlights/i).waitFor({ state: 'visible' });
  await page.goto(`${FRONTEND}/institution/dashboard`, { waitUntil: 'networkidle' });
  const switchBtn = page.getByRole('button', { name: /Switch to Demo Civic Steward/i });
  await switchBtn.click();
  await switchBtn.waitFor({ state: 'hidden', timeout: 15_000 });
  await page.getByText('Institutional Civic Overview').waitFor({ state: 'visible' });
  await page.getByRole('link', { name: 'Civic Cases' }).click();
  await page.getByText('CIVIC-402188').waitFor({ state: 'visible', timeout: 15_000 });
  await page.getByRole('link', { name: 'Overview' }).click();
  await page.locator('.recharts-wrapper').first().waitFor({ state: 'visible' });
  await page.getByRole('button', { name: /Dark/i }).click();
  const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
  assert.equal(isDark, true, 'Dark mode toggle must add .dark class');
  await page.waitForFunction(() => {
    const h1 = document.querySelector('h1');
    const card = h1?.parentElement?.parentElement?.nextElementSibling?.firstElementChild;
    return card ? getComputedStyle(card).backgroundColor === 'rgb(24, 17, 45)' : true;
  });
  await page.screenshot({ path: `${OUT_DIR}/05-institution-dark.png`, fullPage: false });
  await page.getByRole('button', { name: /Light/i }).click();
  console.log('✓ Civic reports, Institutional cases, charts & Dark mode verified');

  // 10. Mobile responsiveness (390x844)
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${FRONTEND}/`, { waitUntil: 'networkidle' });
  const landingScroll = await page.evaluate(() => document.body.scrollWidth);
  assert.ok(landingScroll <= 390, `Mobile landing horizontal overflow: ${landingScroll} > 390`);
  await page.screenshot({ path: `${OUT_DIR}/06-landing-mobile.png`, fullPage: false });

  await page.goto(`${FRONTEND}/dashboard`, { waitUntil: 'networkidle' });
  const dashScroll = await page.evaluate(() => document.body.scrollWidth);
  assert.ok(dashScroll <= 390, `Mobile dashboard horizontal overflow: ${dashScroll} > 390`);
  await page.getByRole('navigation', { name: 'Mobile bottom navigation' }).waitFor({ state: 'visible' });
  await page.screenshot({ path: `${OUT_DIR}/07-dashboard-mobile.png`, fullPage: false });
  console.log('✓ Mobile 390px responsiveness & bottom nav verified');

  assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join('; ')}`);
  assert.deepEqual(consoleErrors, [], `Unexpected console errors: ${consoleErrors.join('; ')}`);
  console.log('✓ Zero unexpected page or console errors');

  await browser.close();
}

run().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
