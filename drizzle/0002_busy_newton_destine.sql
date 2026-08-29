CREATE TABLE `typingActivities` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`accountId` int NOT NULL,
	`lastTypedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `typingActivities_id` PRIMARY KEY(`id`),
	CONSTRAINT `typingActivities_user_account_unique` UNIQUE(`userId`,`accountId`)
);
--> statement-breakpoint
ALTER TABLE `typingActivities` ADD CONSTRAINT `typingActivities_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `typingActivities` ADD CONSTRAINT `typingActivities_accountId_deliveryAccounts_id_fk` FOREIGN KEY (`accountId`) REFERENCES `deliveryAccounts`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `typingActivities_last_typed_idx` ON `typingActivities` (`lastTypedAt`);