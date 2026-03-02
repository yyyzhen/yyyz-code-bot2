# Plan: Markdown 在线编辑预览网站
<!-- REQ: REQ-001-markdown-editor | ADR: ADR-002-markdown-editor-tech-stack -->
<!-- Created: 2026-03-02 | Status: active -->

---

## Tasks

| ID | Task | Level | Estimate | Depends On | Status |
|----|------|-------|----------|------------|--------|
| **Phase 1: 项目脚手架 + 基础布局** | | | | | |
| T-001 | 初始化 Vite + Vue 3 + TypeScript 项目 | L1 | S | — | done |
| T-002 | 配置开发工具链（UnoCSS、ESLint、Prettier） | L1 | S | T-001 | done |
| T-003 | 定义 TypeScript 类型（document、editor、preferences） | L0 | XS | T-001 | done |
| T-004 | 创建工具函数（debounce、uuid、file-size、sanitize） | L0 | XS | T-001 | done |
| T-005 | 创建常量文件（defaults、keybindings、languages） | L0 | XS | T-003 | done |
| T-006 | 实现 AppLayout 基础分屏布局 + ResizeHandle 拖拽分割线 | L1 | M | T-002 | done |
| T-007 | 实现 TheToolbar 顶部工具栏框架（静态占位） | L1 | S | T-006 | done |
| T-008 | 实现 TheSidebar 侧边栏框架（静态占位） | L1 | S | T-006 | done |
| T-009 | 创建通用组件（IconButton、Dropdown、Tooltip） | L1 | S | T-002 | done |
| T-010 | 建立全局样式（main.css、transitions.css） | L0 | XS | T-002 | done |
| **Phase 2: 核心编辑-预览链路** | | | | | |
| T-011 | 实现 storage.service（Dexie.js IndexedDB 定义 + CRUD） | L1 | M | T-003, T-004 | not-started |
| T-012 | 实现 useStorage composable（存储抽象层） | L1 | S | T-011 | not-started |
| T-013 | 实现 highlight.service（highlight.js 按需注册语言） | L1 | S | T-005 | not-started |
| T-014 | 实现 markdown.service（markdown-it + highlight 集成 + XSS） | L1 | M | T-013 | not-started |
| T-015 | 实现 MarkdownEditor 组件（CodeMirror 6 封装，语法高亮、行号） | L1 | M | T-006, T-013 | not-started |
| T-016 | 实现 useEditor composable（编辑器状态 + 300ms 防抖） | L1 | S | T-015, T-004 | not-started |
| T-017 | 实现 MarkdownPreview 组件（v-html 渲染 + markdown-preview.css） | L1 | M | T-014, T-006 | not-started |
| T-018 | 实现 usePreview composable（渲染触发 + nextTick 后处理钉子） | L1 | S | T-017, T-016 | not-started |
| T-019 | 实现 EditorStatusBar 组件（行号、字数统计显示） | L0 | XS | T-015 | not-started |
| T-020 | 打通编辑-预览完整链路（App.vue 组装，验证端到端数据流） | L1 | S | T-018, T-019 | not-started |
| **Phase 3: 文件管理 + 本地存储** | | | | | |
| T-021 | 实现 useFileManager composable（文件 CRUD + 自动保存 1s 防抖） | L1 | M | T-012 | done |
| T-022 | 实现 FileItem 组件（单文件条目，支持重命名内联编辑、激活高亮） | L1 | S | T-009, T-021 | done |
| T-023 | 实现 FileTree 组件（文件列表渲染 + 新建/删除操作） | L1 | S | T-022 | done |
| T-024 | 实现 TheSidebar 完整版（FileTree 集成 + 可折叠） | L1 | S | T-023, T-008 | done |
| T-025 | 实现 ConfirmDialog 模态框（删除文件确认） | L0 | XS | T-009 | done |
| T-026 | 集成文件管理到主流程（切换文件更新编辑器、持久化、刷新恢复） | L1 | M | T-021, T-024, T-020 | done |
| T-027 | 实现 useTheme composable + SettingsDialog（主题切换、偏好持久化） | L1 | M | T-012, T-009 | done |
| **Phase 4: 增强功能（Mermaid + 弹窗 + 导出）** | | | | | |
| T-028 | 实现 mermaid.service（动态 import 懒加载 + mermaid.run() + 错误处理） | L1 | M | T-014 | not-started |
| T-029 | 集成 Mermaid 渲染到 MarkdownPreview（fence 规则 + afterRender hook） | L1 | S | T-028, T-017 | not-started |
| T-030 | 实现 ImageLightbox 组件（道罩 + 图片/SVG 展示 + 滚轮缩放） | L1 | M | T-009 | not-started |
| T-031 | 实现 ImageLightbox 拖拽平移（mousedown/mousemove/mouseup） | L1 | S | T-030 | not-started |
| T-032 | 集成弹窗到预览区（图片/Mermaid SVG 点击绑定 + Esc 关闭） | L1 | S | T-031, T-029 | not-started |
| T-033 | 实现 export.service（HTML Blob 下载 + PDF window.print） | L1 | M | T-014 | not-started |
| T-034 | 实现 useExport composable + ExportDialog（空文档校验 + 导出触发） | L1 | S | T-033, T-009 | not-started |
| T-035 | 实现 PreviewToolbar（导出入口 + 滚动同步开关占位） | L0 | XS | T-034 | not-started |
| T-036 | 完善 TheToolbar（接入文件操作、导出、设置入口；useKeyboard 快捷键） | L1 | S | T-034, T-027, T-007 | not-started |
| **Phase 5: 滚动同步 + 收尾优化** | | | | | |
| T-037 | 实现 useSyncScroll composable（编辑器 scroll 等比同步预览区，误差 5%） | L1 | M | T-018 | not-started |
| T-038 | 集成滚动同步到主流程（PreviewToolbar 开关 + 偏好持久化） | L0 | XS | T-037, T-027 | not-started |
| T-039 | 完善打印样式 print.css（隐藏 UI、页边距、代码块防分页截断） | L0 | XS | T-033 | not-started |
| T-040 | 键盘无障碍与 ARIA 标注（aria-label、role、焦点管理） | L1 | S | T-036, T-024 | not-started |
| T-041 | 性能审查与优化（bundle 分析、Lighthouse FCP、manualChunks 分包） | L1 | M | T-037, T-038 | not-started |
| T-042 | 存储容量告警（QuotaExceededError 捕获 + Toast 提示） | L0 | XS | T-026 | not-started |
| T-043 | 构建验证与静态部署配置（vite base 配置、README 部署文档） | L1 | S | T-041 | not-started |
---

