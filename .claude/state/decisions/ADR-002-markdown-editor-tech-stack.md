# ADR-002: Markdown 在线编辑预览网站技术选型
<!-- Created: 2026-03-02 | Status: proposed -->

## Context

构建一个纯前端 Markdown 在线编辑预览网站。已确定技术约束：Vite + Vue 3 (Composition API + TypeScript)、pnpm 包管理、仅本地存储、静态站点部署。

需要对以下 8 个技术领域做出选型决策：代码编辑器组件、Markdown 解析器、预览区代码高亮、Mermaid 图表集成、CSS 方案、本地存储方案、图片缩放方案、导出方案。

核心设计目标：
- **性能优先**：编辑大文件（>5000 行）时保持流畅
- **包体积可控**：首屏加载 <500KB（gzip 后），非核心功能懒加载
- **可扩展**：插件式架构，方便后续增加功能
- **安全**：渲染用户输入的 Markdown 时防范 XSS 攻击

---

## 决策 1：代码编辑器组件

### Option A: CodeMirror 6
- **描述**: 模块化代码编辑器框架，从头重写的第 6 版
- **包大小**: 核心 ~150KB (gzip ~45KB)，按需加载语言包
- **优点**:
  - 模块化设计，按需引入，Tree-shaking 友好
  - 移动端支持较好
  - 性能优异，虚拟化渲染，处理大文件能力强
  - 社区活跃，由 Marijn Haverbeke 持续维护
  - 有成熟的 Vue 3 社区封装（vue-codemirror）
  - 原生支持 Markdown 语法高亮和行号
- **缺点**:
  - API 较底层，学习曲线稍高
  - 相比 Monaco 缺少开箱即用的 IntelliSense
- **工作量**: S（小）

### Option B: Monaco Editor
- **描述**: VS Code 的编辑器核心，微软维护
- **包大小**: 核心 ~2.5MB (gzip ~800KB)，需要 Web Worker
- **优点**:
  - 功能极其丰富（IntelliSense、多光标、小地图等）
  - VS Code 用户体验一致
  - TypeScript 原生类型支持好
- **缺点**:
  - **包体积过大**，严重影响首屏加载（gzip 后 ~800KB）
  - 不支持移动端
  - 需要配置 Web Worker，Vite 集成需要额外插件（vite-plugin-monaco-editor）
  - 功能过度（本项目只需要 Markdown 编辑，不需要 IDE 级别功能）
  - Tree-shaking 效果差，模块耦合度高
- **工作量**: M（中）

### Option C: 简单 textarea + 自定义增强
- **描述**: 基于原生 textarea，手动实现语法高亮（overlay 层）
- **包大小**: ~0KB（纯自定义）
- **优点**:
  - 零依赖，极小体积
  - 完全可控
- **缺点**:
  - 需要大量开发工作实现基本功能（语法高亮、行号、缩进等）
  - 性能和体验远不如专业编辑器
  - 大文件处理能力差（textarea 无虚拟化）
  - 维护成本高
- **工作量**: XL（很大）

### **推荐**: Option A -- CodeMirror 6

**理由**: 在包体积（约 Monaco 的 1/18）、性能、模块化设计之间取得最佳平衡。对于 Markdown 编辑场景，CodeMirror 6 提供的功能完全足够，且 Tree-shaking 友好、移动端兼容。

---

## 决策 2：Markdown 解析器

### Option A: markdown-it
- **描述**: 高性能、可扩展的 Markdown 解析器，CommonMark 兼容
- **包大小**: ~95KB (gzip ~30KB)
- **优点**:
  - **插件生态极其丰富**（markdown-it-mermaid、markdown-it-toc、markdown-it-anchor 等）
  - 解析速度快（比 marked 稍快）
  - CommonMark 规范严格兼容
  - 支持自定义渲染规则（可以自定义 fence code block 的渲染来集成 Mermaid）
  - 默认开启 HTML 转义，XSS 安全
  - 维护活跃（npm 周下载量 >5M）
