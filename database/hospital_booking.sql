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
  `name_ar` VARCHAR(255) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `specialties_name_unique` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `doctors` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `first_name` VARCHAR(200) NOT NULL,
  `last_name` VARCHAR(200) NOT NULL,
  `first_name_ar` VARCHAR(200) NULL,
  `last_name_ar` VARCHAR(200) NULL,
  `email` VARCHAR(150) NOT NULL,
  `username` VARCHAR(40) NULL,
  `phone_number` VARCHAR(20) NOT NULL,
  `clinic_address_id` INT NOT NULL,
  `password` VARCHAR(200) NOT NULL,
  `date_of_birth` DATE NOT NULL,
  `slug` VARCHAR(120) NULL,
  `degrees` VARCHAR(255) NULL,
  `bio` TEXT NULL,
  `degrees_ar` VARCHAR(255) NULL,
  `bio_ar` TEXT NULL,
  `photo_name` VARCHAR(80) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `doctors_email_unique` (`email`),
  UNIQUE KEY `doctors_username_unique` (`username`),
  UNIQUE KEY `doctors_slug_unique` (`slug`),
  KEY `doctors_clinic_address_idx` (`clinic_address_id`),
  CONSTRAINT `doctors_clinic_address_fk` FOREIGN KEY (`clinic_address_id`) REFERENCES `addresses` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `secretaries` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `first_name` VARCHAR(200) NOT NULL,
  `last_name` VARCHAR(200) NOT NULL,
  `username` VARCHAR(40) NOT NULL,
  `password` VARCHAR(200) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `secretaries_username_unique` (`username`)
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

-- The surgeries the hospital offers (shown on the landing page and booked on /surgery)
CREATE TABLE IF NOT EXISTS `surgery_types` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `specialty_id` INT NOT NULL,
  `slug` VARCHAR(80) NOT NULL,
  `icon` VARCHAR(16) NULL,
  `name_en` VARCHAR(150) NOT NULL,
  `name_ar` VARCHAR(150) NOT NULL,
  `summary_en` TEXT NOT NULL,
  `summary_ar` TEXT NOT NULL,
  `anesthesia_en` VARCHAR(120) NOT NULL,
  `anesthesia_ar` VARCHAR(120) NOT NULL,
  `preparation_en` TEXT NOT NULL,
  `preparation_ar` TEXT NOT NULL,
  `recovery_en` TEXT NOT NULL,
  `recovery_ar` TEXT NOT NULL,
  `duration_minutes` INT NOT NULL,
  `hospital_stay_days` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `surgery_types_slug_unique` (`slug`),
  KEY `surgery_types_specialty_idx` (`specialty_id`),
  CONSTRAINT `surgery_types_specialty_fk` FOREIGN KEY (`specialty_id`) REFERENCES `specialties` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `appointments` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `patient_id` INT NOT NULL,
  `doctor_id` INT NOT NULL,
  `appointment_datetime` DATETIME NOT NULL,
  `status` ENUM('pending','scheduled','canceled','completed') NOT NULL DEFAULT 'pending',
  `reason` TEXT NULL,
  `type` ENUM('consultation','surgery') NOT NULL DEFAULT 'consultation',
  `surgery_type_id` INT NULL,
  PRIMARY KEY (`id`),
  KEY `appointments_patient_idx` (`patient_id`),
  KEY `appointments_doctor_time_idx` (`doctor_id`, `appointment_datetime`),
  KEY `appointments_surgery_idx` (`surgery_type_id`),
  CONSTRAINT `appointments_surgery_fk` FOREIGN KEY (`surgery_type_id`) REFERENCES `surgery_types` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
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

