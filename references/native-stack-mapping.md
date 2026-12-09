# 三大原生框架一比一映射表（SwiftUI iOS 26 / React Native / Flutter）

> **为什么需要这份映射表？**
> 实测 [ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) 的 `app-interface.csv`（32 条）与 `swiftui / react-native / flutter` 栈表时，我们发现它们只覆盖基础组件语法，且仍推荐机械定时曲线 `Animated.timing(200ms)`。当你的项目从 Mobile Web / PWA 原型迈向正式原生 App 时，直接按本表 1:1 替换为原生满血 API。

---

## 一、全链路能力对照矩阵

| App Craft Pro 核心规范 | Mobile Web / PWA / Capacitor | SwiftUI (iOS 26+) | React Native (Reanimated 3 + RNGH 2) | Flutter 3.x |
| :--- | :--- | :--- | :--- | :--- |
| **安全区与全屏** | `viewport-fit=cover` + `100dvh` + `env(safe-area-inset-*)` | 默认安全区 + `.ignoresSafeArea()` 仅放背景层 | `react-native-safe-area-context` (`useSafeAreaInsets()`) | `SafeArea` + `MediaQuery.paddingOf(context)` |
| **液态玻璃控件层** | `.liquid-glass-ctrl`（仅导航/悬浮控件，禁铺列表） | `.glassEffect()` + `GlassEffectContainer(spacing:)` | `expo-blur` (`BlurView`) + 1px 折光内描边 | `BackdropFilter` + `ImageFilter.blur`（仅悬浮层） |
| **悬浮底栏下滑缩胶囊** | 监听 `scrollTop` 方向切 `.is-minimized` | `TabView { ... }.tabBarMinimizeBehavior(.onScrollDown)` | 自定义底部浮栏 + `useAnimatedScrollHandler` 驱动高度/透明 | `NotificationListener<UserScrollNotification>` + `AnimatedContainer` |
| **柔焦滚动边界** | `.edge-fade-top / .edge-fade-bottom` 渐变遮罩 | `.scrollEdgeEffectStyle(.soft, for: .all)` | `MaskedView` / `LinearGradient` 顶底渐隐层 | `ShaderMask` 渐隐边缘 |
| **数学同心圆角 + 超椭圆** | `R_inner = max(0, R_outer - p)` + `corner-shape: squircle` | `.clipShape(.rect(corners: .concentric))` | 手算 `outerRadius - padding` + `borderCurve: 'continuous'` | `ContinuousRectangleBorder` + `outer - padding` |
| **三档可打断弹簧** | `SpringDriver` (`smooth` / `snappy` / `bouncy`) | `.smooth` / `.snappy` / `.bouncy` (WWDC23) | `withSpring(val, { damping, stiffness, velocity })` | `SpringSimulation(SpringDescription(...))` |
| **速度预测（`0.998`）** | `projectVelocity(v, 0.998)` | `UIScrollView.DecelerationRate.normal` | `withDecay({ velocity, deceleration: 0.998 })` | `ClampingScrollSimulation` / `BouncingScrollPhysics` |
| **多档弹簧抽屉 + 0.92 缩退** | `createFluidSheet` + 背景 `scale(0.92)` | `.sheet` + `.presentationDetents([.medium, .large])` | `@gorhom/bottom-sheet` + `useAnimatedStyle` 缩退底页 | `showCupertinoModalPopup` / `DraggableScrollableSheet` |
| **左缘侧滑 + `-30%` 视差** | `bindEdgeSwipeBack` (`0–34px` 边缘区) | `NavigationStack` 原生自带交互式 Pop | `@react-navigation/native-stack` (`gestureEnabled: true`) | `CupertinoPageRoute`（自带边缘右滑与 `-30%` 视差） |
| **共享元素展开** | `flipOpenDetail` (FLIP) | `.matchedGeometryEffect(id:in:)` / `.navigationTransition(.zoom)` | Reanimated `sharedTransitionTag` | `Hero(tag: 'card-id')` |
| **触觉三分法** | `triggerHaptic(...)` 语义封装 | `.sensoryFeedback(.impact/.selection/.success, trigger:)` | `expo-haptics` (`selectionAsync` / `impactAsync` / `notificationAsync`) | `HapticFeedback.selectionClick()` / `mediumImpact()` |
| **防晕无障碍降级** | `@media (prefers-reduced-motion: reduce)` | `@Environment(\.accessibilityReduceMotion)` | `AccessibilityInfo.isReduceMotionEnabled()` | `MediaQuery.disableAnimationsOf(context)` |

