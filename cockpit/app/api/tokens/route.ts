import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let tokenCache: { data: any; timestamp: number } | null = null;
const CACHE_DURATION_MS = 30 * 1000; // 30s cache

const API_KEY = process.env.FREECRYPTO_API_KEY || '';
const DEFAULT_SYMBOLS = 'BTC+ETH+SOL+DOGE+PEPE+BONK+JUP';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    // Next.js URLSearchParams converts '+' to ' '. We need to convert it back for the external API.
    const rawSymbols = searchParams.get('symbols') || DEFAULT_SYMBOLS;
    const symbols = rawSymbols.replace(/\s+/g, '+');

    if (tokenCache && Date.now() - tokenCache.timestamp < CACHE_DURATION_MS) {
        return NextResponse.json({ data: tokenCache.data, cached: true });
    }

    try {
        // Fetch live price data from FreeCryptoAPI
        const res = await fetch(`https://api.freecryptoapi.com/v1/getData?symbol=${symbols}`, {
            headers: { Authorization: `Bearer ${API_KEY}` }
        });
        const data = await res.json();

        if (data.status !== 'success' || !Array.isArray(data.symbols)) {
            console.error("FreeCryptoAPI error:", data);
            return NextResponse.json({ error: 'Failed to fetch token data', detail: data }, { status: 500 });
        }

        const nameMap: Record<string, string> = {
            BTC: "Bitcoin", ETH: "Ethereum", SOL: "Solana", DOGE: "Dogecoin",
            PEPE: "Pepe", BONK: "Bonk", JUP: "Jupiter", WIF: "dogwifhat",
            SHIB: "Shiba Inu", FLOKI: "Floki", ADA: "Cardano", XRP: "XRP",
            AVAX: "Avalanche", MATIC: "Polygon", LINK: "Chainlink", DOT: "Polkadot",
            NEAR: "NEAR", ARB: "Arbitrum", OP: "Optimism", SUI: "Sui",
        };

        const imgMap: Record<string, string> = {
            BTC: "https://assets.coingecko.com/coins/images/1/standard/bitcoin.png",
            ETH: "https://assets.coingecko.com/coins/images/279/standard/ethereum.png",
            SOL: "https://assets.coingecko.com/coins/images/4128/standard/solana.png",
            DOGE: "https://assets.coingecko.com/coins/images/5/standard/dogecoin.png",
            PEPE: "https://assets.coingecko.com/coins/images/29850/standard/pepe-token.jpeg",
            BONK: "https://assets.coingecko.com/coins/images/28600/standard/bonk.jpg",
            JUP: "https://assets.coingecko.com/coins/images/34188/standard/jup.png",
            WIF: "https://assets.coingecko.com/coins/images/33566/standard/dogwifhat.jpg",
            SHIB: "https://assets.coingecko.com/coins/images/11939/standard/shiba.png",
            FLOKI: "https://assets.coingecko.com/coins/images/16746/standard/FLOKI.png",
            ADA: "https://assets.coingecko.com/coins/images/975/standard/cardano.png",
            XRP: "https://assets.coingecko.com/coins/images/44/standard/xrp-symbol-white-128.png",
        };

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const tokens = data.symbols.map((coin: any) => {
            const price = parseFloat(coin.last);
            const change = parseFloat(coin.daily_change_percentage);
            return {
                id: coin.symbol.toLowerCase(),
                symbol: coin.symbol,
                name: nameMap[coin.symbol] || coin.symbol,
                image: imgMap[coin.symbol] || '',
                current_price: price,
                price_change_24h: change,
                high_24h: parseFloat(coin.highest),
                low_24h: parseFloat(coin.lowest),
                source: coin.source_exchange,
            };
        });

        tokenCache = { data: tokens, timestamp: Date.now() };
        return NextResponse.json({ data: tokens });
    } catch (error) {
        console.error('Error fetching tokens:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
