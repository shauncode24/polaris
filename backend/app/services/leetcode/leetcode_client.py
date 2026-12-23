import json
import logging
from datetime import datetime, timedelta, timezone

import httpx

logger = logging.getLogger(__name__)

LEETCODE_GRAPHQL_URL = "https://leetcode.com/graphql"

# Combined, single-request query. Pulls tag-level solve counts, the
# easy/medium/hard breakdown, contest standing, and the raw submission
# calendar (used below to derive streaks). Unofficial and undocumented —
# this is exactly why every call is funneled through LeetCodeSyncError.
#
# tagProblemCounts buckets each tag the user has solved problems in into
# "fundamental" / "intermediate" / "advanced" — LeetCode's own difficulty-
# tier classification for that tag, not per-problem Easy/Medium/Hard.
# This is the only per-tag difficulty-adjacent signal the unofficial API
# actually exposes, so it's what difficulty-weighted mastery is built on
# (see leetcode_taxonomy.TIER_WEIGHTS) rather than inventing a signal the
# API doesn't provide.
PROFILE_QUERY = """
query userProfile($username: String!) {
  matchedUser(username: $username) {
    username
    submitStats: submitStatsGlobal {
      acSubmissionNum {
        difficulty
        count
      }
    }
    userCalendar {
      streak
      totalActiveDays
      submissionCalendar
    }
    tagProblemCounts {
      advanced { tagName tagSlug problemsSolved }
      intermediate { tagName tagSlug problemsSolved }
      fundamental { tagName tagSlug problemsSolved }
    }
  }
  userContestRanking(username: $username) {
    attendedContestsCount
    rating
    globalRanking
  }
}
"""


class LeetCodeSyncError(Exception):
    """Raised whenever the unofficial LeetCode endpoint can't be reached or
    returns something we don't recognize. Callers should catch this
    specifically and fall back to the manual entry form rather than
    letting it surface as an unhandled crash.
    """


def _compute_streaks(submission_calendar: dict[int, int]) -> tuple[int, int]:
    """submission_calendar: {unix_day_timestamp: submission_count}.
    Returns (longest_streak, current_streak) measured in consecutive
    active days.

    The 86400s (one day) step below is safe ONLY because LeetCode's
    submissionCalendar keys are always UTC-midnight-aligned day buckets,
    not per-submission timestamps — confirmed from the real API response
    shape, not assumed. If LeetCode ever changes this to per-submission
    granularity, this streak math would need bucketing first.
    """
    active_days = sorted(ts for ts, count in submission_calendar.items() if count > 0)
    if not active_days:
        return 0, 0

    longest = 1
    run = 1
    for prev, curr in zip(active_days, active_days[1:]):
        if curr - prev == 86400:
            run += 1
            longest = max(longest, run)
        elif curr - prev != 0:
            run = 1

    today_ts = int(
        datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0).timestamp()
    )
    most_recent = active_days[-1]
    # If the most recent activity is older than yesterday, the streak is dead.
    if today_ts - most_recent > 86400:
        return longest, 0

    current = 1
    idx = len(active_days) - 1
    while idx > 0 and active_days[idx] - active_days[idx - 1] == 86400:
        current += 1
        idx -= 1

    return longest, current


def _active_days_last_30(submission_calendar: dict[int, int]) -> int:
    cutoff_ts = int((datetime.now(timezone.utc) - timedelta(days=30)).timestamp())
    return sum(1 for ts, count in submission_calendar.items() if count > 0 and ts >= cutoff_ts)