- **缺点**:
  - 不支持 GFM（需要插件或单独配置表格/删除线等）
  - 输出为 HTML 字符串，不是 AST（不如 unified 灵活）
- **工作量**: S

### Option B: marked
- **描述**: 老牌 Markdown 解析器，速度快
- **包大小**: ~50KB (gzip ~15KB)
- **优点**:
  - 体积最小
  - 速度极快
  - 原生支持 GFM
  - API 简单
- **缺点**:
  - 插件系统不如 markdown-it 成熟
  - 自定义 renderer 的扩展能力有限
  - 历史上有 XSS 安全隐患（需要配合 DOMPurify 使用）
  - Mermaid 集成需要更多自定义工作
- **工作量**: S

### Option C: unified/remark
- **描述**: 基于 AST 的文本处理框架，remark 是 Markdown 处理器
- **包大小**: 全套 ~200KB+ (gzip ~60KB)，模块众多
- **优点**:
  - AST 驱动，转换管道灵活度最高
  - 插件生态庞大（remark-gfm, remark-math, rehype-highlight 等）
  - 可以做 Markdown -> AST -> 转换 -> HTML 的完整管道
  - 安全性好（rehype-sanitize）
- **缺点**:
  - **学习曲线陡峭**（需要理解 AST、unified 管道概念）
  - 包体积较大，需要引入多个子包
  - 对于简单渲染场景来说过于复杂
  - 解析速度不如 markdown-it 和 marked
  - 配置繁琐
- **工作量**: M

### **推荐**: Option A -- markdown-it

**理由**: 插件生态最丰富，Mermaid 集成有现成方案，解析性能优秀，XSS 安全默认可控。对于"编辑器 + 预览"场景，HTML 字符串输出足够，无需 AST 级别的复杂度。GFM 表格和删除线通过简单插件配置即可。

---

## 决策 3：预览区代码高亮

### Option A: highlight.js
- **描述**: 最老牌的语法高亮库
- **包大小**: 完整 ~1MB，按需加载常用语言约 ~200KB (gzip ~60KB)
- **优点**:
  - 支持 190+ 语言
  - 自动语言检测
  - 与 markdown-it 集成简单（markdown-it 内置 highlight 选项直接调用）
  - 主题丰富（90+ 个）
  - 维护活跃
- **缺点**:
  - 完整包较大（但按需加载可控）
  - 高亮准确度不如 Shiki（基于正则而非语法树）
- **工作量**: XS

### Option B: Prism
- **描述**: 轻量级语法高亮库
- **包大小**: 核心 ~6KB (gzip ~2KB)，按需加载语言
- **优点**:
  - 核心极小
  - 插件丰富（行号、行高亮、复制按钮等）
  - 按需加载语言包
- **缺点**:
  - 与 markdown-it 集成需要手动桥接
  - 部分语言高亮不如 highlight.js 准确
  - Prism v1 维护放缓，v2 长期开发中
  - 浏览器端运行，大量代码块时有性能开销
- **工作量**: S

### Option C: Shiki
- **描述**: 基于 TextMate 语法和 VS Code 主题的高亮库
- **包大小**: 核心 ~300KB (gzip ~100KB)，加上 WASM 运行时 oniguruma ~800KB
- **优点**:
  - 高亮质量最高（与 VS Code 一致）
  - 支持 VS Code 主题
  - 输出静态 HTML，零运行时 JS
- **缺点**:
  - **WASM 依赖大**（oniguruma ~800KB），首屏加载沉重
  - 初始化需要异步加载 WASM
  - 对于实时预览场景，每次重新高亮的性能开销较大
  - 与 markdown-it 的集成需要使用 @shikijs/markdown-it 插件
- **工作量**: S

### **推荐**: Option A -- highlight.js

**理由**: 与 markdown-it 集成最简单（内置支持），按需加载语言包后体积可控，语言覆盖面最广。对于 Markdown 预览场景，highlight.js 的高亮准确度完全足够，且不需要加载 WASM 运行时。

