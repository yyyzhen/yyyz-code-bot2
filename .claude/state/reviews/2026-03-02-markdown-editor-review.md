# Quality Gate Review: Markdown 在线编辑预览网站
<\!-- Reviewer: quality-gate | Date: 2026-03-02 | Level: L2 -->
<\!-- REQ: REQ-001-markdown-editor | ADR: ADR-002-markdown-editor-tech-stack -->

## Quality Gate Result: WARN

### Finding Counts

| Severity  | Code Review | Test | Security | Total |
|-----------|-------------|------|----------|-------|
| Critical  | 0           | 0    | 0        | 0     |
| High      | 0           | 0    | 1        | 1     |
| Medium    | 3           | 0    | 0        | 3     |
| Low       | 4           | 2    | 0        | 6     |
| Info      | 3           | 0    | 0        | 3     |

---

## Phase 1: Code Review

### [High] Mermaid securityLevel:'loose' 存在 XSS 风险
- **Phase**: Security / Code Review
- **File**: `src/services/mermaid.service.ts:44,61`
- **Description**: `securityLevel: 'loose'` 允许 Mermaid 图表中的 clickCallback 执行 JavaScript。攻击者可构造含恶意 clickCallback 的 Mermaid 代码，生成带 onclick 的 SVG。该 SVG 通过 `ImageLightbox.vue` 的 `v-html="svgContent"` 直接注入 DOM，onclick 处理器会绑定到真实 DOM，导致 XSS。
- **Remediation**: 将 securityLevel 改为 `'strict'`（约 1 行改动）。若必须保留 `'loose'`，需在注入前调用 `DOMPurify.sanitize(svgContent, { USE_PROFILES: { svg: true } })`。

```typescript
// src/services/mermaid.service.ts 第 44、61 行
securityLevel: 'strict',  // 从 'loose' 改为 'strict'
```

---

### [Medium] debounce 泛型约束过严导致调用处 as string 类型强转
- **Phase**: Code Review
- **File**: `src/composables/useFileManager.ts:217-240`, `src/composables/useEditor.ts:24`
- **Description**: `debounce` 工具的泛型约束 `T extends (...args: unknown[]) => unknown` 过于严格，导致具体类型函数无法直接传入。调用处使用 `args[0] as string` 绕过类型系统，降低类型安全性。
- **Remediation**: 修改 `debounce` 签名为 `function debounce<Args extends unknown[]>(fn: (...args: Args) => unknown, wait: number)`，消除调用处 as 断言。

---

### [Medium] useEditor content ref 暴露为可写，外部直接赋值绕过 composable 封装
- **Phase**: Code Review
- **File**: `src/App.vue:122,136,142,149,193`
- **Description**: `useEditor` 返回可写 `ref`，`App.vue` 在 5 处直接赋值 `content.value = newContent`，违反单向数据流原则。若后续 `onContentChange` 需触发额外副作用（如自动保存计数），外部直接写入会静默绕过所有相关逻辑。
- **Remediation**: 在 `useEditor` 中增加 `setContent(value: string)` 方法，返回 `readonly(content)`。

---

### [Medium] useFileManager 使用模块级 showToast 全局单例，测试污染风险
- **Phase**: Code Review
- **File**: `src/composables/useFileManager.ts:16-26`
- **Description**: `showToast` 是模块级可变变量，通过独立导出的 `registerToast` 函数全局设置。在测试或多实例场景下状态无法隔离，打破 composable 封装性。
- **Remediation**: 通过 Vue 的 `provide/inject` 传递 toast 函数，或将其作为 `useFileManager(options?)` 的参数传入。

---

### [Low] editorWidthRatio 已在 ADR 和类型定义中声明但未实现持久化
- **Phase**: Code Review (ADR 一致性)
- **File**: `src/components/layout/AppLayout.vue:11`
- **Description**: `editorRatio` 使用 `ref(0.5)` 硬编码初始化，未读取 `UserPreferences.editorWidthRatio`，页面刷新后分屏比例丢失。ADR-002 和 `types/preferences.ts` 已预留此字段。
- **Remediation**: 通过 `useStorage` 读取初始值，在 `handleResize` 中调用 `updatePreference('editorWidthRatio', ratio)`。

---

