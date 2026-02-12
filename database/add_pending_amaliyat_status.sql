-- Migration: Add pending_amaliyat status to groups table
-- Date: 2026-01-09
-- Description: Adds pending_amaliyat status to enable amaliyat review workflow

-- Update groups table status enum to include pending_amaliyat
ALTER TABLE `groups` 
MODIFY COLUMN `status` ENUM(
  'draft',
  'pending_check',
  'pending_amaliyat',
  'checked',
  'approved',
  'in_operation',
  'completed',
  'rejected'
) DEFAULT 'draft';

-- Note: This migration adds the 'pending_amaliyat' status between 'pending_check' and 'approved'
-- New workflow: Wakil creates → pending_check → Checker approves → pending_amaliyat → Amaliyat approves → approved
