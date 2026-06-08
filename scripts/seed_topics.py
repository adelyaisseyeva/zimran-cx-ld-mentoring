"""Seed Day 1, 2, 3 checklist topics.

Idempotent: existing topics matched by (day_number, label) get their display_order
and example updated. Topics no longer in the seed list are deactivated (is_active=false)
rather than deleted, so historical scorecards and topic_responses stay intact.
"""

import asyncio

from tortoise import Tortoise

from app.core.config import get_settings
from app.core.db import MODEL_MODULES
from app.models.topic import Topic

# Each entry: (label, example_or_link)
DAY1: list[tuple[str, str | None]] = [
    (
        "Breaks: time slots, отписка в чате",
        "Agent Dashboard: https://docs.google.com/spreadsheets/d/1b0nRDNn2ayRxe-0ceR1lFDZi8F-waUgXQeP0sHlgYZo/edit?gid=1917455363#gid=1917455363",
    ),
    ("How to assign tickets", None),
    ("How to turn on/off own availability: training/meeting status", None),
    ("Where to see available agents", None),
    ("What to write in your report after shift", "show examples from #cx-reports"),
    ("Where to look amount of closed tickets in freshdesk", None),
    ("Product verification (sending right cascades)", None),
    ("Ticket properties: importance, mandatory filling", None),
    (
        "Typification, priorities of typification",
        "typification file: https://docs.google.com/spreadsheets/d/1t89b-zgzy6yMhTiThepZjJ9P143Vqm2Z8DL4t6ExYYM/edit?gid=951013852#gid=951013852",
    ),
    ("Changing typification as request changes", None),
    ("How to call cascades", None),
    ("Understanding of standard refund framework (product-specific)", None),
    ("Make refund in solid", None),
    ("Unsubscribe in solid", None),
    ('Unsubscribe in FD (автоматизация "Type" field) - Coursiv only', None),
    ('Make refund in FD (автоматизация "Type" field) - Coursiv only', None),
    (
        "AIXA, her tags meaning, flow for agent",
        "AIXA statuses: https://www.notion.so/zimran/AIXA-statuses-3486efef45758011af5cf726efd9e0c3",
    ),
    ("When to start partial refund/full refund", None),
    ("Sub/mini categories in refund requests", None),
    ("Refunded reasons (priorities, explanation of each refunded reason)", None),
    (
        "CSAT and resolved tickets: bugs, unsub, refund, (waiting for customer response - COURSIV only)",
        None,
    ),
    (
        "Why charged subscription/upsell",
        "https://support-prosperi.freshdesk.com/a/tickets/2729632",
    ),
    (
        "Mixing few flows like Refund&Why charged etc",
        "ticket Refund + Bug (look at Begim's answer): https://support-prosperi.freshdesk.com/a/tickets/2718732",
    ),
    ("Handling duplicates", "https://support-prosperi.freshdesk.com/a/tickets/2729499"),
    ("Removing extra emails in cc", None),
    (
        "Undelivered email cases - what to do? show on example",
        "https://support-prosperi.freshdesk.com/a/tickets/2729801",
    ),
    (
        "Refund/ why charged IOS flow - Coursiv only",
        "https://support-prosperi.freshdesk.com/a/tickets/2728004",
    ),
    (
        "1135, 1137, 1155, 1156 Funnel version refund (Coursiv only)",
        "https://support-prosperi.freshdesk.com/a/tickets/2728742",
    ),
    (
        "Ticket reassignment by FD when 2 email in 1 time",
        "https://support-prosperi.freshdesk.com/a/tickets/2728436",
    ),
    ("PayPal email difference", "https://support-prosperi.freshdesk.com/a/tickets/2729467"),
    ("Check Emails offered by Infra", "https://support-prosperi.freshdesk.com/a/tickets/2664326"),
    (
        "Verification of PayPal emails by product (explain that if user texts to PayPal, "
        "he might be a CJr or SubPilot user, remind them to always check the product in Solid hubs). "
        "Reassign Subpilot tickets to Subpilot team folder",
        "https://support-prosperi.freshdesk.com/a/tickets/2730133",
    ),
]

