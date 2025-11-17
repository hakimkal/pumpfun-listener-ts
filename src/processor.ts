import {createClient, RedisClientType} from 'redis';
import {Token, Config, Event} from "./models";


class Processor {
    private config: Config;
    private redisClient: RedisClientType;

    constructor(config: Config) {
        this.config = config;
        this.redisClient = createClient({
            url: config.database.redisUrl,
        });

        // Connect to Redis
        this.redisClient.connect().catch(console.error);
    }

    async processTokenDiscovered(token: Token): Promise<void> {
        console.log(
            `New token discovered: ${token.symbol || 'UNKNOWN'} (${token.mintAddress}) from ${token.source}`
        );

        // Publish event
        await this.publishEvent({
            type: 'TokenDiscovered',
            data: token,
        });
    }


    private async publishEvent(event: Event): Promise<void> {
        try {
            const eventJson = JSON.stringify(event);
            await this.redisClient.publish('events', eventJson);
        } catch (error) {
            console.error('Error publishing event:', error);
            throw error;
        }
    }

    async disconnect(): Promise<void> {
        await this.redisClient.quit();
    }
}

export {Processor, Token, Event, Config};