---

## 决策 4：Mermaid 图表集成方式

### Option A: 动态渲染（推荐）
- **描述**: markdown-it 自定义 fence 规则 + Mermaid.js 运行时渲染
- **方案**:
  1. 注册 markdown-it 自定义 fence 规则，识别 mermaid 代码块
  2. 将 mermaid 代码块输出为 div.mermaid 元素（包含原始代码文本）
  3. 预览区渲染后，调用 mermaid.run() 处理 DOM 中的 .mermaid 元素
  4. 使用动态 import('mermaid') 懒加载，仅在检测到 mermaid 代码块时才加载
- **包大小**: mermaid.js ~2.5MB (gzip ~700KB)，但懒加载不影响首屏
- **优点**:
  - 实现简单直接
  - 懒加载不影响首屏性能
  - Mermaid 官方推荐的集成方式
  - 支持所有 Mermaid 图表类型
- **缺点**:
  - Mermaid.js 本身体积大
  - DOM 变化时需要重新触发渲染（需注意防抖）

### Option B: Web Worker 离线渲染
- **描述**: 在 Web Worker 中运行 Mermaid 渲染，返回 SVG 字符串
- **优点**: 不阻塞主线程
- **缺点**: Mermaid 依赖 DOM API（jsdom 模拟复杂），实现难度极高，不实用

### **推荐**: Option A -- 动态渲染 + 懒加载

**理由**: 这是 Mermaid 的标准集成模式。通过懒加载，只在用户实际使用 mermaid 语法时才下载 ~700KB 的包，不影响首屏体验。预览更新时加入 300ms 防抖即可保证性能。

---

## 决策 5：CSS 方案

### Option A: UnoCSS（原子化）
- **描述**: 即时按需的原子化 CSS 引擎，Vite 生态原生
- **包大小**: 开发依赖，运行时 0KB（构建时生成 CSS）
- **优点**:
  - **与 Vite 生态深度集成**（由 Vite 核心团队成员 Anthony Fu 开发）
  - 性能比 Tailwind 好（按需生成，无需扫描所有文件）
  - 兼容 Tailwind CSS 类名（@unocss/preset-wind）
  - 支持属性模式、图标预设等
  - 构建产物极小
  - 纯 CSS 输出，零运行时
- **缺点**:
  - 社区和生态不如 Tailwind 大
  - 文档和教程相对少
- **工作量**: S

### Option B: Tailwind CSS v4
- **描述**: 最流行的原子化 CSS 框架
- **包大小**: 开发依赖，运行时根据使用量约 10-50KB
- **优点**:
  - 社区最大，资料丰富
  - Tailwind v4 原生支持 Vite
  - 组件库和模板生态丰富
- **缺点**:
  - 构建速度不如 UnoCSS
  - 配置文件更复杂
  - v4 相对较新，部分插件未适配
- **工作量**: S

### Option C: SCSS + CSS Modules
- **描述**: 传统方式，使用 SCSS 预处理器 + CSS Modules 作用域
- **优点**:
  - 无额外学习成本
  - 完全可控，无框架约束
  - CSS Modules 防止样式冲突
- **缺点**:
  - 需要手写更多 CSS
  - 无原子化复用优势
  - 维护成本较高
- **工作量**: M

### UI 组件库子决策

对于本项目，**不推荐使用完整 UI 组件库**（Element Plus / Naive UI）。理由：
- 本项目 UI 较简单（工具栏按钮、分屏面板、文件列表），不需要复杂表单/表格组件
- 引入组件库增加 100-300KB 体积
- 样式与编辑器主题难以统一

**推荐**: 使用少量无头组件（Headless UI）或手写组件 + 图标库（@iconify/vue 或 lucide-vue-next）。

### **推荐**: Option A -- UnoCSS

**理由**: Vite 生态原生、零运行时、性能最优。通过 @unocss/preset-wind 可复用 Tailwind 的类名体系，学习成本几乎为零。配合 @unocss/preset-icons 可直接内联图标，减少额外依赖。

