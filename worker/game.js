// Ram game: points, crates, inventory, looks and prop bets, stored in one Durable Object (SQLite).
//
// Points:  +5 for every pick'em vote, +10 more when it's right (from data/picks.csv, Week 12 of 2026 onward).
//          Each finished week: most correct picks wins a crate; 2nd and 3rd place get 20 RUTS. Ties share.
// Crates:  every 10th crate a player opens is guaranteed Epic or better.
//          60 points each. Everyone starts with one free crate, and their first crate is always the Girl Ram.
//          Duplicates refund points by rarity.
// Props:   admins post "PLAYER gets N+ STAT". Entry costs 20 points; a hit wins a crate.
//          Results come from ESPN's live box score, so a prop can pay out mid-game the moment it hits.
// Fights:  challenge someone for 50 RUTS each, winner takes 100. The fight plays out on the website.
// The currency is called RUTS. It's earned only. Nothing here can be bought with money.

import { DurableObject } from "cloudflare:workers";
import { ITEMS, RARITY, FIRST_CRATE, SLOTS, SLOT_NAMES, BODY_TYPES } from "./ram.js";
import { lockerUser } from "./auth.js";
import { COMMON, propSquares, hitsFor, playerHits, bingos, explain } from "./bingo.js";
import { BRACKET_COST, MAX_BRACKETS, seasonOf, fetchField, fetchSeason, fieldFor, cleanGames, cleanPicks, awards, sumAwards, actualPicks, DIVS, computeSeeds, bracketSVG, cleanScores, teamRates } from "./bracket.js";
export const CONFIRM_MS = 5 * 60_000;   // a mark counts toward bingos once it has held up for 5 minutes
const MAX_CUSTOM = 25, MAX_SQUARE = 60;   // squares mods can add per week (Discord lists 25 at most), and their length
export const BINGO_CRATES = 5, BLACKOUT_CRATES = 10;   // a blackout (every square) is 10 crates total, not 10 on top

export const PICK_POINTS = 10, VOTE_POINTS = 5, CRATE_COST = 60, PROP_COST = 20, FIGHT_STAKE = 50, MAX_UNITS = 10;
// Weekly accuracy bonus (dense ranking, so ties share a place): 1st place gets a crate, 2nd and 3rd get 20 RUTS.
export const PODIUM_RUTS = 20;
const STATE_URL = "https://raw.githubusercontent.com/DrunkenCricket/Cricket/main/state/pickem.json";
const FIGHT_TTL = 12 * 3600_000;   // challenges stay open 12 hours
const CSV_URL = "https://raw.githubusercontent.com/DrunkenCricket/Cricket/main/data/picks.csv";
const ESPN = "https://site.api.espn.com/apis/site/v2/sports/football/nfl";
const APP_ID = "1574684181361852416";
const SITE = "https://rams-bot.ramsherd.workers.dev";
const UNCANNY_ODDS = 500;   // 1 in 500 crates, on top of the normal roll
const GOLD = 0xffa300;

// Picks count from Week 9 of 2026 (the first logged week), plus every playoff round after.
const counts = (r) => Number(r.season) > 2026 || (Number(r.season) === 2026 && (Number(r.week) >= 9 || !/^Week /.test(r.label)));

export const STATS = {
  pass_yds: ["passing", "passingYards", "passing yards"],
  pass_td: ["passing", "passingTouchdowns", "passing TDs"],
  rush_yds: ["rushing", "rushingYards", "rushing yards"],
  rush_td: ["rushing", "rushingTouchdowns", "rushing TDs"],
  rec_yds: ["receiving", "receivingYards", "receiving yards"],
  receptions: ["receiving", "receptions", "catches"],
  rec_td: ["receiving", "receivingTouchdowns", "receiving TDs"],
  tackles: ["defensive", "totalTackles", "tackles"],
  sacks: ["defensive", "sacks", "sacks"],
  any_td: ["multi", [["rushing", "rushingTouchdowns"], ["receiving", "receivingTouchdowns"]], "touchdowns"],
  custom: ["custom", null, ""],   // yes/no question in .player, settled by a mod with /prop settle
};
// Weekly yes/no bets made for every Rams game (site only), settled by a mod.
const WEEKLY_QUESTIONS = ["Is Dena on his phone during the Rams game?"];

// Konata Mumpfield never appears by name.
const K_WORDS = ["Kumquat", "Kombucha", "Kettlebell", "Karaoke", "Kazoo", "Kiwi", "Ketchup", "Kangaroo", "Kale", "Kebab", "Koala", "Kickflip", "Karate", "Kayak", "Keyboard", "Kimchi", "Knuckles", "Kilowatt", "Kettlecorn", "Kitten"];
const M_WORDS = ["Muffin", "Mongoose", "Meatball", "Moonpie", "Mustache", "Marmalade", "Mudslide", "Mixtape", "Minivan", "Moose", "Macaroni", "Mayhem", "Marshmallow", "Mothership", "Mango", "Mullet", "Monsoon", "Meerkat", "Microwave", "Meatloaf"];
const shown = (name) => /konata|mumpfield|mumfield/i.test(name || "")
  ? `${K_WORDS[Math.floor(Math.random() * K_WORDS.length)]} ${M_WORDS[Math.floor(Math.random() * M_WORDS.length)]}` : name;

// Sleeper's free projections set the lines; ESPN's box score settles them.
const SLEEPER = "https://api.sleeper.app";
/** fetch + JSON with a browser-ish UA; names the host when it answers with an HTML error page. */
async function getJSON(url, cf) {
  const res = await fetch(url, { cf, headers: { "User-Agent": "Mozilla/5.0 (compatible; RamsHerdBot/1.0)", Accept: "application/json" } });
  const text = await res.text();
  try { return JSON.parse(text); } catch { throw new Error(`${new URL(url).host} answered ${res.status} (${text.slice(0, 40).replace(/\s+/g, " ")})`); }
}
const ESPN_TEAM = { WAS: "WSH" };   // Sleeper code -> ESPN code where they differ
const SLEEPER_KEY = { pass_yds: "pass_yd", rush_yds: "rush_yd", rec_yds: "rec_yd", receptions: "rec" };
const round5 = (v) => Math.max(10, Math.round(v / 5) * 5);
function lineFor(stat, st) {
  if (stat === "any_td") return 1;
  const v = st[SLEEPER_KEY[stat]] || 0;
  return stat === "receptions" ? Math.max(2, Math.round(v)) : round5(v);
}

