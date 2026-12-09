# L0 双端套壳病清除底座 × 板块一：空间液态光学（规则 1–4）

> **V3.0 核心升级**：彻底解决 AI 给卡片糊一层厚白半透明膜导致「发白发闷」的通病，提供 **日光四极柔光场（默认）↔ 暗夜 Obsidian Mica** 双模式可复制 CSS 令牌，同时覆盖 **iPhone 16 Pro 真机比例（`393×852`）** 与 **Windows 11 / macOS Mica 桌面工作台**。

---

## 一、L0 · 祛除「网页套壳病」强制底座

```html
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover, interactive-widget=resizes-content" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
```

```css
:root {
  --font-sans: "Noto Sans SC", "Source Han Sans SC", sans-serif;
  --sat: env(safe-area-inset-top, 14px);
  --sab: env(safe-area-inset-bottom, 16px);
}

*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  -webkit-tap-highlight-color: transparent;
}

html {
  height: 100%;
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
  -webkit-text-size-adjust: 100%;
}

body {
  min-height: 100dvh; /* 严禁 100vh */
  font-family: var(--font-sans);
  font-variant-numeric: tabular-nums;
  overscroll-behavior: none;
  color: var(--ink-primary);
  background: var(--ambient-light-field);
}

button, a, nav, header, [role="button"], [role="tab"] {
  -webkit-user-select: none;
  user-select: none;
  -webkit-touch-callout: none;
  touch-action: manipulation;
}
.selectable-body { -webkit-user-select: text; user-select: text; }

/* 强制 >= 16px，免疫 iOS 输入框聚焦强行放大页面 */
input, textarea, select {
  font-family: var(--font-sans);
  font-size: 16px;
  line-height: 1.5;
  color: var(--ink-primary);
  background: var(--surface-input);
  border: 1px solid var(--border-subtle);
  outline: none;
}

.scroll-contain { overscroll-behavior: contain; -webkit-overflow-scrolling: touch; }
.tap-target { min-width: 44px; min-height: 44px; display: inline-flex; align-items: center; justify-content: center; }
.pressable { transition: transform 150ms cubic-bezier(0.22, 1, 0.36, 1), opacity 150ms ease; }
.pressable:active { transform: scale(0.96); opacity: 0.88; }
```

---

## 二、规则 1–4 · 空间液态光学双模式完整令牌

### 规则 1：玻璃背后先铺四极柔光场（让玻璃有光可折）
### 规则 2：正面清透 + 顶左 1.5px 镜面亮棱 + 同色焦散彩光底影
### 规则 3：数学同心圆角 `R_inner = max(0, R_outer - Padding)`
### 规则 4：二八配色法则（80% 清透无色，仅 1–2 张核心卡内部透彩光）

