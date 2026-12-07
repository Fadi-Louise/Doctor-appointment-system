-- Hospital booking database (MySQL 8, utf8mb4).
-- Fresh install: MySQL runs this file once when the data volume is empty (see docker-compose.yml).
-- Existing databases: run backend/db/migrate-hospital.js instead.
-- Tables are created in dependency order, so no FOREIGN_KEY_CHECKS workarounds are needed.

CREATE DATABASE IF NOT EXISTS `doctor_appointments` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `doctor_appointments`;

CREATE TABLE IF NOT EXISTS `addresses` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `street_address` VARCHAR(150) NULL,
  `city` VARCHAR(100) NULL,
  `country` VARCHAR(100) NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `specialties` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `specialties_name_unique` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `doctors` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `first_name` VARCHAR(200) NOT NULL,
  `last_name` VARCHAR(200) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `phone_number` VARCHAR(20) NOT NULL,
  `clinic_address_id` INT NOT NULL,
  `password` VARCHAR(200) NOT NULL,
  `date_of_birth` DATE NOT NULL,
  `slug` VARCHAR(120) NULL,
  `degrees` VARCHAR(255) NULL,
  `bio` TEXT NULL,
  `photo_name` VARCHAR(80) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `doctors_email_unique` (`email`),
  UNIQUE KEY `doctors_slug_unique` (`slug`),
  KEY `doctors_clinic_address_idx` (`clinic_address_id`),
  CONSTRAINT `doctors_clinic_address_fk` FOREIGN KEY (`clinic_address_id`) REFERENCES `addresses` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `doctor_specialties` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `doctor_id` INT NOT NULL,
  `specialty_id` INT NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `doctor_specialties_pair_unique` (`doctor_id`, `specialty_id`),
  KEY `doctor_specialties_specialty_idx` (`specialty_id`),
  CONSTRAINT `doctor_specialties_doctor_fk` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `doctor_specialties_specialty_fk` FOREIGN KEY (`specialty_id`) REFERENCES `specialties` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `patients` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `first_name` VARCHAR(200) NOT NULL,
  `last_name` VARCHAR(200) NOT NULL,
  `email` VARCHAR(150) NULL,
  `phone_number` VARCHAR(20) NOT NULL,
  `date_of_birth` DATE NOT NULL,
  `address_id` INT NULL,
  `password` VARCHAR(200) NULL,
  PRIMARY KEY (`id`),
  KEY `patients_address_idx` (`address_id`),
  CONSTRAINT `patients_address_fk` FOREIGN KEY (`address_id`) REFERENCES `addresses` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `appointments` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `patient_id` INT NOT NULL,
  `doctor_id` INT NOT NULL,
  `appointment_datetime` DATETIME NOT NULL,
  `status` ENUM('pending','scheduled','canceled','completed') NOT NULL DEFAULT 'pending',
  `reason` TEXT NULL,
  PRIMARY KEY (`id`),
  KEY `appointments_patient_idx` (`patient_id`),
  KEY `appointments_doctor_time_idx` (`doctor_id`, `appointment_datetime`),
  CONSTRAINT `appointments_patient_fk` FOREIGN KEY (`patient_id`) REFERENCES `patients` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `appointments_doctor_fk` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Medical records uploaded by doctors (files are stored outside the public folder)
