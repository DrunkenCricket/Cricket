// Regular-season standings and playoff seeds from results plus a person's picks.
// Shared by the server and the bracket page (the page gets computeSeeds via toString), so keep it
// self-contained: no imports, no template literals, no regexes.

export const DIVS = {
  "AFC East": ["BUF", "MIA", "NE", "NYJ"], "AFC North": ["BAL", "CIN", "CLE", "PIT"],
  "AFC South": ["HOU", "IND", "JAX", "TEN"], "AFC West": ["DEN", "KC", "LV", "LAC"],
  "NFC East": ["DAL", "NYG", "PHI", "WSH"], "NFC North": ["CHI", "DET", "GB", "MIN"],
  "NFC South": ["ATL", "CAR", "NO", "TB"], "NFC West": ["ARI", "LAR", "SF", "SEA"],
};

/**
 * games: [{id, home, away, hs, as, state}]  picks: {gameId: winner}
 * Returns { seeds: {A: {1..7}, N: {...}}, rec: {team: {w, l, t}} }.
 * Tiebreakers (simplified from the NFL's): head-to-head, division record (division ties), conference
 * record, strength of victory, strength of schedule, then point differential. Wild cards keep only the
 * best team from each division before comparing, like the NFL does.
 */
export function computeSeeds(divs, games, picks) {
  var conf = {}, div = {}, T = [];
  Object.keys(divs).forEach(function (d) { divs[d].forEach(function (t) { conf[t] = d.slice(0, 1); div[t] = d; T.push(t); }); });
  var rec = {}, res = [];
  T.forEach(function (t) { rec[t] = { w: 0, l: 0, t: 0, pd: 0, beat: [], opp: [] }; });
  games.forEach(function (g) {
    if (!rec[g.home] || !rec[g.away]) return;
    var win = null, tie = false, pd = 0;
    if (g.state === "post") {
      if (g.hs > g.as) win = g.home; else if (g.as > g.hs) win = g.away; else tie = true;
      pd = (g.hs || 0) - (g.as || 0);
    } else if (picks && picks[g.id]) win = picks[g.id];
    else return;
    res.push({ h: g.home, a: g.away, win: win, tie: tie });
    var H = rec[g.home], A = rec[g.away];
    H.opp.push(g.away); A.opp.push(g.home); H.pd += pd; A.pd -= pd;
    if (tie) { H.t++; A.t++; return; }
    var L = win === g.home ? g.away : g.home;
    rec[win].w++; rec[L].l++; rec[win].beat.push(L);
  });
  function pct(w, l, t) { var n = w + l + t; return n ? (w + t / 2) / n : 0; }
  function wp(t) { var r = rec[t]; return pct(r.w, r.l, r.t); }
  // record in games against a set of opponents
  function vs(t, set) {
    var w = 0, l = 0, ti = 0;
    res.forEach(function (g) {
      var me = g.h === t ? g.a : g.a === t ? g.h : null;
      if (!me || !set(me)) return;
      if (g.tie) ti++; else if (g.win === t) w++; else l++;
    });
    return { n: w + l + ti, p: pct(w, l, ti) };
  }
  function avg(list) { if (!list.length) return 0; var s = 0; list.forEach(function (t) { s += wp(t); }); return s / list.length; }
  // record against opponents every team in the group played (null = step doesn't apply)
  function common(t, G, min) {
    var shared = rec[G[0]].opp.filter(function (o) { return G.every(function (x) { return rec[x].opp.indexOf(o) >= 0; }) && G.indexOf(o) < 0; });
    var r = vs(t, function (o) { return shared.indexOf(o) >= 0; });
    return r.n < min ? null : r.p;
  }
  function steps(kind) {
    var h2h = function (t, G) { return vs(t, function (o) { return G.indexOf(o) >= 0; }).p; };
    var divRec = function (t) { return vs(t, function (o) { return div[o] === div[t]; }).p; };
    var confRec = function (t) { return vs(t, function (o) { return conf[o] === conf[t]; }).p; };
    var tail = [function (t) { return avg(rec[t].beat); }, function (t) { return avg(rec[t].opp); }, function (t) { return rec[t].pd; }];
    return kind === "div"
      ? [h2h, divRec, function (t, G) { return common(t, G, 0); }, confRec].concat(tail)
      : [h2h, confRec, function (t, G) { return common(t, G, 4); }].concat(tail);
  }
  // one winner out of a tied group
  function breakTie(G, kind) {
    var group = G.slice(), list = steps(kind), i = 0;
    while (group.length > 1 && i < list.length) {
      var f = list[i], vals = group.map(function (t) { return f(t, group); });
      if (vals[0] === null) { i++; continue; }
      var best = Math.max.apply(null, vals), keep = group.filter(function (t, k) { return vals[k] === best; });
      if (keep.length < group.length && keep.length > 1) { group = keep; i = 0; continue; }   // restart with the smaller group
      group = keep; i++;
    }
    return group.sort()[0];
  }
  function order(list, kind) {
    var left = list.slice(), out = [];
    while (left.length) {
      var top = Math.max.apply(null, left.map(wp)), G = left.filter(function (t) { return wp(t) === top; });
      if (kind === "wc" && G.length > 1) {   // best of each division first
        var byDiv = {};
        G.forEach(function (t) { (byDiv[div[t]] = byDiv[div[t]] || []).push(t); });
        G = Object.keys(byDiv).map(function (d) { return byDiv[d].length > 1 ? breakTie(byDiv[d], "div") : byDiv[d][0]; });
      }
      var pick = G.length > 1 ? breakTie(G, kind === "wc" ? "wc" : kind) : G[0];
      out.push(pick); left.splice(left.indexOf(pick), 1);
    }
    return out;
  }
  var seeds = { A: {}, N: {} };
  ["A", "N"].forEach(function (c) {
    var winners = Object.keys(divs).filter(function (d) { return d.slice(0, 1) === c; }).map(function (d) { return order(divs[d], "div")[0]; });
    var top = order(winners, "wc");
    var rest = order(T.filter(function (t) { return conf[t] === c && winners.indexOf(t) < 0; }), "wc");
    top.concat(rest.slice(0, 3)).forEach(function (t, i) { seeds[c][i + 1] = t; });
  });
  var out = {};
  T.forEach(function (t) { out[t] = { w: rec[t].w, l: rec[t].l, t: rec[t].t }; });
  return { seeds: seeds, rec: out };
}
