from tortoise import BaseDBAsyncClient

RUN_IN_TRANSACTION = True


async def upgrade(db: BaseDBAsyncClient) -> str:
    return """
        CREATE TABLE IF NOT EXISTS "users" (
    "id" BIGSERIAL NOT NULL PRIMARY KEY,
    "email" VARCHAR(255) NOT NULL UNIQUE,
    "password_hash" VARCHAR(255) NOT NULL,
    "full_name" VARCHAR(255) NOT NULL,
    "role" VARCHAR(16) NOT NULL,
    "avatar_url" VARCHAR(512),
    "is_active" BOOL NOT NULL DEFAULT True,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
COMMENT ON COLUMN "users"."role" IS 'MENTOR: mentor\nADMIN: admin';
CREATE TABLE IF NOT EXISTS "properties" (
    "id" BIGSERIAL NOT NULL PRIMARY KEY,
    "name" VARCHAR(255) NOT NULL UNIQUE,
    "is_active" BOOL NOT NULL DEFAULT True,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS "mentees" (
    "id" BIGSERIAL NOT NULL PRIMARY KEY,
    "full_name" VARCHAR(255) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "avatar_url" VARCHAR(512),
    "mentoring_start_date" DATE NOT NULL,
    "deleted_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "property_id" BIGINT NOT NULL REFERENCES "properties" ("id") ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS "shifts" (
    "id" BIGSERIAL NOT NULL PRIMARY KEY,
    "day_number" SMALLINT NOT NULL,
    "shift_date" DATE NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mentee_id" BIGINT NOT NULL REFERENCES "mentees" ("id") ON DELETE CASCADE,
    "mentor_id" BIGINT NOT NULL REFERENCES "users" ("id") ON DELETE CASCADE,
    CONSTRAINT "uid_shifts_mentee__dab5b3" UNIQUE ("mentee_id", "day_number")
);
CREATE TABLE IF NOT EXISTS "scorecards" (
    "id" BIGSERIAL NOT NULL PRIMARY KEY,
    "status" VARCHAR(16) NOT NULL DEFAULT 'draft',
    "submitted_at" TIMESTAMPTZ,
    "locked_at" TIMESTAMPTZ,
    "strengths" TEXT,
    "areas_for_improvement" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" BIGINT NOT NULL REFERENCES "users" ("id") ON DELETE CASCADE,
    "shift_id" BIGINT NOT NULL UNIQUE REFERENCES "shifts" ("id") ON DELETE CASCADE
);
COMMENT ON COLUMN "scorecards"."status" IS 'DRAFT: draft\nSUBMITTED: submitted\nLOCKED: locked';
CREATE TABLE IF NOT EXISTS "scorecard_criteria" (
    "id" BIGSERIAL NOT NULL PRIMARY KEY,
    "criterion_key" VARCHAR(32) NOT NULL,
    "score" SMALLINT,
    "comment" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "scorecard_id" BIGINT NOT NULL REFERENCES "scorecards" ("id") ON DELETE CASCADE,
    CONSTRAINT "uid_scorecard_c_scoreca_ba048c" UNIQUE ("scorecard_id", "criterion_key")
);
COMMENT ON COLUMN "scorecard_criteria"."criterion_key" IS 'TECH_PROFICIENCY: tech_proficiency\nTONE_CASCADES: tone_cascades\nATTENTION: attention\nLEARNING_CURVE: learning_curve\nPRODUCTIVITY_PACE: productivity_pace\nDISCIPLINE_ENGAGEMENT: discipline_engagement';
CREATE TABLE IF NOT EXISTS "topics" (
    "id" BIGSERIAL NOT NULL PRIMARY KEY,
    "day_number" SMALLINT NOT NULL,
    "label" VARCHAR(512) NOT NULL,
    "display_order" INT NOT NULL,
    "is_active" BOOL NOT NULL DEFAULT True,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS "topic_responses" (
    "id" BIGSERIAL NOT NULL PRIMARY KEY,
    "status" VARCHAR(16) NOT NULL,
    "reason" TEXT,
    "responded_at" TIMESTAMPTZ NOT NULL,
    "responded_by_id" BIGINT NOT NULL REFERENCES "users" ("id") ON DELETE CASCADE,
    "shift_id" BIGINT NOT NULL REFERENCES "shifts" ("id") ON DELETE CASCADE,
    "topic_id" BIGINT NOT NULL REFERENCES "topics" ("id") ON DELETE CASCADE,
    CONSTRAINT "uid_topic_respo_shift_i_8c6cdd" UNIQUE ("shift_id", "topic_id")
);
COMMENT ON COLUMN "topic_responses"."status" IS 'COVERED: covered\nNOT_COVERED: not_covered';
CREATE TABLE IF NOT EXISTS "notifications" (
    "id" BIGSERIAL NOT NULL PRIMARY KEY,
    "type" VARCHAR(32) NOT NULL,
    "payload_json" JSONB NOT NULL,
    "read_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "user_id" BIGINT NOT NULL REFERENCES "users" ("id") ON DELETE CASCADE
);
COMMENT ON COLUMN "notifications"."type" IS 'DAY_ALL_SUBMITTED: day_all_submitted';
CREATE TABLE IF NOT EXISTS "aerich" (
    "id" SERIAL NOT NULL PRIMARY KEY,
    "version" VARCHAR(255) NOT NULL,
    "app" VARCHAR(100) NOT NULL,
    "content" JSONB NOT NULL
);"""


async def downgrade(db: BaseDBAsyncClient) -> str:
    return """
        """


MODELS_STATE = (
    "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"
)
