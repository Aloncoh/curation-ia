CREATE TABLE `member_moderation` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`member_id` text NOT NULL,
	`subject` text NOT NULL,
	`reason` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`member_id`) REFERENCES `member`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `member_moderation_member_idx` ON `member_moderation` (`member_id`);--> statement-breakpoint
CREATE TABLE `member_seen` (
	`member_id` text PRIMARY KEY NOT NULL,
	`seen_at` text NOT NULL,
	FOREIGN KEY (`member_id`) REFERENCES `member`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `visitor_report` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`subject` text NOT NULL,
	`reason` text NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`status` text NOT NULL,
	`created_at` text NOT NULL,
	`decided_at` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `visitor_report_uq` ON `visitor_report` (`email`,`subject`);--> statement-breakpoint
CREATE INDEX `visitor_report_status_idx` ON `visitor_report` (`status`,`id`);--> statement-breakpoint
CREATE INDEX `visitor_report_recent_idx` ON `visitor_report` (`created_at`);