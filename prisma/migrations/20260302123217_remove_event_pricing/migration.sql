/*
  Warnings:

  - You are about to drop the column `earlyBirdDeadline` on the `Event` table. All the data in the column will be lost.
  - You are about to drop the column `earlyBirdPrice` on the `Event` table. All the data in the column will be lost.
  - You are about to drop the column `regularPrice` on the `Event` table. All the data in the column will be lost.
  - You are about to drop the column `price` on the `TicketType` table. All the data in the column will be lost.
  - Added the required column `regularPrice` to the `TicketType` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `Event` DROP COLUMN `earlyBirdDeadline`,
    DROP COLUMN `earlyBirdPrice`,
    DROP COLUMN `regularPrice`,
    ADD COLUMN `accountName` VARCHAR(191) NULL,
    ADD COLUMN `accountNumber` VARCHAR(191) NULL,
    ADD COLUMN `bankName` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `TicketType` DROP COLUMN `price`,
    ADD COLUMN `earlyBirdDeadline` DATETIME(3) NULL,
    ADD COLUMN `earlyBirdPrice` DOUBLE NULL,
    ADD COLUMN `regularDeadline` DATETIME(3) NULL,
    ADD COLUMN `regularPrice` DOUBLE NOT NULL,
    MODIFY `quantity` INTEGER NULL;
