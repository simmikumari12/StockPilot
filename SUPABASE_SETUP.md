# Supabase setup

StockPilot v0.3 uses the Supabase publishable key in the browser and the SSR client on the server. No service-role key is required by the application.

## Apply migrations

```sh
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

The migrations in `supabase/migrations/` are additive. Review them before applying to an existing project; they do not drop or overwrite application data.

## Authentication dashboard configuration

In Authentication → Providers, enable Email. Decide whether email confirmation is required for the project. If Google is enabled, add the Google client ID and secret there; StockPilot only renders the OAuth action when the public Supabase configuration exists.

In Authentication → URL Configuration, set the Site URL to `NEXT_PUBLIC_APP_URL` and add:

```text
http://localhost:3000/auth/callback
http://127.0.0.1:3000/auth/callback
https://YOUR_PRODUCTION_DOMAIN/auth/callback
```

For Google, set the provider callback URL shown by Supabase (normally `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`) in Google Cloud Console, then add the same redirect URLs above in Supabase.

## Realtime

Migration `202612150007_realtime.sql` adds the business tables to `supabase_realtime`. If the project already has a custom publication, add `inventory`, `stock_reports`, `restock_requests`, `purchase_orders`, `notifications`, and `activity_logs` in Database → Publications.

## Local modes

Use `NEXT_PUBLIC_DATA_MODE=local` for the self-contained synthetic demo. Use `NEXT_PUBLIC_DATA_MODE=supabase` for authenticated cloud workspaces. Cloud mode never reads or writes the legacy shared demo snapshot and requires the migrations to be applied.
