from tortoise import BaseDBAsyncClient

RUN_IN_TRANSACTION = True


async def upgrade(db: BaseDBAsyncClient) -> str:
    return """
        ALTER TABLE "topics" ADD "example" TEXT;"""


async def downgrade(db: BaseDBAsyncClient) -> str:
    return """
        ALTER TABLE "topics" DROP COLUMN "example";"""


MODELS_STATE = (
    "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"
)