CREATE TABLE IF NOT EXISTS `medical_records` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `appointment_id` INT NOT NULL,
  `doctor_id` INT NOT NULL,
  `original_name` VARCHAR(255) NOT NULL,
  `stored_name` VARCHAR(64) NOT NULL,
  `mime_type` VARCHAR(100) NOT NULL,
  `size` INT NOT NULL,
  `uploaded_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `medical_records_stored_name_unique` (`stored_name`),
  KEY `medical_records_doctor_idx` (`doctor_id`),
  KEY `medical_records_appointment_idx` (`appointment_id`),
  CONSTRAINT `medical_records_appointment_fk` FOREIGN KEY (`appointment_id`) REFERENCES `appointments` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `medical_records_doctor_fk` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Weekly opening hours each doctor sets themselves (weekday: 0 = Sunday ... 6 = Saturday). Patients can only book inside these.
CREATE TABLE IF NOT EXISTS `doctor_availability` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `doctor_id` INT NOT NULL,
  `weekday` TINYINT NOT NULL,
  `start_time` TIME NOT NULL,
  `end_time` TIME NOT NULL,
  `slot_minutes` INT NOT NULL DEFAULT 30,
  PRIMARY KEY (`id`),
  KEY `doctor_availability_doctor_day_idx` (`doctor_id`, `weekday`),
  CONSTRAINT `doctor_availability_doctor_fk` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Photos of the hospital shown in the public gallery (files in uploads/hospital-photos)
CREATE TABLE IF NOT EXISTS `hospital_photos` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `caption` VARCHAR(200) NULL,
  `stored_name` VARCHAR(80) NOT NULL,
  `mime_type` VARCHAR(100) NOT NULL,
  `size` INT NOT NULL,
  `uploaded_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `hospital_photos_stored_name_unique` (`stored_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Security-relevant events; ids and actions only, no patient details
CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `actor_role` VARCHAR(20) NULL,
  `actor_id` INT NULL,
  `action` VARCHAR(60) NOT NULL,
  `target_type` VARCHAR(40) NULL,
  `target_id` INT NULL,
  `outcome` VARCHAR(20) NOT NULL DEFAULT 'success',
  `ip` VARCHAR(45) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `audit_logs_created_idx` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Every WhatsApp link generated for a recipient
CREATE TABLE IF NOT EXISTS `notification_logs` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `appointment_id` INT NULL,
  `sent_by_role` VARCHAR(20) NOT NULL,
  `sent_by_id` INT NULL,
  `recipient_role` VARCHAR(20) NOT NULL,
  `recipient_phone` VARCHAR(20) NOT NULL,
  `appointment_status` VARCHAR(20) NULL,
  `message` TEXT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `notification_logs_appointment_idx` (`appointment_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed data (phone numbers use the international +<country><number> format the API validates)
INSERT INTO `addresses` (`id`, `street_address`, `city`, `country`) VALUES
  (1, 'Main Street 1', 'Damascus', 'Syria'),
  (2, 'Elm Street 2', 'Aleppo', 'Syria');

INSERT INTO `specialties` (`id`, `name`) VALUES
  (1, 'Cardiology'),
  (2, 'Dermatology'),
  (3, 'Orthopedics');

-- Seeded doctors have placeholder passwords (not bcrypt hashes), so they cannot log in until an admin resets them.
INSERT INTO `doctors` (`id`, `first_name`, `last_name`, `email`, `phone_number`, `clinic_address_id`, `password`, `date_of_birth`, `slug`, `degrees`, `bio`) VALUES
  (1, 'John', 'Doe', 'johndoe@example.com', '+963944000001', 1, 'PLACEHOLDER_RESET_REQUIRED', '1975-03-12', 'dr-john-doe', 'MD, FACC', 'Consultant cardiologist with 20 years of experience.'),
  (2, 'Alice', 'Smith', 'alicesmith@example.com', '+963944000002', 2, 'PLACEHOLDER_RESET_REQUIRED', '1980-07-21', 'dr-alice-smith', 'MD, MSc Dermatology', 'Specialist in skin conditions and cosmetic dermatology.');

INSERT INTO `doctor_specialties` (`doctor_id`, `specialty_id`) VALUES
  (1, 1),
  (2, 2);

-- Starting hours for the seeded doctors (Monday to Friday, 09:00 to 17:00, 30-minute visits); doctors change them in their dashboard.
INSERT INTO `doctor_availability` (`doctor_id`, `weekday`, `start_time`, `end_time`, `slot_minutes`)
SELECT d.`id`, w.`weekday`, '09:00:00', '17:00:00', 30
FROM `doctors` d
CROSS JOIN (SELECT 1 AS `weekday` UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5) w;

INSERT INTO `patients` (`id`, `first_name`, `last_name`, `email`, `phone_number`, `date_of_birth`, `address_id`, `password`) VALUES
  (1, 'Jane', 'Johnson', 'janejohnson@example.com', '+963944100001', '1990-05-15', 1, NULL),
  (2, 'Bob', 'Brown', 'bobbrown@example.com', '+963944100002', '1985-10-20', 2, NULL);

INSERT INTO `appointments` (`id`, `patient_id`, `doctor_id`, `appointment_datetime`, `status`, `reason`) VALUES
  (1, 1, 1, '2023-01-20 10:00:00', 'scheduled', 'Regular checkup'),
  (2, 2, 2, '2023-01-22 14:30:00', 'scheduled', 'Skin rash consultation');
