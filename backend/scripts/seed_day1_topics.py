import asyncio

from tortoise import Tortoise

from app.config import get_settings
from app.db import MODEL_MODULES
from app.models.topic import Topic

DAY1_TOPICS = [
    "Breaks: time slots, отписка в чате",
    "How to assign tickets",
    "How to turn on/off own availability: training/meeting status",
    "Where to see available agents",
    "What to write in your report after shift",
    "Where to look amount of closed tickets in freshdesk",
    "Product verification (sending right cascades)",
    "Typification, priorities of typification",
    "Changing typification as request changes",
    "How to call cascades",
    "Understanding of standard refund framework (product-specific)",
    "Make refund in solid",
    "Unsubscribe in solid",
    'Unsubscribe in FD (автоматизация "Type" field) - Coursiv only',
    'Make refund in FD (автоматизация "Type" field) - Coursiv only',
    "AIXA, her tags meaning, flow for agent",
    "When to start partial refund/full refund",
    "Sub/mini categories in refund requests",
    "Refunded reasons (priorities, explanation of each refunded reason)",
    "CSAT and resolved tickets: bugs, unsub, refund, (waiting for customer response - COURSIV only)",
    "Why charged subscription/upsell",
    "Mixing few flows like Refund&Why charged etc",
    "Handling duplicates",
    "Removing extra emails in cc",
    "Undelivered email cases - what to do? show on example",
    "Refund/ why charged IOS flow - Coursiv only",
    "1135, 1137, 1155, 1156 Funnel version refund (Coursiv only)",
    "Ticket reassignment by FD when 2 email in 1 time",
    "PayPal email difference",
    "Check Emails offered by Infra",
    (
        "Verification of PayPal emails by product (explain that if user texts to PayPal, "
        "he might be a CJr or SubPilot user, remind them to always check the product in Solid hubs). "
        "Reassign Subpilot tickets to Subpilot team folder"
    ),
    "Prosperi refund flow (full refund right away, refunded reason)",
]


async def main() -> None:
    await Tortoise.init(db_url=get_settings().database_url, modules={"models": MODEL_MODULES})
    created = 0
    for i, label in enumerate(DAY1_TOPICS, start=1):
        if not await Topic.exists(day_number=1, label=label):
            await Topic.create(day_number=1, label=label, display_order=i, is_active=True)
            created += 1
    print(f"Created {created} new Day 1 topics ({len(DAY1_TOPICS)} total in seed list)")
    await Tortoise.close_connections()


if __name__ == "__main__":
    asyncio.run(main())
