-- Create messages table for role-based communication system
-- Wakil → Al Manar (received by Checker & Amaliyat)
-- Checker ↔ Amaliyat (direct communication)
-- Admin can see/send all messages

CREATE TABLE IF NOT EXISTS messages (
  id INT PRIMARY KEY AUTO_INCREMENT,
  sender_id INT NOT NULL,
  sender_role ENUM('wakil', 'checker', 'amaliyat', 'admin') NOT NULL,
  receiver_id INT NULL,
  receiver_role ENUM('wakil', 'checker', 'amaliyat', 'admin', 'al_manar') NULL,
  message_text TEXT NULL,
  message_type ENUM('text', 'image', 'voice', 'file') DEFAULT 'text',
  file_url VARCHAR(500) NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  read_at TIMESTAMP NULL,
  INDEX idx_sender (sender_id, sender_role),
  INDEX idx_receiver (receiver_id, receiver_role),
  INDEX idx_created (created_at),
  FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
);