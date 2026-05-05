# 首页右上角按钮美化 — 极简透明图标

## 方案
方案 B：极简透明图标。两个按钮无边框无背景，默认半透明融入背景，hover 时显现边框和背景。

## 位置互换
主题切换按钮在右（`right-4`），全屏按钮在其左侧（`right-14`）。原来的顺序相反。

## 改动范围
1. `components/layout/LandingPage.tsx` — 重写全屏按钮和 ThemeToggle 外层样式
2. `components/layout/ThemeToggle.tsx` — 简化，去掉边框/背景，改为统一透明风格

## 状态
- 默认：`opacity-30` 无边框无背景，仅图标可见
- hover：`opacity-100 border border-ui-border bg-ui-base/50` 浮现边框和半透明底

## 不涉及
- 其他页面布局
- 按钮功能逻辑
