"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
const web3_js_1 = require("@solana/web3.js");
dotenv_1.default.config();
async function main() {
    const connection = new web3_js_1.Connection(process.env.RPC_URL, { commitment: 'confirmed', wsEndpoint: process.env.WS_URL, });
    console.log('Connected to Solana');
    const pumpFunProgram = new web3_js_1.PublicKey(process.env.PUMP_FUN_PROGRAM);
    // Subscribe to logs
    const subscriptionId = connection.onLogs(pumpFunProgram, (logs) => {
        console.log('Received logs:', logs.signature);
    }, 'confirmed');
    console.log('Listening to Pump.fun...');
}
main().catch(console.error);
//# sourceMappingURL=index.js.map