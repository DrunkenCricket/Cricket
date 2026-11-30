// Playoff bracket: the field from ESPN, each bracket's predicted matchups (with reseeding), and what it has earned.
// Pure functions; the Durable Object (game.js) stores brackets and pays the awards once each.

import { DIVS, computeSeeds } from "./seeding.js";
export { DIVS, computeSeeds };

export const BRACKET_COST = 50, MAX_BRACKETS = 5, PICK_RUTS = 40, PERFECT_RUTS = 50, TOTAL_RUTS = 100, SEED_RUTS = 30, SCORE_RUTS = 50, SWAP_RUTS = 20;
export const CROWN = "head_crown_2026";
const ESPN = "https://site.api.espn.com/apis";
const WEEKS = [1, 2, 3, 5];                       // Wild Card, Divisional, Conference, Super Bowl (4 is the Pro Bowl)
const ROUND = ["w", "d", "c"];
// What a correct pick pays, by round. A correct conference pick is also a correct Super Bowl team.
const PAY = {
  w: { ruts: PICK_RUTS, crates: { common: 1 }, why: "Wild Card pick" },
  d: { ruts: PICK_RUTS, crates: { rare: 2 }, why: "Divisional pick" },
  c: { ruts: PICK_RUTS, crates: { epic: 2, legendary: 2 }, why: "Conference pick, Super Bowl team" },
  sb: { ruts: PICK_RUTS, crates: { mythic: 1 }, item: CROWN, why: "Super Bowl champion" },
};

/** NFL season a playoff belongs to: the January games count for the season that started the September before. */
export const seasonOf = (d = new Date()) => d.getUTCMonth() < 6 ? d.getUTCFullYear() - 1 : d.getUTCFullYear();

export async function fetchField(season) {
  const get = (u) => fetch(u, { cf: { cacheTtl: 60, cacheEverything: true } }).then((r) => r.ok ? r.json() : null).catch(() => null);
  const [st, ...boards] = await Promise.all([
    get(`${ESPN}/v2/sports/football/nfl/standings?season=${season}&seasontype=2`),
    ...WEEKS.map((w) => get(`${ESPN}/site/v2/sports/football/nfl/scoreboard?seasontype=3&week=${w}&dates=${season}`)),
  ]);
  const seeds = { A: {}, N: {} }, conf = {}, names = {};
  (st?.children || []).forEach((ch, i) => {
    const c = /National/.test(ch.name) ? "N" : /American/.test(ch.name) ? "A" : i === 0 ? "A" : "N";
    for (const e of ch.standings?.entries || []) {
      const seed = Math.round(e.stats?.find((s) => s.name === "playoffSeed")?.value || 0), t = e.team?.abbreviation;
      if (t) names[t] = e.team.shortDisplayName || e.team.name || t;
      if (t && seed >= 1 && seed <= 7) { seeds[c][seed] = t; conf[t] = c; }
    }
  });
  const games = [];
  boards.forEach((b, r) => {
    for (const ev of b?.events || []) {
      const co = ev.competitions?.[0];
      const teams = (co?.competitors || []).map((x) => ({ t: x.team?.abbreviation, score: x.score != null && x.score !== "" ? Number(x.score) : null, win: !!x.winner, home: x.homeAway === "home" }));
      games.push({ id: ev.id, r, kick: Date.parse(ev.date), state: co?.status?.type?.state || "pre", detail: co?.status?.type?.shortDetail || "", teams });
    }
  });
  // Open as soon as both conferences have 7 seeds (ESPN projects them all season). The field is final once
  // every Wild Card game has its real teams; brackets lock at the first of those kickoffs.
  const wc = games.filter((g) => g.r === 0);
  const ready = ["A", "N"].every((c) => [1, 2, 3, 4, 5, 6, 7].every((s) => seeds[c][s]));
  const final = ready && wc.length === 6 && wc.every((g) => g.teams.length === 2 && g.teams.every((x) => conf[x.t]));
  const lock = final ? Math.min(...wc.map((g) => g.kick)) : null;
  return { season, seeds, conf, names, games, ready, final, lock };
}

/** Every regular-season game: [{id, wk, home, away, hs, as, state}] (for the predictor). */
export async function fetchSeason(season) {
  const get = (u) => fetch(u, { cf: { cacheTtl: 600, cacheEverything: true } }).then((r) => r.ok ? r.json() : null).catch(() => null);
  const weeks = await Promise.all(Array.from({ length: 18 }, (_, i) => get(`${ESPN}/site/v2/sports/football/nfl/scoreboard?seasontype=2&week=${i + 1}&dates=${season}`)));
  return weeks.flatMap((d, i) => (d?.events || []).map((ev) => {
    const co = ev.competitions?.[0], h = co?.competitors?.find((x) => x.homeAway === "home"), a = co?.competitors?.find((x) => x.homeAway === "away");
    return { id: ev.id, wk: i + 1, kick: Date.parse(ev.date), home: h?.team?.abbreviation, away: a?.team?.abbreviation, hs: Number(h?.score) || 0, as: Number(a?.score) || 0, state: co?.status?.type?.state || "pre" };
  })).filter((g) => g.home && g.away);
}
/** Points scored and allowed per game this season, for score estimates: {team: [for, against]}. */
export function teamRates(season) {
  const t = {};
  for (const g of season) {
    if (g.state !== "post") continue;
    for (const [me, pf, pa] of [[g.home, g.hs, g.as], [g.away, g.as, g.hs]]) { const r = (t[me] ||= [0, 0, 0]); r[0] += pf; r[1] += pa; r[2]++; }
  }
  return Object.fromEntries(Object.entries(t).map(([k, [pf, pa, n]]) => [k, [Math.round(pf / n * 10) / 10, Math.round(pa / n * 10) / 10]]));
}

/** The real field once it's set; before that, the field this bracket predicted. */
export function withSeeds(f, seeds) {
  const conf = {};
  for (const c of ["A", "N"]) for (const t of Object.values(seeds?.[c] || {})) conf[t] = c;
  return { ...f, seeds, conf };
}
export const fieldFor = (f, pred) => f.final || !pred ? f : withSeeds(f, pred);
/** Keep only picks for games not played yet, and only a team that's in that game. */
export function cleanGames(season, raw = {}) {
  const out = {};
  for (const g of season) if (g.state === "pre" && (raw[g.id] === g.home || raw[g.id] === g.away)) out[g.id] = raw[g.id];
  return out;
}

const seedOf = (f, t) => Number(Object.entries(f.seeds[f.conf[t]] || {}).find(([, v]) => v === t)?.[0] || 99);

/** The two teams in each slot of this bracket, from its own picks (the 1 seed hosts the lowest seed left). */
export function matchups(f, P = {}) {
  const out = {};
  for (const c of ["A", "N"]) {
    const s = f.seeds[c];
    [[2, 7], [3, 6], [4, 5]].forEach(([a, b], i) => (out[c + "w" + i] = [s[a], s[b]]));
    const w = [0, 1, 2].map((i) => P[c + "w" + i]);
    if (w.every(Boolean)) {
      const o = [...w].sort((a, b) => seedOf(f, a) - seedOf(f, b));
      out[c + "d0"] = [s[1], o[2]]; out[c + "d1"] = [o[0], o[1]];
    } else { out[c + "d0"] = [s[1], null]; out[c + "d1"] = [null, null]; }
    out[c + "c0"] = [P[c + "d0"] || null, P[c + "d1"] || null];
  }
  out.sb = [P.Ac0 || null, P.Nc0 || null];
  return out;
}

