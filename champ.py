"""Pick'em roles, moved every Monday after grading:
- Weekly Winner (gold crown icon): the week's #1 picker; ties share it.
- Winning Streak (blue star icon): anyone who has won 2+ weeks in a row.
The bot creates both roles the first time. Needs Manage Roles, and the bot's own role above
these two (new roles land below it, so that's the default)."""
import base64
import json
import os

import grading
import pickem

ROLES = {
    "winner": {"name": "Weekly Winner", "color": 0xFFC82C, "color2": 0xFF7A1A, "icon": "champ_crown.png"},
    "streak": {"name": "Winning Streak", "color": 0x7FE7FF, "color2": 0x1F55D6, "icon": "champ_star.png"},
}
STATE = os.path.join(grading.ROOT, "state", "champ.json")


def _load():
    try:
        with open(STATE) as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def _save(s):
    os.makedirs(os.path.dirname(STATE), exist_ok=True)
    with open(STATE, "w") as f:
        json.dump(s, f, indent=2)
        f.write("\n")


def winners(rows):
    ranked = grading.tally(rows)
    if not ranked:
        return []
    best = ranked[0][1]
    return [uid for uid, rec in ranked if rec == best]


def _role(guild, key, existing, saved_id):
    spec = ROLES[key]
    for r in existing:
        if r["id"] == saved_id or r["name"] == spec["name"]:
            return r["id"]
    body = {"name": spec["name"], "color": spec["color"], "hoist": True, "mentionable": False}
    with open(os.path.join(grading.ROOT, "assets", spec["icon"]), "rb") as f:
        icon = "data:image/png;base64," + base64.b64encode(f.read()).decode()
    gradient = {"colors": {"primary_color": spec["color"], "secondary_color": spec["color2"]}}
    # Best first: gradient + icon (Enhanced Role Styles + Level 2), then icon only, then plain.
    for extra in (dict(gradient, icon=icon), {"icon": icon}, {}):
        try:
            return pickem.bot_call("POST", f"/guilds/{guild}/roles", dict(body, **extra))["id"]
        except pickem.BotError as e:
            print(f"Creating {spec['name']} with {sorted(extra) or 'nothing extra'} refused ({e}); trying simpler.")
    raise pickem.BotError(400, f"could not create {spec['name']}")


def lift(guild, ids):
    """Put the champ roles right under the bot's top role. Discord shows the icon and color of a
    member's highest role that has one, so roles at the bottom of the list never show."""
    try:
        me = pickem.bot_call("GET", f"/guilds/{guild}/members/{pickem.APP_ID}")
        roles = {r["id"]: r for r in pickem.bot_call("GET", f"/guilds/{guild}/roles")}
        top = max(roles[r]["position"] for r in me["roles"] if r in roles)
        want = [{"id": ids["streak"], "position": top - 1}, {"id": ids["winner"], "position": top - 1}]
        if any(roles[w["id"]]["position"] < top - 2 for w in want):
            pickem.bot_call("PATCH", f"/guilds/{guild}/roles", want)
    except (pickem.BotError, ValueError, KeyError) as e:
        print(f"Couldn't move the champ roles up: {e}")


def _move(guild, role, before, after):
    for uid in before:
        if uid not in after:
            try:
                pickem.bot_call("DELETE", f"/guilds/{guild}/members/{uid}/roles/{role}")
            except pickem.BotError as e:
                print(f"Couldn't remove role {role} from {uid}: {e}")
    for uid in after:
        if uid not in before:
            try:
                pickem.bot_call("PUT", f"/guilds/{guild}/members/{uid}/roles/{role}")
            except pickem.BotError as e:
                print(f"Couldn't give role {role} to {uid}: {e}")


def crown(state, rows):
    """Move both roles for the graded week. Returns (winners, {uid: streak}) for the scorecard."""
    if not grading.TOKEN or not rows:
        return [], {}
    saved = _load()
    if saved.get("label") == state.get("label") and saved.get("season") == state.get("season"):
        return saved.get("winners", []), saved.get("streaks", {})  # already done for this week
    champs = winners(rows)
    old = saved.get("streaks", {}) if saved.get("season") == state.get("season") else {}
    streaks = {u: old.get(u, 0) + 1 for u in champs}       # a missed week resets to 0
    streakers = [u for u, n in streaks.items() if n >= 2]
    try:
        channel = state.get("channel_id") or pickem.pickem_channel()
        guild = pickem.bot_call("GET", f"/channels/{channel}")["guild_id"]
        existing = pickem.bot_call("GET", f"/guilds/{guild}/roles")
        ids = {k: _role(guild, k, existing, saved.get("role_ids", {}).get(k)) for k in ROLES}
        lift(guild, ids)
        _move(guild, ids["winner"], saved.get("winners", []), champs)
        _move(guild, ids["streak"], saved.get("streakers", []), streakers)
    except pickem.BotError as e:
        print(f"Pick'em roles skipped: {e}")
        return [], {}
    _save({"role_ids": ids, "winners": champs, "streakers": streakers, "streaks": streaks,
           "season": state.get("season"), "label": state.get("label")})
    return champs, streaks


def announce(payload, champs, streaks):
    """Add who got the crown (and any streaks) to the scorecard."""
    if champs and payload:
        who = ", ".join(f"<@{u}>" for u in champs)
        line = f"\n\U0001F451 {who} {'takes' if len(champs) == 1 else 'share'} **Weekly Winner**"
        hot = [f"<@{u}> ({n} straight)" for u, n in streaks.items() if n >= 2]
        if hot:
            line += f"\n⭐ **Winning Streak**: {', '.join(hot)}"
        payload["embeds"][0]["description"] += line
    return payload


def week_rows(state):
    """Graded picks for the week in state (same rows the scorecard uses)."""
    polls = {p["event_id"] for p in state.get("polls") or []}
    return [r for r in grading.read_csv(grading.PICKS_CSV) if r["event_id"] in polls]
