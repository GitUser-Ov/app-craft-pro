# 板块二：高级物理手感引擎（规则 5 · 水滴张力 / 规则 6 · 0.20s 零重影原位缩放 / 规则 7 · 跨区飞珠）

> **核心理论依据**：Apple WWDC18 #803 *Designing Fluid Interfaces*、WWDC23 *Animate with Springs*、WWDC25 *iOS 26 Liquid Glass* 与实战逐帧调优经验。

---

## 一、规则 5 · 水滴表面张力（体积守恒拉长变扁 + 撞边双回弹 + 液桥拉丝）

```js
const SPRING_PRESETS = {
  smooth:  { k: 300, c: 35 }, // 临界阻尼：页面过渡、透明度（零回弹）
  snappy:  { k: 420, c: 30 }, // 利落跟手：抽屉吸附、开关、原位缩放
  droplet: { k: 340, c: 16 }, // 欠阻尼水滴：滑块/Tab 切页撞边轻弹两下
};

function projectVelocity(vPxPerSec, decel = 0.99) {
  return (vPxPerSec / 1000) * decel / (1 - decel);
}

function rubberBand(delta, maxSpan = 140, c = 0.55) {
  const s = delta < 0 ? -1 : 1;
  const a = Math.abs(delta);
  return s * (1 - 1 / ((a * c) / maxSpan + 1)) * maxSpan;
}

/**
 * 水滴表面张力驱动器：根据实时速度自动计算体积守恒 scaleX / scaleY
 * 往哪滑就往哪拉长、同时微微变扁，撞到边界自然回弹两下！
 */
function createWaterDropletThumb(thumbEl) {
  let x = 0, v = 0, target = 0, raf = 0, lastTs = 0;
  const { k, c } = SPRING_PRESETS.droplet;

  function step(now) {
    const dt = Math.min(0.032, (now - lastTs) / 1000);
    lastTs = now;
    const f = -k * (x - target) - c * v;
    v += f * dt;
    x += v * dt;

    // 体积守恒形变：速度越快，水平拉得越长、垂直压得越扁
    const stretch = 1 + Math.min(0.28, Math.abs(v) * 0.00045);
    const squash = 1 / Math.sqrt(stretch);
    thumbEl.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) scaleX(${stretch.toFixed(3)}) scaleY(${squash.toFixed(3)})`;

    if (Math.abs(x - target) < 0.25 && Math.abs(v) < 1.2) {
      x = target; v = 0; raf = 0;
      thumbEl.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) scale(1)`;
      return;
    }
    raf = requestAnimationFrame(step);
  }

  return {
    glideTo(nextX) {
      target = nextX;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        x = target;
        thumbEl.style.transform = `translate3d(${x}px, 0, 0)`;
        return;
      }
      if (!raf) { lastTs = performance.now(); raf = requestAnimationFrame(step); }
    },
  };
}
```

### 毛细液桥拉丝（相邻按钮 `56–64px` 临界断裂）
- SVG 滤镜：`feGaussianBlur stdDeviation="10"` + `feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10"`；
- **必须双层分离**：底层液珠层挂滤镜产生粘连细水丝，上层 SVG 线性图标零滤镜防糊；拉过 `60px` 临界距离时液丝啪一下断开并触发欠阻尼回弹。

---

## 二、规则 6 · `0.20s` 双向原位缩放 + 零重影文字隔离（核心避坑直抄！）

**两大血泪教训**：
1. **时长死守 `190–220ms`**（`cubic-bezier(0.22, 1, 0.36, 1)`），**绝不能拖到 `> 350ms`**；
2. **严禁新旧文字同时半透明叠在一起发花重影**：用三段时序接力——`0–60ms` 旧卡片内容先彻底隐去到 `0` → `60–100ms` 纯容器形变隔离 → `100–200ms` 详情页内容锐利浮出！

```css
/* 容器快速双向原位缩放（严锁 210ms！） */
.detail-morph-shell {
  position: fixed;
  z-index: 60;
  border-radius: 26px;
  transition: transform 210ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 210ms ease;
  will-change: transform;
}

/* 零重影隔离：源卡片文字 55ms 闪电退场，绝不和详情页重叠！ */
.source-row-ghost-out {
  opacity: 0 !important;
  transition: opacity 55ms linear !important;
}

/* 详情页文字延迟 95ms 等旧字完全消失后再锐利浮出！ */
.detail-inner-content {
  opacity: 0;
  transform: translateY(6px);
  transition: opacity 110ms ease-out 95ms, transform 140ms cubic-bezier(0.22, 1, 0.36, 1) 95ms;
}
.detail-morph-shell.is-open .detail-inner-content {
  opacity: 1;
  transform: translateY(0);
}
```