INSERT INTO `specialties` (`name`, `name_ar`) VALUES
  ('General Surgery', 'جراحة عامة'),
  ('Plastic Surgery', 'جراحة تجميلية'),
  ('Urology', 'جراحة بولية'),
  ('Radiology', 'الأشعة'),
  ('Ophthalmology', 'طب العيون'),
  ('Otorhinolaryngology', 'أنف وأذن وحنجرة'),
  ('Neurosurgery', 'جراحة عصبية'),
  ('Intensive Care', 'العناية المشددة'),
  ('Pediatrics', 'أمراض الأطفال');

-- SURGERY_SEED_START
INSERT INTO `surgery_types` (`specialty_id`, `slug`, `icon`, `name_en`, `name_ar`, `summary_en`, `summary_ar`, `anesthesia_en`, `anesthesia_ar`, `preparation_en`, `preparation_ar`, `recovery_en`, `recovery_ar`, `duration_minutes`, `hospital_stay_days`) VALUES
  ((SELECT `id` FROM `specialties` WHERE `name` = 'Cardiology'), 'coronary-bypass', '❤️', 'Coronary artery bypass', 'جراحة تجاوز الشريان التاجي', 'Restores blood flow to the heart by bypassing blocked coronary arteries with healthy vessels.', 'تعيد تدفق الدم إلى القلب عبر تجاوز الشرايين التاجية المسدودة باستخدام أوعية سليمة.', 'General anesthesia', 'تخدير عام', 'Fast for 8 hours, stop blood thinners as instructed, bring your recent heart tests and medication list.', 'الصيام 8 ساعات، وإيقاف مميعات الدم حسب التعليمات، وإحضار فحوص القلب الأخيرة وقائمة الأدوية.', 'About 7 days in hospital, then 6 to 12 weeks of gradual recovery with cardiac rehabilitation.', 'حوالي 7 أيام في المستشفى ثم 6 إلى 12 أسبوعاً من التعافي التدريجي مع إعادة التأهيل القلبي.', 240, 7),
  ((SELECT `id` FROM `specialties` WHERE `name` = 'Cardiology'), 'pacemaker-implant', '💓', 'Pacemaker implantation', 'زرع جهاز تنظيم ضربات القلب', 'A small device is placed under the skin to keep the heart beating at a safe, steady rhythm.', 'يُوضع جهاز صغير تحت الجلد للحفاظ على انتظام ضربات القلب بشكل آمن.', 'Local anesthesia with sedation', 'تخدير موضعي مع مهدئ', 'Fast for 6 hours, shower with antiseptic soap the night before, and tell us about any allergies.', 'الصيام 6 ساعات، والاستحمام بصابون مطهر في الليلة السابقة، وإخبارنا بأي حساسية.', 'Home the next day. Avoid lifting the arm above shoulder level for 4 weeks.', 'العودة إلى المنزل في اليوم التالي، وتجنب رفع الذراع فوق مستوى الكتف لمدة 4 أسابيع.', 90, 1),
  ((SELECT `id` FROM `specialties` WHERE `name` = 'Cardiology'), 'angioplasty-stent', '🫀', 'Angioplasty and stent', 'رأب الأوعية وتركيب الدعامة', 'A balloon and a small mesh tube (stent) open a narrowed heart artery through a thin catheter.', 'يُفتح الشريان المتضيق في القلب باستخدام بالون ودعامة شبكية صغيرة عبر قسطرة رفيعة.', 'Local anesthesia with light sedation', 'تخدير موضعي مع مهدئ خفيف', 'Fast for 6 hours, take your regular heart medication unless told otherwise, and arrange a ride home.', 'الصيام 6 ساعات، ومواصلة أدوية القلب المعتادة ما لم يُطلب غير ذلك، وترتيب وسيلة نقل للعودة.', 'Most patients go home the next day and return to normal activity within a week.', 'يعود معظم المرضى إلى المنزل في اليوم التالي ويستأنفون نشاطهم المعتاد خلال أسبوع.', 60, 1),
  ((SELECT `id` FROM `specialties` WHERE `name` = 'Dermatology'), 'mohs-surgery', '🔬', 'Mohs surgery for skin cancer', 'جراحة موس لسرطان الجلد', 'Skin cancer is removed layer by layer and checked under the microscope, protecting as much healthy skin as possible.', 'تُزال الخلايا السرطانية طبقة بعد طبقة وتُفحص تحت المجهر مع الحفاظ على أكبر قدر من الجلد السليم.', 'Local anesthesia', 'تخدير موضعي', 'Eat normally, avoid aspirin unless prescribed, and plan for a few hours at the hospital.', 'تناول الطعام بشكل طبيعي، وتجنب الأسبرين إلا إذا وُصف لك، وخصص بضع ساعات للبقاء في المستشفى.', 'Same-day discharge. Keep the wound clean and covered; stitches come out after 7 to 14 days.', 'الخروج في اليوم نفسه. حافظ على نظافة الجرح وتغطيته، وتُزال الغرز بعد 7 إلى 14 يوماً.', 120, 0),
  ((SELECT `id` FROM `specialties` WHERE `name` = 'Dermatology'), 'lesion-removal', '🩹', 'Mole and skin lesion removal', 'استئصال الشامات والأورام الجلدية', 'Safe removal of moles, cysts and other skin growths, with the tissue sent for testing when needed.', 'إزالة آمنة للشامات والأكياس وأي نموات جلدية أخرى، مع إرسال العينة للفحص عند الحاجة.', 'Local anesthesia', 'تخدير موضعي', 'No special preparation. Do not apply creams to the area on the day of the procedure.', 'لا يلزم تحضير خاص، ويُرجى عدم وضع أي كريمات على المنطقة يوم الإجراء.', 'Back to daily life immediately. Small dressing for a few days.', 'العودة إلى الحياة اليومية مباشرة مع ضماد صغير لبضعة أيام.', 45, 0),
  ((SELECT `id` FROM `specialties` WHERE `name` = 'Dermatology'), 'scar-revision', '✨', 'Scar revision', 'تجميل الندبات', 'Improves the look and feel of scars from injury, surgery or burns.', 'تحسّن مظهر الندبات الناتجة عن الإصابات أو العمليات أو الحروق وملمسها.', 'Local anesthesia', 'تخدير موضعي', 'Avoid sun exposure and smoking for two weeks before the procedure.', 'تجنب التعرض للشمس والتدخين لمدة أسبوعين قبل الإجراء.', 'Redness fades over several weeks. Use sunscreen on the area for six months.', 'يخفّ الاحمرار خلال عدة أسابيع، ويُنصح باستخدام واقي الشمس على المنطقة لمدة ستة أشهر.', 60, 0),
  ((SELECT `id` FROM `specialties` WHERE `name` = 'Orthopedics'), 'knee-replacement', '🦵', 'Knee replacement', 'استبدال مفصل الركبة', 'A worn knee joint is replaced with an artificial one to relieve pain and restore movement.', 'يُستبدل مفصل الركبة المتآكل بمفصل صناعي لتخفيف الألم واستعادة الحركة.', 'Spinal or general anesthesia', 'تخدير نصفي أو عام', 'Fast for 8 hours, prepare your home for limited walking, and bring your X-rays and medication list.', 'الصيام 8 ساعات، وتهيئة المنزل لقلة الحركة، وإحضار صور الأشعة وقائمة الأدوية.', 'Walking with support the day after surgery. Physiotherapy for 6 to 12 weeks.', 'المشي بمساعدة في اليوم التالي للجراحة، ثم علاج طبيعي لمدة 6 إلى 12 أسبوعاً.', 120, 3),
  ((SELECT `id` FROM `specialties` WHERE `name` = 'Orthopedics'), 'hip-replacement', '🦴', 'Hip replacement', 'استبدال مفصل الورك', 'A damaged hip joint is replaced with an artificial joint to reduce pain and improve walking.', 'يُستبدل مفصل الورك المتضرر بمفصل صناعي لتقليل الألم وتحسين المشي.', 'Spinal or general anesthesia', 'تخدير نصفي أو عام', 'Fast for 8 hours, stop smoking, and arrange help at home for the first weeks.', 'الصيام 8 ساعات، والإقلاع عن التدخين، وترتيب مساعدة في المنزل خلال الأسابيع الأولى.', 'Up to 4 days in hospital, walking aids for 4 to 6 weeks, full recovery in about 3 months.', 'حتى 4 أيام في المستشفى، ومعينات المشي لمدة 4 إلى 6 أسابيع، وتعافٍ كامل خلال نحو 3 أشهر.', 120, 4),
  ((SELECT `id` FROM `specialties` WHERE `name` = 'Orthopedics'), 'acl-reconstruction', '🏃', 'ACL ligament reconstruction', 'إعادة بناء الرباط الصليبي الأمامي', 'A torn knee ligament is rebuilt with a tendon graft using keyhole surgery.', 'يُعاد بناء الرباط الممزق في الركبة بطعم من الوتر باستخدام المنظار الجراحي.', 'Spinal or general anesthesia', 'تخدير نصفي أو عام', 'Fast for 8 hours and bring your MRI report. Physiotherapy before surgery speeds recovery.', 'الصيام 8 ساعات وإحضار تقرير الرنين المغناطيسي، والعلاج الطبيعي قبل الجراحة يسرّع التعافي.', 'Crutches for 2 weeks, return to sport after 6 to 9 months of guided rehabilitation.', 'عكازات لمدة أسبوعين، والعودة إلى الرياضة بعد 6 إلى 9 أشهر من إعادة التأهيل الموجّه.', 90, 1);
