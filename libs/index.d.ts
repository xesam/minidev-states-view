/// <reference types="miniprogram-api-typings" />

/** state-item 的渲染策略：normal 为激活时创建、失活时销毁；hidden 为内容常驻，仅切换 hidden 属性 */
export type StateItemMode = 'normal' | 'hidden';

/** `<state-container>` 的属性 */
export interface StateContainerProperties {
    /** 容器当前状态；`state` 与之相同的 state-item 被激活 */
    state: string;
    /** 是否输出 `root` 包裹节点，默认 `true`；为 `false` 时 `mini-class` / `ui-class` 不生效 */
    useWrap: boolean;
}

/** `<state-item>` 的属性 */
export interface StateItemProperties {
    /** 该状态项对应的状态名 */
    state: string;
    /** 是否处于激活状态，由容器分发，不建议外部修改 */
    active: boolean;
    /** 渲染策略，默认 `normal`；为 `hidden` 时 `useWrap` 无效 */
    mode: StateItemMode;
    /** 是否输出 `root` 包裹节点，默认 `true` */
    useWrap: boolean;
}

/** `state-container` 的 `bind:change` 事件对象 */
export interface StateContainerChangeEvent extends WechatMiniprogram.CustomEvent {
    detail: {
        newStates: string;
        oldStates: string;
    };
}

/** `state-item` 的 `bind:change` 事件对象 */
export interface StateItemChangeEvent extends WechatMiniprogram.CustomEvent {
    detail: {
        active: boolean;
    };
}

type ComponentFactory = (opts: WechatMiniprogram.Component.TrivialOption) => string;

/** `StateContainer()` 接收的组件选项；可在 `methods` 中声明 `onStateChanged` 回调 */
export type StateContainerOptions = WechatMiniprogram.Component.TrivialOption & {
    methods?: WechatMiniprogram.Component.MethodOption & {
        /** 容器 `state` 变化后调用，晚于 `change` 事件；初始赋值时也会调用（经 `wx.nextTick` 延后） */
        onStateChanged?(this: WechatMiniprogram.Component.TrivialInstance, newStates: string, oldStates: string): void;
    };
};

/** `StateItem()` 接收的组件选项；可在 `methods` 中声明 `onStateChanged` 回调 */
export type StateItemOptions = WechatMiniprogram.Component.TrivialOption & {
    methods?: WechatMiniprogram.Component.MethodOption & {
        /** 自身 `active` 变化后调用，晚于 `change` 事件；初始挂载即激活时也会调用（经 `wx.nextTick` 延后） */
        onStateChanged?(this: WechatMiniprogram.Component.TrivialInstance, active: boolean, oldActive: boolean): void;
    };
};

/** 注册一个状态容器组件：注入 `StateContainerBehavior` 与指向 state-item 的 relations */
export function StateContainer(opts?: StateContainerOptions, factory?: ComponentFactory): string;

/** 注册一个状态项组件：注入 `StateItemBehavior` 与指向 state-container 的 relations，用于封装自定义状态组件 */
export function StateItem(opts?: StateItemOptions, factory?: ComponentFactory): string;

/** 共享基座工厂，注入统一的外部样式类与组件选项，供 JS 消费者二次封装 */
export function _Component(opts?: WechatMiniprogram.Component.TrivialOption): string;
