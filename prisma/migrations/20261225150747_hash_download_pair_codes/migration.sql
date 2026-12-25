-- Remove all pre-existing plaintext pair codes (short-lived credentials) before changing column semantics.
DELETE FROM "download_pair_codes";

ALTER TABLE "download_pair_codes" DROP CONSTRAINT "download_pair_codes_pkey";
ALTER TABLE "download_pair_codes" RENAME COLUMN "code" TO "code_hash";
ALTER TABLE "download_pair_codes" ALTER COLUMN "code_hash" SET DATA TYPE VARCHAR(64);
ALTER TABLE "download_pair_codes" ADD CONSTRAINT "download_pair_codes_pkey" PRIMARY KEY ("code_hash");
