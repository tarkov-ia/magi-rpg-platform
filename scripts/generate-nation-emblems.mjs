import fs from "fs";
import os from "os";
import path from "path";
import { execFileSync } from "child_process";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const OUT_DIR = path.join(process.cwd(), "public", "assets", "nations");

fs.mkdirSync(OUT_DIR, { recursive: true });

function wrapCrest(innerSvg, accent = "#38bdf8") {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  html, body {
    margin: 0;
    padding: 0;
    width: 256px;
    height: 256px;
    background: transparent !important;
    overflow: hidden;
  }
  svg {
    display: block;
    width: 256px;
    height: 256px;
  }
</style>
</head>
<body>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  <defs>
    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fef08a" />
      <stop offset="48%" stop-color="#f59e0b" />
      <stop offset="100%" stop-color="#b45309" />
    </linearGradient>
    <radialGradient id="shieldBg" cx="50%" cy="40%" r="60%">
      <stop offset="0%" stop-color="#133a7a" stop-opacity="0.96" />
      <stop offset="100%" stop-color="#05122b" stop-opacity="0.98" />
    </radialGradient>
    <filter id="softGlow" x="-15%" y="-15%" width="130%" height="130%">
      <feDropShadow dx="0" dy="2" stdDeviation="4" flood-color="#000000" flood-opacity="0.65"/>
    </filter>
  </defs>
  <g filter="url(#softGlow)">
    <!-- Outer Magi heraldic ring -->
    <circle cx="128" cy="128" r="112" fill="url(#shieldBg)" stroke="url(#goldGrad)" stroke-width="6" />
    <circle cx="128" cy="128" r="99" fill="none" stroke="url(#goldGrad)" stroke-width="2" stroke-dasharray="6 4" opacity="0.85" />
    <circle cx="128" cy="128" r="90" fill="none" stroke="${accent}" stroke-width="1.6" opacity="0.55" />
    <!-- 4 cardinal Solomon diamonds -->
    <polygon points="128,8 135,16 128,24 121,16" fill="#fef08a" />
    <polygon points="128,232 135,240 128,248 121,240" fill="#fef08a" />
    <polygon points="8,128 16,121 24,128 16,135" fill="#fef08a" />
    <polygon points="232,128 240,121 248,128 240,135" fill="#fef08a" />
    ${innerSvg}
  </g>
</svg>
</body>
</html>`;
}

const EMBLEMS = {
  // Actia: Mediterranean merchant ship & compass star
  actia: wrapCrest(
    `
    <path d="M72 152 Q128 176 184 152 L170 176 Q128 190 86 176 Z" fill="url(#goldGrad)" />
    <line x1="128" y1="60" x2="128" y2="156" stroke="url(#goldGrad)" stroke-width="5" stroke-linecap="round" />
    <path d="M128 66 C162 88, 166 122, 128 144 Z" fill="#fef08a" opacity="0.92" />
    <path d="M124 78 C96 96, 94 124, 124 142 Z" fill="#38bdf8" opacity="0.82" />
    <path d="M68 188 Q98 178 128 188 T188 188" fill="none" stroke="#7dd3fc" stroke-width="4" stroke-linecap="round" />
    `,
    "#38bdf8"
  ),

  // Artemyra: Winged spear & crescent sky crest (Amazon queens)
  artemyra: wrapCrest(
    `
    <path d="M128 52 L140 82 L128 76 L116 82 Z" fill="#fef08a" />
    <line x1="128" y1="68" x2="128" y2="196" stroke="url(#goldGrad)" stroke-width="5" stroke-linecap="round" />
    <path d="M124 106 C92 86, 62 96, 56 124 C78 122, 102 128, 124 142 Z" fill="url(#goldGrad)" />
    <path d="M132 106 C164 86, 194 96, 200 124 C178 122, 154 128, 132 142 Z" fill="url(#goldGrad)" />
    <path d="M98 164 Q128 188 158 164" fill="none" stroke="#f472b6" stroke-width="4" stroke-linecap="round" />
    `,
    "#f472b6"
  ),

  // Balbadd: Crescent moon & crossed scimitars
  balbadd: wrapCrest(
    `
    <path d="M148 70 A48 48 0 1 0 148 166 A38 38 0 1 1 148 70 Z" fill="url(#goldGrad)" />
    <path d="M78 178 Q128 142 174 84" fill="none" stroke="#e0f2fe" stroke-width="5.5" stroke-linecap="round" />
    <path d="M178 178 Q128 142 82 84" fill="none" stroke="#e0f2fe" stroke-width="5.5" stroke-linecap="round" />
    <polygon points="128,94 134,110 150,110 137,120 142,136 128,126 114,136 119,120 106,110 122,110" fill="#fef08a" />
    `,
    "#fbbf24"
  ),

  // Continente Negro: Fanalis lion-claw & tribal sun shield
  "continente-negro": wrapCrest(
    `
    <circle cx="128" cy="128" r="46" fill="none" stroke="#f87171" stroke-width="5" />
    <path d="M98 84 L112 172 M128 74 L128 182 M158 84 L144 172" stroke="url(#goldGrad)" stroke-width="8" stroke-linecap="round" />
    <circle cx="128" cy="128" r="14" fill="#ef4444" stroke="#fef08a" stroke-width="3" />
    `,
    "#f87171"
  ),

  // Heliohapt: Winged solar Eye of Horus over pyramid
  heliohapt: wrapCrest(
    `
    <polygon points="128,112 72,184 184,184" fill="url(#goldGrad)" opacity="0.92" />
    <polygon points="128,128 96,176 160,176" fill="#091d42" />
    <circle cx="128" cy="84" r="18" fill="#fef08a" />
    <path d="M62 86 C86 70, 104 74, 110 86 C92 92, 76 92, 62 86 Z" fill="url(#goldGrad)" />
    <path d="M194 86 C170 70, 152 74, 146 86 C164 92, 180 92, 194 86 Z" fill="url(#goldGrad)" />
    <circle cx="128" cy="156" r="7" fill="#fef08a" />
    `,
    "#f59e0b"
  ),

  // Império Kou: Imperial dragon-lotus & crimson sun crest
  "imperio-kou": wrapCrest(
    `
    <circle cx="128" cy="116" r="32" fill="#dc2626" stroke="#fef08a" stroke-width="4" />
    <path d="M128 62 C144 82, 144 102, 128 116 C112 102, 112 82, 128 62 Z" fill="url(#goldGrad)" />
    <path d="M84 128 C98 110, 116 112, 128 128 C110 138, 96 138, 84 128 Z" fill="url(#goldGrad)" />
    <path d="M172 128 C158 110, 140 112, 128 128 C146 138, 160 138, 172 128 Z" fill="url(#goldGrad)" />
    <path d="M76 168 Q128 196 180 168 Q154 148 128 158 Q102 148 76 168 Z" fill="url(#goldGrad)" />
    `,
    "#ef4444"
  ),

  // Império Parthevia: Imperial crown & vertical sword
  "imperio-parthevia": wrapCrest(
    `
    <line x1="128" y1="62" x2="128" y2="196" stroke="#e2e8f0" stroke-width="8" stroke-linecap="round" />
    <line x1="98" y1="158" x2="158" y2="158" stroke="url(#goldGrad)" stroke-width="7" stroke-linecap="round" />
    <path d="M78 124 L92 84 L114 106 L128 74 L142 106 L164 84 L178 124 Z" fill="url(#goldGrad)" stroke="#fef08a" stroke-width="2" />
    <circle cx="128" cy="186" r="7" fill="url(#goldGrad)" />
    `,
    "#38bdf8"
  ),

  // Império Reim: Roman laurel wreath & imperial eagle/SPQR crest
  "imperio-reim": wrapCrest(
    `
    <path d="M82 164 C62 138, 66 96, 94 74" fill="none" stroke="url(#goldGrad)" stroke-width="8" stroke-linecap="round" stroke-dasharray="10 7" />
    <path d="M174 164 C194 138, 190 96, 162 74" fill="none" stroke="url(#goldGrad)" stroke-width="8" stroke-linecap="round" stroke-dasharray="10 7" />
    <path d="M128 70 L140 94 L176 92 L148 118 L156 160 L128 140 L100 160 L108 118 L80 92 L116 94 Z" fill="url(#goldGrad)" stroke="#fef08a" stroke-width="2" />
    <rect x="116" y="164" width="24" height="18" rx="3" fill="#b91c1c" stroke="#fef08a" stroke-width="2" />
    `,
    "#fbbf24"
  ),

  // Imuchakk: Horned Arctic sea-beast & trident waves
  imuchakk: wrapCrest(
    `
    <path d="M74 114 C64 78, 92 64, 108 88 C94 88, 88 102, 96 116 Z" fill="#e0f2fe" />
    <path d="M182 114 C192 78, 164 64, 148 88 C162 88, 168 102, 160 116 Z" fill="#e0f2fe" />
    <line x1="128" y1="68" x2="128" y2="188" stroke="url(#goldGrad)" stroke-width="6" stroke-linecap="round" />
    <path d="M100 94 L100 124 Q128 142 156 124 L156 94" fill="none" stroke="url(#goldGrad)" stroke-width="5" stroke-linecap="round" />
    <path d="M72 178 Q100 162 128 178 T184 178" fill="none" stroke="#38bdf8" stroke-width="5" stroke-linecap="round" />
    `,
    "#7dd3fc"
  ),

  // Kina: Torii gate inside circular kamon crest
  kina: wrapCrest(
    `
    <path d="M72 94 Q128 108 184 94" fill="none" stroke="#ef4444" stroke-width="9" stroke-linecap="round" />
    <line x1="82" y1="114" x2="174" y2="114" stroke="url(#goldGrad)" stroke-width="6" stroke-linecap="round" />
    <line x1="100" y1="102" x2="100" y2="184" stroke="#ef4444" stroke-width="8" stroke-linecap="round" />
    <line x1="156" y1="102" x2="156" y2="184" stroke="#ef4444" stroke-width="8" stroke-linecap="round" />
    <circle cx="128" cy="76" r="10" fill="url(#goldGrad)" />
    `,
    "#f87171"
  ),

  // Kouga: Nomadic horse-bow & steppe moon crest
  kouga: wrapCrest(
    `
    <path d="M102 68 C72 102, 72 154, 102 188" fill="none" stroke="url(#goldGrad)" stroke-width="7" stroke-linecap="round" />
    <line x1="102" y1="70" x2="102" y2="186" stroke="#e2e8f0" stroke-width="2" />
    <line x1="84" y1="128" x2="184" y2="128" stroke="#fef08a" stroke-width="5" stroke-linecap="round" />
    <polygon points="188,128 168,116 174,128 168,140" fill="#fef08a" />
    <path d="M140 80 A26 26 0 1 0 140 116 A20 20 0 1 1 140 80 Z" fill="#38bdf8" />
    `,
    "#38bdf8"
  ),

  // Magnostadt: 8-pointed Solomon arcane star & magic eye
  magnostadt: wrapCrest(
    `
    <rect x="86" y="86" width="84" height="84" fill="none" stroke="url(#goldGrad)" stroke-width="5" />
    <rect x="86" y="86" width="84" height="84" fill="none" stroke="url(#goldGrad)" stroke-width="5" transform="rotate(45 128 128)" />
    <circle cx="128" cy="128" r="22" fill="#38bdf8" opacity="0.28" stroke="#fef08a" stroke-width="3" />
    <circle cx="128" cy="128" r="9" fill="#fef08a" />
    `,
    "#a855f7"
  ),

  // Musta'sim: Broken tower crown & twin chains
  mustasim: wrapCrest(
    `
    <polygon points="88,176 96,92 114,104 128,74 142,104 160,92 168,176" fill="url(#goldGrad)" />
    <line x1="76" y1="146" x2="180" y2="110" stroke="#94a3b8" stroke-width="6" stroke-dasharray="10 6" />
    <polygon points="128,120 138,146 118,146" fill="#091d42" />
    `,
    "#94a3b8"
  ),

  // Qishan: Twin crossed halberds & jade seal
  qishan: wrapCrest(
    `
    <line x1="82" y1="180" x2="174" y2="76" stroke="url(#goldGrad)" stroke-width="6" stroke-linecap="round" />
    <line x1="174" y1="180" x2="82" y2="76" stroke="url(#goldGrad)" stroke-width="6" stroke-linecap="round" />
    <rect x="108" y="108" width="40" height="40" rx="6" fill="#10b981" stroke="#fef08a" stroke-width="3.5" transform="rotate(45 128 128)" />
    `,
    "#34d399"
  ),

  // Sasan: Knightly silver cross-shield & sacred lance
  sasan: wrapCrest(
    `
    <path d="M84 74 L172 74 L172 132 C172 164, 128 190, 128 190 C128 190, 84 164, 84 132 Z" fill="#e2e8f0" stroke="url(#goldGrad)" stroke-width="5" />
    <line x1="128" y1="84" x2="128" y2="176" stroke="#1e3a8a" stroke-width="10" />
    <line x1="94" y1="122" x2="162" y2="122" stroke="#1e3a8a" stroke-width="10" />
    <circle cx="128" cy="122" r="8" fill="#fef08a" />
    `,
    "#e2e8f0"
  ),

  // Sham-Lash: Caravan diamond & desert star
  "sham-lash": wrapCrest(
    `
    <polygon points="128,68 184,128 128,188 72,128" fill="none" stroke="url(#goldGrad)" stroke-width="6" />
    <path d="M78 156 Q104 136 128 156 T178 156" fill="none" stroke="#fbbf24" stroke-width="4" />
    <circle cx="128" cy="112" r="14" fill="#fef08a" />
    `,
    "#fbbf24"
  ),

  // Sindria: Radiant rising sun over Seven Seas waves (Sinbad's kingdom)
  sindria: wrapCrest(
    `
    <circle cx="128" cy="116" r="34" fill="url(#goldGrad)" stroke="#fef08a" stroke-width="3" />
    <path d="M128 62 L134 78 L122 78 Z M128 170 L134 154 L122 154 Z M74 116 L90 110 L90 122 Z M182 116 L166 110 L166 122 Z" fill="#fef08a" />
    <path d="M88 78 L100 88 L92 96 Z M168 78 L156 88 L164 96 Z" fill="#fef08a" />
    <path d="M68 160 Q98 144 128 160 T188 160" fill="none" stroke="#38bdf8" stroke-width="6" stroke-linecap="round" />
    <path d="M76 178 Q102 164 128 178 T180 178" fill="none" stroke="#7dd3fc" stroke-width="5" stroke-linecap="round" />
    `,
    "#38bdf8"
  ),

  // Tenzan: High mountain peaks & mystic cloud ring
  tenzan: wrapCrest(
    `
    <polygon points="68,174 112,86 144,174" fill="#cbd5e1" stroke="url(#goldGrad)" stroke-width="3" />
    <polygon points="116,174 154,98 188,174" fill="#94a3b8" stroke="url(#goldGrad)" stroke-width="3" />
    <polygon points="112,86 100,110 124,110" fill="#ffffff" />
    <polygon points="154,98 144,118 164,118" fill="#ffffff" />
    <path d="M74 184 Q128 196 182 184" fill="none" stroke="url(#goldGrad)" stroke-width="4" stroke-linecap="round" />
    `,
    "#cbd5e1"
  ),

  // Tison: Coastal anchor & olive branch
  tison: wrapCrest(
    `
    <circle cx="128" cy="78" r="10" fill="none" stroke="url(#goldGrad)" stroke-width="5" />
    <line x1="128" y1="88" x2="128" y2="176" stroke="url(#goldGrad)" stroke-width="6" stroke-linecap="round" />
    <line x1="102" y1="110" x2="154" y2="110" stroke="url(#goldGrad)" stroke-width="5" stroke-linecap="round" />
    <path d="M84 148 Q128 192 172 148" fill="none" stroke="#38bdf8" stroke-width="6" stroke-linecap="round" />
    `,
    "#38bdf8"
  ),

  // Torran: Polynesian tribal sun & Rukh wings
  torran: wrapCrest(
    `
    <circle cx="128" cy="128" r="26" fill="none" stroke="#fef08a" stroke-width="5" />
    <circle cx="128" cy="128" r="10" fill="#38bdf8" />
    <path d="M128 66 L136 94 L120 94 Z M128 190 L136 162 L120 162 Z M66 128 L94 120 L94 136 Z M190 128 L162 120 L162 136 Z" fill="url(#goldGrad)" />
    <path d="M84 84 L106 98 L98 106 Z M172 84 L150 98 L158 106 Z M84 172 L106 158 L98 150 Z M172 172 L150 158 L158 150 Z" fill="#7dd3fc" />
    `,
    "#38bdf8"
  ),

  // Yambala: Flowing Magoi flame & desert fists/rings
  yambala: wrapCrest(
    `
    <path d="M128 64 C158 96, 166 134, 128 176 C90 134, 98 96, 128 64 Z" fill="url(#goldGrad)" opacity="0.92" />
    <path d="M128 96 C144 116, 146 140, 128 164 C110 140, 112 116, 128 96 Z" fill="#ef4444" />
    <circle cx="128" cy="144" r="9" fill="#fef08a" />
    <path d="M76 176 Q128 192 180 176" fill="none" stroke="#f59e0b" stroke-width="5" stroke-linecap="round" />
    `,
    "#f59e0b"
  ),
};

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "magi-emblems-"));

try {
  for (const [slug, html] of Object.entries(EMBLEMS)) {
    const htmlPath = path.join(tmpDir, `${slug}.html`);
    const outPng = path.join(OUT_DIR, `${slug}.png`);
    fs.writeFileSync(htmlPath, html, "utf8");

    execFileSync(
      CHROME_PATH,
      [
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        "--default-background-color=00000000",
        "--window-size=256,256",
        `--screenshot=${outPng}`,
        `file:///${htmlPath.replace(/\\/g, "/")}`,
      ],
      { stdio: "pipe" }
    );
  }
  console.log(`GENERATED_NATION_EMBLEMS=${Object.keys(EMBLEMS).length}`);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
