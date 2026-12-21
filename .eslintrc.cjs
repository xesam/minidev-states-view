module.exports = {
    root: true,
    extends: ['eslint:recommended'],
    env: {
        es2022: true,
        browser: true,
        node: true
    },
    globals: {
        // 小程序平台全局，声明后 eslint 不报 no-undef
        wx: true,
        App: true,
        Page: true,
        Component: true,
        Behavior: true,
        getCurrentPages: true,
        getApp: true,
        requirePlugin: true,
        requireMiniProgram: true
    },
    parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'commonjs' // 组件源码是 CJS（require/module.exports）
    },
    rules: {
        'no-unused-vars': ['warn', { args: 'none' }],
        'no-empty': 'off'
    },
    ignorePatterns: ['node_modules', 'miniprogram_npm', 'sample-*/node_modules', 'sample-*/miniprogram_npm']
};
