-- Provider Management SQL Scripts
-- These scripts help manage providers in the "I Need A..." platform
-- Use these queries in the Replit Database pane or via the execute_sql_tool

-- ==============================================================================
-- VIEWING PROVIDERS
-- ==============================================================================

-- View all pending providers (those who registered in beta mode)
SELECT 
  id,
  company_name,
  contact_name,
  email,
  phone,
  address_city,
  address_zip,
  status,
  subscription_status,
  created_at
FROM providers
WHERE status = 'pending_payment'
ORDER BY created_at DESC;

-- View all active providers
SELECT 
  id,
  company_name,
  contact_name,
  email,
  phone,
  address_city,
  address_zip,
  status,
  subscription_status,
  created_at
FROM providers
WHERE status = 'active'
ORDER BY created_at DESC;

-- View providers with their service count and coverage
SELECT 
  p.id,
  p.company_name,
  p.email,
  p.status,
  COUNT(DISTINCT ps.service_id) as service_count,
  COUNT(DISTINCT sc.zip_code) as zip_code_count,
  p.created_at
FROM providers p
LEFT JOIN provider_services ps ON p.id = ps.provider_id
LEFT JOIN service_coverage sc ON p.id = sc.provider_id
GROUP BY p.id, p.company_name, p.email, p.status, p.created_at
ORDER BY p.created_at DESC;

-- Get detailed view of a specific provider by email
SELECT 
  p.*,
  json_agg(DISTINCT jsonb_build_object(
    'service_id', s.id,
    'service_name', s.name
  )) as services,
  array_agg(DISTINCT sc.zip_code) as coverage_zip_codes
FROM providers p
LEFT JOIN provider_services ps ON p.id = ps.provider_id
LEFT JOIN services s ON ps.service_id = s.id
LEFT JOIN service_coverage sc ON p.id = sc.provider_id
WHERE p.email = 'example@email.com'  -- Replace with actual email
GROUP BY p.id;

-- ==============================================================================
-- STATISTICS
-- ==============================================================================

-- Provider statistics by status
SELECT 
  status,
  COUNT(*) as count,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) as percentage
FROM providers
GROUP BY status
ORDER BY count DESC;

-- Providers registered per day (last 30 days)
SELECT 
  DATE(created_at) as registration_date,
  COUNT(*) as providers_registered,
  COUNT(*) FILTER (WHERE status = 'active') as active_providers,
  COUNT(*) FILTER (WHERE status = 'pending_payment') as pending_providers
FROM providers
WHERE created_at > NOW() - INTERVAL '30 days'
GROUP BY DATE(created_at)
ORDER BY registration_date DESC;

-- ==============================================================================
-- CLEANUP OPERATIONS
-- ==============================================================================

-- Delete pending providers older than 30 days
-- WARNING: This permanently deletes data. Use with caution!
DELETE FROM providers 
WHERE status = 'pending_payment' 
AND created_at < NOW() - INTERVAL '30 days';

-- Delete pending providers older than 60 days
DELETE FROM providers 
WHERE status = 'pending_payment' 
AND created_at < NOW() - INTERVAL '60 days';

-- Delete pending providers older than 90 days
DELETE FROM providers 
WHERE status = 'pending_payment' 
AND created_at < NOW() - INTERVAL '90 days';

-- Mark old pending providers as expired (alternative to deletion)
-- First, you would need to add an 'expired' status to your schema
UPDATE providers
SET status = 'expired'
WHERE status = 'pending_payment' 
AND created_at < NOW() - INTERVAL '30 days';

-- ==============================================================================
-- MANUAL PROVIDER MANAGEMENT
-- ==============================================================================

-- Manually activate a provider (skip payment - useful for beta testers)
UPDATE providers
SET 
  status = 'active',
  subscription_status = 'active'
WHERE email = 'example@email.com';  -- Replace with actual email

-- Deactivate a provider
UPDATE providers
SET 
  status = 'inactive',
  subscription_status = 'canceled'
WHERE email = 'example@email.com';  -- Replace with actual email

-- Reactivate a provider
UPDATE providers
SET 
  status = 'active',
  subscription_status = 'active'
WHERE email = 'example@email.com';  -- Replace with actual email

-- ==============================================================================
-- EXPORT DATA
-- ==============================================================================

-- Get email list of all pending providers (for sending activation reminders)
SELECT email, company_name, contact_name
FROM providers
WHERE status = 'pending_payment'
ORDER BY created_at DESC;

-- Get email list of all active providers
SELECT email, company_name, contact_name
FROM providers
WHERE status = 'active'
ORDER BY created_at DESC;

-- Export provider data with all details (for backup or analysis)
SELECT 
  p.id,
  p.company_name,
  p.contact_name,
  p.email,
  p.phone,
  p.address_street,
  p.address_city,
  p.address_zip,
  p.status,
  p.subscription_status,
  p.is_promotional_pricing,
  COUNT(DISTINCT ps.service_id) as service_count,
  COUNT(DISTINCT sc.zip_code) as zip_code_count,
  p.created_at
FROM providers p
LEFT JOIN provider_services ps ON p.id = ps.provider_id
LEFT JOIN service_coverage sc ON p.id = sc.provider_id
GROUP BY p.id
ORDER BY p.created_at DESC;

-- ==============================================================================
-- TROUBLESHOOTING
-- ==============================================================================

-- Find providers with no services
SELECT p.id, p.company_name, p.email, p.status
FROM providers p
LEFT JOIN provider_services ps ON p.id = ps.provider_id
WHERE ps.provider_id IS NULL;

-- Find providers with no coverage areas
SELECT p.id, p.company_name, p.email, p.status
FROM providers p
LEFT JOIN service_coverage sc ON p.id = sc.provider_id
WHERE sc.provider_id IS NULL;

-- Find duplicate email addresses
SELECT email, COUNT(*) as count
FROM providers
GROUP BY email
HAVING COUNT(*) > 1;

-- ==============================================================================
-- NOTES
-- ==============================================================================
-- 
-- To use these scripts:
-- 1. Copy the query you want to run
-- 2. Open the Replit Database pane
-- 3. Paste and execute the query
-- 
-- OR use the execute_sql_tool in the agent interface
-- 
-- Always test DELETE/UPDATE queries with a SELECT first to verify
-- which records will be affected!
