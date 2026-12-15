Act as a senior full-stack engineer, database architect,
and application security engineer.

You are working on an existing Next.js application called
StockPilot, an inventory intelligence and operations
automation platform for property management businesses.

We are implementing StockPilot v0.3.

The existing application includes:

- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui
- Zustand
- Recharts
- QR code generation
- Browser voice recognition
- Inventory management
- Stock reports
- Restocking workflows
- Demand forecasting simulation
- Synthetic property data
- Optional shared demo mode

Your responsibility is to integrate Supabase PostgreSQL,
authentication, secure persistence and real-time updates
into the existing application.

Preserve the existing frontend design and functionality,
including all recent UI improvements.

Inspect the actual repository before implementing.

Do not rebuild the application from scratch.

Implement the changes directly in the repository.

=========================================================
1. CODEBASE AUDIT
=========================================================

Inspect:

- package.json
- app/
- components/
- store/app-store.ts
- lib/services/
- lib/mock-data/
- types/
- Existing reporting workflows
- Existing shared demo synchronization
- Existing tests
- Environment variable configuration

Understand the current data flow and state management.

Identify which data must become persistent and which
state should remain client-side.

Preserve existing user changes.

=========================================================
2. SUPABASE INTEGRATION
=========================================================

Install compatible versions of:

@supabase/supabase-js
@supabase/ssr

Use the package manager already associated with the project.

If pnpm is unavailable globally, use:

npx --yes pnpm add @supabase/supabase-js @supabase/ssr

Create a maintainable Supabase architecture.

Suggested files:

lib/supabase/client.ts
lib/supabase/server.ts
lib/supabase/proxy.ts
lib/supabase/database.types.ts
lib/supabase/config.ts

Use the current Supabase SSR authentication patterns
compatible with the installed Next.js version.

Use browser and server clients appropriately.

Read:

NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
NEXT_PUBLIC_APP_URL

Validate configuration safely.

Never expose secret keys or privileged credentials
to the browser.

Never print secrets into terminal logs.

Create .env.example containing placeholders.

Ensure .env.local remains excluded from Git.

Do not overwrite existing environment variables.

=========================================================
3. DATABASE ARCHITECTURE
=========================================================

Design a normalized PostgreSQL database supporting
multiple organizations and properties.

Create version-controlled SQL migrations inside:

supabase/migrations/

Create the following tables:

organizations
profiles
organization_members
properties
property_assignments
product_categories
products
inventory
inventory_transactions
stock_reports
stock_report_items
restock_requests
restock_request_items
suppliers
supplier_products
purchase_orders
purchase_order_items
anomalies
notifications
activity_logs
organization_settings
property_qr_tokens

Use appropriate:

- UUID primary keys
- Foreign keys
- Unique constraints
- Check constraints
- Created and updated timestamps
- Indexes
- Cascading behavior where appropriate
- Organization ownership
- Data validation

Use numeric types for monetary values.

Prevent negative inventory quantities.

Prevent duplicate inventory records for the same
property and product.

Keep existing human-readable identifiers such as
HVN-1001 as display codes.

Ensure foreign keys cannot create cross-organization
relationships.

Use generated or validated TypeScript database types.

Document the schema.

=========================================================
4. AUTHENTICATION
=========================================================

Implement:

- Sign up
- Sign in
- Sign out
- Email verification flow
- Forgot password
- Reset password
- Session persistence
- Session refresh
- Protected application routes
- Authentication callback
- Profile management

Create premium authentication pages consistent with
the existing StockPilot design system.

Routes:

/login
/signup
/forgot-password
/reset-password
/auth/callback
/onboarding

Add Google OAuth support with clear configuration
instructions.

Only display functional OAuth options when configured.

Do not create fake successful authentication.

Use verified server-side authentication checks.

Protect application data at both the database and
application layers.

=========================================================
5. ORGANIZATION ONBOARDING
=========================================================

