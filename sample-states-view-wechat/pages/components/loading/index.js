const { StateItem } = require('@mini-dev/states-view');

StateItem({
    created() {
        console.log('[loading]created');
    },
    methods: {
        onStateChanged(active) {
            console.log(`[loading]onStateChanged(${active})`);
        }
    }
});
