// 包 JS 入口（package.json main）：纯 JS 工厂，不注册组件。
// StateContainer / StateItem 为组件注入对应 Behavior 与 relations，供子目录组件和业务方的自定义状态组件复用。
const { _Component } = require('./_Component');
const { StateContainerBehavior, StateItemBehavior, StateContainerKey, StateItemKey } = require('./StateBehaviors');

function StateContainer(opts = {}, factory = _Component) {
    opts.behaviors = [].concat(opts.behaviors || []);
    opts.behaviors.unshift(StateContainerBehavior);
    opts.relations = Object.assign(opts.relations || {}, {
        [StateItemKey]: {
            type: 'child',
            target: StateItemBehavior,
            linked(child) {
                child._onLinked(this.data.state);
            }
        }
    });
    return factory(opts);
}

function StateItem(opts = {}, factory = _Component) {
    opts.behaviors = [].concat(opts.behaviors || []);
    opts.behaviors.unshift(StateItemBehavior);
    opts.relations = Object.assign(opts.relations || {}, {
        [StateContainerKey]: {
            type: 'parent',
            target: StateContainerBehavior
        }
    });
    return factory(opts);
}

module.exports = { StateContainer, StateItem, _Component };
