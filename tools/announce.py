#!/usr/bin/env python3
"""Post a message file to a channel as the bot.

  CHANNEL=ramsherd-site FILE=announcements/road-to-sofi.md DISCORD_BOT_TOKEN=... python tools/announce.py

Finds the channel by name in the servers the bot is in. No @mentions ping.
"""
import json, os, sys, time, urllib.request, urllib.error

API = "https://discord.com/api/v10"
TOKEN = os.environ.get("DISCORD_BOT_TOKEN", "").strip()
NAME = os.environ.get("CHANNEL", "").strip().lstrip("#")
FILE = os.environ.get("FILE", "").strip()


def call(method, path, payload=None):
    body = json.dumps(payload).encode() if payload is not None else None
    for _ in range(6):
        req = urllib.request.Request(API + path, data=body, method=method, headers={
            "Authorization": f"Bot {TOKEN}", "Content-Type": "application/json",
            "User-Agent": "DiscordBot (https://github.com/DrunkenCricket/Cricket, 1.0)"})
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                raw = r.read()
                return json.loads(raw) if raw else {}
        except urllib.error.HTTPError as e:
            raw = e.read()
            if e.code == 429:
                time.sleep(float(json.loads(raw or b"{}").get("retry_after", 2)) + 0.5)
                continue
            sys.exit(f"Discord {e.code} on {method} {path}: {raw[:300]!r}")
    sys.exit("Discord kept rate limiting.")


if not TOKEN or not NAME or not FILE:
    sys.exit("Needs DISCORD_BOT_TOKEN, CHANNEL and FILE.")
content = open(FILE, encoding="utf-8").read().strip()
if len(content) > 2000:
    sys.exit(f"{FILE} is {len(content)} characters; Discord allows 2000.")
import re
norm = lambda n: re.sub(r"[^a-z0-9]+", "-", n.lower()).strip("-")   # "emotional regulation" matches "😌emotional-regulation"
chans = [c for g in call("GET", "/users/@me/guilds") for c in call("GET", f"/guilds/{g['id']}/channels") if c.get("type") in (0, 5)]
matches = [c for c in chans if c.get("name") == NAME] or [c for c in chans if norm(c.get("name", "")) == norm(NAME)] \
    or [c for c in chans if norm(NAME) in norm(c.get("name", ""))]
if len(matches) != 1:
    sys.exit(f"Found {len(matches)} text channels named #{NAME}; need exactly one.")
msg = call("POST", f"/channels/{matches[0]['id']}/messages", {"content": content, "allowed_mentions": {"parse": []}})
print(f"Posted {FILE} to #{matches[0]['name']}: message {msg.get('id')}")