### [Low] useTheme 调用 onUnmounted 但未声明组件上下文依赖
- **Phase**: Code Review
- **File**: `src/composables/useTheme.ts:93`
- **Description**: `onUnmounted(cleanup)` 在 `useTheme` 中调用。若在组件 setup 外调用，`onUnmounted` 静默失败，`mediaQuery` 事件监听器将永久泄漏。
- **Remediation**: 在 JSDoc 中明确标注：此 composable 必须在 Vue 组件 setup 内调用。

---

### [Low] package.json 含 vue-router 依赖但 ADR 未决策、代码未使用
- **Phase**: Code Review (ADR 一致性)
- **File**: `package.json`
- **Description**: `vue-router@^5.0.3` 出现在 `dependencies` 中，但 ADR-002 未提及路由，`src/` 中无任何 router 相关代码，属于多余依赖，增加无效 bundle 体积风险。
- **Remediation**: 执行 `pnpm remove vue-router`。

---

### [Low] UserPreferences 类型缺少 ADR-002 中定义的 previewZoom 字段
- **Phase**: Code Review (ADR 一致性)
- **File**: `src/types/preferences.ts`
- **Description**: ADR-002 中 `UserPreferences` 接口包含 `previewZoom: number`，但实际 `types/preferences.ts` 和 `DEFAULT_PREFERENCES` 中均未包含该字段。
- **Remediation**: 若功能后续实现，补充字段；若放弃，更新 ADR 说明。

---

### [Info] export.service collectInlineCSS 导出所有页面样式，HTML 文件体积偏大
- **Phase**: Code Review
- **File**: `src/services/export.service.ts:24-45`
- **Description**: `collectInlineCSS` 收集全部 `document.styleSheets`，包含 CodeMirror、工具栏等与 Markdown 预览无关的样式，导出 HTML 文件体积远超必要。
- **Remediation**: 维护专用 `markdown-export.css` 导出样式，或仅提取 `.markdown-preview` 相关规则。

---

### [Info] initMermaid 存在微小竞态窗口：isConfigured 标志在并发调用时可能读到旧值
- **Phase**: Code Review
- **File**: `src/services/mermaid.service.ts:37-48`
- **Description**: 两个并发调用 `initMermaid` 时，两者均可能在 `await getMermaid()` 前读到 `isConfigured=false`，导致 `initialize` 被调用两次。实际影响微小（Mermaid 重复初始化可接受），但逻辑存在潜在问题。
- **Remediation**: 将标志改为 Promise 缓存：`let configurePromise: Promise<void> | null = null`。

---

### [Info] useStorage 非单例：App.vue 与 SettingsDialog 各持有独立 preferences reactive 对象
- **Phase**: Code Review
- **File**: `src/composables/useStorage.ts`
- **Description**: 每次调用 `useStorage()` 独立读取 localStorage 并创建新 `reactive` 对象。`SettingsDialog` 修改设置（如 autoSave）后，`App.vue` 的 `preferences.autoSave` 不会自动更新，需要刷新页面。
- **Remediation**: 使用模块级 `reactive` 单例，或通过 `provide/inject` 共享。

---

## Phase 2: Test Verification

### 测试覆盖率分析

当前 `src/` 目录下无任何测试文件，测试覆盖率为 0%。`package.json` 无 `test` 脚本，无 vitest/jest 依赖。

### [Low] 缺失测试：关键业务逻辑无单元测试
- **Phase**: Test
- **Files**: `src/services/`, `src/composables/`, `src/utils/`
- **Description**: 以下路径无测试覆盖：
  - `renderMarkdown()` XSS 防护行为
  - `useFileManager` CRUD 流程及 StorageQuotaError 处理
  - `debounce` 工具函数时序行为
  - `useSyncScroll` 比例计算
- **Priority**: High
- **Suggested Tests**:
  1. `renderMarkdown('<script>alert(1)</script>')` 应返回不含可执行 script 的 HTML
  2. `debounce(fn, 300)` 连续调用后只触发一次
  3. `calculateTarget(50, 100, 200)` 应返回 100
  4. `createDocument` 在存储满时抛出 `StorageQuotaError`

### [Low] 无测试框架配置
- **Phase**: Test
- **File**: `package.json`
- **Description**: 缺少 vitest 依赖和 test 命令配置。
- **Priority**: Medium
- **Remediation**: `pnpm add -D vitest @vue/test-utils @vitest/ui`，补充 `"test": "vitest"` 脚本。

---

## Phase 3: Security Scan

### 威胁面分析

