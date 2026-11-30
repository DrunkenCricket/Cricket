"""Hand Weekly Winner to specific people by hand (demo or fix-up). No streak credit.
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
champ._save({"role_ids": ids, "winners": users, "streakers": saved.get("streakers", []), "streaks": {},
             "season": saved.get("season"), "label": "manual"})
print("Weekly Winner ->", users, "| roles:", ids)