## 任务详情

(详情请参考各任务的描述和验收标准)

---

## Parallel Execution Groups

### Phase 1
- 串行主干: T-001 -> T-002
- T-002 完成后可并行: T-003, T-004, T-009, T-010
- T-003 完成后: T-005
- T-002 完成后: T-006
- T-006 完成后可并行: T-007, T-008

### Phase 2
- T-003 + T-004 完成后: T-011 -> T-012
- T-005 完成后: T-013 -> T-014
- T-006 + T-013 完成后: T-015 -> T-016
- T-014 + T-006 完成后: T-017 -> T-018
- T-015 完成后: T-019（可与 T-017 并行）
- T-018 + T-019 完成后: T-020

### Phase 3
- T-012 完成后: T-021
- T-009 + T-021 完成后: T-022 -> T-023 -> T-024
- T-009 完成后: T-025（与 T-022 并行）
- T-021 + T-024 + T-020 完成后: T-026
- T-012 + T-009 完成后: T-027

### Phase 4
- T-014 完成后: T-028 -> T-029
- T-009 完成后: T-030 -> T-031（与 T-028 并行可行）
- T-031 + T-029 完成后: T-032
- T-014 完成后: T-033 -> T-034 -> T-035
- T-034 + T-027 + T-007 完成后: T-036

### Phase 5
- T-018 完成后: T-037
- T-037 + T-027 完成后: T-038
- T-033 完成后: T-039（与 T-037 并行可行）
- T-036 + T-024 完成后: T-040（与 T-039 并行）
- T-026 完成后: T-042（与 T-039 并行）
- T-037 + T-038 完成后: T-041 -> T-043

---

## Acceptance Criteria

- [ ] FR-1: 左右分屏布局，输入停止后不超过 300ms 预览区更新，ResizeHandle 可调整比例 30%-70%
- [ ] FR-1-ext: 滚动同步误差不超过 5%，可通过 PreviewToolbar 开关控制，偏好持久化
- [ ] FR-2: 编辑器 Markdown 语法高亮；预览区代码块 highlight.js 着色；无语言标识代码块等宽字体有背景色
- [ ] FR-3: 导出 HTML 一键下载（内嵌 CSS 和 Mermaid SVG）；导出 PDF 打开打印对话框；空文档时显示提示不触发导出
- [ ] FR-4: Mermaid 图表正确渲染为 SVG，语法错误显示中文提示，懒加载不影响首屏
- [ ] FR-5: 图片点击弹窗，滚轮缩放 50%-400%，Esc/遮罩关闭，图片加载失败不触发弹窗
- [ ] FR-6: Mermaid 图表点击弹窗，缩放 25%-400%，拖拽平移，Esc/遮罩关闭
- [ ] FR-7: 文件 CRUD（新建/切换/重命名/删除），1s 自动保存，刷新恢复，存储满时中文 Toast 告警
- [ ] 性能: Lighthouse FCP 不超过 2s（4G），首屏主 bundle gzip 不超过 200KB，Mermaid 懒加载
- [ ] 安全: 含 script 标签的 Markdown 输入在预览区不执行脚本（XSS 防护）
- [ ] 无障碍: 工具栏按钮有中文 aria-label，文件列表可 Tab/Enter/Delete 键操作，弹窗焦点管理
- [ ] 部署: pnpm build 产物可静态托管，全功能正常工作，README.md 含部署文档

---

## Notes

- **风险 1**: CodeMirror 6 的 Vue 社区封装（vue-codemirror）版本可能落后，若集成困难可直接使用 CodeMirror 官方 API 手动封装（约额外 2 小时），T-015 估算已预留
- **风险 2**: Mermaid.js 懒加载 chunk 约 700KB gzip，用户首次使用 Mermaid 时需等待；建议在 T-029 中添加加载 spinner 改善体验
- **风险 3**: PDF 导出依赖用户手动操作另存为 PDF，这是 ADR-002 已知权衡，接受此限制
- **假设**: markdown-it GFM 表格通过内置 options 开启，不需要额外插件
- **假设**: ImageLightbox 同时支持图片和 Mermaid SVG（通过 type prop 区分），无需两个独立组件
- **优先级说明**: Phase 1-4（T-001 到 T-036）为 MVP 必须完成项，覆盖全部 Must 级需求；Phase 5（T-037 到 T-043）覆盖 Should 级需求和收尾优化，应在首版发布前完成
- **总任务数**: 43 个任务，5 个阶段，覆盖 REQ-001 全部 7 个功能需求和非功能需求