DAY2: list[tuple[str, str | None]] = [
    ("Dispute cases (customercare)", "https://support-prosperi.freshdesk.com/a/tickets/2730046"),
    ("SolidGate: User requests", "https://support-prosperi.freshdesk.com/a/tickets/2704450"),
    ("Refund EU cases", "https://support-prosperi.freshdesk.com/a/tickets/2728285"),
    (
        "Legal cases, standard/non-standard",
        "BBB ticket: https://support-prosperi.freshdesk.com/a/tickets/2730038\n"
        "non-standard legal case: https://support-prosperi.freshdesk.com/a/tickets/2690948",
    ),
    ("Legal cases report (en legal template)", None),
    (
        "Money Back guarantee (Coursiv only, no MBG on Finelo)",
        "https://support-prosperi.freshdesk.com/a/tickets/2724412",
    ),
    ("Bugs and issues, Pending status", "https://support-prosperi.freshdesk.com/a/tickets/2726925"),
    (
        "Can't login not registered (do not forget to show how to change the link)",
        "https://support-prosperi.freshdesk.com/a/tickets/2729888",
    ),
    ("Cant login typo", "https://support-prosperi.freshdesk.com/a/tickets/2729362"),
    ("User exists", "https://support-prosperi.freshdesk.com/a/tickets/2730447"),
    ("Reset password", "https://support-prosperi.freshdesk.com/a/tickets/2725181"),
    ("Bug report", None),
    (
        "Wrong email + wrongemail refund flow",
        "https://support-prosperi.freshdesk.com/a/tickets/2709632",
    ),
    ("change email through adminka", "https://support-prosperi.freshdesk.com/a/tickets/2722683"),
    (
        "Добавлять верную почту в саммари",
        "https://support-prosperi.freshdesk.com/a/tickets/2724867",
    ),
    ("Handling duplicates", "https://support-prosperi.freshdesk.com/a/tickets/2726875"),
    ("tags, ai tags, invoice", "https://support-prosperi.freshdesk.com/a/tickets/2707693"),
    ("download invoices", "https://support-prosperi.freshdesk.com/a/tickets/2733201"),
    (
        "CSAT and resolved tickets: bugs, unsub, refund, (waiting for customer response - COURSIV only)",
        "https://support-prosperi.freshdesk.com/a/tickets/2748294",
    ),
    (
        "Create a NEW EMAIL - not ticket",
        "https://support-prosperi.freshdesk.com/a/tickets/2718762",
    ),
    (
        "What to do with undelivered messages",
        "https://support-prosperi.freshdesk.com/a/tickets/2733100",
    ),
    (
        "Verification of PayPal emails by product (explain that if user texts to PayPal, "
        "he might be a CJr or SubPilot user, remind them to always check the product in Solid hubs)",
        "https://support-prosperi.freshdesk.com/a/tickets/2730133",
    ),
    (
        "AIXA, her tags meaning, flow for agent",
        "AIXA statuses: https://www.notion.so/zimran/AIXA-statuses-3486efef45758011af5cf726efd9e0c3",
    ),
    (
        "Prosperi refund flow (full refund right away, refunded reason=Exceptional Case)",
        "https://support-prosperi.freshdesk.com/a/tickets/2644316",
    ),
]

DAY3: list[tuple[str, str | None]] = [
    (
        "DPO Flow",
        "cloned ticket: https://support-prosperi.freshdesk.com/a/tickets/2751203\n"
        "only DPO request: https://support-prosperi.freshdesk.com/a/tickets/2750105",
    ),
    ("When to escalate to team leads, what type of cases", None),
    (
        "Forwarding collaboration ideas to Team Leads folder",
        "https://support.prosperi.academy/a/tickets/2683271",
    ),
    (
        "User insights flow (new flow, field in FD)",
        "https://support-prosperi.freshdesk.com/a/tickets/2747994",
    ),
    (
        "Brokerage accounts/AI tools general info",
        "https://support-prosperi.freshdesk.com/a/tickets/2745784",
    ),
    (
        "VAMP (authorized/settled, 5 days)",
        "https://support-prosperi.freshdesk.com/a/tickets/2640430",
    ),
    (
        "App store refund (different for Coursiv and Finelo)",
        "coursiv: https://support-prosperi.freshdesk.com/a/tickets/2646048\n"
        "finelo: https://support-prosperi.freshdesk.com/a/tickets/2750444",
    ),
    ("Google play refund", "https://support-prosperi.freshdesk.com/a/tickets/2719508"),
    (
        "VAT cases: how to detect, where to report",
        "ticket: https://support-prosperi.freshdesk.com/a/tickets/2727884\n"
        "report: https://zimran.slack.com/archives/C090T2CRPEC/p1777549924846299",
    ),
    ("User replies from different emails", None),
    (
        "Verification of PayPal emails by product (explain that if user texts to PayPal, "
        "he might be a CJr or SubPilot user, remind them to always check the product in Solid hubs)",
        "https://support-prosperi.freshdesk.com/a/tickets/2730133",
    ),
    (
        "Refund no more flow (when to give additional refunds, when to refuse, how many additional refunds agents can issue?)",
        "https://support-prosperi.freshdesk.com/a/tickets/2724066",
    ),
    (
        "Retry system explanation (why users can be charged less when they purchased a 4/12-week subs. Review KB article here)",
        "https://support-prosperi.freshdesk.com/a/tickets/1826475",
    ),
    (
        "AIXA, her tags meaning, flow for agent",
        "AIXA statuses: https://www.notion.so/zimran/AIXA-statuses-3486efef45758011af5cf726efd9e0c3",
    ),
    ("Typification and importance", None),
    (
        "CSAT and resolved tickets: bugs, unsub, refund, (waiting for customer response - COURSIV only)",
        "https://support-prosperi.freshdesk.com/a/tickets/2748294",
    ),
    (
        "Coursiv only: 1137 воронка - AI for marketing обхяснить что только на десктопе, и в целом что такая тема есть, куда эскалировать и тд",
        None,
    ),
]


async def seed_day(day_number: int, items: list[tuple[str, str | None]]) -> None:
    seed_labels = {label for label, _ in items}
    created = updated = deactivated = 0

    for i, (label, example) in enumerate(items, start=1):
        existing = await Topic.get_or_none(day_number=day_number, label=label)
        if existing is None:
            await Topic.create(
                day_number=day_number,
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
            if not existing.is_active:
                existing.is_active = True
                changed = True
            if changed:
                await existing.save()
                updated += 1

    # Deactivate any active topic for this day that's no longer in the seed list
    stale = await Topic.filter(day_number=day_number, is_active=True).all()
    for t in stale:
        if t.label not in seed_labels:
            t.is_active = False
            await t.save()
            deactivated += 1

    print(
        f"Day {day_number}: created {created}, updated {updated}, "
        f"deactivated {deactivated}, total in seed {len(items)}"
    )


async def main() -> None:
    await Tortoise.init(db_url=get_settings().database_url, modules={"models": MODEL_MODULES})
    await seed_day(1, DAY1)
    await seed_day(2, DAY2)
    await seed_day(3, DAY3)
    await Tortoise.close_connections()


if __name__ == "__main__":
    asyncio.run(main())