-- SURGERY_SEED_END

-- Seeded doctors have placeholder passwords (not bcrypt hashes), so they cannot log in until an admin resets them.
INSERT INTO `doctors` (`id`, `first_name`, `last_name`, `email`, `username`, `phone_number`, `clinic_address_id`, `password`, `date_of_birth`, `slug`, `degrees`, `bio`) VALUES
  (1, 'John', 'Doe', 'johndoe@example.com', 'john.doe', '+963944000001', 1, 'PLACEHOLDER_RESET_REQUIRED', '1975-03-12', 'dr-john-doe', 'MD, FACC', 'Consultant cardiologist with 20 years of experience.'),
  (2, 'Alice', 'Smith', 'alicesmith@example.com', 'alice.smith', '+963944000002', 2, 'PLACEHOLDER_RESET_REQUIRED', '1980-07-21', 'dr-alice-smith', 'MD, MSc Dermatology', 'Specialist in skin conditions and cosmetic dermatology.');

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

-- Arabic names shown when the site language is Arabic (backend/db/migrate-arabic-names.js does the same for existing databases)
UPDATE `specialties` SET `name_ar` = 'أمراض القلب' WHERE `name` = 'Cardiology';
UPDATE `specialties` SET `name_ar` = 'الأمراض الجلدية' WHERE `name` = 'Dermatology';
UPDATE `specialties` SET `name_ar` = 'جراحة عظمية' WHERE `name` = 'Orthopedics';
UPDATE `doctors` SET `first_name_ar` = 'جون', `last_name_ar` = 'دو', `degrees_ar` = 'دكتوراه في الطب، زميل الكلية الأمريكية لأمراض القلب', `bio_ar` = 'استشاري أمراض القلب بخبرة 20 عامًا.' WHERE `slug` = 'dr-john-doe';
UPDATE `doctors` SET `first_name_ar` = 'أليس', `last_name_ar` = 'سميث', `degrees_ar` = 'دكتوراه في الطب، ماجستير في الأمراض الجلدية', `bio_ar` = 'أخصائية في الأمراض الجلدية والتجميل الجلدي.' WHERE `slug` = 'dr-alice-smith';