When a user signs up, support:

1. Creating an organization.
2. Setting their display name.
3. Selecting an organization name.
4. Choosing an empty workspace or a synthetic demo workspace.

The organization creator should become its owner.

Create the organization and initial membership securely
in one transaction.

For the demo onboarding option, generate:

- 50 synthetic Atlanta properties
- Existing product catalog
- Existing suppliers
- Synthetic inventory
- Existing restocking requests
- Synthetic historical activity
- Simulated staff records

Do not create fake authenticated user accounts.

Use separate demo staff records where appropriate.

Allow synthetic data initialization only once per
workspace unless explicitly reset by its owner.

Ensure every newly registered organization receives
its own isolated data.

Do not hardcode Simmi Kumari as the identity of every
authenticated user.

Use the authenticated user's profile.

=========================================================
6. ROLE-BASED ACCESS CONTROL
=========================================================

Implement the following roles:

Owner
Admin
Operations Manager
Housekeeping
Viewer

OWNER

- Full organization management
- Manage members
- Manage inventory
- Manage settings
- Approve purchasing
- Access analytics

ADMIN

- Manage properties
- Manage inventory
- Manage non-owner members
- Review reports
- Approve requests

OPERATIONS MANAGER

- Manage inventory
- Review reports
- Approve restocking
- Access forecasting and analytics

HOUSEKEEPING

- View assigned properties
- Submit stock reports
- View permitted reporting history
- Cannot approve purchases
- Cannot access financial management

VIEWER

- Read-only access to permitted dashboard data
- No inventory modifications
- No approval privileges

Enforce permissions in PostgreSQL as well as the UI.

Prevent users from changing their own role.

Protect owner membership and role transitions.

=========================================================
7. ROW LEVEL SECURITY
=========================================================

Enable Row Level Security on all exposed application
tables.

Create explicit policies for:

SELECT
INSERT
UPDATE
DELETE

Use auth.uid() and verified organization membership.

Ensure:

- Users cannot access another organization's records.
- Housekeeping users cannot view unassigned properties.
- Users cannot promote themselves.
- Unauthenticated users cannot read private inventory.
- QR token holders cannot access management records.
- Audit logs cannot be modified by ordinary users.
- Financial information is restricted appropriately.

Ensure restricted columns are protected through
appropriate database grants, views, or server APIs.

Avoid recursive RLS policies.

Use security definer functions only when genuinely needed.

For privileged functions:

- Set a safe search_path.
- Validate the calling identity.
- Validate organization membership.
- Restrict execution privileges.
- Avoid accepting unverified ownership parameters.

Write automated tests covering tenant isolation
and role restrictions.

=========================================================
8. SECURE QR REPORTING
=========================================================

The current QR reporting route uses predictable property
identifiers.

Upgrade it to use secure, randomly generated,
property-scoped reporting tokens.

Example:

/report/[secureToken]

Requirements:

- Cryptographically random tokens
- Store token hashes in the database
- Support token rotation
- Support token revocation
- Configurable expiration
- Restrict access to one property
- Rate limiting
- Server-side payload validation
- Replay and duplicate-submission protection

Only return the minimum property and product information
needed to submit a report.

Anonymous reporting must never expose:

- Full inventory database
- Supplier costs
- Financial information
- Other properties
- Organization membership information
- Private activity history

Preserve the existing mobile reporting experience.

Allow a housekeeping employee to scan a QR code,
speak or type a report, review extracted quantities,
and submit it without requiring a management account
when anonymous reporting is enabled.

Do not put privileged Supabase credentials in
client-side code.

=========================================================
9. PERSISTENT INVENTORY MANAGEMENT
=========================================================

Replace demo-only inventory mutations with database-backed
operations in authenticated cloud mode.

Implement:

- Fetch inventory
- Add inventory
- Adjust inventory
- Record consumption
- Update thresholds
- Fetch transaction history
- Create restocking requests
- Manage product information

