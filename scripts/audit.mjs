#!/usr/bin/env node
/**
 * App Craft Pro V3.0 — Automated Spatial Liquid Optics, Fluid Physics & Human-Craft Auditor (18 Rules)
 *
 * Zero-dependency Node.js static auditor for BOTH Mobile Apps (iPhone/Android/PWA)
 * and Desktop Tools (Windows 11 / macOS Mica).
 *
 * Usage:
 *   node scripts/audit.mjs <path/to/app.html|app.tsx|app.css>
 */

import fs from "node:fs";
import path from "node:path";

const target = process.argv[2];
if (!target || target === "-h" || target === "--help") {
  console.log("Usage: node scripts/audit.mjs <file.html|file.tsx|file.css>");
  process.exit(target ? 0 : 1);
}

const fullPath = path.resolve(target);
if (!fs.existsSync(fullPath)) {
  console.error(`[ERROR] File not found: ${fullPath}`);
  process.exit(1);
}

const ext = path.extname(fullPath).toLowerCase();
const isHtml = ext === ".html" || ext === ".htm";
const raw = fs.readFileSync(fullPath, "utf8");

// Strip CSS /* ... */ and HTML <!-- ... --> comments while preserving line numbers
const codeOnly = raw
  .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\r\n]/g, " "))
  .replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\r\n]/g, " "));
const lines = codeOnly.split(/\r?\n/);

// CSS-only view (strips <script>...</script>) so JS strings don't trigger CSS regex false positives
const cssSafeCode = isHtml
  ? codeOnly.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, (m) => m.replace(/[^\r\n]/g, " "))
  : codeOnly;

function findLines(regex, src = codeOnly) {
  const arr = src.split(/\r?\n/);
  const out = [];
  for (let i = 0; i < arr.length; i++) {
    if (regex.test(arr[i])) out.push(i + 1);
  }
  return out;
}

const findings = [];
let score = 100;

function addResult(level, id, title, penalty, detail, lineNums = []) {
  if (level !== "PASS") score = Math.max(0, score - penalty);
  findings.push({ level, id, title, penalty, detail, lineNums });
}

// A01. viewport-fit=cover & 100dvh (ban fragile 100vh)
const bad100vhLines = findLines(/\b100vh\b/i, cssSafeCode);
const hasViewportCover = /viewport-fit\s*=\s*cover/i.test(codeOnly);
const has100dvh = /\b100dvh\b/i.test(cssSafeCode);
if (bad100vhLines.length > 0) {
  addResult("FAIL", "A01", "检测到脆弱的 100vh（移动端地址栏伸缩易导致底栏裁切）", 10, "全部改为 100dvh", bad100vhLines.slice(0, 6));
} else if (isHtml && (!hasViewportCover || !has100dvh)) {
  addResult("WARN", "A01", "建议补全 viewport-fit=cover 与 100dvh 动态视口适配", 5, '在 <meta name="viewport"> 加 viewport-fit=cover，高度使用 100dvh');
} else {
  addResult("PASS", "A01", "viewport-fit=cover 与 100dvh 动态视口合规", 0, "OK");
}

const isDesktopApp =
  process.argv.includes("--desktop") ||
  /(?:windows\s*11|macos|win-nav|win11Window|sidebar-rail|desktop-workbench)/i.test(codeOnly);

