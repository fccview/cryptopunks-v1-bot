const axios = require('axios');
const { opensea_api_key, collection_slug } = require('../config.json');

const OPENSEA_API_BASE = 'https://api.opensea.io/api/v2';

const getCollectionSlug = () => {
    if (!collection_slug) throw new Error('collection_slug is missing from config.json');
    return encodeURIComponent(collection_slug);
};

const openseaGet = async (path, params = {}) => {
    const { data } = await axios.get(`${OPENSEA_API_BASE}${path}`, {
        headers: { 'X-API-KEY': opensea_api_key },
        params,
        timeout: 15000,
    });
    return data;
};

const fetchCollectionEvents = (params) => openseaGet(`/events/collection/${getCollectionSlug()}`, params);
const fetchCollectionStats = () => openseaGet(`/collections/${getCollectionSlug()}/stats`);
const fetchBestListings = (params) => openseaGet(`/listings/collection/${getCollectionSlug()}/best`, params);

module.exports = { fetchCollectionEvents, fetchCollectionStats, fetchBestListings };
