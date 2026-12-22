# Browser regression tests

The browser suite uses Playwright with Chromium in CI. It checks initial rendering, module discovery search, target compatibility display, explicit permission grant/revoke interaction, Smart Forms validation, and SHA-256 output.

The Playwright web server now serves the built production bundle through Vite preview rather than the development server. The `test:e2e` script builds first, then runs the browser suite. Run locally after installing the optional test runner and browser:

```sh
npm install --no-save --package-lock=false @playwright/test
npx playwright install chromium
npm run test:e2e
```

The test runner is installed ephemerally in CI; it is not a runtime dependency and does not change the production bundle. Browser tests are regression checks, not a penetration test or security certification.
