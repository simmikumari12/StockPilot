# StockPilot authentication repair

Extract this archive into a fresh folder. Keep your old working tree and its Git history. Copy your existing .env.local into this folder beside package.json. Check .env.example for the variable names. Never put a Google client secret or Supabase service key in this file.

From the extracted folder run:

    npx --yes pnpm install
    npx --yes pnpm dev -p 3000

Use http://localhost:3000/login throughout. Stop any old development server first. Keep the Supabase Site URL at http://localhost:3000 for local testing. Allow these exact redirect URLs in Supabase Authentication URL Configuration:

- http://localhost:3000/auth/callback
- http://localhost:3000/auth/callback?next=/reset-password

Keep the Google Cloud redirect URI set to the provider callback supplied by Supabase. Open recovery links in the browser where you requested them. Request a fresh link after switching builds.

## Your existing account

Use Continue with Google, then Settings → Account security → Save password. Choose a dedicated StockPilot password. If prompted, enter the verification code and save again. Sign out and try email/password with the same email. Check that the same organization opens. A Google login by itself does not create a StockPilot password.

Email code is the default login choice. In Supabase Auth email templates, include {{ .Token }} in both Magic Link and Confirm signup. Preserve existing confirmation links as a fallback. For recipients outside your Supabase team configure custom SMTP. Use NEXT_PUBLIC_ENABLE_EMAIL_OTP=false to hide the login code option. Google-only users set their own StockPilot password after the OAuth callback. The metadata flag only controls this prompt and is never used for authorization.

## Database

This branch includes 009 for demo seeding and 010 for workspace names and safe retries. Review pending migrations with npx supabase db push --remote --dry-run from a linked checkout of this branch before applying them. Do not replay migrations, reset the database or create another account to troubleshoot.

## Tests with local fixtures only

For in-memory PostgreSQL tests from the project root run npm --prefix tests/postgres install --ignore-scripts then npm --prefix tests/postgres test. These tests stub the Auth schema and never connect to the hosted project.

In a separate scratch copy without .env.local or other live credentials, use a spare local environment. Install Python Playwright and Chromium. Set these variables for both build and start:

    export NEXT_PUBLIC_DATA_MODE=supabase NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:5558 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=demo-test NEXT_PUBLIC_ENABLE_GOOGLE_AUTH=true NEXT_PUBLIC_ENABLE_EMAIL_OTP=true
    npx --yes pnpm build
    npx --yes pnpm start -H 127.0.0.1 -p 3090

In another terminal in the same folder run python3 tests/auth_mock.py. The fixture runs only on loopback. It tests UI transitions and cookie handling with simulated API responses. It does not verify real credentials, OAuth consent, delivery of emails, database policies, or hosted Realtime events. The older tests/workflow.py targets shared demo mode only.
