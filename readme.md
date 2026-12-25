# How to:

## Requirements

- Node v18.20.5 (tested)

## Support the Project ❤️

If you find this bot helpful, consider supporting me, every donation helps me continue creating useful tools for the community:

```
SOL: 3VpNWv517ccnshXFCKYgf3GeAxk4DzhrowhQEa3rrUrn
ETH: 0xfe89834C92C399E720F457bB73fEa1EFe1D0e17D
```

## Steps

1. Create a config.json file

```json
{
  "token": "DISCORD_BOT_TOKEN_HERE",
  "clientId": "DISCORD_BOT_CLIENT_ID_HERE",
  "guildId": "DISCORD_SERVER_GUILD_ID_HERE",
  "contract_address": "CONTRACT_ADDRESS_HERE",
  "collection_slug": "COLLECTION_SLUG_HERE",
  "alchemy_api_key": "ALCHEMY_API_KEY_HERE",
  "opensea_api_key": "OPENSEA_API_KEY_HERE",
  "etherscan_api_key": "ETHERSCAN_API_KEY_HERE",
  "rarible_api_key": "RARIBLE_API_KEY_HERE",
  "discord_general_chat": "DISCORD_GENERAL_CHAT_CHANNEL_ID_HERE",
  "discord_wraps_channel": "DISCORD_WRAPS_CHANNEL_ID_HERE",
  "discord_sales_channel": "DISCORD_SALES_CHANNEL_ID_HERE",
  "sales_cooldown": "100000",
  "sales_lookback_hours": 24,
  "predateSales": "5h",
  "indexer_url": "https://indexer.punksmarket.app",
  "is_test": false,
  "test_channel": "TEST_DISCORD_CHANNEL_ID_HERE",
  "test_lookback_hours": 5
}
```

### Test mode

Set `is_test: true` to verify the sales pipelines without affecting production channels:

- All sale posts (OpenSea + Punks Market indexer) are routed to `test_channel` only.
- Both pollers backfill from `test_lookback_hours` ago (default 5) on the first cycle, so recent sales surface immediately instead of waiting for new ones.
- Flip back to `is_test: false` for normal behavior. Posts then go to `discord_general_chat` + `discord_sales_channel`.

### Sales polling

- `collection_slug` must match the current OpenSea slug of the collection. If OpenSea renames it, only the config needs changing.
- Every `sales_cooldown` ms the bot checks the last `sales_lookback_hours` (default 24) and posts whatever has not been delivered yet, so failed posts and short downtimes are recovered.
- `predateSales` is optional, in hours (`5` or `"5h"`). It only applies when `data/sales-state.json` does not exist yet: the first start also posts sales from that many hours ago. Once the file exists it is ignored, delete the file to use it again.
- Delivered sales are tracked in `data/sales-state.json`. Keep this file between deploys. Test mode does not read or write it.

2. Initialize the project (`yarn`)
3. Install forever (`yarn add forever`)
4. Initialize slash commands (`node deploy-commands.js`)
5. Start application (`forever start index.js`)

## This is a community project

If you have any suggestions or improvements, please open a PR or issue.
I will try to review and merge as soon as possible.

_No matter how small or big the contribution is, your name/twitter handle will be added to the contributors list below._

## Contributors

- [fccview](https://x.com/fccview)
- [DeMemeTree](https://x.com/dmt_eth)
- [jwahdatehagh](https://github.com/jwahdatehagh) (Punks Market indexer API)
