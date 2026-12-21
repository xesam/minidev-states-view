# AGENTS.md

本仓库的 AI 协作指令唯一权威文件。

## What this is

`@mini-dev/states-view` 是微信小程序自定义组件库：`state-container` + `state-item` 两个对等组件，按一个 `state` 字符串切换互斥视图（加载中 / 失败 / 成功）。组件库不跨平台，本仓库只有微信端。

## 仓库结构

```text
libs/                         # 组件源码（package.json miniprogram:"libs"），构建 npm 后平铺到包根
  _Component.js               # 共享基座工厂：注入 mini-class / ui-class 外部类 + 统一 options
  StateBehaviors.js           # 共享 Behavior 与 relation key：容器分发状态、子项判定 active
  index.js                    # 纯 JS 入口：导出 StateContainer() / StateItem() 工厂与 _Component
  index.d.ts                  # 类型声明，兼作包 types 入口
  state-container/            # <state-container> 四件套
  state-item/                 # <state-item> 四件套
sample-states-view-wechat/    # 微信示例工程，file:.. 本地依赖本包，自动模式构建 npm
package.json / tsconfig.json / .eslintrc.cjs / .prettierrc.json / commitlint.config.cjs / .changeset/ / .husky/
```

根目录是纯 npm 包，不自带 demo；示例在 `sample-states-view-wechat/`。

## 常用命令

- `npm run lint` — eslint 检查 `libs/`
- `npm run format` / `npm run format:check` — prettier 格式化 / 校验
- `npm run typecheck` — `tsc --noEmit` 校验 `libs/index.d.ts`（`skipLibCheck` 已关闭，项目自身的声明错误会被报出）
- `npm run changeset` / `npm run version` / `npm run release` — changeset 新增 / 升版本 / 发布
- 示例运行：`cd sample-states-view-wechat && npm install`，用微信开发者工具打开该目录 → 工具 → 构建 npm。命令行方式：`/Applications/wechatwebdevtools.app/Contents/MacOS/cli build-npm --project <sample 绝对路径>`

## 架构要点

### 多组件布局（方式 B）

本库是一组带 `relations` 的对等组件，没有署名组件在 `libs/` 根：全部组件在 `libs/<name>/` 子目录，`libs/index.js` 是纯 JS（不注册组件）。消费路径为子路径 `@mini-dev/states-view/state-container`、`@mini-dev/states-view/state-item`，没有 `libs/` 前缀。

### 状态分发

- `StateContainer()` / `StateItem()`（`libs/index.js`）把对应 Behavior 插到 `behaviors` 最前，并以 Behavior 作为 `relations` 的 `target`；容器用 `getRelationNodes(StateItemKey)` 找子项，与标签名无关，所以业务方用 `StateItem()` 注册的自定义组件同样被识别。
- 容器 `state` 的 observer → 遍历子项调用 `_onParentChanged(state)` → 子项比对 `state === this.data.state` 更新 `active`，触发 `change` 事件 `{ active }` 并调用 `methods.onStateChanged(active, oldActive)`；随后容器触发 `change` 事件 `{ newStates, oldStates }` 并调用自身的 `methods.onStateChanged`。
- 初始化阶段页面的事件处理函数尚不可达，两条初始通知路径都经 `wx.nextTick` 延后到本轮渲染结束，推迟期间状态再变则以最新通知为准：容器 `state` 初始赋值触发 observer 时（`attached` 之前，用 `_stateReady` 标记判断）延后容器自身的 `change` / `onStateChanged`；`relations.linked` 时调用子项的 `_onLinked`，`active` 同步对齐，延后子项的 `change` / `onStateChanged`。不要在这两处直接触发事件。
- `state-item` 的 `mode`：`normal`（默认）按 `active` 创建 / 销毁插槽内容；`hidden` 用 `hidden` 属性切换，内容常驻，此时始终带 `root` 包裹节点，`useWrap` 无效。
- `useWrap="{{false}}"` 不输出 `root` 包裹节点，`mini-class` 随之失效。

### 共享基座 `libs/_Component.js`

包装全局 `Component()`，统一注入 `externalClasses: ['mini-class', 'ui-class']` 与 `options`（`virtualHost: true`、`styleIsolation: 'isolated'`、`multipleSlots: true`、`pureDataPattern: /^\$_/`）。组件 `index.js` 只声明自己的 `properties`，不要重复声明 options 或外部类。

### 类型声明

`libs/index.d.ts` 声明两个组件的属性 / 事件类型与工厂签名，依赖 `miniprogram-api-typings@^5`（提供 `WechatMiniprogram.CustomEvent`）。

## 约定

- 源码用 CommonJS（`require` / `module.exports`），无构建步骤；发布包只含 `libs/` 与 `CHANGELOG.md`（`files` 白名单；npm 不会自动附带 CHANGELOG），不要加 `.npmignore`。
- 组件 options 与外部样式类只在 `libs/_Component.js` 声明。
- `package.json` 的 `description` / `keywords` 以简体中文为主（小程序主要面向国内用户），仅保留 `miniprogram` / `miniapp` / `wechat` 等有检索作用的英文关键词和组件标识；`name`、脚本名、`license` 等标识符不翻译。
- README 是公共组件 API 的事实来源：改 `properties` 或 `triggerEvent` 时同步更新 README 第 3 节的属性表 / 事件表，并同步 `libs/index.d.ts`。
- 提交信息遵循约定式提交 `type(scope): subject`（如 `feat(state-item): ...`、`fix(libs): ...`、`docs(readme): ...`、`chore(tooling): ...`），由 commitlint 强制。
- 版本与 CHANGELOG 由 changeset 驱动：改动先 `npm run changeset`，发布前在收尾分支执行 `npm run version`，不手工改版本号。
- 示例工程 `project.config.json` 的 `appid` 留占位符 `your-appid`，真实 AppID 写在 gitignore 的 `project.private.config.json`。
- 微信开发者工具打开 `sample-states-view-wechat/` 目录，不是仓库根。

## 兄弟项目参考

共享基座与工程模板参考 `minidev-ui-modal`（`@mini-dev` 组件库的标准模板）；多组件 monorepo 形态参考 `@mini-dev/safe-area`。
