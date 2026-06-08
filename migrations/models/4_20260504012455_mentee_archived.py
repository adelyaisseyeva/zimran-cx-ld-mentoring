from tortoise import BaseDBAsyncClient

RUN_IN_TRANSACTION = True


async def upgrade(db: BaseDBAsyncClient) -> str:
    return """
        ALTER TABLE "mentees" ADD "archived_at" TIMESTAMPTZ;"""


async def downgrade(db: BaseDBAsyncClient) -> str:
    return """
        ALTER TABLE "mentees" DROP COLUMN "archived_at";"""


MODELS_STATE = (
    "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"
)
