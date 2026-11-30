"""Print members' roles high to low with icon info. Run: DIAG_USERS="id1,id2" python role_diag.py"""
import os, pickem
state = pickem.load_state()
guild = pickem.bot_call("GET", f"/channels/{state.get('channel_id') or pickem.pickem_channel()}")["guild_id"]
roles = {r["id"]: r for r in pickem.bot_call("GET", f"/guilds/{guild}/roles")}
for u in os.environ["DIAG_USERS"].split(","):
    m = pickem.bot_call("GET", f"/guilds/{guild}/members/{u.strip()}")
    top = sorted((roles[x] for x in m["roles"] if x in roles), key=lambda r: -r["position"])
    print(m["user"]["username"], [(r["name"], r["position"], r.get("icon"), r.get("unicode_emoji"), r["color"]) for r in top])
