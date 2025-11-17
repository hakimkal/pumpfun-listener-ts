interface TokenInfo {
    name: string;
    symbol: string;
}

async function fetchTokenMetadata(
    listener: string,
    mintAddress: string,
    chainId: string = 'solana'
): Promise<TokenInfo> {
    let name = 'Unknown';
    let symbol = 'UNK';

    try {
        // Fetch from DexScreener
        const dexUrl = `https://api.dexscreener.com/tokens/v1/${chainId}/${mintAddress}`;
        console.log(`Fetching dex url: ${dexUrl} for listener: ${listener}`);

        const response = await fetch(dexUrl);

        if (response.ok) {
            const text = await response.text();

            try {
                const json = JSON.parse(text);

                if (Array.isArray(json) && json.length > 0) {
                    const pair = json[0];

                    name = pair?.baseToken?.name || name;
                    symbol = pair?.baseToken?.symbol || symbol;
                }
            } catch (parseError) {
                console.error('Failed to parse DexScreener response:', parseError);
            }
        } else {
            console.warn(`DexScreener API returned status: ${response.status}`);
        }
    } catch (error) {
        console.error('Error fetching token metadata:', error);
    }

    console.log(`Token info: ${name} ${symbol}`);

    return {
        name,
        symbol,
    };
}

export { fetchTokenMetadata, TokenInfo };