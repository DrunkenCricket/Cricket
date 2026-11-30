"""Hand Weekly Winner to specific people by hand (demo or fix-up). No streak credit.
Also lifts both champ roles to just under the bot's own role so their icon and color win.
Run: CHAMP_USERS="id1,id2" python champ_demo.py   (needs DISCORD_BOT_TOKEN)"""
import os
import champ
import pickem

users = [u.strip() for u in os.environ.get("CHAMP_USERS", "").split(",") if u.strip()]
state = pickem.load_state()
saved = champ._load()
guild = pickem.bot_call("GET", f"/channels/{state.get('channel_id') or pickem.pickem_channel()}")["guild_id"]
existing = pickem.bot_call("GET", f"/guilds/{guild}/roles")
ids = {k: champ._role(guild, k, existing, saved.get("role_ids", {}).get(k)) for k in champ.ROLES}
champ._move(guild, ids["winner"], saved.get("winners", []), users)
champ.lift(guild, ids)
champ._save({"role_ids": ids, "winners": users, "streakers": saved.get("streakers", []), "streaks": {},
             "season": saved.get("season"), "label": "manual"})
roles = {r["id"]: r for r in pickem.bot_call("GET", f"/guilds/{guild}/roles")}
for k, rid in ids.items():
    r = roles[rid]
    print(f"{r['name']}: position {r['position']}, icon {r.get('icon')}, color {r['color']:06x}")
for u in users:
    m = pickem.bot_call("GET", f"/guilds/{guild}/members/{u}")
    top = sorted((roles[x] for x in m["roles"] if x in roles), key=lambda r: -r["position"])
    print(m.get("nick") or m["user"].get("global_name") or m["user"]["username"], "roles (high to low):",
          [(r["name"], r["position"], bool(r.get("icon"))) for r in top])