---

## 决策 6：本地存储方案

### Option A: localStorage 单独使用
- **优点**: API 简单，同步操作
- **缺点**:
  - **容量限制 5MB**（对于多文件 + 大文件场景明显不足）
  - 只支持字符串存储
  - 同步 API 可能阻塞主线程（大数据量时）
  - 无事务支持

### Option B: IndexedDB 单独使用
- **优点**:
  - 容量几乎无限制（通常 >50MB，可请求更多）
  - 支持结构化数据、Blob 存储
  - 异步 API，不阻塞主线程
  - 支持索引和事务
- **缺点**:
  - 原生 API 极其繁琐
  - 需要封装库

### Option C: 两者结合 + Dexie.js 封装（推荐）
- **描述**: 使用 Dexie.js 封装 IndexedDB 作为主存储，localStorage 存储轻量配置
- **包大小**: Dexie.js ~45KB (gzip ~15KB)
- **方案**:
  - **IndexedDB (via Dexie.js)**: 存储文档内容、文件元数据、文件历史
  - **localStorage**: 仅存储用户偏好设置（主题、编辑器配置、最近打开文件 ID 等轻量数据）
- **优点**:
  - Dexie.js API 简洁（类似 ORM），TypeScript 类型完善
  - 支持版本迁移（schema versioning）
  - 支持事务
  - 容量充足，可存储大量文件
  - localStorage 用于快速读取配置（同步、无需等待 DB 打开）
- **缺点**:
  - 额外依赖（但体积小）
- **工作量**: S

### **推荐**: Option C -- IndexedDB (Dexie.js) + localStorage 配置

**理由**: 多文件存储场景需要超过 5MB 的容量，IndexedDB 是唯一选择。Dexie.js 极大简化了 IndexedDB 的使用，且体积仅 ~15KB (gzip)。轻量配置放 localStorage 保证同步读取速度。

---

## 决策 7：图片与 Mermaid 图表弹窗缩放方案

> 需求澄清：用户需要的是图片和 Mermaid 图表的**弹窗放大查看**（含缩放/拖拽），而非整体页面缩放。

### 方案设计

本项目需要两种弹窗缩放能力：
1. **普通图片**：点击弹窗放大，支持滚轮缩放
2. **Mermaid SVG 图表**：点击弹窗放大，支持滚轮缩放 + 拖拽平移（因图表可能很大）

### Option A: 自定义统一弹窗组件（推荐）
- **描述**: 自行实现一个 `ImageLightbox.vue` 弹窗组件，同时支持 `<img>` 和 Mermaid SVG 的展示
- **包大小**: 0KB（零依赖）
- **实现要点**:
  - 弹窗遮罩 + CSS transform 缩放
  - 滚轮事件绑定 scale 变化
  - 拖拽平移使用 mousedown/mousemove/mouseup
  - 对图片和 SVG 使用统一的容器包裹
- **优点**:
  - 零依赖，完全可控
  - 可统一处理 img 和 SVG（Mermaid 输出）
  - 样式与项目一致
  - 支持缩放 + 拖拽平移
- **缺点**:
  - 需要自行实现交互逻辑（约 150 行代码）
- **工作量**: S

### Option B: medium-zoom（仅图片）+ 自定义 SVG 弹窗
- **描述**: 图片用 medium-zoom，Mermaid SVG 用自定义弹窗
- **包大小**: ~1.5KB (medium-zoom)
- **优点**:
  - medium-zoom 动画流畅
- **缺点**:
  - medium-zoom 不支持 SVG 元素（Mermaid 图表）
  - 两套方案，体验不统一
  - medium-zoom 无滚轮缩放能力（只有放大/还原两个状态）
- **工作量**: S

### **推荐**: Option A -- 自定义统一弹窗组件

**理由**: 需要同时支持普通图片和 Mermaid SVG 图表的弹窗缩放+拖拽，现有库（medium-zoom）不支持 SVG 且不支持连续缩放。自定义实现工作量可控（~150 行），且能提供统一一致的交互体验。