async def fetch_leetcode_profile(username: str, graphql_url: str = LEETCODE_GRAPHQL_URL) -> dict:
    """Returns:
    {
        "tag_counts": {tag_slug: solved_count, ...},
        "tag_difficulty_tier": {tag_slug: "fundamental"|"intermediate"|"advanced", ...},
        "total_solved": int, "easy": int, "medium": int, "hard": int,
        "contest_rating": float | None, "global_ranking": int | None,
        "active_days_last_30": int, "longest_streak": int, "current_streak": int,
    }
    """
    if not username:
        raise LeetCodeSyncError("Enter your LeetCode username.")

    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.post(
                graphql_url,
                json={"query": PROFILE_QUERY, "variables": {"username": username}},
                headers={"Content-Type": "application/json", "Referer": "https://leetcode.com"},
            )
            resp.raise_for_status()
            data = resp.json()
    except httpx.HTTPError as e:
        logger.warning("LeetCode request failed: %s", e)
        raise LeetCodeSyncError("LeetCode couldn't be reached. Try again shortly, or enter your counts instead.") from e
    except ValueError as e:  # a page instead of JSON, such as a bot check
        raise LeetCodeSyncError("LeetCode didn't answer with data.") from e

    if not isinstance(data, dict):
        raise LeetCodeSyncError("LeetCode's reply couldn't be read. Enter your counts instead.")
    if "errors" in data:
        logger.warning("LeetCode refused the query: %s", data["errors"])
        raise LeetCodeSyncError("LeetCode couldn't show that profile. Check the username, or enter your counts instead.")

    try:
        matched_user = data["data"]["matchedUser"]
        if matched_user is None:
            raise LeetCodeSyncError(f"No LeetCode user found for username '{username}'")

        tag_buckets = matched_user["tagProblemCounts"]
        tag_counts: dict[str, int] = {}
        tag_difficulty_tier: dict[str, str] = {}
        for bucket_name in ("fundamental", "intermediate", "advanced"):
            for entry in tag_buckets.get(bucket_name, []):
                tag_counts[entry["tagSlug"]] = entry["problemsSolved"]
                tag_difficulty_tier[entry["tagSlug"]] = bucket_name

        difficulty_counts = {"All": 0, "Easy": 0, "Medium": 0, "Hard": 0}
        for entry in matched_user["submitStats"]["acSubmissionNum"]:
            difficulty_counts[entry["difficulty"]] = entry["count"]

        calendar_raw = matched_user["userCalendar"]["submissionCalendar"]
        submission_calendar = (
            {int(k): v for k, v in json.loads(calendar_raw).items()} if calendar_raw else {}
        )

        contest = data["data"].get("userContestRanking") or {}

    except (KeyError, TypeError, json.JSONDecodeError) as e:
        logger.warning("LeetCode reply not understood: %r", e)
        raise LeetCodeSyncError("LeetCode's reply couldn't be read. Enter your counts instead.") from e

    longest_streak, current_streak = _compute_streaks(submission_calendar)
    submissions_last_30 = _submissions_last_30(submission_calendar)
    longest_gap_days = _longest_gap_last_30(submission_calendar)

    return {
        "tag_counts": tag_counts,
        "tag_difficulty_tier": tag_difficulty_tier,
        "total_solved": difficulty_counts["All"],
        "easy": difficulty_counts["Easy"],
        "medium": difficulty_counts["Medium"],
        "hard": difficulty_counts["Hard"],
        "contest_rating": contest.get("rating"),
        "global_ranking": contest.get("globalRanking"),
        "attended_contests_count": contest.get("attendedContestsCount", 0),
        "active_days_last_30": _active_days_last_30(submission_calendar),
        "submissions_last_30": submissions_last_30,
        "longest_streak": longest_streak,
        "current_streak": current_streak,
        "longest_gap_days": longest_gap_days,
    }


def _submissions_last_30(submission_calendar: dict[int, int]) -> int:
    """Total problem submissions in the last 30 days — distinct from
    active_days_last_30, which only counts *days* with >=1 submission.
    Needed for average_problems_per_session in practice_habits.
    """
    cutoff_ts = int((datetime.now(timezone.utc) - timedelta(days=30)).timestamp())
    return sum(count for ts, count in submission_calendar.items() if ts >= cutoff_ts)


def _longest_gap_last_30(submission_calendar: dict[int, int]) -> int:
    cutoff_ts = int((datetime.now(timezone.utc) - timedelta(days=30)).timestamp())
    active_days = sorted(ts for ts, count in submission_calendar.items() if count > 0 and ts >= cutoff_ts)
    if not active_days:
        return 30

    today_ts = int(
        datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0).timestamp()
    )

    gaps = []
    gaps.append(max(0, (active_days[0] - cutoff_ts) // 86400))

    for prev, curr in zip(active_days, active_days[1:]):
        gaps.append(max(0, (curr - prev) // 86400))

    gaps.append(max(0, (today_ts - active_days[-1]) // 86400))

    return max(gaps) if gaps else 0