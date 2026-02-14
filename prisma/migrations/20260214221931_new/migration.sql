/*
  Warnings:

  - You are about to drop the column `date` on the `Event` table. All the data in the column will be lost.
  - You are about to drop the column `ticketPrice` on the `Event` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[eventId,email]` on the table `Attendee` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `eventId` to the `AdminSession` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ticketType` to the `Attendee` table without a default value. This is not possible if the table is not empty.
  - Added the required column `adminEmail` to the `AuditLog` table without a default value. This is not possible if the table is not empty.
  - Added the required column `earlyBirdDeadline` to the `Event` table without a default value. This is not possible if the table is not empty.
  - Added the required column `earlyBirdPrice` to the `Event` table without a default value. This is not possible if the table is not empty.
  - Added the required column `eventDate` to the `Event` table without a default value. This is not possible if the table is not empty.
  - Added the required column `organizerEmail` to the `Event` table without a default value. This is not possible if the table is not empty.
  - Added the required column `organizerId` to the `Event` table without a default value. This is not possible if the table is not empty.
  - Added the required column `organizerName` to the `Event` table without a default value. This is not possible if the table is not empty.
  - Added the required column `regularPrice` to the `Event` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX `Attendee_email_key` ON `Attendee`;

-- DropIndex
DROP INDEX `Event_date_idx` ON `Event`;

-- AlterTable
ALTER TABLE `AdminSession` ADD COLUMN `eventId` VARCHAR(191) NOT NULL;

-- AlterTable
ALTER TABLE `Attendee` ADD COLUMN `ticketType` VARCHAR(191) NOT NULL;

-- AlterTable
ALTER TABLE `AuditLog` ADD COLUMN `adminEmail` VARCHAR(191) NOT NULL,
    MODIFY `attendeeId` VARCHAR(191) NULL,
    MODIFY `attendeeEmail` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `Event` DROP COLUMN `date`,
    DROP COLUMN `ticketPrice`,
    ADD COLUMN `currency` VARCHAR(191) NOT NULL DEFAULT 'USD',
    ADD COLUMN `earlyBirdDeadline` DATETIME(3) NOT NULL,
    ADD COLUMN `earlyBirdPrice` DOUBLE NOT NULL,
    ADD COLUMN `eventDate` DATETIME(3) NOT NULL,
    ADD COLUMN `flyerUrl` VARCHAR(191) NULL,
    ADD COLUMN `organizerEmail` VARCHAR(191) NOT NULL,
    ADD COLUMN `organizerId` VARCHAR(191) NOT NULL,
    ADD COLUMN `organizerName` VARCHAR(191) NOT NULL,
    ADD COLUMN `regularPrice` DOUBLE NOT NULL,
    MODIFY `description` LONGTEXT NULL;

-- CreateTable
CREATE TABLE `TicketType` (
    `id` VARCHAR(191) NOT NULL,
    `eventId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `price` DOUBLE NOT NULL,
    `quantity` INTEGER NOT NULL,
    `quantitySold` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `TicketType_eventId_idx`(`eventId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Order` (
    `id` VARCHAR(191) NOT NULL,
    `eventId` VARCHAR(191) NOT NULL,
    `attendeeEmail` VARCHAR(191) NOT NULL,
    `attendeePhone` VARCHAR(191) NOT NULL,
    `ticketTypeId` VARCHAR(191) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `totalPrice` DOUBLE NOT NULL,
    `currency` VARCHAR(191) NOT NULL,
    `orderStatus` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
    `paymentStatus` VARCHAR(191) NOT NULL DEFAULT 'UNPAID',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Order_eventId_idx`(`eventId`),
    INDEX `Order_attendeeEmail_idx`(`attendeeEmail`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `Attendee_eventId_email_key` ON `Attendee`(`eventId`, `email`);

-- CreateIndex
CREATE INDEX `AuditLog_adminEmail_idx` ON `AuditLog`(`adminEmail`);

-- CreateIndex
CREATE INDEX `Event_eventDate_idx` ON `Event`(`eventDate`);

-- CreateIndex
CREATE INDEX `Event_organizerId_idx` ON `Event`(`organizerId`);

-- AddForeignKey
ALTER TABLE `TicketType` ADD CONSTRAINT `TicketType_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `Event`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Order` ADD CONSTRAINT `Order_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `Event`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
