CREATE TABLE `member_block` (
	`member_id` text NOT NULL,
	`blocked_member_id` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`member_id`) REFERENCES `member`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`blocked_member_id`) REFERENCES `member`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `member_block_uq` ON `member_block` (`member_id`,`blocked_member_id`);--> statement-breakpoint
CREATE TABLE `member_comment` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`member_id` text NOT NULL,
	`target` text NOT NULL,
	`parent_id` integer,
	`body` text NOT NULL,
	`status` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`member_id`) REFERENCES `member`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `member_comment_target_idx` ON `member_comment` (`target`,`id`);--> statement-breakpoint
CREATE INDEX `member_comment_member_idx` ON `member_comment` (`member_id`);--> statement-breakpoint
CREATE TABLE `member_save` (
	`member_id` text NOT NULL,
	`target` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`member_id`) REFERENCES `member`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `member_save_uq` ON `member_save` (`member_id`,`target`);--> statement-breakpoint
CREATE TABLE `member_like` (
	`member_id` text NOT NULL,
	`target` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`member_id`) REFERENCES `member`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `member_like_uq` ON `member_like` (`member_id`,`target`);--> statement-breakpoint
CREATE INDEX `member_like_target_idx` ON `member_like` (`target`);--> statement-breakpoint
CREATE TABLE `member_profile` (
	`member_id` text PRIMARY KEY NOT NULL,
	`bio` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`member_id`) REFERENCES `member`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `member_post` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`member_id` text NOT NULL,
	`kind` text NOT NULL,
	`title` text NOT NULL,
	`body` text NOT NULL,
	`url` text NOT NULL,
	`status` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`member_id`) REFERENCES `member`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `member_post_recent_idx` ON `member_post` (`status`,`id`);--> statement-breakpoint
CREATE INDEX `member_post_member_idx` ON `member_post` (`member_id`);--> statement-breakpoint
CREATE TABLE `member_report` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`member_id` text NOT NULL,
	`subject` text NOT NULL,
	`reason` text NOT NULL,
	`status` text NOT NULL,
	`created_at` text NOT NULL,
	`decided_at` text,
	FOREIGN KEY (`member_id`) REFERENCES `member`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `member_report_uq` ON `member_report` (`member_id`,`subject`);--> statement-breakpoint
CREATE INDEX `member_report_status_idx` ON `member_report` (`status`,`id`);