---

## 决策 8：导出方案

### Option A: 浏览器 Print API（推荐）
- **描述**: CSS @media print + window.print() 导出 PDF；拼接 HTML 字符串导出 HTML 文件
- **包大小**: 0KB（纯浏览器 API）
- **方案**:
  - **HTML 导出**: 将预览区 HTML + 内联 CSS + highlight.js 主题样式打包为独立 HTML 文件，使用 Blob + URL.createObjectURL 触发下载
  - **PDF 导出**: 使用 CSS @media print 定义打印样式，调用 window.print()，用户通过浏览器打印对话框选择"另存为 PDF"
- **优点**:
  - 零依赖，零包体积增加
  - PDF 输出质量由浏览器渲染引擎保证（Chrome 打印 PDF 质量很好）
  - 支持分页控制（CSS page-break-before/after）
  - 实现简单
- **缺点**:
  - PDF 导出需要用户手动点击"保存"（非一键直接下载）
  - 不同浏览器打印样式可能略有差异
  - 无法程序化控制 PDF 元数据

### Option B: html2canvas + jsPDF
- **描述**: html2canvas 截图转 Canvas，jsPDF 生成 PDF
- **包大小**: html2canvas ~40KB + jsPDF ~90KB (gzip ~40KB)
- **优点**:
  - 一键直接下载 PDF
  - 所见即所得
- **缺点**:
  - **文本变成图片**，PDF 内文字不可选中/搜索
  - 长文档分页需要手动计算
  - html2canvas 对某些 CSS 特性支持不完整
  - 输出文件体积大（全是图片）
  - 增加 ~40KB 依赖
- **工作量**: M

### Option C: 混合方案
- **描述**: 默认使用 Print API，后续可选引入 pdfmake 等库做高级导出
- 当前阶段不建议引入额外依赖

### **推荐**: Option A -- Print API + HTML 拼接导出

**理由**: 零依赖，PDF 输出质量高（文本可选中、可搜索），实现简单。用户体验上"另存为 PDF"是广为接受的模式。HTML 导出通过 Blob API 实现一键下载，无额外依赖。

---

## 决策总览

| 领域 | 选型 | 包大小 (gzip) | 理由关键词 |
|------|------|---------------|-----------|
| 代码编辑器 | CodeMirror 6 | ~45KB | 模块化、性能、移动端 |
| Markdown 解析 | markdown-it | ~30KB | 插件生态、安全、性能 |
| 代码高亮 | highlight.js | ~60KB (按需) | 集成简单、语言全 |
| Mermaid | 动态懒加载 | ~700KB (懒加载) | 标准方案、不影响首屏 |
| CSS | UnoCSS | 0KB (运行时) | Vite 原生、性能最优 |
| 存储 | Dexie.js + localStorage | ~15KB | 容量、TypeScript、API 简洁 |
| 图片/图表弹窗 | 自定义 Lightbox | 0KB | 统一支持 img+SVG、缩放+拖拽 |
| 导出 | Print API + Blob | 0KB | 零依赖、质量高 |

**首屏核心包估算**: ~150KB (gzip) -- CodeMirror (~45KB) + markdown-it (~30KB) + highlight.js (~60KB) + Dexie (~15KB) + 自定义弹窗 (0KB)

---

## 整体架构设计

### 架构概览