```css
:root {
  /* === 日光空间液态光学（Default Daylight） === */
  --ambient-light-field:
    radial-gradient(58% 64% at 18% 20%, rgba(56, 152, 255, 0.30) 0%, transparent 62%),
    radial-gradient(54% 58% at 84% 22%, rgba(255, 166, 108, 0.26) 0%, transparent 60%),
    radial-gradient(58% 60% at 52% 86%, rgba(36, 200, 150, 0.28) 0%, transparent 64%),
    radial-gradient(46% 52% at 88% 82%, rgba(138, 122, 248, 0.16) 0%, transparent 58%),
    #DCE7F5;

  --ink-primary: #0B1320;
  --ink-secondary: #475569;
  --ink-muted: #64748B;

  /* 80% 无色清透辅助卡：中心通透、绝不发白发闷 */
  --glass-neutral-bg: linear-gradient(154deg, rgba(255,255,255,0.68) 0%, rgba(240,248,255,0.32) 52%, rgba(255,255,255,0.56) 100%);
  --glass-rim: rgba(255, 255, 255, 0.94);
  --glass-bevel: inset 0 1.6px 0 rgba(255, 255, 255, 0.98), inset 1.4px 0 0 rgba(255, 255, 255, 0.85);
  --glass-caustic-blue: 0 20px 44px -14px rgba(14, 165, 233, 0.24), 0 6px 16px rgba(10, 28, 64, 0.08);
  --glass-caustic-emerald: 0 22px 48px -14px rgba(16, 185, 129, 0.26), 0 6px 16px rgba(10, 28, 64, 0.08);
  --glass-caustic-amber: 0 22px 48px -14px rgba(245, 158, 11, 0.24), 0 6px 16px rgba(10, 28, 64, 0.08);

  /* 20% 核心主角卡内部微光（藏进玻璃内部透出来） */
  --glass-hero-emerald:
    radial-gradient(85% 90% at 24% 24%, rgba(52, 211, 153, 0.24) 0%, transparent 72%),
    var(--glass-neutral-bg);
  --glass-hero-amber:
    radial-gradient(85% 90% at 78% 24%, rgba(251, 146, 60, 0.22) 0%, transparent 72%),
    var(--glass-neutral-bg);

  /* 数学同心圆角（规则 3） */
  --r-outer: 28px;
  --pad-card: 10px;
  --r-inner: calc(var(--r-outer) - var(--pad-card)); /* 18px */

  --surface-sheet: rgba(244, 249, 255, 0.90);
  --surface-input: rgba(255, 255, 255, 0.72);
  --border-subtle: rgba(15, 23, 42, 0.10);
}

[data-theme="dark"] {
  /* === 暗夜 Obsidian Mica（无深青点阵网格、无刺眼绿光晕） === */
  --ambient-light-field:
    radial-gradient(56% 62% at 20% 22%, rgba(14, 165, 233, 0.16) 0%, transparent 64%),
    radial-gradient(52% 58% at 82% 76%, rgba(16, 185, 129, 0.13) 0%, transparent 64%),
    #0A0D12;

  --ink-primary: #F8FAFC;
  --ink-secondary: #94A3B8;
  --ink-muted: #64748B;

  --glass-neutral-bg: linear-gradient(154deg, rgba(255,255,255,0.09) 0%, rgba(20,26,38,0.62) 52%, rgba(255,255,255,0.05) 100%);
  --glass-rim: rgba(255, 255, 255, 0.18);
  --glass-bevel: inset 0 1.4px 0 rgba(255, 255, 255, 0.28), inset 1px 0 0 rgba(255, 255, 255, 0.16);
  --glass-caustic-blue: 0 24px 56px -14px rgba(0, 0, 0, 0.65), 0 10px 26px -8px rgba(14, 165, 233, 0.22);
  --glass-caustic-emerald: 0 24px 56px -14px rgba(0, 0, 0, 0.65), 0 10px 26px -8px rgba(16, 185, 129, 0.24);
  --glass-caustic-amber: 0 24px 56px -14px rgba(0, 0, 0, 0.65), 0 10px 26px -8px rgba(245, 158, 11, 0.22);

  --surface-sheet: rgba(16, 20, 29, 0.92);
  --surface-input: rgba(255, 255, 255, 0.06);
  --border-subtle: rgba(255, 255, 255, 0.12);
}

.prism-glass-card {
  border-radius: var(--r-outer);
  padding: var(--pad-card);
  background: var(--glass-neutral-bg);
  backdrop-filter: blur(26px) saturate(185%);
  -webkit-backdrop-filter: blur(26px) saturate(185%);
  border: 1.4px solid var(--glass-rim);
  box-shadow: var(--glass-bevel), var(--glass-caustic-blue);
}
.prism-glass-inner {
  border-radius: var(--r-inner); /* 严格外圆角减内边距！ */
}
@supports (corner-shape: squircle) {
  .prism-glass-card, .prism-glass-inner { corner-shape: squircle; }
}
```

---

## 三、双端真机画幅与质感一致性硬规范

1. **手机端（iPhone 16 Pro 真实比例）**：
   - 桌面预览时将手机壳严格锁死在 **`width: 393px; height: 852px; border-radius: 54px; overflow: hidden;`**（带顶栏灵动岛与底部固定玻璃导航栏，内容区在手机壳**内部滚动**），**严禁把手机壳拉长到 1200px+ 变成奇怪的超长条**；且主滚动区底部必须留足 `padding-bottom`（悬浮 Dock 高度 + 悬浮主操作条高度 + `24px`），避免滚到底部时文字被底栏或悬浮按钮遮挡！
   - 当浏览器视口 `max-width: 520px` 时，自动隐藏外框铺满 `width: 100%; height: 100dvh;`。
2. **电脑端（Windows 11 / macOS Mica 工作台）**：
   - 左侧导航栏（`210–230px`）+ 顶部统一搜索/状态栏 + 主内容区双栏克制布局，四周留足呼吸空间；
   - **一致性铁律**：所有二级弹层（专注浮窗、语音录制浮层、设置弹窗、底部按钮）必须复用同一套 `.prism-glass-card` 液态玻璃变量，绝不允许主界面是液态玻璃、弹出来的录制框或按钮退回普通灰白边框！
