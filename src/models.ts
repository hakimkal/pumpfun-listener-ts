
interface Token {
    mintAddress: string;
    createdAt: Date;
    discoveredAt: Date;
    source: 'pumpfun' | 'raydium' | 'orca';
    name?: string;
    symbol?: string;
    decimals: number;
    totalSupply: string;
    mintAuthorityDisabled: boolean;
    freezeAuthorityDisabled: boolean;

}

interface Config {
    database: {
        redisUrl: string;
    };
    network: {
        rpcUrl: string;
        wssUrl: string;
    };
    programs: {
        pumpFun: string;
    };
}

type Event =
    | { type: 'TokenDiscovered'; data: Token }
    | { type: 'TokenGraduated'; data: { tokenAddress: string; pairAddress: string } };
export {Token,Config,Event};