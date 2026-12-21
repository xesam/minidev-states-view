# @mini-dev/states-view

## 0.2.0

### Minor Changes

- 工程配置对齐 `@mini-dev` 小程序组件库模板：源码由 ESM 改为 CommonJS，新增 `libs/index.d.ts` 类型声明与 `npm run typecheck`；新增 eslint / prettier / husky / commitlint 工具链与 changeset 发布流程；发布包改为 `files` 白名单；示例工程迁至 `sample-states-view-wechat/`，通过 `file:..` 本地依赖并使用自动模式构建 npm；补充 LICENSE、AGENTS.md 与按模板重写的 README。

### Patch Changes

- 修复初始化阶段的 `change` 事件无法被页面接收的问题（控制台出现 `does not have a method ... to handle event "change"` 警告）。涉及两条路径：容器 `state` 初始赋值触发 observer 时的自身 `change` / `onStateChanged`，以及 `relations.linked` 阶段子项的 `change` / `onStateChanged`。二者都改为经 `wx.nextTick` 延后到首轮渲染结束触发，`active` 与子项通知仍同步对齐；推迟期间状态再次变化时，以最新的通知为准。`attached` 之后的状态变化行为不变。
