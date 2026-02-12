-- Migration script to add responsible functionality to existing database
-- Run this if you have an existing database

-- Add vehicle_matricule column to transportation table
ALTER TABLE `transportation` 
ADD COLUMN `vehicle_matricule` varchar(50) DEFAULT NULL COMMENT 'Vehicle license plate number' AFTER `vehicle_type`;

-- Add responsible_id columns to all activity tables
ALTER TABLE `flights` 
ADD COLUMN `responsible_id` int(11) DEFAULT NULL COMMENT 'Assigned responsible person' AFTER `flight_type`,
ADD KEY `idx_flight_responsible` (`responsible_id`);

ALTER TABLE `hotels` 
ADD COLUMN `responsible_id` int(11) DEFAULT NULL COMMENT 'Assigned responsible person' AFTER `meal_plan`,
ADD KEY `idx_hotel_responsible` (`responsible_id`);

ALTER TABLE `transportation` 
ADD COLUMN `responsible_id` int(11) DEFAULT NULL COMMENT 'Assigned responsible person' AFTER `order_number`,
ADD KEY `idx_transport_responsible` (`responsible_id`);

ALTER TABLE `umrah_activities` 
ADD COLUMN `responsible_id` int(11) DEFAULT NULL COMMENT 'Assigned responsible person' AFTER `remarks`,
ADD KEY `idx_umrah_responsible` (`responsible_id`);

-- Create responsible table
CREATE TABLE IF NOT EXISTS `responsible` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `first_name` varchar(100) NOT NULL,
  `last_name` varchar(100) NOT NULL,
  `phone_number` varchar(20) NOT NULL,
  `details` text DEFAULT NULL,
  `area_of_responsibility` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_responsible_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Responsible people who can be assigned to tasks';

-- Add foreign key constraints
ALTER TABLE `flights`
  ADD CONSTRAINT `flights_ibfk_2` FOREIGN KEY (`responsible_id`) REFERENCES `responsible` (`id`) ON DELETE SET NULL;

ALTER TABLE `hotels`
  ADD CONSTRAINT `hotels_ibfk_2` FOREIGN KEY (`responsible_id`) REFERENCES `responsible` (`id`) ON DELETE SET NULL;

ALTER TABLE `transportation`
  ADD CONSTRAINT `transportation_ibfk_3` FOREIGN KEY (`responsible_id`) REFERENCES `responsible` (`id`) ON DELETE SET NULL;

ALTER TABLE `umrah_activities`
  ADD CONSTRAINT `umrah_activities_ibfk_2` FOREIGN KEY (`responsible_id`) REFERENCES `responsible` (`id`) ON DELETE SET NULL;
