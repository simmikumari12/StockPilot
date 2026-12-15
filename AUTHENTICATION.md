# Authentication

Routes:

- `/login` — email/password and configured Google OAuth
- `/signup` — account creation with email verification support
- `/forgot-password` — recovery email
- `/reset-password` — password update from a recovery session
- `/auth/callback` — SSR code exchange
- `/onboarding` — profile, organization, and demo-workspace choice

`proxy.ts` refreshes Supabase cookies and performs optimistic redirects. Server-side data authorization remains in PostgreSQL RLS and security-definer functions; proxy redirects are not the security boundary.

The onboarding RPC creates the organization, owner membership, profile, and settings in one transaction. Demo seeding can be added to that transaction when a workspace seed is selected.
