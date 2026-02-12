-- Migration: Add VIP, Agent Code, and Nationality features
-- Date: 2026-01-08
-- Run this SQL file on your database: manarv2

USE manarv2;

-- 1. Add VIP and Agent Code to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS is_vip BOOLEAN DEFAULT FALSE AFTER role,
ADD COLUMN IF NOT EXISTS agent_code VARCHAR(50) NULL AFTER is_vip;

ALTER TABLE users 
ADD INDEX IF NOT EXISTS idx_agent_code (agent_code);

-- 2. Add Nationality to agencies table
ALTER TABLE agencies
ADD COLUMN IF NOT EXISTS nationality VARCHAR(100) NULL AFTER address;

-- 3. Groups table already has agent_name, agent_code, nationality - skip if exists
ALTER TABLE `groups`
ADD COLUMN IF NOT EXISTS default_vehicle_type VARCHAR(50) DEFAULT 'Bus' AFTER nationality;

-- 4. Create predefined routes/locations table
CREATE TABLE IF NOT EXISTS predefined_routes (
  id INT PRIMARY KEY AUTO_INCREMENT,
  route_name VARCHAR(255) NOT NULL,
  route_name_ar VARCHAR(255) NULL,
  from_location VARCHAR(255) NOT NULL,
  to_location VARCHAR(255) NOT NULL,
  route_type ENUM('airport', 'hotel', 'train_station', 'general') DEFAULT 'general',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_route_type (route_type),
  INDEX idx_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Create vehicle types table
CREATE TABLE IF NOT EXISTS vehicle_types (
  id INT PRIMARY KEY AUTO_INCREMENT,
  type_name VARCHAR(50) NOT NULL UNIQUE,
  type_name_ar VARCHAR(50) NULL,
  capacity INT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert default vehicle types
INSERT INTO vehicle_types (type_name, type_name_ar, capacity) VALUES
('Bus', 'حافلة', 50),
('Van', 'فان', 14),
('Train', 'قطار', NULL)
ON DUPLICATE KEY UPDATE type_name=type_name;

-- 6. Add train_ticket_file to transportation table
ALTER TABLE transportation
ADD COLUMN IF NOT EXISTS train_ticket_file VARCHAR(500) NULL AFTER price_to_sell;

-- 7. Add flight ticket file to flights table (after remark column)
ALTER TABLE flights
ADD COLUMN IF NOT EXISTS flight_ticket_file VARCHAR(500) NULL AFTER remark;

-- Success message
SELECT 'Migration completed successfully!' AS Status;