```js
/**
 * 0.20s 原位双向缩放 + 零重影开合（开与关均有完整动效！）
 */
function openCardInPlace(sourceRowEl, detailShellEl, stageRect) {
  const from = sourceRowEl.getBoundingClientRect();
  const to = detailShellEl.getBoundingClientRect();
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  const sx = from.width / Math.max(1, to.width);
  const sy = from.height / Math.max(1, to.height);

  // 1. 源卡片文字 0-55ms 立即彻底隐去（杜绝发花重影！）
  sourceRowEl.classList.add("source-row-ghost-out");

  // 2. 详情容器瞬间归位到源卡片几何框，再 210ms 原地展开
  detailShellEl.style.transition = "none";
  detailShellEl.style.transformOrigin = "top left";
  detailShellEl.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`;
  detailShellEl.style.visibility = "visible";
  detailShellEl.getBoundingClientRect(); // 强制回流

  detailShellEl.style.transition = "transform 210ms cubic-bezier(0.22, 1, 0.36, 1)";
  detailShellEl.style.transform = "translate3d(0, 0, 0) scale(1, 1)";
  detailShellEl.classList.add("is-open");
}

function closeCardInPlace(sourceRowEl, detailShellEl) {
  const from = sourceRowEl.getBoundingClientRect();
  const to = detailShellEl.getBoundingClientRect();
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  const sx = from.width / Math.max(1, to.width);
  const sy = from.height / Math.max(1, to.height);

  // 1. 详情页文字先快速隐去，再 200ms 精准缩回原位！
  detailShellEl.classList.remove("is-open");
  detailShellEl.style.transition = "transform 200ms cubic-bezier(0.32, 0, 0.22, 1)";
  detailShellEl.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`;

  setTimeout(() => {
    detailShellEl.style.visibility = "hidden";
    sourceRowEl.classList.remove("source-row-ghost-out");
  }, 205);
}
```

---

## 三、规则 7 · 跨区域操作飞行液珠轨迹（给眼睛一条因果线）

点击左下角「开启 25 分钟专注」等远端触发键时，绝不让右上角/顶栏凭空闪出倒计时框：

```js
/**
 * 从出发按钮发射一颗液态翡翠小水滴，沿抛物线飞入目标顶栏后再展开浮窗！
 */
function launchDropletFlight(fromEl, toEl, onArrive) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    if (onArrive) onArrive();
    return;
  }
  const a = fromEl.getBoundingClientRect();
  const b = toEl.getBoundingClientRect();
  const x0 = a.left + a.width * 0.5, y0 = a.top + a.height * 0.5;
  const x1 = b.left + b.width * 0.5, y1 = b.top + b.height * 0.5;
  const cx = (x0 + x1) * 0.5 - 36;
  const cy = Math.min(y0, y1) - 110; // 高抛优雅弧线

  const drop = document.createElement("div");
  drop.style.cssText = [
    "position:fixed;left:0;top:0;width:18px;height:18px;border-radius:50%;z-index:9999;pointer-events:none;",
    "background:radial-gradient(circle at 32% 30%, #A7F3D0 0%, #10B981 55%, #047857 100%);",
    "box-shadow:0 0 18px rgba(16,185,129,0.68), inset 0 1.5px 2px rgba(255,255,255,0.9);",
  ].join("");
  document.body.appendChild(drop);

  const dur = 420;
  const t0 = performance.now();
  function tick(now) {
    const raw = Math.min(1, (now - t0) / dur);
    const u = 1 - Math.pow(1 - raw, 3);
    const inv = 1 - u;
    const x = inv * inv * x0 + 2 * inv * u * cx + u * u * x1;
    const y = inv * inv * y0 + 2 * inv * u * cy + u * u * y1;
    const stretch = 1 + Math.sin(raw * Math.PI) * 0.55;
    const angle = Math.atan2(y1 - y0, x1 - x0);
    drop.style.transform = `translate3d(${x - 9}px, ${y - 9}px, 0) rotate(${angle}rad) scaleX(${stretch.toFixed(2)}) scaleY(${(1 / Math.sqrt(stretch)).toFixed(2)})`;
    if (raw < 1) {
      requestAnimationFrame(tick);
    } else {
      drop.remove();
      if (onArrive) onArrive();
    }
  }
  requestAnimationFrame(tick);
}
```