Every inventory change must create an inventory
transaction record.

Track:

- Property
- Product
- Previous quantity
- New quantity
- Quantity difference
- Reason
- Actor
- Timestamp
- Source report or purchase order

Use database transactions and row locking where necessary.

Prevent lost updates during concurrent modifications.

Ensure failed operations do not create partial data.

=========================================================
10. ATOMIC STOCK REPORT PROCESSING
=========================================================

Create a secure PostgreSQL function or equivalent
transactional server operation to process stock reports.

When a report is submitted:

1. Validate the reporting token or authenticated identity.
2. Validate the property.
3. Validate each reported product.
4. Validate quantity types and values.
5. Create the stock report.
6. Create stock report items.
7. Update remaining inventory where applicable.
8. Identify products below thresholds.
9. Create appropriate restocking requests.
10. Create inventory transactions.
11. Create activity log entries.
12. Create manager notifications.
13. Commit all changes together.

If any operation fails, roll back the transaction.

Preserve the semantic difference between:

Remaining quantity
Additional quantity requested
Out of stock
Unknown quantity

"We need four more towels" must not set the existing
towel quantity to four.

Require clarification for unknown quantities.

Prevent accidental duplicate submissions using
idempotency keys.

Ensure concurrent reports cannot silently overwrite
newer inventory counts.

=========================================================
11. RESTOCKING AND PURCHASE ORDERS
=========================================================

Persist the existing restocking lifecycle:

Pending
Approved
Ordered
In transit
Delivered
Rejected

Enforce valid status transitions on the server.

Allow only authorized roles to approve or reject requests.

Validate product quantities and unit costs on the server.

When an order is delivered:

- Update inventory.
- Record inventory transactions.
- Create an activity log.
- Record delivery timestamp.
- Update purchase order status.
- Notify relevant users.

Perform these changes atomically.

Guarantee that marking an order delivered multiple
times cannot increment inventory multiple times.

Add tests for duplicate delivery and concurrent attempts.

=========================================================
12. REAL-TIME SYNCHRONIZATION
=========================================================

Implement Supabase Realtime for relevant authorized
workspace changes.

Synchronize:

- Inventory updates
- New stock reports
- Restocking requests
- Purchase order status
- Notifications
- Activity records

Ensure that a report submitted from a phone appears
on an authorized manager's desktop dashboard without
requiring manual refresh.

Subscribe only to records the user is authorized to see.

Clean up subscriptions when components unmount or
organizations change.

Implement reconnection and data reconciliation.

Use targeted updates or query invalidation.

Avoid subscribing to unnecessary data.

Avoid duplicating records when both a mutation and
a realtime event update the same state.

Document any required Supabase dashboard configuration
or publication changes.

=========================================================
13. STATE MANAGEMENT
=========================================================

Keep Zustand for appropriate UI state:

- Sidebar preference
- Filters
- Selected property
- UI preferences
- Temporary form drafts

Use PostgreSQL as the source of truth for persistent
business data in cloud mode.

Create a service or repository layer.

Suggested structure:

lib/repositories/
  properties.ts
  inventory.ts
  reports.ts
  restocking.ts
  suppliers.ts
  organizations.ts
  notifications.ts
  activity.ts
  profiles.ts

Maintain explicit separation between:

- Local synthetic demonstration mode
- Authenticated Supabase cloud mode

Use a configuration variable:

NEXT_PUBLIC_DATA_MODE=local

or

NEXT_PUBLIC_DATA_MODE=supabase

Disable the existing unauthenticated shared snapshot
endpoint in Supabase mode.

Never silently fall back to demo data when a cloud
request fails.

Never store private cloud inventory snapshots in the
existing shared demo localStorage key.

Clear sensitive client state on logout and organization
switching.

=========================================================
14. AUTHENTICATION UI AND ONBOARDING DESIGN
=========================================================

Maintain the existing premium emerald design language.