---

## 二、三大原生栈直抄精髓片段（纠正 `ui-ux-pro-max` 机械曲线）

### 2.1 SwiftUI (iOS 26 Liquid Glass + Concentric + Snappy Spring + Sensory Feedback)
```swift
struct IdeaHomeView: View {
    @State private var showComposer = false
    @Namespace private var glassNS
    @State private var savedTrigger = false

    var body: some View {
        NavigationStack {
            List {
                // 内容层：绝不加 .glassEffect()，保持清晰高可读！
                IdeaRowCard()
            }
            .navigationTitle("拾声")
            .scrollEdgeEffectStyle(.soft, for: .all)
            .safeAreaInset(edge: .bottom) {
                // 控件层：仅悬浮操作栏使用 Liquid Glass，且支持间距内液态融合
                GlassEffectContainer(spacing: 28) {
                    HStack(spacing: 12) {
                        Button("语音速记") {
                            withAnimation(.snappy(duration: 0.35)) { showComposer = true }
                        }
                        .glassEffectID("fab", in: glassNS)
                    }
                    .padding(10)
                    .clipShape(.rect(corners: .concentric))
                }
            }
            .sheet(isPresented: $showComposer) {
                VoiceComposerSheet()
                    .presentationDetents([.medium, .large])
                    .presentationDragIndicator(.visible)
            }
            .sensoryFeedback(.success, trigger: savedTrigger)
        }
    }
}
```

### 2.2 React Native (Reanimated 3 + Gesture Handler 2 · 彻底替代 `Animated.timing`)
```tsx
// 纠正 ui-ux-pro-max app-interface.csv 第 23 条的机械 timing 曲线：
// 在 UI 线程跑可打断弹簧并继承松手初速度！
import { Gesture } from "react-native-gesture-handler";
import { useSharedValue, withSpring, runOnJS } from "react-native-reanimated";
import * as Haptics from "expo-haptics";

const translateY = useSharedValue(0);

const pan = Gesture.Pan()
  .onUpdate((e) => {
    translateY.value = Math.max(0, e.translationY);
  })
  .onEnd((e) => {
    // 速度预测：轻快向下甩直接关闭，不死卡 50% 距离
    const projected = translateY.value + (e.velocityY / 1000) * 0.99 / (1 - 0.99);
    if (e.velocityY > 520 || projected > 240) {
      runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Light);
      translateY.value = withSpring(600, { damping: 35, stiffness: 300, velocity: e.velocityY });
    } else {
      translateY.value = withSpring(0, { damping: 30, stiffness: 420, velocity: e.velocityY });
    }
  });
```

### 2.3 Flutter 3.x（物理弹簧 + iOS 风格橡皮筋滚动 + `PopScope` 预测返回）
```dart
// 全列表启用 BouncingScrollPhysics 橡皮筋越界，卡片详情用 CupertinoPageRoute + Hero 共享元素
CustomScrollView(
  physics: const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics()),
  slivers: [
    const CupertinoSliverNavigationBar(largeTitle: Text('拾声')),
    SliverList.builder(
      itemCount: ideas.length,
      itemBuilder: (context, index) => Hero(
        tag: 'idea-${ideas[index].id}',
        child: IdeaCard(item: ideas[index]),
      ),
    ),
  ],
);
```
