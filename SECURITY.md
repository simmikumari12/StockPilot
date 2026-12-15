# Security model

Roles are `owner`, `admin`, `operations_manager`, `housekeeping`, and `viewer`. RLS policies restrict every exposed table by active organization membership. Housekeeping access to properties is assignment-scoped; management tables and QR tokens are never public.

QR links contain random 256-bit tokens. Only SHA-256 hashes are stored. Tokens may expire or be revoked, and reporting is processed through a security-definer function with server validation and an idempotency key. Public responses contain only the property identity and product names/units needed to submit a report.

The application does not log passwords, access tokens, secret keys, or full QR tokens. Cloud mode does not use the local demo storage key or the unauthenticated shared snapshot route.
