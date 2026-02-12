-- Add vehicle_matricule column to umrah_activities table
ALTER TABLE `umrah_activities` 
ADD COLUMN `vehicle_matricule` varchar(50) DEFAULT NULL COMMENT 'Vehicle license plate number' 
AFTER `vehicle_type`;

-- Show the updated table structure
DESCRIBE umrah_activities;
