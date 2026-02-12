-- Add transport_company_id column to umrah_activities table
-- This allows linking umrah activities to specific transport companies

ALTER TABLE `umrah_activities`
ADD COLUMN `transport_company_id` INT(11) DEFAULT NULL AFTER `vehicle_type`,
ADD COLUMN `vehicle_matricule` VARCHAR(50) DEFAULT NULL COMMENT 'Vehicle license plate number' AFTER `driver_phone`;

-- Add foreign key constraint (optional, can be commented out if you want flexibility)
-- ALTER TABLE `umrah_activities`
-- ADD CONSTRAINT `fk_umrah_transport_company`
-- FOREIGN KEY (`transport_company_id`) REFERENCES `transport_companies`(`id`) ON DELETE SET NULL;
