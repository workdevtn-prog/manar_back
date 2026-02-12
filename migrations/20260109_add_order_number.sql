-- Migration: Add order_number to groups table
-- Date: 2026-01-09
-- Description: Add auto-incrementing order number that doesn't reuse deleted numbers

-- Add order_number column
ALTER TABLE groups 
ADD COLUMN IF NOT EXISTS order_number INT UNIQUE;

-- Create a separate table to track the next order number
CREATE TABLE IF NOT EXISTS order_number_sequence (
  id INT PRIMARY KEY DEFAULT 1,
  next_order_number INT NOT NULL DEFAULT 1,
  CHECK (id = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Initialize the sequence table
INSERT INTO order_number_sequence (id, next_order_number) 
VALUES (1, 1) 
ON DUPLICATE KEY UPDATE id = id;

-- Update existing groups with order numbers based on their creation order
SET @row_number = 0;
UPDATE groups 
SET order_number = (@row_number := @row_number + 1)
WHERE order_number IS NULL
ORDER BY created_at;

-- Update the sequence to start after existing orders
UPDATE order_number_sequence 
SET next_order_number = COALESCE((SELECT MAX(order_number) + 1 FROM groups), 1)
WHERE id = 1;
