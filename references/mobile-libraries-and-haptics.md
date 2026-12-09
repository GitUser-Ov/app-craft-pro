# 板块三：还原真实人味组件（规则 8–10）× 凸透镜折射 × 触觉三分法

> **核心设计观**：*高级的设计是用来帮你看清信息的，不是用来堆满特效炫技的。*（MIT 致谢：[Libraries.dev](https://github.com/Jakubantalik/Libraries.dev)）

---

## 一、规则 8 · 彻底禁用删除横线：翡翠星花微光 + 完成时间戳

**严禁使用 `text-decoration: line-through`**！完成勾选时：
1. 在圆圈周围绽放 **6–8 颗极细翡翠星花微光粒子**（`360ms` 淡出）；
2. 任务标题柔和退后一层（`opacity: 0.56`，绝不划横线）；
3. 下方清晰盖一枚 **`完成于 09:41`** 极简翡翠时间戳胶囊。

```css
.task-row.is-done .task-title {
  opacity: 0.56;
  text-decoration: none !important; /* 严禁 line-through！ */
  transition: opacity 200ms ease;
}
.done-stamp-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 700;
  color: #047857;
  background: rgba(16, 185, 129, 0.14);
  font-variant-numeric: tabular-nums;
}
[data-theme="dark"] .done-stamp-pill {
  color: #6EE7B7;
  background: rgba(16, 185, 129, 0.20);
}
```

```js
function burstEmeraldSparkles(anchorEl) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const r = anchorEl.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let i = 0; i < 8; i++) {
    const p = document.createElement("span");
    const ang = (i / 8) * Math.PI * 2;
    const dist = 16 + (i % 2) * 8;
    p.style.cssText =
      "position:fixed;left:0;top:0;width:5px;height:5px;border-radius:50%;pointer-events:none;z-index:9999;" +
      "background:#10B981;box-shadow:0 0 8px rgba(16,185,129,0.75);" +
      `transform:translate3d(${cx}px,${cy}px,0) scale(1);transition:transform 360ms cubic-bezier(0.22,1,0.36,1),opacity 360ms ease;`;
    document.body.appendChild(p);
    requestAnimationFrame(() => {
      p.style.transform = `translate3d(${cx + Math.cos(ang) * dist}px,${cy + Math.sin(ang) * dist}px,0) scale(0.2)`;
      p.style.opacity = "0";
    });
    setTimeout(() => p.remove(), 380);
  }
}
```

---

## 二、规则 9 · 砍掉无用千颗粒子！改用 3 种克制会呼吸的数据组件

### 2.1 弹性滚轮大数字（锁死等宽 `tabular-nums` + 轻微虚焦合焦）
```css
.kpi-odometer {
  font-variant-numeric: tabular-nums;
  font-feature-settings: "tnum" 1;
  transition: filter 160ms ease, transform 200ms cubic-bezier(0.22, 1, 0.36, 1);
}
.kpi-odometer.is-rolling {
  filter: blur(1.8px);
  transform: translateY(-2px);
}
```

### 2.2 会晃动的玻璃液面弯月水杯（取代呆板直线进度条）
- 使用双层正弦波 SVG（后波半透明 `0.36` + 前波实色渐变 + 顶部 `2.5px` 纯白弯月高光弧 + 左侧竖向玻璃高光条），水位随核心数据平滑起伏，绝不僵硬跳变。

### 2.3 极简 24 小时表镜 + 一键平滑切换「4-4-6 呼吸复位」
- 收掉满屏华而不实的 1,000+ 彩色粒子！把每日/每周节奏收进一块干净通透的环形玻璃表镜，只展示真正有用的时段弧光，并支持一键平滑切换为「吸气 4s · 屏息 4s · 呼气 6s」呼吸复位工具。

---

## 三、规则 10 · `< 1 秒` 仪式感棱镜开屏（告别转圈圈发呆！）

```css
.prism-launch-splash {
  position: absolute;
  inset: 0;
  z-index: 900;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  background: var(--ambient-light-field);
  transition: opacity 280ms cubic-bezier(0.22, 1, 0.36, 1), transform 320ms cubic-bezier(0.22, 1, 0.36, 1);
}
.prism-launch-splash.is-gone {
  opacity: 0;
  transform: scale(1.04);
  pointer-events: none;
}
```
> 计时红线：开屏驻留 + 消散总时长严格控制在 **`0.75s–0.95s`** 内（严禁拖到 2–3 秒阻塞用户！），并可在界面设置角落提供一键重播开屏供展示。

---

## 四、Apple HIG 触觉三分法 + 无障碍防晕降级

```js
function triggerHaptic(type = "selection") {
  const bridge = window.webkit?.messageHandlers?.haptics || window.AppNativeHaptics;
  if (bridge && typeof bridge.postMessage === "function") {
    bridge.postMessage({ type });
  } else if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    const patterns = { selection: [8], impactLight: [12], impactMedium: [20], success: [14, 46, 22], error: [28, 36, 28] };
    try { navigator.vibrate(patterns[type] || [10]); } catch {}
  }
  window.dispatchEvent(new CustomEvent("app:haptic", { detail: { type, ts: Date.now() } }));
}
```

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 120ms !important;
    scroll-behavior: auto !important;
  }
}
```
