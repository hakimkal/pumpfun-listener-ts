import {
    Connection,
    PublicKey,
    ParsedTransactionWithMeta,
    ParsedInstruction,
} from '@solana/web3.js';
import { getMint } from '@solana/spl-token';
import {fetchTokenMetadata} from "./token_helper";
import {Token} from "../models";


export default  class PumpFunListener {
    private connection: Connection;
    private pumpFunProgramId: PublicKey;
    private processor: any;

    constructor(rpcUrl: string, wsUrl: string, pumpFunProgram: string) {
        this.connection = new Connection(rpcUrl, {
            commitment: 'confirmed',
            wsEndpoint: wsUrl,
        });
        this.pumpFunProgramId = new PublicKey(pumpFunProgram);
    }

    async start() {
        console.log('Starting Pump.fun listener');

        while (true) {
            try {
                await this.listen();
            } catch (error) {
                console.error('Pump.fun listener error:', error);
                await new Promise(resolve => setTimeout(resolve, 10000));
            }
        }
    }
    private async listen() {
        while (true) {
            try {
                console.log("Attempting subscription...");

                const subscriptionId = await this.connection.onLogs(
                    this.pumpFunProgramId,
                    async (logs, ctx) => {
                        try {
                            await this.processLog(logs);
                        } catch (err) {
                            console.error("Error processing log:", err);
                        }
                    },
                    "confirmed"
                );

                console.log("Subscribed with ID:", subscriptionId);

                // Keep the listener alive forever
                await new Promise(() => {});

            } catch (err: any) {
                const msg = err?.message ?? String(err);
                console.error("Subscription failed:", msg);

                if (msg.includes("429") || msg.includes("rate")) {
                    console.warn("Rate limited. Retrying in 45 seconds...");
                    await this.sleep(45000);
                    continue;
                }

                console.warn("Unexpected error. Retrying in 10 seconds...");
                await this.sleep(10000);
            }
        }
    }



    private sleep(ms: number) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }


    private async processLog(logs: any) {
        const logMessages = logs.logs;

        // Check if transaction succeeded
        const isSuccess = logMessages.some((l: string) => l.includes('success'));
        if (!isSuccess) return;

        // Detect buy/sell
        const isBuy = logMessages.some((l: string) => l.includes('Instruction: Buy'));
        const isSell = logMessages.some((l: string) => l.includes('Instruction: Sell'));

        if (isBuy) console.log('Detected Pump.fun Buy:', logs.signature);
        if (isSell) console.log('Detected Pump.fun Sell:', logs.signature);

        // Detect token creation
        const isCreate = logMessages.some((line: string) =>
            line.includes('InitializeMint') ||
            line.includes('CreateMetadataAccount') ||
            line.includes('Instruction: Create')
        );

        if (!isCreate) return;

        console.log('Detected new Pump.fun token:', logs);

        const token = await this.parsePumpFunCreation(logs.signature);
        if (token) {
            await this.processor.processTokenDiscovered(token);
        }
    }

    private async parsePumpFunCreation(signature: string): Promise<Token | null> {
        // Fetch transaction with retry
        let tx: ParsedTransactionWithMeta | null = null;

        for (let attempt = 0; attempt < 3; attempt++) {
            try {
                tx = await this.connection.getParsedTransaction(signature, {
                    commitment: 'confirmed',
                    maxSupportedTransactionVersion: 0,
                });
                if (tx) break;
            } catch (error) {
                console.warn(`Attempt ${attempt + 1} failed:`, error);
                await new Promise(resolve => setTimeout(resolve, 200));
            }
        }

        if (!tx) return null;

        // Extract mint address from instructions
        let mintAddress: PublicKey | null = null;

        for (const instruction of tx.transaction.message.instructions) {
            const parsed = instruction as ParsedInstruction;

            if (
                parsed.program === 'spl-associated-token-account' &&
                parsed.programId.toString() === 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL'
            ) {
                const info = (parsed as any).parsed?.info;
                if (info?.mint) {
                    mintAddress = new PublicKey(info.mint);
                    break;
                }
            }
        }

        if (!mintAddress) return null;

        // Skip system accounts
        if (mintAddress.toString() === 'So11111111111111111111111111111111111111112') {
            return null;
        }

        // Get mint creation timestamp
        let createdAt = new Date();
        try {
            const signatures = await this.connection.getSignaturesForAddress(mintAddress, {
                limit: 1000,
            });

            if (signatures.length > 0) {
                const firstSig = signatures[signatures.length - 1];
                const firstTx = await this.connection.getParsedTransaction(firstSig.signature, {
                    maxSupportedTransactionVersion: 0,
                });

                if (firstTx?.blockTime) {
                    createdAt = new Date(firstTx.blockTime * 1000);
                }
            }
        } catch (error) {
            console.warn('Failed to get creation time:', error);
        }

        // Fetch mint info
        const mintInfo = await getMint(this.connection, mintAddress);

        // Fetch token metadata
        const metadata = await fetchTokenMetadata("pumpfun",mintAddress.toString(),"solana");

        return {
            mintAddress: mintAddress.toString(),
            createdAt,
            discoveredAt: new Date(),
            source: 'pumpfun',
            name: metadata?.name,
            symbol: metadata?.symbol,
            decimals: mintInfo.decimals,
            totalSupply: mintInfo.supply.toString(),
            mintAuthorityDisabled: mintInfo.mintAuthority === null,
            freezeAuthorityDisabled: mintInfo.freezeAuthority === null,

        };
    }

}




