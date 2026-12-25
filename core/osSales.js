const Discord = require('discord.js');
const ethers = require('ethers');
const { fetchCollectionEvents } = require('./opensea');
const { getSalesAfter, deliverSale } = require('./salesDelivery');
const { alchemy_api_key } = require('../config.json');

const PAGE_SIZE = 200;

const fetchSalesLogs = async () => {
    const after = getSalesAfter();
    const events = [];
    let next;
    do {
        const data = await fetchCollectionEvents({
            after,
            event_type: 'sale',
            limit: PAGE_SIZE,
            ...(next && { next }),
        });
        events.push(...(data.asset_events || []));
        next = data.next;
    } while (next);
    return events
        .filter((event) => event.seller !== event.buyer)
        .sort((a, b) => a.event_timestamp - b.event_timestamp);
};

const buildMessage = async (event) => {
    const {
        nft: {
            identifier,
            name: nftName,
            opensea_url,
            display_image_url
        },
        closing_date,
        buyer,
        seller,
        payment: { quantity, symbol, decimals = 18 },
        transaction
    } = event;

    const name = nftName || `V1 PUNK #${identifier}`;
    const price = (parseInt(quantity, 10) / 10 ** decimals).toFixed(4);
    const transactionHash = transaction;
    const to = buyer;
    const url = opensea_url;

    const buyerEns = await getEnsName(buyer);
    const buyerDisplay = buyerEns || `${to.slice(0, 4)}...${to.slice(-4)}`;
    const sellerEns = await getEnsName(seller);
    const sellerDisplay = sellerEns || `${seller.slice(0, 4)}...${seller.slice(-4)}`;

    const embed = new Discord.MessageEmbed()
        .setColor('#0099ff')
        .setTitle(`${name} was just sold for ${price}${symbol}`)
        .addFields(
            { name: 'Buyer', value: buyerDisplay, inline: true },
            { name: 'Seller', value: sellerDisplay, inline: true },
            { name: 'Sale', value: `[Check on OpenSea](${url})` },
            { name: 'Transaction', value: `[View on Etherscan](https://etherscan.io/tx/${transactionHash})` },
        )
        .setFooter({ text: `Sale Date: ${new Date(closing_date * 1000).toLocaleString()}` });

    if (display_image_url) embed.setThumbnail(display_image_url);

    const tweetText = encodeURIComponent(`${name} was just sold for ${price} ${symbol}! ${url}`);
    const row = new Discord.MessageActionRow()
        .addComponents(
            new Discord.MessageButton()
                .setLabel('Tweet this sale 🐦')
                .setStyle('LINK')
                .setURL(`https://twitter.com/intent/tweet?text=${tweetText}`)
        );

    return { embeds: [embed], components: [row] };
};

const processSaleLog = async (event, client) => {
    await deliverSale({
        key: `opensea-${event.transaction}-${event.nft.identifier}`,
        timestamp: event.event_timestamp,
        client,
        buildMessage: () => buildMessage(event),
    });
};

const getEnsName = async (address) => {
    try {
        const rpcUrl = alchemy_api_key
            ? `https://eth-mainnet.g.alchemy.com/v2/${alchemy_api_key}`
            : 'https://eth.llamarpc.com';
        const provider = new ethers.providers.JsonRpcProvider(rpcUrl, { chainId: 1, name: 'mainnet' });
        const ensName = await provider.lookupAddress(address);
        return ensName || null;
    } catch (error) {
        console.error('Error fetching ENS name:', error);
        return null;
    }
};

module.exports = { fetchSalesLogs, processSaleLog };