// A02. Hardware Safe-Area Insets (required for Mobile; optional for Desktop Mica)
const hasSafeArea = /env\(\s*safe-area-inset-(?:top|bottom)/i.test(cssSafeCode);
if (!hasSafeArea && !isDesktopApp) {
  addResult("WARN", "A02", "缺少 env(safe-area-inset-*) 安全区避让", 5, "为顶栏与底栏加入 env(safe-area-inset-top/bottom)");
} else {
  addResult("PASS", "A02", isDesktopApp ? "桌面端视口模式（免移动端刘海安全区校验）" : "已接入 env(safe-area-inset-*) 硬件安全区避让", 0, "OK");
}

// A03. Web-Wrapper Touch Detox (tap-highlight, user-select, touch-action)
const hasTapHighlight = /-webkit-tap-highlight-color\s*:\s*transparent/i.test(cssSafeCode);
const hasUserSelectNone = /user-select\s*:\s*none/i.test(cssSafeCode);
const hasTouchAction = /touch-action\s*:/i.test(cssSafeCode);
const missingDetox = [];
if (!hasTapHighlight) missingDetox.push("-webkit-tap-highlight-color: transparent");
if (!hasUserSelectNone) missingDetox.push("user-select: none");
if (!hasTouchAction) missingDetox.push("touch-action");
if (missingDetox.length > 0) {
  addResult("FAIL", "A03", `网页套壳病残留：缺少 ${missingDetox.join(" / ")}`, 8, "参考 references/detox-and-optics.md 补齐触控底座");
} else {
  addResult("PASS", "A03", "触控套壳病清除底座完备", 0, "OK");
}

// A04. Scroll Chaining Lock (overscroll-behavior)
if (!/overscroll-behavior(?:-y|-x)?\s*:\s*(?:contain|none)/i.test(cssSafeCode)) {
  addResult("WARN", "A04", "缺少 overscroll-behavior: contain / none 防滚动穿透", 5, "在滚动容器与抽屉上加入 overscroll-behavior: contain");
} else {
  addResult("PASS", "A04", "已锁死滚动穿透（overscroll-behavior）", 0, "OK");
}

// A05. Anti-iOS-Auto-Zoom on Inputs (font-size >= 16px)
const hasInputs = /<(?:input|textarea)\b/i.test(codeOnly);
const smallInputLines = [];
if (hasInputs) {
  const inputBlockRe = /(?:^|[}\r\n,])\s*[^{}\r\n]*(?:\binput\b|\btextarea\b)[^{}]*\{([^}]*)\}/gi;
  let m;
  while ((m = inputBlockRe.exec(cssSafeCode)) !== null) {
    const fsMatch = m[1].match(/font-size\s*:\s*(\d+(?:\.\d+)?)px/i);
    if (fsMatch && parseFloat(fsMatch[1]) < 16) {
      smallInputLines.push(cssSafeCode.slice(0, m.index).split(/\r?\n/).length);
    }
  }
}
if (smallInputLines.length > 0 && !isDesktopApp) {
  addResult("FAIL", "A05", "检测到输入框 font-size < 16px（iOS 聚焦会强行放大整页）", 8, "将 input/textarea 字号设为 >= 16px", smallInputLines);
} else {
  addResult("PASS", "A05", isDesktopApp ? "桌面端输入框字号合规" : (hasInputs ? "输入框字号 >= 16px（免疫 iOS 自动放大）" : "无输入框放大风险"), 0, "OK");
}