/** Re-seat picks on the current field, round by round. A pick follows its team, so a team that moves
 *  to another seed keeps its pick; a team that drops out of the field loses it (and what depended on it). */
export function cleanPicks(f, raw = {}) {
  const P = {};
  for (const r of ["w", "d", "c"]) for (const c of ["A", "N"]) {
    const want = new Set(Object.entries(raw).filter(([k]) => k[0] === c && k[1] === r).map(([, t]) => t));
    for (let i = 0; i < 3; i++) {
      const k = c + r + i, m = matchups(f, P)[k];
      if (!m || !m[0] || !m[1]) continue;
      const hit = m.filter((t) => want.has(t));
      if (hit.length === 1) P[k] = hit[0];
    }
  }
  const m = matchups(f, P).sb;
  if (raw.sb && m.includes(raw.sb)) P.sb = raw.sb;   // kept while its own conference path holds
  return P;
}

/** Predicted scores, keyed "round:team" (w, d, c, s) so they follow a team when seeds shift.
 *  Keeps only whole numbers 0-99 for teams in this bracket's matchups. */
export function cleanScores(f, P, raw = {}) {
  const out = {}, M = matchups(f, P);
  for (const [k, pair] of Object.entries(M)) {
    if (!pair[0] || !pair[1]) continue;
    const rk = k === "sb" ? "s" : k[1];
    for (const t of pair) { const v = Number(raw[rk + ":" + t]); if (raw[rk + ":" + t] !== "" && raw[rk + ":" + t] != null && Number.isInteger(v) && v >= 0 && v <= 99) out[rk + ":" + t] = v; }
  }
  return out;
}

/** Everything a bracket has earned so far: [{k, ruts, crates, item, why}], one entry per award key. */
export function awards(f, P = {}, tiebreak = null, pred = null, scores = {}) {
  const seedHits = [];
  // Predicted scores: the team's exact score pays SCORE_RUTS; the number its opponent scored instead pays SWAP_RUTS.
  for (const [key, guess] of Object.entries(scores || {})) {
    const r = "wdcs".indexOf(key[0]), t = key.slice(2), g = f.games.find((x) => x.r === r && x.state === "post" && x.teams.some((y) => y.t === t));
    if (!g) continue;
    const me = g.teams.find((y) => y.t === t), opp = g.teams.find((y) => y.t !== t), name = f.names[t] || t;
    if (me.score === guess) seedHits.push({ k: "score:" + key, ruts: SCORE_RUTS, crates: {}, why: `Called ${name} scoring ${guess}` });
    else if (opp && opp.score === guess) seedHits.push({ k: "score:" + key, ruts: SWAP_RUTS, crates: {}, why: `Right score, wrong team: ${guess} (${f.names[opp.t] || opp.t})` });
  }
  if (f.final && pred) for (const c of ["A", "N"]) for (let s = 1; s <= 7; s++)
    if (pred[c]?.[s] && pred[c][s] === f.seeds[c][s]) seedHits.push({ k: "seed:" + c + s, ruts: SEED_RUTS, crates: {}, why: `Called the ${c === "A" ? "AFC" : "NFC"} ${s} seed: ${f.names[pred[c][s]] || pred[c][s]}` });
  const won = WEEKS.map((_, r) => new Set(f.games.filter((g) => g.r === r && g.state === "post").flatMap((g) => g.teams.filter((x) => x.win).map((x) => x.t))));
  const met = WEEKS.map((_, r) => f.games.filter((g) => g.r === r && g.teams.length === 2 && g.teams.every((x) => x.t && f.conf[x.t])).map((g) => g.teams.map((x) => x.t).sort().join("|")));
  const M = matchups(f, P), out = [];
  for (const [k, team] of Object.entries(P)) {
    const r = k === "sb" ? 3 : ROUND.indexOf(k[1]);
    if (won[r].has(team)) out.push({ k: "pick:" + k, ...PAY[k === "sb" ? "sb" : k[1]], why: `${PAY[k === "sb" ? "sb" : k[1]].why}: ${f.names[team] || team}` });
  }
  for (const [k, pair] of Object.entries(M)) {
    const r = k === "sb" ? 3 : ROUND.indexOf(k[1]);
    if (r < 1 || !pair[0] || !pair[1]) continue;
    if (met[r].includes([...pair].sort().join("|"))) out.push({ k: "perfect:" + k, ruts: PERFECT_RUTS, crates: {}, why: `Called the matchup: ${f.names[pair[0]]} vs ${f.names[pair[1]]}` });
  }
  const sb = f.games.find((g) => g.r === 3 && g.state === "post");
  if (sb && tiebreak != null && sb.teams.reduce((s, x) => s + (x.score || 0), 0) === Number(tiebreak))
    out.push({ k: "total", ruts: TOTAL_RUTS, crates: {}, why: `Exact Super Bowl total: ${tiebreak}` });
  return seedHits.concat(out);
}

export const sumAwards = (list) => list.reduce((s, a) => {
  s.ruts += a.ruts;
  for (const [t, n] of Object.entries(a.crates || {})) s.crates[t] = (s.crates[t] || 0) + n;
  if (a.item) s.crown = true;
  return s;
}, { ruts: 0, crates: {}, crown: false });

