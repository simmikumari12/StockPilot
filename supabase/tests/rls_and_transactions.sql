-- Run in a disposable Supabase project with pgTAP enabled.
-- These assertions are intentionally data-independent smoke checks for the v0.3 contract.
begin;
select plan(7);
select has_table('public', 'organizations', 'organizations exists');
select has_table('public', 'inventory_transactions', 'inventory transactions exist');
select has_function('public', 'adjust_inventory', ARRAY['uuid','integer','text','text'], 'inventory adjustment function exists');
select has_function('public', 'process_stock_report', ARRAY['text','jsonb','text'], 'atomic report function exists');
select has_function('public', 'deliver_purchase_order', ARRAY['uuid','text'], 'atomic delivery function exists');
select has_function('public', 'validate_qr_token', ARRAY['text'], 'QR validation function exists');
select has_function('public', 'qr_reporting_context', ARRAY['text'], 'QR reporting context function exists');
select * from finish();
rollback;
