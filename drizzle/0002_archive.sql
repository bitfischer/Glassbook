ALTER TABLE `lenses` ADD `storage_location` text;
--> statement-breakpoint
ALTER TABLE `lenses` ADD `estimated_value_minor` integer;
--> statement-breakpoint
ALTER TABLE `lenses` ADD `tags` text;
--> statement-breakpoint
CREATE TABLE `lens_documents` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`lens_id` integer NOT NULL,
	`storage_key` text NOT NULL,
	`original_name` text NOT NULL,
	`mime_type` text NOT NULL,
	`size_bytes` integer NOT NULL,
	`kind` text DEFAULT 'other' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`lens_id`) REFERENCES `lenses`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `lens_documents_storage_key_idx` ON `lens_documents` (`storage_key`);
--> statement-breakpoint
CREATE INDEX `lens_documents_lens_idx` ON `lens_documents` (`lens_id`);
