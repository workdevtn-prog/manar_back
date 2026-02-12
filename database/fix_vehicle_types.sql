-- Fix vehicle type names that have numbers in them
UPDATE vehicle_types SET vehicle_name = 'Bus' WHERE vehicle_name LIKE '%BUS%' AND vehicle_name != 'Bus';
UPDATE vehicle_types SET vehicle_name = 'Train' WHERE id = 2;

-- Show the cleaned up vehicle types
SELECT * FROM vehicle_types;
