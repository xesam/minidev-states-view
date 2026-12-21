# @mini-dev/states-view

微信小程序状态视图组件库。页面只维护一个 `state` 字符串，由 `state-container` 决定显示哪一个 `state-item`，用于组织「加载中 / 加载失败 / 成功（空数据、有数据）」这类互斥视图；也支持把业务组件封装成自定义状态项挂入容器。

## 1. 安装

```bash
npm install @mini-dev/states-view
```

## 2. 快速上手

### 2.1 构建 npm

在小程序工程的 `package.json` 中依赖本包后，用微信开发者工具打开该工程，菜单 **工具 → 构建 npm**。构建后 `libs/` 的内容平铺到 `miniprogram_npm/@mini-dev/states-view/` 根，两个组件分别位于 `state-container/` 与 `state-item/`。

### 2.2 声明组件

在页面或自定义组件的 `.json` 中注册，子路径不带 `libs/` 前缀：

```json
{
    "usingComponents": {
        "state-container": "@mini-dev/states-view/state-container",
        "state-item": "@mini-dev/states-view/state-item"
    }
}
```

### 2.3 基础用法

页面 `index.wxml`：

```html
<state-container state="{{pageState}}" bind:change="onPageStateChanged">
    <state-item state="page-loading">
        <view>加载中</view>
    </state-item>
    <state-item state="page-fail">
        <view>加载失败</view>
        <button bind:tap="onTapRetry">重试</button>
    </state-item>
    <state-item state="page-success">
        <view>加载成功</view>
    </state-item>
</state-container>
```

页面 `index.js`：

```javascript
Page({
    data: {
        pageState: 'page-loading'
    },
    onTapRetry() {
        this.setData({ pageState: 'page-loading' });
        setTimeout(() => {
            this.setData({ pageState: 'page-success' });
        }, 1000);
    },
    onPageStateChanged(e) {
        console.log(e.detail); // { newStates, oldStates }
    }
});
```

## 3. API 参考

### 3.1 state-container 属性

| 属性         | 类型    | 默认值 | 说明                                                                       |
| ------------ | ------- | ------ | -------------------------------------------------------------------------- |
| `state`      | String  | `''`   | 容器当前状态；`state` 与之相同的 `state-item` 被激活                       |
| `useWrap`    | Boolean | `true` | 是否输出 `root` 包裹节点；为 `false` 时直接渲染插槽，`mini-class` 不再生效 |
| `mini-class` | String  | —      | 外部样式类，加在 `root` 包裹节点上                                         |

### 3.2 state-item 属性

