CREATE TABLE `inferred_speakers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`recording_id` integer NOT NULL,
	`speaker_label` text NOT NULL,
	`possible_person_name` text,
	`confidence` text DEFAULT 'low' NOT NULL,
	`evidence_json` text,
	FOREIGN KEY (`recording_id`) REFERENCES `recordings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `inferred_speakers_recording_id_idx` ON `inferred_speakers` (`recording_id`);--> statement-breakpoint
CREATE TABLE `recordings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`family_id` integer,
	`uploaded_by_user_id` text NOT NULL,
	`file_name` text NOT NULL,
	`mime_type` text,
	`status` text DEFAULT 'uploaded' NOT NULL,
	`transcript` text,
	`suggested_title` text,
	`summary` text,
	`article_draft` text,
	`analysis_json` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`family_id`) REFERENCES `families`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`uploaded_by_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `recordings_family_id_idx` ON `recordings` (`family_id`);--> statement-breakpoint
CREATE INDEX `recordings_uploaded_by_user_id_idx` ON `recordings` (`uploaded_by_user_id`);--> statement-breakpoint
CREATE TABLE `transcript_turns` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`recording_id` integer NOT NULL,
	`speaker_label` text NOT NULL,
	`text` text NOT NULL,
	`confidence` text DEFAULT 'low' NOT NULL,
	`position` integer NOT NULL,
	FOREIGN KEY (`recording_id`) REFERENCES `recordings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `transcript_turns_recording_id_idx` ON `transcript_turns` (`recording_id`);