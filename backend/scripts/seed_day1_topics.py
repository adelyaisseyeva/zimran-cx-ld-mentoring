import asyncio

from tortoise import Tortoise

from app.config import get_settings
from app.db import MODEL_MODULES
from app.models.topic import Topic

# (label, example_or_link)
DAY1_TOPICS: list[tuple[str, str | None]] = [
    ("Breaks: time slots, отписка в чате", "Agent Dashboard"),
    ("How to assign tickets", None),
    ("How to turn on/off own availability: training/meeting status", None),
    ("Where to see available agents", None),
    ("What to write in your report after shift", "show examples from #cx-reports"),
    ("Where to look amount of closed tickets in freshdesk", None),
    ("Product verification (sending right cascades)", None),
    ("Typification, priorities of typification", "Typification"),
    ("Changing typification as request changes", None),
    ("How to call cascades", None),
    ("Understanding of standard refund framework (product-specific)", None),
    ("Make refund in solid", None),
    ("Unsubscribe in solid", None),
    ('Unsubscribe in FD (автоматизация "Type" field) - Coursiv only', None),
    ('Make refund in FD (автоматизация "Type" field) - Coursiv only', None),
    ("AIXA, her tags meaning, flow for agent", "AIXA statuses"),
    ("When to start partial refund/full refund", None),
    ("Sub/mini categories in refund requests", None),
    ("Refunded reasons (priorities, explanation of each refunded reason)", None),
    ("CSAT and resolved tickets: bugs, unsub, refund, (waiting for customer response - COURSIV only)", None),
    ("Why charged subscription/upsell", "ticket"),
    ("Mixing few flows like Refund&Why charged etc", "ticket Refund + Bug (look at Begim's answer)"),
    ("Handling duplicates", "ticket"),
    ("Removing extra emails in cc", None),
    ("Undelivered email cases - what to do? show on example", "ticket"),
    ("Refund/ why charged IOS flow - Coursiv only", "ticket"),
    ("1135, 1137, 1155, 1156 Funnel version refund (Coursiv only)", "ticket"),
    ("Ticket reassignment by FD when 2 email in 1 time", "ticket"),
    ("PayPal email difference", "ticket"),
    ("Check Emails offered by Infra", "ticket"),
    (
        "Verification of PayPal emails by product (explain that if user texts to PayPal, "
        "he might be a CJr or SubPilot user, remind them to always check the product in Solid hubs). "
        "Reassign Subpilot tickets to Subpilot team folder",
        "ticket",
    ),
    ("Prosperi refund flow (full refund right away, refunded reason)", None),
]


async def main() -> None:
    await Tortoise.init(db_url=get_settings().database_url, modules={"models": MODEL_MODULES})
    created, updated = 0, 0
    for i, (label, example) in enumerate(DAY1_TOPICS, start=1):
        existing = await Topic.get_or_none(day_number=1, label=label)
        if existing is None:
            await Topic.create(
                day_number=1,
                label=label,
                display_order=i,
                is_active=True,
                example=example,
            )
            created += 1
        else:
            changed = False
            if existing.display_order != i:
                existing.display_order = i
                changed = True
            if existing.example != example:
                existing.example = example
                changed = True
            if changed:
                await existing.save()
                updated += 1
    print(f"Day 1: created {created}, updated {updated}, total in seed list {len(DAY1_TOPICS)}")
    await Tortoise.close_connections()


if __name__ == "__main__":
    asyncio.run(main())