export function bracketPage() {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Road to SoFi - Herd playoff bracket</title><meta name="robots" content="noindex">
<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Barlow:wght@400;500;600&display=swap" rel="stylesheet">
<style>:root{--bg:#0b1024;--card:#151d3b;--line:#26315f;--ink:#eef2ff;--dim:#9aa6c7;--gold:#ffc82c;--blue:#003594;--good:#2fbf71;--bad:#e5484d}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 Barlow,system-ui,sans-serif;min-height:100vh;display:flex;flex-direction:column}
button,input{font:inherit}button{cursor:pointer}:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
.cn{font-family:'Barlow Condensed',sans-serif}.w{max-width:1200px;margin:0 auto;padding:0 24px;width:100%}
header{border-bottom:1px solid var(--line)}header .w{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;padding-top:16px;padding-bottom:16px}
.chips{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.chip{height:40px;padding:0 14px;border-radius:8px;border:1px solid var(--line);background:none;color:var(--dim);font-weight:600}
.chip.on{background:var(--blue);border-color:var(--blue);color:var(--gold)}.chip.buy{border-color:var(--gold);color:var(--gold)}
.rounds{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:16px 0 24px}.rd{display:flex;flex-direction:column;gap:2px;align-items:flex-start;padding:12px 14px;border-radius:10px;border:1px solid var(--line);background:none;color:var(--dim);text-align:left}
.rd b{font:800 24px/1 'Barlow Condensed',sans-serif;color:inherit}.rd.on{border:2px solid var(--gold);background:var(--card);color:var(--ink)}
.confs{display:flex;flex-wrap:wrap;gap:24px}.conf{flex:1 1 420px;min-width:0;display:flex;flex-direction:column;gap:14px}.conf h2{margin:0;font:700 22px 'Barlow Condensed',sans-serif;color:var(--dim)}
.when{font-size:13px;color:var(--dim)}.m{border:1px solid var(--line);border-radius:10px;overflow:hidden}
.t{display:flex;align-items:center;gap:12px;width:100%;height:60px;padding:0 16px;border:none;background:var(--card);color:var(--ink);font:700 26px 'Barlow Condensed',sans-serif;text-align:left}
.tr{display:flex}.tr .t{flex:1;min-width:0}.tr+.tr{border-top:1px solid var(--line)}.t+.t{border-top:1px solid var(--line)}.t .s{font:500 13px Barlow,sans-serif;color:var(--dim);width:18px}.t .n{flex:1}.t .sc{font-size:24px}.t .tag{font:600 14px Barlow,sans-serif}
.t.pk{background:var(--blue);color:var(--gold)}.t.ok{background:#0f3b2b;color:var(--ink)}.t.ok .tag{color:var(--good)}.t.no{color:var(--bad)}.t.no .n{text-decoration:line-through}.t.tbd{background:#121a36;color:#4b5683;cursor:default}
.ps{width:64px;flex:none;border:none;border-left:1px solid var(--line);background:#0f1733;color:var(--gold);text-align:center;font:700 22px 'Barlow Condensed',sans-serif;padding:0}.ps::placeholder{color:#6f7ba3;font-weight:600}.ps:disabled{color:#3a4677}
.rs{font:500 13px Barlow,sans-serif;color:var(--dim)}.sbw{max-width:560px;margin:0 auto;display:flex;flex-direction:column;gap:14px}.sbw .m{border:2px solid var(--gold)}.sbw .t{height:72px;font-size:32px}
.tb{display:flex;align-items:center;justify-content:space-between;gap:12px;color:var(--dim)}.tb input{width:96px;height:48px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--ink);text-align:center;font:700 24px 'Barlow Condensed',sans-serif}
.note{margin:0;font-size:14px;color:var(--dim)}main{flex:1}
.earn{display:flex;flex-wrap:wrap;gap:10px;margin:22px 0}.earn span{padding:8px 12px;border-radius:8px;background:var(--card);border:1px solid var(--line);font-size:14px}
.board{margin:28px 0}.board h2{font:700 22px 'Barlow Condensed',sans-serif;margin:0 0 6px}.row{display:flex;gap:12px;align-items:center;height:44px;border-bottom:1px solid #1c2550}.row .p{width:24px;font:800 20px 'Barlow Condensed',sans-serif;color:var(--gold)}.row .nm{flex:1}
footer{border-top:1px solid var(--line);background:#0d1430;position:sticky;bottom:0}footer .w{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;padding-top:12px;padding-bottom:12px}
.big{font:700 22px 'Barlow Condensed',sans-serif}.btn{height:48px;padding:0 20px;border-radius:8px;border:1px solid var(--line);background:none;color:var(--ink);font-weight:600}.btn.go{background:var(--gold);border-color:var(--gold);color:var(--bg)}
.msg{padding:60px 0;text-align:center;color:var(--dim)}.err{color:var(--bad)}
.nmbox{display:flex;align-items:center;gap:12px;margin:20px 0 0;color:var(--dim);font-size:14px}.nmbox input{flex:0 1 320px;min-width:0;height:44px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--ink);padding:0 12px;font:700 20px 'Barlow Condensed',sans-serif}
.wks{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0}.season{display:flex;flex-wrap:wrap;gap:24px;align-items:flex-start}
.gms{flex:1 1 440px;min-width:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}.gms .t{height:50px;font-size:22px}.gms .t .s{width:auto;margin-left:auto}
.pic{flex:0 1 340px;min-width:260px;display:flex;flex-direction:column;gap:18px}.pic h2{margin:0 0 4px;font:700 20px 'Barlow Condensed',sans-serif;color:var(--dim)}
.ov{position:fixed;inset:0;background:rgba(5,9,24,.88);display:flex;align-items:center;justify-content:center;padding:16px;z-index:9}.ov[hidden]{display:none}
.ovc{width:100%;max-width:1400px;display:flex;flex-direction:column;gap:12px}.ovc svg{width:100%;height:auto;display:block;border-radius:10px}.ovb{display:flex;flex-wrap:wrap;gap:10px;justify-content:flex-end}
@media(max-width:640px){footer .note{display:none}footer .btn{flex:1}.rounds{grid-template-columns:repeat(2,minmax(0,1fr))}.t{font-size:22px;height:56px}}
</style></head><body>
<header><div class="w"><div style="display:flex;flex-direction:column;gap:2px"><a href="/#brackets" style="color:var(--dim);text-decoration:none;font-size:14px;font-weight:600">&larr; Rams Herd</a><div class="cn" style="font-weight:800;font-size:28px">Road to SoFi</div></div><div class="chips" id="chips"></div></div></header>
<div class="ov" id="ov" hidden><div class="ovc"><div id="ovsvg"></div><div class="ovb"><span class="note" id="ovmsg" style="margin-right:auto;align-self:center"></span><button class="btn" id="ovclose">Keep editing</button><button class="btn go" id="ovsubmit">Submit bracket</button></div></div></div>
<main><div class="w" id="app"><p class="msg">Loading the bracket...</p></div></main>
<footer id="foot" hidden><div class="w"><div style="flex:1 1 260px"><div class="big" id="count"></div><div class="note" id="sub"></div></div>
<a class="btn" id="share" target="_blank" style="display:inline-flex;align-items:center;text-decoration:none" hidden>Share card</a><button class="btn" id="see">See bracket</button><button class="btn" id="submit">Submit bracket</button><button class="btn" id="back">Back</button><button class="btn go" id="next">Next round</button></div></footer>
<script>
var __name=function(f){return f;};
const computeSeeds=${computeSeeds.toString()};
let T=new URLSearchParams(location.hash.slice(1)).get("t")||"";
try{if(T)localStorage.setItem("lr_t",T);else T=localStorage.getItem("lr_t")||"";}catch{}
const R=["Wild Card","Divisional","Conference","Super Bowl"],PTS=["1 crate","2 Rare crates","2 Epic + 2 Legendary","Mythic + Crown"],PER=[6,4,2,1];
let D=null,cur=1,round=0,P={},TB="",NM="",dirty=false,busy=false,msg="",SC={},GP={},SV=false,WK=0,FC=null,FK="";
const $=(i)=>document.getElementById(i),h=(s)=>String(s??"").replace(/[&<>"]/g,(c)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
const nm=(t)=>t?(D.field.names[t]||t):"TBD";
async function api(body){const r=await fetch("/api/bracket",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({t:T,...body})});return r.json();}
async function load(op){D=await api(op||{});if(!D.field){$("app").innerHTML='<p class="msg err">'+h(D.error||"Could not load the bracket.")+"</p>";return;}const b=D.brackets.find((x)=>x.n===cur)||D.brackets[0];if(b){cur=b.n;P={...b.picks};TB=b.tiebreak??"";GP={...(b.games||{})};SC={...(b.scores||{})};NM=b.name||"";}else{P={};TB="";GP={};SC={};NM="";}FC=null;if(!op)SV=!!D.predictor&&!D.locked;dirty=false;draw();}
function F(){if(!D.predictor)return D.field;const k=JSON.stringify(GP);if(FC&&k===FK)return FC;const r=computeSeeds(D.predictor.divs,D.predictor.games,GP),conf={};["A","N"].forEach((c)=>Object.values(r.seeds[c]).forEach((t)=>conf[t]=c));FC={...D.field,seeds:r.seeds,conf,rec:r.rec};FK=k;return FC;}
function reseat(){const raw=P;P={};for(const r of["w","d","c"])for(const c of["A","N"]){const want=Object.keys(raw).filter((k)=>k[0]===c&&k[1]===r).map((k)=>raw[k]);for(let i=0;i<3;i++){const k=c+r+i,m=M()[k];if(!m||!m[0]||!m[1])continue;const hit=m.filter((t)=>want.includes(t));if(hit.length===1)P[k]=hit[0];}}const m=M().sb;if(raw.sb&&m.includes(raw.sb))P.sb=raw.sb;}
function seedOf(t){const f=F(),s=f.seeds[f.conf[t]]||{};return Number(Object.keys(s).find((k)=>s[k]===t)||99);}
function M(){const f=F(),o={};for(const c of["A","N"]){const s=f.seeds[c];[[2,7],[3,6],[4,5]].forEach(([a,b],i)=>o[c+"w"+i]=[s[a],s[b]]);const w=[0,1,2].map((i)=>P[c+"w"+i]);
if(w.every(Boolean)){const x=[...w].sort((a,b)=>seedOf(a)-seedOf(b));o[c+"d0"]=[s[1],x[2]];o[c+"d1"]=[x[0],x[1]];}else{o[c+"d0"]=[s[1],null];o[c+"d1"]=[null,null];}o[c+"c0"]=[P[c+"d0"]||null,P[c+"d1"]||null];}
o.sb=[P.Ac0||null,P.Nc0||null];return o;}
function pick(k,t){if(D.locked||!t)return;const lv="wdc".indexOf(k[1]);P[k]=t;if(k!=="sb"){for(const x of Object.keys(P))if(x[0]===k[0]&&"wdc".indexOf(x[1])>lv)delete P[x];delete P.sb;}dirty=true;draw();}
function live(r,t){return t&&D.field.games.find((g)=>g.r===r&&g.teams.some((x)=>x.t===t));}
function wonRound(r,t){return D.field.games.some((g)=>g.r===r&&g.state==="post"&&g.teams.some((x)=>x.t===t&&x.win));}
function lostRound(r,t){return D.field.games.some((g)=>g.r<=r&&g.state==="post"&&g.teams.some((x)=>x.t===t&&!x.win));}
function row(k,r,t,seed){const tbd=!t,p=P[k]===t&&!tbd,g=live(r,t),sc=g?g.teams.find((x)=>x.t===t)?.score:null;
let cls="t",tag="";if(tbd)cls+=" tbd";else if(p&&wonRound(r,t)){cls+=" ok";tag="Hit";}else if(p&&lostRound(r,t)){cls+=" no";tag="Busted";}else if(p){cls+=" pk";tag=k==="sb"?"Champion":"Your pick";}
const key="wdcs"[r]+":"+t,mine=t&&SC[key]!=null?SC[key]:"",real=sc!=null&&g.state!=="pre",ph=est(k,r,t);
return '<div class="tr"><button class="'+cls+'" data-k="'+k+'" data-t="'+(t||"")+'"'+(tbd||D.locked?' aria-disabled="true"':"")+'><span class="s">'+h(seed)+'</span><span class="n">'+h(nm(t))+'</span>'+(real?'<span class="sc">'+sc+'</span>':"")+'<span class="tag">'+tag+'</span></button>'
+'<input class="ps" inputmode="numeric" maxlength="2" placeholder="'+ph+'" title="'+(ph!=="-"?"Estimate from this season: "+ph:"")+'" aria-label="Your score for '+h(nm(t))+(ph!=="-"?", estimate "+ph:"")+'" data-sc="'+key+'" data-k="'+k+'" data-t="'+(t||"")+'" value="'+h(mine)+'"'+(tbd||D.locked?" disabled":"")+"></div>";}
// Gray suggestion: average of this team's points per game and the opponent's points allowed, +1.5 at home (the higher seed; the Super Bowl is neutral).
function est(k,r,t){const m=M()[k],o=m&&(m[0]===t?m[1]:m[0]),a=D.rates&&D.rates[t],b=D.rates&&D.rates[o];if(!t||!o||!a||!b)return"-";
const home=r<3?(seedOf(t)<seedOf(o)?1.5:-1.5):0;return String(Math.max(0,Math.round((a[0]+b[1])/2+home)));}
function game(k,r){const m=M()[k],g=m[0]&&m[1]&&(live(r,m[0])||live(r,m[1]));const when=g?(g.state==="pre"?new Date(g.kick).toLocaleString([], {weekday:"short",hour:"numeric",minute:"2-digit"}):g.detail):(m[0]&&m[1]?"":"Waiting on your earlier picks");
return '<div><div class="when">'+h(when)+'</div><div class="m">'+row(k,r,m[0],r<3?seedOf(m[0])%99||"":"AFC")+row(k,r,m[1],r<3?seedOf(m[1])%99||"":"NFC")+"</div></div>";}
function seasonHTML(){const G=D.predictor.games,open=G.filter((g)=>g.state!=="post"),weeks=[...new Set(open.map((g)=>g.wk))];
if(!weeks.length)return '<p class="msg">Every regular-season game is final.</p>';if(!weeks.includes(WK))WK=weeks[0];
const fr=F(),rec=(t)=>{const r=(fr.rec||{})[t]||{w:0,l:0,t:0};return r.w+"-"+r.l+(r.t?"-"+r.t:"");};
let x='<p class="note" style="margin:20px 0 0">Pick every game left in the regular season. Your standings set your bracket\\'s seeds, and each team you put in its exact seed pays 30 RUTS once the real field is set. After Week 18 every bracket moves to the real seeds, and your playoff picks follow their teams.</p>';
x+='<div class="wks">'+weeks.map((w)=>'<button class="chip'+(w===WK?" on":"")+'" data-wk="'+w+'">Week '+w+"</button>").join("")+(D.locked?"":'<button class="chip buy" id="fav">Pick favorites for the rest</button><button class="chip" id="clr">Clear picks</button>')+"</div>";
const btn=(g,t,sc)=>{const done=g.state==="post",won=done&&(t===g.home?g.hs>g.as:g.as>g.hs),p=GP[g.id]===t;
return '<button class="t'+(done?(won?" ok":" tbd"):p?" pk":"")+'" data-g="'+g.id+'" data-t="'+t+'"'+(done||D.locked?' aria-disabled="true"':"")+'><span class="n">'+h(nm(t))+(t===g.home?' <span style="font:500 13px Barlow,sans-serif;color:var(--dim)">home</span>':"")+'</span>'+(done?'<span class="sc">'+sc+"</span>":'<span class="s">'+rec(t)+"</span>")+"</button>";};
x+='<div class="season"><div class="gms">'+G.filter((g)=>g.wk===WK).map((g)=>'<div><div class="when">'+(g.state==="post"?"Final":h(new Date(g.kick).toLocaleString([], {weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})))+'</div><div class="m">'+btn(g,g.away,g.as)+btn(g,g.home,g.hs)+"</div></div>").join("")+"</div>";
x+='<div class="pic">'+[["A","AFC"],["N","NFC"]].map(([c,n])=>"<div><h2>"+n+" playoff picture</h2>"+[1,2,3,4,5,6,7].map((s)=>'<div class="row"><span class="p">'+s+'</span><span class="nm">'+h(nm(fr.seeds[c][s]))+"</span><span>"+rec(fr.seeds[c][s])+"</span></div>").join("")+"</div>").join("")+"</div></div>";
return x;}
function draw(){const f=F();
$("chips").innerHTML=(D.brackets.length?D.brackets:[{n:1}]).map((b)=>'<button class="chip'+(b.n===cur?" on":"")+'" data-b="'+b.n+'">'+h(b.name||"Bracket "+b.n)+(b.n===1&&!b.name?" - free":"")+"</button>").join("")
+(!D.locked&&D.brackets.length&&D.brackets.length<D.max?'<button class="chip buy" id="buy">New bracket, '+D.cost+" RUTS</button>":"")+'<span class="cn" style="color:var(--gold);font-weight:700;font-size:18px;padding-left:6px">'+(D.points??"")+" RUTS</span>";
if(D.error&&!f){$("app").innerHTML='<p class="msg err">'+h(D.error)+"</p>";return;}
if(!f.ready){$("app").innerHTML='<p class="msg">Brackets open soon. Check back in a bit.</p>';$("foot").hidden=true;return;}
const done=[P.Aw0,P.Aw1,P.Aw2,P.Nw0,P.Nw1,P.Nw2].filter(Boolean).length,dd=[P.Ad0,P.Ad1,P.Nd0,P.Nd1].filter(Boolean).length,dc=[P.Ac0,P.Nc0].filter(Boolean).length,ds=[done,dd,dc,P.sb?1:0];
const openN=D.predictor?D.predictor.games.filter((g)=>g.state!=="post").length:0,gpN=Object.keys(GP).length;
let x='<label class="nmbox">Bracket name<input id="bname" maxlength="24" placeholder="Bracket '+cur+'" value="'+h(NM)+'"'+(D.locked?" disabled":"")+"></label>";
x+='<div class="rounds"'+(D.predictor?' style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))"':"")+">"+(D.predictor?'<button class="rd'+(SV?" on":"")+'" data-r="s"><b>Season</b><span>Set the standings</span><span>'+gpN+" of "+openN+" picked</span></button>":"")+R.map((l,i)=>'<button class="rd'+(i===round&&!SV?" on":"")+'" data-r="'+i+'"><b>'+l+"</b><span>"+PTS[i]+" + 40 RUTS</span><span>"+ds[i]+" of "+PER[i]+" picked</span></button>").join("")+"</div>";
if(SV)x+=seasonHTML();else if(round<3)x+='<div class="confs">'+[["A","AFC"],["N","NFC"]].map(([c,n])=>'<div class="conf"><h2>'+n+"</h2>"+[0,1,2].slice(0,[3,2,1][round]).map((i)=>game(c+"wdc"[round]+i,round)).join("")
+'<p class="note">'+(round===0?"The "+h(nm(f.seeds[c][1]))+" have the 1 seed and a bye. They host the lowest seed you send through.":round===1?"Calling both teams in a game pays 50 RUTS more.":"Your conference champ is your Super Bowl team.")+" Gray numbers are score estimates from this season. Type your own and the higher score becomes your pick. An exact score pays 50 RUTS, the right score on the wrong team 20."+"</p></div>").join("")+"</div>";
else x+='<div class="sbw"><div class="note">Super Bowl LXI at SoFi Stadium. Calling each team pays 2 Legendary crates, the champion pays a Mythic crate and the 2026 Crown.</div>'+game("sb",3)
+'<label class="tb">Tiebreak: total points scored (exact = 100 RUTS)<input id="tb" inputmode="numeric" maxlength="3" value="'+h(TB)+'"'+(D.locked?" disabled":"")+"></label></div>";
const b=D.brackets.find((y)=>y.n===cur);
if(b&&b.earned){const e=b.earned,c=Object.entries(e.crates).map(([t,n])=>n+" "+(t==="common"?"":t[0].toUpperCase()+t.slice(1)+" ")+(n===1?"crate":"crates")).join(", ");x+='<div class="earn"><span>Earned: <b>'+e.ruts+" RUTS</b></span>"+(c?"<span>Won: <b>"+h(c)+"</b></span>":"")+(e.crown?"<span><b>2026 Crown</b></span>":"")+"</div>";}
if(D.board&&D.board.length)x+='<div class="board"><h2>The herd</h2>'+D.board.map((r,i)=>'<div class="row"><span class="p">'+(i+1)+'</span><span class="nm">'+h(r.name)+' <span style="color:#6f7ba3">#'+r.n+"</span></span><span>"+r.ruts+" RUTS</span></div>").join("")+"</div>";
if(msg)x+='<p class="note'+(/error|expired|enough|only/i.test(msg)?" err":"")+'">'+h(msg)+"</p>";
$("app").innerHTML=x;$("foot").hidden=false;
$("count").textContent=(SV?gpN+" of "+openN+" games picked":(done+dd+dc+(P.sb?1:0))+" of 13 picked")+(dirty?" - not saved":"");
$("sub").textContent=D.locked?"Locked. Payouts land as each game goes final.":"Edits are free until the first Wild Card kickoff"+(f.lock?", "+new Date(f.lock).toLocaleString([], {weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}):" in January");
$("back").disabled=SV||(round===0&&!D.predictor);const sh=$("share"),sv=D.brackets.find((y)=>y.n===cur);sh.style.display=!sv||!D.me?"none":"inline-flex";if(sv&&D.me)sh.href="/bracket/card/"+D.me+"/"+cur;$("next").textContent=SV?"Next: Wild Card":round<3?"Next round":D.locked?"Done":"Submit bracket";$("submit").style.display=D.locked||(round===3&&!SV)?"none":"";$("ovsubmit").style.display=D.locked?"none":"";}
async function submit(){if(D.locked||busy)return;busy=true;const r=await api({op:"save",n:cur,picks:P,games:GP,scores:SC,name:NM,tiebreak:TB===""?null:Number(TB)});busy=false;
if(r.error){msg=r.error;$("ovmsg").textContent=r.error;draw();return false;}D=r;dirty=false;const left=13-Object.keys(P).length;msg="Submitted."+(left>0?" "+left+" pick"+(left===1?"":"s")+" still open. You can keep editing until kickoff.":"");$("ovmsg").textContent=msg;draw();return true;}
document.addEventListener("click",async(e)=>{const t=e.target.closest("button");if(!t||busy)return;
if(t.dataset.k){pick(t.dataset.k,t.dataset.t);return;}
if(t.id==="see"){busy=true;t.textContent="Loading...";const r=await api({op:"preview",n:cur,picks:P,games:GP,scores:SC,name:NM,tiebreak:TB===""?null:Number(TB)});busy=false;t.textContent="See bracket";
if(r.svg){$("ovsvg").innerHTML=r.svg;$("ovmsg").textContent=dirty||!D.brackets.some((y)=>y.n===cur)?"Not submitted yet.":"Submitted.";$("ov").hidden=false;}else{msg=r.error||"Couldn\\'t draw the bracket.";draw();}return;}
if(t.id==="ovclose"){$("ov").hidden=true;return;}
if(t.id==="submit"||t.id==="ovsubmit"){await submit();return;}
if(t.dataset.r){if(t.dataset.r==="s")SV=true;else{SV=false;round=+t.dataset.r;}msg="";draw();return;}
if(t.dataset.wk){WK=+t.dataset.wk;draw();return;}
if(t.dataset.g){if(D.locked||t.getAttribute("aria-disabled"))return;GP[t.dataset.g]=t.dataset.t;FC=null;reseat();dirty=true;draw();return;}
if(t.id==="fav"){const fr=F(),wp=(x)=>{const r=fr.rec[x]||{w:0,l:0,t:0},n=r.w+r.l+r.t;return n?(r.w+r.t/2)/n:0;};D.predictor.games.forEach((g)=>{if(g.state!=="post"&&!GP[g.id])GP[g.id]=wp(g.away)>wp(g.home)?g.away:g.home;});FC=null;reseat();dirty=true;draw();return;}
if(t.id==="clr"){if(!confirm("Clear all your regular-season picks?"))return;GP={};FC=null;reseat();dirty=true;draw();return;}
if(t.dataset.b){cur=+t.dataset.b;const b=D.brackets.find((y)=>y.n===cur);P={...(b?.picks||{})};TB=b?.tiebreak??"";NM=b?.name||"";GP={...(b?.games||{})};SC={...(b?.scores||{})};FC=null;dirty=false;msg="";draw();return;}
if(t.id==="back"){if(round===0&&D.predictor)SV=true;else round=Math.max(0,round-1);draw();return;}
if(t.id==="buy"){if(!confirm("Start bracket "+(D.brackets.length+1)+" for "+D.cost+" RUTS?"))return;busy=true;const n=D.brackets.length+1;const r=await api({op:"save",n,picks:{}});busy=false;msg=r.error||"Bracket "+n+" started.";cur=r.error?cur:n;D=r.error?D:r;if(!r.error){P={};TB="";NM="";GP={};SC={};FC=null;SV=!!D.predictor;}draw();return;}
if(t.id==="next"){if(SV){SV=false;round=0;draw();scrollTo(0,0);return;}if(round<3){round++;draw();return;}await submit();}});
document.addEventListener("input",(e)=>{if(e.target.id==="bname"){NM=e.target.value;dirty=true;$("count").textContent=$("count").textContent.replace(/( - not saved)?$/," - not saved");return;}if(e.target.dataset&&e.target.dataset.sc){const v=e.target.value.replace(/\\D/g,"");e.target.value=v;if(v==="")delete SC[e.target.dataset.sc];else SC[e.target.dataset.sc]=Number(v);dirty=true;return;}if(e.target.id==="tb"){TB=e.target.value.replace(/\\D/g,"");dirty=true;$("count").textContent=$("count").textContent.replace(/( - not saved)?$/," - not saved");}});
// After a score box loses focus: both scores in means the higher one is your pick (and the Super Bowl pair fills the total).
// Redraw only when something changed, after focus has moved, and put the cursor back where it went.
document.addEventListener("change",(e)=>{const d=e.target.dataset;if(!d||!d.sc)return;setTimeout(()=>{const k=d.k,m=M()[k];if(!m[0]||!m[1])return;const rk=d.sc[0],a=SC[rk+":"+m[0]],b=SC[rk+":"+m[1]];
if(a==null||b==null||a===b)return;const w=a>b?m[0]:m[1],tb=k==="sb"?String(a+b):TB;if(P[k]===w&&tb===TB)return;
const back=document.activeElement&&document.activeElement.dataset?document.activeElement.dataset.sc:null;TB=tb;if(P[k]!==w)pick(k,w);else draw();
if(back){const el=document.querySelector('[data-sc="'+back+'"]');if(el){el.focus();el.select();}}},0);});
if(!T)$("app").innerHTML='<p class="msg">Run <b>/bracket</b> in Discord to get your link.</p>';else load().catch(()=>{$("app").innerHTML='<p class="msg err">Could not load the bracket. Try again.</p>';});
</script></body></html>`;
}

/** The real bracket so far: each slot filled with the team that actually won it. */
export function actualPicks(f) {
  const P = {}, won = (r, t) => f.games.some((g) => g.r === r && g.state === "post" && g.teams.some((x) => x.t === t && x.win));
  for (const r of [0, 1, 2]) for (const c of ["A", "N"]) for (let i = 0; i < 3; i++) {
    const k = c + ROUND[r] + i, m = matchups(f, P)[k];
    const w = m && m.find((t) => t && won(r, t));
    if (w) P[k] = w;
  }
  const w = matchups(f, P).sb.find((t) => t && won(3, t));
  if (w) P.sb = w;
  return P;
}

// Card backdrop: a sunset over SoFi with palm silhouettes, and a faint golden (Fibonacci) spiral. Subtle by design.
function spiral(cx, cy, k) {
  const fib = [1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89], dirs = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  let x = cx, y = cy, d = "M " + x + " " + y, sq = "";
  fib.forEach((n, i) => {
    const r = n * k, [dx, dy] = dirs[i % 4], nx = x + dx * r, ny = y + dy * r;
    d += ` A ${r} ${r} 0 0 1 ${nx.toFixed(1)} ${ny.toFixed(1)}`;
    sq += `<rect x="${Math.min(x, nx).toFixed(1)}" y="${Math.min(y, ny).toFixed(1)}" width="${r}" height="${r}"/>`;
    x = nx; y = ny;
  });
  return `<g fill="none" stroke="#ffffff" stroke-width="2"><g stroke-opacity="0.025">${sq}</g><path d="${d}" stroke-opacity="0.06"/></g>`;
}
function palm(x, y, h, flip = 1) {
  const top = [x + flip * h * 0.18, y - h], fr = [[-150, -10], [-120, 40], [-60, 70], [40, 75], [110, 45], [150, 0], [-20, -55], [80, -50]];
  const fronds = fr.map(([dx, dy]) => {
    const ex = top[0] + flip * dx * h / 420, ey = top[1] + dy * h / 420 + Math.abs(dx) * h / 1400, mx = (top[0] + ex) / 2, my = Math.min(top[1], ey) - 30 * h / 420;
    return `<path d="M ${top[0]} ${top[1]} Q ${mx} ${my - 14} ${ex} ${ey} Q ${mx} ${my + 10} ${top[0]} ${top[1] + 6} Z"/>`;
  }).join("");
  const w = h * 0.05;
  return `<path d="M ${x - w} ${y} Q ${x + flip * h * 0.02} ${y - h * 0.5} ${top[0] - w * 0.4} ${top[1]} L ${top[0] + w * 0.4} ${top[1]} Q ${x + flip * h * 0.06} ${y - h * 0.5} ${x + w} ${y} Z"/>${fronds}`;
}
const backdrop = () => `<defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a45" stop-opacity="0"/><stop offset="0.55" stop-color="#ff7a45" stop-opacity="0.10"/><stop offset="1" stop-color="#ff4f8b" stop-opacity="0.22"/></linearGradient>
<linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc82c"/><stop offset="1" stop-color="#ff4f8b"/></linearGradient>
<mask id="slats"><rect width="1920" height="1080" fill="#fff"/>${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="0" y="${905 + i * 26}" width="1920" height="${4 + i * 2}" fill="#000"/>`).join("")}</mask></defs>
<rect y="640" width="1920" height="440" fill="url(#dusk)"/>
<circle cx="960" cy="1080" r="300" fill="url(#sun)" opacity="0.13" mask="url(#slats)"/>
${spiral(1470, 300, 9)}
<g fill="#050918" opacity="0.55">${palm(70, 1090, 420, 1)}${palm(210, 1090, 300, 1)}${palm(1850, 1090, 440, -1)}${palm(1700, 1090, 290, -1)}</g>`;

/** Shareable 1920x1080 bracket card (SVG). */
export function bracketSVG(f, P, { title = "Road to SoFi", sub = "", tiebreak = null, scores = {} } = {}) {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const FONT = "'Barlow Condensed','Arial Narrow',Impact,sans-serif";
  const W = 232, BH = 44, GAP = 4, BOX = BH * 2 + GAP, M = matchups(f, P);
  const won = (r, t) => f.games.some((g) => g.r === r && g.state === "post" && g.teams.some((x) => x.t === t && x.win));
  const out = (r, t) => f.games.some((g) => g.r <= r && g.state === "post" && g.teams.some((x) => x.t === t && !x.win));
  const color = (r, t) => won(r, t) ? "#2fbf71" : out(r, t) ? "#e5484d" : "#ffc82c";
  const score = (r, t) => { const g = t && f.games.find((x) => x.r === r && x.state !== "pre" && x.teams.some((y) => y.t === t)); return g ? g.teams.find((y) => y.t === t).score : null; };
  const seed = (t) => { const s = f.seeds[f.conf[t]] || {}; return Object.keys(s).find((k) => s[k] === t) || ""; };
  // columns: AFC flows right, NFC flows left, both into the Super Bowl
  // Wild Card to Divisional gets the widest gap: up to three reseeded lines run through it.
  const X = { Aw: 16, Ad: 320, Ac: 582, sb: 844, Nc: 1106, Nd: 1368, Nw: 1672 };
  const TOP = { w: [300, 520, 740], d: [410, 630], c: [520], sb: [520] };
  const bars = [], lines = [], labels = [];
  const pos = {};   // where each team sits in each slot: pos[slot][team] = {x, y}
  const box = (slot, x, y, r) => {
    pos[slot] = {};
    (M[slot] || [null, null]).forEach((t, j) => {
      const by = y + j * (BH + GAP), picked = t && P[slot] === t, chip = picked ? color(r, t) : j ? "#16224d" : "#1d2f6b";
      pos[slot][t || "_" + j] = { x, y: by + BH / 2 };
      bars.push(`<polygon points="${x + 10},${by} ${x + W},${by} ${x + W - 10},${by + BH} ${x},${by + BH}" fill="#0f1733"/>`,
        `<polygon points="${x + 10},${by} ${x + 44},${by} ${x + 34},${by + BH} ${x},${by + BH}" fill="#0a1029"/>`,
        `<polygon points="${x + W - 36},${by} ${x + W},${by} ${x + W - 10},${by + BH} ${x + W - 46},${by + BH}" fill="${chip}"/>`,
        `<text x="${x + 22}" y="${by + 29}" text-anchor="middle" font-family="${FONT}" font-style="italic" font-weight="700" font-size="18" fill="#6f7ba3">${esc(t && slot !== "sb" ? seed(t) : slot === "sb" ? (j ? "NFC" : "AFC") : "")}</text>`,
        (score(r, t) != null ? `<text x="${x + W - 50}" y="${by + 31}" text-anchor="end" font-family="${FONT}" font-style="italic" font-weight="800" font-size="26" fill="#ffffff">${score(r, t)}</text>`
          : t && scores["wdcs"[r] + ":" + t] != null ? `<text x="${x + W - 50}" y="${by + 31}" text-anchor="end" font-family="${FONT}" font-style="italic" font-weight="700" font-size="24" fill="#ffc82c" fill-opacity="0.8">${scores["wdcs"[r] + ":" + t]}</text>` : ""),
        `<text x="${x + 48}" y="${by + 31}" font-family="${FONT}" font-style="italic" font-weight="800" font-size="24"${t ? ` textLength="${Math.min(W - 138, (f.names[t] || t).length * 12)}" lengthAdjust="spacingAndGlyphs"` : ""} fill="${!t ? "#3a4677" : picked ? (out(r, t) ? "#9aa6c7" : "#ffffff") : "#b8c2e0"}"${picked && out(r, t) ? ' text-decoration="line-through"' : ""}>${esc((t ? f.names[t] || t : "TBD").toUpperCase())}</text>`);
    });
  };
  const label = (x, y, text, anchor = "start") => labels.push(`<text x="${anchor === "end" ? x + W : anchor === "middle" ? x + W / 2 : x + 4}" y="${y - 14}" text-anchor="${anchor}" font-family="${FONT}" font-style="italic" font-weight="700" font-size="22" letter-spacing="1.2" fill="#ffc82c">${esc(text.toUpperCase())}</text>`);
  for (const c of ["A", "N"]) {
    const end = c === "N" ? "end" : "start";
    TOP.w.forEach((y, i) => { box(c + "w" + i, X[c + "w"], y, 0); label(X[c + "w"], y, i === 0 ? `${c === "A" ? "AFC" : "NFC"} Wild Card` : "", end); });
    TOP.d.forEach((y, i) => { box(c + "d" + i, X[c + "d"], y, 1); label(X[c + "d"], y, i === 0 ? "Divisional" : "", end); });
    box(c + "c0", X[c + "c"], TOP.c[0], 2); label(X[c + "c"], TOP.c[0], `${c === "A" ? "AFC" : "NFC"} Championship`, end);
  }
  box("sb", X.sb, TOP.sb[0], 3); label(X.sb, TOP.sb[0], "Super Bowl LXI", "middle");
  // connectors: from the pick's bar to where that team shows up next
  const link = (from, to, r, flip, lane = 0) => {
    const t = P[from], a = t && pos[from]?.[t], b = t && pos[to]?.[t];
    if (!a || !b) return;
    const x1 = flip ? a.x : a.x + W - 10, x2 = flip ? b.x + W - 10 : b.x, mid = (x1 + x2) / 2 + (flip ? -1 : 1) * (lane - 1) * 20;
    lines.push(`<path d="M ${x1} ${a.y} H ${mid} V ${b.y} H ${x2}" fill="none" stroke="${color(r, t)}" stroke-width="4"/>`);
  };
  // Wild Card lines share one gap, so pick the lane order with the fewest crossings.
  const laneOrder = (c) => {
    const L = [];
    [0, 1, 2].forEach((i) => [0, 1].forEach((d) => { const t = P[c + "w" + i], a = t && pos[c + "w" + i]?.[t], b = t && pos[c + "d" + d]?.[t]; if (a && b) L.push({ i, d, y1: a.y, y2: b.y }); }));
    const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
    const cost = (pm) => { let n = 0; for (const A of L) for (const B of L) { if (A === B) continue;
      const la = pm[A.i], lb = pm[B.i], lo = Math.min(B.y1, B.y2), hi = Math.max(B.y1, B.y2);
      if (la < lb && A.y2 > lo && A.y2 < hi) n++;   // A's last leg runs right past B's upright
      if (la > lb && A.y1 > lo && A.y1 < hi) n++; }   // A's first leg runs past B's upright
      return n; };
    return perms.reduce((best, pm) => cost(pm) < cost(best) ? pm : best, perms[0]);
  };
  for (const c of ["A", "N"]) {
    const flip = c === "N", lanes = laneOrder(c);
    [0, 1, 2].forEach((i) => [0, 1].forEach((d) => link(c + "w" + i, c + "d" + d, 0, flip, lanes[i])));
    [0, 1].forEach((d) => link(c + "d" + d, c + "c0", 1, flip));
    link(c + "c0", "sb", 2, flip);
  }
  // the 1 seed's bye straight into the Divisional round
  for (const c of ["A", "N"]) {
    const t = f.seeds[c][1], b = t && pos[c + "d0"]?.[t];
    if (b) labels.push(`<text x="${c === "A" ? X.Aw + 4 : X.Nw + W}" y="${b.y + 8}" text-anchor="${c === "A" ? "start" : "end"}" font-family="${FONT}" font-style="italic" font-weight="700" font-size="22" fill="#6f7ba3">${esc((f.names[t] || t).toUpperCase())} - BYE</text>`);
  }
  const champ = P.sb, cy = 700;
  const champBox = champ ? `<path d="M ${X.sb + W / 2} ${TOP.sb[0] + BOX} V ${cy}" stroke="${color(3, champ)}" stroke-width="4"/>
<polygon points="${X.sb - 20},${cy} ${X.sb + W + 30},${cy} ${X.sb + W + 10},${cy + 110} ${X.sb - 40},${cy + 110}" fill="#0f1733" stroke="${color(3, champ)}" stroke-width="3"/>
<text x="${X.sb + W / 2 - 5}" y="${cy + 38}" text-anchor="middle" font-family="${FONT}" font-style="italic" font-weight="700" font-size="22" letter-spacing="2" fill="#ffc82c">CHAMPION</text>
<text x="${X.sb + W / 2 - 5}" y="${cy + 88}" text-anchor="middle" font-family="${FONT}" font-style="italic" font-weight="800" font-size="52" letter-spacing="1" fill="#ffffff">${esc((f.names[champ] || champ).toUpperCase())}</text>
${tiebreak != null ? `<text x="${X.sb + W / 2 - 5}" y="${cy + 150}" text-anchor="middle" font-family="${FONT}" font-style="italic" font-weight="700" font-size="22" fill="#9aa6c7">TOTAL POINTS: ${esc(tiebreak)}</text>` : ""}` : "";
  const legend = [["#2fbf71", "Correct pick"], ["#e5484d", "Busted"], ["#ffc82c", "Still alive"]].map(([c, l], i) =>
    `<rect x="${[1170, 1430, 1640][i]}" y="1012" width="44" height="6" fill="${c}"/><text x="${[1224, 1484, 1694][i]}" y="1022" font-family="${FONT}" font-style="italic" font-weight="700" font-size="22" letter-spacing="1" fill="#eef2ff">${l.toUpperCase()}</text>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="1920" height="1080">
<defs><linearGradient id="bg" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#0a1230"/><stop offset="1" stop-color="#0b3a75"/></linearGradient></defs>
<rect width="1920" height="1080" fill="url(#bg)"/>
${backdrop()}
<text x="960" y="150" text-anchor="middle" font-family="${FONT}" font-style="italic" font-weight="800" font-size="130" letter-spacing="6" fill="#ffffff">${esc(title.toUpperCase())}</text>
<text x="960" y="210" text-anchor="middle" font-family="${FONT}" font-style="italic" font-weight="700" font-size="36" letter-spacing="3" fill="#ffc82c">${esc(sub.toUpperCase())}</text>
${lines.join("")}${bars.join("")}${labels.join("")}${champBox}${legend}
<text x="40" y="1022" font-family="${FONT}" font-style="italic" font-weight="700" font-size="22" letter-spacing="1" fill="#6f7ba3">RAMS HERD - /BRACKET IN DISCORD</text>
</svg>`;
}

/** Page around a card: full-width image plus a PNG download (Discord can't preview SVG). */
export function cardPage(svgUrl, title) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title.replace(/</g, "&lt;")}</title>
<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@1,700;1,800&display=swap" rel="stylesheet">
<style>body{margin:0;background:#0b1024;color:#eef2ff;font:15px Barlow,system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;gap:16px;padding:16px}
#c{width:100%;max-width:1600px}#c svg{width:100%;height:auto;display:block;border-radius:10px}
button{height:48px;padding:0 22px;border:none;border-radius:8px;background:#ffc82c;color:#0b1024;font:600 15px system-ui,sans-serif;cursor:pointer}</style></head>
<body><div style="width:100%;max-width:1600px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between">
<a href="/#brackets" style="color:#9aa6c7;text-decoration:none;font-weight:600">&larr; Rams Herd</a>
<a href="/bracket" style="height:44px;display:inline-flex;align-items:center;padding:0 18px;border-radius:8px;background:#003594;color:#ffc82c;font:600 15px system-ui,sans-serif;text-decoration:none">Build my bracket</a></div>
<div id="c">Loading...</div><button id="dl">Download image</button>
<script>
const url=${JSON.stringify(svgUrl)};let svg="";
fetch(url).then((r)=>r.text()).then((t)=>{svg=t;document.getElementById("c").innerHTML=t;});
// Inline the web font so the PNG matches what you see.
async function fontCss(){try{const css=await (await fetch("https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@1,700;1,800&display=swap")).text();
let out=css;for(const u of [...new Set(css.match(/https:[^)]+\\.woff2/g)||[])]){const b=await (await fetch(u)).blob();const d=await new Promise((r)=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b);});out=out.split(u).join(d);}return out;}catch{return "";}}
document.getElementById("dl").onclick=async()=>{const css=await fontCss();const s=svg.replace(/(<svg[^>]*>)/,"$1<style>"+css+"</style>");
const img=new Image();img.onload=()=>{const c=document.createElement("canvas");c.width=1920;c.height=1080;c.getContext("2d").drawImage(img,0,0);c.toBlob((b)=>{const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="road-to-sofi.png";a.click();});};
img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(s);};
</script></body></html>`;
}
