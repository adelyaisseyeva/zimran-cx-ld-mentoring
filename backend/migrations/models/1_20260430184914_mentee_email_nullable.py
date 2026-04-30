from tortoise import BaseDBAsyncClient

RUN_IN_TRANSACTION = True


async def upgrade(db: BaseDBAsyncClient) -> str:
    return """
        ALTER TABLE "mentees" ALTER COLUMN "email" DROP NOT NULL;"""


async def downgrade(db: BaseDBAsyncClient) -> str:
    return """
        ALTER TABLE "mentees" ALTER COLUMN "email" SET NOT NULL;"""


MODELS_STATE = (
    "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"
)