**数据流路径一（Markdown 文本）**:
用户输入 -> CodeMirror -> markdown-it (html:false) -> renderedHtml -> v-html (MarkdownPreview) [安全]

**数据流路径二（Mermaid 代码块）**:
用户输入 -> markdown-it fence (escapeHtml) -> pre.mermaid -> mermaid.run() (securityLevel:loose) -> SVG outerHTML -> v-html (ImageLightbox) [高风险]

**数据流路径三（文件标题）**:
用户输入 -> trim -> IndexedDB (Dexie 结构化存储) -> Vue 文本插值 {{ title }} [安全]

### XSS 防护矩阵

| 防护点 | 状态 | 说明 |
|--------|------|------|
| markdown-it html:false | 通过 | HTML 标签被转义 |
| 代码块语言标识符 | 通过 | md.utils.escapeHtml() 处理 |
| highlight.js 代码内容 | 通过 | hljs.highlight() 内置转义 |
| Mermaid 错误消息 | 通过 | 自定义 escapeHtml() 处理 |
| Mermaid SVG 内容注入 | 风险 | securityLevel:loose + v-html |
| IndexedDB 写入 | 通过 | 结构化数据，非 SQL 注入面 |
| 导出 HTML title | 通过 | HTML 实体转义 safeTitle |
| linkify URL | 通过 | linkify-it 默认不处理 javascript: scheme |

### 依赖安全检查
- npm audit 端点不可用（npmmirror 镜像不支持 audit API）
- 手动核查：markdown-it@14.1.1、mermaid@11.12.3、dexie@4.3.0、highlight.js@11.11.1 均为活跃维护版本，无已知高危 CVE（截至 2026-03）

---

## 构建验证结果

| 检查项 | 结果 |
|--------|------|
| TypeScript 类型检查 (vue-tsc --noEmit) | 通过 |
| ESLint (eslint . --ext .vue,.ts,.tsx) | 通过（零 error） |
| 生产构建 (vue-tsc -b && vite build) | 通过 |

### 构建产物分析

| Chunk | Raw 大小 | gzip 大小 | 备注 |
|-------|---------|----------|------|
| vendor-mermaid | 2,450 KB | 689 KB | 懒加载，不影响首屏 |
| vendor-codemirror | 500 KB | 174 KB | 首屏加载 |
| katex (mermaid 内置) | 261 KB | 77 KB | 懒加载（随 mermaid） |
| index (app code) | 212 KB | 77 KB | 首屏加载 |
| vendor-markdown | 204 KB | 77 KB | 首屏加载 |
| CSS | 42 KB | 7 KB | 首屏加载 |

首屏核心加载约 335KB gzip（不含懒加载 mermaid/katex），符合 ADR-002 首屏 <500KB 目标。

---

## ADR-002 一致性检查

| ADR 决策 | 实际实现 | 状态 |
|---------|---------|------|
| CodeMirror 6 | @codemirror/* v6 | 一致 |
| markdown-it 解析器 | markdown-it@14.1.1 | 一致 |
| highlight.js 按需加载 | highlight.js@11.11.1 按需注册 | 一致 |
| Mermaid 动态懒加载 | vite manualChunks + 动态 import | 一致 |
| UnoCSS | unocss@66.6.2 | 一致 |
| Dexie.js + localStorage | dexie@4.3.0 | 一致 |
| 自定义 Lightbox 组件 | ImageLightbox.vue 自定义实现 | 一致 |
| Print API + Blob 导出 | window.print() + URL.createObjectURL | 一致 |
| Composables 无 Pinia | 无 Pinia | 一致 |
| previewZoom 偏好字段 | types/preferences.ts 中缺失 | 偏差 |
| vue-router（ADR 未提及）| package.json 含但未使用 | 多余 |

---

## 修复优先级汇总

| 优先级 | 问题 | 工作量 |
|--------|------|-------|
| P0 立即 | Mermaid securityLevel 改为 strict | XS (1行) |
| P1 本迭代 | 添加 vitest 及 XSS 防护测试 | S |
| P1 本迭代 | 修复 debounce 泛型约束 | S |
| P2 下迭代 | useStorage 单例化 | S |
| P2 下迭代 | useEditor 增加 setContent 封装 | XS |
| P3 技术债 | editorWidthRatio 持久化实现 | XS |
| P3 技术债 | 移除未使用 vue-router 依赖 | XS |
