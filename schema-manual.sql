-- Arabic Delivery Collections application schema
-- Safe to run in phpMyAdmin or TiDB SQL Editor.
-- This script uses CREATE TABLE IF NOT EXISTS and does not drop or alter existing data.
-- The Drizzle migration-tracking table is managed separately by drizzle-kit.

CREATE TABLE IF NOT EXISTS `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `openId` varchar(64) NOT NULL,
  `username` varchar(120) DEFAULT NULL,
  `passwordHash` text DEFAULT NULL,
  `name` text DEFAULT NULL,
  `email` varchar(320) DEFAULT NULL,
  `loginMethod` varchar(64) DEFAULT NULL,
  `role` enum('user','admin') NOT NULL DEFAULT 'user',
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `lastSignedIn` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_openId_unique` (`openId`),
  UNIQUE KEY `users_username_unique` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `deliveryAccounts` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(120) NOT NULL,
  `normalizedKey` varchar(120) NOT NULL,
  `isActive` enum('yes','no') NOT NULL DEFAULT 'yes',
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `deliveryAccounts_normalizedKey_unique` (`normalizedKey`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `accountMemberships` (
  `id` int NOT NULL AUTO_INCREMENT,
  `userId` int NOT NULL,
  `accountId` int NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `accountMemberships_user_account_unique` (`userId`,`accountId`),
  KEY `accountMemberships_account_idx` (`accountId`),
  CONSTRAINT `accountMemberships_userId_users_id_fk`
    FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `accountMemberships_accountId_deliveryAccounts_id_fk`
    FOREIGN KEY (`accountId`) REFERENCES `deliveryAccounts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `typingActivities` (
  `id` int NOT NULL AUTO_INCREMENT,
  `userId` int NOT NULL,
  `accountId` int NOT NULL,
  `lastTypedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `typingActivities_user_account_unique` (`userId`,`accountId`),
  KEY `typingActivities_last_typed_idx` (`lastTypedAt`),
  CONSTRAINT `typingActivities_userId_users_id_fk`
    FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `typingActivities_accountId_deliveryAccounts_id_fk`
    FOREIGN KEY (`accountId`) REFERENCES `deliveryAccounts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `deliveries` (
  `id` int NOT NULL AUTO_INCREMENT,
  `accountId` int NOT NULL,
  `deliveryDate` timestamp NOT NULL,
  `recordedAt` timestamp NULL DEFAULT NULL,
  `invoiceNumber` varchar(64) NOT NULL,
  `orderAmount` decimal(12,2) NOT NULL,
  `remainingAmount` decimal(12,2) NOT NULL,
  `sourceSheet` varchar(80) NOT NULL,
  `sourceRow` int NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `deliveries_account_date_idx` (`accountId`,`deliveryDate`),
  UNIQUE KEY `deliveries_source_record_unique` (`accountId`,`sourceSheet`,`sourceRow`),
  KEY `deliveries_invoice_idx` (`invoiceNumber`),
  CONSTRAINT `deliveries_accountId_deliveryAccounts_id_fk`
    FOREIGN KEY (`accountId`) REFERENCES `deliveryAccounts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `collectionRecords` (
  `id` int NOT NULL AUTO_INCREMENT,
  `deliveryId` int NOT NULL,
  `collectedAmount` decimal(12,2) NOT NULL,
  `collectedAt` timestamp NULL DEFAULT NULL,
  `method` varchar(60) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `source` varchar(80) NOT NULL DEFAULT 'excel-import',
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `collectionRecords_delivery_idx` (`deliveryId`),
  CONSTRAINT `collectionRecords_deliveryId_deliveries_id_fk`
    FOREIGN KEY (`deliveryId`) REFERENCES `deliveries` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `orderCountSummaries` (
  `id` int NOT NULL AUTO_INCREMENT,
  `accountName` varchar(120) NOT NULL,
  `normalizedKey` varchar(120) NOT NULL,
  `reportedOrderCount` int NOT NULL,
  `sourceSheet` varchar(80) NOT NULL,
  `sourceRow` int NOT NULL,
  `importedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `orderCountSummaries_source_row_unique` (`sourceSheet`,`sourceRow`),
  KEY `orderCountSummaries_normalized_key_idx` (`normalizedKey`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Verify the application tables after running the script:
-- SHOW TABLES;

-- If `users` already existed before multi-user local authentication, run only
-- the statements for columns that are missing. `CREATE TABLE IF NOT EXISTS`
-- does not modify an existing table.
--
-- ALTER TABLE `users` ADD COLUMN `username` varchar(120) NULL;
-- ALTER TABLE `users` ADD COLUMN `passwordHash` text NULL;
-- ALTER TABLE `users` ADD CONSTRAINT `users_username_unique` UNIQUE (`username`);
