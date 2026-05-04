# UI 现代化极简改造 — 设计规格

> 2026-05-04 | 决策：剔除武侠风，转向暖灰现代极简 + 浅深双模

## 总览

| 维度 | 当前 | 目标 |
|------|------|------|
| 色彩体系 | 黑金武侠（wuxia-gold/cyan/red/ink） | 暖灰双模（深色+浅色），中性暖灰基调 |
| 字体 | Inter + SimSun/Songti 混用，font-serif 大量存在 | Noto Sans SC 统一 UI，LXGW WenKai 仅首页标题 |
| 动效 | 几乎无过渡，交互生硬 | 双节奏缓动系统：soft（日常）+ snappy（状态切换） |
| 风格意象 | 国风/古卷/武侠 | Linear / Vercel 式暖灰极简高级感 |

---

## 第一层：CSS 变量重建

### 1.1 `ui/theme.css` 深色模式

```css
:root {
  --ui-bg-base:         14 14 18;
  --ui-bg-elevated:     24 24 30;
  --ui-bg-overlay:        0  0  0;

  --ui-border-default:  44 44 52;
  --ui-border-subtle:   32 32 38;
  --ui-border-strong:   64 64 74;

  --ui-text-primary:   250 250 250;
  --ui-text-secondary: 180 180 190;
  --ui-text-tertiary:  110 110 118;
  --ui-text-inverse:    14  14  18;

  --ui-accent:         140 135 150;
  --ui-accent-hover:   165 158 175;
  --ui-accent-muted:    85  82  92;

  --ui-success:  74 222 128;
  --ui-warning: 250 204  21;
  --ui-danger:  248 113 113;
  --ui-info:     96 180 250;

  --ui-shadow-sm:  0 1px 2px 0 rgb(0 0 0 / 0.3);
  --ui-shadow-md:  0 4px 6px -1px rgb(0 0 0 / 0.4);
  --ui-shadow-lg:  0 10px 15px -3px rgb(0 0 0 / 0.5);
  --ui-shadow-xl:  0 20px 40px -5px rgb(0 0 0 / 0.6);

  --ui-duration-fast:   150ms;
  --ui-duration-normal: 200ms;
  --ui-duration-slow:   300ms;
  --ui-easing-soft:     cubic-bezier(0.4, 0, 0.2, 1);
  --ui-easing-snappy:   cubic-bezier(0.16, 1, 0.3, 1);

  --ui-font-sans:    "Inter", "Noto Sans SC", system-ui, sans-serif;
  --ui-font-display: "LXGW WenKai", cursive;
  --ui-font-mono:    "JetBrains Mono", "Fira Code", ui-monospace, monospace;
}
```

### 1.2 `ui/theme.css` 浅色模式

```css
:root.light {
  --ui-bg-base:         248 248 246;
  --ui-bg-elevated:     255 255 255;

  --ui-border-default:  226 226 232;
  --ui-border-subtle:   240 240 244;
  --ui-border-strong:   200 200 210;

  --ui-text-primary:     24  24  28;
  --ui-text-secondary:  100 100 112;
  --ui-text-tertiary:   170 170 178;
  --ui-text-inverse:    250 250 250;

  --ui-accent:         105 100 115;
  --ui-accent-hover:    80  75  90;
  --ui-accent-muted:   190 185 198;

  --ui-shadow-sm:  0 1px 2px 0 rgb(0 0 0 / 0.06);
  --ui-shadow-md:  0 4px 6px -1px rgb(0 0 0 / 0.08);
  --ui-shadow-lg:  0 10px 15px -3px rgb(0 0 0 / 0.1);
  --ui-shadow-xl:  0 20px 40px -5px rgb(0 0 0 / 0.12);
}
```

### 1.3 删除项