```
+---------------------------------------------------------------+
|                        App Shell                               |
|  +-------------------+  +-----------------+  +---------------+ |
|  |    Toolbar        |  |  File Sidebar   |  |  Status Bar   | |
|  +-------------------+  +-----------------+  +---------------+ |
|  +-----------------------------+------------------------------+|
|  |     Editor Panel            |      Preview Panel           ||
|  |  (CodeMirror 6)             |  (markdown-it rendered HTML) ||
|  |                             |                              ||
|  |  - Markdown 语法高亮        |  - 代码块 highlight.js      ||
|  |  - 行号                     |  - Mermaid 图表 (懒加载)    ||
|  |  - 自动补全                 |  - 图片/图表弹窗缩放        ||
|  |  - 快捷键                   |  - 数学公式 (可选)          ||
|  +-----------------------------+------------------------------+|
+---------------------------------------------------------------+
|                     Service Layer                              |
|  +------------------+  +------------------+  +---------------+ |
|  | MarkdownService  |  |  StorageService  |  | ExportService | |
|  | (解析 + 渲染管道) |  | (Dexie + LS)     |  | (HTML/PDF)    | |
|  +------------------+  +------------------+  +---------------+ |
+---------------------------------------------------------------+
|                     Storage Layer                              |
|  +---------------------------+  +---------------------------+  |
|  |    IndexedDB (Dexie.js)   |  |      localStorage         |  |
|  |  - documents (文档内容)    |  |  - userPreferences        |  |
|  |  - files (文件元数据)      |  |  - editorConfig           |  |
|  |  - history (编辑历史)      |  |  - recentFiles            |  |
|  +---------------------------+  +---------------------------+  |
+---------------------------------------------------------------+
```

### 数据流

```
用户输入
  |
  v
CodeMirror 6 (编辑器)
  |
  | (内容变更事件, 300ms 防抖)
  v
MarkdownService.render(content)
  |
  +---> markdown-it.render()
  |       |
  |       +---> highlight.js (代码块高亮, 同步)
  |       +---> 自定义 fence 规则 (mermaid 代码块标记)
  |       |
  |       v
  |     HTML 字符串
  |
  v
Preview Panel (v-html 渲染)
  |
  +---> nextTick: 为图片/Mermaid SVG 绑定点击弹窗事件
  +---> nextTick: mermaid.run() 渲染图表 (懒加载)
  |
  v
DOM 更新完成

同时:
  用户输入 ---> StorageService.autoSave() (1s 防抖)
                  |
                  v
               Dexie.js ---> IndexedDB
```

### 状态管理

不引入 Pinia/Vuex，使用 Vue 3 Composition API 的 composables 模式：

```
composables/
  useEditor.ts        -- 编辑器状态（内容、光标位置、配置）
  usePreview.ts       -- 预览状态（渲染结果、滚动位置）
  useFileManager.ts   -- 文件管理（文件列表、当前文件、CRUD）
  useStorage.ts       -- 存储抽象层
  useExport.ts        -- 导出功能
  useTheme.ts         -- 主题切换
  useKeyboard.ts      -- 快捷键管理
```

**理由**: 项目状态较简单，不需要全局状态管理库。Composables 提供良好的代码组织和类型推断，且避免了额外依赖。
---

## 组件架构设计

```
App.vue
  AppLayout.vue                    # 整体布局框架
    TheToolbar.vue               # 顶部工具栏
      FileActions.vue          # 文件操作按钮组（新建、打开、保存）
      EditActions.vue          # 编辑操作（撤销、重做、格式化）
      ViewActions.vue          # 视图操作（分屏模式、缩放）
      ExportActions.vue        # 导出按钮（HTML、PDF）
    TheSidebar.vue               # 侧边文件管理面板（可折叠）
      FileTree.vue             # 文件列表
      FileItem.vue             # 单个文件条目
    EditorPanel.vue              # 左侧编辑器面板
      MarkdownEditor.vue       # CodeMirror 6 封装组件
      EditorStatusBar.vue      # 编辑器状态栏（行号、字数）
    PreviewPanel.vue             # 右侧预览面板
      MarkdownPreview.vue      # Markdown 渲染输出
      PreviewToolbar.vue       # 预览工具栏（滚动同步开关）
    ImageLightbox.vue        # 图片/SVG 弹窗缩放组件
    ResizeHandle.vue             # 分屏拖拽调整手柄
  modals/                          # 模态对话框
    ExportDialog.vue
    SettingsDialog.vue
    ConfirmDialog.vue
  common/                          # 通用组件
    IconButton.vue
    Dropdown.vue
    Tooltip.vue
```

