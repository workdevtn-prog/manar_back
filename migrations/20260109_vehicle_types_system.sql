-- Migration: Vehicle Types Management System
-- Date: 2026-01-09
-- Description: Add vehicle types table and link companies to vehicle types with checkboxes

-- 1. Create vehicle_types table (global vehicle types managed by admin)
CREATE TABLE IF NOT EXISTS `vehicle_types` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `vehicle_name` VARCHAR(100) NOT NULL UNIQUE,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_vehicle_name` (`vehicle_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Insert default vehicle types
INSERT INTO `vehicle_types` (`vehicle_name`) VALUES
('Bus'),
('Van'),
('Car'),
('Minibus'),
('Coaster'),
('Hiace')
ON DUPLICATE KEY UPDATE vehicle_name = vehicle_name;

-- 3. Create company_vehicle_types junction table (many-to-many relationship)
CREATE TABLE IF NOT EXISTS `company_vehicle_types` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `company_id` INT(11) NOT NULL,
  `vehicle_type_id` INT(11) NOT NULL,
  `number_of_seats` INT(11) NULL,
  `vehicles_available` INT(11) DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_company_vehicle` (`company_id`, `vehicle_type_id`),
  FOREIGN KEY (`company_id`) REFERENCES `transport_companies`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`vehicle_type_id`) REFERENCES `vehicle_types`(`id`) ON DELETE CASCADE,
  INDEX `idx_company_id` (`company_id`),
  INDEX `idx_vehicle_type_id` (`vehicle_type_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Migrate existing transport_vehicles data to new system
-- First, ensure all existing vehicle types are in vehicle_types table
INSERT IGNORE INTO `vehicle_types` (`vehicle_name`)
SELECT DISTINCT `vehicle_type` 
FROM `transport_vehicles` 
WHERE `vehicle_type` IS NOT NULL AND `vehicle_type` != '';

-- Then migrate the relationships to company_vehicle_types
INSERT INTO `company_vehicle_types` (`company_id`, `vehicle_type_id`, `number_of_seats`, `vehicles_available`)
SELECT 
  tv.`company_id`,
  vt.`id` as vehicle_type_id,
  tv.`number_of_seats`,
  tv.`vehicles_available`
FROM `transport_vehicles` tv
INNER JOIN `vehicle_types` vt ON tv.`vehicle_type` = vt.`vehicle_name`
ON DUPLICATE KEY UPDATE 
  number_of_seats = VALUES(number_of_seats),
  vehicles_available = VALUES(vehicles_available);

-- 5. Keep transport_vehicles table for backward compatibility but mark it as deprecated
-- Add a comment to the table
ALTER TABLE `transport_vehicles` COMMENT='DEPRECATED: Use company_vehicle_types instead';

-- Note: We're keeping transport_vehicles for now to avoid breaking existing code
-- It can be dropped in a future migration once all code is updated