- `root-theme.css`：删除全部 `--c-*` 变量（ink-black, wuxia-gold/gold-dark/cyan/red/paper-white）
- `tailwind.config.cjs`：删除 `wuxia-ink/wuxia-gold/wuxia-cyan/wuxia-red/wuxia-paper` 颜色注册；新增 `ui-accent-hover`
- `tailwind.config.cjs`：删除 `fontFamily.serif`（SimSun/Songti）
- `styles/themes.ts`：删除 `--c-*` 变量写入逻辑，`应用主题到根元素` 改为设置 `--ui-*` 变量
- 所有 `--ui-XX-font-*` 自定义令牌变量（`构建UI文字CSS变量` 逻辑）：删除，CSS 层面用统一字体变量替代
- `components/` 中所有 `style={{ fontFamily: 'var(--ui-XX-font-family, ...)' }}` 内联字体样式：删除

---

## 第二层：武侠残留清洗

### 全局颜色引用替换

| 旧 class / 引用 | 新 class / 引用 |
|----------------|----------------|
| `text-wuxia-gold` / `text-wuxia-gold/70` 等 | `text-ui-accent` |
| `border-wuxia-gold` / `border-wuxia-gold/25` 等 | `border-ui-accent` / `border-ui-border` |
| `bg-wuxia-*` | `bg-ui-accent` / `bg-ui-bg-elevated` |
| `text-wuxia-cyan` | `text-ui-accent` |
| `text-wuxia-red` | `text-ui-danger` |
| `bg-ink-black` / `from-ink-black` | `bg-ui-base` / `from-ui-base` |
| `animate-wuxia-flow` | 删除或替换 `animate-fadeIn` |
| `shadow-wuxia-*` | `shadow-ui-*` |

### 字体引用替换

| 旧 | 新 |
|----|-----|
| `font-serif` | `font-sans` |
| `style={{ fontFamily: 'var(--ui-页面标题-font-family, ...)' }}` | 删除整个 style 属性 |
| `style={{ fontFamily: 'var(--ui-按钮-font-family, ...)' }}` | 删除 |
| `style={{ fontFamily: 'var(--ui-辅助文本-font-family, ...)' }}` | 删除 |
| `style={{ fontFamily: 'var(--ui-等宽信息-font-family, ...)' }}` | 删除 |

### 文件清理

- 确认无引用后删除 `styles/components/` 下的武侠主题CSS文件（如有）
- `styles/themes.ts` 中 `THEMES` 对象保留但简化变量映射

---

## 第三层：动效系统

### CSS 变量

已在第一层 `ui/theme.css` 中定义 `--ui-easing-soft` 和 `--ui-easing-snappy`。

### 组件装配清单

| 组件 | 文件 | 动画 | timing |
|------|------|------|--------|
| **Modal** | `ui/Modal.tsx` | 遮罩 fadeIn 150ms + 面板 scale(0.96→1) + opacity | snappy 200ms |
| **Sheet** | `ui/Sheet.tsx` | 遮罩 fadeIn + 面板 translateX (left:-20px/right:20px → 0) | snappy 250ms |
| **Toast** | `ui/ToastProvider.tsx` | 进场 slide-up + 退出 opacity→0 translateX(16px) scale(0.95) | soft 300ms |
| **DropdownMenu** | `ui/DropdownMenu.tsx` | 展开 scale(0.95→1) + opacity(0→1) | soft 150ms |
| **Tooltip** | `ui/Tooltip.tsx` | fadeIn + translateY(-2px) | soft 150ms |
| **Tabs** | `ui/Tabs.tsx` | 指示器 translateX 过渡 | soft 200ms |
| **Button** | `ui/Button.tsx` | hover scale(1.02) + active scale(0.98) | soft 150ms |
| **Toggle** | `ui/Toggle.tsx` | 滑块 translateX 过渡 | soft 150ms |

### 实现方式

Tailwind `animation-*` 类 + 必要时 tailwind.config.cjs 补充 keyframes。不引入第三方动画库。

---

## 第四层：主题切换 UI

### 新增文件

**`components/layout/ThemeToggle.tsx`**