// A06. Rule 1: Ambient Multi-Pole Light Field behind Glass
const radialCount = (cssSafeCode.match(/radial-gradient\(/gi) || []).length;
const hasBackdropBlur = /backdrop-filter\s*:\s*blur\(/i.test(cssSafeCode);
if (hasBackdropBlur && radialCount < 2) {
  addResult("WARN", "A06", "干货 1 预警：使用了毛玻璃但底层缺少多极柔光场（易发白发闷）", 6, "在底层画布铺 3–4 团低饱和彩色 radial-gradient 柔光让玻璃有光可折");
} else if (!hasBackdropBlur) {
  addResult("FAIL", "A06", "未检测到立体液态玻璃 backdrop-filter: blur()", 10, "按 references/detox-and-optics.md 接入清透液态玻璃体系");
} else {
  addResult("PASS", "A06", `干货 1 达标：检测到立体液态玻璃与多极柔光场（${radialCount} 处径向光晕）`, 0, "OK");
}

// A07. Rule 2: Specular Top-Left Bevel & Colored Caustic Shadow (No Dead Gray Only!)
const hasInsetSpecular = /inset\s+0\s+[0-9.]+px/i.test(cssSafeCode);
const hasColoredShadow = /box-shadow\s*:[^;]*rgba\(\s*(?:[1-9]\d?\s*,\s*1[0-9]\d|1[4-9]\s*,\s*165|16\s*,\s*185|56\s*,\s*1|245\s*,\s*158|0\s*,\s*1[0-5]\d|2\s*,\s*132|59\s*,\s*130)/i.test(cssSafeCode);
if (!hasInsetSpecular) {
  addResult("WARN", "A07", "干货 2 预警：玻璃卡片缺少顶部/左侧镜面高光棱（inset 高光线）", 5, "添加 inset 0 1.5px 0 rgba(255,255,255,0.95) 模拟斜上方受光厚度");
} else if (!hasColoredShadow) {
  addResult("WARN", "A07", "干货 2 预警：玻璃卡片底影缺少同色焦散彩光（疑似纯灰阴影）", 5, "在 box-shadow 中融入与卡片同色系的柔和彩色底影");
} else {
  addResult("PASS", "A07", "干货 2 达标：镜面亮棱与同色光学焦散彩影完整", 0, "OK");
}

// A08. Rule 3: Concentric Border-Radius Discipline
const radii = [...cssSafeCode.matchAll(/border-radius\s*:\s*(\d+)px/gi)].map((m) => Number(m[1]));
const distinctRadii = new Set(radii.filter((r) => r >= 8 && r <= 48));
if (distinctRadii.size <= 1 && radii.length >= 4) {
  addResult("WARN", "A08", "干货 3 预警：检测到内外容器疑似千篇一律使用同一圆角值", 5, "按同心圆角公式 R_inner = max(0, R_outer - Padding) 区分层级圆角");
} else {
  addResult("PASS", "A08", `干货 3 达标：具备多层级同心圆角体系（${distinctRadii.size} 档梯度圆角）`, 0, "OK");
}

// A09. Rule 8: BAN Ugly Strikethrough (`text-decoration: line-through`)!
const strikeLines = findLines(/text-decoration(?:-line)?\s*:\s*[^;]*line-through/i, cssSafeCode);
if (strikeLines.length > 0) {
  addResult("FAIL", "A09", "违反干货 8：检测到丑陋的删除横线（text-decoration: line-through）", 10, "删除横线划死文字显脏乱！改用翡翠星花微光 + 标题柔和降透明 + 「完成于 HH:MM」时间戳", strikeLines.slice(0, 6));
} else {
  addResult("PASS", "A09", "干货 8 达标：0 丑陋删除横线（人味完成礼合规）", 0, "OK");
}

// A10. Rule 6: Anti-Sluggish Detail/Modal Transition (> 350ms warning)
const slowTransLines = [];
for (let i = 0; i < lines.length; i++) {
  const ln = lines[i];
  if (/(?:modal|detail|dialog|overlay|zoom)/i.test(ln)) {
    const msM = ln.match(/(\d{3,4})ms/i);
    const sM = ln.match(/\b0\.([4-9]\d?)\s*s\b/i);
    if ((msM && Number(msM[1]) > 360) || sM) {
      slowTransLines.push(i + 1);
    }
  }
}
if (slowTransLines.length > 0) {
  addResult("WARN", "A10", "干货 6 预警：检测到详情页/弹窗开合时长 > 0.35s（会显得拖泥带水）", 6, "将原位缩放开合时间压在 180–240ms，并做新旧文字零重影隔离", slowTransLines.slice(0, 5));
} else {
  addResult("PASS", "A10", "干货 6 达标：详情/浮窗过渡干脆利落（<= 0.35s）", 0, "OK");
}

// A11. AI Taste 1.0 Purple-Pink & Fake Stats & Fake Dynamic Island
const purpleLines = findLines(/#7c3aed|#ec4899|#a855f7|from-purple-.*to-pink/i);
const fakeStatLines = findLines(/99\.9%|10x\s|10倍|lorem ipsum|100,000\+/i);
const fakeIslandLines = findLines(/(?:fake-island|dynamic-island-(?:toast|alert|popup)|showIslandToast)/i);
if (purpleLines.length > 0 || fakeStatLines.length > 0 || fakeIslandLines.length > 0) {
  addResult("FAIL", "A11", "命中 AI 味紫粉渐变、预制假数据或假灵动岛弹窗", 10, "替换为低饱和自然色场、真实文案与拇指区玻璃 Snackbar", [...purpleLines, ...fakeStatLines, ...fakeIslandLines].slice(0, 6));
} else {
  addResult("PASS", "A11", "无 AI 味紫粉、无预制假数据、无假灵动岛弹窗", 0, "OK");
}

// A12. Zero Emoji UI Icons
const emojiLines = findLines(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u);
if (emojiLines.length > 0) {
  addResult("FAIL", "A12", `发现 ${emojiLines.length} 行包含 Emoji（禁止用 Emoji 当 App 图标）`, 8, "统一改用干净的线性 SVG 矢量图标", emojiLines.slice(0, 6));
} else {
  addResult("PASS", "A12", "0 个 Emoji 图标（纯矢量图标合规）", 0, "OK");
}

// A13. 100% Free Open-Source Source Han Fonts & Zero Blocking Google Fonts @import
const badFontLines = findLines(/Microsoft YaHei|PingFang|SF Pro|SF Mono|Segoe UI|Consolas|Helvetica Neue|SimHei|SimSun|Arial|Times New Roman/i, cssSafeCode);
const gfImportLines = findLines(/@import\s+url\([^)]*fonts\.googleapis\.com/i, cssSafeCode);
if (badFontLines.length > 0) {
  addResult("FAIL", "A13", "命中闭源系统字体回退黑名单", 10, '仅允许 "Noto Sans SC", "Source Han Sans SC", sans-serif + tabular-nums', badFontLines.slice(0, 6));
} else if (gfImportLines.length > 0) {
  addResult("WARN", "A13", "检测到阻塞首屏的 Google Fonts @import", 4, "移除外部阻塞 @import，使用本地思源字体栈", gfImportLines);
} else {
  addResult("PASS", "A13", "100% 开源思源字体合规且无阻塞外部字体 @import", 0, "OK");
}

// A14. Tabular-Nums Alignment on Data Metrics (Rule 9)
if (!/tabular-nums|tnum/i.test(cssSafeCode)) {
  addResult("WARN", "A14", "干货 9 预警：缺少 font-variant-numeric: tabular-nums（数字跳动会左右晃）", 4, "给数字与计时器加 font-variant-numeric: tabular-nums");
} else {
  addResult("PASS", "A14", "干货 9 达标：数字已锁死等宽（tabular-nums）防左右乱晃", 0, "OK");
}

// A15. Dark/Light Dual-Theme Zero White-Box Leak
const hasDarkTheme = /\[data-theme=["']dark["']\]|data-theme=["']dark["']/i.test(codeOnly);
const whiteSheetLines = [];
const sheetBlockRe = /\.(?:sheet|app-sheet|modal|dialog|drawer|popover)\b[^{}]*\{([^}]*)\}/gi;
let sm;
while ((sm = sheetBlockRe.exec(cssSafeCode)) !== null) {
  if (/background(?:-color)?\s*:\s*(?:white|#fff\b|#ffffff\b)/i.test(sm[1])) {
    whiteSheetLines.push(cssSafeCode.slice(0, sm.index).split(/\r?\n/).length);
  }
}
if (whiteSheetLines.length > 0) {
  addResult("FAIL", "A15", "浮窗/弹窗硬编码纯白背景（深色模式下会穿帮且破坏玻璃一致性）", 8, "统一改用语义变量 var(--surface-sheet) / 液态玻璃变量", whiteSheetLines);
} else if (!hasDarkTheme) {
  addResult("WARN", "A15", "未检测到暗夜双模式（[data-theme=\"dark\"]）", 4, "建议提供一键日光 ↔ 暗夜 Mica 切换并保持所有浮窗风格一致");
} else {
  addResult("PASS", "A15", "日光 ↔ 暗夜双模式语义令牌完整（0 白底弹窗穿帮）", 0, "OK");
}

// A16. prefers-reduced-motion Accessibility Fallback
if (!/prefers-reduced-motion\s*:\s*reduce/i.test(cssSafeCode)) {
  addResult("FAIL", "A16", "缺少 @media (prefers-reduced-motion: reduce) 无障碍防晕降级", 8, "补齐防晕无障碍媒体查询");
} else {
  addResult("PASS", "A16", "已具备 prefers-reduced-motion 无障碍防晕降级", 0, "OK");
}

// A17. Tactile Ergonomics (>= 44px Tap Targets & :active Press Feedback)
const has44Tap = /min-(?:width|height)\s*:\s*(?:4[4-9]|[5-9]\d)px|\.tap-target/i.test(cssSafeCode);
const hasActivePress = /:active\s*\{[^}]*scale\(/i.test(cssSafeCode);
if (!hasActivePress) {
  addResult("WARN", "A17", "缺少 :active 按压缩放即时微反馈", 5, "给按钮添加 :active { transform: scale(0.96); }");
} else if (!has44Tap) {
  addResult("WARN", "A17", "建议显式标注 >=44px 触控热区（.tap-target）", 3, "保证移动端按钮热区 >= 44×44px");
} else {
  addResult("PASS", "A17", "热区与 :active 按压即时微反馈达标", 0, "OK");
}

// A18. Physical Interactions & Human Craft Coverage (Rules 5, 6, 7, 8, 9, 10)
const craftFound = [];
if (/scaleX|stretch[\s\S]{0,120}squash|droplet|vernier|water-thumb|seg-pill|feColorMatrix/i.test(codeOnly)) craftFound.push("WaterSurfaceTension(干货5)");
if (/getBoundingClientRect[\s\S]{0,600}transform|flip|inPlace|openDetail|detailSheet/i.test(codeOnly)) craftFound.push("InPlaceZoom(干货6)");
if (/flight|launchDroplet|flyDrop|parabola|bezier|arc/i.test(codeOnly)) craftFound.push("FlightTrajectory(干货7)");
if (/sparkle|完成于|done-stamp|burst/i.test(codeOnly)) craftFound.push("EmeraldSparkleStamp(干货8)");
if (/meniscus|wave|odometer|breath|4-4-6|chronos/i.test(codeOnly)) craftFound.push("BreathingData(干货9)");
if (/splash|launchSplash|prismLaunch|is-gone/i.test(codeOnly)) craftFound.push("1sPrismSplash(干货10)");

if (craftFound.length === 0) {
  addResult("FAIL", "A18", "未检测到任何水滴物理手感或人味组件（疑似回退静态灰白表格！）", 12, "请至少落地水滴张力、0.20s 原位缩放、星花完成礼、液面水杯/滚轮、1 秒开屏中的 3 项以上");
} else if (craftFound.length < 3) {
  addResult("WARN", "A18", `物理手感与人味细节偏少（命中 ${craftFound.length} 项：${craftFound.join(", ")}）`, 6, "建议补足水滴张力、0.20s 零重影原位缩放、星花时间戳与 1 秒棱镜开屏");
} else {
  addResult("PASS", "A18", `物理手感与人味组件满血（命中 ${craftFound.length} 项：${craftFound.join(", ")}）`, 0, "OK");
}

const failCount = findings.filter((f) => f.level === "FAIL").length;
const warnCount = findings.filter((f) => f.level === "WARN").length;

console.log(`\n=== App Craft Pro V3.0 · 空间液态光学与人味手感体检报告（18 项） ===`);
console.log(`文件：${fullPath}`);
console.log(`综合得分：${score} / 100   |   FAIL: ${failCount}   |   WARN: ${warnCount}\n`);

for (const f of findings) {
  const icon = f.level === "PASS" ? "[PASS]" : f.level === "WARN" ? "[WARN]" : "[FAIL]";
  const loc = f.lineNums.length ? ` (行 ${f.lineNums.join(", ")})` : "";
  console.log(`${icon} ${f.id} ${f.title}${loc}`);
  if (f.level !== "PASS") {
    console.log(`       -> 建议：${f.detail}`);
  }
}

console.log("");
if (failCount === 0 && score >= 90) {
  console.log("✅ 结论：通过 App Craft Pro V3.0 立体液态玻璃与物理手感门禁！");
  process.exit(0);
} else {
  console.log("⚠️ 结论：未通过严格交付门禁，请按上方 [FAIL]/[WARN] 建议修复后再复检！");
  process.exit(failCount > 0 ? 2 : 0);
}
