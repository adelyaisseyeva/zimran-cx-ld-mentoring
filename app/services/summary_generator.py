"""AI-generated mentor feedback summary using Claude (Anthropic SDK)."""

import anthropic
from fastapi import HTTPException

from app.core.config import get_settings
from app.models.scorecard import Scorecard

CRITERIA_LABELS = {
    "tech_proficiency": "Tech Proficiency (KB, Flows, Background check)",
    "tone_cascades": "Tone & Cascades (Blending, Empathy, Grammar)",
    "attention": "Attention (Property, Details, Safety)",
    "learning_curve": "Learning Curve (No Recidivism, Feedback)",
    "productivity_pace": "Productivity & Pace (Handling time, Slack)",
    "discipline_engagement": "Discipline & Engagement (Break Protocol, Engagement)",
}

SYSTEM_PROMPT = (
    "You are a CX team mentor writing a friendly, constructive feedback message "
    "to a newbie agent at the end of their mentoring shift. Based on the scorecard "
    "below, write a brief message (about 150–200 words) that:\n"
    "- Opens warmly, addressing the agent directly\n"
    "- Highlights 2–3 specific strengths grounded in the criterion notes (not generic praise)\n"
    "- Names 1–2 concrete areas to work on next, with actionable suggestions where possible\n"
    "- Closes with encouragement\n"
    "\n"
    "Match the language of the input notes — if the notes are in Russian, respond in Russian; "
    "if English, respond in English; if mixed, use the dominant language. "
    "Output plain text only — no markdown, no headers, no bullet lists, no asterisks. "
    "Be specific and reference what the mentor actually wrote, not abstract platitudes."
)


async def generate_summary(scorecard: Scorecard) -> str:
    settings = get_settings()
    if not settings.anthropic_api_key:
        raise HTTPException(
            status_code=503,
            detail=(
                "ANTHROPIC_API_KEY is not configured on the backend. "
                "Set it in your environment and restart the server."
            ),
        )

    criteria = await scorecard.criteria.all().order_by("id")
    lines = ["Per-criterion scores and notes:"]
    for c in criteria:
        label = CRITERIA_LABELS.get(c.criterion_key.value, c.criterion_key.value)
        score = f"{c.score}/5" if c.score is not None else "—"
        comment = (c.comment or "").strip() or "(no note)"
        lines.append(f"- {label}: {score}\n    Note: {comment}")

    lines.append("")
    lines.append(f"Strengths (mentor wrote): {(scorecard.strengths or '').strip() or '(empty)'}")
    lines.append(
        f"Areas for improvement (mentor wrote): {(scorecard.areas_for_improvement or '').strip() or '(empty)'}"
    )

    user_msg = "\n".join(lines)

    client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)
    try:
        response = await client.messages.create(
            model="claude-opus-4-7",
            max_tokens=1024,
            system=SYSTEM_PROMPT,
            messages=[{"role": "user", "content": user_msg}],
        )
    except anthropic.AuthenticationError as e:
        raise HTTPException(status_code=503, detail=f"Anthropic auth failed: {e.message}")
    except anthropic.RateLimitError:
        raise HTTPException(status_code=503, detail="Anthropic rate limit hit — try again shortly.")
    except anthropic.APIError as e:
        raise HTTPException(status_code=503, detail=f"Anthropic API error: {e.message}")

    text = next((b.text for b in response.content if b.type == "text"), None)
    if not text:
        raise HTTPException(status_code=503, detail="Anthropic returned no text content.")
    return text.strip()
