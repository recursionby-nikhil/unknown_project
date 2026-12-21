-- Email verification is no longer part of the platform.
DROP TABLE "VerificationToken";
DROP TYPE "TokenPurpose";
ALTER TABLE "User" DROP COLUMN "emailVerifiedAt";
