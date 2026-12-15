# StockPilot • inventory operations demo

Next.js, TypeScript, Zustand and Recharts. Includes the v0 dashboard and property directory, mobile reporting, inventory controls, procurement, analytics, and supporting views. All records are synthetic.

## Run on a Mac

Install Node.js 24 and pnpm. In the extracted project directory run:

```sh
pnpm install
pnpm dev
```

Open http://localhost:3000. By default each browser stores its own data. Use the same tab to follow the workflow. Settings resets the demo.

## Demo in 90 seconds

1. Open Properties → Midtown Loft → Generate QR code → Open staff view.
2. Choose Use example report, then Review items. Confirm two toilet rolls remaining, shampoo out, and four extra bath towels requested. Check every field before submitting. Speech recognition depends on browser support and microphone permission. Use HTTPS or localhost for voice. The browser may send audio to a speech provider.
3. Submit and click Review restocking. Approve the newest Midtown Loft request, mark it ordered, in transit, then delivered. The four towels are added only on delivery. Check Activity Log and Inventory.
4. Open Demand Forecasting and adjust occupancy and supplier lead time. The chart uses seeded seasonal demand. The order covers the forecast horizon plus lead time and a buffer, less stock on hand. Pending deliveries are excluded.

## Two devices on a trusted private network

Use only disposable synthetic data. Shared mode has no authentication or roles. Anyone who can reach it can read or change the entire workspace. Keep it off the public internet. Requires one Node process with a persistent writable working directory. Do not enable it on serverless hosting.

Stop the dev server. In the project directory run:

```sh
echo NEXT_PUBLIC_SHARED_DEMO=1 > .env.local
pnpm build
pnpm start -H 0.0.0.0
```

Open the app on your laptop using its local Wi-Fi IP address instead of localhost, for example http://192.168.1.20:3000. QR codes use this origin. Scan with a phone on the same network. Use typed input over plain LAN HTTP. Wait a few seconds between devices. Shared mode saves a snapshot in .stockpilot.json and polls every 1.8 seconds. Edits are optimistic. A conflict or network failure requires reloading and checking the last change. Use separate browser profiles for local and shared demos.

## Verification

Run pnpm build for production compilation and type checking. With a disposable shared instance running on port 3000, run the optional browser regression test in another terminal:

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/workflow.py
```

The test submits a report and receives an order. It uses two separate browser contexts and checks the remaining and requested quantities. Override STOCKPILOT_URL or CHROME_BIN if needed.

## Scope

This is a demo. The assistant and transcript parsing use rules. Unrecognized products may be omitted. The forecast is a simulation without a trained ML model. Alerts are in-app only. Supplier and team views are directories. Approvals do not place external orders. No Supabase, FastAPI, live LLM or automated emails are configured. Before using real data, implement authentication, property-scoped reporting tokens, a transactional database and server-side validation.
# StockPilot

See [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) for v0.3 cloud setup, [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) for the database model, [AUTHENTICATION.md](./AUTHENTICATION.md) for auth routes, and [SECURITY.md](./SECURITY.md) for the threat model.