| 属性         | 类型    | 默认值     | 说明                                                                   |
| ------------ | ------- | ---------- | ---------------------------------------------------------------------- |
| `state`      | String  | `''`       | 该状态项对应的状态名                                                   |
| `active`     | Boolean | `false`    | 是否处于激活状态，由容器分发，不建议外部修改                           |
| `mode`       | String  | `'normal'` | 渲染策略，取值 `normal` 或 `hidden`，见 [4.1](#41-hidden-模式保留内容) |
| `useWrap`    | Boolean | `true`     | 是否输出 `root` 包裹节点；`mode` 为 `hidden` 时无效                    |
| `mini-class` | String  | —          | 外部样式类，加在 `root` 包裹节点上                                     |

### 3.3 事件

| 组件              | 事件          | `detail`                   | 触发时机                                                                                    |
| ----------------- | ------------- | -------------------------- | ------------------------------------------------------------------------------------------- |
| `state-container` | `bind:change` | `{ newStates, oldStates }` | 容器 `state` 变化，且已分发给全部子项之后；`state` 初始赋值时也会触发（延后到首轮渲染结束） |
| `state-item`      | `bind:change` | `{ active }`               | 自身 `active` 发生变化；初始挂载即激活时也会触发（延后到首轮渲染结束）                      |

### 3.4 插槽

`state-container` 的默认插槽放置若干 `state-item`；`state-item` 的默认插槽放置该状态下的内容。两者都可以嵌套 `state-container`，见 [4.3](#43-嵌套状态容器)。

### 3.5 工作机制

`StateContainer()` 与 `StateItem()` 两个工厂分别向组件注入 `StateContainerBehavior` / `StateItemBehavior`，并以这两个 Behavior 作为 `relations` 的 `target`。容器通过 `getRelationNodes` 找到所有使用了 `StateItemBehavior` 的子组件，不依赖标签名，因此自定义状态组件也能被识别。

```mermaid
sequenceDiagram
    participant P as 页面
    participant C as state-container
    participant I as state-item / 自定义状态项
    P->>C: setData({ state })
    C->>C: state 属性 observer 触发
    C->>I: 遍历子项，调用 _onParentChanged(state)
    I->>I: active = (state === 自身 state)
    I-->>P: triggerEvent('change', { active })
    I->>I: methods.onStateChanged(active, oldActive)
    C-->>P: triggerEvent('change', { newStates, oldStates })
    C->>C: methods.onStateChanged(newStates, oldStates)
```

初始化阶段有两条路径会在页面的事件处理函数可达之前触发通知，二者都只把通知推迟到本轮渲染结束（`wx.nextTick`），若推迟期间状态再次变化，则以最新的那次通知为准：

- 容器 `state` 的初始赋值会触发 observer，此时容器自身的 `change` 事件与 `onStateChanged` 回调被延后；`attached` 之后的状态变化仍同步触发（见上图）。
- 子项挂载时，容器的 `relations.linked` 钩子调用子项的 `_onLinked`：`active` 立即对齐以保证首帧显示正确的状态项，子项的 `change` 事件与 `onStateChanged` 回调被延后。

## 4. 使用示例

### 4.1 hidden 模式：保留内容

`mode="hidden"` 时内容常驻节点树，只切换 `hidden` 属性，适合带滚动位置的列表或初始化开销大的内容；切回时状态得以保留。该模式下 `useWrap` 无效，始终存在 `root` 包裹节点。

```html
<state-item state="page-success" mode="hidden">
    <scroll-view scroll-y="{{true}}">
        <view wx:for="{{list}}" wx:key="index">{{item.name}}</view>
    </scroll-view>
</state-item>
```

### 4.2 useWrap：去掉包裹节点

组件默认输出 `<view class="root mini-class">` 作为包裹。`useWrap="{{false}}"` 时直接渲染插槽，避免多出一层节点影响布局；代价是无法再通过 `mini-class` 设置样式。

```html
<state-container useWrap="{{false}}" state="{{pageState}}">
    <state-item useWrap="{{false}}" state="page-fail">...</state-item>
</state-container>
```

### 4.3 嵌套状态容器

`state-item` 内部可以再放一个 `state-container`，形成层级状态，例如页面级 `page-success` 内部再分 `success-empty` 与 `success-content`：

```html
<state-container state="{{pageState}}">
    <state-item state="page-success">
        <state-container state="{{successState}}">
            <state-item state="success-empty">
                <view>暂无数据</view>
            </state-item>
            <state-item state="success-content" mode="hidden">
                <scroll-view scroll-y="{{true}}">...</scroll-view>
            </state-item>
        </state-container>
    </state-item>
</state-container>
```

### 4.4 自定义状态组件

调用 `StateItem()` 代替 `Component()` 注册业务组件，该组件自动获得 `state`、`active`、`mode` 属性，可以直接放进任意 `state-container`：

```javascript
const { StateItem } = require('@mini-dev/states-view');

StateItem({
    methods: {
        onStateChanged(active) {
            // active 变化时调用，晚于 change 事件
            console.log(`[loading] onStateChanged(${active})`);
        }
    }
});
```

```html
<view wx:if="{{active}}">
    <text>加载中</text>
</view>
```

```json
{
    "usingComponents": {
        "state-container": "@mini-dev/states-view/state-container",
        "loading": "/components/loading/index"
    }
}
```

```html
<state-container state="{{pageState}}">
    <loading state="page-loading" />
    <state-item state="page-success">...</state-item>
</state-container>
```

`require('@mini-dev/states-view')` 的完整导出为 `{ StateContainer, StateItem, _Component }`，其中 `_Component` 是共享基座工厂。

## 5. 平台示例工程

`sample-states-view-wechat/` 是可运行的微信示例，通过 `file:..` 本地依赖本包：

```bash
cd sample-states-view-wechat
npm install
```

用微信开发者工具打开 `sample-states-view-wechat/` 目录（不是仓库根），**工具 → 构建 npm** 后在模拟器查看效果。修改 `libs/` 后需重新构建 npm 才会生效。

示例工程的 `project.config.json` 中 `appid` 为占位符 `your-appid`；真实 AppID 写在同目录的 `project.private.config.json` 中，该文件已被 `.gitignore` 排除。

## 6. 开发与工具链

| 命令                                      | 作用                                        |
| ----------------------------------------- | ------------------------------------------- |
| `npm run lint`                            | eslint 检查 `libs/`                         |
| `npm run format` / `npm run format:check` | prettier 格式化 / 校验                      |
| `npm run typecheck`                       | `tsc --noEmit` 校验 `libs/index.d.ts`       |
| `npm run changeset`                       | 新增一条 changeset                          |
| `npm run version`                         | 消费 changeset，升版本并更新 `CHANGELOG.md` |
| `npm run release`                         | 发布到 npm                                  |

- 提交信息遵循约定式提交 `type(scope): subject`，由 commitlint 强制；husky 的 `pre-commit` 运行 lint-staged，`commit-msg` 运行 commitlint。
- 源码为 CommonJS（`require` / `module.exports`），无构建步骤；发布包只含 `libs/` 与 `CHANGELOG.md`（`package.json` 的 `files` 白名单）。
- 类型声明位于 `libs/index.d.ts`，基于 `miniprogram-api-typings`。

## 7. Changelog

版本历史由 changeset 生成到 [CHANGELOG.md](./CHANGELOG.md)（`npm run version`），不手工维护。