### 关键组件接口

**MarkdownEditor.vue**

```typescript
// Props
interface Props {
  modelValue: string           // v-model 双向绑定
  language?: string            // 默认 "markdown"
  readOnly?: boolean
  lineNumbers?: boolean        // 默认 true
  wordWrap?: boolean           // 默认 true
}

// Emits
interface Emits {
  "update:modelValue": [value: string]
  "cursor-change": [line: number, col: number]
  "scroll": [scrollTop: number, scrollHeight: number]
}
```

**MarkdownPreview.vue**

```typescript
// Props
interface Props {
  content: string              // Markdown 源码（非 HTML）
  theme?: "light" | "dark"
  zoom?: number                // 缩放比例，默认 1
  syncScroll?: boolean         // 是否同步滚动
}

// Emits
interface Emits {
  "rendered": []               // 渲染完成事件
  "scroll": [scrollTop: number, scrollHeight: number]
}
```
---

## 数据模型设计

### IndexedDB Schema (Dexie.js)

```typescript
// db.ts
interface MarkdownDocument {
  id: string                   // UUID
  title: string                // 文件标题
  content: string              // Markdown 内容
  createdAt: Date
  updatedAt: Date
  tags?: string[]              // 可选标签
  size: number                 // 内容字节数
}

interface EditorSnapshot {
  id?: number                  // 自增 ID
  documentId: string           // 关联文档 ID
  content: string              // 快照内容
  timestamp: Date
}

// Dexie schema definition
// db.version(1).stores({
//   documents: "id, title, updatedAt, createdAt",
//   snapshots: "++id, documentId, timestamp"
// })
```

### localStorage Keys

```typescript
interface UserPreferences {
  theme: "light" | "dark" | "system"
  fontSize: number
  lineNumbers: boolean
  wordWrap: boolean
  autoSave: boolean
  autoSaveInterval: number     // 毫秒
  previewZoom: number
  sidebarVisible: boolean
  lastOpenDocumentId: string | null
  syncScroll: boolean
  editorWidthRatio: number     // 编辑器宽度比例 (0.3-0.7)
}
// 存储 key: "md-editor-preferences"
```
---

## 项目目录结构建议

```
src/
  App.vue
  main.ts
  vite-env.d.ts
  assets/                          # 静态资源
    styles/
      main.css                 # 全局样式 + UnoCSS 入口
      markdown-preview.css     # Markdown 预览样式（github-markdown-css 风格）
      print.css                # 打印样式 (@media print)
      transitions.css          # 过渡动画
    icons/                       # 自定义 SVG 图标（如有）
  components/                      # UI 组件
    layout/
      AppLayout.vue
      TheToolbar.vue
      TheSidebar.vue
      ResizeHandle.vue
    editor/
      MarkdownEditor.vue
      EditorStatusBar.vue
    preview/
      MarkdownPreview.vue
      PreviewToolbar.vue
    file-manager/
      FileTree.vue
      FileItem.vue
    modals/
      ExportDialog.vue
      SettingsDialog.vue
      ConfirmDialog.vue
    common/
      IconButton.vue
      Dropdown.vue
      Tooltip.vue
  composables/                     # 组合式函数（状态 + 逻辑）
    useEditor.ts                 # 编辑器状态管理
    usePreview.ts                # 预览渲染管理
    useFileManager.ts            # 文件 CRUD
    useStorage.ts                # 存储抽象层
    useExport.ts                 # 导出功能
    useTheme.ts                  # 主题管理
    useKeyboard.ts               # 快捷键
    useSyncScroll.ts             # 编辑器-预览同步滚动
  services/                        # 业务服务（纯函数/类）
    markdown.service.ts          # markdown-it 实例配置 + 渲染
    highlight.service.ts         # highlight.js 按需注册语言
    mermaid.service.ts           # Mermaid 懒加载 + 渲染
    export.service.ts            # HTML/PDF 导出逻辑
    storage.service.ts           # Dexie.js 数据库定义 + 操作
  types/                           # TypeScript 类型定义
    document.ts                  # 文档相关类型
    editor.ts                    # 编辑器相关类型
    preferences.ts               # 用户偏好类型
  utils/                           # 工具函数
    debounce.ts                  # 防抖
    uuid.ts                      # UUID 生成
    file-size.ts                 # 文件大小格式化
    sanitize.ts                  # HTML 清理（如需要）
  constants/                       # 常量
    defaults.ts                  # 默认配置值
    keybindings.ts               # 快捷键映射
    languages.ts                 # highlight.js 语言列表
```

