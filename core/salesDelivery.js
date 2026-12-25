const fs = require('node:fs');
const path = require('node:path');
const {
    discord_general_chat,
    discord_sales_channel,
    is_test,
    test_channel,
    test_lookback_hours,
    sales_lookback_hours,
    predateSales,
} = require('../config.json');

const STATE_FILE = path.join(__dirname, '..', 'data', 'sales-state.json');
const PREDATE_SEC = (parseFloat(predateSales) || 0) * 3600;
const LOOKBACK_SEC = (sales_lookback_hours || 24) * 3600;
const TEST_LOOKBACK_SEC = Math.max((test_lookback_hours || 5) * 3600, PREDATE_SEC);
const FIRST_RUN_LOOKBACK_SEC = 100;

let lookbackSec = is_test ? TEST_LOOKBACK_SEC : LOOKBACK_SEC;

const nowSec = () => Math.floor(Date.now() / 1000);

const saveState = (state) => {
    if (is_test) return;
    fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
    fs.writeFileSync(`${STATE_FILE}.tmp`, JSON.stringify(state));
    fs.renameSync(`${STATE_FILE}.tmp`, STATE_FILE);
};

const loadState = () => {
    if (is_test) return { startedAt: nowSec() - TEST_LOOKBACK_SEC, delivered: {} };
    let firstRunLookback = FIRST_RUN_LOOKBACK_SEC;
    try {
        const state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
        if (Number.isFinite(state.startedAt) && state.delivered) return state;
        console.error('Sales state file is invalid, starting fresh.');
    } catch (error) {
        if (error.code === 'ENOENT') {
            firstRunLookback = Math.max(FIRST_RUN_LOOKBACK_SEC, PREDATE_SEC);
            lookbackSec = Math.max(LOOKBACK_SEC, PREDATE_SEC);
        } else {
            console.error('Could not read sales state, starting fresh:', error.message);
        }
    }
    const fresh = { startedAt: nowSec() - firstRunLookback, delivered: {} };
    saveState(fresh);
    return fresh;
};

const state = loadState();

const getSalesAfter = () => Math.max(
    state.startedAt,
    nowSec() - lookbackSec,
);

const getTargetChannels = () => {
    const targets = is_test ? [test_channel] : [discord_general_chat, discord_sales_channel];
    if (targets.some((id) => !id)) throw new Error('Sales channel missing from config.json');
    return [...new Set(targets)];
};

const pruneDelivered = () => {
    const cutoff = nowSec() - 2 * lookbackSec;
    for (const [key, entry] of Object.entries(state.delivered)) {
        if (entry.timestamp < cutoff) delete state.delivered[key];
    }
};

const deliverSale = async ({ key, timestamp, client, buildMessage }) => {
    const done = state.delivered[key] ? state.delivered[key].channels : [];
    const pending = getTargetChannels().filter((id) => !done.includes(id));
    if (!pending.length) return;

    const message = await buildMessage();
    for (const channelId of pending) {
        try {
            const channel = await client.channels.fetch(channelId);
            if (!channel) throw new Error('channel not found');
            await channel.send(message);
        } catch (error) {
            console.error(`Failed to post sale ${key} to channel ${channelId}, will retry:`, error.stack || error);
            continue;
        }
        done.push(channelId);
        state.delivered[key] = { timestamp, channels: done };
        pruneDelivered();
        saveState(state);
    }
};

module.exports = { getSalesAfter, deliverSale };
