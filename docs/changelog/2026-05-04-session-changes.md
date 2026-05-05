# 2026-05-04 会话变更记录

## 一、UI 清理

### 删除全局装饰边框
- `App.tsx`：删除 `fixed inset-3 z-[100]` 的装饰边框 + 四角纹饰 + 中点标记（共 10 行 JSX）

### 删除 GitHub 云同步
- `components/features/Auth/GitHubSyncButton.tsx` — 删除
- `hooks/useGitHubOAuth.ts` — 删除
- `services/githubSync.ts` — 删除
- `functions/api/auth/github.ts` — 删除
- `functions/api/github/release-upload.ts` — 删除
- `functions/api/github/release-download.ts` — 删除
- `components/layout/LandingPage.tsx` — 移除 import 和 `<GitHubSyncButton />` JSX

---

## 二、浅色模式修复

### CSS 选择器修复
- `ui/theme.css`：`:root.light` → `html:not(.dark)`（主题脚本只切换 `dark` class，从未加 `light` class）

### 浅色对比度提升
- `--ui-text-secondary`：`100 100 112` → `75 75 88`（深 22%）
- `--ui-text-tertiary`：`170 170 178` → `130 130 140`（深 25%）
- `--ui-accent-muted`：`190 185 198` → `160 155 168`
- `--ui-border-*` 系列：统一加深约 8%

---

## 三、全项目颜色统一

### 类名规范
- `text-ui-text-primary` → `text-ui-text`（全项目，~30 处，两个类名映射同一变量）
- `text-ui-text-muted/80` → `text-ui-text-muted`（去掉额外透明度叠加）
- `text-white` → `text-ui-text`（44 个组件）
- `text-gray-100/200` → `text-ui-text`
- `text-gray-500/600` → `text-ui-text-muted`
- `border-gray-500/600/700/800` → `border-ui-border`
- `border-zinc-*` → `border-ui-*`
- `bg-zinc-*` → `bg-ui-*`
- `bg-black` → `bg-ui-base`
- `from-black / to-black / via-black` → `from-ui-base / to-ui-base / via-ui-base`
- `hover:text-white` → `hover:text-ui-text`
- `hover:bg-white/*` → `hover:bg-ui-border-light/*`

### 硬编码渐变替换
- `NewGameWizard.tsx`：`bg-[linear-gradient(...)]` → `bg-ui-base/95`
- `VisualSettings.tsx`：构建预览背景样式函数从硬编码 hex → `rgb(var(--ui-*))`

---

## 四、Accent 色改为纯中性灰

### 深色模式
- `--ui-accent`：`140 135 150` → `158 158 165`
- `--ui-accent-hover`：`165 158 175` → `175 175 182`
- `--ui-accent-muted`：`85 82 92` → `95 95 102`

### 浅色模式
- `--ui-accent`：`105 100 115` → `100 100 108`
- `--ui-accent-hover`：`75 70 88` → `80 80 88`
- `--ui-accent-muted`：`160 155 168` → `168 168 175`

---

## 五、首页按钮美化

### 极简透明图标（方案 B）
- `components/layout/LandingPage.tsx`：
  - 两个按钮统一 `w-9 h-9 rounded-lg`
  - 默认：`opacity-30` 无边框无背景
  - hover：`opacity-100 border border-ui-border bg-ui-base/50`
  - 全屏按钮 `right-4`（最右），主题切换 `right-14`（左侧相邻）

### 首页按钮底色调统一
- 所有 6 个菜单按钮改为 `variant="ghost"` + 统一 `bg-ui-elevated/60 border border-ui-border`
- 去掉 primary/secondary 视觉区别

---

## 六、Settings 面板修正

### 关闭设置按钮
- `SettingsModal.tsx`：`text-black bg-ui-accent bg-ui-elevated` 冲突 → `border border-ui-border bg-ui-base/30 text-ui-text-secondary`

