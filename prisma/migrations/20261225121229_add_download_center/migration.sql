-- CreateEnum
CREATE TYPE "download_provider" AS ENUM ('ODE', 'SHARE', 'GITHUB', 'DIRECT');

-- CreateEnum
CREATE TYPE "download_mode" AS ENUM ('direct', 'fallback_share');

-- CreateEnum
CREATE TYPE "download_task_status" AS ENUM ('queued', 'claimed', 'downloading', 'extracting', 'extracted_ready_install', 'completed', 'failed', 'paused', 'canceled');

-- CreateTable
CREATE TABLE "download_sources" (
    "id" TEXT NOT NULL,
    "resource_id" UUID,
    "provider" "download_provider" NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "ode_params" JSONB,
    "share_url" VARCHAR(1000),
    "share_code" VARCHAR(60),
    "pan_type" VARCHAR(30),
    "extract_password" TEXT,
    "file_size_bytes" BIGINT,
    "auto_extract" BOOLEAN NOT NULL DEFAULT true,
    "auto_clean" BOOLEAN NOT NULL DEFAULT true,
    "is_green_software" BOOLEAN NOT NULL DEFAULT false,
    "manual_only" BOOLEAN NOT NULL DEFAULT false,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "download_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "download_devices" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "token_hash" VARCHAR(128) NOT NULL,
    "app_version" VARCHAR(30),
    "last_seen_at" TIMESTAMPTZ(6),
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "download_devices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "download_pair_codes" (
    "code" VARCHAR(6) NOT NULL,
    "user_id" UUID NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "used_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "download_pair_codes_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "download_tasks" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "device_id" UUID,
    "source_id" TEXT,
    "title" VARCHAR(200) NOT NULL,
    "provider" "download_provider" NOT NULL,
    "mode" "download_mode" NOT NULL DEFAULT 'direct',
    "status" "download_task_status" NOT NULL DEFAULT 'queued',
    "desired_action" VARCHAR(40),
    "file_name" VARCHAR(500),
    "save_dir" VARCHAR(500),
    "main_exe_path" VARCHAR(1000),
    "total_bytes" BIGINT NOT NULL DEFAULT 0,
    "completed_bytes" BIGINT NOT NULL DEFAULT 0,
    "speed_bps" BIGINT NOT NULL DEFAULT 0,
    "progress" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "extract_progress" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "reparse_count" INTEGER NOT NULL DEFAULT 0,
    "source_snapshot" JSONB,
    "extract_password_cipher" TEXT,
    "used_fallback" BOOLEAN NOT NULL DEFAULT false,
    "fail_reason" TEXT,
    "lease_until" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "download_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "download_sources_resource_id_enabled_priority_idx" ON "download_sources"("resource_id", "enabled", "priority");

-- CreateIndex
CREATE UNIQUE INDEX "download_devices_token_hash_key" ON "download_devices"("token_hash");

-- CreateIndex
CREATE INDEX "download_devices_user_id_idx" ON "download_devices"("user_id");

-- CreateIndex
CREATE INDEX "download_pair_codes_user_id_idx" ON "download_pair_codes"("user_id");

-- CreateIndex
CREATE INDEX "download_tasks_user_id_created_at_idx" ON "download_tasks"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "download_tasks_status_lease_until_idx" ON "download_tasks"("status", "lease_until");

-- CreateIndex
CREATE INDEX "download_tasks_device_id_status_idx" ON "download_tasks"("device_id", "status");

-- AddForeignKey
ALTER TABLE "download_tasks" ADD CONSTRAINT "download_tasks_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "download_sources"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "download_tasks" ADD CONSTRAINT "download_tasks_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "download_devices"("id") ON DELETE SET NULL ON UPDATE CASCADE;
