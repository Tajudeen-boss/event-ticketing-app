/*
  Warnings:

  - Added the required column `adminEmail` to the `AdminSession` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `AdminSession` ADD COLUMN `adminEmail` VARCHAR(191) NOT NULL;
