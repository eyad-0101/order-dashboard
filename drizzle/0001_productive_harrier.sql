CREATE TABLE `accountMemberships` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`accountId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `accountMemberships_id` PRIMARY KEY(`id`),
	CONSTRAINT `accountMemberships_user_account_unique` UNIQUE(`userId`,`accountId`)
);
--> statement-breakpoint
CREATE TABLE `collectionRecords` (
	`id` int AUTO_INCREMENT NOT NULL,
	`deliveryId` int NOT NULL,
	`collectedAmount` decimal(12,2) NOT NULL,
	`collectedAt` timestamp,
	`method` varchar(60),
	`notes` text,
	`source` varchar(80) NOT NULL DEFAULT 'excel-import',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `collectionRecords_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `deliveries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`accountId` int NOT NULL,
	`deliveryDate` timestamp NOT NULL,
	`recordedAt` timestamp,
	`invoiceNumber` varchar(64) NOT NULL,
	`orderAmount` decimal(12,2) NOT NULL,
	`remainingAmount` decimal(12,2) NOT NULL,
	`sourceSheet` varchar(80) NOT NULL,
	`sourceRow` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `deliveries_id` PRIMARY KEY(`id`),
	CONSTRAINT `deliveries_source_record_unique` UNIQUE(`accountId`,`sourceSheet`,`sourceRow`)
);
--> statement-breakpoint
CREATE TABLE `deliveryAccounts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(120) NOT NULL,
	`normalizedKey` varchar(120) NOT NULL,
	`isActive` enum('yes','no') NOT NULL DEFAULT 'yes',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `deliveryAccounts_id` PRIMARY KEY(`id`),
	CONSTRAINT `deliveryAccounts_normalizedKey_unique` UNIQUE(`normalizedKey`)
);
--> statement-breakpoint
ALTER TABLE `accountMemberships` ADD CONSTRAINT `accountMemberships_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `accountMemberships` ADD CONSTRAINT `accountMemberships_accountId_deliveryAccounts_id_fk` FOREIGN KEY (`accountId`) REFERENCES `deliveryAccounts`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `collectionRecords` ADD CONSTRAINT `collectionRecords_deliveryId_deliveries_id_fk` FOREIGN KEY (`deliveryId`) REFERENCES `deliveries`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `deliveries` ADD CONSTRAINT `deliveries_accountId_deliveryAccounts_id_fk` FOREIGN KEY (`accountId`) REFERENCES `deliveryAccounts`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `accountMemberships_account_idx` ON `accountMemberships` (`accountId`);--> statement-breakpoint
CREATE INDEX `collectionRecords_delivery_idx` ON `collectionRecords` (`deliveryId`);--> statement-breakpoint
CREATE INDEX `deliveries_account_date_idx` ON `deliveries` (`accountId`,`deliveryDate`);--> statement-breakpoint
CREATE INDEX `deliveries_invoice_idx` ON `deliveries` (`invoiceNumber`);