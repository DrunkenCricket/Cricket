// Divine tier: one photoreal item per slot, rarer than Mythic. Pixels come from divine_art.js (keyed photos).
import { DIVINE_ART as A } from "./divine_art.js";

export function addDivine({ item, sparkle, POSES, shirtCuts }) {
  const D = "divine";
  const img = (k, x, y, w) => { const a = A[k], h = (w * a.h) / a.w; return `<image href="${a.src}" x="${x}" y="${y}" width="${w}" height="${h.toFixed(1)}" preserveAspectRatio="none"/>`; };
  const glow = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff3c4" opacity=".18"/>`;
  item("horns_divine", "Gilded Bighorn Horns", "horns", D, { art: img("horns", 50, 58, 412) });
  item("head_divine", "1940s Leather Helmet", "head", D, { svg: img("head", 150, 86, 212) });
  item("eyes_divine", "Gold Aviators", "eyes", D, { svg: img("eyes", 164, 216, 184) });
  item("nose_divine", "Diamond Septum", "nose", D, { svg: img("nose", 228, 304, 56) });
  item("mouth_divine", "Gold Fang Smile", "mouth", D, { svg: img("mouth", 208, 320, 96) });
  item("mouth_cigar_divine", "Herd Reserve Cigar", "mouth", D, { svg: img("cigar", 252, 270, 150) });
  item("neck_divine", "Iced Out Ram Cuban", "neck", D, { svg: img("neck", 189, 294, 134) });
  item("arms_divine", "Hammered Gold Cuffs", "arms", D, { art: (w) => { const ww = w + 14, a = A.arms, hh = (ww * a.h) / a.w; return `<image href="${a.src}" x="${(-ww / 2).toFixed(1)}" y="${(-hh / 2).toFixed(1)}" width="${ww}" height="${hh.toFixed(1)}" preserveAspectRatio="none"/>`; } });
  item("hand_divine", "Game Ball", "hand", D, { svg: img("hand", -26, -64, 90) });
  item("feet_divine", "Solid Gold Cleats", "feet", D, { svg: img("feet", -34, 440, 82) });
  item("gear_divine", "Seraphim Wings", "gear", D, { behind: img("gear", 36, 220, 440) });
  // Full-frame pieces: background, aura, fabric tiles, ink on skin, a kiss.
  const full = (k, x, y, w, h, extra = "") => `<image href="${A[k].src}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"${extra}/>`;
  const tile = (id, k, s) => `<pattern id="${id}" width="${s}" height="${s}" patternUnits="userSpaceOnUse"><image href="${A[k].src}" width="${s}" height="${s}"/></pattern>`;
  item("bg_divine", "Golden Hour Fifty", "bg", D, { svg: full("bg", 0, 0, 512, 512) });
  item("aura_divine", "Halo of Embers", "aura", D, { back: full("aura", -24, -18, 560, 560), front: "" });
  item("fleece_divine", "Real Merino Fleece", "fleece", D, { fill: "url(#fp_divine)", defs: tile("fp_divine", "fleece", 180) });
  shirtCuts("divine", "Game-Worn Mesh Jersey", [D, D, D], { fill: "#1f4fd6", collar: "#0f2a7a", sleeve: "#1f4fd6", defs: tile("sh_divine", "shirt", 160),
    pattern: `<rect width="512" height="512" fill="url(#sh_divine)"/>` });
  item("tattoo_divine", "Ram Skull & Roses", "tattoo", D, { fn: (b) => { const w = 120, h = (w * A.tattoo.h) / A.tattoo.w; return `<image href="${A.tattoo.src}" x="${b.chest[0] - w / 2}" y="${(b.chest[1] - h / 2 - 6).toFixed(1)}" width="${w}" height="${h.toFixed(1)}" opacity=".9"/>`; } });
  item("marks_divine", "Smooched", "marks", D, { face: true, fn: () => `<g transform="rotate(12 304 290)">${img("marks", 278, 278, 54)}</g><g transform="rotate(-20 206 302)">${img("marks", 184, 292, 42)}</g>` });
  POSES.handofgod = { L: 165, R: -25, s: 3 };
  item("pose_handofgod", "Hand of God", "pose", D, { aura: `<defs><radialGradient id="pz_god" cx=".3" cy="0" r="1"><stop offset="0" stop-color="#fff7d6" stop-opacity=".95"/><stop offset=".5" stop-color="#ffe08a" stop-opacity=".3"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></radialGradient></defs>` +
    `<rect width="512" height="512" fill="url(#pz_god)"/>` + Array.from({ length: 7 }, (_, i) => `<path d="M ${60 + i * 14} 0 L ${-40 + i * 70} 512 L ${-10 + i * 70} 512 Z" fill="#fff7d6" opacity=".16"/>`).join("") +
    [[120, 60, 12], [60, 150, 9], [200, 40, 8], [440, 90, 7]].map(([x, y, r]) => sparkle(x, y, r, "#fff7d6")).join("") });
  // Finish: swaps the cartoon face for a photoreal ram face (items still draw on top).
  item("finish_divine", "Hyperreal Finish", "finish", D, { face: img("face", 50, 98, 412) });
}