### 根目录配置文件

```
项目根目录/
  index.html
  package.json
  pnpm-lock.yaml
  tsconfig.json
  tsconfig.node.json
  vite.config.ts
  uno.config.ts                    # UnoCSS 配置
  .eslintrc.cjs                    # ESLint 配置
  .prettierrc                      # Prettier 配置
  src/
```
---

## 性能优化策略

1. **编辑器输入防抖**: 300ms 防抖后触发 Markdown 渲染，避免逐字渲染
2. **Mermaid 懒加载**: 动态 import，仅在首次遇到 mermaid 代码块时加载
3. **highlight.js 按需注册**: 只注册项目中常用的 15-20 种语言，不加载全部 190+ 种
4. **虚拟滚动**: 如果文件列表很长（>100 个文件），文件管理面板使用虚拟滚动
5. **自动保存防抖**: 1 秒防抖，避免频繁写入 IndexedDB
6. **CSS 内容可见性**: 对折叠的侧边栏使用 content-visibility: auto
7. **预览区 DOM 复用**: 使用 v-html 整体替换，而非逐节点 diff（对于 Markdown 渲染场景更高效）

---

## Consequences

### 正面影响
- 首屏加载快（~150KB gzip 核心依赖）
- 技术栈统一在 Vue 3 + Vite 生态内，维护简单
- 所有选型都是活跃维护的项目，降低长期风险
- 模块化设计，各组件可独立替换

### 负面影响/权衡
- Mermaid.js 体积大（~700KB gzip），但通过懒加载缓解
- 不使用 UI 组件库意味着需要手写一些基础组件（按钮、下拉菜单等）
- Print API 导出 PDF 需要用户额外点击"保存"步骤

### 风险
- CodeMirror 6 的 Vue 封装（vue-codemirror）如果更新滞后，可能需要自行封装
- highlight.js 按需加载时，用户使用冷门语言可能无高亮（可通过自动检测回退方案缓解）

---

## Implementation Notes

- 使用 pnpm create vite 初始化项目，选择 Vue + TypeScript 模板
- 核心依赖安装: pnpm add codemirror @codemirror/lang-markdown @codemirror/view @codemirror/state markdown-it highlight.js dexie
- 开发依赖: pnpm add -D unocss @unocss/preset-wind @unocss/preset-icons typescript @types/markdown-it eslint prettier
- Mermaid 作为可选依赖动态导入，不在主 bundle 中
- 建议先完成核心编辑-预览链路，再逐步添加文件管理、导出等功能

---

## Human Confirmation

此 ADR 为重大技术决策（新项目全栈技术选型），需要人工确认后才能继续。

请确认以下内容：
- [x] 代码编辑器选型：CodeMirror 6
- [x] Markdown 解析器：markdown-it
- [x] 代码高亮：highlight.js
- [x] Mermaid 集成：动态懒加载
- [x] CSS 方案：UnoCSS（不引入 UI 组件库）
- [x] 存储方案：Dexie.js (IndexedDB) + localStorage
- [x] 图片/图表弹窗缩放：自定义 Lightbox 组件（统一支持 img + Mermaid SVG）
- [x] 导出方案：Print API + Blob 下载
- [x] 状态管理：Composables（不引入 Pinia）
- [x] 项目结构：如上所述

如有异议或需要调整某个决策，请指出具体项。