### 视觉显示简化
- 预览区硬编码渐变 → `rgb(var(--ui-*))` 跟随主题
- 滚动区顶部遮罩渐变删除
- `SectionCard` 样式与其他设置页统一（`rounded-md border border-ui-border bg-ui-base/30`）

### 数据存储文字可读性
- `StorageManager.tsx`：`text-white` / `text-gray-100` → `text-ui-text`

### 提示词导入按钮
- `PromptManager.tsx`：导入按钮自定义样式 → 与导出按钮统一的 `variant="secondary"` 风格

---

## 七、浏览器弹窗全部移除（61 处）

### alert() → Toast/通知（51 处）
| 文件 | 数量 | 方式 |
|------|------|------|
| `sendWorkflow.ts` | 3 | `deps.pushNotification()` |
| `NewGameWizard.tsx` | 17 | 顶部浮动 `showNotice()` |
| `MobileNewGameWizard.tsx` | 17 | 顶部浮动 `showNotice()` |
| `SaveLoadModal.tsx` | 6 | `pushNotice()` + 浮动通知 |
| `PromptManagerModal.tsx` | 2 | `pushNotice()` |
| `VariableManager.tsx` | 3 | `console.error` |
| `MusicSettings.tsx` | 1 | `console.error` |

### window.confirm() → requestConfirm（7 处）
| 文件 | 方式 |
|------|------|
| `InputArea.tsx` | 已有 `requestConfirm`，降级直接 skip |
| `NpcManager.tsx` | 新增 `requestConfirm` prop |
| `MobileSocial.tsx` | 已有 `requestConfirm`，降级改 false |
| `SocialModal.tsx` | 已有 `requestConfirm`，降级改 false |
| `sendWorkflow.ts` | `deps.requestConfirm()` |
| `openingStoryWorkflow.ts` | `deps.requestConfirm()` |
| `sessionLifecycleWorkflow.ts` | deps 传递 `requestConfirm` |

### window.prompt() → 内联弹窗（3 处）
| 文件 | 方式 |
|------|------|
| `VariableManager.tsx` | 新增 `showPromptDialog` + 内联 Modal |

### 架构变更
- `useGame` 新增可选 `depsOptions` 参数（`requestConfirm`）
- `App.tsx` 将 `useConfirmDialog` 的 `requestConfirm` 注入到 `useGame({ requestConfirm })`
- `useGame.ts` 保留 `window.confirm` 兜底（非浏览器环境兼容，运行时不可达）

---

## 八、关键文件清单

### 新增
- `ui/theme.css` 中的 `html:not(.dark)` 选择器 + 调整后的浅色变量
- `docs/superpowers/specs/2026-05-04-landing-buttons-minimal.md` — 按钮美化 spec

### 重写
- `components/layout/LandingPage.tsx` — 按钮样式、GitHub 清理、全屏/主题按钮美化

### 批量修改（sed / Replace All）
- 44 个组件：`text-white` / `text-gray-*` → `text-ui-*`
- 25 个 Settings 文件：`border-gray-*` / `bg-zinc-*` → `border-ui-*` / `bg-ui-*`
- `NewGameWizard.tsx` / `MobileNewGameWizard.tsx`：硬编码色全面清除 + 渐变替换

### 类型/接口变更
- `hooks/useGame/sendWorkflow.ts`：`主剧情发送依赖` 新增 `pushNotification` + `requestConfirm`
- `hooks/useGame/openingStoryWorkflow.ts`：`开场剧情生成依赖` 新增 `requestConfirm`
- `hooks/useGame/sessionLifecycleWorkflow.ts`：`会话生命周期依赖` 新增 `requestConfirm`
- `hooks/useGame.ts`：`useGame` 签名新增可选 `depsOptions`
- `App.tsx`：`useGame({ requestConfirm })`

### 删除
- 6 个 GitHub 云同步文件
- App.tsx 全局装饰边框（~10 行）
- 全项目 `window.alert` / `window.confirm` / `window.prompt` 调用
