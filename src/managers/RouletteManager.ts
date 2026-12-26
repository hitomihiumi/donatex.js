import { BaseManager } from './BaseManager';
import { RouletteList, RouletteSpin } from '../types';

export interface FetchRouletteSpinsOptions {
    skip?: number;
    /** From 1 to 100, 20 by default. */
    take?: number;
    rouletteId?: string;
    donationId?: string;
    /** Only spins completed at this moment or later. Strings must be ISO 8601. */
    completedSince?: Date | string;
}

export class RouletteManager extends BaseManager {

    async fetch(): Promise<RouletteList> {
        return await this.client.rest.get<RouletteList>('/v1/roulettes');
    }

    async fetchSpins(options: FetchRouletteSpinsOptions = {}): Promise<RouletteSpin[]> {
        const data = await this.client.rest.get<{ items: RouletteSpin[] }>('/v1/roulettes/spins', options);
        return data.items;
    }

    async fetchSpin(spinId: string): Promise<RouletteSpin> {
        return await this.client.rest.get<RouletteSpin>(`/v1/roulettes/spins/${spinId}`);
    }

    /** Starts receiving `RouletteSpinCompleted`. Restored after reconnects. */
    async subscribe(): Promise<void> {
        await this.client.ws.subscribe('Roulette');
    }

    async unsubscribe(): Promise<void> {
        await this.client.ws.unsubscribe('Roulette');
    }
}
