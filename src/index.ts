import dotenv from 'dotenv';
import PumpFunListener from "./listeners/pumfun";
import {Processor} from "./processor";

import {Config} from "./models";

dotenv.config();




async function main() {
    const config:Config = {
        database: {
            redisUrl: process.env.REDIS_URL! ,
        },
        network: {
            rpcUrl: process.env.RPC_URL! ,
            wssUrl: process.env.WS_URL! ,
        },
        programs: {
            pumpFun: process.env.PUMP_FUN_PROGRAM!,
        },
    };

    const processor = new Processor(config);
    const listener = new PumpFunListener(config.network.rpcUrl,config.network.wssUrl, config.programs.pumpFun);

    await listener.start();

    // Graceful shutdown
    process.on('SIGINT', async () => {
        console.log('Shutting down...');
        await processor.disconnect();
        process.exit(0);
    });
}
main().catch(console.error);
main().catch(console.error);