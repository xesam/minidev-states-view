// 共享 Behavior：StateContainerBehavior 负责把 state 变化分发给所有子项，StateItemBehavior 负责判定自身是否激活。
// 两个 Behavior 同时作为 relations 的 target，因此任何使用它们的组件都会被识别为状态容器 / 状态项，
// 业务方基于 StateItem() 二次封装的自定义组件无需额外声明即可挂到 state-container 下。
const StateItemKey = 'StateItemKey';
const StateContainerKey = 'StateContainerKey';

const StateContainerBehavior = Behavior({
    lifetimes: {
        attached() {
            this._stateReady = true;
        }
    },
    properties: {
        state: {
            type: String,
            value: '',
            observer(newStates, oldStates) {
                if (newStates !== oldStates) {
                    this._onChanged(newStates, oldStates);
                }
            }
        }
    },
    methods: {
        _onChanged(newStates, oldStates) {
            const children = this.getRelationNodes(StateItemKey);
            for (const child of children) {
                child._onParentChanged(newStates);
            }
            if (this._stateReady) {
                this._notifyStateChanged(newStates, oldStates);
                return;
            }
            // state 的初始赋值发生在 attached 之前，此时页面的事件处理函数尚不可达，
            // 通知推迟到本轮渲染结束；推迟期间状态若已再次变化，以最新的那次通知为准。
            wx.nextTick(() => {
                if (this.data.state !== newStates) {
                    return;
                }
                this._notifyStateChanged(newStates, oldStates);
            });
        },

        _notifyStateChanged(newStates, oldStates) {
            this._onStateChanged(newStates, oldStates);
            this.onStateChanged && this.onStateChanged(newStates, oldStates);
        },

        _onStateChanged(newStates, oldStates) {
            this.triggerEvent('change', { newStates, oldStates });
        }
    }
});

const StateItemBehavior = Behavior({
    properties: {
        state: {
            type: String,
            value: ''
        },
        active: {
            type: Boolean,
            value: false
        },
        mode: {
            type: String,
            value: 'normal'
        }
    },
    methods: {
        _onParentChanged(parentState) {
            const currentActive = this.data.active;
            const newActive = parentState === this.data.state;
            if (newActive !== currentActive) {
                this.setData({
                    active: newActive
                });
                this._notifyActiveChanged(newActive, currentActive);
            }
        },

        // relations.linked 阶段的对齐：active 同步更新以保证首帧正确，
        // 通知推迟到本轮渲染结束，此时页面 / 父组件的事件处理函数才可达。
        _onLinked(parentState) {
            const currentActive = this.data.active;
            const newActive = parentState === this.data.state;
            if (newActive !== currentActive) {
                this.setData({
                    active: newActive
                });
                wx.nextTick(() => {
                    // 推迟期间状态若已再次变化，以最新的那次通知为准
                    if (this.data.active !== newActive) {
                        return;
                    }
                    this._notifyActiveChanged(newActive, currentActive);
                });
            }
        },
        _notifyActiveChanged(newActive, oldActive) {
            this._onStateChanged(newActive, oldActive);
            this.onStateChanged && this.onStateChanged(newActive, oldActive);
        },
        _onStateChanged(newActive, oldActive) {
            this.triggerEvent('change', {
                active: newActive
            });
        }
    }
});

module.exports = {
    StateContainerBehavior,
    StateItemBehavior,
    StateContainerKey,
    StateItemKey
};
