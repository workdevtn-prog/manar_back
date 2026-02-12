-- phpMyAdmin SQL Dump
-- version 5.2.0
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Jan 14, 2026 at 10:36 PM
-- Server version: 10.4.27-MariaDB
-- PHP Version: 7.4.33

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `manarv2`
--

-- --------------------------------------------------------

--
-- Table structure for table `agencies`
--

CREATE TABLE `agencies` (
  `id` int(11) NOT NULL,
  `agency_name` varchar(255) NOT NULL,
  `agency_code` varchar(50) NOT NULL,
  `email` varchar(255) DEFAULT NULL,
  `phone_number` varchar(50) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `nationality` varchar(100) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `agencies`
--

INSERT INTO `agencies` (`id`, `agency_name`, `agency_code`, `email`, `phone_number`, `address`, `nationality`, `created_at`, `updated_at`) VALUES
(1, 'tunisa', 'tn216', 'raedboumm@gmail.com', '93914993', '44', 'Egypt', '2026-01-14 13:38:53', '2026-01-14 13:38:53');

-- --------------------------------------------------------

--
-- Table structure for table `company_vehicle_types`
--

CREATE TABLE `company_vehicle_types` (
  `id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `vehicle_type_id` int(11) NOT NULL,
  `number_of_seats` int(11) DEFAULT NULL,
  `vehicles_available` int(11) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Junction table linking companies to vehicle types';

--
-- Dumping data for table `company_vehicle_types`
--

INSERT INTO `company_vehicle_types` (`id`, `company_id`, `vehicle_type_id`, `number_of_seats`, `vehicles_available`, `created_at`, `updated_at`) VALUES
(2, 1, 2, 15, 3, '2026-01-09 15:00:00', '2026-01-09 15:00:00'),
(3, 1, 3, 5, 2, '2026-01-09 15:00:00', '2026-01-09 15:00:00'),
(6, 2, 3, 45, 1, '2026-01-14 13:50:23', '2026-01-14 13:50:23'),
(7, 3, 3, 150, 1, '2026-01-14 16:11:06', '2026-01-14 16:11:06');

-- --------------------------------------------------------

--
-- Table structure for table `contact_representatives`
--

CREATE TABLE `contact_representatives` (
  `id` int(11) NOT NULL,
  `location` enum('Jeddah_Airport','Madinah_Airport','Makkah_Rep','Madinah_Rep','Operation_Head') NOT NULL,
  `name` varchar(100) NOT NULL,
  `phone_1` varchar(20) NOT NULL,
  `phone_2` varchar(20) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `deleted_activities`
--

CREATE TABLE `deleted_activities` (
  `id` int(11) NOT NULL,
  `activity_id` int(11) NOT NULL,
  `activity_type` enum('flight','hotel','transport','umrah') NOT NULL,
  `activity_data` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`activity_data`)),
  `deleted_by` int(11) NOT NULL,
  `deleted_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `expires_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Stores deleted activities for 30 days before permanent deletion';

-- --------------------------------------------------------

--
-- Table structure for table `flights`
--

CREATE TABLE `flights` (
  `id` int(11) NOT NULL,
  `group_id` int(11) NOT NULL,
  `flight_date` date NOT NULL,
  `flight_number` varchar(20) NOT NULL,
  `from_airport` varchar(10) NOT NULL,
  `to_airport` varchar(10) NOT NULL,
  `etd` time NOT NULL,
  `eta` time NOT NULL,
  `airline_name` varchar(100) DEFAULT NULL,
  `remark` text DEFAULT NULL,
  `flight_ticket_file` varchar(500) DEFAULT NULL,
  `flight_type` enum('arrival','departure','internal') NOT NULL,
  `responsible_id` int(11) DEFAULT NULL COMMENT 'Assigned responsible person',
  `status` enum('pending','confirmed','in_progress','completed','cancelled') DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `flights`
--

INSERT INTO `flights` (`id`, `group_id`, `flight_date`, `flight_number`, `from_airport`, `to_airport`, `etd`, `eta`, `airline_name`, `remark`, `flight_ticket_file`, `flight_type`, `responsible_id`, `status`, `created_at`, `updated_at`) VALUES
(7, 2, '2026-01-11', 'OV 157', 'TUN', 'JED', '10:00:00', '18:00:00', 'Tunisair', NULL, '/uploads/flight-tickets/CV CFM raed Boumnijel 2024-1768406691371-345599548.pdf', 'arrival', 1, 'pending', '2026-01-14 16:17:14', '2026-01-14 16:23:53'),
(8, 2, '2026-01-27', 'OV 178', 'JED', 'TUN', '18:00:00', '10:00:00', 'Tunisair', NULL, NULL, 'departure', NULL, 'pending', '2026-01-14 16:17:14', '2026-01-14 16:17:14');

-- --------------------------------------------------------

--
-- Table structure for table `groups`
--

CREATE TABLE `groups` (
  `id` int(11) NOT NULL,
  `group_code` varchar(50) NOT NULL,
  `group_name` varchar(200) NOT NULL,
  `agent_name` varchar(200) DEFAULT NULL,
  `agent_code` varchar(50) DEFAULT NULL,
  `nationality` varchar(50) DEFAULT 'India',
  `default_vehicle_type` varchar(50) DEFAULT 'Bus',
  `service_mode` enum('Normal','VIP','Economy') DEFAULT 'Normal',
  `status` enum('draft','pending_check','checked','approved','in_operation','completed','rejected') DEFAULT 'draft',
  `male_adult` int(11) DEFAULT 0,
  `female_adult` int(11) DEFAULT 0,
  `male_child` int(11) DEFAULT 0,
  `female_child` int(11) DEFAULT 0,
  `male_infant` int(11) DEFAULT 0,
  `female_infant` int(11) DEFAULT 0,
  `total_passengers` int(11) GENERATED ALWAYS AS (`male_adult` + `female_adult` + `male_child` + `female_child` + `male_infant` + `female_infant`) STORED,
  `umrah_visa` tinyint(1) DEFAULT 0,
  `tourist_visa` tinyint(1) DEFAULT 0,
  `leader_name` varchar(100) DEFAULT NULL,
  `leader_phone` varchar(20) DEFAULT NULL,
  `wakil_id` int(11) DEFAULT NULL,
  `checker_id` int(11) DEFAULT NULL,
  `amaliyat_id` int(11) DEFAULT NULL,
  `transport_company_id` int(11) DEFAULT NULL,
  `submitted_at` timestamp NULL DEFAULT NULL,
  `checked_at` timestamp NULL DEFAULT NULL,
  `approved_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `order_number` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `groups`
--

INSERT INTO `groups` (`id`, `group_code`, `group_name`, `agent_name`, `agent_code`, `nationality`, `default_vehicle_type`, `service_mode`, `status`, `male_adult`, `female_adult`, `male_child`, `female_child`, `male_infant`, `female_infant`, `umrah_visa`, `tourist_visa`, `leader_name`, `leader_phone`, `wakil_id`, `checker_id`, `amaliyat_id`, `transport_company_id`, `submitted_at`, `checked_at`, `approved_at`, `created_at`, `updated_at`, `order_number`) VALUES
(2, '', 'TN 216 JAN ', 'tunisa', 'tn216', 'Egypt', 'Bus', 'Normal', 'approved', 15, 20, 5, 2, 0, 0, 0, 1, 'ansar kaffar', '+1 (602) 682-3379', 6, 3, 4, 2, '2026-01-14 16:17:14', '2026-01-14 16:17:55', '2026-01-14 16:18:25', '2026-01-14 13:42:35', '2026-01-14 16:18:25', 1),
(3, 'Reprehenderit quos a', 'Maia Riley', 'Maile Copeland', 'Tempore qui delenit', 'Nostrum recusandae ', '2 BUS', 'Normal', 'draft', 51, 41, 13, 7, 3, 24, 0, 1, 'Felicia Wooten', '+1 (624) 638-1064', 6, NULL, NULL, NULL, NULL, NULL, NULL, '2026-01-14 16:05:57', '2026-01-14 16:05:57', 2);

-- --------------------------------------------------------

--
-- Table structure for table `hotels`
--

CREATE TABLE `hotels` (
  `id` int(11) NOT NULL,
  `group_id` int(11) NOT NULL,
  `city` enum('Makkah','Madinah') NOT NULL,
  `hotel_name` varchar(200) NOT NULL,
  `check_in` date NOT NULL,
  `check_out` date NOT NULL,
  `duration` int(11) NOT NULL,
  `room_type` enum('DBL','TRP','QUAD','QUINT') DEFAULT 'QUAD',
  `meal_plan` varchar(50) DEFAULT NULL,
  `responsible_id` int(11) DEFAULT NULL COMMENT 'Assigned responsible person',
  `checkin_status` enum('pending','confirmed','in_progress','completed') DEFAULT 'pending',
  `checkout_status` enum('pending','confirmed','in_progress','completed') DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `hotels`
--

INSERT INTO `hotels` (`id`, `group_id`, `city`, `hotel_name`, `check_in`, `check_out`, `duration`, `room_type`, `meal_plan`, `responsible_id`, `checkin_status`, `checkout_status`, `created_at`, `updated_at`) VALUES
(7, 2, 'Makkah', 'hotel makkah', '2026-01-11', '2026-01-17', 6, 'QUAD', '', 1, 'pending', 'pending', '2026-01-14 16:17:14', '2026-01-14 16:23:55'),
(8, 2, 'Madinah', 'hotel madinah', '2026-01-17', '2026-01-27', 10, 'QUAD', '', NULL, 'pending', 'pending', '2026-01-14 16:17:14', '2026-01-14 16:17:14');

-- --------------------------------------------------------

--
-- Table structure for table `hotel_list`
--

CREATE TABLE `hotel_list` (
  `id` int(11) NOT NULL,
  `hotel_name` varchar(255) NOT NULL,
  `city` enum('Makkah','Madinah') NOT NULL,
  `distance_from_haram` int(11) DEFAULT NULL COMMENT 'Distance in meters (for Makkah)',
  `distance_from_rawdha` int(11) DEFAULT NULL COMMENT 'Distance in meters (for Madinah)',
  `stars` enum('3','4','5') NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `hotel_list`
--

INSERT INTO `hotel_list` (`id`, `hotel_name`, `city`, `distance_from_haram`, `distance_from_rawdha`, `stars`, `created_at`, `updated_at`) VALUES
(1, 'i', 'Madinah', NULL, 1, '3', '2026-01-07 22:06:39', '2026-01-07 22:06:39'),
(2, 'hotel makkah', 'Makkah', 150, NULL, '4', '2026-01-08 10:20:33', '2026-01-08 10:20:33'),
(3, 'hotel madinah', 'Madinah', NULL, 150, '5', '2026-01-08 10:20:52', '2026-01-08 10:20:52');

-- --------------------------------------------------------

--
-- Table structure for table `order_number_sequence`
--

CREATE TABLE `order_number_sequence` (
  `id` int(11) NOT NULL DEFAULT 1,
  `next_order_number` int(11) NOT NULL DEFAULT 1,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Stores the next order number for groups';

--
-- Dumping data for table `order_number_sequence`
--

INSERT INTO `order_number_sequence` (`id`, `next_order_number`, `updated_at`) VALUES
(1, 3, '2026-01-14 16:05:57');

-- --------------------------------------------------------

--
-- Table structure for table `predefined_routes`
--

CREATE TABLE `predefined_routes` (
  `id` int(11) NOT NULL,
  `route_name` varchar(255) NOT NULL,
  `route_name_ar` varchar(255) DEFAULT NULL,
  `from_location` varchar(255) NOT NULL,
  `to_location` varchar(255) NOT NULL,
  `route_type` enum('airport','hotel','train_station','general') DEFAULT 'general',
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `remarks`
--

CREATE TABLE `remarks` (
  `id` int(11) NOT NULL,
  `group_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `remark_type` enum('request_changes','approved','rejected','info','question') NOT NULL,
  `message` text NOT NULL,
  `is_read` tinyint(1) DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `remarks`
--

INSERT INTO `remarks` (`id`, `group_id`, `user_id`, `remark_type`, `message`, `is_read`, `created_at`) VALUES
(1, 2, 4, 'rejected', 'code misisng', 0, '2026-01-14 16:15:08'),
(2, 2, 3, 'rejected', '12', 0, '2026-01-14 16:16:53');

-- --------------------------------------------------------

--
-- Table structure for table `responsible`
--

CREATE TABLE `responsible` (
  `id` int(11) NOT NULL,
  `first_name` varchar(100) NOT NULL,
  `last_name` varchar(100) NOT NULL,
  `phone_number` varchar(20) NOT NULL,
  `details` text DEFAULT NULL,
  `area_of_responsibility` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Responsible people who can be assigned to tasks';

--
-- Dumping data for table `responsible`
--

INSERT INTO `responsible` (`id`, `first_name`, `last_name`, `phone_number`, `details`, `area_of_responsibility`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'ahmed', 'aziz', '+216 0000000', NULL, 'Hotels', 1, '2026-01-14 16:23:05', '2026-01-14 16:23:05'),
(2, 'aizz', 'yassin', '512515616', NULL, 'makkah', 1, '2026-01-14 16:23:22', '2026-01-14 16:23:22');

-- --------------------------------------------------------

--
-- Table structure for table `status_history`
--

CREATE TABLE `status_history` (
  `id` int(11) NOT NULL,
  `group_id` int(11) NOT NULL,
  `old_status` varchar(50) DEFAULT NULL,
  `new_status` varchar(50) NOT NULL,
  `changed_by` int(11) NOT NULL,
  `comment` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `status_history`
--

INSERT INTO `status_history` (`id`, `group_id`, `old_status`, `new_status`, `changed_by`, `comment`, `created_at`) VALUES
(1, 2, 'draft', 'pending_check', 6, NULL, '2026-01-14 16:06:15'),
(2, 2, 'pending_check', 'pending_check', 3, '', '2026-01-14 16:11:51'),
(3, 2, 'pending_check', 'pending_check', 4, 'Amaliyat rejected: code misisng', '2026-01-14 16:15:08'),
(4, 2, 'pending_check', 'rejected', 3, '12', '2026-01-14 16:16:53'),
(5, 2, 'rejected', 'pending_check', 6, NULL, '2026-01-14 16:17:14'),
(6, 2, 'pending_check', 'pending_check', 3, '', '2026-01-14 16:17:55'),
(7, 2, 'pending_check', 'approved', 4, '', '2026-01-14 16:18:25');

-- --------------------------------------------------------

--
-- Table structure for table `transportation`
--

CREATE TABLE `transportation` (
  `id` int(11) NOT NULL,
  `group_id` int(11) NOT NULL,
  `transport_date` date NOT NULL,
  `transport_time` time NOT NULL,
  `from_location` varchar(200) NOT NULL,
  `to_location` varchar(200) NOT NULL,
  `transport_company` varchar(200) DEFAULT NULL,
  `transport_company_id` int(11) DEFAULT NULL,
  `vehicle_type` varchar(100) DEFAULT NULL,
  `vehicle_matricule` varchar(50) DEFAULT NULL COMMENT 'Vehicle license plate number',
  `driver_name` varchar(200) DEFAULT NULL,
  `driver_phone` varchar(20) DEFAULT NULL,
  `remark` text DEFAULT NULL,
  `order_number` int(11) DEFAULT NULL,
  `responsible_id` int(11) DEFAULT NULL COMMENT 'Assigned responsible person',
  `status` enum('pending','confirmed','in_progress','completed','cancelled') DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `person_cost` decimal(10,2) DEFAULT NULL,
  `price_to_sell` decimal(10,2) DEFAULT NULL,
  `train_ticket_file` varchar(500) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Transportation schedule with vehicle and driver assignment';

--
-- Dumping data for table `transportation`
--

INSERT INTO `transportation` (`id`, `group_id`, `transport_date`, `transport_time`, `from_location`, `to_location`, `transport_company`, `transport_company_id`, `vehicle_type`, `vehicle_matricule`, `driver_name`, `driver_phone`, `remark`, `order_number`, `responsible_id`, `status`, `created_at`, `updated_at`, `person_cost`, `price_to_sell`, `train_ticket_file`) VALUES
(19, 2, '2026-01-08', '15:00:00', 'X', 'y', 'dellah', 2, 'Train', '12345', 'alex', '123456498', '', 1, 1, 'pending', '2026-01-14 16:17:55', '2026-01-14 16:25:01', '2450.00', '2700.00', '/uploads/train-tickets/80e8b1fe-4e9e-4129-821c-06470c5a16b0-1768406691386-98641228.png'),
(20, 2, '2026-01-16', '20:00:00', 't', 'g', 'test', 3, 'GMC', NULL, NULL, NULL, '', 2, 2, 'pending', '2026-01-14 16:17:55', '2026-01-14 16:24:01', NULL, NULL, NULL),
(21, 2, '2026-01-18', '07:15:00', 'h', 's', 'test', 3, '2 BUS', NULL, NULL, NULL, '', 3, NULL, 'pending', '2026-01-14 16:17:55', '2026-01-14 16:17:55', NULL, NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `transport_companies`
--

CREATE TABLE `transport_companies` (
  `id` int(11) NOT NULL,
  `company_name` varchar(255) NOT NULL,
  `company_code` varchar(50) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `transport_companies`
--

INSERT INTO `transport_companies` (`id`, `company_name`, `company_code`, `created_at`, `updated_at`) VALUES
(2, 'dellah', 'TC001', '2026-01-14 13:50:23', '2026-01-14 13:50:23'),
(3, 'test', 'TC002', '2026-01-14 16:11:06', '2026-01-14 16:11:06');

-- --------------------------------------------------------

--
-- Table structure for table `transport_vehicles`
--

CREATE TABLE `transport_vehicles` (
  `id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `vehicle_type` varchar(100) NOT NULL,
  `number_of_seats` int(11) NOT NULL,
  `vehicles_available` int(11) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `umrah_activities`
--

CREATE TABLE `umrah_activities` (
  `id` int(11) NOT NULL,
  `group_id` int(11) NOT NULL,
  `activity_type` enum('Umrah','Ziyarat','Prophet_Visit') NOT NULL,
  `gender` enum('MALE','FEMALE','BOTH') NOT NULL,
  `number_of_people` int(11) NOT NULL,
  `vehicle_type` varchar(100) DEFAULT NULL,
  `driver_name` varchar(200) DEFAULT NULL,
  `driver_phone` varchar(20) DEFAULT NULL,
  `activity_date` date NOT NULL,
  `remarks` text DEFAULT NULL,
  `responsible_id` int(11) DEFAULT NULL COMMENT 'Assigned responsible person',
  `status` enum('pending','confirmed','in_progress','completed') DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Umrah activities with vehicle and driver assignment';

--
-- Dumping data for table `umrah_activities`
--

INSERT INTO `umrah_activities` (`id`, `group_id`, `activity_type`, `gender`, `number_of_people`, `vehicle_type`, `driver_name`, `driver_phone`, `activity_date`, `remarks`, `responsible_id`, `status`, `created_at`, `updated_at`) VALUES
(10, 2, 'Umrah', 'MALE', 15, NULL, NULL, NULL, '2026-01-14', '', 2, 'in_progress', '2026-01-14 16:17:14', '2026-01-14 16:23:59'),
(11, 2, 'Ziyarat', 'FEMALE', 20, NULL, NULL, NULL, '2026-01-17', '', NULL, 'pending', '2026-01-14 16:17:14', '2026-01-14 16:17:14'),
(12, 2, 'Prophet_Visit', 'BOTH', 20, NULL, NULL, NULL, '2026-01-21', '', NULL, 'pending', '2026-01-14 16:17:14', '2026-01-14 16:17:14');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `username` varchar(50) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `full_name` varchar(100) NOT NULL,
  `role` enum('admin','wakil','checker','amaliyat') NOT NULL,
  `is_vip` tinyint(1) DEFAULT 0,
  `agent_code` varchar(50) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `agency_id` int(11) DEFAULT NULL,
  `is_blocked` tinyint(1) DEFAULT 0,
  `phone_number` varchar(50) DEFAULT NULL,
  `last_name` varchar(100) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `username`, `email`, `password`, `full_name`, `role`, `is_vip`, `agent_code`, `phone`, `is_active`, `created_at`, `updated_at`, `agency_id`, `is_blocked`, `phone_number`, `last_name`) VALUES
(1, 'admin', 'admin@almanar.com', '$2a$10$2PXz1rKxfFNiOmLcdFkaduOau5Fbxyqsmaw1hcCKbszYLHX1Fzmb6', 'System Administrator', 'admin', 0, NULL, NULL, 1, '2026-01-01 15:01:21', '2026-01-02 23:18:09', 1, 0, NULL, NULL),
(2, 'wakil1', 'wakil@almanar.com', '$2a$10$2PXz1rKxfFNiOmLcdFkaduOau5Fbxyqsmaw1hcCKbszYLHX1Fzmb6', 'Wakil User', 'wakil', 0, NULL, NULL, 1, '2026-01-01 15:01:21', '2026-01-02 23:18:09', 1, 0, NULL, NULL),
(3, 'checker1', 'checker@almanar.com', '$2a$10$2PXz1rKxfFNiOmLcdFkaduOau5Fbxyqsmaw1hcCKbszYLHX1Fzmb6', 'Checker User', 'checker', 0, NULL, NULL, 1, '2026-01-01 15:01:21', '2026-01-02 23:18:09', 1, 0, NULL, NULL),
(4, 'amaliyat1', 'amaliyat@almanar.com', '$2a$10$2PXz1rKxfFNiOmLcdFkaduOau5Fbxyqsmaw1hcCKbszYLHX1Fzmb6', 'Amaliyat User', 'amaliyat', 0, NULL, NULL, 1, '2026-01-01 15:01:21', '2026-01-02 23:18:09', 1, 0, NULL, NULL),
(5, 'indo', 'indo@gmail.com', '$2a$10$vcHcQSAsSoVBxAQCWzVwK.LH7VirIXPyJzH5oiJa2HyVQCoB67WCK', 'indo', 'wakil', 1, '12345', NULL, 1, '2026-01-08 14:58:34', '2026-01-08 14:58:34', 1, 0, '00000000000', 'nisia'),
(6, 'raed', 'raed@manar.com', '$2a$10$GGFRWKRhdmEs95S3naHsYuUlYRlJjdMxjfzvo6mKd268lW2mW.CWu', 'RAED', 'wakil', 1, 'tn216', NULL, 1, '2026-01-14 13:39:29', '2026-01-14 13:40:15', 1, 0, '93914993', 'BOUMNIJEL');

-- --------------------------------------------------------

--
-- Table structure for table `user_activity_logs`
--

CREATE TABLE `user_activity_logs` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `agency_id` int(11) DEFAULT NULL,
  `action_type` enum('CREATE','UPDATE','DELETE','APPROVE','REJECT','LOGIN','LOGOUT','ASSIGN','BLOCK','UNBLOCK') NOT NULL,
  `entity_type` enum('GROUP','USER','AGENCY','HOTEL','TRANSPORT_COMPANY','FLIGHT','HOTEL_BOOKING','TRANSPORTATION','UMRAH','OPERATION') NOT NULL,
  `entity_id` int(11) DEFAULT NULL,
  `description` text NOT NULL,
  `old_value` text DEFAULT NULL,
  `new_value` text DEFAULT NULL,
  `ip_address` varchar(50) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `user_activity_logs`
--

INSERT INTO `user_activity_logs` (`id`, `user_id`, `agency_id`, `action_type`, `entity_type`, `entity_id`, `description`, `old_value`, `new_value`, `ip_address`, `created_at`) VALUES
(1, 1, NULL, 'CREATE', 'AGENCY', 1, 'Created agency tunisa (tn216)', NULL, NULL, '::1', '2026-01-14 13:38:53'),
(2, 1, NULL, 'CREATE', 'USER', 6, 'Created user raed with role wakil', NULL, NULL, '::1', '2026-01-14 13:39:29'),
(3, 1, NULL, 'CREATE', 'USER', 6, 'Created user: raed', NULL, NULL, '::1', '2026-01-14 13:39:29'),
(4, 1, NULL, 'UPDATE', 'USER', 6, 'Password changed for user ID 6', NULL, NULL, '::1', '2026-01-14 13:40:15'),
(5, 1, NULL, 'UPDATE', 'USER', 6, 'Changed password for user #6', NULL, '{\"current_password\":\"\",\"new_password\":\"admin123\"}', '::1', '2026-01-14 13:40:15'),
(6, 6, NULL, 'CREATE', 'GROUP', NULL, 'Created group: ', NULL, NULL, '::1', '2026-01-14 13:41:46'),
(7, 6, NULL, 'DELETE', 'GROUP', 1, 'Deleted group #1', NULL, NULL, '::1', '2026-01-14 13:42:32'),
(8, 6, NULL, 'CREATE', 'GROUP', NULL, 'Created group: ', NULL, NULL, '::1', '2026-01-14 13:42:35'),
(9, 6, NULL, 'UPDATE', 'GROUP', 2, 'Updated group: TN 216 JAN ', NULL, '{\"group_code\":\"9000444116\",\"group_name\":\"TN 216 JAN \",\"agent_name\":\"tunisa\",\"agent_code\":\"tn216\",\"nationality\":\"Egypt\",\"service_mode\":\"Normal\",\"default_vehicle_type\":\"Bus\",\"male_adult\":\"15\",\"female_adult\":\"20\",\"male_child\":\"5\",\"female_child\":\"2\",\"male_infant\":\"0\",\"female_infant\":\"0\",\"umrah_visa\":\"0\",\"tourist_visa\":\"1\",\"leader_name\":\"ansar kaffar\",\"leader_phone\":\"+1 (602) 682-3379\",\"flights\":\"[{\\\"flight_date\\\":\\\"2026-01-14\\\",\\\"flight_number\\\":\\\"OV 157\\\",\\\"from_airport\\\":\\\"TUN\\\",\\\"to_airport\\\":\\\"JED\\\",\\\"etd\\\":\\\"10:00\\\",\\\"eta\\\":\\\"18:00\\\",\\\"airline_name\\\":\\\"Tunisair\\\",\\\"flight_type\\\":\\\"arrival\\\",\\\"flight_ticket_file\\\":null,\\\"remark\\\":\\\"\\\"},{\\\"flight_date\\\":\\\"2026-01-30\\\",\\\"flight_number\\\":\\\"OV 178\\\",\\\"from_airport\\\":\\\"JED\\\",\\\"to_airport\\\":\\\"TUN\\\",\\\"etd\\\":\\\"18:00\\\",\\\"eta\\\":\\\"10:00\\\",\\\"airline_name\\\":\\\"Tunisair\\\",\\\"flight_type\\\":\\\"departure\\\",\\\"flight_ticket_file\\\":null,\\\"remark\\\":\\\"\\\"}]\",\"hotels\":\"[{\\\"city\\\":\\\"Makkah\\\",\\\"hotel_name\\\":\\\"hotel makkah\\\",\\\"check_in\\\":\\\"2026-01-14\\\",\\\"check_out\\\":\\\"2026-01-20\\\",\\\"duration\\\":6,\\\"room_type\\\":\\\"QUAD\\\",\\\"meal_plan\\\":\\\"\\\"},{\\\"city\\\":\\\"Madinah\\\",\\\"hotel_name\\\":\\\"hotel madinah\\\",\\\"check_in\\\":\\\"2026-01-20\\\",\\\"check_out\\\":\\\"2026-01-30\\\",\\\"duration\\\":10,\\\"room_type\\\":\\\"QUAD\\\",\\\"meal_plan\\\":\\\"\\\"}]\",\"transportation\":\"[]\",\"umrah_activities\":\"[{\\\"activity_type\\\":\\\"Umrah\\\",\\\"gender\\\":\\\"MALE\\\",\\\"number_of_people\\\":\\\"15\\\",\\\"activity_date\\\":\\\"2026-01-17\\\",\\\"remarks\\\":\\\"\\\"},{\\\"activity_type\\\":\\\"Ziyarat\\\",\\\"gender\\\":\\\"FEMALE\\\",\\\"number_of_people\\\":\\\"20\\\",\\\"activity_date\\\":\\\"2026-01-20\\\",\\\"remarks\\\":\\\"\\\"},{\\\"activity_type\\\":\\\"Prophet_Visit\\\",\\\"gender\\\":\\\"BOTH\\\",\\\"number_of_people\\\":\\\"20\\\",\\\"activity_date\\\":\\\"2026-01-24\\\",\\\"remarks\\\":\\\"\\\"}]\"}', '::1', '2026-01-14 13:45:43'),
(10, 6, NULL, 'UPDATE', 'GROUP', 2, 'Updated group: TN 216 JAN ', NULL, '{\"group_code\":\"9000444116\",\"group_name\":\"TN 216 JAN \",\"agent_name\":\"tunisa\",\"agent_code\":\"tn216\",\"nationality\":\"Egypt\",\"service_mode\":\"Normal\",\"default_vehicle_type\":\"Train\",\"male_adult\":\"15\",\"female_adult\":\"20\",\"male_child\":\"5\",\"female_child\":\"2\",\"male_infant\":\"0\",\"female_infant\":\"0\",\"umrah_visa\":\"0\",\"tourist_visa\":\"1\",\"leader_name\":\"ansar kaffar\",\"leader_phone\":\"+1 (602) 682-3379\",\"flights\":\"[{\\\"id\\\":1,\\\"group_id\\\":2,\\\"flight_date\\\":\\\"2026-01-13\\\",\\\"flight_number\\\":\\\"OV 157\\\",\\\"from_airport\\\":\\\"TUN\\\",\\\"to_airport\\\":\\\"JED\\\",\\\"etd\\\":\\\"10:00:00\\\",\\\"eta\\\":\\\"18:00:00\\\",\\\"airline_name\\\":\\\"Tunisair\\\",\\\"remark\\\":null,\\\"flight_ticket_file\\\":{},\\\"flight_type\\\":\\\"arrival\\\",\\\"responsible_id\\\":null,\\\"status\\\":\\\"in_progress\\\",\\\"created_at\\\":\\\"2026-01-14T13:45:43.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T13:46:14.000Z\\\"},{\\\"id\\\":2,\\\"group_id\\\":2,\\\"flight_date\\\":\\\"2026-01-29\\\",\\\"flight_number\\\":\\\"OV 178\\\",\\\"from_airport\\\":\\\"JED\\\",\\\"to_airport\\\":\\\"TUN\\\",\\\"etd\\\":\\\"18:00:00\\\",\\\"eta\\\":\\\"10:00:00\\\",\\\"airline_name\\\":\\\"Tunisair\\\",\\\"remark\\\":null,\\\"flight_ticket_file\\\":null,\\\"flight_type\\\":\\\"departure\\\",\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T13:45:43.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T13:45:43.000Z\\\"}]\",\"hotels\":\"[{\\\"id\\\":1,\\\"group_id\\\":2,\\\"city\\\":\\\"Makkah\\\",\\\"hotel_name\\\":\\\"hotel makkah\\\",\\\"check_in\\\":\\\"2026-01-13\\\",\\\"check_out\\\":\\\"2026-01-19\\\",\\\"duration\\\":6,\\\"room_type\\\":\\\"QUAD\\\",\\\"meal_plan\\\":\\\"\\\",\\\"responsible_id\\\":null,\\\"checkin_status\\\":\\\"in_progress\\\",\\\"checkout_status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T13:45:43.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T13:46:14.000Z\\\"},{\\\"id\\\":2,\\\"group_id\\\":2,\\\"city\\\":\\\"Madinah\\\",\\\"hotel_name\\\":\\\"hotel madinah\\\",\\\"check_in\\\":\\\"2026-01-19\\\",\\\"check_out\\\":\\\"2026-01-29\\\",\\\"duration\\\":10,\\\"room_type\\\":\\\"QUAD\\\",\\\"meal_plan\\\":\\\"\\\",\\\"responsible_id\\\":null,\\\"checkin_status\\\":\\\"pending\\\",\\\"checkout_status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T13:45:43.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T13:45:43.000Z\\\"}]\",\"transportation\":\"[{\\\"transport_date\\\":\\\"2026-01-14\\\",\\\"transport_time\\\":\\\"15:00\\\",\\\"from_location\\\":\\\"X\\\",\\\"to_location\\\":\\\"y\\\",\\\"transport_company\\\":\\\"\\\",\\\"transport_company_id\\\":\\\"\\\",\\\"vehicle_type\\\":\\\"Train\\\",\\\"train_ticket_file\\\":{},\\\"remark\\\":\\\"\\\",\\\"order_number\\\":1},{\\\"transport_date\\\":\\\"2026-01-22\\\",\\\"transport_time\\\":\\\"20:00\\\",\\\"from_location\\\":\\\"t\\\",\\\"to_location\\\":\\\"g\\\",\\\"transport_company\\\":\\\"\\\",\\\"transport_company_id\\\":\\\"\\\",\\\"vehicle_type\\\":\\\"GMC\\\",\\\"train_ticket_file\\\":null,\\\"remark\\\":\\\"\\\",\\\"order_number\\\":2},{\\\"transport_date\\\":\\\"2026-01-24\\\",\\\"transport_time\\\":\\\"07:15\\\",\\\"from_location\\\":\\\"h\\\",\\\"to_location\\\":\\\"s\\\",\\\"transport_company\\\":\\\"\\\",\\\"transport_company_id\\\":\\\"\\\",\\\"vehicle_type\\\":\\\"2 BUS\\\",\\\"train_ticket_file\\\":null,\\\"remark\\\":\\\"\\\",\\\"order_number\\\":3}]\",\"umrah_activities\":\"[{\\\"id\\\":1,\\\"group_id\\\":2,\\\"activity_type\\\":\\\"Umrah\\\",\\\"gender\\\":\\\"MALE\\\",\\\"number_of_people\\\":15,\\\"vehicle_type\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"activity_date\\\":\\\"2026-01-16\\\",\\\"remarks\\\":\\\"\\\",\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T13:45:43.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T13:45:43.000Z\\\"},{\\\"id\\\":2,\\\"group_id\\\":2,\\\"activity_type\\\":\\\"Ziyarat\\\",\\\"gender\\\":\\\"FEMALE\\\",\\\"number_of_people\\\":20,\\\"vehicle_type\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"activity_date\\\":\\\"2026-01-19\\\",\\\"remarks\\\":\\\"\\\",\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T13:45:43.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T13:45:43.000Z\\\"},{\\\"id\\\":3,\\\"group_id\\\":2,\\\"activity_type\\\":\\\"Prophet_Visit\\\",\\\"gender\\\":\\\"BOTH\\\",\\\"number_of_people\\\":20,\\\"vehicle_type\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"activity_date\\\":\\\"2026-01-23\\\",\\\"remarks\\\":\\\"\\\",\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T13:45:43.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T13:45:43.000Z\\\"}]\"}', '::1', '2026-01-14 16:04:51'),
(11, 6, NULL, 'CREATE', 'GROUP', NULL, 'Created group: Maia Riley', NULL, NULL, '::1', '2026-01-14 16:05:57'),
(12, 6, NULL, 'UPDATE', 'GROUP', 2, 'Updated group: TN 216 JAN ', NULL, '{\"group_code\":\"\",\"group_name\":\"TN 216 JAN \",\"agent_name\":\"tunisa\",\"agent_code\":\"tn216\",\"nationality\":\"Egypt\",\"service_mode\":\"Normal\",\"default_vehicle_type\":\"Bus\",\"male_adult\":\"15\",\"female_adult\":\"20\",\"male_child\":\"5\",\"female_child\":\"2\",\"male_infant\":\"0\",\"female_infant\":\"0\",\"umrah_visa\":\"0\",\"tourist_visa\":\"1\",\"leader_name\":\"ansar kaffar\",\"leader_phone\":\"+1 (602) 682-3379\",\"flights\":\"[{\\\"id\\\":3,\\\"group_id\\\":2,\\\"flight_date\\\":\\\"2026-01-12\\\",\\\"flight_number\\\":\\\"OV 157\\\",\\\"from_airport\\\":\\\"TUN\\\",\\\"to_airport\\\":\\\"JED\\\",\\\"etd\\\":\\\"10:00:00\\\",\\\"eta\\\":\\\"18:00:00\\\",\\\"airline_name\\\":\\\"Tunisair\\\",\\\"remark\\\":null,\\\"flight_ticket_file\\\":\\\"/uploads/flight-tickets/CV CFM raed Boumnijel 2024-1768406691371-345599548.pdf\\\",\\\"flight_type\\\":\\\"arrival\\\",\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:04:51.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:04:51.000Z\\\"},{\\\"id\\\":4,\\\"group_id\\\":2,\\\"flight_date\\\":\\\"2026-01-28\\\",\\\"flight_number\\\":\\\"OV 178\\\",\\\"from_airport\\\":\\\"JED\\\",\\\"to_airport\\\":\\\"TUN\\\",\\\"etd\\\":\\\"18:00:00\\\",\\\"eta\\\":\\\"10:00:00\\\",\\\"airline_name\\\":\\\"Tunisair\\\",\\\"remark\\\":null,\\\"flight_ticket_file\\\":null,\\\"flight_type\\\":\\\"departure\\\",\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:04:51.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:04:51.000Z\\\"}]\",\"hotels\":\"[{\\\"id\\\":3,\\\"group_id\\\":2,\\\"city\\\":\\\"Makkah\\\",\\\"hotel_name\\\":\\\"hotel makkah\\\",\\\"check_in\\\":\\\"2026-01-12\\\",\\\"check_out\\\":\\\"2026-01-18\\\",\\\"duration\\\":6,\\\"room_type\\\":\\\"QUAD\\\",\\\"meal_plan\\\":\\\"\\\",\\\"responsible_id\\\":null,\\\"checkin_status\\\":\\\"pending\\\",\\\"checkout_status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:04:51.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:04:51.000Z\\\"},{\\\"id\\\":4,\\\"group_id\\\":2,\\\"city\\\":\\\"Madinah\\\",\\\"hotel_name\\\":\\\"hotel madinah\\\",\\\"check_in\\\":\\\"2026-01-18\\\",\\\"check_out\\\":\\\"2026-01-28\\\",\\\"duration\\\":10,\\\"room_type\\\":\\\"QUAD\\\",\\\"meal_plan\\\":\\\"\\\",\\\"responsible_id\\\":null,\\\"checkin_status\\\":\\\"pending\\\",\\\"checkout_status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:04:51.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:04:51.000Z\\\"}]\",\"transportation\":\"[{\\\"id\\\":1,\\\"group_id\\\":2,\\\"transport_date\\\":\\\"2026-01-13\\\",\\\"transport_time\\\":\\\"15:00:00\\\",\\\"from_location\\\":\\\"X\\\",\\\"to_location\\\":\\\"y\\\",\\\"transport_company\\\":null,\\\"transport_company_id\\\":null,\\\"vehicle_type\\\":\\\"Train\\\",\\\"vehicle_matricule\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"remark\\\":\\\"\\\",\\\"order_number\\\":1,\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:04:51.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:04:51.000Z\\\",\\\"person_cost\\\":null,\\\"price_to_sell\\\":null,\\\"train_ticket_file\\\":\\\"/uploads/train-tickets/80e8b1fe-4e9e-4129-821c-06470c5a16b0-1768406691386-98641228.png\\\"},{\\\"id\\\":2,\\\"group_id\\\":2,\\\"transport_date\\\":\\\"2026-01-21\\\",\\\"transport_time\\\":\\\"20:00:00\\\",\\\"from_location\\\":\\\"t\\\",\\\"to_location\\\":\\\"g\\\",\\\"transport_company\\\":null,\\\"transport_company_id\\\":null,\\\"vehicle_type\\\":\\\"GMC\\\",\\\"vehicle_matricule\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"remark\\\":\\\"\\\",\\\"order_number\\\":2,\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:04:51.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:04:51.000Z\\\",\\\"person_cost\\\":null,\\\"price_to_sell\\\":null,\\\"train_ticket_file\\\":null},{\\\"id\\\":3,\\\"group_id\\\":2,\\\"transport_date\\\":\\\"2026-01-23\\\",\\\"transport_time\\\":\\\"07:15:00\\\",\\\"from_location\\\":\\\"h\\\",\\\"to_location\\\":\\\"s\\\",\\\"transport_company\\\":null,\\\"transport_company_id\\\":null,\\\"vehicle_type\\\":\\\"2 BUS\\\",\\\"vehicle_matricule\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"remark\\\":\\\"\\\",\\\"order_number\\\":3,\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:04:51.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:04:51.000Z\\\",\\\"person_cost\\\":null,\\\"price_to_sell\\\":null,\\\"train_ticket_file\\\":null}]\",\"umrah_activities\":\"[{\\\"id\\\":4,\\\"group_id\\\":2,\\\"activity_type\\\":\\\"Umrah\\\",\\\"gender\\\":\\\"MALE\\\",\\\"number_of_people\\\":15,\\\"vehicle_type\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"activity_date\\\":\\\"2026-01-15\\\",\\\"remarks\\\":\\\"\\\",\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:04:51.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:04:51.000Z\\\"},{\\\"id\\\":5,\\\"group_id\\\":2,\\\"activity_type\\\":\\\"Ziyarat\\\",\\\"gender\\\":\\\"FEMALE\\\",\\\"number_of_people\\\":20,\\\"vehicle_type\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"activity_date\\\":\\\"2026-01-18\\\",\\\"remarks\\\":\\\"\\\",\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:04:51.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:04:51.000Z\\\"},{\\\"id\\\":6,\\\"group_id\\\":2,\\\"activity_type\\\":\\\"Prophet_Visit\\\",\\\"gender\\\":\\\"BOTH\\\",\\\"number_of_people\\\":20,\\\"vehicle_type\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"activity_date\\\":\\\"2026-01-22\\\",\\\"remarks\\\":\\\"\\\",\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:04:51.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:04:51.000Z\\\"}]\"}', '::1', '2026-01-14 16:06:15'),
(13, 6, NULL, '', 'GROUP', 2, 'Submitted group #2 for review', NULL, NULL, '::1', '2026-01-14 16:06:15'),
(14, 3, NULL, 'UPDATE', 'GROUP', 2, 'Updated group: 2', NULL, '{\"transportation\":\"[{\\\"id\\\":4,\\\"group_id\\\":2,\\\"transport_date\\\":\\\"2026-01-12T23:00:00.000Z\\\",\\\"transport_time\\\":\\\"15:00:00\\\",\\\"from_location\\\":\\\"X\\\",\\\"to_location\\\":\\\"y\\\",\\\"transport_company\\\":\\\"dellah\\\",\\\"transport_company_id\\\":2,\\\"vehicle_type\\\":\\\"Train\\\",\\\"vehicle_matricule\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"remark\\\":\\\"\\\",\\\"order_number\\\":1,\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:06:15.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:06:15.000Z\\\",\\\"person_cost\\\":null,\\\"price_to_sell\\\":null,\\\"train_ticket_file\\\":\\\"/uploads/train-tickets/80e8b1fe-4e9e-4129-821c-06470c5a16b0-1768406691386-98641228.png\\\"},{\\\"id\\\":5,\\\"group_id\\\":2,\\\"transport_date\\\":\\\"2026-01-20T23:00:00.000Z\\\",\\\"transport_time\\\":\\\"20:00:00\\\",\\\"from_location\\\":\\\"t\\\",\\\"to_location\\\":\\\"g\\\",\\\"transport_company\\\":\\\"test\\\",\\\"transport_company_id\\\":3,\\\"vehicle_type\\\":\\\"GMC\\\",\\\"vehicle_matricule\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"remark\\\":\\\"\\\",\\\"order_number\\\":2,\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:06:15.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:06:15.000Z\\\",\\\"person_cost\\\":null,\\\"price_to_sell\\\":null,\\\"train_ticket_file\\\":null},{\\\"id\\\":6,\\\"group_id\\\":2,\\\"transport_date\\\":\\\"2026-01-22T23:00:00.000Z\\\",\\\"transport_time\\\":\\\"07:15:00\\\",\\\"from_location\\\":\\\"h\\\",\\\"to_location\\\":\\\"s\\\",\\\"transport_company\\\":\\\"test\\\",\\\"transport_company_id\\\":3,\\\"vehicle_type\\\":\\\"2 BUS\\\",\\\"vehicle_matricule\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"remark\\\":\\\"\\\",\\\"order_number\\\":3,\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:06:15.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:06:15.000Z\\\",\\\"person_cost\\\":null,\\\"price_to_sell\\\":null,\\\"train_ticket_file\\\":null}]\",\"transport_company_id\":\"2\"}', '::1', '2026-01-14 16:11:32'),
(15, 3, NULL, 'UPDATE', 'GROUP', 2, 'Updated group: 2', NULL, '{\"transportation\":\"[{\\\"id\\\":7,\\\"group_id\\\":2,\\\"transport_date\\\":\\\"2026-01-11T23:00:00.000Z\\\",\\\"transport_time\\\":\\\"15:00:00\\\",\\\"from_location\\\":\\\"X\\\",\\\"to_location\\\":\\\"y\\\",\\\"transport_company\\\":\\\"dellah\\\",\\\"transport_company_id\\\":2,\\\"vehicle_type\\\":\\\"Train\\\",\\\"vehicle_matricule\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"remark\\\":\\\"\\\",\\\"order_number\\\":1,\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:11:32.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:11:32.000Z\\\",\\\"person_cost\\\":\\\"2450\\\",\\\"price_to_sell\\\":\\\"2700\\\",\\\"train_ticket_file\\\":\\\"/uploads/train-tickets/80e8b1fe-4e9e-4129-821c-06470c5a16b0-1768406691386-98641228.png\\\"},{\\\"id\\\":8,\\\"group_id\\\":2,\\\"transport_date\\\":\\\"2026-01-19T23:00:00.000Z\\\",\\\"transport_time\\\":\\\"20:00:00\\\",\\\"from_location\\\":\\\"t\\\",\\\"to_location\\\":\\\"g\\\",\\\"transport_company\\\":\\\"test\\\",\\\"transport_company_id\\\":3,\\\"vehicle_type\\\":\\\"GMC\\\",\\\"vehicle_matricule\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"remark\\\":\\\"\\\",\\\"order_number\\\":2,\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:11:32.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:11:32.000Z\\\",\\\"person_cost\\\":null,\\\"price_to_sell\\\":null,\\\"train_ticket_file\\\":null},{\\\"id\\\":9,\\\"group_id\\\":2,\\\"transport_date\\\":\\\"2026-01-21T23:00:00.000Z\\\",\\\"transport_time\\\":\\\"07:15:00\\\",\\\"from_location\\\":\\\"h\\\",\\\"to_location\\\":\\\"s\\\",\\\"transport_company\\\":\\\"test\\\",\\\"transport_company_id\\\":3,\\\"vehicle_type\\\":\\\"2 BUS\\\",\\\"vehicle_matricule\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"remark\\\":\\\"\\\",\\\"order_number\\\":3,\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:11:32.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:11:32.000Z\\\",\\\"person_cost\\\":null,\\\"price_to_sell\\\":null,\\\"train_ticket_file\\\":null}]\",\"transport_company_id\":\"2\"}', '::1', '2026-01-14 16:11:47'),
(16, 3, NULL, 'UPDATE', 'GROUP', 2, 'Updated group: 2', NULL, '{\"transportation\":\"[{\\\"id\\\":10,\\\"group_id\\\":2,\\\"transport_date\\\":\\\"2026-01-10T23:00:00.000Z\\\",\\\"transport_time\\\":\\\"15:00:00\\\",\\\"from_location\\\":\\\"X\\\",\\\"to_location\\\":\\\"y\\\",\\\"transport_company\\\":\\\"dellah\\\",\\\"transport_company_id\\\":2,\\\"vehicle_type\\\":\\\"Train\\\",\\\"vehicle_matricule\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"remark\\\":\\\"\\\",\\\"order_number\\\":1,\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:11:47.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:11:47.000Z\\\",\\\"person_cost\\\":\\\"2450.00\\\",\\\"price_to_sell\\\":\\\"2700.00\\\",\\\"train_ticket_file\\\":\\\"/uploads/train-tickets/80e8b1fe-4e9e-4129-821c-06470c5a16b0-1768406691386-98641228.png\\\"},{\\\"id\\\":11,\\\"group_id\\\":2,\\\"transport_date\\\":\\\"2026-01-18T23:00:00.000Z\\\",\\\"transport_time\\\":\\\"20:00:00\\\",\\\"from_location\\\":\\\"t\\\",\\\"to_location\\\":\\\"g\\\",\\\"transport_company\\\":\\\"test\\\",\\\"transport_company_id\\\":3,\\\"vehicle_type\\\":\\\"GMC\\\",\\\"vehicle_matricule\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"remark\\\":\\\"\\\",\\\"order_number\\\":2,\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:11:47.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:11:47.000Z\\\",\\\"person_cost\\\":null,\\\"price_to_sell\\\":null,\\\"train_ticket_file\\\":null},{\\\"id\\\":12,\\\"group_id\\\":2,\\\"transport_date\\\":\\\"2026-01-20T23:00:00.000Z\\\",\\\"transport_time\\\":\\\"07:15:00\\\",\\\"from_location\\\":\\\"h\\\",\\\"to_location\\\":\\\"s\\\",\\\"transport_company\\\":\\\"test\\\",\\\"transport_company_id\\\":3,\\\"vehicle_type\\\":\\\"2 BUS\\\",\\\"vehicle_matricule\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"remark\\\":\\\"\\\",\\\"order_number\\\":3,\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:11:47.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:11:47.000Z\\\",\\\"person_cost\\\":null,\\\"price_to_sell\\\":null,\\\"train_ticket_file\\\":null}]\",\"transport_company_id\":\"2\"}', '::1', '2026-01-14 16:11:51'),
(17, 3, NULL, 'APPROVE', 'GROUP', 2, 'Checked and rejected group #2', NULL, NULL, '::1', '2026-01-14 16:11:51'),
(18, 3, NULL, 'APPROVE', 'GROUP', 2, 'Checked and rejected group #2', NULL, NULL, '::1', '2026-01-14 16:16:53'),
(19, 6, NULL, 'UPDATE', 'GROUP', 2, 'Updated group: TN 216 JAN ', NULL, '{\"group_code\":\"900044411645\",\"group_name\":\"TN 216 JAN \",\"agent_name\":\"tunisa\",\"agent_code\":\"tn216\",\"nationality\":\"Egypt\",\"service_mode\":\"Normal\",\"default_vehicle_type\":\"Bus\",\"male_adult\":\"15\",\"female_adult\":\"20\",\"male_child\":\"5\",\"female_child\":\"2\",\"male_infant\":\"0\",\"female_infant\":\"0\",\"umrah_visa\":\"0\",\"tourist_visa\":\"1\",\"leader_name\":\"ansar kaffar\",\"leader_phone\":\"+1 (602) 682-3379\",\"flights\":\"[{\\\"id\\\":5,\\\"group_id\\\":2,\\\"flight_date\\\":\\\"2026-01-11\\\",\\\"flight_number\\\":\\\"OV 157\\\",\\\"from_airport\\\":\\\"TUN\\\",\\\"to_airport\\\":\\\"JED\\\",\\\"etd\\\":\\\"10:00:00\\\",\\\"eta\\\":\\\"18:00:00\\\",\\\"airline_name\\\":\\\"Tunisair\\\",\\\"remark\\\":null,\\\"flight_ticket_file\\\":\\\"/uploads/flight-tickets/CV CFM raed Boumnijel 2024-1768406691371-345599548.pdf\\\",\\\"flight_type\\\":\\\"arrival\\\",\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:06:15.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:06:15.000Z\\\"},{\\\"id\\\":6,\\\"group_id\\\":2,\\\"flight_date\\\":\\\"2026-01-27\\\",\\\"flight_number\\\":\\\"OV 178\\\",\\\"from_airport\\\":\\\"JED\\\",\\\"to_airport\\\":\\\"TUN\\\",\\\"etd\\\":\\\"18:00:00\\\",\\\"eta\\\":\\\"10:00:00\\\",\\\"airline_name\\\":\\\"Tunisair\\\",\\\"remark\\\":null,\\\"flight_ticket_file\\\":null,\\\"flight_type\\\":\\\"departure\\\",\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:06:15.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:06:15.000Z\\\"}]\",\"hotels\":\"[{\\\"id\\\":5,\\\"group_id\\\":2,\\\"city\\\":\\\"Makkah\\\",\\\"hotel_name\\\":\\\"hotel makkah\\\",\\\"check_in\\\":\\\"2026-01-11\\\",\\\"check_out\\\":\\\"2026-01-17\\\",\\\"duration\\\":6,\\\"room_type\\\":\\\"QUAD\\\",\\\"meal_plan\\\":\\\"\\\",\\\"responsible_id\\\":null,\\\"checkin_status\\\":\\\"pending\\\",\\\"checkout_status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:06:15.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:06:15.000Z\\\"},{\\\"id\\\":6,\\\"group_id\\\":2,\\\"city\\\":\\\"Madinah\\\",\\\"hotel_name\\\":\\\"hotel madinah\\\",\\\"check_in\\\":\\\"2026-01-17\\\",\\\"check_out\\\":\\\"2026-01-27\\\",\\\"duration\\\":10,\\\"room_type\\\":\\\"QUAD\\\",\\\"meal_plan\\\":\\\"\\\",\\\"responsible_id\\\":null,\\\"checkin_status\\\":\\\"pending\\\",\\\"checkout_status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:06:15.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:06:15.000Z\\\"}]\",\"transportation\":\"[{\\\"id\\\":13,\\\"group_id\\\":2,\\\"transport_date\\\":\\\"2026-01-09\\\",\\\"transport_time\\\":\\\"15:00:00\\\",\\\"from_location\\\":\\\"X\\\",\\\"to_location\\\":\\\"y\\\",\\\"transport_company\\\":\\\"dellah\\\",\\\"transport_company_id\\\":2,\\\"vehicle_type\\\":\\\"Train\\\",\\\"vehicle_matricule\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"remark\\\":\\\"\\\",\\\"order_number\\\":1,\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:11:51.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:11:51.000Z\\\",\\\"person_cost\\\":\\\"2450.00\\\",\\\"price_to_sell\\\":\\\"2700.00\\\",\\\"train_ticket_file\\\":\\\"/uploads/train-tickets/80e8b1fe-4e9e-4129-821c-06470c5a16b0-1768406691386-98641228.png\\\"},{\\\"id\\\":14,\\\"group_id\\\":2,\\\"transport_date\\\":\\\"2026-01-17\\\",\\\"transport_time\\\":\\\"20:00:00\\\",\\\"from_location\\\":\\\"t\\\",\\\"to_location\\\":\\\"g\\\",\\\"transport_company\\\":\\\"test\\\",\\\"transport_company_id\\\":3,\\\"vehicle_type\\\":\\\"GMC\\\",\\\"vehicle_matricule\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"remark\\\":\\\"\\\",\\\"order_number\\\":2,\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:11:51.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:11:51.000Z\\\",\\\"person_cost\\\":null,\\\"price_to_sell\\\":null,\\\"train_ticket_file\\\":null},{\\\"id\\\":15,\\\"group_id\\\":2,\\\"transport_date\\\":\\\"2026-01-19\\\",\\\"transport_time\\\":\\\"07:15:00\\\",\\\"from_location\\\":\\\"h\\\",\\\"to_location\\\":\\\"s\\\",\\\"transport_company\\\":\\\"test\\\",\\\"transport_company_id\\\":3,\\\"vehicle_type\\\":\\\"2 BUS\\\",\\\"vehicle_matricule\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"remark\\\":\\\"\\\",\\\"order_number\\\":3,\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:11:51.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:11:51.000Z\\\",\\\"person_cost\\\":null,\\\"price_to_sell\\\":null,\\\"train_ticket_file\\\":null}]\",\"umrah_activities\":\"[{\\\"id\\\":7,\\\"group_id\\\":2,\\\"activity_type\\\":\\\"Umrah\\\",\\\"gender\\\":\\\"MALE\\\",\\\"number_of_people\\\":15,\\\"vehicle_type\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"activity_date\\\":\\\"2026-01-14\\\",\\\"remarks\\\":\\\"\\\",\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:06:15.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:06:15.000Z\\\"},{\\\"id\\\":8,\\\"group_id\\\":2,\\\"activity_type\\\":\\\"Ziyarat\\\",\\\"gender\\\":\\\"FEMALE\\\",\\\"number_of_people\\\":20,\\\"vehicle_type\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"activity_date\\\":\\\"2026-01-17\\\",\\\"remarks\\\":\\\"\\\",\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:06:15.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:06:15.000Z\\\"},{\\\"id\\\":9,\\\"group_id\\\":2,\\\"activity_type\\\":\\\"Prophet_Visit\\\",\\\"gender\\\":\\\"BOTH\\\",\\\"number_of_people\\\":20,\\\"vehicle_type\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"activity_date\\\":\\\"2026-01-21\\\",\\\"remarks\\\":\\\"\\\",\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:06:15.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:06:15.000Z\\\"}]\"}', '::1', '2026-01-14 16:17:14'),
(20, 6, NULL, '', 'GROUP', 2, 'Submitted group #2 for review', NULL, NULL, '::1', '2026-01-14 16:17:14'),
(21, 3, NULL, 'UPDATE', 'GROUP', 2, 'Updated group: 2', NULL, '{\"transportation\":\"[{\\\"id\\\":16,\\\"group_id\\\":2,\\\"transport_date\\\":\\\"2026-01-08T23:00:00.000Z\\\",\\\"transport_time\\\":\\\"15:00:00\\\",\\\"from_location\\\":\\\"X\\\",\\\"to_location\\\":\\\"y\\\",\\\"transport_company\\\":\\\"dellah\\\",\\\"transport_company_id\\\":2,\\\"vehicle_type\\\":\\\"Train\\\",\\\"vehicle_matricule\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"remark\\\":\\\"\\\",\\\"order_number\\\":1,\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:17:14.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:17:14.000Z\\\",\\\"person_cost\\\":\\\"2450.00\\\",\\\"price_to_sell\\\":\\\"2700.00\\\",\\\"train_ticket_file\\\":\\\"/uploads/train-tickets/80e8b1fe-4e9e-4129-821c-06470c5a16b0-1768406691386-98641228.png\\\"},{\\\"id\\\":17,\\\"group_id\\\":2,\\\"transport_date\\\":\\\"2026-01-16T23:00:00.000Z\\\",\\\"transport_time\\\":\\\"20:00:00\\\",\\\"from_location\\\":\\\"t\\\",\\\"to_location\\\":\\\"g\\\",\\\"transport_company\\\":\\\"test\\\",\\\"transport_company_id\\\":3,\\\"vehicle_type\\\":\\\"GMC\\\",\\\"vehicle_matricule\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"remark\\\":\\\"\\\",\\\"order_number\\\":2,\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:17:14.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:17:14.000Z\\\",\\\"person_cost\\\":null,\\\"price_to_sell\\\":null,\\\"train_ticket_file\\\":null},{\\\"id\\\":18,\\\"group_id\\\":2,\\\"transport_date\\\":\\\"2026-01-18T23:00:00.000Z\\\",\\\"transport_time\\\":\\\"07:15:00\\\",\\\"from_location\\\":\\\"h\\\",\\\"to_location\\\":\\\"s\\\",\\\"transport_company\\\":\\\"test\\\",\\\"transport_company_id\\\":3,\\\"vehicle_type\\\":\\\"2 BUS\\\",\\\"vehicle_matricule\\\":null,\\\"driver_name\\\":null,\\\"driver_phone\\\":null,\\\"remark\\\":\\\"\\\",\\\"order_number\\\":3,\\\"responsible_id\\\":null,\\\"status\\\":\\\"pending\\\",\\\"created_at\\\":\\\"2026-01-14T16:17:14.000Z\\\",\\\"updated_at\\\":\\\"2026-01-14T16:17:14.000Z\\\",\\\"person_cost\\\":null,\\\"price_to_sell\\\":null,\\\"train_ticket_file\\\":null}]\",\"transport_company_id\":\"2\"}', '::1', '2026-01-14 16:17:55'),
(22, 3, NULL, 'APPROVE', 'GROUP', 2, 'Checked and rejected group #2', NULL, NULL, '::1', '2026-01-14 16:17:55'),
(23, 4, NULL, 'UPDATE', 'OPERATION', NULL, 'Updated activity statuses for operations', NULL, '{}', '::1', '2026-01-14 16:23:42'),
(24, 4, NULL, 'UPDATE', 'TRANSPORTATION', 19, 'Updated transportation #19', NULL, '{\"responsible_id\":1}', '::1', '2026-01-14 16:23:50'),
(25, 4, NULL, 'UPDATE', 'FLIGHT', 7, 'Updated flight #7', NULL, '{\"responsible_id\":1}', '::1', '2026-01-14 16:23:53'),
(26, 4, NULL, 'UPDATE', 'HOTEL', 7, 'Updated hotel booking #7', NULL, '{\"responsible_id\":1}', '::1', '2026-01-14 16:23:55'),
(27, 4, NULL, 'UPDATE', 'UMRAH', 10, 'Updated umrah activity #10', NULL, '{\"responsible_id\":2}', '::1', '2026-01-14 16:23:59'),
(28, 4, NULL, 'UPDATE', 'TRANSPORTATION', 20, 'Updated transportation #20', NULL, '{\"responsible_id\":2}', '::1', '2026-01-14 16:24:01'),
(29, 4, NULL, 'UPDATE', 'TRANSPORTATION', 19, 'Updated transportation #19', NULL, '{\"driver_name\":\"alex\",\"driver_phone\":\"123456498\",\"vehicle_matricule\":\"12345\"}', '::1', '2026-01-14 16:25:01');

-- --------------------------------------------------------

--
-- Table structure for table `vehicle_types`
--

CREATE TABLE `vehicle_types` (
  `id` int(11) NOT NULL,
  `vehicle_name` varchar(100) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Global vehicle types managed by admin';

--
-- Dumping data for table `vehicle_types`
--

INSERT INTO `vehicle_types` (`id`, `vehicle_name`, `created_at`, `updated_at`) VALUES
(2, 'Train', '2026-01-14 13:46:08', '2026-01-14 13:46:08'),
(3, '2 BUS', '2026-01-14 13:47:17', '2026-01-14 13:47:17'),
(4, 'BUS', '2026-01-14 13:47:24', '2026-01-14 13:47:24'),
(5, '3 BUS', '2026-01-14 13:47:28', '2026-01-14 13:47:28'),
(6, '4 BUS', '2026-01-14 13:47:35', '2026-01-14 13:47:35'),
(7, '5 BUS', '2026-01-14 13:47:41', '2026-01-14 13:47:41'),
(8, '6 BUS', '2026-01-14 13:47:48', '2026-01-14 13:47:48'),
(9, '7 BUS', '2026-01-14 13:47:55', '2026-01-14 13:47:55'),
(10, '8 BUS', '2026-01-14 13:48:00', '2026-01-14 13:48:00'),
(11, 'COASTER', '2026-01-14 13:48:14', '2026-01-14 13:48:14'),
(12, 'SEDAN CAR', '2026-01-14 13:48:24', '2026-01-14 13:48:24'),
(13, 'HYUNDAI STARIA', '2026-01-14 13:48:31', '2026-01-14 13:48:31'),
(14, 'HIACE', '2026-01-14 13:48:50', '2026-01-14 13:48:50'),
(15, 'GMC', '2026-01-14 13:48:56', '2026-01-14 13:48:56'),
(16, 'BUS - VIP 23 SEATER', '2026-01-14 13:49:03', '2026-01-14 13:49:03'),
(17, 'PRIVATE TAXI', '2026-01-14 13:49:11', '2026-01-14 13:49:11'),
(18, 'SEDAN CAR + HYUNDAI STARIA', '2026-01-14 13:49:20', '2026-01-14 13:49:20'),
(19, 'GMC + SEDAN CAR', '2026-01-14 13:49:27', '2026-01-14 13:49:27'),
(20, 'GMC + HYUNDAI STARIA', '2026-01-14 13:49:45', '2026-01-14 13:49:45'),
(21, 'GMC + HIACE', '2026-01-14 13:49:52', '2026-01-14 13:49:52'),
(22, 'COASTER + SEDAN CAR', '2026-01-14 13:49:59', '2026-01-14 13:49:59'),
(23, 'COASTER + HYUNDAI STARIA', '2026-01-14 13:50:05', '2026-01-14 13:50:05');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `agencies`
--
ALTER TABLE `agencies`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `agency_name` (`agency_name`),
  ADD UNIQUE KEY `agency_code` (`agency_code`);

--
-- Indexes for table `company_vehicle_types`
--
ALTER TABLE `company_vehicle_types`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `company_vehicle_unique` (`company_id`,`vehicle_type_id`),
  ADD KEY `vehicle_type_id` (`vehicle_type_id`);

--
-- Indexes for table `contact_representatives`
--
ALTER TABLE `contact_representatives`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `deleted_activities`
--
ALTER TABLE `deleted_activities`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_expires_at` (`expires_at`),
  ADD KEY `idx_deleted_by` (`deleted_by`);

--
-- Indexes for table `flights`
--
ALTER TABLE `flights`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_group_flight` (`group_id`,`flight_date`),
  ADD KEY `flights_ibfk_2` (`responsible_id`);

--
-- Indexes for table `groups`
--
ALTER TABLE `groups`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `group_code` (`group_code`),
  ADD UNIQUE KEY `order_number` (`order_number`),
  ADD KEY `wakil_id` (`wakil_id`),
  ADD KEY `checker_id` (`checker_id`),
  ADD KEY `amaliyat_id` (`amaliyat_id`),
  ADD KEY `idx_status` (`status`),
  ADD KEY `idx_group_code` (`group_code`),
  ADD KEY `idx_transport_company` (`transport_company_id`);

--
-- Indexes for table `hotels`
--
ALTER TABLE `hotels`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_group_hotel` (`group_id`),
  ADD KEY `hotels_ibfk_2` (`responsible_id`);

--
-- Indexes for table `hotel_list`
--
ALTER TABLE `hotel_list`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `order_number_sequence`
--
ALTER TABLE `order_number_sequence`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `predefined_routes`
--
ALTER TABLE `predefined_routes`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_route_type` (`route_type`),
  ADD KEY `idx_active` (`is_active`);

--
-- Indexes for table `remarks`
--
ALTER TABLE `remarks`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `idx_group_remarks` (`group_id`,`created_at`);

--
-- Indexes for table `responsible`
--
ALTER TABLE `responsible`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_responsible_active` (`is_active`);

--
-- Indexes for table `status_history`
--
ALTER TABLE `status_history`
  ADD PRIMARY KEY (`id`),
  ADD KEY `changed_by` (`changed_by`),
  ADD KEY `idx_group_history` (`group_id`,`created_at`);

--
-- Indexes for table `transportation`
--
ALTER TABLE `transportation`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_group_transport` (`group_id`,`transport_date`),
  ADD KEY `transportation_ibfk_2` (`transport_company_id`),
  ADD KEY `transportation_ibfk_3` (`responsible_id`);

--
-- Indexes for table `transport_companies`
--
ALTER TABLE `transport_companies`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `company_name` (`company_name`),
  ADD UNIQUE KEY `company_code` (`company_code`);

--
-- Indexes for table `transport_vehicles`
--
ALTER TABLE `transport_vehicles`
  ADD PRIMARY KEY (`id`),
  ADD KEY `company_id` (`company_id`);

--
-- Indexes for table `umrah_activities`
--
ALTER TABLE `umrah_activities`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_group_activity` (`group_id`),
  ADD KEY `umrah_activities_ibfk_2` (`responsible_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `idx_role` (`role`),
  ADD KEY `idx_email` (`email`),
  ADD KEY `idx_users_agency` (`agency_id`),
  ADD KEY `idx_agent_code` (`agent_code`);

--
-- Indexes for table `user_activity_logs`
--
ALTER TABLE `user_activity_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_activity_user` (`user_id`,`created_at`),
  ADD KEY `idx_activity_agency` (`agency_id`,`created_at`),
  ADD KEY `idx_activity_type` (`action_type`,`entity_type`),
  ADD KEY `idx_activity_date` (`created_at`);

--
-- Indexes for table `vehicle_types`
--
ALTER TABLE `vehicle_types`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `vehicle_name` (`vehicle_name`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `agencies`
--
ALTER TABLE `agencies`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `company_vehicle_types`
--
ALTER TABLE `company_vehicle_types`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `contact_representatives`
--
ALTER TABLE `contact_representatives`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `deleted_activities`
--
ALTER TABLE `deleted_activities`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `flights`
--
ALTER TABLE `flights`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `groups`
--
ALTER TABLE `groups`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `hotels`
--
ALTER TABLE `hotels`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `hotel_list`
--
ALTER TABLE `hotel_list`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `predefined_routes`
--
ALTER TABLE `predefined_routes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `remarks`
--
ALTER TABLE `remarks`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `responsible`
--
ALTER TABLE `responsible`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `status_history`
--
ALTER TABLE `status_history`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `transportation`
--
ALTER TABLE `transportation`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=22;

--
-- AUTO_INCREMENT for table `transport_companies`
--
ALTER TABLE `transport_companies`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `transport_vehicles`
--
ALTER TABLE `transport_vehicles`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `umrah_activities`
--
ALTER TABLE `umrah_activities`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `user_activity_logs`
--
ALTER TABLE `user_activity_logs`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=30;

--
-- AUTO_INCREMENT for table `vehicle_types`
--
ALTER TABLE `vehicle_types`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=24;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `company_vehicle_types`
--
ALTER TABLE `company_vehicle_types`
  ADD CONSTRAINT `company_vehicle_types_ibfk_1` FOREIGN KEY (`company_id`) REFERENCES `transport_companies` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `company_vehicle_types_ibfk_2` FOREIGN KEY (`vehicle_type_id`) REFERENCES `vehicle_types` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `deleted_activities`
--
ALTER TABLE `deleted_activities`
  ADD CONSTRAINT `deleted_activities_ibfk_1` FOREIGN KEY (`deleted_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `flights`
--
ALTER TABLE `flights`
  ADD CONSTRAINT `flights_ibfk_1` FOREIGN KEY (`group_id`) REFERENCES `groups` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `flights_ibfk_2` FOREIGN KEY (`responsible_id`) REFERENCES `responsible` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `groups`
--
ALTER TABLE `groups`
  ADD CONSTRAINT `groups_ibfk_1` FOREIGN KEY (`wakil_id`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `groups_ibfk_2` FOREIGN KEY (`checker_id`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `groups_ibfk_3` FOREIGN KEY (`amaliyat_id`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `groups_ibfk_4` FOREIGN KEY (`transport_company_id`) REFERENCES `transport_companies` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `hotels`
--
ALTER TABLE `hotels`
  ADD CONSTRAINT `hotels_ibfk_1` FOREIGN KEY (`group_id`) REFERENCES `groups` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `hotels_ibfk_2` FOREIGN KEY (`responsible_id`) REFERENCES `responsible` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `remarks`
--
ALTER TABLE `remarks`
  ADD CONSTRAINT `remarks_ibfk_1` FOREIGN KEY (`group_id`) REFERENCES `groups` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `remarks_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `status_history`
--
ALTER TABLE `status_history`
  ADD CONSTRAINT `status_history_ibfk_1` FOREIGN KEY (`group_id`) REFERENCES `groups` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `status_history_ibfk_2` FOREIGN KEY (`changed_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `transportation`
--
ALTER TABLE `transportation`
  ADD CONSTRAINT `transportation_ibfk_1` FOREIGN KEY (`group_id`) REFERENCES `groups` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `transportation_ibfk_2` FOREIGN KEY (`transport_company_id`) REFERENCES `transport_companies` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `transportation_ibfk_3` FOREIGN KEY (`responsible_id`) REFERENCES `responsible` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `transport_vehicles`
--
ALTER TABLE `transport_vehicles`
  ADD CONSTRAINT `transport_vehicles_ibfk_1` FOREIGN KEY (`company_id`) REFERENCES `transport_companies` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `umrah_activities`
--
ALTER TABLE `umrah_activities`
  ADD CONSTRAINT `umrah_activities_ibfk_1` FOREIGN KEY (`group_id`) REFERENCES `groups` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `umrah_activities_ibfk_2` FOREIGN KEY (`responsible_id`) REFERENCES `responsible` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `users`
--
ALTER TABLE `users`
  ADD CONSTRAINT `users_ibfk_1` FOREIGN KEY (`agency_id`) REFERENCES `agencies` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `user_activity_logs`
--
ALTER TABLE `user_activity_logs`
  ADD CONSTRAINT `user_activity_logs_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `user_activity_logs_ibfk_2` FOREIGN KEY (`agency_id`) REFERENCES `agencies` (`id`) ON DELETE SET NULL;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
