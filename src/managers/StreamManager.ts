import { BaseManager } from './BaseManager';
import { StreamStatus } from '../types';

export interface SetStreamStatusOptions {
    isOnline: boolean;
    /** From 1 to 1440, 720 by default. */
    expiresInMinutes?: number;
}

export class StreamManager extends BaseManager {

    /**
     * Switches the "live" status on the donation page.
     * After the first call Gateway connections stop affecting the status until 30 days pass without calls.
     */
    async setStatus(options: SetStreamStatusOptions): Promise<StreamStatus> {
        return await this.client.rest.post<StreamStatus>('/v1/stream/status', options);
    }
}
