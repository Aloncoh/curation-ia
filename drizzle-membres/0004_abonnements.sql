CREATE TABLE `member_follow` (
	`member_id` text NOT NULL,
	`followed_member_id` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`member_id`) REFERENCES `member`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`followed_member_id`) REFERENCES `member`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `member_follow_uq` ON `member_follow` (`member_id`,`followed_member_id`);--> statement-breakpoint
CREATE INDEX `member_follow_followed_idx` ON `member_follow` (`followed_member_id`,`created_at`);