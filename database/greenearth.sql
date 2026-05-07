-- greenearth.sql
-- MySQL schema for Green Earth (XAMPP)

CREATE DATABASE IF NOT EXISTS greenearth
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE greenearth;

-- Contact messages
CREATE TABLE IF NOT EXISTS contact_messages (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_contact_email (email)
) ENGINE=InnoDB;

-- Donations (amount in VND)
CREATE TABLE IF NOT EXISTS donations (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  amount_vnd BIGINT UNSIGNED NOT NULL,
  purpose ENUM('tree','sea','recycle','animal') NOT NULL,
  participants INT UNSIGNED NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_donations_created_at (created_at)
) ENGINE=InnoDB;

-- CO2 calculations
CREATE TABLE IF NOT EXISTS co2_calculations (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  km DECIMAL(10,2) NOT NULL,
  hours DECIMAL(10,2) NOT NULL,
  bags DECIMAL(10,2) NOT NULL,
  kg_total DECIMAL(12,2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_co2_created_at (created_at)
) ENGINE=InnoDB;

