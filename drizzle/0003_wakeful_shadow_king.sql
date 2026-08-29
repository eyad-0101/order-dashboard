CREATE TABLE `orderCountSummaries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`accountName` varchar(120) NOT NULL,
	`normalizedKey` varchar(120) NOT NULL,
	`reportedOrderCount` int NOT NULL,
	`sourceSheet` varchar(80) NOT NULL,
	`sourceRow` int NOT NULL,
	`importedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `orderCountSummaries_id` PRIMARY KEY(`id`),
	CONSTRAINT `orderCountSummaries_source_row_unique` UNIQUE(`sourceSheet`,`sourceRow`)
);
--> statement-breakpoint
CREATE INDEX `orderCountSummaries_normalized_key_idx` ON `orderCountSummaries` (`normalizedKey`);