# Repository Guidelines

## Project Structure & Module Organization

`server.js` configures Express, serves `public/`, and mounts the API routers. `config.js` contains shop settings, GST slabs, and coupon definitions. Keep HTTP handling in `routes/` and business logic in `lib/`. For example, `routes/orders.js` calls `lib/pricing.js`, `lib/inventory.js`, and `lib/ledger.js` during checkout.

The browser uses `public/index.html`, `public/js/app.js`, and `public/css/style.css`. `lib/store.js` reads and writes `data/db.json`. The architecture diagram is in `docs/architecture.svg`.

## Build, Test, and Development Commands

- `npm install` installs the dependencies declared in `package.json`.
- `npm start` launches the server on port 3000 by default. Set `PORT` to change it.
- `npm test` currently prints a placeholder message and exits with failure. There is no configured test suite or build step.

Local orders and settlements modify `data/db.json`. Use a disposable copy of the repository or back up the data before exercising write endpoints.

## Coding Style & Naming Conventions

Follow the existing CommonJS style in server files with `require()` and `module.exports` or `exports`. Use two-space indentation, semicolons, and single-quoted JavaScript strings where practical. Use camelCase for functions and variables and lowercase filenames such as `inventory.js`. Keep route handlers focused on request handling and put reusable calculations in `lib/`. No formatter or linter is configured in `package.json`.

## Testing Guidelines

No testing framework or coverage threshold is configured. When adding tests, use a `test/` directory with names such as `inventory.test.js` and document the runner in `package.json`. Cover checkout totals, coupon boundaries, stock deduction and cancellation, date ranges, and settlement balances. Use temporary fixtures so tests never alter the working data file.

## Commit & Pull Request Guidelines

The available checkout has no Git history, so no commit convention could be confirmed. Use short, descriptive commit subjects. In pull requests, summarize the behavior change, list checks performed, and link the relevant issue when available. Include screenshots for changes to the POS or invoice layout and call out changes to stored data or calculations.
