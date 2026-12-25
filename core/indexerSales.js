const Discord = require('discord.js');
const ethers = require('ethers');
const { fetchSales, EVENT_SOURCE } = require('./indexerClient');
const { getSalesAfter, deliverSale } = require('./salesDelivery');
const { alchemy_api_key, contract_address } = require('../config.json');

const SALES_LIMIT = 1000;
const IPFS_BASE = 'https://ipfs.io/ipfs/QmbuBFTZe5ygELZhRtQkpM3NW8nVXxRUNK9W2XFbAXtPLV';
const V1PUNKS_TOKEN_BASE = `https://v1punks.io/token/ETHEREUM:${contract_address.toLowerCase()}`;
const ETHERSCAN_TX_BASE = 'https://etherscan.io/tx';
const PUNKS_MARKET_BASE = 'https://punksmarket.app/punk';

const lookupEns = async (address) => {
    if (!address) return null;
    try {
        const rpcUrl = alchemy_api_key
            ? `https://eth-mainnet.g.alchemy.com/v2/${alchemy_api_key}`
            : 'https://eth.llamarpc.com';
        const provider = new ethers.providers.JsonRpcProvider(rpcUrl, { chainId: 1, name: 'mainnet' });
        const name = await provider.lookupAddress(address);
        return name || null;
    } catch (error) {
        console.error('ENS lookup failed:', error.message || error);
        return null;
    }
};

const shortAddr = (addr) => `${addr.slice(0, 4)}...${addr.slice(-4)}`;

const fetchNewSales = () => fetchSales(getSalesAfter(), SALES_LIMIT);

const buildEmbed = async (sale) => {
    const usd = sale.usdCents !== null
        ? `$${(sale.usdCents / 100).toLocaleString('en-US', { maximumFractionDigits: 2 })}`
        : 'n/a';
    const ethStr = sale.priceEth.toFixed(4);
    const tokenId = sale.tokenId;
    const tokenUrl = sale.source === EVENT_SOURCE.PUNKS_MARKET
        ? `${PUNKS_MARKET_BASE}/${tokenId}`
        : `${V1PUNKS_TOKEN_BASE}:${tokenId}`;

    const [buyerEns, sellerEns] = await Promise.all([
        lookupEns(sale.buyer),
        lookupEns(sale.seller),
    ]);

    const buyerDisplay = buyerEns || shortAddr(sale.buyer || '0x0000');
    const sellerDisplay = sellerEns || shortAddr(sale.seller || '0x0000');

    const embed = new Discord.MessageEmbed()
        .setColor('#ff7700')
        .setTitle(`V1 Punk #${tokenId} was just sold for ${ethStr} ETH`)
        .setDescription(`Marketplace: **${sale.marketplace}**`)
        .addFields(
            { name: 'Price', value: `${ethStr} ETH (${usd})`, inline: true },
            { name: 'Buyer', value: buyerDisplay, inline: true },
            { name: 'Seller', value: sellerDisplay, inline: true },
            { name: 'Sale', value: `[View token](${tokenUrl})` },
            { name: 'Transaction', value: `[Etherscan](${ETHERSCAN_TX_BASE}/${sale.txHash})` },
        )
        .setThumbnail(`${IPFS_BASE}/${tokenId}.png`)
        .setFooter({ text: `Sale Date: ${new Date(sale.timestamp * 1000).toLocaleString()}` });

    return embed;
};

const postSale = async (sale, client) => {
    if (!sale.priceWei || sale.priceWei === '0') return;

    await deliverSale({
        key: `indexer-${sale.txHash}-${sale.id}`,
        timestamp: sale.timestamp,
        client,
        buildMessage: async () => ({ embeds: [await buildEmbed(sale)] }),
    });
};

module.exports = { fetchNewSales, postSale };
