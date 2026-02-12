-- Migration to add vehicle_matricule column to umrah_activities table
-- Run this on both local and server databases

ALTER TABLE `umrah_activities` 
ADD COLUMN `vehicle_matricule` VARCHAR(50) DEFAULT NULL 
AFTER `driver_phone`;

-- Update the table comment to reflect the new column
ALTER TABLE `umrah_activities` 
COMMENT='Umrah activities with vehicle, driver assignment and matricule';