// The Tuesday 6:00 AM Pacific after a timestamp (handles PST/PDT)
export function tuesday6(ts) {
  const fmt = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", year: "numeric", month: "numeric", day: "numeric", weekday: "short", hour: "numeric", hour12: false });
  const parts = (t) => Object.fromEntries(fmt.formatToParts(new Date(t)).map((x) => [x.type, x.value]));
  const p0 = parts(ts);
  for (let d = 0; d <= 8; d++) {
    const day = Date.UTC(+p0.year, +p0.month - 1, +p0.day + d);
    for (const off of [8, 7]) {
      const t = day + (6 + off) * 3600_000, q = parts(t);
      if (q.weekday === "Tue" && +q.hour === 6 && t > ts) return t;
    }
  }
  return ts + 7 * 86400_000;
}
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();
const rand = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
/** A bracket's name: up to 24 plain characters, or null. */
const cleanName = (s) => String(s ?? "").replace(/[\u0000-\u001f<>"`]/g, "").replace(/\s+/g, " ").trim().slice(0, 24) || null;
const pub = (it) => it && { id: it.id, name: it.name, slot: it.slot, rarity: it.rarity, starter: !!it.starter };
const rarityLine = (it) => `${RARITY[it.rarity]?.label || "Secret"} ${SLOT_NAMES[it.slot] || it.slot}`;

// Crate pool: everything except base looks (the girl base comes from the first crate) and the secret finish.
const POOL = {};
for (const it of Object.values(ITEMS)) {
  if (it.slot === "base" || it.rarity === "secret" || it.starter || it.exclusive) continue;   // exclusive: prizes only, never in crates
  (POOL[it.rarity] ||= []).push(it.id);
}

export class Game extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT, points INTEGER DEFAULT 0, crates INTEGER DEFAULT 1,
        opened INTEGER DEFAULT 0, look TEXT DEFAULT '{}');
      CREATE TABLE IF NOT EXISTS ledger (key TEXT PRIMARY KEY, user_id TEXT, delta INTEGER, reason TEXT, ts INTEGER);
      CREATE TABLE IF NOT EXISTS items (user_id TEXT, item_id TEXT, ts INTEGER, PRIMARY KEY (user_id, item_id));
      CREATE TABLE IF NOT EXISTS props (id INTEGER PRIMARY KEY AUTOINCREMENT, event_id TEXT, game TEXT, player TEXT, stat TEXT,
        line REAL, closes INTEGER, status TEXT DEFAULT 'open', value REAL, channel_id TEXT, message_id TEXT, token TEXT, created INTEGER);
      CREATE TABLE IF NOT EXISTS entries (prop_id INTEGER, user_id TEXT, ts INTEGER, PRIMARY KEY (prop_id, user_id));
      CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT);
      CREATE TABLE IF NOT EXISTS fights (id INTEGER PRIMARY KEY AUTOINCREMENT, a TEXT, b TEXT, a_name TEXT, b_name TEXT, stake INTEGER,
        status TEXT DEFAULT 'pending', winner TEXT, rounds INTEGER, seed INTEGER, a_look TEXT, b_look TEXT, channel_id TEXT, created INTEGER);`);
    try { this.sql.exec("ALTER TABLE props ADD COLUMN created_by TEXT"); } catch {}
    try { this.sql.exec("ALTER TABLE entries ADD COLUMN side TEXT DEFAULT 'yes'"); } catch {}   // yes = it hits, no = it misses
    try { this.sql.exec("ALTER TABLE fights ADD COLUMN token TEXT"); } catch {}       // to close the challenge message when it expires
    try { this.sql.exec("ALTER TABLE fights ADD COLUMN msg_id TEXT"); } catch {}
    try { this.sql.exec("ALTER TABLE entries ADD COLUMN units INTEGER DEFAULT 1"); } catch {}   // stake: units x PROP_COST RUTS, wins units crates
    this.sql.exec("CREATE TABLE IF NOT EXISTS brackets (season INTEGER, user_id TEXT, n INTEGER, picks TEXT, tiebreak INTEGER, updated INTEGER, PRIMARY KEY (season, user_id, n))");
    try { this.sql.exec("ALTER TABLE users ADD COLUMN tiers TEXT DEFAULT '{}'"); } catch {}
    try { this.sql.exec("ALTER TABLE brackets ADD COLUMN games TEXT"); } catch {}   // predictor: {gameId: winner} for the regular season
    try { this.sql.exec("ALTER TABLE brackets ADD COLUMN pred TEXT"); } catch {}
    try { this.sql.exec("ALTER TABLE brackets ADD COLUMN scores TEXT"); } catch {}  // predicted scores {"w:LAR": 27}
    try { this.sql.exec("ALTER TABLE brackets ADD COLUMN name TEXT"); } catch {}    // what the owner calls it    // the seeds those picks produce   // crates that roll a set rarity or better: {"rare":2}
    this.sql.exec("CREATE TABLE IF NOT EXISTS bingo (user_id TEXT, event_id TEXT, name TEXT, card TEXT, rerolls INTEGER DEFAULT 0, created INTEGER, PRIMARY KEY (user_id, event_id))");   // who posted each bet (older bets: null)
  }

  // ---------- live Herd: everyone sees where everyone drives their ram ----------
  // Sockets use the hibernation API, so an idle field costs nothing. Positions live in the meta table.
  async fetch(request) {
    if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected a websocket", { status: 426 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.send(JSON.stringify({ t: "snap", pos: this.herdPos() }));
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 1000);   // someone's watching: poll fast
    return new Response(null, { status: 101, webSocket: client });
  }
  herdPos() {
    const all = JSON.parse(this.meta("herdpos") || "{}"), cutoff = Date.now() - 15 * 60_000, out = {};
    for (const [id, p] of Object.entries(all)) if (p.ts > cutoff) out[id] = p;
    return out;
  }
  async webSocketMessage(ws, raw) {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.t === "hello") {
      const uid = await lockerUser(this.env, m.k);
      ws.serializeAttachment({ uid });
      ws.send(JSON.stringify({ t: "you", id: uid }));
      return;
    }
    const uid = ws.deserializeAttachment()?.uid;
    if (m.t !== "go" || !uid) return;   // only signed-in players can drive, and only their own ram
    const x = Math.max(12, Math.min(88, Number(m.x) || 50)), y = Math.max(24, Math.min(96, Number(m.y) || 70));
    const pos = this.herdPos();
    pos[uid] = { x, y, ts: Date.now() };
    this.meta("herdpos", JSON.stringify(pos));
    const msg = JSON.stringify({ t: "go", id: uid, x, y });
    for (const other of this.ctx.getWebSockets()) if (other !== ws) { try { other.send(msg); } catch {} }
  }
  webSocketClose(ws, code) { try { ws.close(code, "bye"); } catch {} }
  broadcast(obj) { const msg = JSON.stringify(obj); for (const ws of this.ctx.getWebSockets()) { try { ws.send(msg); } catch {} } }

  // ---------- moments: !flag, !TD and friends show up on the website ----------
  // The bot reads the watched channels (Message Content intent is on). When someone types a tracked
  // trigger and a bot (Carl-bot) answers with a GIF within 20 seconds, that GIF goes to every open site tab.
  // Every 15 seconds while anyone has the site open, otherwise once a minute from the cron.
  async alarm() {
    try { await this.pollMoments(); } catch (e) { console.log("moments", e); }
    if (this.ctx.getWebSockets().length) await this.ctx.storage.setAlarm(Date.now() + 15_000);
  }
  momentConfig() {
    return { channels: JSON.parse(this.meta("momentChannels") || "{}"), triggers: [...new Set(["flag", "td", "touchdown", "refsplan", "int", "fumble", "itsgood", "tutu", ...JSON.parse(this.meta("momentTriggers") || "[]")])].filter((t) => !JSON.parse(this.meta("momentOff") || "[]").includes(t)) };
  }
  toggleMomentChannel(id) {
    const c = this.momentConfig().channels;
    if (c[id] !== undefined) delete c[id]; else c[id] = "";
    this.meta("momentChannels", JSON.stringify(c));
    return c[id] !== undefined;
  }
  toggleTrigger(name) {
    const n = name.toLowerCase().replace(/^!/, "");
    const on = !this.momentConfig().triggers.includes(n);
    const extra = JSON.parse(this.meta("momentTriggers") || "[]"), off = JSON.parse(this.meta("momentOff") || "[]");
    this.meta("momentTriggers", JSON.stringify(on ? [...new Set([...extra, n])] : extra.filter((x) => x !== n)));
    this.meta("momentOff", JSON.stringify(on ? off.filter((x) => x !== n) : [...new Set([...off, n])]));
    return { on, triggers: this.momentConfig().triggers };
  }
  static media(m) {
    for (const e of m.embeds || []) {
      if (e.video?.url) return { url: e.video.url, kind: "video", still: e.thumbnail?.url };
      if (e.image?.url) return { url: e.image.url, kind: "image" };
      if (e.thumbnail?.url && /gif|tenor|giphy/i.test(e.url || e.thumbnail.url)) return { url: e.thumbnail.url, kind: "image" };
    }
    for (const a of m.attachments || []) {
      if (/^video\//.test(a.content_type || "")) return { url: a.url, kind: "video" };
      if (/^image\//.test(a.content_type || "")) return { url: a.url, kind: "image" };
    }
    const link = (m.content || "").match(/https?:\/\/\S+\.(gif|png|jpe?g|webp|mp4)(\?\S*)?/i);
    return link ? { url: link[0], kind: /mp4/i.test(link[1]) ? "video" : "image" } : null;
  }
  async pollMoments() {
    const { channels, triggers } = this.momentConfig();
    const ids = Object.keys(channels);
    if (!ids.length) return 0;
    let found = 0;
    for (const ch of ids) {
      const after = channels[ch];
      const res = await fetch(`https://discord.com/api/v10/channels/${ch}/messages?limit=50${after ? `&after=${after}` : ""}`,
        { headers: { Authorization: `Bot ${this.env.DISCORD_BOT_TOKEN}` } });
      if (!res.ok) { console.log("moments read", ch, res.status); continue; }
      const msgs = (await res.json()).reverse();
      if (!msgs.length) continue;
      channels[ch] = msgs[msgs.length - 1].id;
      if (!after) continue;                         // first look at a channel: just mark the spot
      // a trigger plays the field animation right away; the GIF reply (if any) follows as a popup, even in a later poll
      let pending = JSON.parse(this.meta(`momentPending:${ch}`) || "null");
      for (const m of msgs) {
        const ts = Date.parse(m.timestamp);
        const cmd = !m.author?.bot && (m.content || "").trim().match(/^!(\w+)/)?.[1]?.toLowerCase();
        if (cmd && triggers.includes(cmd)) {
          pending = { cmd, by: m.member?.nick || m.author.global_name || m.author.username, ts };
          // one field show per type every 30 seconds, so spamming !TD doesn't stack shows
          const group = ["flag", "refsplan"].includes(cmd) ? "flag" : cmd === "touchdown" ? "td" : cmd;
          if (Date.now() - ts < 5 * 60_000 && Date.now() - Number(this.meta(`fxLast:${group}`) || 0) > 30_000) {
            this.meta(`fxLast:${group}`, Date.now());
            this.broadcast({ t: "moment", cmd, by: pending.by, at: ts, fx: true });
          }
          continue;
        }
        if (pending && m.author?.bot && ts - pending.ts < 20_000) {
          const media = Game.media(m);
          if (media) {
            const moment = { t: "moment", cmd: pending.cmd, by: pending.by, ...media, at: ts, fx: false };
            const pg = `gifLast:${pending.cmd}`;
            if (Date.now() - Number(this.meta(pg) || 0) < 30_000) { pending = null; continue; }
            this.meta(pg, Date.now());
            const recent = JSON.parse(this.meta("moments") || "[]");
            this.meta("moments", JSON.stringify([moment, ...recent].slice(0, 20)));
            this.broadcast(moment);
            found++; pending = null;
          }
        }
      }
      this.meta(`momentPending:${ch}`, JSON.stringify(pending && Date.now() - pending.ts < 60_000 ? pending : null));
    }
    this.meta("momentChannels", JSON.stringify(channels));
    return found;
  }
  recentMoments() { return JSON.parse(this.meta("moments") || "[]"); }

  // ---------- helpers ----------
  one(q, ...a) { return this.sql.exec(q, ...a).toArray()[0]; }
  all(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  // Free tier: 100k rows written/day but 5M read. An upsert counts as a write even when nothing changes,
  // so every setter reads first and only writes a real change.
  meta(k, v) {
    if (v === undefined) return this.one("SELECT v FROM meta WHERE k=?", k)?.v;
    if (this.one("SELECT v FROM meta WHERE k=?", k)?.v === String(v)) return;
    this.sql.exec("INSERT INTO meta (k,v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", k, String(v));
  }
  user(id, name) {
    const u = this.one("SELECT * FROM users WHERE id=?", id);
    if (!u) {
      this.sql.exec("INSERT INTO users (id, name) VALUES (?, ?)", id, name || null);
      return this.one("SELECT * FROM users WHERE id=?", id);
    }
    if (name && u.name !== name) { this.sql.exec("UPDATE users SET name=? WHERE id=?", name, id); u.name = name; }
    return u;
  }
  /** Add points once per key. Returns false if this key was already paid. */
  pay(key, uid, delta, reason) {
    const done = this.one("SELECT 1 AS x FROM ledger WHERE key=?", key);
    if (done) return false;
    this.sql.exec("INSERT INTO ledger (key,user_id,delta,reason,ts) VALUES (?,?,?,?,?)", key, uid, delta, reason, Date.now());
    this.sql.exec("UPDATE users SET points = points + ? WHERE id=?", delta, uid);
    return true;
  }
  owned(uid) { return new Set(this.all("SELECT item_id FROM items WHERE user_id=?", uid).map((r) => r.item_id)); }

  // ---------- pick'em points ----------
  async syncPicks(force = false) {
    const last = Number(this.meta("synced") || 0);
    if (!force && Date.now() - last < 5 * 60_000) return 0;
    this.meta("synced", Date.now());
    const res = await fetch(CSV_URL, { cf: { cacheTtl: 120 } });
    if (!res.ok) return 0;
    const [head, ...rows] = (await res.text()).trim().split(/\r?\n/).map(splitCSV);
    let n = 0;
    const weeks = {};
    for (const vals of rows) {
      const r = Object.fromEntries(head.map((h, i) => [h, vals[i]]));
      if (!counts(r)) continue;
      this.user(r.user_id, r.user_name);
      if (this.pay(`vote:${r.event_id}:${r.user_id}`, r.user_id, VOTE_POINTS, `${r.label}: voted ${r.game}`)) n++;
      if (r.correct === "1" && this.pay(`pick:${r.event_id}:${r.user_id}`, r.user_id, PICK_POINTS, `${r.label}: ${r.game}`)) n++;
      const wk = (weeks[`${r.season}|${r.label}`] ||= {});
      wk[r.user_id] = (wk[r.user_id] || 0) + (r.correct === "1" ? 1 : 0);
    }
    await this.weeklyBonus(weeks);
    return n;
  }

  /** +5 the moment someone votes in a live poll (same key as the graded log, so it never pays twice). */
  async syncVotes() {
    const last = Number(this.meta("votesSynced") || 0);
    if (Date.now() - last < 5 * 60_000) return 0;
    this.meta("votesSynced", Date.now());
    let st;
    try { st = await (await fetch(STATE_URL, { cf: { cacheTtl: 120 } })).json(); } catch { return 0; }
    if (!st.channel_id || !st.polls?.length) return 0;
    let n = 0;
    for (const p of st.polls) {
      for (const aid of Object.keys(p.answers || {})) {
        let after = "";
        for (let page = 0; page < 5; page++) {
          const res = await fetch(`https://discord.com/api/v10/channels/${st.channel_id}/polls/${p.message_id}/answers/${aid}?limit=100${after}`,
            { headers: { Authorization: `Bot ${this.env.DISCORD_BOT_TOKEN}` } });
          if (!res.ok) break;
          const users = (await res.json()).users || [];
          for (const u of users) {
            if (u.bot) continue;
            this.user(u.id, u.global_name || u.username);
            if (this.pay(`vote:${p.event_id}:${u.id}`, u.id, VOTE_POINTS, `${st.label}: voted ${p.game}`)) n++;
          }
          if (users.length < 100) break;
          after = `&after=${users[users.length - 1].id}`;
        }
      }
    }
    return n;
  }

  /** Podium bonus for each week that's finished (the pick'em has moved on to a newer week). */
  async weeklyBonus(weeks) {
    let current = null;
    try { current = (await (await fetch(STATE_URL, { cf: { cacheTtl: 120 } })).json()).label; } catch { return; }
    for (const [key, scores] of Object.entries(weeks)) {
      const [season, label] = key.split("|");
      if (label === current || this.meta(`podium:${key}`)) continue;
      const places = [...new Set(Object.values(scores))].sort((a, b) => b - a);   // dense: 14,14,13,12 -> 1st,1st,2nd,3rd
      for (const [uid, c] of Object.entries(scores)) {
        const place = places.indexOf(c) + 1;
        if (place === 1 && this.pay(`podium:${key}:${uid}`, uid, 0, `${label}: most correct (${c}) - bonus crate`)) this.sql.exec("UPDATE users SET crates = crates + 1 WHERE id=?", uid);
        if (place === 2 || place === 3) this.pay(`podium:${key}:${uid}`, uid, PODIUM_RUTS, `${label}: ${place === 2 ? "2nd" : "3rd"} most correct (${c})`);
      }
      this.meta(`podium:${key}`, Date.now());
    }
  }

  // ---------- crates ----------
  roll(uid, u, min = null) {
    const owned = this.owned(uid);
    const next = !min && FIRST_CRATE.find((id) => !owned.has(id));   // girl ram first, then the nose ring, for everyone
    if (next) return { id: next, guaranteed: true };
    if (rand(UNCANNY_ODDS) === 0) return { id: "finish_uncanny" };
    // Every 10th crate a player opens is Epic or better (same odds between the epic+ tiers).
    const pity = (u.opened + 1) % 10 === 0;
    const rank = Object.keys(RARITY), floor = min ? rank.indexOf(min) : 0;   // a Rare crate rolls Rare or better at the normal odds
    const tiers = Object.entries(RARITY).filter(([k]) => POOL[k]?.length && rank.indexOf(k) >= floor && !(pity && (k === "common" || k === "rare")));
    let r = rand(tiers.reduce((s, [, v]) => s + v.weight, 0));
    for (const [k, v] of tiers) {
      if ((r -= v.weight) < 0) return { id: POOL[k][rand(POOL[k].length)], pity };
    }
  }

  openCrate(uid, name, freeOnly = false) {
    let u = this.user(uid, name);
    let bought = false;
    // Prize crates with a set rarity open first, best first.
    const held = JSON.parse(u.tiers || "{}"), best = Object.keys(RARITY).reverse().find((t) => held[t] > 0);
    if (best) {
      held[best]--; if (!held[best]) delete held[best];
      this.sql.exec("UPDATE users SET tiers=?, opened = opened + 1 WHERE id=?", JSON.stringify(held), uid);
      const { id } = this.roll(uid, u, best), it = ITEMS[id], dupe = this.owned(uid).has(id);
      let refund = 0;
      if (dupe) { refund = RARITY[it.rarity]?.refund || 10; this.pay(`dupe:${crypto.randomUUID()}`, uid, refund, `Duplicate ${it.name}`); }
      else this.sql.exec("INSERT INTO items (user_id,item_id,ts) VALUES (?,?,?)", uid, id, Date.now());
      return { item: pub(it), dupe, refund, tier: best, bought: false, user: this.one("SELECT * FROM users WHERE id=?", uid) };
    }
    if (u.crates < 1 && freeOnly) return { error: "You don't have a crate waiting. Win bets, top the weekly pick'em, or buy one with **/crate**." };
    if (u.crates < 1) {
      if (u.points < CRATE_COST) return { error: `A crate costs **${CRATE_COST} RUTS**. You have **${u.points}**. Every pick'em vote pays ${VOTE_POINTS}, and right ones pay ${PICK_POINTS} more.` };
      this.sql.exec("UPDATE users SET points = points - ?, crates = crates + 1 WHERE id=?", CRATE_COST, uid);
      this.sql.exec("INSERT INTO ledger (key,user_id,delta,reason,ts) VALUES (?,?,?,?,?)", `crate:${crypto.randomUUID()}`, uid, -CRATE_COST, "Bought a crate", Date.now());
      bought = true;
      u = this.one("SELECT * FROM users WHERE id=?", uid);
    }
    const { id, guaranteed, pity } = this.roll(uid, u);
    const it = ITEMS[id];
    const dupe = this.owned(uid).has(id);
    this.sql.exec("UPDATE users SET crates = crates - 1, opened = opened + 1 WHERE id=?", uid);
    let refund = 0;
    if (dupe) {
      refund = RARITY[it.rarity]?.refund || 10;
      this.pay(`dupe:${crypto.randomUUID()}`, uid, refund, `Duplicate ${it.name}`);
    } else {
      this.sql.exec("INSERT INTO items (user_id,item_id,ts) VALUES (?,?,?)", uid, id, Date.now());
    }
    return { item: pub(it), dupe, refund, guaranteed, pity, bought, user: this.one("SELECT * FROM users WHERE id=?", uid) };
  }

  equip(uid, itemId) {
    const it = ITEMS[itemId];
    if (!it) return { error: "Unknown item." };
    const free = it.starter;
    if (!free && !this.owned(uid).has(itemId)) return { error: `You don't own **${it.name}** yet.` };
    const u = this.user(uid);
    const look = JSON.parse(u.look);
    look[it.slot === "body" ? "body" : it.slot] = itemId;
    this.sql.exec("UPDATE users SET look=? WHERE id=?", JSON.stringify(look), uid);
    return { item: pub(it), look };
  }

  setLook(uid, key, value) {
    const u = this.user(uid);
    const look = JSON.parse(u.look);
    if (value == null) delete look[key]; else look[key] = value;
    this.sql.exec("UPDATE users SET look=? WHERE id=?", JSON.stringify(look), uid);
    return look;
  }

  look(uid) {
    const u = this.one("SELECT name, look FROM users WHERE id=?", uid);
    return u ? { name: u.name, look: JSON.parse(u.look) } : null;
  }

  // ---------- props ----------
  async ramsGame() {
    const ev = (await getJSON(`${ESPN}/teams/14`, { cacheTtl: 300 })).team?.nextEvent?.[0];
    if (!ev) return null;
    const c = ev.competitions[0];
    return { id: ev.id, name: ev.shortName || ev.name, kick: Date.parse(ev.date), state: c.status?.type?.state };
  }

  async box(eventId) {
    const res = await fetch(`${ESPN}/summary?event=${eventId}`, { cf: { cacheTtl: 45 } });
    if (!res.ok) return null;
    const d = await res.json();
    return { state: d.header?.competitions?.[0]?.status?.type?.state, players: d.boxscore?.players || [] };
  }

  statFor(box, player, stat) {
    if (STATS[stat][0] === "multi") {   // e.g. anytime TD = rushing + receiving
      const parts = STATS[stat][1].map(([cat, key]) => this.statLine(box, player, cat, key));
      return parts.every((v) => v === null) ? null : parts.reduce((a, v) => a + (v || 0), 0);
    }
    return this.statLine(box, player, ...STATS[stat]);
  }
  statLine(box, player, cat, key) {
    const want = norm(player);
    let found = null;
    for (const team of box.players) {
      const c = team.statistics?.find((s) => s.name === cat);
      if (!c) continue;
      const i = c.keys.indexOf(key);
      for (const a of c.athletes || []) {
        const n = norm(a.athlete?.displayName);
        if (n === want || n.endsWith(" " + want) || (want.includes(" ") && n.includes(want))) found = Number(String(a.stats[i]).split("/")[0]) || 0;
      }
    }
    return found;   // null = no line for this player yet (didn't record a stat in this category)
  }

  async createProp({ player, stat, line, minutes, channel_id, token, event, by }) {
    const g = event || await this.ramsGame();
    if (!g) return { error: "Couldn't find the Rams' next game on ESPN." };
    const now = Date.now();
    const closes = minutes ? now + minutes * 60_000 : g.kick > now ? g.kick : now + 10 * 60_000;
    this.sql.exec("INSERT INTO props (event_id, game, player, stat, line, closes, channel_id, token, created, created_by) VALUES (?,?,?,?,?,?,?,?,?,?)",
      g.id, g.name, player, stat, line, closes, channel_id ?? null, token ?? null, now, by ?? null);
    return { prop: this.one("SELECT * FROM props WHERE id = last_insert_rowid()") };
  }

  // ---------- generated props ----------
  async sleeper() {
    const st = await getJSON(`${SLEEPER}/v1/state/nfl`, { cacheTtl: 900 });
    const type = st.season_type === "post" ? "post" : "regular";
    // Sleeper flips to the new week mid-week; the pick'em polls go up Tuesday morning. Use whichever is later.
    if (type === "regular") {
      try { const pk = await getJSON(STATE_URL, { cacheTtl: 120 }); if (String(pk.season) === String(st.season) && +pk.week > +st.week) st.week = +pk.week; } catch {}
    }
    const url = `${SLEEPER}/projections/nfl/${st.season}/${st.week}?season_type=${type}&position[]=QB&position[]=RB&position[]=WR&position[]=TE`;
    const proj = (await getJSON(url, { cacheTtl: 1800 })).filter((p) => p.stats && p.team && p.player);
    const byTeam = {};
    let events = 0;
    try {
      const games = await getJSON(`${ESPN}/scoreboard?week=${st.week}&seasontype=${type === "post" ? 3 : 2}`, { cacheTtl: 300 });
      for (const ev of games.events || []) {
        const c = ev.competitions[0];
        const g = { id: ev.id, name: ev.shortName, kick: Date.parse(ev.date), state: c.status?.type?.state };
        for (const t of c.competitors) byTeam[t.team.abbreviation] = g;
        events++;
      }
    } catch (e) {   // ESPN refusing us: the week's pick'em polls (posted from GitHub) carry the same games and ESPN ids
      console.log("scoreboard", e);
      const pk = await getJSON(STATE_URL, { cacheTtl: 120 });
      for (const p of pk.polls || []) {
        const kick = Date.parse(p.kick), g = { id: String(p.event_id), name: p.game, kick, state: kick > Date.now() ? "pre" : "in" };
        for (const t of p.game.split(" @ ")) byTeam[t] = g;
        events++;
      }
    }
    const gameOf = (team) => byTeam[ESPN_TEAM[team] || team];
    return { proj, gameOf, week: st.week, events };
  }
  name(p) { return `${p.player.first_name} ${p.player.last_name}`; }

  /**
   * Hand-made bet (/prop create). The line defaults to Sleeper's projection, and a line set too far
   * below the projection (or below a sane floor) gets refused, so nobody posts "Stafford 1+ passing yard".
   */
  async manualProp({ player, stat, line, ...opts }) {
    const FLOOR = { pass_yds: 150, rush_yds: 30, rec_yds: 30, receptions: 2, tackles: 3, sacks: 1, pass_td: 1, rush_td: 1, rec_td: 1, any_td: 1 };
    let p = null, event = null;
    if (SLEEPER_KEY[stat] || stat === "any_td") {
      const { proj, gameOf } = await this.sleeper();
      const want = norm(player);
      p = proj.find((x) => norm(this.name(x)) === want) || proj.find((x) => norm(this.name(x)).endsWith(" " + want));
      if (p) { player = this.name(p); event = gameOf(p.team); }
    }
    const fair = p ? lineFor(stat, p.stats) : null;
    if (line == null) {
      if (fair == null) return { error: `Couldn't find a projection for ${player}. Add an amount.` };
      line = fair;
    }
    if (line < FLOOR[stat]) return { error: `${line} is too easy. The lowest allowed for this stat is ${FLOOR[stat]}.` };
    if (fair && stat !== "any_td" && line < fair * 0.75) return { error: `${line} is too easy. Sleeper projects about ${fair}, so go ${Math.ceil(fair * 0.75)} or higher (or leave the amount blank).` };
    if (event && event.state !== "pre") return { error: `${player}'s game already started.` };
    return this.createProp({ ...opts, player, stat, line, event: event || undefined });
  }

  /** A completely random bet: any team still to play, any notable player, any stat that fits them. */
  async randomProp(opts = {}) {
    const { proj, gameOf } = await this.sleeper();
    const soon = Date.now() + 15 * 60_000;
    const { count = 1, team, ...rest } = opts, props = [];
    const pool = proj.filter((p) => (!team || p.team === team) && (p.stats.pts_ppr || 0) >= (team ? 3 : 6) && gameOf(p.team)?.state === "pre" && gameOf(p.team).kick > soon);
    if (!pool.length) return { error: team ? "No Rams game left to bet on this week." : "No games left to bet on this week." };
    for (let i = 0; i < count && pool.length; i++) {   // different players each time
      const p = pool.splice(rand(pool.length), 1)[0], pos = p.player.position, st = p.stats;
      const options = (pos === "QB" ? ["pass_yds", st.rush_yd >= 15 && "rush_yds", (st.rush_td || 0) >= 0.25 && "any_td"]
        : pos === "RB" ? ["rush_yds", st.rec >= 2 && "receptions", "any_td"]
        : ["rec_yds", "receptions", (st.rec_td || 0) >= 0.3 && "any_td"]).filter(Boolean);
      const stat = options[rand(options.length)];
      const r = await this.createProp({ ...rest, player: this.name(p), stat, line: lineFor(stat, st), event: gameOf(p.team) });
      if (r.error && !props.length && i === count - 1) return r;
      if (r.prop) props.push(r.prop);
    }
    return props.length ? { prop: props[0], props } : { error: "Couldn't post a bet right now." };
  }

  /** The Rams set: Stafford's yards, the top back, top two pass catchers, an anytime TD, and the other team's top receiver. */
  async ramsProps(opts = {}) {
    const { proj, gameOf } = await this.sleeper();
    const rams = proj.filter((p) => p.team === "LAR");
    if (!rams.length) return { error: "No Rams projections this week (bye week?)." };
    const g = gameOf("LAR");
    if (!g || g.state !== "pre") return { error: "The Rams game already started." };
    if (this.meta(`autoprops:${g.id}`)) return { error: "This game's bets are already posted." };
    const top = (list, key) => list.slice().sort((a, b) => (b.stats[key] || 0) - (a.stats[key] || 0));
    const opp = proj.filter((p) => p.team === rams[0].opponent);
    const picks = [], used = new Set();
    const add = (p, stat) => { if (p && !used.has(p.player_id + stat)) { used.add(p.player_id + stat); picks.push([p, stat]); } };
    add(top(rams.filter((p) => p.player.position === "QB"), "pass_yd")[0], "pass_yds");
    add(top(rams.filter((p) => p.player.position === "RB"), "rush_yd")[0], "rush_yds");
    for (const p of top(rams.filter((p) => ["WR", "TE"].includes(p.player.position)), "rec_yd").slice(0, 2)) add(p, "rec_yds");
    add(top(rams.filter((p) => p.player.position !== "QB"), "rec_td").sort((a, b) => ((b.stats.rec_td || 0) + (b.stats.rush_td || 0)) - ((a.stats.rec_td || 0) + (a.stats.rush_td || 0)))[0], "any_td");
    add(top(opp.filter((p) => ["WR", "TE"].includes(p.player.position)), "rec_yd")[0], "rec_yds");
    const props = [];
    for (const [p, stat] of picks) {
      const r = await this.createProp({ ...opts, player: this.name(p), stat, line: lineFor(stat, p.stats), event: g });
      if (r.prop) props.push(r.prop);
    }
    this.meta(`autoprops:${g.id}`, Date.now());
    return { props };
  }

  /** Bot posts a bet in a channel (needs Send Messages there). */
  async postProp(p, channelId) {
    const res = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bot ${this.env.DISCORD_BOT_TOKEN}` }, body: JSON.stringify(propMessage(p, 0)) });
    if (!res.ok) { console.log("postProp", res.status, await res.text()); return false; }
    const m = await res.json();
    this.sql.exec("UPDATE props SET channel_id=?, message_id=? WHERE id=?", channelId, m.id, p.id);
    return true;
  }

  /** Game day: post the Rams set (plus one random wildcard) a day before kickoff, in the channel /prop auto was last run in. */
  async autoPost() {
    const ch = this.meta("propsChannel");
    if (!ch) return;
    const g = await this.ramsGame().catch(() => null);
    if (!g || this.meta(`autoprops:${g.id}`)) return;
    const left = g.kick - Date.now();
    if (left > 24 * 3600_000 || left < 30 * 60_000) return;
    const r = await this.ramsProps({ channel_id: ch });
    const wild = await this.randomProp({ channel_id: ch });
    for (const p of [...(r.props || []), ...(wild.prop ? [wild.prop] : [])]) await this.postProp(p, ch);
  }

  /** Take a side: "yes" = they hit the line, "no" = they don't. 20 RUTS either way; the right side wins a crate. */
  enter(propId, uid, name, side = "yes", units = 1) {
    units = Math.max(1, Math.min(MAX_UNITS, Math.floor(Number(units) || 1)));
    const cost = units * PROP_COST;
    const p = this.one("SELECT * FROM props WHERE id=?", propId);
    if (!p) return { error: "That bet is gone." };
    if (p.status !== "open" || Date.now() > p.closes) return { error: "This bet is closed." };
    const mine = this.one("SELECT side FROM entries WHERE prop_id=? AND user_id=?", propId, uid);
    if (mine) return { error: `You're already in on this one (${mine.side === "no" ? "against" : "for"} it).` };
    const u = this.user(uid, name);
    if (u.points < cost) return { error: `That's **${cost} RUTS**. You have **${u.points}**.` };
    this.sql.exec("INSERT INTO entries (prop_id,user_id,ts,side,units) VALUES (?,?,?,?,?)", propId, uid, Date.now(), side, units);
    this.pay(`prop:${propId}:${uid}`, uid, -cost, `Bet #${propId} (${side === "no" ? "against" : "for"}${units > 1 ? `, ${units}x` : ""})`);
    return { prop: p, count: this.count(propId), user: this.one("SELECT * FROM users WHERE id=?", uid) };
  }

  count(propId) {
    const rows = this.all("SELECT COALESCE(side,'yes') AS side, COUNT(*) AS n FROM entries WHERE prop_id=? GROUP BY 1", propId);
    return { yes: rows.find((r) => r.side === "yes")?.n || 0, no: rows.find((r) => r.side === "no")?.n || 0 };
  }

  /** Returns the winners: the "yes" side on a hit, the "no" side on a miss. */
  settle(p, hit, value) {
    this.sql.exec("UPDATE props SET status=?, value=? WHERE id=?", hit ? "hit" : "miss", value, p.id);
    const rows = this.all("SELECT user_id, COALESCE(units,1) AS units FROM entries WHERE prop_id=? AND COALESCE(side,'yes')=?", p.id, hit ? "yes" : "no");
    for (const { user_id: uid, units } of rows) {   // one crate per 20 RUTS staked
      if (this.pay(`propwin:${p.id}:${uid}`, uid, 0, `Won bet #${p.id} (${hit ? "for" : "against"}): ${units > 1 ? units + " crates" : "a crate"}`)) this.sql.exec("UPDATE users SET crates = crates + ? WHERE id=?", units, uid);
    }
    return rows.map((r) => r.user_id);
  }

  /** Anyone can post bets, one per minute each, so the channel doesn't flood. */
  propCooldown(uid) {
    const last = Number(this.meta(`propcd:${uid}`) || 0), wait = 60_000 - (Date.now() - last);
    if (wait > 0) return Math.ceil(wait / 1000);
    this.meta(`propcd:${uid}`, Date.now());
    return 0;
  }
  /** The person who posted a bet can cancel it; mods can cancel any. */
  cancel(propId, uid, isMod) {
    const p = this.one("SELECT * FROM props WHERE id=?", propId);
    if (!p || p.status === "hit" || p.status === "miss") return { error: "Can't cancel that one." };
    if (!isMod && p.created_by !== uid) return { error: "Only whoever posted this bet (or a mod) can cancel it." };
    this.sql.exec("UPDATE props SET status='cancelled' WHERE id=?", propId);
    const rows = this.all("SELECT user_id, COALESCE(units,1) AS units FROM entries WHERE prop_id=?", propId), players = rows.map((r) => r.user_id);
    for (const r of rows) this.pay(`refund:${propId}:${r.user_id}`, r.user_id, PROP_COST * r.units, `Bet #${propId} cancelled`);
    return { prop: { ...p, status: "cancelled" }, players };
  }

  /** Next Rams game from Sleeper's schedule (date only) for when ESPN won't answer; "kick" is 9 AM PT that day, so bets close early, never late. */
  async nextRamsSleeper() {
    try {
      const st = await getJSON(`${SLEEPER}/v1/state/nfl`, { cacheTtl: 900 });
      const sched = await getJSON(`https://api.sleeper.com/schedule/nfl/${st.season_type === "post" ? "post" : "regular"}/${st.season}`, { cacheTtl: 3600 });
      const g = sched.filter((x) => (x.home === "LAR" || x.away === "LAR") && x.status !== "complete")
        .map((x) => ({ id: "slp" + x.game_id, name: `${x.away} @ ${x.home}`, kick: Date.parse(`${x.date}T17:00:00Z`) }))
        .filter((x) => x.kick > Date.now()).sort((a, b) => a.kick - b.kick)[0];
      return g || null;
    } catch (e) { console.log("sleeper schedule", e); return null; }
  }

  /** Once per Rams game: the weekly yes/no bets (shown on the site; closes at kickoff). */
  async weeklyQuestions(g) {
    // keep one open copy per question and game (an earlier version could make two); refund nothing since dupes start empty
    for (const d of this.all("SELECT p.id FROM props p WHERE p.stat='custom' AND p.status='open' AND EXISTS (SELECT 1 FROM props q WHERE q.stat='custom' AND q.status='open' AND q.player=p.player AND q.event_id=p.event_id AND q.id<p.id) AND NOT EXISTS (SELECT 1 FROM entries e WHERE e.prop_id=p.id)"))
      this.sql.exec("UPDATE props SET status='cancelled' WHERE id=?", d.id);
    if (!this.meta("fix:reopen37")) { this.reopenCustom(37); this.meta("fix:reopen37", Date.now()); }   // settled too early on Dec 8
    const day = g?.kick && new Date(g.kick - 8 * 3600_000).toISOString().slice(0, 10);   // game day in PT, same whichever feed found it
    if (g?.kick && !String(g.id).startsWith("slp"))   // real kickoff known now: move bets made from Sleeper's date-only schedule to it
      for (const p of this.all("SELECT id, closes FROM props WHERE stat='custom' AND status='open' AND event_id LIKE 'slp%'"))
        if (new Date(p.closes - 8 * 3600_000).toISOString().slice(0, 10) === day) this.sql.exec("UPDATE props SET closes=?, event_id=? WHERE id=?", g.kick, g.id, p.id);
    if (!g?.kick || g.kick < Date.now() + 10 * 60_000 || this.meta(`weeklyq:${day}`)) return;
    for (const q of WEEKLY_QUESTIONS) await this.createProp({ player: q, stat: "custom", line: 0, event: g });
    this.meta(`weeklyq:${day}`, Date.now());
  }

  /** /dena: settle the latest open Dena phone bet. */
  async settleDena(onPhone) {
    const p = this.one("SELECT id FROM props WHERE stat='custom' AND player=? AND status='open' ORDER BY created DESC LIMIT 1", WEEKLY_QUESTIONS[0]);
    if (!p) return { error: "No open Dena phone bet right now." };
    return this.settleCustom(p.id, onPhone);
  }

  /** Undo a yes/no settle that came too early: take the crates back and open the bet again (only before its game starts). */
  reopenCustom(propId) {
    const p = propId ? this.one("SELECT * FROM props WHERE id=?", propId)
      : this.one("SELECT * FROM props WHERE stat='custom' AND player=? AND status IN ('hit','miss') ORDER BY created DESC LIMIT 1", WEEKLY_QUESTIONS[0]);
    if (!p || p.stat !== "custom") return { error: "No settled Dena bet to undo." };
    if (p.status === "open") return { error: `Bet #${p.id} is already open.` };
    if (p.closes <= Date.now()) return { error: `Bet #${p.id}'s game already started, so it stays settled.` };
    const side = p.status === "hit" ? "yes" : "no";
    for (const e of this.all("SELECT user_id, COALESCE(units,1) AS units FROM entries WHERE prop_id=? AND COALESCE(side,'yes')=?", p.id, side)) {
      if (!this.one("SELECT 1 AS x FROM ledger WHERE key=?", `propwin:${p.id}:${e.user_id}`)) continue;
      this.sql.exec("DELETE FROM ledger WHERE key=?", `propwin:${p.id}:${e.user_id}`);
      this.sql.exec("UPDATE users SET crates = MAX(crates - ?, 0) WHERE id=?", e.units, e.user_id);
    }
    this.sql.exec("UPDATE props SET status='open', value=NULL WHERE id=?", p.id);
    return { prop: { ...p, status: "open" } };
  }

  /** Mods settle a yes/no bet: "yes" pays the Yes side, "no" pays the No side. */
  async settleCustom(propId, yes) {
    const p = this.one("SELECT * FROM props WHERE id=?", propId);
    if (!p || p.stat !== "custom") return { error: "That's not a yes/no bet." };
    if (p.status !== "open") return { error: `Bet #${propId} is already ${p.status}.` };
    const players = this.settle(p, yes, yes ? 1 : 0);
    const done = { ...p, status: yes ? "hit" : "miss", value: yes ? 1 : 0 };
    await this.announce(done, players, this.count(p.id));
    return { prop: done, players };
  }

  async resolveProps() {
    const open = this.all("SELECT * FROM props WHERE status='open'");
    const done = [];
    const boxes = {};
    for (const p of open) {
      if (p.stat === "custom") continue;   // a mod settles these
      const box = (boxes[p.event_id] ||= await this.box(p.event_id));
      if (!box || box.state === "pre") continue;
      const v = this.statFor(box, p.player, p.stat) ?? 0;
      if (v >= p.line) done.push({ p, hit: true, v, players: this.settle(p, true, v) });
      else if (box.state === "post") done.push({ p, hit: false, v, players: this.settle(p, false, v) });
    }
    for (const d of done) await this.announce({ ...d.p, status: d.hit ? "hit" : "miss", value: d.v }, d.players, this.count(d.p.id));
    return done.length;
  }

  // Edit the bet's message with the result. Interaction-response messages belong to the app, so the
  // bot can edit them by channel/message id; the webhook token works too for the first 15 minutes.
  async announce(p, players, counts) {
    const msg = propMessage(p, counts || this.count(p.id));
    const tries = [];
    if (p.channel_id && p.message_id) tries.push([`https://discord.com/api/v10/channels/${p.channel_id}/messages/${p.message_id}`, `Bot ${this.env.DISCORD_BOT_TOKEN}`]);
    if (p.token) tries.push([`https://discord.com/api/v10/webhooks/${APP_ID}/${p.token}/messages/@original`, null]);
    for (const [url, auth] of tries) {
      const res = await fetch(url, { method: "PATCH", headers: { "Content-Type": "application/json", ...(auth ? { Authorization: auth } : {}) }, body: JSON.stringify(msg) });
      if (res.ok) break;
    }
    if ((p.status === "hit" || p.status === "miss") && players.length && p.channel_id) {
      const what = p.stat === "custom" ? `${p.player} **${p.status === "hit" ? "Yes" : "No"}**.` : p.status === "hit" ? `**${shown(p.player)}** hit ${p.line}+ ${STATS[p.stat][2]}!` : `**${shown(p.player)}** fell short with ${p.value} ${STATS[p.stat][2]}. The faders win!`;
      await fetch(`https://discord.com/api/v10/channels/${p.channel_id}/messages`, {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bot ${this.env.DISCORD_BOT_TOKEN}` },
        body: JSON.stringify({ content: `🎉 ${what} ${players.map((u) => `<@${u}>`).join(" ")} won! One crate per ${PROP_COST} RUTS they put in.`,
          components: [{ type: 1, components: [{ type: 2, style: 3, custom_id: "opencrate", label: "Open my crate", emoji: { name: "📦" } }] }],
          allowed_mentions: { users: players.slice(0, 100) } }),
      });
    }
  }

  /** Mod gift or fine. A fine can't take anyone below zero. */
  give(uid, name, amount, reason) {
    const u = this.user(uid, name);
    const delta = Math.max(-u.points, Math.trunc(amount));
    this.pay(`give:${crypto.randomUUID()}`, uid, delta, reason || (delta >= 0 ? "Gift from a mod" : "Fined by a mod"));
    return { delta, points: u.points + delta };
  }
  /** Mod gift to everyone: every ram owner and everyone who has ever made a pick. */
  async giveAll(amount, reason) {
    const res = await fetch(CSV_URL, { cf: { cacheTtl: 60 } });
    if (res.ok) {
      const [head, ...rows] = (await res.text()).trim().split(/\r?\n/).map(splitCSV);
      const iu = head.indexOf("user_id"), inm = head.indexOf("user_name");
      for (const r of rows) if (r[iu]) this.user(r[iu], r[inm]);
    }
    const tag = crypto.randomUUID();
    let n = 0;
    for (const u of this.all("SELECT id, points FROM users")) {
      const delta = Math.max(-u.points, Math.trunc(amount));
      if (delta && this.pay(`giveall:${tag}:${u.id}`, u.id, delta, reason)) n++;
    }
    return n;
  }
  setPropsChannel(ch) { this.meta("propsChannel", ch); }
  async saveMessage(propId, channelId, messageId) {
    this.sql.exec("UPDATE props SET channel_id=?, message_id=? WHERE id=? AND message_id IS NULL", channelId, messageId, propId);
  }

  // ---------- fights ----------
  saveFightToken(id, token) { this.sql.exec("UPDATE fights SET token=? WHERE id=?", token, id); }
  saveFightMessage(id, channelId, msgId) { this.sql.exec("UPDATE fights SET channel_id=?, msg_id=? WHERE id=?", channelId, msgId, id); }
  recentFights() {
    return this.all("SELECT id, a, b, a_name, b_name, stake, status, winner, rounds, created FROM fights ORDER BY id DESC LIMIT 12");
  }
  challenge(a, aName, b, bName, channelId) {
    if (a === b) return { error: "You can't fight yourself." };
    const u = this.user(a, aName);
    this.user(b, bName);
    if (u.points < FIGHT_STAKE) return { error: `A fight costs **${FIGHT_STAKE} RUTS**. You have **${u.points}**.` };
    if (this.one("SELECT 1 AS x FROM fights WHERE status='pending' AND ((a=? AND b=?) OR (a=? AND b=?))", a, b, b, a))
      return { error: "There's already a fight waiting between you two." };
    this.sql.exec("INSERT INTO fights (a,b,a_name,b_name,stake,channel_id,created) VALUES (?,?,?,?,?,?,?)", a, b, aName, bName, FIGHT_STAKE, channelId, Date.now());
    const f = this.one("SELECT * FROM fights WHERE id = last_insert_rowid()");
    this.pay(`fight:${f.id}:${a}`, a, -FIGHT_STAKE, `Fight #${f.id} vs ${bName}`);
    return { fight: f };
  }

  accept(id, uid, name) {
    const f = this.one("SELECT * FROM fights WHERE id=?", id);
    if (!f || f.status !== "pending") return { error: "This fight is over.", fight: f };
    if (uid !== f.b) return { error: "Only the challenged ram can accept." };
    if (Date.now() - f.created > FIGHT_TTL) { this.endFight(f, "expired"); return { error: "This challenge expired. Their RUTS went back.", fight: this.fight(id) }; }
    const u = this.user(uid, name);
    if (u.points < f.stake) return { error: `You need **${f.stake} RUTS** to fight. You have **${u.points}**.` };
    this.pay(`fight:${f.id}:${uid}`, uid, -f.stake, `Fight #${f.id} vs ${f.a_name}`);
    const winner = rand(2) ? f.a : f.b, rounds = 2 + rand(2), seed = rand(1e9);
    const look = (x) => this.one("SELECT look FROM users WHERE id=?", x)?.look || "{}";
    this.sql.exec("UPDATE fights SET status='done', winner=?, rounds=?, seed=?, a_look=?, b_look=? WHERE id=?", winner, rounds, seed, look(f.a), look(f.b), id);
    this.pay(`fightwin:${f.id}`, winner, f.stake * 2, `Won fight #${f.id}`);
    return { fight: this.one("SELECT * FROM fights WHERE id=?", id) };
  }

  /** Decline (by the challenged ram), cancel (by the challenger), or expire: the challenger gets their RUTS back. */
  endFight(f, status) {
    this.sql.exec("UPDATE fights SET status=? WHERE id=? AND status='pending'", status, f.id);
    this.pay(`fightrefund:${f.id}`, f.a, f.stake, `Fight #${f.id} ${status}`);
  }
  decline(id, uid) {
    const f = this.one("SELECT * FROM fights WHERE id=?", id);
    if (!f || f.status !== "pending") return { error: "This fight is over.", fight: f };
    if (uid !== f.a && uid !== f.b) return { error: "This isn't your fight." };
    this.endFight(f, uid === f.b ? "declined" : "cancelled");
    return { fight: this.one("SELECT * FROM fights WHERE id=?", id) };
  }
  fight(id) { return this.one("SELECT * FROM fights WHERE id=?", id); }

  /** One-time gift to every ram owner and everyone who has ever made a pick. Each key pays once. */
  async grantOnce(tag, amount, reason) {
    if (this.meta(`grant:${tag}`)) return 0;
    const res = await fetch(CSV_URL, { cf: { cacheTtl: 60 } });
    if (!res.ok) return 0;
    const [head, ...rows] = (await res.text()).trim().split(/\r?\n/).map(splitCSV);
    const iu = head.indexOf("user_id"), inm = head.indexOf("user_name");
    for (const r of rows) if (r[iu]) this.user(r[iu], r[inm]);
    let n = 0;
    for (const { id } of this.all("SELECT id FROM users")) if (this.pay(`grant:${tag}:${id}`, id, amount, reason)) n++;
    this.meta(`grant:${tag}`, Date.now());
    return n;
  }

  async tick() {
    if (!this.ctx.getWebSockets().length) { try { await this.pollMoments(); } catch (e) { console.log("moments", e); } }
    await this.grantOnce("launch50", 50, "Welcome gift");
    for (const f of this.all("SELECT * FROM fights WHERE status='pending' AND created < ?", Date.now() - FIGHT_TTL)) {
      this.endFight(f, "expired");
      // Swap the Accept/Decline buttons for "Nobody showed up". The bot edits its own message; if Discord refuses,
      // the buttons still fix the message themselves the next time anyone clicks one.
      const body = JSON.stringify(expiredFight(this.fight(f.id)));
      const r = f.channel_id && f.msg_id ? await fetch(`https://discord.com/api/v10/channels/${f.channel_id}/messages/${f.msg_id}`, { method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bot ${this.env.DISCORD_BOT_TOKEN}` }, body }).catch(() => null) : null;
      if (!r?.ok && f.token) await fetch(`https://discord.com/api/v10/webhooks/${APP_ID}/${f.token}/messages/@original`, { method: "PATCH",
        headers: { "Content-Type": "application/json" }, body }).catch(() => {});
    }
    await this.syncPicks();
    try { await this.syncVotes(); } catch (e) { console.log("votes", e); }
    const n = await this.resolveProps();
    try { const bg = await this.bingoGame(); await this.bingoUpdate(); await this.weeklyQuestions(bg?.kick > Date.now() ? bg : await this.ramsGame().catch(() => this.nextRamsSleeper())); } catch (e) { console.log("bingo", e); }
    try { await this.bingoSettle(); } catch (e) { console.log("bingo settle", e); this.meta("bingoSettleErr", String(e.message || e)); }
    try { await this.bracketSettle(); } catch (e) { console.log("bracket", e); }
    return n;
  }

  // ---------- Rams Bingo ----------
  // One card per person per game, locked at kickoff (re-roll as often as you like before then).
  // A game's cards run for its game week: until the Tuesday 6 AM Pacific after kickoff, when the next game's cards open.
  async bingoGame() {
    let g = JSON.parse(this.meta("bingoGame") || "null");
    if (!g || Date.now() >= tuesday6(g.kick)) {
      // ESPN's team page can keep listing a finished game as "next" for days, so take the first upcoming Rams game
      // from ESPN or this week's pick'em polls (posted from GitHub), whichever has one.
      const fresh = (x) => x && x.kick > Date.now() - 4 * 3600_000 && x.id !== g?.id;
      let next = null;
      try { const e = await this.ramsGame(); if (fresh(e)) next = e; } catch (e) { console.log("bingoGame espn", e); }
      if (!next) {
        try {
          const p = (await getJSON(STATE_URL + "?t=" + Math.floor(Date.now() / 300_000), { cacheTtl: 60 })).polls?.find((x) => x.rams);
          const e = p && { id: String(p.event_id), name: p.game, kick: Date.parse(p.kick) };
          if (fresh(e)) next = e;
        } catch (e) { console.log("bingoGame polls", e); }
      }
      if (!next) throw new Error("This week's Rams game isn't on the schedule yet, so the cards can't open. Try again after the pick'em polls go up.");
      g = { id: next.id, name: next.name, kick: next.kick }; this.meta("bingoGame", JSON.stringify(g));
    }
    if (g) g.ends = tuesday6(g.kick);
    return g;
  }
  async bingoPool(g) {
    // Player squares = every prop bet for this game, both teams: Sleeper's live projections, the same lines /bet uses,
    // plus any bets already posted on the game. Saved once the first card is drawn, so every card shares one pool.
    // Squares mods added with /bingo-add sit on top of the saved pool.
    const saved = this.meta("bingoPool2:" + g.id), custom = this.bingoCustom(g.id);
    if (saved) return [...JSON.parse(saved), ...custom];
    let players = [];
    try {
      const { proj } = await this.sleeper();
      const opp = proj.find((p) => p.team === "LAR")?.opponent;
      const posted = this.all("SELECT player, stat, line FROM props WHERE event_id=?", g.id);
      players = propSquares(proj.filter((p) => p.team === "LAR" || (opp && p.team === opp)), posted);
    } catch (e) { console.log("bingo sleeper", e); }
    const pool = [...COMMON.map((c) => ({ id: c.id, label: c.label })), ...players];
    if (players.length) this.meta("bingoPool2:" + g.id, JSON.stringify(pool));   // without Sleeper, try again next time
    return [...pool, ...custom];
  }
  // ---------- mod squares (/bingo-add, /bingo-mark): Rams card only, this game week only ----------
  // ESPN can't judge these, so the live checker never touches them. A mod's mark follows the same rules as any
  // other: it counts after CONFIRM_MS, which is also the window to undo a wrong one before it pays.
  bingoCustom(gid) { return JSON.parse(this.meta("bingoCustom:" + gid) || "[]"); }
  async bingoAdd(text, by) {
    const g = await this.bingoGame();
    if (!g) return { error: "No Rams game on the schedule." };
    if (Date.now() >= g.kick) return { error: "This week's Rams cards locked at kickoff. Add squares for the next game after Tuesday 6 AM PT." };
    const label = String(text ?? "").replace(/[\u0000-\u001f<>"`]/g, "").replace(/konata(\s+mump?field)?|mump?field/gi, (m) => shown(m)).replace(/\s+/g, " ").trim();
    if (label.length < 3 || label.length > MAX_SQUARE) return { error: `A square needs 3 to ${MAX_SQUARE} characters.` };
    const list = this.bingoCustom(g.id), key = (s) => s.toLowerCase().replace(/[^a-z0-9+]/g, "");
    if (list.length >= MAX_CUSTOM) return { error: `That's the limit: ${MAX_CUSTOM} added squares a week.` };
    const taken = [...COMMON, ...JSON.parse(this.meta("bingoPool2:" + g.id) || "[]"), ...list].find((s) => key(s.label) === key(label));
    if (taken) return { error: `**${taken.label}** is already in this week's pool.` };
    list.push({ id: "c:" + (list.length + 1), label, custom: true, by });
    this.meta("bingoCustom:" + g.id, JSON.stringify(list));
    return { label, count: list.length, game: g };
  }
  /** This week's added squares and which are marked (for autocomplete). */
  async bingoCustomList() {
    const g = await this.bingoGame();
    if (!g) return [];
    const hits = JSON.parse(this.meta("bingoHits:" + g.id) || "{}");
    return this.bingoCustom(g.id).map((s) => ({ id: s.id, label: s.label, marked: !!hits[s.id] }));
  }
  async bingoMark(pick, undo) {
    const g = await this.bingoGame();
    if (!g) return { error: "No Rams game on the schedule." };
    const list = this.bingoCustom(g.id), want = String(pick ?? "").trim().toLowerCase();
    if (!list.length) return { error: "Nobody has added a square this week. Use **/bingo-add** before kickoff." };
    const sq = list.find((s) => s.id === want) || list.find((s) => s.label.toLowerCase() === want);
    if (!sq) return { error: "Pick one of this week's added squares from the list." };
    if (Date.now() < g.kick) return { error: "Marking opens at kickoff, when the cards lock." };   // else people could re-roll into it
    const hits = JSON.parse(this.meta("bingoHits:" + g.id) || "{}");
    if (undo ? !hits[sq.id] : hits[sq.id]) return { error: `**${sq.label}** ${undo ? "isn't marked" : "is already marked"}.` };
    const cards = this.all("SELECT card FROM bingo WHERE event_id=?", g.id).filter((r) => JSON.parse(r.card).includes(sq.id)).length;
    if (undo) {
      const late = Date.now() - hits[sq.id] >= CONFIRM_MS;
      delete hits[sq.id];
      this.sql.exec("DELETE FROM meta WHERE k=?", "bingoLocked:" + g.id + ":" + sq.id);
      this.meta("bingoHits:" + g.id, JSON.stringify(hits));
      return { label: sq.label, cards, late };
    }
    hits[sq.id] = Date.now();
    this.meta("bingoHits:" + g.id, JSON.stringify(hits));
    this.meta("bingoDue:" + g.id, hits[sq.id] + CONFIRM_MS);   // pay out then, even if the game is already final
    return { label: sq.label, cards };
  }
  // Rest of NFL card: prop squares only, every other game in the Rams' game week. Locks at the first of those kickoffs.
  async bingoPoolNfl(g) {
    const key = "bingoPoolNfl2:" + g.id, saved = this.meta(key);
    if (saved) return JSON.parse(saved);
    let pool = [], kick = null;
    this.feedError = "";
    try {
      const { proj, gameOf, events } = await this.sleeper();
      if (!events) this.feedError = "no games found for this week";
      const byEvent = {};
      for (const p of proj) {
        const ev = gameOf(p.team);
        if (!ev || ev.id === g.id || ev.kick >= g.ends || ev.kick < g.ends - 8 * 86400_000) continue;
        (byEvent[ev.id] ||= { ev, players: [] }).players.push(p);
      }
      for (const { ev, players } of Object.values(byEvent)) {
        const posted = this.all("SELECT player, stat, line FROM props WHERE event_id=?", ev.id);
        for (const sq of propSquares(players, posted)) {
          const team = players.find((p) => sq.player === p.player.first_name + " " + p.player.last_name)?.team;
          pool.push({ ...sq, label: sq.label + (team ? " (" + team + ")" : ""), event: ev.id, kick: ev.kick });
        }
        // "X wins" for both teams (both on one card means no blackout is possible; that's fine, it's for fun)
        for (const team of new Set(players.map((p) => p.team)))
          pool.push({ id: `w:${team}:${ev.id}`, label: `${team} wins (${team})`, win: ESPN_TEAM[team] || team, event: ev.id, kick: ev.kick });
        kick = Math.min(kick ?? ev.kick, ev.kick);
      }
    } catch (e) { console.log("bingo nfl sleeper", e); this.feedError = String(e.message || e); }
    const out = { pool, kick: kick ?? g.kick };
    if (pool.length >= 24) this.meta(key, JSON.stringify(out));
    return out;
  }
  drawCard(pool) {
    const ids = pool.map((s) => s.id);
    for (let i = ids.length - 1; i > 0; i--) { const j = rand(i + 1); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    const card = ids.slice(0, 24);
    card.splice(12, 0, "free");
    return card;
  }
  /** kind "rams" (game + prop squares for the Rams game) or "nfl" (prop squares from every other game that week) */
  async bingo(uid, name, op, kind = "rams") {
    const g = await this.bingoGame();
    if (!g) return { error: "No Rams game on the schedule." };
    const nfl = kind === "nfl";
    let pool, lockAt;
    if (nfl) { const p = await this.bingoPoolNfl(g); pool = p.pool; lockAt = p.kick; } else { pool = await this.bingoPool(g); lockAt = g.kick; }
    if (pool.length < 24) return { error: nfl ? "No other games with prop lines this week yet." : "Bingo squares aren't ready yet.", why: this.feedError, kind, game: g };
    const key = nfl ? "nfl:" + g.id : g.id;
    const locked = Date.now() >= lockAt;
    let row = uid && this.one("SELECT * FROM bingo WHERE user_id=? AND event_id=?", uid, key);
    const known = new Set(pool.map((s) => s.id));
    const stale = row && !locked && JSON.parse(row.card).some((id) => id !== "free" && !known.has(id));   // drawn from an older pool
    if (uid && (!row || stale || (op === "reroll" && !locked))) {
      const card = JSON.stringify(this.drawCard(pool));
      if (name) this.user(uid, name);
      const nm = name || this.one("SELECT name FROM users WHERE id=?", uid)?.name || "Ram";
      this.sql.exec("INSERT INTO bingo (user_id, event_id, name, card, rerolls, created) VALUES (?,?,?,?,0,?) ON CONFLICT(user_id, event_id) DO UPDATE SET card=excluded.card, rerolls=rerolls+1",
        uid, key, nm, card, Date.now());
      row = this.one("SELECT * FROM bingo WHERE user_id=? AND event_id=?", uid, key);
    }
    const hits = JSON.parse(this.meta("bingoHits:" + key) || "{}");
    const set = this.confirmedHits(key);
    const board = this.all("SELECT user_id, name, card FROM bingo WHERE event_id=?", key).map((r) => {
      const c = JSON.parse(r.card);
      return { id: r.user_id, name: shown(r.name), card: c, marked: c.filter((x) => x !== "free" && set.has(x)).length, bingos: bingos(c, set), paid: !!this.one("SELECT 1 AS x FROM ledger WHERE key=?", `bingo:${key}:${r.user_id}`) };
    }).sort((a, b) => b.bingos - a.bingos || b.marked - a.marked);
    const labels = Object.fromEntries(pool.map((s) => [s.id, s.label]));
    const used = new Set(board.flatMap((b) => b.card));   // labels for every card on the board, so anyone's card can be shown
    return { kind, game: g, lockAt, locked, confirmMs: CONFIRM_MS, now: Date.now(), crates: BINGO_CRATES, blackout: BLACKOUT_CRATES, state: this.meta("bingoState:" + key) || "pre", pool: pool.length, hits,
      labels: Object.fromEntries([...used].filter((id) => labels[id]).map((id) => [id, labels[id]])),
      card: row ? JSON.parse(row.card).map((id) => ({ id, label: id === "free" ? "FREE" : labels[id] || id, team: (String(labels[id] || "").match(/\(([A-Z]{2,3})\)$/) || [])[1] })) : null, rerolls: row?.rerolls || 0, board };
  }
  /** First bingo and a blackout on each card pay out once. */
  payBingos(key, name) {
    const set = this.confirmedHits(key);   // only marks that have held up for 5 minutes pay
    for (const r of this.all("SELECT user_id, card FROM bingo WHERE event_id=?", key)) {
      const card = JSON.parse(r.card);
      if (bingos(card, set) && this.pay(`bingo:${key}:${r.user_id}`, r.user_id, 0, `Bingo! ${name} - ${BINGO_CRATES} crates`))
        this.sql.exec("UPDATE users SET crates = crates + ? WHERE id=?", BINGO_CRATES, r.user_id);
      if (card.every((id) => id === "free" || set.has(id)) && this.pay(`blackout:${key}:${r.user_id}`, r.user_id, 0, `BLACKOUT! ${name} - ${BLACKOUT_CRATES} crates total`))
        this.sql.exec("UPDATE users SET crates = crates + ? WHERE id=?", BLACKOUT_CRATES - BINGO_CRATES, r.user_id);   // tops the bingo's 5 up to 10
    }
  }
  /**
   * Every check recomputes from the full game feed. A square that is no longer true (a double-counted play,
   * a reversed call) loses its mark. Marks only count toward bingos and payouts after CONFIRM_MS of staying true.
   * scope: the square ids this feed is allowed to judge (other games' squares on the NFL card are left alone).
   */
  markHits(key, ids, scope) {
    const old = JSON.parse(this.meta("bingoHits:" + key) || "{}"), now = Date.now(), on = new Set(ids);
    const removed = [];
    for (const id of Object.keys(old)) if ((!scope || scope.has(id)) && !on.has(id) && !this.meta("bingoLocked:" + key + ":" + id)) { delete old[id]; removed.push(id); }
    for (const id of ids) old[id] ??= now;
    for (const [id, ts] of Object.entries(old))   // confirmed: stays marked. Written once, not every tick.
      if (now - ts >= CONFIRM_MS && !this.meta("bingoLocked:" + key + ":" + id)) this.meta("bingoLocked:" + key + ":" + id, ts);
    if (removed.length) console.log("bingo unmarked", key, removed.join(","));
    this.meta("bingoHits:" + key, JSON.stringify(old));
  }
  confirmedHits(key) {
    const now = Date.now();
    return new Set(Object.entries(JSON.parse(this.meta("bingoHits:" + key) || "{}")).filter(([, ts]) => now - ts >= CONFIRM_MS).map(([id]) => id));
  }
  async bingoExplain(eventId) {
    const res = await fetch(`${ESPN}/summary?event=${eventId}`, { cf: { cacheTtl: 15 } });
    return explain(await res.json());
  }
  /**
   * Final settle, once per card set: when every game a card set covers is final, re-check it against the final
   * box scores, count every true square right away (no 5-minute wait), keep mod marks, and pay any unpaid bingo.
   * The ledger keys keep each card to one payout. Covers card sets dealt in the last 14 days; checks every 10 minutes.
   */
  async bingoSettle() {
    // Free tier allows 50 subrequests per run and the tick uses some, so look up at most 10 games per run and
    // save each final game's hits; the next run picks up where this one stopped.
    if (Date.now() - Number(this.meta("bingoSettleAt") || 0) < Number(this.meta("bingoSettleWait") || 10 * 60_000)) return;
    let budget = 10;
    this.meta("bingoSettleWait", 10 * 60_000);
    this.meta("bingoSettleAt", Date.now());
    const log = JSON.parse(this.meta("bingoSettleLog") || "{}");
    const skips = {};
    const sets = this.all("SELECT event_id AS k, COUNT(*) AS n FROM bingo WHERE created > ? GROUP BY event_id", Date.now() - 14 * 86400_000);
    for (const { k: key, n } of sets) {
      if (this.meta("bingoSettled:" + key)) continue;
      const nfl = key.startsWith("nfl:"), gid = nfl ? key.slice(4) : key;
      const summary = async (ev) => { budget--; const r = await fetch(`${ESPN}/summary?event=${ev}`, { cf: { cacheTtl: 60 } }); if (!r.ok) throw new Error(`ESPN ${r.status} for game ${ev}`); return r.json(); };
      if (budget <= 0) { this.meta("bingoSettleWait", 60_000); break; }   // more to do: come back in a minute
      let hits = [], name;
      if (!nfl) {
        const pool = JSON.parse(this.meta("bingoPool2:" + gid) || "[]");
        const sum = await summary(gid), st = sum.header?.competitions?.[0]?.status?.type?.state;
        if (st !== "post") { skips[key] = `game state ${st || "missing"}`; continue; }
        hits = hitsFor(sum, pool).hits;
        name = sum.header?.competitions?.[0]?.competitors?.map((c) => c.team?.abbreviation).reverse().join(" @ ") || gid;
      } else {
        const { pool = [] } = JSON.parse(this.meta("bingoPoolNfl2:" + gid) || "{}"), byEvent = {};
        for (const s of pool) (byEvent[s.event] ||= []).push(s);
        let done = true;
        for (const [ev, squares] of Object.entries(byEvent)) {
          const kept = this.meta("bingoSettleEv:" + key + ":" + ev);
          if (kept) { hits.push(...JSON.parse(kept)); continue; }
          if (budget <= 0) { done = false; this.meta("bingoSettleWait", 60_000); break; }
          const r = playerHits(await summary(ev), squares);
          if (r.state !== "post") { done = false; break; }
          this.meta("bingoSettleEv:" + key + ":" + ev, JSON.stringify(r.hits));
          hits.push(...r.hits);
        }
        if (!done) { skips[key] = "games not all final yet"; continue; }
        name = "Rest of NFL bingo";
      }
      const old = JSON.parse(this.meta("bingoHits:" + key) || "{}"), at = Date.now() - CONFIRM_MS, before = Object.keys(old).length;
      for (const id of Object.keys(old)) if (!hits.includes(id) && !id.startsWith("c:") && !this.meta("bingoLocked:" + key + ":" + id)) delete old[id];
      for (const id of hits) old[id] = Math.min(old[id] ?? at, at);
      for (const id of Object.keys(old)) old[id] = Math.min(old[id], at);   // the game is over: every mark counts now
      this.meta("bingoHits:" + key, JSON.stringify(old));
      const paid = () => this.one("SELECT COUNT(*) AS c FROM ledger WHERE key LIKE ? OR key LIKE ?", `bingo:${key}:%`, `blackout:${key}:%`).c;
      const p0 = paid();
      this.payBingos(key, name);
      log[key] = { name, cards: n, marks: `${before} -> ${Object.keys(old).length}`, newPayouts: paid() - p0, payouts: paid(), at: Date.now() };
      this.meta("bingoSettled:" + key, 1);
    }
    this.meta("bingoSettleLog", JSON.stringify(log));
    this.meta("bingoSettleSkips", JSON.stringify({ at: Date.now(), sets: sets.map((x) => x.k + " (" + x.n + ")"), skips }));
    this.meta("bingoSettleErr", "");
  }
  bingoSettleReport() { return { log: JSON.parse(this.meta("bingoSettleLog") || "{}"), lastRun: Number(this.meta("bingoSettleAt") || 0), error: this.meta("bingoSettleErr") || null, last: JSON.parse(this.meta("bingoSettleSkips") || "null"),
    bingoGame: JSON.parse(this.meta("bingoGame") || "null"), all: this.all("SELECT event_id AS k, COUNT(*) AS n, MIN(created) AS first FROM bingo GROUP BY event_id ORDER BY first DESC LIMIT 6") }; }
  /** Mark squares from live games. Runs every minute; each game is checked from kickoff until it's final. */
  async bingoUpdate() {
    const g = JSON.parse(this.meta("bingoGame") || "null");
    if (!g) return;
    // A mod's mark finished its 5 minutes: pay any bingo it made (the checks below stop once the game is final)
    const due = Number(this.meta("bingoDue:" + g.id) || 0);
    if (due && Date.now() >= due) { this.payBingos(g.id, g.name); this.meta("bingoDue:" + g.id, 0); }
    // Rams card
    if (Date.now() >= g.kick - 5 * 60_000 && this.meta("bingoState:" + g.id) !== "post" && this.one("SELECT 1 AS x FROM bingo WHERE event_id=? LIMIT 1", g.id)) {
      const res = await fetch(`${ESPN}/summary?event=${g.id}`, { cf: { cacheTtl: 30 } });
      if (res.ok) {
        const pool = (await this.bingoPool(g)).filter((s) => !s.custom);   // mods mark the squares they added
        const { hits, state } = hitsFor(await res.json(), pool);
        this.markHits(g.id, hits, new Set(pool.map((s) => s.id)));
        if (state) this.meta("bingoState:" + g.id, state);
        this.payBingos(g.id, g.name);
      }
    }
    // Rest of NFL card: one box score per game that has started and isn't final yet
    const key = "nfl:" + g.id, saved = this.meta("bingoPoolNfl2:" + g.id);
    if (!saved || !this.one("SELECT 1 AS x FROM bingo WHERE event_id=? LIMIT 1", key)) return;
    const { pool } = JSON.parse(saved), byEvent = {};
    for (const s of pool) (byEvent[s.event] ||= []).push(s);
    let changed = false;
    for (const [ev, squares] of Object.entries(byEvent)) {
      if (Date.now() < squares[0].kick - 5 * 60_000 || this.meta("bingoState:" + ev) === "post") continue;
      const res = await fetch(`${ESPN}/summary?event=${ev}`, { cf: { cacheTtl: 30 } });
      if (!res.ok) continue;
      const { hits, state } = playerHits(await res.json(), squares);
      this.markHits(key, hits, new Set(squares.map((s) => s.id))); changed = true;
      if (state) this.meta("bingoState:" + ev, state);
    }
    if (changed) this.payBingos(key, "Rest of NFL bingo");
  }

  // ---------- Playoff bracket ----------
  // The field comes from ESPN (cached here a minute). Scores are worked out on read; only payouts write.
  // Until the real field is set, each bracket plays on the field its own regular-season picks produce.
  async bracketField(season = seasonOf()) {
    if (this._bf?.season === season && Date.now() - this._bf.at < 60_000) return this._bf.f;
    const f = await fetchField(season);
    this._bf = { season, at: Date.now(), f };
    return f;
  }
  async bracketSeason(season) {
    if (this._bs?.season === season && Date.now() - this._bs.at < 600_000) return this._bs.games;
    const games = await fetchSeason(season);
    this._bs = { season, at: Date.now(), games };
    return games;
  }
  /** A stored bracket on the field it plays on: { field, picks, games, pred }. */
  seat(f, r) {
    const pred = r.pred ? JSON.parse(r.pred) : null, field = fieldFor(f, pred);
    const picks = cleanPicks(field, JSON.parse(r.picks || "{}"));
    return { field, pred, picks, games: r.games ? JSON.parse(r.games) : {}, scores: cleanScores(field, picks, r.scores ? JSON.parse(r.scores) : {}) };
  }
  async bracketView(uid) {
    const f = await this.bracketField(), season = f.season, locked = !!f.lock && Date.now() >= f.lock;
    const rows = this.all("SELECT b.*, b.name AS name_b, u.name AS name FROM brackets b LEFT JOIN users u ON u.id = b.user_id WHERE b.season=?", season);
    const scored = rows.map((r) => { const b = this.seat(f, r); return { ...r, ...b, earned: sumAwards(awards(f, b.picks, r.tiebreak, b.pred, b.scores)) }; });
    const board = locked ? scored.map((r) => ({ name: shown(r.name), n: r.n, ruts: r.earned.ruts })).sort((a, b) => b.ruts - a.ruts).slice(0, 15) : [];
    const mine = scored.filter((r) => r.user_id === uid).sort((a, b) => a.n - b.n)
      .map((r) => ({ n: r.n, name: r.name_b || null, picks: r.picks, games: r.games, scores: r.scores, tiebreak: r.tiebreak, earned: locked ? r.earned : null }));
    const u = uid && this.one("SELECT points FROM users WHERE id=?", uid);
    const sched = await this.bracketSeason(season);
    const predictor = f.final ? null : { divs: DIVS, games: sched };
    return { field: f, predictor, rates: teamRates(sched), locked, me: uid, brackets: mine, board, points: u?.points ?? null, cost: BRACKET_COST, max: MAX_BRACKETS };
  }
  /** Everyone's brackets for the site, picks and all. RUTS earned count once the playoffs start. */
  async bracketsPublic() {
    const f = await this.bracketField(), locked = !!f.lock && Date.now() >= f.lock;
    const list = this.all("SELECT b.*, b.name AS name_b, u.name AS name FROM brackets b LEFT JOIN users u ON u.id = b.user_id WHERE b.season=?", f.season).map((r) => {
      const { picks, pred, scores } = this.seat(f, r), e = locked ? sumAwards(awards(f, picks, r.tiebreak, pred, scores)) : null;
      return { uid: r.user_id, name: shown(r.name) || "Ram", n: r.n, bname: r.name_b || null, picks: Object.keys(picks).length, champ: picks.sb ? f.names[picks.sb] || picks.sb : null,
        ...(locked ? { ruts: e.ruts, crates: e.crates, crown: e.crown } : {}) };
    }).sort((a, b) => locked ? b.ruts - a.ruts || a.name.localeCompare(b.name) : a.name.localeCompare(b.name) || a.n - b.n);
    return { season: f.season, ready: f.ready, final: f.final, lock: f.lock, locked, list };
  }
  /** What a share card needs: one saved bracket (or the real results with uid "results"). */
  async bracketCard(uid, n) {
    const f = await this.bracketField();
    if (uid === "results") return { f, picks: actualPicks(f), title: "The real bracket", sub: `${f.season} NFL playoffs` };
    const r = this.one("SELECT b.*, b.name AS name_b, u.name AS name FROM brackets b LEFT JOIN users u ON u.id = b.user_id WHERE b.season=? AND b.user_id=? AND b.n=?", f.season, uid, Number(n));
    if (!r) return null;
    const b = this.seat(f, r), e = sumAwards(awards(f, b.picks, r.tiebreak, b.pred, b.scores));
    return { f: b.field, picks: b.picks, scores: b.scores, tiebreak: r.tiebreak, title: "Road to SoFi", sub: `${shown(r.name) || "Ram"}'s ${r.name_b ? `"${r.name_b}"` : `bracket #${r.n}`}${e.ruts ? ` - ${e.ruts} RUTS earned` : ""}` };
  }
  /** The share card for picks that aren't saved yet (See bracket). */
  async bracketPreview(uid, n, picks, tiebreak, games, scores, bname) {
    const f = await this.bracketField();
    let field = f;
    if (!f.final) { const sched = await this.bracketSeason(f.season); field = fieldFor(f, computeSeeds(DIVS, sched, cleanGames(sched, games || {})).seeds); }
    const name = shown(this.one("SELECT name FROM users WHERE id=?", uid)?.name) || "Your";
    const P = cleanPicks(field, picks || {});
    return { svg: bracketSVG(field, P, { sub: `${name}'s ${cleanName(bname) ? `"${cleanName(bname)}"` : `bracket #${Math.floor(Number(n)) || 1}`}`, tiebreak: tiebreak ?? null, scores: cleanScores(field, P, scores || {}) }) };
  }
  /** Save bracket n. Bracket 1 is free; starting each one after it costs BRACKET_COST RUTS. */
  async saveBracket(uid, name, n, picks, tiebreak, games, scores, bname) {
    const f = await this.bracketField(), season = f.season;
    if (!f.ready) return { error: "Brackets aren't open yet." };
    if (f.lock && Date.now() >= f.lock) return { error: "Brackets are locked. The playoffs have started." };
    n = Math.floor(Number(n));
    const have = this.all("SELECT n FROM brackets WHERE season=? AND user_id=?", season, uid).map((r) => r.n);
    if (!have.includes(n)) {
      if (n > MAX_BRACKETS) return { error: `You can have up to ${MAX_BRACKETS} brackets.` };
      if (n !== have.length + 1) return { error: `Start bracket ${have.length + 1} first.` };
      const u = this.user(uid, name);
      if (n > 1) {
        if (u.points < BRACKET_COST) return { error: `A new bracket costs ${BRACKET_COST} RUTS. You have ${u.points}.` };
        this.pay(`bracketbuy:${season}:${uid}:${n}`, uid, -BRACKET_COST, `Playoff bracket #${n}`);
      }
    }
    // Before the real field: the predicted seeds come from the season's results plus these game picks.
    let gp = null, pred = null, field = f;
    if (!f.final) {
      const sched = await this.bracketSeason(season);
      gp = cleanGames(sched, games || {});
      pred = computeSeeds(DIVS, sched, gp).seeds;
      field = fieldFor(f, pred);
    }
    const tb = tiebreak == null || tiebreak === "" ? null : Math.max(0, Math.min(200, Math.floor(Number(tiebreak)) || 0));
    const keep = this.one("SELECT games, pred FROM brackets WHERE season=? AND user_id=? AND n=?", season, uid, n);   // after the real field is set, the prediction stays as it was
    const P = cleanPicks(field, picks || {});
    const row = [JSON.stringify(P), tb, gp ? JSON.stringify(gp) : keep?.games ?? null, pred ? JSON.stringify(pred) : keep?.pred ?? null, JSON.stringify(cleanScores(field, P, scores || {})), cleanName(bname)];
    // Free tier counts every row written: a submit that changes nothing writes nothing.
    const old = this.one("SELECT picks, tiebreak, games, pred, scores, name FROM brackets WHERE season=? AND user_id=? AND n=?", season, uid, n);
    if (!old || JSON.stringify([old.picks, old.tiebreak, old.games, old.pred, old.scores, old.name]) !== JSON.stringify(row))
      this.sql.exec("INSERT INTO brackets (season,user_id,n,picks,tiebreak,games,pred,scores,name,updated) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(season,user_id,n) DO UPDATE SET picks=excluded.picks, tiebreak=excluded.tiebreak, games=excluded.games, pred=excluded.pred, scores=excluded.scores, name=excluded.name, updated=excluded.updated",
        season, uid, n, ...row, Date.now());
    return this.bracketView(uid);
  }
  /** Pay every award once: when the real field is set (seed calls), then each time a playoff game goes final. */
  async bracketSettle() {
    const season = seasonOf();
    if (!this.one("SELECT 1 AS x FROM brackets WHERE season=? LIMIT 1", season)) return;
    const f = await this.bracketField(season);
    if (!f.final) return;
    const mark = "F:" + f.games.filter((g) => g.state === "post").map((g) => g.id).sort().join(",");
    if (this.meta(`bracketFinals:${season}`) === mark) return;
    for (const r of this.all("SELECT * FROM brackets WHERE season=?", season)) {
      const b = this.seat(f, r);
      for (const a of awards(f, b.picks, r.tiebreak, b.pred, b.scores)) this.grant(`bracket:${season}:${r.user_id}:${r.n}:${a.k}`, r.user_id, a, `Bracket #${r.n}: ${a.why}`);
    }
    this.meta(`bracketFinals:${season}`, mark);
  }
  /** One payout: RUTS through the ledger (pays once per key), then its crates and item. */
  grant(key, uid, { ruts = 0, crates = {}, item = null }, reason) {
    const parts = Object.entries(crates).map(([t, n]) => `${n} ${RARITY[t]?.label || t}`);
    if (!this.pay(key, uid, ruts, reason + (ruts ? ` - ${ruts} RUTS` : "") + (parts.length ? `, ${parts.join(" + ")} crate${parts.length > 1 || Object.values(crates)[0] > 1 ? "s" : ""}` : "") + (item ? `, ${ITEMS[item]?.name}` : ""))) return false;
    const plain = crates.common || 0, held = JSON.parse(this.one("SELECT tiers FROM users WHERE id=?", uid)?.tiers || "{}");
    for (const [t, n] of Object.entries(crates)) if (t !== "common") held[t] = (held[t] || 0) + n;
    this.sql.exec("UPDATE users SET crates = crates + ?, tiers = ? WHERE id=?", plain, JSON.stringify(held), uid);
    if (item && ITEMS[item]) this.sql.exec("INSERT INTO items (user_id,item_id,ts) VALUES (?,?,?) ON CONFLICT DO NOTHING", uid, item, Date.now());
    return true;
  }

  // ---------- read models ----------
  wallet(uid, name) {
    const u = this.user(uid, name);
    const recent = this.all("SELECT delta, reason FROM ledger WHERE user_id=? ORDER BY ts DESC LIMIT 6", uid);
    const rank = this.one("SELECT COUNT(*) AS n FROM users WHERE points > ?", u.points).n + 1;
    return { user: u, recent, rank, items: this.owned(uid).size };
  }
  locker(uid) {
    const u = this.one("SELECT * FROM users WHERE id=?", uid) || this.user(uid);
    const history = this.all("SELECT delta, reason, ts FROM ledger WHERE user_id=? ORDER BY ts DESC LIMIT 25", uid);
    const got = this.all("SELECT item_id, ts FROM items WHERE user_id=? ORDER BY ts", uid).map((r) => ({ id: r.item_id, ts: r.ts }));
    return { name: u.name, points: u.points, crates: u.crates, tiers: JSON.parse(u.tiers || "{}"), opened: u.opened, look: JSON.parse(u.look), items: this.inventory(uid), history, got };
  }
  /** Open bets, plus anything settled in the last week, with who's in. */
  bets() {
    const rows = this.all("SELECT * FROM props WHERE status='open' OR created > ? ORDER BY (status='open') DESC, closes ASC LIMIT 40", Date.now() - 7 * 86400_000);
    return rows.map((p) => ({ id: p.id, player: shown(p.player), stat: p.stat, label: STATS[p.stat]?.[2] || p.stat, line: p.line, game: p.game,
      closes: p.closes, status: p.status, value: p.value,
      users: this.all("SELECT e.user_id AS id, u.name, COALESCE(e.side,'yes') AS side, COALESCE(e.units,1) AS units FROM entries e LEFT JOIN users u ON u.id = e.user_id WHERE e.prop_id=? ORDER BY e.ts", p.id) }))
      .filter((b) => b.status !== "cancelled" || b.users.length);   // empty cancelled bets are just clutter
  }
  herd() { return this.all("SELECT id, name, points FROM users"); }
  /** Recent crate payouts (bet wins, bingos) with names, for checking that winners got paid. */
  payouts() {
    return this.all("SELECT l.key, l.reason, l.ts, u.name, u.crates FROM ledger l LEFT JOIN users u ON u.id = l.user_id WHERE l.key LIKE 'propwin:%' OR l.key LIKE 'bingo:%' OR l.key LIKE 'blackout:%' OR l.key LIKE 'refund:%' ORDER BY l.ts DESC LIMIT 80")
      .map((r) => ({ ...r, name: shown(r.name) }));
  }
  leaders() { return this.all("SELECT id, name, points FROM users ORDER BY points DESC LIMIT 10"); }
  inventory(uid) {
    return this.all("SELECT item_id FROM items WHERE user_id=? ORDER BY ts", uid).map((r) => pub(ITEMS[r.item_id])).filter(Boolean);
  }
  propById(id) { return this.one("SELECT * FROM props WHERE id=?", id); }
  openProps() { return this.all("SELECT * FROM props WHERE status='open' ORDER BY id DESC LIMIT 10"); }
}

function splitCSV(line) {
  const out = []; let f = "", q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '"' && line[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; }
    else if (c === '"') q = true; else if (c === ",") { out.push(f); f = ""; } else f += c;
  }
  out.push(f);
  return out;
}

function expiredFight(f) {
  return { content: "", embeds: [{ title: "🐏  Fight called off", color: 0x6b7280, description: `<@${f.a}> vs <@${f.b}>\nNobody showed up. RUTS returned.` }],
    components: [], allowed_mentions: { parse: [] } };
}

export function propMessage(p, count = {}) {
  const stat = STATS[p.stat][2];
  const c = typeof count === "number" ? { yes: count, no: 0 } : { yes: count.yes || 0, no: count.no || 0 };
  p = { ...p, player: shown(p.player) };
  const ts = Math.floor(p.closes / 1000);
  const plural = (n) => `${n} winner${n === 1 ? "" : "s"}`;
  const yn = p.stat === "custom";
  const result = yn && (p.status === "hit" || p.status === "miss") ? `\n\n${p.status === "hit" ? "✅ **YES**" : "❌ **NO**"}. ${plural(p.status === "hit" ? c.yes : c.no)} got a crate.`
    : p.status === "hit" ? `\n\n✅ **HIT** - ${p.value} ${stat}. ${plural(c.yes)} on the FOR side got a crate.`
    : p.status === "miss" ? `\n\n❌ **MISSED** - finished with ${p.value} ${stat}. ${plural(c.no)} on the AGAINST side got a crate.`
    : p.status === "cancelled" ? "\n\n🚫 **Cancelled** - entries refunded." : "";
  const open = p.status === "open";
  return {
    embeds: [{
      title: yn ? `🎲 Bet #${p.id}: ${p.player}` : `🎲 Bet #${p.id}: ${p.player} gets ${p.line}+ ${stat}`,
      description: `${p.game}\nPick a side: **${PROP_COST} RUTS**  •  Right side wins **a crate**\n${open ? `Closes <t:${ts}:R>` : ""}${result}`,
      color: p.status === "hit" ? 0x22c55e : p.status === "miss" ? 0xef4444 : GOLD,
      footer: { text: `${c.yes} for  •  ${c.no} against` },
    }],
    components: open ? [{ type: 1, components: [
      { type: 2, style: 3, custom_id: `prop:${p.id}`, label: `${yn ? "Yes" : "It hits"} (${PROP_COST})`, emoji: { name: "✅" } },
      { type: 2, style: 4, custom_id: `propno:${p.id}`, label: `${yn ? "No" : "It misses"} (${PROP_COST})`, emoji: { name: "❌" } }] }] : [],
    allowed_mentions: { parse: [] },
  };
}

export { shown };
export { SITE, rarityLine, SLOTS, SLOT_NAMES, BODY_TYPES };
