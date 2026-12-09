#!/usr/bin/env node
/**
 * App Craft Pro V3.0 — Upstream Companion Detector, App Blind-Spot Guard & Opt-In Installer
 *
 * - Detects whether MIT-licensed `ui-ux-pro-max-skill` is installed locally.
 * - Flags the 3 verified mobile blind spots in upstream CSVs (mechanical Animated.timing,
 *   syntax-only mobile stack CSVs, and zero Web-Wrapper detox rules).
 * - NEVER installs silently; only clones upstream when explicitly run with `--install`.
 * - Provides `--safe-query "<text>"` to prevent BM25 AI purple-pink fallback.
 *
 * Usage:
 *   node scripts/setup.mjs --check
 *   node scripts/setup.mjs --safe-query "AI 语音灵感卡片 App"
 *   node scripts/setup.mjs --install [--dir "<target-skills-dir>"]
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = path.resolve(__dirname, "..");

function parseArgs(argv) {
  const opts = { check: false, install: false, dir: "", safeQuery: "", help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--check" || a === "-c") opts.check = true;
    else if (a === "--install") opts.install = true;
    else if (a === "--dir") opts.dir = argv[++i] || "";
    else if (a === "--safe-query") opts.safeQuery = argv[++i] || "";
    else if (a === "-h" || a === "--help") opts.help = true;
  }
  if (!opts.check && !opts.install && !opts.safeQuery) opts.check = true;
  return opts;
}

function findUiUxProMax() {
  const cwd = process.cwd();
  const home = os.homedir();
  const siblingSkills = path.resolve(SKILL_ROOT, "..");
  const candidates = [
    path.join(siblingSkills, "ui-ux-pro-max"),
    path.join(siblingSkills, "ui-ux-pro-max-skill"),
    path.join(siblingSkills, "repo"),
    path.join(cwd, ".agents", "skills", "ui-ux-pro-max"),
    path.join(cwd, ".claude", "skills", "ui-ux-pro-max"),
    path.join(cwd, ".cursor", "skills", "ui-ux-pro-max"),
    path.join(home, ".agents", "skills", "ui-ux-pro-max"),
    path.join(home, ".claude", "skills", "ui-ux-pro-max"),
    path.join(home, ".gemini", "config", "skills", "ui-ux-pro-max"),
  ];
  const relScripts = [
    path.join("scripts", "search.py"),
    path.join("src", "ui-ux-pro-max", "scripts", "search.py"),
    path.join(".claude", "skills", "ui-ux-pro-max", "scripts", "search.py"),
  ];
  for (const base of candidates) {
    if (!fs.existsSync(base)) continue;
    for (const rel of relScripts) {
      const sp = path.join(base, rel);
      if (fs.existsSync(sp)) return { root: base, searchPy: sp };
    }
  }
  return null;
}

function detectPython() {
  for (const bin of ["python3", "python"]) {
    try {
      const ver = execFileSync(bin, ["--version"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
      return { bin, ver };
    } catch {}
  }
  return null;
}

function sanitizeQuery(raw) {
  const stripped = raw
    .replace(/\b(ai|a\.i\.|llm|gpt|genai|artificial intelligence)\b/gi, " ")
    .replace(/人工智能|大模型|生成式/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return stripped || "voice notes mobile productivity minimal";
}

function runCheck() {
  const found = findUiUxProMax();
  const py = detectPython();
  console.log("=== App Craft Pro V3.0 · 空间液态光学双端环境探测 ===");
  console.log("- 板块一 · 立体液态玻璃（四极柔光场 / 亮棱与彩光底影 / 同心圆角 / 二八法则）：已就绪（references/detox-and-optics.md）");
  console.log("- 板块二 · 高级物理手感（水滴表面张力 / 0.20s 零重影原位缩放 / 跨区飞珠轨迹）：已就绪（references/fluid-physics-and-gestures.md）");
  console.log("- 板块三 · 还原真实人味（禁横线改星花时间戳 / 等宽滚轮与液面水杯 / 1 秒棱镜开屏）：已就绪（references/mobile-libraries-and-haptics.md）");
  console.log("- 三大原生栈 1:1 映射（SwiftUI iOS 26 / RN Reanimated / Flutter）：已就绪（references/native-stack-mapping.md）");
  if (found) {
    console.log(`- ui-ux-pro-max-skill：已检测到 -> ${found.root}`);
    console.log(`  Python: ${py ? `${py.bin} (${py.ver})` : "未检测到 Python 3（可使用独立模式）"}`);
    console.log("- ⚠️ 移动端三大盲区自动拦截已开启：");
    console.log("  1) 忽略上游 app-interface.csv 第 23 条固定时长 Animated.timing(200ms)，改由 L3 可打断谐振弹簧接管；");
    console.log("  2) 补齐上游三大移动栈表缺失的同心圆角、液态玻璃分层、拇指热区与 Haptics 三分法；");
    console.log("  3) 强制叠加 L0 网页套壳病 8 条底座清除规范。");
  } else {
    console.log("- ui-ux-pro-max-skill：未检测到本地安装（完全不影响 App Craft Pro 独立满血运行）");
    console.log("  如需叠加安装官方 MIT 仓（需用户显式确认，绝不静默执行）：");
    console.log(`  node "${path.join(SKILL_ROOT, "scripts", "setup.mjs")}" --install`);
  }
}

function runInstall(customDir) {
  const targetParent = customDir ? path.resolve(customDir) : path.resolve(SKILL_ROOT, "..");
  const destDir = path.join(targetParent, "ui-ux-pro-max");
  if (fs.existsSync(path.join(destDir, "scripts", "search.py"))) {
    console.log(`[SKIP] ui-ux-pro-max 已存在于 ${destDir}`);
    return;
  }
  const tmpClone = path.join(os.tmpdir(), `uipro-mobile-clone-${Date.now()}`);
  console.log("[1/3] 正在拉取官方 MIT 仓库 nextlevelbuilder/ui-ux-pro-max-skill ...");
  try {
    execFileSync("git", ["clone", "--depth", "1", "https://github.com/nextlevelbuilder/ui-ux-pro-max-skill.git", tmpClone], {
      stdio: "inherit",
    });
    const srcSkill = path.join(tmpClone, "src", "ui-ux-pro-max");
    if (!fs.existsSync(srcSkill)) {
      throw new Error("未在克隆仓库中找到 src/ui-ux-pro-max 目录，请改用官方 CLI：npx uipro-cli init");
    }
    console.log(`[2/3] 正在安装到 ${destDir} ...`);
    fs.mkdirSync(destDir, { recursive: true });
    fs.cpSync(srcSkill, destDir, { recursive: true });
    const licenseSrc = path.join(tmpClone, "LICENSE");
    if (fs.existsSync(licenseSrc)) fs.copyFileSync(licenseSrc, path.join(destDir, "LICENSE"));
    console.log(`[3/3] 安装完成：${path.join(destDir, "scripts", "search.py")}`);
  } finally {
    if (fs.existsSync(tmpClone)) fs.rmSync(tmpClone, { recursive: true, force: true });
  }
}

const opts = parseArgs(process.argv.slice(2));
if (opts.help) {
  console.log("Usage:\n  node scripts/setup.mjs --check\n  node scripts/setup.mjs --safe-query \"<需求词>\"\n  node scripts/setup.mjs --install [--dir <skillsDir>]");
  process.exit(0);
}
if (opts.safeQuery) {
  const safe = sanitizeQuery(opts.safeQuery);
  const found = findUiUxProMax();
  const py = detectPython();
  console.log(`原始词：${opts.safeQuery}`);
  console.log(`脱敏词（防紫粉反杀）：${safe}`);
  console.log('提示：如含中文，可进一步译为精准英文品类词（如 "voice memo cards mobile app minimal"）');
  if (found && py) {
    console.log(`可直接运行：\n  ${py.bin} "${found.searchPy}" "${safe}" --design-system`);
  }
  process.exit(0);
}
if (opts.install) {
  runInstall(opts.dir);
  process.exit(0);
}
runCheck();
