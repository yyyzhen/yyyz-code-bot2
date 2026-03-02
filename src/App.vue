<script setup lang="ts">
  import { ref, onMounted } from 'vue'
  import AppLayout from '@/components/layout/AppLayout.vue'
  import TheToolbar from '@/components/layout/TheToolbar.vue'
  import TheSidebar from '@/components/layout/TheSidebar.vue'
  import MarkdownEditor from '@/components/editor/MarkdownEditor.vue'
  import MarkdownPreview from '@/components/preview/MarkdownPreview.vue'
  import EditorStatusBar from '@/components/editor/EditorStatusBar.vue'
  import { useEditor } from '@/composables/useEditor'
  import { usePreview } from '@/composables/usePreview'
  import { useStorage } from '@/composables/useStorage'

  const { preferences } = useStorage()
  const sidebarVisible = ref(preferences.sidebarVisible)

  const { content, editorState, onContentChange, onCursorChange, setDebouncedChangeHandler } = useEditor()

  const { renderedHtml, renderContent } = usePreview()

  // Wire up debounced content changes to the preview renderer
  setDebouncedChangeHandler(renderContent)

  const WELCOME_CONTENT = `# 欢迎使用 Markdown 编辑器

这是一个基于 **Vue 3** + **CodeMirror 6** + **markdown-it** 构建的在线 Markdown 编辑器。

---

## 功能特性

- 实时预览（300ms 防抖）
- Markdown 语法高亮
- 代码块语法高亮
- GFM 表格支持
- Mermaid 图表支持（Phase 4 实现）
- 自动保存

---

## 代码示例

以下是一个 TypeScript 示例：

\`\`\`typescript
interface Document {
  id: string
  title: string
  content: string
  updatedAt: Date
}

function createDocument(title: string): Document {
  return {
    id: crypto.randomUUID(),
    title,
    content: '',
    updatedAt: new Date(),
  }
}
\`\`\`

Python 示例：

\`\`\`python
def fibonacci(n: int) -> list[int]:
    """生成斐波那契数列"""
    a, b = 0, 1
    result = []
    while len(result) < n:
        result.append(a)
        a, b = b, a + b
    return result

print(fibonacci(10))
\`\`\`

---

## 表格

| 语言       | 框架       | 用途     |
| ---------- | ---------- | -------- |
| TypeScript | Vue 3      | 前端界面 |
| TypeScript | CodeMirror | 代码编辑 |
| JavaScript | markdown-it | Markdown 渲染 |
| JavaScript | highlight.js | 语法高亮 |

---

## 引用

> 工欲善其事，必先利其器。
>
> —— 《论语·卫灵公》

---

## 列表

### 有序列表

1. 第一步：打开编辑器
2. 第二步：输入 Markdown
3. 第三步：查看实时预览

### 无序列表

- 支持 **粗体** 文字
- 支持 *斜体* 文字
- 支持 ~~删除线~~ 文字
- 支持 \`行内代码\`

---

## Mermaid 图表（占位符）

\`\`\`mermaid
graph TD
  A[用户输入] --> B[useEditor 防抖]
  B --> C[markdown-it 渲染]
  C --> D[MarkdownPreview 显示]
\`\`\`

---

*开始编写你的 Markdown 文档吧！*
`

  // Initialise content and render the welcome page immediately (no debounce on first load)
  onMounted(() => {
    content.value = WELCOME_CONTENT
    renderContent(WELCOME_CONTENT)
  })

  function handleContentChange(value: string) {
    onContentChange(value)
  }
</script>

<template>
  <AppLayout :sidebar-visible="sidebarVisible">
    <template #toolbar>
      <TheToolbar />
    </template>

    <template #sidebar>
      <TheSidebar />
    </template>

    <template #editor>
      <div class="editor-area">
        <MarkdownEditor
          :model-value="content"
          :line-numbers="preferences.lineNumbers"
          :word-wrap="preferences.wordWrap"
          @update:model-value="handleContentChange"
          @cursor-change="onCursorChange"
        />
        <EditorStatusBar :editor-state="editorState" />
      </div>
    </template>

    <template #preview>
      <MarkdownPreview :html="renderedHtml" />
    </template>
  </AppLayout>
</template>

<style>
  /* Global styles are imported in main.ts */
  #app {
    height: 100vh;
    overflow: hidden;
  }

  .editor-area {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
  }

  .editor-area > .markdown-editor {
    flex: 1;
    overflow: hidden;
  }
</style>