```tsx
// 功能规格：
// - 月亮(暗色模式) / 太阳(浅色模式) 双态图标
// - 点击切换: document.documentElement.classList.toggle('dark')
// - 写入 localStorage: key='lu-one-theme', value='dark'|'light'
// - 与 index.html 中 initTheme 脚本共享同一 storage key
// - SVG 图标从 components/layout/icons/ 复用
// - 接受可选的 className prop 用于定位
```

### 放置位置

1. `LandingPage.tsx`：右上角（替换现有"全屏"按钮旁）
2. `TopBar.tsx`：设置区域或右侧工具栏

### 图标选择

- 深色模式激活时 → 显示太阳图标（暗示可切到浅色）
- 浅色模式激活时 → 显示月亮图标（暗示可切到深色）
- 可从现有 `components/layout/icons/` 中新增 SunIcon + MoonIcon

---

## 第五层：页面精修

### 5.1 LandingPage

| 项目 | 当前 | 目标 |
|------|------|------|
| 标题字体 | `font-serif font-black` SimSun 900 | `font-display` → LXGW WenKai 400 |
| 标题效果 | bg-clip-text gradient + drop-shadow-2xl | 纯色 `text-ui-text-primary`，去效果 |
| 标题大小 | `text-9xl md:text-[12rem]` | `clamp(3.5rem, 9vw, 6rem)` |
| 副标题 | 无 | 新增英文副标 "Universal Sandbox"，10px · muted |
| 按钮间距 | `gap-6` | `gap-4`（略收紧） |
| 全屏按钮 | 旧 Border 样式 | 换为 icon-only 圆形按钮 |
| 底部文字 | `font-mono text-[10px]` 版本号 | 保持，改用 `--ui-font-mono` |
| 背景装饰 | `bg-ui-base` 纯色 | 可选：极 subtle 的噪点纹理 CSS |
| 整体布局 | 居中 flex-col | 保持，加 `max-w-md` 约束按钮区宽度 |

### 5.2 全局标题统一

所有 Modal/Page 标题（Settings、Character、Inventory 等）：
- 字体：Noto Sans SC 600 · 28px
- 颜色：`text-ui-text-primary`
- 间距：底部 margin 24px
- 删除所有内联 `style={{ fontFamily: 'var(--ui-页面标题-*' }}` 

### 5.3 分组标题统一

所有 Settings 面板分组头、Modal 内 section 标题：
- 字体：Noto Sans SC 500 · 18px · uppercase · tracking 0.08em
- 颜色：`text-ui-text-secondary`

### 5.4 Chat 区域

| 项目 | 当前 | 目标 |
|------|------|------|
| 消息正文 | 默认 | 14px · line-height 1.65 |
| 角色名 | 默认 | 13px · 600 weight |
| 时间戳 | 默认 | 11px · muted |
| 气泡间距 | 默认 | gap-4 |
| 输入框 | 默认 | 统一圆角 12px · border-ui-border |

### 5.5 LeftPanel / RightPanel

- 面板标题 → H2 层级（500 · 18px）
- 列表项文字 → Body 层级（400 · 14px）
- 状态标签 → Caption 层级（12px · muted）

---

## 实施顺序

严格按层推进，每层完成 → `npx tsc --noEmit` → `npx vite build` → 浏览器目视验证：

1. **第一层**：`ui/theme.css` 重写 + `root-theme.css` 清理 + `tailwind.config.cjs` 颜色更新 + `styles/themes.ts` 适配
2. **第二层**：全局搜索替换武侠色/字体引用 → 删除内联 fontFamily style
3. **第三层**：动效变量 + 8 个组件逐个装配 + 验证无动画冲突
4. **第四层**：创建 ThemeToggle + 接入 LandingPage + TopBar
5. **第五层**：逐页精修（LandingPage → TopBar → Settings → Chat → Panels）

---

## 约束

- 零新增第三方依赖（LXGW WenKai 从 Google Fonts CDN 加载）
- `noUncheckedIndexedAccess: true` 保持
- 所有修改需通过 `npx tsc --noEmit` 零错误
- 每层完成后浏览器目视验证
- 不改任何业务逻辑
