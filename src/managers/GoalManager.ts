import { BaseManager } from './BaseManager';
import { DonateXAPIError } from '../rest/DonateXAPIError';
import { Goal } from '../types';

export class GoalManager extends BaseManager {

    /** Returns null if there is no active goal. */
    async fetchCurrent(): Promise<Goal | null> {
        try {
            return await this.client.rest.get<Goal>('/v1/goals/current');
        } catch (err) {
            if (err instanceof DonateXAPIError && err.status === 404) return null;
            throw err;
        }
    }
}
