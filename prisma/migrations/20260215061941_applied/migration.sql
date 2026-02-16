/*
  Warnings:

  - You are about to drop the column `organizerEmail` on the `Event` table. All the data in the column will be lost.
  - You are about to drop the column `organizerName` on the `Event` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `Event` DROP COLUMN `organizerEmail`,
    DROP COLUMN `organizerName`;
