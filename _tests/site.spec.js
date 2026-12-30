const { test, expect } = require('@playwright/test');

// One spot on each drawn object, in % of the room picture. They come from the picture, not from the
// page's own click areas, so a click area that drifts off its object fails here.
const WIDE = {
  poster: [52.2, 30.8], shelf: [35.6, 41.2], desk: [71.6, 64.4], laptop: [76.7, 56.9], tree: [86.4, 60.2],
  piano: [14.9, 60.3], man: [27.1, 62.8], dog: [42.1, 79.9], ball: [64.0, 81.4], window: [67.8, 43.1], lamp: [26.3, 28.4],
};
const TALL = {
  poster: [47.3, 44.3], shelf: [25.4, 47.6], desk: [64.0, 63.8], laptop: [73.0, 56.8],
  piano: [22.6, 70.2], man: [51.1, 69.8], dog: [49.9, 84.9], ball: [74.1, 79.2], window: [62.6, 27.3], lamp: [52.6, 25.9],
};
const PAGES = {
  poster: '/photos/', shelf: '/reading/', desk: '/writing/', laptop: '/repos/', tree: '/photos/',
  piano: '/listening/', dog: '/about/', ball: 'https://quiz.chinmaya.fyi/',
};
const LABELS = {
  photos: '/photos/', reading: '/reading/', writing: '/writing/', repos: '/repos/',
  listening: '/listening/', 'about me': '/about/', play: 'https://quiz.chinmaya.fyi/',
};
const SECTIONS = ['writing', 'reading', 'listening', 'repos', 'photos'];

const isPhone = () => test.info().project.name.endsWith('phone');
const night = (page) => page.evaluate(() => document.documentElement.classList.contains('night'));

async function spot(page, [x, y]) {
  const b = await page.locator('.img.day').boundingBox();
  return [b.x + b.width * x / 100, b.y + b.height * y / 100];
}
async function press(page, at) {
  const [x, y] = await spot(page, at);
  await (isPhone() ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
}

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
  for (const [name, at] of Object.entries(isPhone() ? TALL : WIDE)) {
    if (!PAGES[name]) continue;
    await test.step(name, async () => {
      await page.goto('/');
      await press(page, at);
      await expect(page).toHaveURL(PAGES[name]);
    });
  }
});

test('room: phone labels open their own page', async ({ page }) => {
  test.skip(!isPhone(), 'labels only show on hover on a desktop');
  for (const [text, url] of Object.entries(LABELS)) {
    await test.step(text, async () => {
      await page.goto('/');
      const b = await page.locator('.door:visible span', { hasText: new RegExp(`^${text}$`) }).boundingBox();
      await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
      await expect(page).toHaveURL(url);
    });
  }
});

test('room: the shelf right behind the pianist still opens reading', async ({ page }) => {
  test.skip(isPhone());
  await page.goto('/');
  await press(page, [31, 50.4]);
  await expect(page).toHaveURL('/reading/');
});

test('room: blur follows the mouse and clears', async ({ page }) => {
  test.skip(isPhone(), 'no hover on a phone');
  await page.goto('/');
  const blur = page.locator('.blur');
  await page.mouse.move(...await spot(page, WIDE.shelf));
  await expect(blur).toHaveCSS('opacity', '1');
  await page.mouse.move(...await spot(page, [60, 20]));
  await expect(blur).toHaveCSS('opacity', '0', { timeout: 1000 });
  // Clicking the light clears it even with the mouse still there
  await page.mouse.move(...await spot(page, WIDE.lamp));
  await expect(blur).toHaveCSS('opacity', '1');
  await press(page, WIDE.lamp);
  await expect(blur).toHaveCSS('opacity', '0', { timeout: 1000 });
});

test('room: pianist starts and stops the music', async ({ page }) => {
  await page.goto('/');
  const at = (isPhone() ? TALL : WIDE).man;
  await press(page, at);
  await expect(page.locator('#man')).toHaveText('stop music');
  await expect.poll(() => page.evaluate(() => ac.state)).toBe('running');
  await press(page, at);
  await expect(page.locator('#man')).toHaveText('play music');
  await expect.poll(() => page.evaluate(() => ac.state)).toBe('suspended');
});

test('room: light and window switch day and night, and other pages follow', async ({ page }) => {
  await page.goto('/');
  const at = isPhone() ? TALL : WIDE;
  await press(page, at.lamp);
  expect(await night(page)).toBe(true);
  await page.goto('/writing/');
  await expect(page.locator('html')).not.toHaveClass(/day/);
  await page.goto('/');
  expect(await night(page)).toBe(true);
  await press(page, at.window);
  expect(await night(page)).toBe(false);
  await page.goto('/writing/');
  await expect(page.locator('html')).toHaveClass(/day/);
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
