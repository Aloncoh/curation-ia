ALTER TABLE `member_profile` ADD `username` text;--> statement-breakpoint
ALTER TABLE `member_profile` ADD `username_at` text;--> statement-breakpoint
ALTER TABLE `member_profile` ADD `messages_closed` integer DEFAULT false NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `member_profile_username_uq` ON `member_profile` (`username`);