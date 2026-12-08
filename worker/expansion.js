// Catalog expansion: brings every slot up to at least 26 Common, 10 Rare, 8 Epic, 5 Legendary and 3 Mythic.
// Themes: holidays, football, Rams Herd lore, adult humor, emotions. Imported by ram.js after holiday.js.

/** h = helpers from ram.js (see the addExpansion call there). */
export function addExpansion(h) {
  const { item, txt, TEXT, OUT, S, S6, mirror, sparkle, BLUE, GOLD, POSES, pat, solid, rays, stars, capArt, beanieArt, glasses, grillArt, ring, chain,
    bandana, tie, band, RAM_ICON, heart, star5, note, puff, ember, flake, bolt, bill, ringAt, hornLayer, HORN_PATHS, SHARP_PATHS, shirt, ball, cleat, sneaker,
    hightop, pads, gloves, bands, wings } = h;
  const add = (slot, rows, make) => { for (const r of rows) { const [k, n, rar, ...rest] = r; item(`${slot}_${k}`, n, slot, rar, make(...rest)); } };
  const f1 = (v) => (+v).toFixed(1);
  const C = "common", R = "rare", E = "epic", L = "legendary", M = "mythic";

  // ---------- small icons used by auras, tattoos, signs ----------
  const icon = {
    heart: (x, y, k, c) => heart(x, y, k * 1.2, c),
    star: (x, y, k, c) => star5(x, y, 12 * k, c),
    note: (x, y, k, c) => note(x, y, k, c),
    spark: (x, y, k, c) => sparkle(x, y, 9 * k, c),
    flake: (x, y, k) => flake(x, y, 9 * k),
    ember: (x, y, k) => ember(x, y, k),
    bolt: (x, y, k, c) => bolt(x, y, k, c),
    bill: (x, y, k, c, i) => bill(x, y, (i * 37) % 70 - 35),
    puff: (x, y, k, c) => puff(x - 14 * k, y, k, c, 0.55),
    football: (x, y, k, c, i) => `<g transform="translate(${x} ${y}) rotate(${(i * 47) % 90 - 45}) scale(${k})"><ellipse rx="15" ry="9" fill="${c}" stroke="${OUT}" stroke-width="2.5"/><path d="M -6 0 L 6 0 M -3 -3 l 0 6 M 0 -3 l 0 6 M 3 -3 l 0 6" stroke="#fff" stroke-width="1.6"/></g>`,
    tear: (x, y, k, c) => `<path d="M ${x} ${y - 13 * k} C ${x + 9 * k} ${y}, ${x + 8 * k} ${y + 9 * k}, ${x} ${y + 9 * k} C ${x - 8 * k} ${y + 9 * k}, ${x - 9 * k} ${y}, ${x} ${y - 13 * k} Z" fill="${c}" stroke="${OUT}" stroke-width="2.5"/>`,
    vein: (x, y, k, c) => `<g transform="translate(${x} ${y}) scale(${k})" stroke="${c}" stroke-width="5" stroke-linecap="round" fill="none"><path d="M -10 -4 q 6 0 6 -6 M 10 -4 q -6 0 -6 -6 M -10 4 q 6 0 6 6 M 10 4 q -6 0 -6 6"/></g>`,
    glyph: (ch) => (x, y, k, c, i) => `<text x="${x}" y="${y + 8 * k}" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="${f1(26 * k)}" fill="${c}" stroke="${OUT}" stroke-width="1.6" transform="rotate(${(i * 23) % 40 - 20} ${x} ${y})">${ch}</text>`,
    leaf: (x, y, k, c, i) => `<g transform="translate(${x} ${y}) rotate(${(i * 61) % 360}) scale(${k})"><path d="M 0 -14 C 12 -8, 12 8, 0 14 C -12 8, -12 -8, 0 -14 Z" fill="${c}" stroke="${OUT}" stroke-width="2.5"/><path d="M 0 -12 L 0 12" stroke="${OUT}" stroke-width="1.5"/></g>`,
    pumpkin: (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse rx="15" ry="12" fill="#f97316" stroke="${OUT}" stroke-width="2.5"/><path d="M -5 -11 q -4 11 0 22 M 5 -11 q 4 11 0 22" stroke="#c2410c" stroke-width="2" fill="none"/><path d="M 0 -12 l 2 -6" stroke="#4d7c0f" stroke-width="4" stroke-linecap="round"/></g>`,
    bubble: (x, y, k, c) => `<circle cx="${x}" cy="${y}" r="${f1(9 * k)}" fill="${c}" fill-opacity=".25" stroke="${c}" stroke-width="2.5"/><circle cx="${x - 3 * k}" cy="${y - 3 * k}" r="${f1(2.5 * k)}" fill="#fff"/>`,
    lips: (x, y, k, c, i) => `<g transform="translate(${x} ${y}) rotate(${(i * 29) % 50 - 25}) scale(${k})"><path d="M -14 0 C -8 -9, -2 -8, 0 -4 C 2 -8, 8 -9, 14 0 C 8 10, -8 10, -14 0 Z" fill="${c}" stroke="${OUT}" stroke-width="2.5"/><path d="M -12 0 C -4 3, 4 3, 12 0" stroke="${OUT}" stroke-width="1.6" fill="none"/></g>`,
    peach: (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M 0 -12 C -18 -12, -18 12, 0 13 C 18 12, 18 -12, 0 -12 Z" fill="#ffab76" stroke="${OUT}" stroke-width="2.5"/><path d="M 0 -10 q -4 12 0 22" stroke="#e8774a" stroke-width="2" fill="none"/><path d="M 0 -12 c 4 -8 12 -8 14 -4 c -6 2 -10 2 -14 4 Z" fill="#5fae4a" stroke="${OUT}" stroke-width="2"/></g>`,
    eggplant: (x, y, k, c, i) => `<g transform="translate(${x} ${y}) rotate(${(i * 41) % 80 - 40}) scale(${k})"><path d="M -4 -10 C 14 -8, 18 12, 6 16 C -6 18, -12 4, -4 -10 Z" fill="#7c3aed" stroke="${OUT}" stroke-width="2.5"/><path d="M -8 -12 l 6 -4 l 4 4 l 6 -2 l -4 6 Z" fill="#4d7c0f" stroke="${OUT}" stroke-width="2"/></g>`,
    chili: (x, y, k, c, i) => `<g transform="translate(${x} ${y}) rotate(${(i * 53) % 90}) scale(${k})"><path d="M -12 -6 C 0 -10, 14 -2, 14 10 C 6 2, -4 2, -12 0 Z" fill="${c}" stroke="${OUT}" stroke-width="2.5"/><path d="M -12 -3 l -6 -4" stroke="#4d7c0f" stroke-width="4" stroke-linecap="round"/></g>`,
    coin: (x, y, k, c) => `<circle cx="${x}" cy="${y}" r="${f1(11 * k)}" fill="${c}" stroke="${OUT}" stroke-width="2.5"/><text x="${x}" y="${y + 5 * k}" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="${f1(14 * k)}" fill="#7a5200">R</text>`,
    bat: (x, y, k, c) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M 0 -4 C -6 -10, -14 -8, -22 -2 C -16 -2, -14 2, -12 6 C -8 2, -4 4, 0 6 C 4 4, 8 2, 12 6 C 14 2, 16 -2, 22 -2 C 14 -8, 6 -10, 0 -4 Z" fill="${c}" stroke="${OUT}" stroke-width="2"/></g>`,
    ghost: (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M -11 14 L -11 -2 C -11 -18, 11 -18, 11 -2 L 11 14 L 6 10 L 1 14 L -4 10 Z" fill="#fff" stroke="${OUT}" stroke-width="2.5"/><circle cx="-4" cy="-3" r="2" fill="${OUT}"/><circle cx="4" cy="-3" r="2" fill="${OUT}"/></g>`,
    egg: (x, y, k, c, i) => `<g transform="translate(${x} ${y}) rotate(${(i * 31) % 40 - 20}) scale(${k})"><ellipse rx="10" ry="13" fill="${c}" stroke="${OUT}" stroke-width="2.5"/><path d="M -9 0 l 4 -4 l 4 4 l 4 -4 l 4 4 l 2 -2" stroke="#fff" stroke-width="2" fill="none"/></g>`,
    clover: (x, y, k, c) => `<g transform="translate(${x} ${y}) scale(${k})" fill="${c}" stroke="${OUT}" stroke-width="2">${[0, 120, 240].map((a) => `<circle cx="${f1(Math.cos((a - 90) * Math.PI / 180) * 7)}" cy="${f1(Math.sin((a - 90) * Math.PI / 180) * 7)}" r="7"/>`).join("")}<path d="M 0 4 q 2 8 6 12" fill="none" stroke-width="3"/></g>`,
    confetti: (x, y, k, c, i) => `<rect x="${x - 7 * k}" y="${y - 3 * k}" width="${f1(14 * k)}" height="${f1(6 * k)}" fill="${c}" transform="rotate(${(i * 53) % 180} ${x} ${y})"/>`,
    snowball: (x, y, k) => `<circle cx="${x}" cy="${y}" r="${f1(11 * k)}" fill="#f4f8ff" stroke="${OUT}" stroke-width="2.5"/><circle cx="${x - 3 * k}" cy="${y - 4 * k}" r="${f1(3 * k)}" fill="#fff"/>`,
    candy: (x, y, k, c, i) => `<g transform="translate(${x} ${y}) rotate(${(i * 37) % 60 - 30}) scale(${k})"><path d="M -6 -10 L 6 -10 L 0 12 Z" fill="#fff" stroke="${OUT}" stroke-width="2.5" stroke-linejoin="round"/><path d="M -5 -9 L 5 -9 L 3 -3 L -3 -3 Z" fill="#ffd400"/><path d="M -2 2 L 2 2 L 0 12 Z" fill="#f97316"/></g>`,
    feather: (x, y, k, c, i) => `<g transform="translate(${x} ${y}) rotate(${(i * 47) % 120 - 60}) scale(${k})"><path d="M 0 -16 C 10 -6, 8 8, 0 16 C -8 8, -10 -6, 0 -16 Z" fill="${c}" stroke="${OUT}" stroke-width="2"/><path d="M 0 -14 L 0 20" stroke="${OUT}" stroke-width="1.6"/></g>`,
    ram: (x, y, k, c) => RAM_ICON(x, y, 0.3 * k, c),
    noSign: (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><circle r="12" fill="#fff" stroke="#e11d2e" stroke-width="5"/><path d="M -8 -8 L 8 8" stroke="#e11d2e" stroke-width="5"/></g>`,
    trophy: (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M -3 2 L 3 2 L 2 10 L 6 13 L -6 13 L -2 10 Z" fill="#cfd6e0" stroke="${OUT}" stroke-width="2"/><ellipse cx="0" cy="-4" rx="8" ry="6" fill="#8b4a22" stroke="${OUT}" stroke-width="2" transform="rotate(-25)"/></g>`,
    planet: (x, y, k, c) => `<g transform="translate(${x} ${y}) scale(${k})"><circle r="10" fill="${c}" stroke="${OUT}" stroke-width="2.5"/><ellipse rx="17" ry="5" fill="none" stroke="#fff7c2" stroke-width="2.5" transform="rotate(-20)"/></g>`,
    flame: (x, y, k, c) => `<path d="M ${x} ${y - 20 * k} C ${x + 14 * k} ${y - 4 * k}, ${x + 10 * k} ${y + 12 * k}, ${x} ${y + 12 * k} C ${x - 10 * k} ${y + 12 * k}, ${x - 14 * k} ${y - 4 * k}, ${x} ${y - 20 * k} Z" fill="${c}" stroke="${OUT}" stroke-width="2.5"/><path d="M ${x} ${y - 6 * k} C ${x + 6 * k} ${y + 2 * k}, ${x + 4 * k} ${y + 10 * k}, ${x} ${y + 10 * k} C ${x - 4 * k} ${y + 10 * k}, ${x - 6 * k} ${y + 2 * k}, ${x} ${y - 6 * k} Z" fill="#ffe14d"/>`,
    cloud: (x, y, k, c) => puff(x - 14 * k, y, k * 1.3, c, 0.9),
  };

  // ---------- POSES: [key, name, rarity, L, R, sway, aura?] (angles like ram.js) ----------
  const glow = (c, o = 0.35) => `<circle cx="256" cy="262" r="236" fill="${c}" opacity="${o}"/>`;
  const POSES_X = [
    ["bummed", "Bummed Out", C, -12, 12, 1], ["excited", "Too Excited", C, 70, -70, 22], ["confused", "Head Scratcher", C, 0, -110, 4],
    ["puffed", "Puffed Up", C, -40, 40, 1], ["nervous", "Nervous Wiggle", C, 20, -20, 14], ["heythere", "Hey There", C, 0, -100, 16],
    ["lefty", "Lefty Wave", C, 100, 0, 10], ["reach", "Reach Out", C, 0, -60, 6], ["holla", "Holla", C, 60, 0, 8],
    ["jazz", "Jazz Hands", C, 110, -110, 12], ["huggy", "Bring It In", C, 25, -25, 2], ["stiffarm", "Stiff Arm", C, -20, -90, 3],
    ["salute", "Salute", C, 0, -130, 2], ["askq", "Got a Question", C, 165, 0, 3], ["vibing", "Vibing", C, 10, -10, 30],
    ["sassy", "One Hand Sass", C, -30, 0, 2], ["halfshrug", "Half Shrug", C, 45, 0, 6], ["thinking", "Deep Thoughts", C, -20, -40, 2],
    ["bigmad", "Big Mad", C, -45, 45, 20], ["hangry", "Hangry", C, 30, -100, 18], ["chillin", "Chillin", C, -25, -25, 4],
    ["overhere", "Over Here!", C, 150, -60, 10], ["snowangel", "Snow Angel", C, 75, -75, 0], ["strut", "Turkey Strut", C, 35, -35, 26],
    ["dab", "Dab", R, 140, -50, 6], ["firstdown", "First Down", R, 0, -90, 2], ["itsgood", "It's Good!", R, 170, -170, 0],
    ["pumped", "Pumped", R, 120, -60, 20], ["bellylaugh", "Belly Laugh", R, -20, 20, 28], ["swoon", "Swoon", R, 150, -10, 4],
    ["shimmy", "Shimmy", E, 50, -50, 34], ["victorylap", "Victory Lap", E, 100, -160, 14], ["twerk", "Twerk Ready", E, -50, 50, 30],
    ["mistletoe", "Mistletoe Reach", E, 0, -175, 2], ["ragequit", "Rage Quit", E, 160, -160, 40], ["gimme", "Gimme Ruts", E, 80, -20, 8],
    ["heisman", "Heisman", L, -20, -95, 2, `<path d="M 380 0 L 512 0 L 512 140 Z" fill="#fff7c2" opacity=".16"/>` + [[430, 60], [470, 120], [400, 30]].map(([x, y]) => sparkle(x, y, 9, "#fff7c2")).join("")],
    ["gobble", "Gobble Gobble", L, 80, -80, 20, ringAt(9, 230, 120, Math.PI, 256, 300).map(([x, y, i]) => icon.feather(x, y, 1.6, ["#c2410c", "#a16207", "#7c2d12"][i % 3], i)).join("")],
    ["whosehouse", "WHOSE HOUSE?", L, 165, -165, 6, glow("#1f55d6", 0.25) + `<g opacity=".9">${txt("WHOSE", 256, 70, 46, GOLD)}${txt("HOUSE", 256, 500, 46, GOLD)}</g>`],
    ["zen", "Zen Mode", L, 50, -50, 0, [200, 160, 120].map((r, i) => `<circle cx="256" cy="262" r="${r + 30}" fill="none" stroke="#7fd0ff" stroke-width="4" opacity="${0.25 + i * 0.12}"/>`).join("")],
    ["ascension", "Ascension", M, 130, -130, 2, `<defs><linearGradient id="pz_asc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7c2" stop-opacity=".8"/><stop offset="1" stop-color="#fff7c2" stop-opacity="0"/></linearGradient></defs>` +
      Array.from({ length: 9 }, (_, i) => `<path d="M ${206 + i * 12} 0 L ${100 + i * 40} 512 L ${130 + i * 40} 512 Z" fill="url(#pz_asc)" opacity=".35"/>`).join("") +
      ringAt(8, 210, 60, 0, 256, 500).map(([x, y]) => icon.cloud(x, y, 1.2, "#fff")).join("") + [[90, 120], [420, 90], [70, 300], [450, 280]].map(([x, y]) => sparkle(x, y, 10, "#fff7c2")).join("")],
    ["holdthedoor", "Hold the Door", M, 90, -90, 0, `<rect x="36" y="30" width="440" height="470" rx="6" fill="#5a3a22" stroke="${OUT}" stroke-width="9"/><rect x="66" y="56" width="380" height="444" fill="#1a1208"/>` +
      `<rect x="66" y="56" width="380" height="444" fill="#ffd27a" opacity=".18"/><circle cx="420" cy="290" r="10" fill="${GOLD}" stroke="${OUT}" stroke-width="4"/>` + txt("HODOR'S", 256, 48, 22, "#fff3d6")],
  ];
  for (const [k, n, r, L1, R1, sw, aura] of POSES_X) { POSES[k] = { L: L1, R: R1, s: sw }; item(`pose_${k}`, n, "pose", r, aura ? { aura } : {}); }

  // ---------- BACKGROUNDS ----------
  const overlay = {
    dots: (c) => Array.from({ length: 64 }, (_, i) => `<circle cx="${(i % 8) * 64 + 32}" cy="${Math.floor(i / 8) * 64 + 32}" r="9" fill="${c}"/>`).join(""),
    stripes: (c) => Array.from({ length: 9 }, (_, i) => `<rect x="${i * 64 - 20}" y="-40" width="26" height="600" fill="${c}" transform="rotate(20 256 256)"/>`).join(""),
    hearts: (c) => Array.from({ length: 30 }, (_, i) => heart((i * 97) % 500 + 6, (i * 61) % 480 + 16, 1.2, c)).join("").replaceAll(`stroke="${OUT}"`, 'stroke="none"'),
    checks: (c) => Array.from({ length: 64 }, (_, i) => ((i + Math.floor(i / 8)) % 2 ? `<rect x="${(i % 8) * 64}" y="${Math.floor(i / 8) * 64}" width="64" height="64" fill="${c}"/>` : "")).join(""),
    yard: (c) => Array.from({ length: 11 }, (_, i) => `<rect x="0" y="${i * 48 + 10}" width="512" height="4" fill="${c}"/>`).join(""),
    plaid: (c) => Array.from({ length: 8 }, (_, i) => `<rect x="${i * 64 + 20}" y="0" width="22" height="512" fill="${c}"/><rect x="0" y="${i * 64 + 20}" width="512" height="22" fill="${c}"/>`).join(""),
  };
  const sky = (top, bottom, id) => `<defs><linearGradient id="bgx_${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="512" height="512" fill="url(#bgx_${id})"/>`;
  const goalpost = `<path d="M 256 512 L 256 330 M 150 330 L 362 330 M 150 330 L 150 90 M 362 330 L 362 90" stroke="#ffd400" stroke-width="14" stroke-linecap="round" fill="none"/>`;
  const pumpkins = [60, 170, 340, 450].map((x, i) => icon.pumpkin(x, 470 - (i % 2) * 10, 2.4)).join("");
  add("bg", [
    ["pumpkinspice", "Pumpkin Spice", C, solid("#b8571a", "#d9752e")], ["mint", "Mint Condition", C, solid("#4fb89a", "#7fd6bd")],
    ["lavender", "Lavender Calm", C, solid("#8a76c9", "#a897e0")], ["bluemood", "Blue Mood", C, solid("#2a4a7a", "#3a5f96") + overlay.dots("#ffffff14")],
    ["envy", "Green With Envy", C, solid("#3f7a2a", "#55993a")], ["peach", "Peachy", C, solid("#f2a07b", "#ffbd9b")],
    ["bubblegum", "Bubblegum", C, solid("#ff7fb6", "#ff9fca") + overlay.dots("#ffffff22")], ["valentine", "Valentine", C, solid("#c81e4a", "#e23a64") + overlay.hearts("#ffffff26")],
    ["shamrock", "Lucky Green", C, solid("#118a3e", "#1fa850") + overlay.stripes("#ffffff12")], ["flannel", "Flannel", C, `<rect width="512" height="512" fill="#9b1c1c"/>` + overlay.plaid("#00000040")],
    ["checkered", "Checkered Flag", C, `<rect width="512" height="512" fill="#f5f5f2"/>` + overlay.checks("#222")], ["yardlines", "Yard Lines", C, `<rect width="512" height="512" fill="#2c6e33"/>` + overlay.yard("#ffffff55")],
    ["goalpost", "Goal Post", C, sky("#7fc3ff", "#cfe9ff", "gp") + `<rect y="430" width="512" height="82" fill="#2f7d3a"/>` + goalpost],
    ["pumpkinpatch", "Pumpkin Patch", C, sky("#f2a65a", "#ffd9a0", "pp") + `<rect y="440" width="512" height="72" fill="#6b4423"/>` + pumpkins],
    ["cozy", "Cozy Night In", C, solid("#3a2a4a", "#4b3860") + stars(20, "#ffe9b0")], ["salty", "Salty", C, solid("#d9dde3", "#f2f4f7") + overlay.dots("#9aa3b233")],
    ["sunny", "Sunny Disposition", C, rays("#ffd34d", "#ffe17a", 12)], ["midnightblue", "Midnight Blue", C, solid("#0e1a3a", "#162650") + stars(24)],
    ["fireworks", "Fireworks Finale", L, `<rect width="512" height="512" fill="#0b0f2a"/>${stars(30)}` + [[120, 140, "#ff5ec4"], [380, 110, "#ffd84a"], [256, 230, "#6bff9a"], [90, 330, "#4ad8ff"], [420, 300, "#ff6a3c"]].map(([x, y, c]) =>
      Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return `<path d="M ${f1(x + Math.cos(a) * 14)} ${f1(y + Math.sin(a) * 14)} L ${f1(x + Math.cos(a) * 58)} ${f1(y + Math.sin(a) * 58)}" stroke="${c}" stroke-width="5" stroke-linecap="round"/><circle cx="${f1(x + Math.cos(a) * 64)}" cy="${f1(y + Math.sin(a) * 64)}" r="4" fill="${c}"/>`; }).join("")).join("")],
    ["sofi", "SoFi Golden Hour", M, sky("#2a1a5e", "#ff9a3c", "sofi") + `<circle cx="256" cy="330" r="110" fill="#ffd36b" opacity=".85"/>` +
      `<path d="M 0 360 C 120 300, 392 300, 512 360 L 512 512 L 0 512 Z" fill="#1a1530"/><path d="M 20 352 C 130 296, 382 296, 492 352" stroke="#fff" stroke-width="5" fill="none" opacity=".6"/>` +
      Array.from({ length: 12 }, (_, i) => `<rect x="${30 + i * 40}" y="370" width="20" height="8" fill="#ffd36b" opacity=".7"/>`).join("") +
      [[60, 300], [450, 290]].map(([x, y]) => `<path d="M ${x} 512 C ${x + 4} 440, ${x - 6} 380, ${x + 4} ${y}" stroke="#120f22" stroke-width="10" fill="none"/>` + [-50, -20, 20, 50].map((d) => `<path d="M ${x + 4} ${y} q ${d} -24 ${d * 1.6} 10" stroke="#120f22" stroke-width="9" fill="none" stroke-linecap="round"/>`).join("")).join("")],
    ["heavensgate", "Heaven's Gate", M, sky("#bfe6ff", "#fff7e0", "hg") + rays("none", "#ffffff40", 20) +
      `<path d="M 130 512 L 130 200 Q 256 90 382 200 L 382 512" fill="none" stroke="${GOLD}" stroke-width="16"/>` + Array.from({ length: 9 }, (_, i) => `<path d="M ${150 + i * 26} 512 L ${150 + i * 26} ${210 - Math.sin((i / 8) * Math.PI) * 60}" stroke="${GOLD}" stroke-width="6"/>`).join("") +
      ringAt(10, 260, 50, 0, 256, 500).map(([x, y]) => icon.cloud(x, y, 1.8, "#fff")).join("")],
  ], (svg) => ({ svg }));

  // ---------- AURAS: ring of icons. [key, name, rarity, icon, colors, count, size, front?, extraBack] ----------
  const ringOf = (fn, colors, n, k, phase = 0, rx = 224, ry = 210) => ringAt(n, rx, ry, phase).map(([x, y, i]) => fn(x, y, k * (1 + (i % 3) * 0.18), colors[i % colors.length], i)).join("");
  const AURAS_X = [
    ["confetti", "Confetti Pop", C, icon.confetti, ["#ffd400", "#5b8cff", "#ff5ec4", "#5ee08f"], 16, 1.2], ["bubbles", "Bubbly", C, icon.bubble, ["#7fd0ff"], 12, 1.2],
    ["sweaty", "Sweating Bullets", C, icon.tear, ["#7fd0ff"], 8, 1], ["questions", "Confused", C, icon.glyph("?"), ["#ffd400", "#fff"], 9, 1.1],
    ["sleepy", "Sleepy", C, icon.glyph("Z"), ["#bfd4ff", "#fff"], 8, 1.1], ["veins", "Big Mad", C, icon.vein, ["#ff3b3b"], 7, 1.3],
    ["tears", "Crybaby", C, icon.tear, ["#4ab0ff", "#7fd0ff"], 10, 1.2], ["leaves", "Fall Leaves", C, icon.leaf, ["#f97316", "#dc2626", "#ca8a04"], 12, 1],
    ["pumpkins", "Pumpkin Ring", C, icon.pumpkin, ["#f97316"], 8, 1.3], ["snowballs", "Snowball Fight", C, icon.snowball, ["#fff"], 10, 1.1],
    ["shamrocks", "Lucky", C, icon.clover, ["#22c55e", "#16a34a"], 10, 1.1], ["footballs", "Footballs", C, icon.football, ["#8b4a22"], 9, 1.2],
    ["exclaim", "Shook", C, icon.glyph("!"), ["#ff3b3b", "#ffd400"], 9, 1.2], ["kisses", "Kissed Up", C, icon.lips, ["#e11d48"], 9, 1],
    ["peaches", "Peachy Keen", C, icon.peach, ["#ffab76"], 8, 1.2], ["eggplants", "Big Energy", C, icon.eggplant, ["#7c3aed"], 8, 1.2],
    ["chilis", "Spicy", C, icon.chili, ["#dc2626", "#f97316"], 9, 1.1], ["sparkles", "Sparkly", C, icon.spark, ["#fff7c2", "#fff"], 12, 1],
    ["rainy", "Rain Cloud Mood", C, icon.tear, ["#7fb8ff"], 14, 0.8], ["bats", "Spooky Bats", C, icon.bat, ["#2b2b33"], 8, 1.2],
    ["ghosts", "Boo Crew", C, icon.ghost, ["#fff"], 7, 1.3], ["eggs", "Egg Hunt", C, icon.egg, ["#f9a8d4", "#93c5fd", "#fde68a", "#86efac"], 9, 1.1],
    ["candycorn", "Candy Corn", C, icon.candy, ["#fff"], 10, 1.1], ["feathers", "Feather Duster", C, icon.feather, ["#c2410c", "#a16207", "#7c2d12"], 10, 1.2],
    ["stars_small", "Seeing Stars", R, icon.star, ["#ffd400", "#fff"], 10, 0.8], ["smitten", "Smitten", R, icon.heart, ["#ff2fa0", "#ff9ccf", "#e11d48"], 14, 1.2],
    ["fuming", "Fuming", R, icon.puff, ["#cbd5e1", "#94a3b8"], 10, 1.3, glow("#ff3b3b", 0.12)], ["halloween", "Halloween Night", R, (x, y, k, c, i) => (i % 2 ? icon.bat(x, y, k, "#2b2b33") : icon.pumpkin(x, y, k)), [""], 10, 1.3, glow("#7c3aed", 0.18)],
    ["tdconfetti", "Touchdown Party", R, (x, y, k, c, i) => (i % 3 ? icon.confetti(x, y, k, c, i) : icon.football(x, y, k, "#8b4a22", i)), [GOLD, "#5b8cff", "#fff"], 18, 1.3],
    ["chiliheat", "Too Hot", R, icon.flame, ["#ff6a1a", "#ff3b3b"], 10, 0.9, glow("#ff6a1a", 0.15)], ["rutsrain", "Ruts Rain", R, icon.coin, ["#ffc82c"], 12, 1.1],
    ["thunder", "Thunderstruck", E, icon.bolt, ["#ffd400"], 10, 1.3, ringAt(6, 240, 220, 0.4).map(([x, y]) => icon.cloud(x, y, 1.4, "#64748b")).join("")],
    ["lovebomb", "Love Bomb", E, icon.heart, ["#ff2fa0", "#ff5e8f", "#fff"], 18, 1.5, glow("#ff5ec4", 0.18)], ["ramrush", "Rams Rush", E, icon.ram, [GOLD, "#5b8cff"], 9, 1, glow("#1f55d6", 0.18)],
    ["fireworks", "Fireworks", E, (x, y, k, c, i) => Array.from({ length: 8 }, (_, j) => { const a = (j / 8) * Math.PI * 2; return `<path d="M ${f1(x + Math.cos(a) * 5 * k)} ${f1(y + Math.sin(a) * 5 * k)} L ${f1(x + Math.cos(a) * 16 * k)} ${f1(y + Math.sin(a) * 16 * k)}" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`; }).join(""), ["#ff5ec4", "#ffd84a", "#6bff9a", "#4ad8ff"], 9, 1.3],
    ["forbidden", "Forbidden Name", E, icon.noSign, [""], 8, 1.3, glow("#e11d2e", 0.12)],
    ["trophies", "Trophy Case", L, icon.trophy, [""], 9, 1.7, glow("#ffd400", 0.16)], ["holyglow", "Holy Glow", L, icon.spark, ["#fff7c2"], 14, 1.2, glow("#fff7c2", 0.3) + `<ellipse cx="256" cy="70" rx="80" ry="16" fill="none" stroke="#ffe27a" stroke-width="10" opacity=".7"/>`],
    ["hellfire", "Hellfire", L, icon.flame, ["#ff3b1a", "#ff6a1a", "#ffb01a"], 16, 1.3, glow("#ff2a00", 0.2)],
    ["galaxybrain", "Galaxy Brain", M, (x, y, k, c, i) => (i % 2 ? icon.planet(x, y, k, c) : star5(x, y, 9 * k, "#fff7c2")), ["#a66bff", "#4ad8ff", "#ff5ec4", "#ffd84a"], 12, 1.3,
      `<circle cx="256" cy="262" r="240" fill="#2a0f5e" opacity=".35"/>${stars(50)}<ellipse cx="256" cy="150" rx="120" ry="40" fill="#a66bff" opacity=".3"/>`],
    ["goldrush", "Gold Rush", M, (x, y, k, c, i) => (i % 2 ? icon.coin(x, y, k * 1.2, "#ffc82c") : sparkle(x, y, 10 * k, "#fff7c2")), [""], 16, 1.2, rays("none", "#ffd84a22", 24)],
  ];
  for (const [k, n, r, fn, colors, num, size, back = ""] of AURAS_X) item(`aura_${k}`, n, "aura", r, { back, front: ringOf(fn, colors, num, size, 0.2) });

  // ---------- FLEECE ----------
  add("fleece", [
    ["pumpkin", "Pumpkin", C, "#e8782a"], ["cranberry", "Cranberry", C, "#a3213a"], ["lavender", "Lavender", C, "#b9a6e8"], ["peach", "Peach Fuzz", C, "#ffbf96"],
    ["sage", "Sage", C, "#a3b89a"], ["sky", "Sky", C, "#9fd3ff"], ["lemon", "Lemon", C, "#ffe86b"], ["charcoal", "Charcoal", C, "#4a4a55"],
    ["blush", "Blush", C, "#f6b6c4"], ["rust", "Rust", C, "#b5562c"], ["ocean", "Ocean", C, "#2a7fb8"], ["forest", "Forest", C, "#2f6b3a"],
    ["wine", "Wine Night", C, "#6e1f3a"], ["coral", "Coral", C, "#ff7f6b"], ["butter", "Butter", C, "#fff0b3"], ["seafoam", "Seafoam", C, "#9ff0d0"],
  ], (fill) => ({ fill }));
  const FP = [
    ["stripes", "Candy Stripe", C, pat("fp_stripes", 20, 20, "#fff", `<rect width="10" height="20" fill="#ff9ccf"/>`)],
    ["flannel", "Flannel", C, pat("fp_flannel", 40, 40, "#9b1c1c", `<rect x="10" width="10" height="40" fill="#00000040"/><rect y="10" width="40" height="10" fill="#00000040"/><rect x="26" width="3" height="40" fill="#ffffff30"/>`)],
    ["hearts", "Sweetheart", C, pat("fp_hearts", 30, 30, "#ffd6e5", `<path d="M 15 22 C 6 16, 8 8, 15 12 C 22 8, 24 16, 15 22 Z" fill="#ff5e8f"/>`)],
    ["laces", "Laces Out", C, pat("fp_laces", 30, 30, "#8b4a22", `<path d="M 9 15 L 21 15 M 12 11 l 0 8 M 15 11 l 0 8 M 18 11 l 0 8" stroke="#fff" stroke-width="2"/>`)],
    ["argyle", "Argyle", C, pat("fp_argyle", 40, 40, "#1f3a7a", `<path d="M 20 0 L 40 20 L 20 40 L 0 20 Z" fill="#ffc82c"/><path d="M 0 0 L 40 40 M 40 0 L 0 40" stroke="#fff" stroke-width="1.5" opacity=".6"/>`)],
    ["aurora", "Northern Lights", L, `<linearGradient id="fp_aurora" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f2a5e"/><stop offset=".35" stop-color="#2ee8a5"/><stop offset=".65" stop-color="#7a5cff"/><stop offset="1" stop-color="#0f2a5e"/></linearGradient>`],
    ["opal", "Starlight Opal", M, `<linearGradient id="fp_opal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8f7ff"/><stop offset=".25" stop-color="#ffd1f0"/><stop offset=".5" stop-color="#c9f7e1"/><stop offset=".75" stop-color="#d9d1ff"/><stop offset="1" stop-color="#fff3d1"/></linearGradient>`],
    ["molten", "Molten Gold", M, `<radialGradient id="fp_molten" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#fff7c2"/><stop offset=".35" stop-color="#ffc82c"/><stop offset=".7" stop-color="#e06a00"/><stop offset="1" stop-color="#7a2a00"/></radialGradient>`],
  ];
  for (const [k, n, r, defs] of FP) item(`fleece_${k}`, `${n} Fleece`, "fleece", r, { fill: `url(#fp_${k})`, defs });
  for (const k of ["pumpkin", "cranberry", "lavender", "peach", "sage", "sky", "lemon", "charcoal", "blush", "rust", "ocean", "forest", "wine", "coral", "butter", "seafoam"]) h.ITEMS[`fleece_${k}`].name += " Fleece";

  // ---------- HORNS ----------
  const HC = [["charcoal", "Charcoal", "#4a4a55", "#1f1f26"], ["rose", "Rosy", "#f2a7b8", "#c26b80"], ["mint", "Minty", "#9fe8c4", "#4fae84"], ["sky", "Sky", "#9fd3ff", "#4a8fc8"], ["pumpkin", "Pumpkin", "#f08a3a", "#b0521a"]];
  const HS = { curl: "Big Curl", small: "Lil Curl", sweep: "Sweepback" };
  for (const shape of Object.keys(HS)) for (const [ck, cn, color, ridge] of HC) item(`horns_${shape}_${ck}`, `${cn} ${HS[shape]} Horns`, "horns", C, { shape, color, ridge });
  item("horns_storm", "Storm Horns", "horns", M, { get art() {
    const zaps = [[60, 150], [40, 230], [130, 96], [100, 290]].map(([x, y], i) => bolt(x, y, 0.9 + (i % 2) * 0.3, "#7fe7ff")).join("");
    return hornLayer({ shape: "curl", path: SHARP_PATHS.curl, point: true, color: "#3a4a6b", ridge: "#7fe7ff" }) + zaps + mirror(zaps);
  } });
  item("horns_hellfire", "Hellfire Horns", "horns", M, { get art() {
    const fl = [[150, 40], [120, 70], [176, 70]].map(([x, y], i) => icon.flame(x, y, 1.1 - i * 0.2, i ? "#ff6a1a" : "#ff3b1a")).join("");
    return hornLayer({ shape: "goat", path: HORN_PATHS.goat, point: true, color: "#1a1a1f", ridge: "#ff3b1a" }) + fl + mirror(fl);
  } });

  // ---------- SHIRTS (each design comes in 3 cuts) ----------
  const chestTxt = (a, b, c1) => (bd) => b ? txt(a, bd.chest[0], bd.chest[1] + 2, 24, c1) + txt(b, bd.chest[0], bd.chest[1] + 28, 24, c1) : txt(a, bd.chest[0], bd.chest[1] + 16, 30, c1);
  const sequins = (c, c2) => Array.from({ length: 120 }, (_, i) => `<circle cx="${110 + (i % 15) * 21 + (Math.floor(i / 15) % 2) * 10}" cy="${290 + Math.floor(i / 15) * 22}" r="7" fill="${i % 3 ? c : c2}" opacity=".9"/>`).join("");
  h.shirtCuts("salty", "SALTY Tee", [C, C, C], { fill: "#d9dde3", collar: "#9aa3b2", deco: chestTxt("SALTY", "", "#3a4a6b") });
  h.shirtCuts("bigmad", "BIG MAD Tee", [C, C, C], { fill: "#b91c1c", collar: "#7f1d1d", deco: chestTxt("BIG MAD", "", "#fff") });
  h.shirtCuts("vpmeat", "VP OF MEAT Tee", [C, C, C], { fill: "#7c2d12", collar: "#431407", deco: chestTxt("VP OF", "MEAT", "#ffd9b3") });
  h.shirtCuts("hodorsmom", "HODOR'S MOM Tee", [C, C, C], { fill: "#334155", collar: "#1e293b", deco: chestTxt("HODOR'S", "MOM", "#fff") });
  h.shirtCuts("blessed", "BLESSED Tee", [C, C, C], { fill: "#fff7e0", collar: GOLD, deco: chestTxt("BLESSED", "", "#b8860b") });
  h.shirtCuts("sequin", "Gold Sequin Shirt", [L, L, L], { fill: "#b8860b", collar: "#fff3b0", sleeve: "#ffc82c", pattern: sequins("#ffc82c", "#fff3b0") });
  h.shirtCuts("drip", "Diamond Drip Shirt", [M, M, L], { fill: "#9fd8f0", collar: "#fff", sleeve: "#bfefff", pattern: sequins("#e6f7ff", "#ffffff") +
    Array.from({ length: 10 }, (_, i) => sparkle(130 + i * 28, 300 + (i * 37) % 120, 8, "#fff")).join("") });

  // ---------- HEAD ----------
  const headband = (c, c2) => `<rect x="180" y="176" width="152" height="22" rx="8" fill="${c}" ${S}/>${c2 ? `<rect x="186" y="183" width="140" height="7" fill="${c2}"/>` : ""}`;
  add("head", [
    ["cap_red", "Red Cap", C, capArt("#dc2626", "#991b1b")], ["cap_green", "Green Cap", C, capArt("#16a34a", "#166534")], ["cap_pink", "Pink Cap", C, capArt("#ff6fae", "#db2777")],
    ["cap_white", "White Cap", C, capArt("#f5f5f2", BLUE)], ["cap_orange", "Orange Cap", C, capArt("#f97316", "#c2410c")],
    ["beanie_red", "Red Beanie", C, beanieArt("#dc2626", "#fff")], ["beanie_green", "Green Beanie", C, beanieArt("#16a34a", "#dc2626")], ["beanie_pink", "Pink Beanie", C, beanieArt("#ff6fae", "#fff")],
    ["beanie_orange", "Pumpkin Beanie", C, beanieArt("#f97316", "#2b2b33")], ["beanie_purple", "Purple Beanie", C, beanieArt("#7c3aed", "#ffd400")],
    ["headband_pink", "Pink Headband", C, headband("#ff6fae")], ["headband_red", "Red Headband", C, headband("#dc2626", "#fff")], ["headband_green", "Green Headband", C, headband("#16a34a")],
    ["headband_white", "White Headband", C, headband("#f5f5f2", BLUE)], ["headband_stripe", "Striped Sweatband", C, headband(BLUE, GOLD)],
    ["laurel", "Gold Laurel Wreath", L, [-1, 1].map((sd) => Array.from({ length: 6 }, (_, i) => { const a = Math.PI - (i / 6) * 1.2, x = 256 + sd * Math.cos(a) * -80, y = 176 - Math.sin(a) * 50 + i * 2;
      return `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="14" ry="7" fill="#ffc82c" stroke="${OUT}" stroke-width="3.5" transform="rotate(${f1(sd * (30 - i * 12))} ${f1(x)} ${f1(y)})"/>`; }).join("")).join("")],
    ["jester", "Jester Hat", L, `<path d="M 186 160 C 160 110, 120 100, 104 128 C 140 120, 170 136, 200 150 Z M 326 160 C 352 110, 392 100, 408 128 C 372 120, 342 136, 312 150 Z" fill="#7c3aed" ${S}/>` +
      `<path d="M 200 160 C 210 90, 302 90, 312 160 Z" fill="${GOLD}" ${S}/><path d="M 256 96 C 250 60, 230 40, 214 44 C 236 56, 244 80, 246 110 Z" fill="#dc2626" ${S}/>` +
      [[104, 128], [408, 128], [214, 44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="${GOLD}" ${S6}/>`).join("") + `<rect x="190" y="150" width="132" height="22" rx="8" fill="#2b2b33" ${S}/>`],
    ["firecrown", "Crown of Fire", M, `<path d="M 192 160 L 180 92 L 222 126 L 256 74 L 290 126 L 332 92 L 320 160 Z" fill="#2b2b33" ${S}/>` +
      [[180, 86, 1], [256, 66, 1.3], [332, 86, 1], [222, 118, 0.7], [290, 118, 0.7]].map(([x, y, k]) => icon.flame(x, y, k, "#ff4a1a")).join("") + `<rect x="188" y="146" width="136" height="24" rx="6" fill="#ff6a1a" ${S}/>`],
    ["galaxybrain", "Galaxy Brain", M, `<path d="M 192 168 C 170 110, 210 60, 256 66 C 302 60, 342 110, 320 168 Z" fill="#ff9ccf" ${S}/>` +
      `<path d="M 256 70 L 256 160 M 216 100 q 20 10 10 30 M 296 100 q -20 10 -10 30 M 206 140 q 20 -6 30 6 M 306 140 q -20 -6 -30 6" stroke="#d9468f" stroke-width="5" fill="none" stroke-linecap="round"/>` +
      `<circle cx="256" cy="112" r="94" fill="#a66bff" opacity=".22"/>` + [[176, 64], [340, 70], [256, 30], [150, 120], [366, 124]].map(([x, y], i) => i % 2 ? sparkle(x, y, 9, "#fff7c2") : icon.planet(x, y, 0.8, "#4ad8ff")).join("")],
  ], (svg) => ({ svg }));

  // ---------- EYES ----------
  const brow = (dL, dR, c = "#2b1a10", w = 9) => `<path d="M 196 ${222 + dL[0]} L 246 ${222 + dL[1]}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/><path d="M 266 ${222 + dR[0]} L 316 ${222 + dR[1]}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const lens2 = (c, x = 0) => `<circle cx="222" cy="252" r="28" fill="${c}" ${S}/><circle cx="290" cy="252" r="28" fill="${c}" ${S}/>${x}`;
  const both = (fn) => fn(222) + fn(290);
  add("eyes", [
    ["shades_red", "Red Shades", C, glasses("#7a0f1a")], ["shades_blue", "Blue Shades", C, glasses("#0f2a7a")], ["shades_pink", "Pink Shades", C, glasses("#c02a7a", "#ff9ccf")],
    ["shades_green", "Green Shades", C, glasses("#0f5a2a")], ["shades_orange", "Sunset Shades", C, glasses("#c2410c", "#2b2b33")],
    ["round_red", "Red Round Specs", C, glasses("rgba(255,80,80,.35)", "#b91c1c", "round")], ["round_blue", "Blue Round Specs", C, glasses("rgba(80,140,255,.35)", BLUE, "round")],
    ["round_gold", "Gold Round Specs", C, glasses("rgba(255,210,80,.3)", "#c48a00", "round")], ["round_green", "Grinch Specs", C, glasses("rgba(80,200,120,.35)", "#166534", "round")],
    ["round_purple", "Grape Specs", C, glasses("rgba(160,100,255,.35)", "#6d28d9", "round")],
    ["brows_angry", "Angry Brows", C, brow([-6, 10], [10, -6])], ["brows_worried", "Worried Brows", C, brow([8, -8], [-8, 8])], ["brows_raised", "Raised Brow", C, brow([0, 0], [-16, -12])],
    ["unibrow", "Unibrow", C, `<path d="M 192 222 C 230 208, 282 208, 320 222" stroke="#2b1a10" stroke-width="12" fill="none" stroke-linecap="round"/>`],
    ["sleepy", "Sleepy Lids", C, both((x) => `<path d="M ${x - 26} 250 C ${x - 20} 228, ${x + 20} 228, ${x + 26} 250 Z" fill="#c9a77a" stroke="${OUT}" stroke-width="5"/>`)],
    ["teardrop", "Single Tear", C, icon.tear(212, 292, 1.1, "#7fd0ff")], ["bags", "Eye Bags", C, both((x) => `<path d="M ${x - 20} 276 q 20 12 40 0" stroke="#7a5a8a" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>`)],
    ["lashes", "Big Lashes", C, both((x) => [-18, -6, 6, 18].map((d) => `<path d="M ${x + d} 232 l ${d / 3} -14" stroke="${OUT}" stroke-width="5" stroke-linecap="round"/>`).join(""))],
    ["pumpkin", "Pumpkin Specs", C, glasses("#f97316", "#2b2b33", "round")], ["snowflake", "Snowflake Shades", C, glasses("#1d4ed8", "#fff") + flake(222, 252, 9) + flake(290, 252, 9)],
    ["candycane", "Candy Cane Specs", C, glasses("rgba(255,255,255,.2)", "#e11d2e", "round")], ["football", "Laces Specs", C, glasses("#8b4a22", "#2b2b33") + both((x) => `<path d="M ${x - 10} 252 L ${x + 10} 252 M ${x - 5} 248 l 0 8 M ${x} 248 l 0 8 M ${x + 5} 248 l 0 8" stroke="#fff" stroke-width="2.5"/>`)],
    ["wink", "Wink", C, `<path d="M 270 254 q 20 -14 40 0" stroke="${OUT}" stroke-width="8" fill="none" stroke-linecap="round"/>`],
    ["crying", "Ugly Crying", R, both((x) => `<path d="M ${x - 6} 276 C ${x - 10} 320, ${x - 4} 360, ${x - 12} 400" stroke="#7fd0ff" stroke-width="12" fill="none" stroke-linecap="round" opacity=".85"/>`)],
    ["dizzy", "Dizzy", R, both((x) => `<path d="M ${x} 252 m -2 0 a 2 2 0 1 1 4 0 a 6 6 0 1 1 -10 0 a 10 10 0 1 1 18 0 a 14 14 0 1 1 -26 0" fill="#fff" stroke="${OUT}" stroke-width="4"/>`)],
    ["stareyes", "Star Eyes", R, both((x) => star5(x, 252, 20, "#ffd400"))], ["swimgoggles", "Swim Goggles", R, `<path d="M 180 252 L 332 252" stroke="#2563eb" stroke-width="8"/>` + lens2("rgba(80,200,255,.45)")],
    ["anime", "Anime Sparkle Eyes", E, both((x) => `<ellipse cx="${x}" cy="252" rx="22" ry="28" fill="#2a1a5e" ${S6}/><ellipse cx="${x}" cy="262" rx="16" ry="14" fill="#6b4cff"/><circle cx="${x - 8}" cy="242" r="8" fill="#fff"/><circle cx="${x + 8}" cy="262" r="4" fill="#fff"/>`)],
    ["heartpupils", "Heart Eyes", E, both((x) => `<circle cx="${x}" cy="252" r="24" fill="#fff" ${S6}/>` + heart(x, 250, 1.5, "#ff2fa0"))],
    ["vr", "VR Headset", E, `<rect x="176" y="222" width="160" height="62" rx="16" fill="#2b2b33" ${S}/><rect x="186" y="232" width="140" height="42" rx="10" fill="#4ad8ff" opacity=".5"/><path d="M 176 250 L 150 246 M 336 250 L 362 246" stroke="#2b2b33" stroke-width="10"/>`],
    ["cyclops", "Cyclops Visor", E, `<path d="M 180 238 L 332 238 L 326 268 L 186 268 Z" fill="#111" ${S}/><rect x="190" y="246" width="132" height="12" rx="6" fill="#ff2a2a"/><rect x="190" y="246" width="132" height="12" rx="6" fill="#ff2a2a" opacity=".4" transform="scale(1 1)"/>`],
    ["laser_blue", "Ice Laser Eyes", L, `<path d="M 228 257 L 0 470 L 0 512 L 40 512 Z M 284 257 L 512 470 L 512 512 L 472 512 Z" fill="#4ad8ff" opacity=".85"/><circle cx="228" cy="257" r="16" fill="#e6fbff"/><circle cx="284" cy="257" r="16" fill="#e6fbff"/>`],
    ["laser_pink", "Pink Laser Eyes", L, `<path d="M 228 257 L 0 470 L 0 512 L 40 512 Z M 284 257 L 512 470 L 512 512 L 472 512 Z" fill="#ff2fa0" opacity=".85"/><circle cx="228" cy="257" r="16" fill="#ffe6f4"/><circle cx="284" cy="257" r="16" fill="#ffe6f4"/>`],
    ["diamondshades", "Diamond Shades", L, glasses("#9fd8f0", "#e6f7ff") + [[200, 236], [312, 236], [256, 240]].map(([x, y]) => sparkle(x, y, 8, "#fff")).join("")],
    ["fireeyes", "Fire Eyes", L, both((x) => `<circle cx="${x}" cy="254" r="22" fill="#ff6a1a" opacity=".5"/>` + icon.flame(x, 252, 1.2, "#ff4a1a"))],
    ["galaxy", "Galaxy Eyes", M, both((x) => `<circle cx="${x}" cy="252" r="26" fill="#1a0f40" ${S6}/><circle cx="${x - 6}" cy="248" r="14" fill="#a66bff" opacity=".6"/><circle cx="${x + 8}" cy="258" r="9" fill="#ff5ec4" opacity=".6"/>` + sparkle(x - 8, 244, 5) + sparkle(x + 10, 260, 3))],
    ["thirdeye", "Third Eye", M, `<ellipse cx="256" cy="196" rx="30" ry="20" fill="#fff" ${S6}/><circle cx="256" cy="196" r="13" fill="#a66bff"/><circle cx="256" cy="196" r="6" fill="${OUT}"/><circle cx="252" cy="192" r="3" fill="#fff"/>` +
      `<ellipse cx="256" cy="196" rx="54" ry="40" fill="#ffd84a" opacity=".2"/>` + [[206, 170], [306, 170], [256, 150]].map(([x, y]) => sparkle(x, y, 7, "#fff7c2")).join("")],
  ], (svg) => ({ svg }));

  // ---------- NOSE ----------
  const studs = (c) => `<circle cx="226" cy="306" r="4.5" fill="${c}" stroke="${OUT}" stroke-width="2.5"/><circle cx="286" cy="306" r="4.5" fill="${c}" stroke="${OUT}" stroke-width="2.5"/>`;
  const ring2 = (c) => ring(c, 9, 4) + `<g transform="translate(0 6)">${ring(c, 13, 4)}</g>`;
  const gem = (c) => `<path d="M 256 ${314 + 22} l 6 -6 l -6 -6 l -6 6 Z" fill="${c}" stroke="${OUT}" stroke-width="3"/>`;
  const strip = (c) => `<rect x="222" y="286" width="68" height="16" rx="7" fill="${c}" stroke="${OUT}" stroke-width="4"/>`;
  add("nose", [
    ["ring_rose", "Rose Gold Ring", C, ring("#e8a48a")], ["ring_copper", "Copper Ring", C, ring("#c46a32")], ["ring_pink", "Pink Ring", C, ring("#ff6fae")], ["ring_green", "Green Ring", C, ring("#22c55e")],
    ["ring_red", "Red Ring", C, ring("#dc2626")], ["ring_purple", "Purple Ring", C, ring("#7c3aed")], ["ring_white", "White Ring", C, ring("#f5f5f2")], ["ring_orange", "Orange Ring", C, ring("#f97316")],
    ["studs_silver", "Silver Studs", C, studs("#cfd6e0")], ["studs_pink", "Pink Studs", C, studs("#ff6fae")], ["studs_blue", "Blue Studs", C, studs("#3b82f6")],
    ["studs_black", "Black Studs", C, studs("#2b2b33")], ["studs_red", "Red Studs", C, studs("#dc2626")], ["studs_green", "Green Studs", C, studs("#22c55e")],
    ["double_silver", "Double Silver Rings", C, ring2("#cfd6e0")], ["double_black", "Double Black Rings", C, ring2("#2b2b33")],
    ["clown", "Clown Nose", C, `<circle cx="256" cy="310" r="24" fill="#e11d2e" stroke="${OUT}" stroke-width="5"/><circle cx="248" cy="302" r="6" fill="#fff" opacity=".6"/>`],
    ["booger", "Booger", C, `<path d="M 236 318 q 4 12 -2 20 q -6 -4 -4 -12 Z" fill="#9bc53d" stroke="${OUT}" stroke-width="2.5"/>`],
    ["runny", "Runny Nose", C, `<path d="M 274 318 C 278 330, 272 342, 276 352 C 284 344, 282 330, 276 318 Z" fill="#bfe6ff" stroke="${OUT}" stroke-width="2.5"/>`],
    ["strip", "Breathe Strip", C, strip("#e9d3b4")], ["strip_blue", "Blue Breathe Strip", C, strip(BLUE)], ["bridge", "Bridge Piercing", C, `<circle cx="244" cy="230" r="4.5" fill="#cfd6e0" stroke="${OUT}" stroke-width="2.5"/><circle cx="268" cy="230" r="4.5" fill="#cfd6e0" stroke="${OUT}" stroke-width="2.5"/>`],
    ["chain", "Nose Chain", R, `<circle cx="226" cy="306" r="4.5" fill="#ffc82c" stroke="${OUT}" stroke-width="2.5"/><path d="M 226 308 C 200 340, 170 330, 150 300" stroke="#ffc82c" stroke-width="3" fill="none" stroke-dasharray="3 2"/>`],
    ["pig", "Pig Snout", R, `<ellipse cx="256" cy="312" rx="34" ry="24" fill="#ff9cb8" stroke="${OUT}" stroke-width="6"/><ellipse cx="244" cy="312" rx="6" ry="9" fill="#c2577a"/><ellipse cx="268" cy="312" rx="6" ry="9" fill="#c2577a"/>`],
    ["heartring", "Heart Ring", R, ring("#ff5e8f") + heart(256, 334, 0.9, "#ff2fa0")], ["double_gold", "Double Gold Rings", R, ring2("#ffc82c")],
    ["bull_silver", "Silver Bull Ring", R, ring("#cfd6e0", 19, 7)], ["strip_gold", "Gold Breathe Strip", R, strip("#ffc82c")],
    ["spikes", "Septum Spikes", E, `<path d="M 238 318 L 226 330 L 240 324 Z M 274 318 L 286 330 L 272 324 Z" fill="#cfd6e0" stroke="${OUT}" stroke-width="3" stroke-linejoin="round"/>` + ring("#cfd6e0", 11, 5)],
    ["candycane", "Candy Cane Ring", E, ring("#fff", 12, 6) + `<path d="M ${256 - 7.4} 314 A 12 12 0 1 0 ${256 + 7.4} 314" fill="none" stroke="#e11d2e" stroke-width="6" stroke-dasharray="4 4"/>`],
    ["footballring", "Football Ring", E, ring("#ffc82c") + icon.football(256, 338, 0.8, "#8b4a22", 0)], ["ruby", "Ruby Ring", E, ring("#ffc82c", 11, 5, gem("#e11d48"))],
    ["emerald", "Emerald Ring", E, ring("#ffc82c", 11, 5, gem("#10b981"))], ["blingchain", "Bling Chain", E, studs("#bfefff") + `<path d="M 226 308 C 240 330, 272 330, 286 308" stroke="#e6f7ff" stroke-width="4" fill="none" stroke-dasharray="3 2"/>`],
    ["bull_diamond", "Diamond Bull Ring", L, ring("#e6f7ff", 19, 7) + sparkle(276, 340, 7) + sparkle(238, 330, 5)], ["flaming", "Flaming Ring", L, ring("#ff6a1a", 13, 6) + icon.flame(256, 344, 0.8, "#ff4a1a")],
    ["bull_rainbow", "Rainbow Bull Ring", L, ring("url(#fp_rainbow)", 19, 7)],
    ["infinity", "Infinity Rings", M, ring("#ffc82c", 13, 5) + `<g transform="translate(0 10)">${ring("#e6f7ff", 17, 5)}</g>` + sparkle(286, 344, 8, "#fff7c2") + sparkle(226, 350, 6, "#fff7c2")],
    ["stack", "Champion Ring Stack", M, [0, 8, 16].map((d, i) => `<g transform="translate(0 ${d})">${ring(["#ffc82c", "#cfd6e0", "#ffc82c"][i], 11 + i * 4, 5)}</g>`).join("") + gem("#bfefff").replace("336", "352")],
  ], (svg) => ({ svg }));
  h.ITEMS.nose_bull_rainbow.defs = h.rainbowDefs;

  // ---------- MOUTH ----------
  const guard = (c, o = 1) => `<path d="M 232 340 Q 258 360 284 336 L 282 348 Q 258 364 234 350 Z" fill="${c}" fill-opacity="${o}" stroke="${OUT}" stroke-width="5"/>`;
  const paci = (c, c2) => `<circle cx="256" cy="344" r="22" fill="${c}" ${S}/><circle cx="256" cy="344" r="9" fill="#fff"/><path d="M 236 362 q 20 26 40 0" fill="none" stroke="${c2}" stroke-width="6"/>`;
  const mouthLine = (d, w = 7) => `<path d="${d}" stroke="${OUT}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  const grill2 = (c, g) => grillArt(c) + `<path d="M 244 348 l 4 -4 l 4 4 l -4 4 Z M 266 346 l 4 -4 l 4 4 l -4 4 Z" fill="${g}" stroke="${OUT}" stroke-width="2"/>`;
  add("mouth", [
    ["guard_red", "Red Mouthguard", C, guard("#dc2626")], ["guard_green", "Green Mouthguard", C, guard("#22c55e")], ["guard_pink", "Pink Mouthguard", C, guard("#ff6fae")],
    ["guard_black", "Black Mouthguard", C, guard("#2b2b33")], ["guard_white", "White Mouthguard", C, guard("#f5f5f2")], ["guard_clear", "Clear Mouthguard", C, guard("#bfe6ff", 0.5)],
    ["paci_green", "Green Pacifier", C, paci("#86efac", "#16a34a")], ["paci_purple", "Purple Pacifier", C, paci("#c4b5fd", "#7c3aed")], ["paci_gold", "Gold Pacifier", C, paci("#fde68a", "#c48a00")],
    ["grin", "Big Grin", C, `<path d="M 222 334 Q 256 380 290 334 Z" fill="#fff" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>`],
    ["frown", "Frown", C, mouthLine("M 230 356 Q 256 330 282 356")], ["smirk", "Smirk", C, mouthLine("M 236 346 Q 262 354 284 334")],
    ["gritted", "Gritted Teeth", C, `<rect x="226" y="334" width="60" height="22" rx="6" fill="#fff" stroke="${OUT}" stroke-width="5"/><path d="M 226 345 L 286 345 M 241 334 l 0 22 M 256 334 l 0 22 M 271 334 l 0 22" stroke="${OUT}" stroke-width="2.5"/>`],
    ["shocked", "Shocked O", C, `<ellipse cx="256" cy="348" rx="14" ry="18" fill="#5a1a2a" stroke="${OUT}" stroke-width="5"/>`],
    ["pout", "Pouty Lip", C, `<ellipse cx="256" cy="350" rx="20" ry="10" fill="#ff8fa8" stroke="${OUT}" stroke-width="5"/>`],
    ["bucktooth", "Buck Teeth", C, mouthLine("M 232 340 Q 256 350 280 340") + `<rect x="246" y="340" width="10" height="14" rx="2" fill="#fff" stroke="${OUT}" stroke-width="3"/><rect x="256" y="340" width="10" height="14" rx="2" fill="#fff" stroke="${OUT}" stroke-width="3"/>`],
    ["drool", "Drool", C, mouthLine("M 234 342 Q 256 354 278 342") + `<path d="M 272 346 C 274 362, 270 372, 274 384 C 282 376, 280 360, 276 346 Z" fill="#bfe6ff" stroke="${OUT}" stroke-width="2.5"/>`],
    ["gaptooth", "Gap Tooth", C, `<path d="M 226 336 Q 256 370 286 336 Z" fill="#fff" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/><rect x="252" y="336" width="8" height="12" fill="${OUT}"/>`],
    ["kissy", "Kissy Face", C, icon.lips(256, 346, 1.2, "#ff5e8f", 0) + heart(292, 330, 0.8, "#ff2fa0")],
    ["straw", "Juice Box Straw", C, `<path d="M 262 344 L 300 300" stroke="#ff6fae" stroke-width="7" stroke-linecap="round"/>`],
    ["candycorn", "Candy Corn Teeth", C, `<path d="M 226 336 Q 256 370 286 336 Z" fill="#fff" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>` + [236, 250, 264, 278].map((x) => `<path d="M ${x - 5} 338 L ${x + 5} 338 L ${x} 350 Z" fill="#f97316"/>`).join("")],
    ["drumstick", "Turkey Drumstick", C, `<g transform="translate(290 350) rotate(-25)"><ellipse cx="18" cy="0" rx="22" ry="15" fill="#a8703f" stroke="${OUT}" stroke-width="5"/><path d="M -4 0 L -24 0" stroke="#fff" stroke-width="8" stroke-linecap="round"/></g>`],
    ["pipe", "Fancy Pipe", R, `<path d="M 264 346 L 300 356" stroke="#3a2412" stroke-width="7" stroke-linecap="round"/><path d="M 296 344 L 322 344 L 318 372 C 312 380, 302 380, 298 372 Z" fill="#7c4a22" stroke="${OUT}" stroke-width="5"/>${icon.puff(318, 320, 0.8, "#e5e7eb")}`],
    ["swirlpop", "Swirl Lollipop", R, `<path d="M 270 344 L 312 380" stroke="#fff" stroke-width="5"/><circle cx="318" cy="386" r="20" fill="#fff" stroke="${OUT}" stroke-width="5"/><path d="M 318 386 m -2 0 a 2 2 0 1 1 4 0 a 6 6 0 1 1 -10 0 a 10 10 0 1 1 18 0 a 14 14 0 1 1 -26 0" fill="none" stroke="#ff2fa0" stroke-width="4"/>`],
    ["goldtooth", "Gold Tooth", R, `<path d="M 226 336 Q 256 370 286 336 Z" fill="#fff" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/><rect x="262" y="336" width="12" height="13" fill="#ffc82c" stroke="${OUT}" stroke-width="2"/>`],
    ["fangs_vamp", "Vampire Fangs", E, mouthLine("M 230 340 Q 256 352 282 340") + `<path d="M 238 342 L 242 362 L 247 344 Z M 266 344 L 271 362 L 275 342 Z" fill="#fff" stroke="${OUT}" stroke-width="3" stroke-linejoin="round"/>`],
    ["partyhorn", "Party Horn", E, `<path d="M 262 344 L 330 330 L 330 360 Z" fill="#ff5ec4" stroke="${OUT}" stroke-width="5" stroke-linejoin="round"/><path d="M 330 345 C 360 330, 370 370, 400 350" stroke="#ffd400" stroke-width="10" fill="none" stroke-linecap="round"/>`],
    ["rose", "Rose in Teeth", E, `<path d="M 200 350 L 290 336" stroke="#15803d" stroke-width="6" stroke-linecap="round"/><path d="M 240 338 l 8 -10 l 4 12 Z" fill="#15803d"/><circle cx="296" cy="334" r="16" fill="#e11d48" stroke="${OUT}" stroke-width="5"/><path d="M 290 330 q 6 -6 12 2 q -6 6 -12 -2" stroke="#9f1239" stroke-width="3" fill="none"/>`],
    ["cigar", "Victory Cigar", E, `<rect x="262" y="338" width="64" height="14" rx="6" fill="#7c4a22" stroke="${OUT}" stroke-width="5"/><rect x="276" y="338" width="10" height="14" fill="#c8102e"/><circle cx="326" cy="345" r="5" fill="#ff6a1a"/>${icon.puff(330, 316, 0.9, "#e5e7eb")}`],
    ["bubblepipe", "Bubble Pipe", E, `<path d="M 264 346 L 300 356" stroke="#ff6fae" stroke-width="7" stroke-linecap="round"/><circle cx="310" cy="356" r="12" fill="#ff6fae" stroke="${OUT}" stroke-width="5"/>` + [[330, 320, 1.2], [350, 296, 0.9], [318, 290, 0.7]].map(([x, y, k]) => icon.bubble(x, y, k, "#7fd0ff")).join("")],
    ["sparkler", "Sparkler", E, `<path d="M 266 346 L 320 300" stroke="#9aa3b2" stroke-width="4"/>` + [0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2; return `<path d="M 320 300 l ${f1(Math.cos(a) * 18)} ${f1(Math.sin(a) * 18)}" stroke="#ffd400" stroke-width="3" stroke-linecap="round"/>`; }).join("") + sparkle(320, 300, 8, "#fff")],
    ["grill_ruby", "Ruby Grill", L, grill2("#ffc82c", "#e11d48")], ["grill_emerald", "Emerald Grill", L, grill2("#cfd6e0", "#10b981")],
    ["firebreath", "Fire Breath", L, `<path d="M 262 344 C 300 320, 360 330, 420 300 C 400 340, 440 360, 400 380 C 360 370, 300 370, 262 352 Z" fill="#ff6a1a" stroke="${OUT}" stroke-width="5"/><path d="M 270 346 C 310 336, 350 344, 390 330 C 380 350, 390 360, 370 366 C 340 360, 300 358, 270 350 Z" fill="#ffe14d"/>`],
    ["rainbowpuke", "Rainbow Puke", M, ["#ff4d4d", "#ff9a3c", "#ffe94d", "#5ee08f", "#4d9bff", "#a66bff"].map((c, i) => `<path d="M ${246 + i * 4} 346 C ${250 + i * 4} 400, ${230 + i * 8} 450, ${200 + i * 22} 512" stroke="${c}" stroke-width="10" fill="none" stroke-linecap="round"/>`).join("") + sparkle(200, 470, 9) + sparkle(320, 490, 7)],
    ["goldenkiss", "Golden Kiss", M, icon.lips(256, 346, 1.5, "#ffc82c", 0) + [[300, 320], [210, 326], [322, 360]].map(([x, y], i) => i % 2 ? sparkle(x, y, 8, "#fff7c2") : heart(x, y, 0.9, "#ffc82c")).join("")],
  ], (svg) => ({ svg }));
  h.ITEMS.mouth_rainbowpuke.defs = h.rainbowDefs;

  // ---------- NECK ----------
  add("neck", [
    ["bandana_green", "Green Bandana", C, bandana("#16a34a")], ["bandana_pink", "Pink Bandana", C, bandana("#ff6fae")], ["bandana_purple", "Purple Bandana", C, bandana("#7c3aed", "#ffd400")],
    ["bandana_orange", "Orange Bandana", C, bandana("#f97316", "#2b2b33")], ["bandana_white", "White Bandana", C, bandana("#f5f5f2", BLUE)],
    ["tie_green", "Green Tie", C, tie("#16a34a")], ["tie_gold", "Gold Tie", C, tie(GOLD)], ["tie_black", "Black Tie", C, tie("#2b2b33")], ["tie_pink", "Pink Tie", C, tie("#ff6fae")],
    ["bowtie_red", "Red Bow Tie", C, tie("#dc2626", true)], ["bowtie_black", "Black Bow Tie", C, tie("#2b2b33", true)], ["bowtie_blue", "Blue Bow Tie", C, tie(BLUE, true)],
    ["bowtie_green", "Green Bow Tie", C, tie("#16a34a", true)], ["bowtie_holly", "Holly Bow Tie", C, tie("#dc2626", true, `<circle cx="248" cy="314" r="4" fill="#16a34a"/><circle cx="264" cy="314" r="4" fill="#16a34a"/>`)],
  ], (svg) => ({ svg }));
  const cape = (c, trim = "") => `<path d="M 180 310 L 120 480 L 392 480 L 332 310 Z" fill="${c}" ${S}/>${trim}`;
  add("neck", [
    ["cape_purple", "Purple Cape", E, cape("#7c3aed")], ["cape_black", "Black Cape", E, cape("#1f1f26", `<path d="M 180 310 L 120 480 L 392 480 L 332 310" fill="none" stroke="#dc2626" stroke-width="6"/>`)],
    ["cape_royal", "Royal Cape", L, cape("#b91c1c", `<path d="M 124 470 L 388 470" stroke="#fff" stroke-width="18"/>${[150, 200, 256, 312, 362].map((x) => `<circle cx="${x}" cy="470" r="3" fill="#111"/>`).join("")}`)],
  ], (behind) => ({ svg: "", behind }));
  add("neck", [
    ["chain_platinum", "Platinum Chain", L, chain("#e5e7eb", 14, true, `<circle cx="256" cy="400" r="30" fill="#e5e7eb" ${S}/>${star5(256, 400, 16, "#fff")}`)],
    ["chain_ruts", "Ruts Chain", M, chain("#ffc82c", 16, true, `<circle cx="256" cy="404" r="38" fill="#ffc82c" ${S}/><text x="256" y="420" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="44" fill="#7a5200">R</text>`) + sparkle(296, 380, 8, "#fff7c2") + sparkle(220, 420, 6, "#fff7c2")],
    ["locket", "Hodor's Mom Locket", M, chain("#ffc82c", 9, false, `<path d="M 256 404 C 222 380, 230 350, 256 366 C 282 350, 290 380, 256 404 Z" fill="#ffc82c" ${S}/>${txt("MOM", 256, 384, 11, "#7a5200")}`) + sparkle(284, 360, 7, "#fff7c2")],
  ], (svg) => ({ svg }));
  // ---------- ARMS: art(w, side) for one upper arm ----------
  const stripeBand = (c, c2, hh = 14) => (w) => band(c, hh)(w) + `<rect x="${-(w / 2 + 3)}" y="-2" width="${w + 6}" height="4" fill="${c2}"/>`;
  const floatie = (c, c2) => (w) => `<ellipse rx="${w / 2 + 13}" ry="12" fill="${c}" stroke="${OUT}" stroke-width="5"/><ellipse rx="${w / 2 - 1}" ry="5" fill="${c2}"/>`;
  const beads = (cs) => (w) => Array.from({ length: 7 }, (_, i) => `<circle cx="${f1(-w / 2 - 2 + (i * (w + 4)) / 6)}" cy="0" r="4.5" fill="${cs[i % cs.length]}" stroke="${OUT}" stroke-width="2"/>`).join("");
  const ARMS_X = [
    ["band_red", "Red Armbands", C, band("#dc2626")], ["band_green", "Green Armbands", C, band("#16a34a")], ["band_pink", "Pink Armbands", C, band("#ff6fae")],
    ["band_purple", "Purple Armbands", C, band("#7c3aed")], ["band_orange", "Orange Armbands", C, band("#f97316")], ["band_black", "Black Armbands", C, band("#2b2b33")],
    ["band_white", "White Armbands", C, band("#f5f5f2")], ["band_teal", "Teal Armbands", C, band("#14b8a6")], ["band_brown", "Leather Armbands", C, band("#7c4a22")],
    ["band_navy", "Navy Armbands", C, band("#1e3a8a")], ["band_yellow", "Yellow Armbands", C, band("#facc15")], ["band_gray", "Gray Armbands", C, band("#9aa3b2")],
    ["stripe_bluegold", "Rams Stripe Bands", C, stripeBand(BLUE, GOLD)], ["stripe_redwhite", "Candy Stripe Bands", C, stripeBand("#dc2626", "#fff")],
    ["stripe_greenred", "Holiday Stripe Bands", C, stripeBand("#16a34a", "#dc2626")], ["stripe_blackwhite", "Ref Stripe Bands", C, stripeBand("#fff", "#111")],
    ["stripe_pinkwhite", "Pink Stripe Bands", C, stripeBand("#ff6fae", "#fff")], ["stripe_orangeblack", "Spooky Stripe Bands", C, stripeBand("#f97316", "#111")],
    ["stripe_purplegold", "Purple Stripe Bands", C, stripeBand("#7c3aed", "#ffd400")], ["stripe_navywhite", "Sailor Stripe Bands", C, stripeBand("#1e3a8a", "#fff")],
    ["beads_rainbow", "Bead Bracelets", C, beads(["#ff4d4d", "#ffd400", "#5ee08f", "#4d9bff"])], ["beads_bluegold", "Rams Beads", C, beads([BLUE, GOLD])],
    ["tape", "Athletic Tape", C, (w) => `<rect x="${-(w / 2 + 2)}" y="-12" width="${w + 4}" height="24" fill="#f5f5f2" stroke="${OUT}" stroke-width="3"/><path d="M ${-w / 2} -4 L ${w / 2} -4 M ${-w / 2} 4 L ${w / 2} 4" stroke="#d1d5db" stroke-width="2"/>`],
    ["rubber", "Rubber Bracelets", C, (w) => [-8, 0, 8].map((y, i) => `<rect x="${-(w / 2 + 3)}" y="${y - 3}" width="${w + 6}" height="6" rx="3" fill="${["#ffd400", "#ff6fae", "#4ad8ff"][i]}" stroke="${OUT}" stroke-width="2"/>`).join("")],
    ["sweatband", "Terry Sweatbands", C, (w) => band("#f5f5f2", 20)(w) + `<rect x="${-(w / 2 + 3)}" y="-3" width="${w + 6}" height="6" fill="#dc2626"/>`],
    ["floatie_pink", "Pink Floaties", R, floatie("#ff6fae", "#db2777")], ["floatie_green", "Green Floaties", R, floatie("#5ee08f", "#16a34a")],
    ["floatie_blue", "Blue Floaties", R, floatie("#7fd0ff", "#2563eb")], ["floatie_yellow", "Duckie Floaties", R, floatie("#ffe14d", "#e0a800")],
    ["friendship", "Friendship Bracelets", R, beads(["#ff9ccf", "#c4b5fd", "#86efac", "#fde68a"])], ["biceptape", "Bicep Tape", R, (w) => band("#f5f5f2", 16)(w) + txt("12", 0, 6, 14, BLUE)],
    ["spiked", "Spiked Bands", R, (w) => band("#111", 14)(w) + [-1, 0, 1].map((i) => `<path d="M ${i * w / 3 - 4} -7 L ${i * w / 3} -17 L ${i * w / 3 + 4} -7 Z" fill="#cfd6e0" stroke="${OUT}" stroke-width="2"/>`).join("")],
    ["rosegold", "Rose Gold Bands", R, band("#e8a48a", 14)],
    ["diamond", "Diamond Bands", E, (w) => band("#e6f7ff", 16)(w) + sparkle(-w / 4, 0, 6) + sparkle(w / 4, 0, 6)], ["flame", "Flame Bands", E, (w) => band("#2b2b33", 16)(w) + icon.flame(0, -6, 0.6, "#ff6a1a")],
    ["hearts", "Heart Bands", E, (w) => band("#ff6fae", 16)(w) + heart(0, -2, 0.7, "#e11d48")], ["lights", "Holiday Light Bands", E, (w) => band("#14532d", 8)(w) + [-1, 0, 1].map((i) => `<ellipse cx="${i * w / 3}" cy="7" rx="4" ry="6" fill="${["#ff3b3b", "#ffd400", "#3b8bff"][i + 1]}" stroke="${OUT}" stroke-width="2"/>`).join("")],
    ["sweater", "Ugly Sweater Cuffs", E, (w) => band("#b91c1c", 20)(w) + `<path d="M ${-w / 2} 0 l 6 -6 l 6 6 l 6 -6 l 6 6 l 6 -6 l 6 6" stroke="#fff" stroke-width="2.5" fill="none" transform="translate(${w / 2 - 20} 0)"/>`],
    ["turkey", "Turkey Feather Cuffs", E, (w, side) => band("#a16207", 14)(w) + [0, 1, 2].map((i) => icon.feather(side * (w / 2 + 6 + i * 6), -10 + i * 6, 0.8, ["#c2410c", "#a16207", "#7c2d12"][i], i)).join("")],
    ["snake", "Gold Snake Coil", L, (w) => [-10, 0, 10].map((y) => `<ellipse cx="0" cy="${y}" rx="${w / 2 + 6}" ry="5" fill="none" stroke="${OUT}" stroke-width="9"/><ellipse cx="0" cy="${y}" rx="${w / 2 + 6}" ry="5" fill="none" stroke="#ffc82c" stroke-width="5"/>`).join("") + `<circle cx="${w / 2 + 8}" cy="-12" r="5" fill="#ffc82c" stroke="${OUT}" stroke-width="2.5"/>`],
    ["champ", "Championship Bands", L, (w) => band("#ffc82c", 20)(w) + star5(0, 0, 8, "#fff")], ["rainbow", "Rainbow Bands", L, (w) => ["#ff4d4d", "#ffe94d", "#5ee08f", "#4d9bff"].map((c, i) => `<rect x="${-(w / 2 + 3)}" y="${-10 + i * 5}" width="${w + 6}" height="5" fill="${c}"/>`).join("") + `<rect x="${-(w / 2 + 3)}" y="-10" width="${w + 6}" height="20" rx="4" fill="none" stroke="${OUT}" stroke-width="4"/>`],
    ["ice", "Ice Cuffs", L, (w) => band("#bfefff", 18)(w) + flake(0, 0, 7)], ["plasma", "Plasma Bands", L, (w) => `<rect x="${-(w / 2 + 8)}" y="-14" width="${w + 16}" height="28" rx="10" fill="#a66bff" opacity=".35"/>` + band("#6b4cff", 14)(w) + `<path d="M ${-w / 2} 0 q 6 -6 12 0 t 12 0 t 12 0 t 12 0" stroke="#e0d4ff" stroke-width="2.5" fill="none"/>`],
    ["wingcuffs", "Wing Cuffs", M, (w, side) => band("#ffc82c", 14)(w) + `<g transform="translate(${side * (w / 2 + 2)} 0) scale(${side} 1)"><path d="M 0 0 C 14 -20, 30 -24, 36 -14 C 28 -12, 22 -8, 18 -2 C 26 -4, 32 0, 30 6 C 20 4, 10 4, 0 4 Z" fill="#fff" stroke="${OUT}" stroke-width="3"/></g>` + sparkle(0, 0, 6, "#fff7c2")],
    ["saturn", "Saturn Rings", M, (w) => `<ellipse rx="${w / 2 + 22}" ry="9" fill="none" stroke="#a66bff" stroke-width="5" opacity=".9" transform="rotate(-14)"/><ellipse rx="${w / 2 + 30}" ry="12" fill="none" stroke="#ffd84a" stroke-width="3" transform="rotate(10)"/>` + sparkle(w / 2 + 20, -10, 6, "#fff7c2") + `<circle cx="${-w / 2 - 22}" cy="6" r="4" fill="#4ad8ff"/>`],
  ];
  for (const [k, n, r, art] of ARMS_X) item(`arms_${k}`, n, "arms", r, { art });

  // ---------- HAND ----------
  const sign = (lines, color) => {
    const widest = Math.max(...lines.map((l) => TEXT[l]?.w || 4));
    const size = Math.min(22, 128 / widest), lh = size * 1.12, top = -50 - lines.length * lh - 16;
    return `<path d="M 4 12 L 4 -50" stroke="#8a5a3c" stroke-width="7" stroke-linecap="round"/><rect x="-58" y="${top}" width="148" height="${lines.length * lh + 22}" rx="6" fill="#fff8ee" stroke="${OUT}" stroke-width="5"/>` +
      `<rect x="-52" y="${top + 6}" width="136" height="${lines.length * lh + 10}" rx="4" fill="none" stroke="${color}" stroke-width="3" stroke-dasharray="7 5"/>` + lines.map((l, i) => txt(l, 16, top + 11 + (i + 1) * lh - lh * 0.18, size, color)).join("");
  };
  add("hand", [
    ["sign_ruts", "Ruts Rich Sign", C, sign(["RUTS", "RICH"], "#a16207")], ["sign_hugs", "Free Hugs Sign", C, sign(["FREE", "HUGS"], "#db2777")],
    ["sign_feelings", "In My Feelings Sign", C, sign(["IN MY", "FEELINGS"], "#7c3aed")], ["sign_sofi", "SoFi Bound Sign", C, sign(["SOFI", "BOUND"], BLUE)],
    ["sign_fine", "It's Fine Sign", C, sign(["THIS IS", "FINE"], "#c2410c")], ["sign_noods", "Send Noods Sign", C, sign(["SEND", "NOODS"], "#b91c1c")],
    ["goldleg", "Golden Turkey Leg", L, `<ellipse cx="14" cy="-34" rx="22" ry="28" fill="#ffc82c" stroke="${OUT}" stroke-width="9"/><path d="M -2 -10 L -10 10" stroke="#fff7c2" stroke-width="10" stroke-linecap="round"/>` + sparkle(36, -60, 8, "#fff7c2")],
    ["rutsbag", "Bag of Ruts", M, `<path d="M -26 -6 C -36 -60, 36 -60, 26 -6 C 20 10, -20 10, -26 -6 Z" fill="#a8703f" ${S}/><path d="M -12 -54 L 12 -54 L 18 -70 L -18 -70 Z" fill="#a8703f" ${S6}/><path d="M -14 -54 L 14 -54" stroke="${GOLD}" stroke-width="6"/>` +
      `<text x="0" y="-16" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="30" fill="#ffc82c" stroke="${OUT}" stroke-width="2">R</text>` + icon.coin(26, -78, 0.9, "#ffc82c") + icon.coin(-30, -84, 0.7, "#ffc82c") + sparkle(34, -40, 7, "#fff7c2")],
    ["zeus", "Lightning Bolt", M, `<g transform="translate(0 -40) rotate(-10)">${bolt(0, 0, 3.4, "#ffd400")}</g><circle cx="0" cy="-40" r="46" fill="#7fe7ff" opacity=".2"/>` + sparkle(-30, -90, 8) + sparkle(30, -10, 6)],
  ], (svg) => ({ svg }));

  // ---------- FEET ----------
  add("feet", [
    ["cleat_green", "Green Cleats", C, cleat("#16a34a")], ["cleat_purple", "Purple Cleats", C, cleat("#7c3aed", "#ffd400")], ["cleat_orange", "Orange Cleats", C, cleat("#f97316", "#111")],
    ["cleat_teal", "Teal Cleats", C, cleat("#14b8a6")], ["cleat_gray", "Gray Cleats", C, cleat("#9aa3b2", BLUE)],
    ["sneaker_black", "Black Kicks", C, sneaker("#2b2b33", "#fff")], ["sneaker_pink", "Pink Kicks", C, sneaker("#ff9ccf", "#fff")], ["sneaker_green", "Grinch Kicks", C, sneaker("#16a34a", "#dc2626")],
    ["sneaker_gold", "Gold Runners", C, sneaker(GOLD, BLUE)], ["hightop_red", "Red High-Tops", C, hightop("#dc2626", "#fff")], ["hightop_black", "Black High-Tops", C, hightop("#2b2b33", "#fff")],
    ["socks", "Socks Only", C, `<path d="M -22 484 L -22 436 L 14 436 L 14 466 C 28 468, 34 476, 34 484 Z" fill="#f5f5f2" ${S}/><path d="M -22 446 L 14 446" stroke="${BLUE}" stroke-width="5"/>`],
    ["fuzzy", "Fuzzy Slippers", C, `<ellipse cx="6" cy="472" rx="34" ry="16" fill="#c4b5fd" ${S}/>` + Array.from({ length: 8 }, (_, i) => `<circle cx="${-22 + i * 8}" cy="${462 + (i % 2) * 4}" r="5" fill="#ddd6fe"/>`).join("")],
    ["sandals", "Socks & Sandals", C, `<rect x="-14" y="436" width="28" height="44" fill="#fff" ${S6}/><path d="M -26 484 L 34 484 L 34 478 L -26 478 Z" fill="#7c4a22" ${S6}/><path d="M -14 470 L 20 470" stroke="#7c4a22" stroke-width="6"/>`],
    ["pumpkinboots", "Pumpkin Boots", R, `<path d="M -22 484 L -22 440 L 14 440 L 14 466 C 28 468, 34 476, 34 484 Z" fill="#f97316" ${S}/><path d="M -10 444 l 0 36 M 4 444 l 0 36" stroke="#c2410c" stroke-width="3"/>`],
    ["holidaysocks", "Ugly Holiday Socks", R, `<rect x="-14" y="420" width="28" height="56" fill="#dc2626" ${S6}/><path d="M -14 432 l 7 -6 l 7 6 l 7 -6 l 7 6 M -14 450 l 28 0" stroke="#fff" stroke-width="3" fill="none"/><path d="M -24 484 C -24 470, 10 468, 30 476 L 30 484 Z" fill="#16a34a" ${S6}/>`],
    ["moonboots", "Moon Boots", E, `<path d="M -28 484 L -28 430 C -28 416, 22 416, 22 430 L 22 460 C 36 462, 42 474, 42 484 Z" fill="#e5e7eb" ${S}/><path d="M -28 452 L 22 452" stroke="#9aa3b2" stroke-width="5"/>`],
    ["lightup", "Light-Up Kicks", E, sneaker("#fff", "#ff2fa0") + [-20, -4, 12, 28].map((x, i) => `<circle cx="${x}" cy="482" r="4" fill="${["#ff2fa0", "#4ad8ff", "#5ee08f", "#ffd400"][i]}"/>`).join("") + `<ellipse cx="4" cy="488" rx="40" ry="6" fill="#ff2fa0" opacity=".3"/>`],
    ["platforms", "Platform Boots", E, `<path d="M -22 470 L -22 420 L 14 420 L 14 452 C 28 456, 34 462, 34 470 Z" fill="#111" ${S}/><rect x="-26" y="466" width="62" height="20" rx="4" fill="#ff2fa0" ${S6}/>`],
    ["hover", "Hover Hooves", M, `<path d="M -22 462 q 22 -18 44 0 l 0 10 l -44 0 Z" fill="#cfd6e0" ${S}/><ellipse cx="0" cy="490" rx="34" ry="7" fill="#4ad8ff" opacity=".7"/><ellipse cx="0" cy="490" rx="20" ry="4" fill="#e6fbff"/>` + sparkle(-30, 480, 5) + sparkle(30, 476, 4)],
    ["diamondcleats", "Diamond Cleats", M, cleat("#bfefff", "#fff") + sparkle(-10, 456, 7) + sparkle(20, 466, 5) + sparkle(-26, 470, 4)],
  ], (svg) => ({ svg }));

  // ---------- GEAR ----------
  const wing2 = (c, tip) => (b) => wings(c, tip);
  add("gear", [
    ["pads_red", "Red Shoulder Pads", C, { fn: pads("#dc2626", "#fff") }], ["pads_green", "Green Shoulder Pads", C, { fn: pads("#16a34a", "#dc2626") }],
    ["pads_pink", "Pink Shoulder Pads", C, { fn: pads("#ff6fae", "#fff") }], ["pads_purple", "Purple Shoulder Pads", C, { fn: pads("#7c3aed", "#ffd400") }],
    ["gloves_black", "Black Gloves", C, { fn: gloves("#2b2b33") }], ["gloves_pink", "Pink Gloves", C, { fn: gloves("#ff6fae") }],
    ["gloves_green", "Green Gloves", C, { fn: gloves("#16a34a") }], ["gloves_purple", "Purple Gloves", C, { fn: gloves("#7c3aed") }],
    ["bands_red", "Red Sweatbands", C, { fn: bands("#dc2626") }], ["bands_white", "White Sweatbands", C, { fn: bands("#f5f5f2") }],
    ["bands_black", "Black Sweatbands", C, { fn: bands("#2b2b33") }], ["bands_pink", "Pink Sweatbands", C, { fn: bands("#ff6fae") }],
    ["muff", "Hand Warmer", R, { fn: (b) => `<rect x="${b.handR[0] - 26}" y="${b.handR[1] - 20}" width="52" height="40" rx="18" fill="#3b4a6b" ${S}/><rect x="${b.handR[0] - 26}" y="${b.handR[1] - 4}" width="52" height="8" fill="${GOLD}"/>` }],
    ["cooler", "Cooler Backpack", R, { behind: `<rect x="186" y="296" width="140" height="110" rx="14" fill="#2563eb" ${S}/><rect x="186" y="296" width="140" height="24" rx="10" fill="#fff" ${S6}/>` }],
    ["plushie", "Emotional Support Plushie", R, { front: `<g transform="translate(116 420)"><circle r="26" fill="#d9b98a" ${S}/><circle cx="-18" cy="-20" r="10" fill="#d9b98a" ${S6}/><circle cx="18" cy="-20" r="10" fill="#d9b98a" ${S6}/><circle cx="-8" cy="-4" r="3.5" fill="${OUT}"/><circle cx="8" cy="-4" r="3.5" fill="${OUT}"/><ellipse cx="0" cy="6" rx="6" ry="4" fill="#8a5a3c"/>${heart(0, 18, 0.7, "#ff5e8f")}</g>` }],
    ["balloon", "Heart Balloon", R, { behind: `<path d="M 380 410 C 390 330, 400 260, 410 180" stroke="#9aa3b2" stroke-width="3" fill="none"/>${heart(410, 150, 4, "#ff2fa0")}` }],
    ["batwings", "Bat Wings", E, { behind: (() => {
      // one wing: arm bone up to the wrist, three finger bones out to the tips, membrane scalloped between them
      const w = `<path d="M 206 332 C 180 290, 140 236, 112 214 L 22 172 Q 50 222, 34 266 Q 74 278, 62 326 Q 118 318, 140 376 Q 176 352, 206 364 Z" fill="#3b3046" stroke="${OUT}" stroke-width="7" stroke-linejoin="round"/>
        <path d="M 206 332 C 180 290, 140 236, 112 214" fill="none" stroke="#1f1a26" stroke-width="7" stroke-linecap="round"/>
        <path d="M 112 214 L 24 174 M 112 214 L 36 264 M 112 214 L 64 324 M 112 214 L 140 374" fill="none" stroke="#1f1a26" stroke-width="4" stroke-linecap="round"/>
        <path d="M 112 214 q -6 -14 4 -22" fill="none" stroke="${OUT}" stroke-width="5" stroke-linecap="round"/>`;
      return w + mirror(w);
    })() }], ["butterfly", "Butterfly Wings", E, { behind: [1, -1].map((sd) => `<g transform="translate(256 0) scale(${sd} 1) translate(-256 0)"><path d="M 220 330 C 140 220, 40 240, 70 330 C 90 380, 170 370, 220 350 Z" fill="#ff9ccf" ${S}/><path d="M 220 360 C 160 380, 110 440, 150 460 C 190 470, 214 410, 224 370 Z" fill="#7fd0ff" ${S}/><circle cx="120" cy="300" r="14" fill="#fff" opacity=".7"/></g>`).join("") }],
    ["turkeyfan", "Turkey Tail Fan", E, { behind: Array.from({ length: 9 }, (_, i) => { const a = Math.PI + (i / 8) * Math.PI; return `<path d="M 256 380 L ${f1(256 + Math.cos(a) * 220 - 30)} ${f1(380 + Math.sin(a) * 210)} L ${f1(256 + Math.cos(a) * 220 + 30)} ${f1(380 + Math.sin(a) * 210)} Z" fill="${["#7c2d12", "#c2410c", "#ca8a04"][i % 3]}" ${S6}/>`; }).join("") }],
    ["seraph", "Seraph Wings", M, { behind: wings("#fff7e0") + `<g transform="translate(256 120) scale(.7) translate(-256 -300)">${wings("#ffe27a")}</g><g transform="translate(256 470) scale(.55 -.55) translate(-256 -300)">${wings("#fff")}</g>` }],
    ["rainbowwings", "Rainbow Wings", M, { behind: ["#ff4d4d", "#ffb84d", "#ffe94d", "#5ee08f", "#4d9bff", "#a66bff"].map((c, i) => `<g transform="translate(256 ${300 - i * 6}) scale(${1 - i * 0.08}) translate(-256 -300)">${wings(c)}</g>`).join("") + sparkle(60, 200, 10) + sparkle(450, 210, 10) }],
  ], (a) => a);

  // ---------- TATTOOS ----------
  const INK = "#1f2a5a";
  const at = (spot, fn, k = 1) => (b) => { const p = spot === "chest" ? [b.chest[0], b.chest[1] - 8] : b[spot]; return fn(p[0], p[1] + 6, k); };
  const TI = [["heart", "Heart", icon.heart], ["star", "Star", icon.star], ["bolt", "Bolt", (x, y, k) => bolt(x, y, k, INK)], ["football", "Football", (x, y, k) => icon.football(x, y, k, INK, 1)],
    ["note", "Music Note", (x, y, k) => note(x, y + 8, k, INK)], ["clover", "Clover", icon.clover], ["flame", "Flame", (x, y, k) => icon.flame(x, y, k, INK).replace("#ffe14d", "#3a4a8a")], ["pumpkin", "Jack-o", (x, y, k) => icon.pumpkin(x, y, k).replace(/#f97316|#c2410c|#4d7c0f/g, INK)]];
  const TS = [["bicepR", "Bicep", 1.1], ["bicepL", "Left Bicep", 1.1], ["chest", "Chest", 1.6]];
  for (const [ik, iname, fn] of TI) for (const [sk, sname, k] of TS) item(`tattoo_${ik}_${sk.toLowerCase()}`, `${iname} ${sname} Tattoo`, "tattoo", C, { fn: at(sk, (x, y, kk) => fn(x, y, kk, INK, 0), k) });
  add("tattoo", [
    ["lovehate", "Love/Hate Knuckles", R, (b) => txt("LOVE", b.handL[0], b.handL[1] + 4, 9, INK) + txt("HATE", b.handR[0], b.handR[1] + 4, 9, INK)],
    ["rose", "Rose Bicep", R, (b) => `<circle cx="${b.bicepR[0]}" cy="${b.bicepR[1]}" r="10" fill="#e11d48" stroke="${INK}" stroke-width="3"/><path d="M ${b.bicepR[0] - 4} ${b.bicepR[1]} q 4 -6 8 0" stroke="${INK}" stroke-width="2" fill="none"/><path d="M ${b.bicepR[0]} ${b.bicepR[1] + 10} l 0 14" stroke="#15803d" stroke-width="3"/>`],
    ["ruts", "RUTS Chest Ink", R, (b) => txt("RUTS", b.chest[0], b.chest[1] + 10, 26, INK)],
    ["mistletoe", "Mistletoe Lower Back", R, (b) => txt("MISTLETOE", b.chest[0], b.belt - 18, 11, "#15803d") + `<path d="M ${b.chest[0]} ${b.belt - 12} l 0 10 l -5 -5 M ${b.chest[0]} ${b.belt - 2} l 5 -5" stroke="#15803d" stroke-width="3" fill="none"/>`],
    ["candycorn", "Candy Corn Tat", R, (b) => icon.candy(b.bicepL[0], b.bicepL[1] + 4, 1.1, "", 0)],
    ["ramskull", "Ram Skull Chest", E, (b) => `<g transform="translate(${b.chest[0]} ${b.chest[1] - 4})"><path d="M -18 -10 C -18 -30, 18 -30, 18 -10 L 10 18 L -10 18 Z" fill="none" stroke="${INK}" stroke-width="4"/><circle cx="-7" cy="-8" r="5" fill="${INK}"/><circle cx="7" cy="-8" r="5" fill="${INK}"/>` +
      `<path d="M -16 -20 C -40 -40, -56 -10, -36 0 C -26 4, -24 -8, -32 -8 M 16 -20 C 40 -40, 56 -10, 36 0 C 26 4, 24 -8, 32 -8" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/></g>`],
    ["backwings", "Wing Shoulders", E, (b) => b.shoulders.map(([x, y], i) => { const s = i ? 1 : -1; return `<path d="M ${x} ${y + 18} C ${x + s * 20} ${y + 6}, ${x + s * 30} ${y + 14}, ${x + s * 34} ${y + 28} M ${x} ${y + 24} C ${x + s * 16} ${y + 18}, ${x + s * 24} ${y + 24}, ${x + s * 26} ${y + 34}" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`; }).join("")],
    ["fireball", "Flaming Football", E, (b) => icon.flame(b.chest[0], b.chest[1] - 18, 1.8, "#ff6a1a") + icon.football(b.chest[0], b.chest[1] + 6, 1.6, "#8b4a22", 2)],
    ["heartsleeve", "Heart Sleeve", E, (b) => [0.2, 0.45, 0.7].map((t) => { const x = b.bicepR[0] + (b.handR[0] - b.bicepR[0]) * t, y = b.bicepR[1] + (b.handR[1] - b.bicepR[1]) * t; return heart(x, y, 0.75, "#e11d48"); }).join("")],
    ["goldram", "Gold Leaf Ram", L, (b) => RAM_ICON(b.chest[0], b.chest[1] - 8, 0.9, "#ffc82c") + sparkle(b.chest[0] + 40, b.chest[1] - 30, 6, "#fff7c2")],
    ["rainbowsleeve", "Rainbow Sleeve", L, (b) => ["#ff4d4d", "#ffe94d", "#5ee08f", "#4d9bff"].map((c, i) => `<path d="${b.armL}" stroke="${c}" stroke-width="${Math.max(3, b.arm - 6 - i * 4)}" fill="none" stroke-linecap="round" opacity=".55"/>`).join("")],
    ["glowtribal", "Glow Tribal", L, (b) => [b.bicepL, b.bicepR].map(([x, y]) => `<path d="M ${x - 16} ${y} q 8 -10 16 0 q 8 10 16 0" stroke="#4ad8ff" stroke-width="10" fill="none" opacity=".35"/><path d="M ${x - 16} ${y} q 8 -10 16 0 q 8 10 16 0" stroke="#bff6ff" stroke-width="4" fill="none"/>`).join("")],
    ["runes", "Glowing Runes", M, (b) => [b.armL, b.armR].map((d) => `<path d="${d}" stroke="#a66bff" stroke-width="${b.arm + 2}" fill="none" stroke-linecap="round" opacity=".18"/><path d="${d}" stroke="#e0d4ff" stroke-width="3" fill="none" stroke-dasharray="2 6 8 6"/>`).join("") +
      `<g transform="translate(${b.chest[0]} ${b.chest[1] - 4})" stroke="#c4b5fd" stroke-width="3" fill="none"><circle r="22"/><path d="M 0 -22 L 0 22 M -19 -11 L 19 11 M 19 -11 L -19 11"/></g>`],
    ["holysleeve", "Holy Sleeve", M, (b) => [b.armL, b.armR].map((d) => `<path d="${d}" stroke="#fff7c2" stroke-width="${b.arm + 6}" fill="none" stroke-linecap="round" opacity=".22"/><path d="${d}" stroke="#ffc82c" stroke-width="3" fill="none" stroke-dasharray="10 5"/>`).join("") +
      `<g transform="translate(${b.chest[0]} ${b.chest[1] - 16})"><ellipse rx="24" ry="6" fill="none" stroke="#ffc82c" stroke-width="4"/></g>` + sparkle(b.chest[0], b.chest[1] + 10, 10, "#fff7c2")],
  ], (fn) => ({ fn }));

  // ---------- MARKS: [k, n, r, fn, face] ----------
  const facePaint = (c) => `<path d="M 196 270 l 40 -4 M 196 286 l 40 -4 M 196 302 l 40 -4 M 316 270 l -40 -4 M 316 286 l -40 -4 M 316 302 l -40 -4" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`;
  const stain = (c) => (b) => `<g transform="translate(${b.chest[0] + 20} ${b.chest[1] + 26})" fill="${c}" opacity=".85"><circle r="12"/><circle cx="12" cy="6" r="7"/><circle cx="-10" cy="10" r="5"/><circle cx="4" cy="20" r="4"/></g>`;
  const MK = [
    ["kiss", "Lipstick Kiss", C, () => icon.lips(316, 290, 1, "#e11d48", 1), true], ["pieface", "Pie Face", C, () => `<g fill="#fff7e8" stroke="#d9c7a8" stroke-width="3"><circle cx="236" cy="300" r="18"/><circle cx="262" cy="292" r="22"/><circle cx="286" cy="304" r="16"/><circle cx="250" cy="318" r="12"/></g>`, true],
    ["whipped", "Whipped Cream Nose", C, () => `<path d="M 240 300 C 236 280, 256 270, 260 282 C 270 270, 284 286, 272 300 Z" fill="#fff" stroke="${OUT}" stroke-width="3"/>`, true],
    ["gravy", "Gravy Stain", C, stain("#7c4a22")], ["ketchup", "Ketchup Stain", C, stain("#dc2626")], ["mustard", "Mustard Stain", C, stain("#eab308")],
    ["tearstreaks", "Tear Streaks", C, () => `<path d="M 214 276 C 210 300, 216 320, 210 340 M 298 276 C 302 300, 296 320, 302 340" stroke="#7fd0ff" stroke-width="5" fill="none" opacity=".8"/>`, true],
    ["sweatdrops", "Nervous Sweat", C, () => icon.tear(330, 210, 1, "#7fd0ff") + icon.tear(346, 238, 0.7, "#7fd0ff"), true],
    ["flushed", "Flushed", C, () => `<ellipse cx="206" cy="292" rx="24" ry="12" fill="#ff4d6d" opacity=".55"/><ellipse cx="306" cy="292" rx="24" ry="12" fill="#ff4d6d" opacity=".55"/><path d="M 196 290 l 8 -4 M 204 294 l 8 -4 M 296 290 l 8 -4 M 304 294 l 8 -4" stroke="#b91c1c" stroke-width="2"/>`, true],
    ["queasy", "Queasy", C, () => `<ellipse cx="256" cy="300" rx="80" ry="36" fill="#7ac74f" opacity=".35"/>`, true],
    ["sunburn", "Sunburn", C, () => `<ellipse cx="256" cy="296" rx="70" ry="20" fill="#ff6b4a" opacity=".45"/>`, true],
    ["snot", "Snot Bubble", C, () => icon.bubble(270, 326, 1.6, "#a3e635"), true],
    ["paint_blue", "Blue Face Paint", C, () => facePaint("#1f55d6"), true], ["paint_green", "Green Face Paint", C, () => facePaint("#16a34a"), true],
    ["paint_red", "Red Face Paint", C, () => facePaint("#dc2626"), true], ["paint_pink", "Pink Face Paint", C, () => facePaint("#ff6fae"), true],
    ["splat", "Paint Splat", C, (b) => `<g transform="translate(${b.chest[0] - 30} ${b.chest[1] + 10})" fill="#7c3aed" opacity=".8"><circle r="14"/><circle cx="16" cy="-8" r="6"/><circle cx="-14" cy="12" r="6"/><circle cx="10" cy="16" r="4"/></g>`],
    ["kneebruise", "Bruised Knee", C, (b) => `<ellipse cx="${b.legs[1]}" cy="448" rx="14" ry="10" fill="#7a5a9a" opacity=".55"/>`],
    ["chesthair", "Chest Hair", C, (b) => Array.from({ length: 14 }, (_, i) => `<path d="M ${b.chest[0] - 26 + (i % 7) * 9} ${b.chest[1] - 14 + Math.floor(i / 7) * 14} q 4 -6 0 -10" stroke="#3a2412" stroke-width="3" fill="none" stroke-linecap="round"/>`).join("")],
    ["lovebite", "Love Bite", R, (b) => `<ellipse cx="${b.chest[0] + 34}" cy="${b.shoulders[0][1] - 6}" rx="10" ry="7" fill="#b0306a" opacity=".6"/>`],
    ["clown", "Clown Paint", R, () => `<circle cx="222" cy="252" r="34" fill="#fff" opacity=".8"/><circle cx="290" cy="252" r="34" fill="#fff" opacity=".8"/><path d="M 214 222 l 8 -20 l 8 20 M 282 222 l 8 -20 l 8 20" stroke="#2563eb" stroke-width="5" fill="none"/><path d="M 222 340 Q 256 380 290 340" stroke="#e11d2e" stroke-width="12" fill="none" stroke-linecap="round"/>`, true],
    ["lipstickall", "Lipstick Everywhere", R, () => [[200, 280], [316, 296], [256, 200], [180, 330]].map(([x, y], i) => icon.lips(x, y, 0.8, "#e11d48", i)).join(""), true],
    ["kissattack", "Kiss Attack", E, (b) => [[b.chest[0] - 30, b.chest[1]], [b.chest[0] + 26, b.chest[1] + 30], [b.bicepR[0], b.bicepR[1]], [b.bicepL[0], b.bicepL[1] + 10], [b.chest[0], b.chest[1] + 50]].map(([x, y], i) => icon.lips(x, y, 1, i % 2 ? "#e11d48" : "#ff5e8f", i)).join("")],
    ["rampaint", "Ram Cheek Paint", E, () => RAM_ICON(312, 292, 0.35, BLUE) + RAM_ICON(200, 292, 0.35, GOLD), true],
    ["tiger", "Tiger Paint", E, () => `<g stroke="#f97316" stroke-width="7" stroke-linecap="round" fill="none"><path d="M 180 250 l 30 8 M 182 270 l 26 4 M 332 250 l -30 8 M 330 270 l -26 4 M 256 190 l 0 30 M 240 194 l 6 20 M 272 194 l -6 20"/></g>`, true],
    ["holidayglitter", "Holiday Glitter", E, () => [[200, 290], [214, 304], [306, 290], [298, 304], [228, 286], [286, 286]].map(([x, y], i) => sparkle(x, y, 6, i % 2 ? "#16a34a" : "#dc2626")).join(""), true],
    ["sugarskull", "Sugar Skull Paint", E, () => `<circle cx="222" cy="252" r="30" fill="#1f1f26" opacity=".75"/><circle cx="290" cy="252" r="30" fill="#1f1f26" opacity=".75"/>` + [[222, 252], [290, 252]].map(([x, y]) => [0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2; return `<circle cx="${f1(x + Math.cos(a) * 36)}" cy="${f1(y + Math.sin(a) * 36)}" r="4" fill="${["#ff5ec4", "#ffd400", "#4ad8ff"][i % 3]}"/>`; }).join("")).join("") + `<path d="M 236 344 L 276 344 M 242 338 l 0 12 M 252 338 l 0 12 M 262 338 l 0 12 M 272 338 l 0 12" stroke="#1f1f26" stroke-width="3"/>`, true],
    ["zebra", "Zebra Paint", E, () => `<g stroke="#111" stroke-width="7" stroke-linecap="round" fill="none" opacity=".8"><path d="M 180 230 q 20 10 30 0 M 176 260 q 24 10 36 0 M 180 290 q 20 8 30 0 M 332 230 q -20 10 -30 0 M 336 260 q -24 10 -36 0 M 332 290 q -20 8 -30 0"/></g>`, true],
    ["pumpkincheeks", "Pumpkin Cheeks", E, () => icon.pumpkin(204, 296, 1.3) + icon.pumpkin(308, 296, 1.3), true],
    ["goldpaint", "Gold Face Paint", L, () => `<path d="M 176 204 L 336 204 L 330 300 L 182 300 Z" fill="#ffc82c" opacity=".5"/>` + sparkle(200, 220, 7, "#fff7c2") + sparkle(316, 280, 6, "#fff7c2"), true],
    ["battlescars", "Battle Scars", L, (b) => [[b.chest[0] - 30, b.chest[1] - 20], [b.chest[0] + 10, b.chest[1] + 20], [b.bicepR[0] - 6, b.bicepR[1] - 6]].map(([x, y]) => `<path d="M ${x} ${y} l 30 24" stroke="#8a2a2a" stroke-width="5"/><path d="M ${x + 6} ${y + 10} l 6 -6 M ${x + 14} ${y + 16} l 6 -6 M ${x + 22} ${y + 22} l 6 -6" stroke="#8a2a2a" stroke-width="2.5"/>`).join("")],
    ["glowfreckles", "Glowing Freckles", L, () => [[206, 296], [214, 288], [218, 300], [294, 288], [298, 300], [306, 294], [256, 290]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#4ad8ff" opacity=".35"/><circle cx="${x}" cy="${y}" r="2.5" fill="#e6fbff"/>`).join(""), true],
    ["rainbowtears", "Rainbow Tears", L, () => ["#ff4d4d", "#ffe94d", "#5ee08f", "#4d9bff"].map((c, i) => `<path d="M ${208 + i * 4} 276 C ${206 + i * 4} 300, ${212 + i * 4} 320, ${206 + i * 4} 344 M ${296 + i * 4} 276 C ${298 + i * 4} 300, ${292 + i * 4} 320, ${298 + i * 4} 344" stroke="${c}" stroke-width="4" fill="none"/>`).join(""), true],
    ["lightningscar", "Lightning Scar", L, () => `<path d="M 270 184 L 256 208 L 270 210 L 252 240" stroke="#ffd400" stroke-width="6" fill="none" stroke-linejoin="round"/><path d="M 270 184 L 256 208 L 270 210 L 252 240" stroke="#ffd400" stroke-width="16" fill="none" opacity=".25"/>`, true],
    ["cosmic", "Cosmic Paint", M, () => `<path d="M 176 204 L 336 204 L 330 310 L 182 310 Z" fill="#2a0f5e" opacity=".55"/><circle cx="230" cy="240" r="40" fill="#a66bff" opacity=".35"/><circle cx="296" cy="280" r="34" fill="#ff5ec4" opacity=".3"/>` +
      [[200, 220], [240, 300], [300, 214], [320, 296], [262, 262]].map(([x, y], i) => sparkle(x, y, 4 + (i % 3) * 2)).join(""), true],
    ["champagne", "Champagne Shower", M, () => "", true],
  ];
  for (const [k, n, r, fn, face] of MK) item(`marks_${k}`, n, "marks", r, { fn, face: !!face });
  h.ITEMS.marks_champagne.over = `<g opacity=".75" fill="#f7e7a1"><path d="M 170 176 C 176 116, 336 116, 342 176 C 330 196, 182 196, 170 176 Z"/>` +
    [[190, 238, 9], [228, 260, 8], [262, 230, 10], [300, 250, 8], [328, 226, 9]].map(([x, y, w]) => `<path d="M ${x - w} 180 L ${x - w} ${y} A ${w} ${w} 0 0 0 ${x + w} ${y} L ${x + w} 180 Z"/>`).join("") + `</g>` +
    Array.from({ length: 16 }, (_, i) => `<circle cx="${170 + (i * 47) % 180}" cy="${110 + (i * 31) % 180}" r="${2 + (i % 3)}" fill="#fff" opacity=".9"/>`).join("") + sparkle(340, 130, 10, "#fff") + sparkle(180, 150, 8, "#fff");

  // ---------- FINISHES: SVG filters over the whole ram ----------
  const hex = (c) => [1, 3, 5].map((i) => (parseInt(c.slice(i, i + 2), 16) / 255).toFixed(3));
  const LUM = `<feColorMatrix type="matrix" values=".3 .59 .11 0 0 .3 .59 .11 0 0 .3 .59 .11 0 0 0 0 0 1 0"/>`;
  const tones = (...cs) => { const t = cs.map(hex); return `<feComponentTransfer>${["R", "G", "B"].map((ch, j) => `<feFunc${ch} type="table" tableValues="${t.map((v) => v[j]).join(" ")}"/>`).join("")}</feComponentTransfer>`; };
  const filt = (id, inner) => `<filter id="fx_${id}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">${inner}</filter>`;
  const FIN = [];
  const DUO = [["pumpkin", "Pumpkin Spice", "#3a1405", "#f08a3a", "#ffe9c7"], ["mint", "Mint", "#0f2e24", "#4fd1a5", "#eafff6"], ["bubblegum", "Bubblegum", "#4a0f2e", "#ff6fae", "#fff0f7"],
    ["grape", "Grape", "#1f0f3a", "#8b5cf6", "#f3edff"], ["ocean", "Deep Sea", "#06213a", "#1f8fd6", "#e6f6ff"], ["lime", "Lime Time", "#1a2e05", "#84cc16", "#f7ffe0"],
    ["cherry", "Cherry", "#3a0610", "#e11d48", "#ffe4ea"], ["coffee", "Coffee", "#1f140c", "#8a5a3c", "#f5e6d6"], ["ghost", "Ghostly", "#2a3340", "#b8c4d6", "#ffffff"],
    ["night", "After Dark", "#05070f", "#2a3a6e", "#9fb4ff"], ["sunset", "Sunset", "#2a0f3a", "#ff5e7a", "#ffd36b"], ["royal", "Royal Duotone", "#001a4d", BLUE, "#ffc82c"],
    ["lavender", "Lavender", "#2a1f3a", "#a897e0", "#f6f2ff"], ["rose", "Rose", "#3a1420", "#f472b6", "#fff1f5"], ["moss", "Moss", "#14200a", "#6b8e23", "#eef5dc"],
    ["sky", "Sky", "#0a2a4a", "#60a5fa", "#f0f8ff"], ["slate", "Slate", "#0f172a", "#64748b", "#f1f5f9"], ["peach", "Peach", "#3a1a0f", "#fb9a6b", "#fff3eb"],
    ["teal", "Teal", "#042f2e", "#14b8a6", "#e6fffb"], ["rust", "Rust", "#2a0f05", "#c2410c", "#ffedd5"], ["ink", "Ink Wash", "#0a0a12", "#3a3a4a", "#e8e8ee"],
    ["cream", "Cream Soda", "#3a2a14", "#e6c98f", "#fffaf0"], ["ice", "Ice Cold", "#0a2a3a", "#7fd0ff", "#ffffff"], ["forest", "Forest", "#06200f", "#16a34a", "#dcfce7"],
    ["candycane", "Candy Cane", "#3a0610", "#ef4444", "#ffffff"]];
  for (const [k, n, a, b, c] of DUO) FIN.push([k, n, C, filt(k, LUM + tones(a, b, c))]);
  const mat = (v) => `<feColorMatrix type="matrix" values="${v}"/>`;
  FIN.push(
    ["sepia", "Sepia Photo", R, filt("sepia", mat(".393 .769 .189 0 0 .349 .686 .168 0 0 .272 .534 .131 0 0 0 0 0 1 0"))],
    ["bw", "Black & White", R, filt("bw", LUM)], ["inverted", "Inverted", R, filt("inverted", `<feComponentTransfer><feFuncR type="table" tableValues="1 0"/><feFuncG type="table" tableValues="1 0"/><feFuncB type="table" tableValues="1 0"/></feComponentTransfer>`)],
    ["hue90", "Alt Universe", R, filt("hue90", `<feColorMatrix type="hueRotate" values="90"/>`)], ["hue200", "Mirror World", R, filt("hue200", `<feColorMatrix type="hueRotate" values="200"/>`)],
    ["pastel", "Pastel", R, filt("pastel", `<feColorMatrix type="saturate" values=".5"/><feComponentTransfer><feFuncR type="linear" slope=".7" intercept=".3"/><feFuncG type="linear" slope=".7" intercept=".3"/><feFuncB type="linear" slope=".7" intercept=".3"/></feComponentTransfer>`)],
    ["neonink", "Neon Ink", R, "", "#ff2fa0"], ["goldink", "Gold Ink", R, "", "#c48a00"], ["blueink", "Blue Ink", R, "", "#1f55d6"],
    ["posterized", "Posterized", E, filt("posterized", `<feComponentTransfer><feFuncR type="discrete" tableValues="0 .33 .66 1"/><feFuncG type="discrete" tableValues="0 .33 .66 1"/><feFuncB type="discrete" tableValues="0 .33 .66 1"/></feComponentTransfer>`)],
    ["overexposed", "Overexposed", E, filt("overexposed", `<feComponentTransfer><feFuncR type="linear" slope="1.7" intercept=".1"/><feFuncG type="linear" slope="1.7" intercept=".1"/><feFuncB type="linear" slope="1.7" intercept=".1"/></feComponentTransfer>`)],
    ["nightvision", "Night Vision", E, filt("nightvision", LUM + tones("#001a00", "#2bd94a", "#d9ffd9").replace("<feComponentTransfer>", '<feComponentTransfer result="nv">') + `<feGaussianBlur in="nv" stdDeviation="4" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="nv"/></feMerge>`)],
    ["thermal", "Thermal Cam", E, filt("thermal", LUM + tones("#0a0a6b", "#7a1fa8", "#e11d48", "#f97316", "#ffe14d", "#ffffff"))],
    ["glitch", "Glitch", E, filt("glitch", `${mat("1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0")}<feOffset dx="-6" result="r"/><feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0"/><feOffset dx="6" result="gb"/><feBlend in="r" in2="gb" mode="screen"/>`)],
    ["newsprint", "Newsprint", E, filt("newsprint", LUM + `<feComponentTransfer result="p"><feFuncR type="discrete" tableValues=".1 .5 .95"/><feFuncG type="discrete" tableValues=".1 .5 .95"/><feFuncB type="discrete" tableValues=".1 .5 .9"/></feComponentTransfer><feTurbulence type="fractalNoise" baseFrequency=".8" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .3 0" result="n2"/><feComposite in="n2" in2="SourceAlpha" operator="in" result="n3"/><feMerge><feMergeNode in="p"/><feMergeNode in="n3"/></feMerge>`)],
    ["dreamy", "Dreamy", E, filt("dreamy", `<feGaussianBlur stdDeviation="5" result="b"/><feComponentTransfer in="b" result="bb"><feFuncA type="linear" slope=".6"/></feComponentTransfer><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="bb"/></feMerge>`)],
    ["chrome", "Chrome", L, filt("chrome", LUM + tones("#1a1a22", "#f5f7fa", "#5a6270", "#ffffff", "#8a93a3", "#ffffff"))],
    ["goldstatue", "Gold Statue", L, filt("goldstatue", LUM + tones("#3a2200", "#a86a00", "#ffc82c", "#fff7c2"))],
    ["marble", "Marble Statue", L, filt("marble", LUM + tones("#7a7a80", "#e8e8ec", "#ffffff").replace("<feComponentTransfer>", '<feComponentTransfer result="base">') + `<feTurbulence type="turbulence" baseFrequency=".02 .06" numOctaves="3" seed="3" result="t"/><feColorMatrix in="t" type="matrix" values="0 0 0 0 .45 0 0 0 0 .45 0 0 0 0 .5 0 0 0 -1.4 .55" result="v"/><feComposite in="v" in2="SourceAlpha" operator="in" result="vv"/><feMerge><feMergeNode in="base"/><feMergeNode in="vv"/></feMerge>`)],
    ["neonsign", "Neon Sign", L, filt("neonsign", `<feMorphology in="SourceAlpha" operator="dilate" radius="4" result="d"/><feGaussianBlur in="d" stdDeviation="8" result="b"/><feFlood flood-color="#ff2fa0"/><feComposite in2="b" operator="in" result="glow"/><feMerge><feMergeNode in="glow"/><feMergeNode in="glow"/><feMergeNode in="SourceGraphic"/></feMerge>`)],
    ["diamond", "Diamond", M, filt("diamond", LUM + tones("#3a6b8a", "#bfefff", "#ffffff", "#9fd8f0", "#ffffff").replace("<feComponentTransfer>", '<feComponentTransfer result="ice">') + `<feGaussianBlur in="SourceAlpha" stdDeviation="3" result="bump"/><feSpecularLighting in="bump" surfaceScale="4" specularConstant="1.1" specularExponent="22" lighting-color="#ffffff" result="spec"><fePointLight x="150" y="80" z="220"/></feSpecularLighting><feComposite in="spec" in2="SourceAlpha" operator="in" result="s2"/><feMerge><feMergeNode in="ice"/><feMergeNode in="s2"/></feMerge>`)],
    ["cosmic", "Cosmic", M, filt("cosmic", `<feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="3" seed="9" result="n"/><feColorMatrix in="n" type="matrix" values="2.2 0 0 0 -.7 0 .6 0 0 -.1 0 0 2.6 0 -.6 0 0 0 0 1" result="neb"/>` +
      `<feComposite in="neb" in2="SourceAlpha" operator="in" result="cosm"/><feColorMatrix in="SourceGraphic" type="matrix" values=".3 .59 .11 0 0 .3 .59 .11 0 0 .3 .59 .11 0 0 0 0 0 1 0" result="lum"/><feBlend in="cosm" in2="lum" mode="screen" result="mix"/>` +
      `<feTurbulence type="fractalNoise" baseFrequency=".9" seed="2" result="st"/><feColorMatrix in="st" type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 9 -7.6" result="st2"/><feComposite in="st2" in2="SourceAlpha" operator="in" result="st3"/><feMerge><feMergeNode in="mix"/><feMergeNode in="st3"/></feMerge>`)],
  );
  for (const [k, n, r, fx, ink] of FIN) item(`finish_${k}`, `${n} Finish`, "finish", r, { fx: fx || undefined, fxId: fx ? `fx_${k}` : undefined, ink });
}
