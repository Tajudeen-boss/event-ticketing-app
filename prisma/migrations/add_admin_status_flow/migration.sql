-- CreateTable Admin
CREATE TABLE `Admin` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Admin_email_key`(`email`),
    INDEX `Admin_email_idx`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AlterTable Attendee
ALTER TABLE `Attendee` ADD COLUMN `status` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
ADD COLUMN `rejectionReason` VARCHAR(191);

-- AlterTable Event - Modify organizerId to link to Admin
-- First, we need to handle the existing organizerId data
-- For now, we'll keep the constraint flexible during migration
ALTER TABLE `Event` DROP FOREIGN KEY `Event_organizerId_fkey`;
ALTER TABLE `Event` ADD CONSTRAINT `Event_organizerId_fkey` FOREIGN KEY (`organizerId`) REFERENCES `Admin`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
