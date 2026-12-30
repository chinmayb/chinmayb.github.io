const { defineConfig } = require('@playwright/test');

const desktop = { viewport: { width: 1440, height: 810 } };
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true };

module.exports = defineConfig({
  testMatch: '*.spec.js',
  fullyParallel: true,
  workers: 4,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://127.0.0.1:4173', screenshot: 'only-on-failure' },
  // .site is the built site, see `make test-ui`
  webServer: { command: 'python3 -m http.server 4173 --bind 127.0.0.1 -d .site', url: 'http://127.0.0.1:4173', stderr: 'ignore' },
  projects: [
    { name: 'chrome-desktop', use: { browserName: 'chromium', ...desktop } },
    { name: 'chrome-phone', use: { browserName: 'chromium', ...phone, isMobile: true } },
    { name: 'firefox-desktop', use: { browserName: 'firefox', ...desktop } },
    { name: 'firefox-phone', use: { browserName: 'firefox', ...phone } },
  ],
});
