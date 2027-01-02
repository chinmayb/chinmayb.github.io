const { test, expect } = require('@playwright/test');

// One spot on each drawn object, in the room's own coordinates (the numbers used in the drawing).
// They are converted to screen pixels through the camera, so a click area that drifts off its object fails here.
const SPOTS = {
  poster: [965, 195], shelf: [760, 330], desk: [1400, 472], laptop: [1377, 420], tree: [1010, 626],
  piano: [119, 506], man: [538, 439], dog: [700, 668], ball: [1130, 712], window: [1200, 200], lamp: [394, 126],
};
const PAGES = {
  poster: '/photos/', shelf: '/reading/', desk: '/writing/', laptop: '/repos/', tree: '/photos/',
  piano: '/listening/', dog: '/about/',
};
const SECTIONS = ['writing', 'reading', 'listening', 'repos', 'photos'];

const isPhone = () => test.info().project.name.endsWith('phone');
const night = (page) => page.evaluate(() => document.documentElement.classList.contains('night'));

// Show the whole room (a phone starts zoomed in), then find where a spot is on the screen
async function showAll(page) {
  await page.evaluate(() => {
    var w = svg.clientWidth, h = svg.clientHeight;
    s.k = Math.min(w / 1800, h / 800); s.x = (w - 1720 * s.k) / 2; s.y = (h - 800 * s.k) / 2; draw();
  });
}
async function spot(page, [x, y]) {
  return page.evaluate(([x, y]) => { const m = document.getElementById('cam').getScreenCTM(); return [m.a * x + m.e, m.d * y + m.f]; }, [x, y]);
}
async function press(page, at) {
  const [x, y] = await spot(page, at);
  await (isPhone() ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
}
// A touch screen has no hover, so the first tap on a link only zooms to it; the second opens it
const touchy = (page) => page.evaluate(() => touchy);
async function open(page, at) {
  const twice = isPhone() && await touchy(page);
  await press(page, at);
  if (twice) { await page.waitForTimeout(700); await press(page, at); }
}
const scale = (page) => page.evaluate(() => s.k);

let errors;
test.beforeEach(async ({ page, baseURL }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // Nothing outside the site is contacted: other addresses answer with an empty page
  await page.route((url) => url.origin !== baseURL, (r) => r.fulfill({ contentType: 'text/html', body: '' }));
  await page.addInitScript(() => { if (!localStorage.getItem('theme')) localStorage.setItem('theme', 'day'); });
});
test.afterEach(() => expect(errors).toEqual([]));

test('room: every object opens its page', async ({ page }) => {
  for (const name of Object.keys(PAGES)) {
    await test.step(name, async () => {
      await page.goto('/');
      await showAll(page);
      await open(page, SPOTS[name]);
      await expect(page).toHaveURL(PAGES[name]);
    });
  }
});

test('room: the shelf right behind the pianist still opens reading', async ({ page }) => {
  await page.goto('/');
  await showAll(page);
  await open(page, [640, 330]);
  await expect(page).toHaveURL('/reading/');
});

test('room: on a touch screen the first tap zooms to a link and shows its name', async ({ page }) => {
  await page.goto('/');
  test.skip(!(isPhone() && await touchy(page)), 'touch screens only');
  await showAll(page);
  const before = await scale(page);
  await press(page, SPOTS.shelf);
  await expect(page).toHaveURL('/');
  await expect(page.locator('#shelf')).toHaveClass(/on/);
  await expect.poll(() => scale(page)).toBeGreaterThan(before);
  await page.touchscreen.tap(195, 100);
  await expect(page.locator('.o.on')).toHaveCount(0);
});

test('room: starts zoomed out, and the buttons zoom and fit', async ({ page }) => {
  await page.goto('/');
  const start = await scale(page);
  await page.locator('#zin').click();
  expect(await scale(page)).toBeGreaterThan(start);
  await page.locator('#zout').click();
  await page.locator('#zout').click();
  expect(await scale(page)).toBeLessThan(start);
  await page.locator('#fit').click();
  expect(await scale(page)).toBeCloseTo(start, 5);
});

test('room: wheel zooms and a drag that ends on an object does not open it', async ({ page }) => {
  test.skip(isPhone(), 'mouse only');
  await page.goto('/');
  await showAll(page);
  const [x, y] = await spot(page, SPOTS.shelf);
  const before = await scale(page);
  await page.mouse.move(x, y);
  await page.mouse.wheel(0, -300);
  await expect.poll(() => scale(page)).toBeGreaterThan(before);
  await showAll(page);
  const [px, py] = await spot(page, SPOTS.shelf);
  const at = await page.evaluate(() => [s.x, s.y]);
  await page.mouse.move(px, py);
  await page.mouse.down();
  await page.mouse.move(px + 60, py + 30, { steps: 5 });
  await page.mouse.up();
  await expect(page).toHaveURL('/');
  expect(await page.evaluate(() => [s.x, s.y])).not.toEqual(at);
});

test('room: the names button shows every name', async ({ page }) => {
  await page.goto('/');
  await page.locator('#lab').click();
  await expect(page.locator('#stage')).toHaveClass(/labels/);
  await expect(page.locator('#lab')).toHaveAttribute('aria-pressed', 'true');
});

test('room: pianist starts and stops the music', async ({ page }) => {
  await page.goto('/');
  await showAll(page);
  await press(page, SPOTS.man);
  await expect(page.locator('#man')).toHaveText('stop music');
  await expect.poll(() => page.evaluate(() => ac.state)).toBe('running');
  await press(page, SPOTS.man);
  await expect(page.locator('#man')).toHaveText('play music');
  await expect.poll(() => page.evaluate(() => ac.state)).toBe('suspended');
});

test('room: the ball rolls when clicked, and the quiz link is on its label', async ({ page }) => {
  await page.goto('/');
  await showAll(page);
  const moved = () => page.evaluate(() => document.getElementById('ballmv').style.transform);
  expect(await moved()).toBe('');
  await press(page, SPOTS.ball);
  await expect.poll(moved).toMatch(/^translate\(220px/);
  await expect(page).toHaveURL('/');
  await expect(page.locator('a.qz')).toHaveAttribute('href', 'https://quiz.chinmaya.fyi');
});

test('room: light, window and the moon button switch day and night, and other pages follow', async ({ page }) => {
  await page.goto('/');
  await showAll(page);
  await press(page, SPOTS.lamp);
  expect(await night(page)).toBe(true);
  await page.goto('/writing/');
  await expect(page.locator('html')).not.toHaveClass(/day/);
  await page.goto('/');
  expect(await night(page)).toBe(true);
  await showAll(page);
  await press(page, SPOTS.window);
  expect(await night(page)).toBe(false);
  await page.goto('/writing/');
  await expect(page.locator('html')).toHaveClass(/day/);
  await page.goto('/');
  await page.locator('#night').click();
  expect(await night(page)).toBe(true);
});

for (const name of SECTIONS) {
  test(`${name}: shows only its own content, and the name goes back to the room`, async ({ page }) => {
    // A browser that still has an older stylesheet, which hid sections, must not use it for this page
    await page.route('**/assets/css/style.css', (r) => r.fulfill({ contentType: 'text/css', body: '.tab-section{display:none}' }));
    await page.goto(`/${name}/`);
    const section = page.locator('.tab-section');
    await expect(section).toHaveCount(1);
    await expect(section).toHaveAttribute('aria-label', new RegExp(name, 'i'));
    await expect(section.locator(name === 'photos' ? '.photo' : 'li a').first()).toBeVisible();
    await expect(page.locator('nav, .theme-btn, .about-btn')).toHaveCount(0);
    for (const tab of await page.locator('.sub-btn').all()) {
      await tab.click();
      await expect(page.locator('.sub-section:visible')).toHaveId(`sub-${await tab.getAttribute('data-sub')}`);
    }
    await page.locator('.site-name').click();
    await expect(page.locator('#stage')).toBeVisible();
  });
}

test('icons link to the right profiles', async ({ page }) => {
  for (const path of ['/', '/writing/', '/about/']) {
    await page.goto(path);
    const icons = page.locator('.social');
    await expect(icons).toHaveCount(3);
    expect(await icons.evaluateAll((l) => l.map((a) => a.href))).toEqual([
      'https://github.com/chinmayb',
      'https://www.linkedin.com/in/chinmaya-bharadwaj-95076224',
      'https://substack.com/@chinmayabharadwaj/notes',
    ]);
    for (const icon of await icons.all()) expect(Math.round((await icon.boundingBox()).width)).toBe(32);
  }
});