Create an elegant login experience with:

- StockPilot logo
- Email field
- Password field
- Password visibility toggle
- Forgot password link
- Sign in button
- Create account link
- Google OAuth when configured
- Form validation
- Loading and error states

Create a refined onboarding experience:

Step 1: Your profile
Step 2: Organization details
Step 3: Workspace setup
Step 4: Welcome to StockPilot

Include an optional demo data selection.

Do not impose unnecessary onboarding questions.

Ensure all authentication pages work on mobile.

=========================================================
15. ERROR HANDLING AND SECURITY
=========================================================

Implement:

- Zod input validation
- Server-side authorization
- Safe error messages
- Loading skeletons
- Retry states
- Mutation failure recovery
- Duplicate submission prevention
- Secure session handling
- Organization isolation
- Rate limits for public reporting endpoints

Never log passwords, access tokens, secret keys,
or full reporting tokens.

Do not expose raw database errors to users.

Do not expose credentials in Git or screenshots.

Do not use client-supplied prices as authoritative.

Do not allow untrusted input to determine user roles
or organization access.

=========================================================
16. DATABASE MIGRATIONS AND SETUP
=========================================================

Create version-controlled migrations such as:

supabase/migrations/
  202612150001_initial_schema.sql
  202612150002_indexes.sql
  202612150003_rls_policies.sql
  202612150004_inventory_functions.sql
  202612150005_reporting_functions.sql
  202612150006_restocking_functions.sql
  202612150007_realtime.sql
  202612150008_demo_workspace.sql

Use the appropriate migration naming conventions.

Create a documented setup workflow.

Provide:

- Migration installation instructions
- Supabase CLI instructions
- SQL Editor instructions where feasible
- Authentication redirect URL configuration
- Google OAuth configuration instructions
- Realtime configuration instructions
- Demo organization creation instructions
- Local development instructions

Do not execute destructive migrations against an
existing remote database.

Do not delete or overwrite existing cloud data.

Do not require me to manually construct SQL schemas.

=========================================================
17. TESTING
=========================================================

Add meaningful tests covering:

Authentication
Organization creation
Tenant isolation
Role permissions
QR token validation
Inventory adjustments
Stock report submission
Duplicate submissions
Restock request approval
Purchase order delivery
Duplicate delivery protection
Concurrent updates
Logout state cleanup
Real-time synchronization

Test with at least two independent organizations
and multiple roles when a local database is available.

Run:

npx --yes pnpm exec tsc --noEmit
npx --yes pnpm build

Run existing tests and new tests.

Use a disposable local Supabase environment when
available.

Do not run destructive tests against a production
or personal remote database.

Verify that the existing local demo mode still works.

If cloud credentials or infrastructure are unavailable,
complete all independent code and migration work.

Clearly distinguish implemented functionality from
functionality verified against a live database.

=========================================================
18. DOCUMENTATION
=========================================================

Create or update:

README.md
SUPABASE_SETUP.md
DATABASE_SCHEMA.md
AUTHENTICATION.md
SECURITY.md
V0.3_CHANGELOG.md
.env.example

Include a Mermaid entity relationship diagram.

Document:

- Database relationships
- Authentication flow
- Roles and permissions
- Secure QR reporting
- Inventory transaction lifecycle
- Real-time subscriptions
- Environment variables
- Local demo versus cloud mode
- Known limitations

=========================================================
19. FINAL COMPLETION REPORT
=========================================================

When finished, provide:

1. Implementation summary.
2. Files created and modified.
3. Database tables created.
4. Migration files.
5. Authentication routes.
6. Security policies.
7. Dependencies installed.
8. Test and build results.
9. Remaining manual Supabase configuration.
10. Exact next steps for me to run the application.

Implement the changes directly.

Do not stop after generating a plan.

Do not ask me to make routine implementation decisions.

Do not invent successful database connections or tests.

Preserve the existing application design and functionality.

Begin now.