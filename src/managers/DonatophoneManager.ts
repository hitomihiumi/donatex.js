import { BaseManager } from './BaseManager';
import { Donatophone } from '../structures/Donatophone';
import { DonateXAPIError } from '../rest/DonateXAPIError';
import { IDonatophone } from '../types';

export interface AdjustDonatophoneTimeOptions {
    /** Non-zero, from -8 639 999 to 8 639 999. */
    deltaSeconds: number;
    /** `currentRunStartedAtUtc` exactly as the API returned it. */
    expectedRunStartedAtUtc: string;
    /** Pass true only if the subtraction is meant to end the run. */
    allowFinish?: boolean;
}

export class DonatophoneManager extends BaseManager {

    /** Returns null if the streamer has not set up a Donatophone yet. */
    async fetchCurrent(): Promise<Donatophone | null> {
        try {
            const data = await this.client.rest.get<IDonatophone>('/v1/donatophones/current');
            return new Donatophone(this.client, data);
        } catch (err) {
            if (err instanceof DonateXAPIError && err.status === 404) return null;
            throw err;
        }
    }

    async setInitialTime(id: string, milliseconds: number): Promise<Donatophone> {
        return await this.command(id, 'initial-time', { milliseconds });
    }

    async start(id: string): Promise<Donatophone> {
        return await this.command(id, 'start');
    }

    async pause(id: string): Promise<Donatophone> {
        return await this.command(id, 'pause');
    }

    async resume(id: string): Promise<Donatophone> {
        return await this.command(id, 'resume');
    }

    async stop(id: string): Promise<Donatophone> {
        return await this.command(id, 'stop');
    }

    async setDonationsEnabled(id: string, enabled: boolean): Promise<Donatophone> {
        return await this.command(id, 'donations', { enabled });
    }

    /** After a network failure fetch the state before retrying, otherwise the time may change twice. */
    async adjustTime(id: string, options: AdjustDonatophoneTimeOptions): Promise<Donatophone> {
        return await this.command(id, 'adjust-time', options);
    }

    /** Starts receiving `DonatophoneStateChanged` and `DonatophoneTimeAdded`. Restored after reconnects. */
    async subscribe(): Promise<void> {
        await this.client.ws.subscribe('Donatophone');
    }

    async unsubscribe(): Promise<void> {
        await this.client.ws.unsubscribe('Donatophone');
    }

    private async command(id: string, action: string, body?: object): Promise<Donatophone> {
        const data = await this.client.rest.post<IDonatophone>(`/v1/donatophones/${id}/${action}`, body);
        return new Donatophone(this.client, data);
    }
}
