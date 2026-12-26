import { BaseManager } from './BaseManager';
import { Donation, RawDonationData } from '../structures/Donation';
import {
    Period,
    RerunDonationResponse,
    SkipAllDonationsResponse,
    SkipDonationResponse,
    SortOrder,
    TopDonator
} from '../types';

export interface FetchDonationsOptions {
    skip?: number;
    /** Page size, up to 100. */
    take: number;
    /** Search by username or message, up to 50 characters. */
    query?: string;
    hideTest?: boolean;
    /** Cannot be combined with `startDate` and `endDate`. */
    period?: Period;
    /** UTC date, YYYY-MM-DD. Requires `endDate`. */
    startDate?: string;
    /** UTC date, YYYY-MM-DD, inclusive. Requires `startDate`. */
    endDate?: string;
    sortOrder?: SortOrder;
}

export interface FetchTopDonatorsOptions {
    period: Period;
    /** From 1 to 100, 10 by default. */
    count?: number;
}

export interface TestDonationOptions {
    username: string;
    message?: string;
    amount: number;
    currency: string;
    withAIResponse?: boolean;
    /** ID of the active AI character that answers. */
    aiPresetId?: string;
    /** YouTube link. The music widget must be enabled. */
    musicLink?: string;
}

export class DonationManager extends BaseManager {

    async fetch(options: FetchDonationsOptions): Promise<Donation[]> {
        const data = await this.client.rest.get<RawDonationData[]>('/v1/donations', options);
        return data.map(d => new Donation(this.client, d));
    }

    async fetchTop(options: FetchTopDonatorsOptions): Promise<TopDonator[]> {
        return await this.client.rest.get<TopDonator[]>('/v1/top-donators', options);
    }

    async sendTest(data: TestDonationOptions): Promise<void> {
        await this.client.rest.post('/v1/test-donation', data);
    }

    async skip(id?: string): Promise<SkipDonationResponse | void> {
        if (id) {
            return await this.client.rest.post(`/v1/donations/${id}/skip`);
        }
        return await this.client.rest.post<SkipDonationResponse>('/v1/donations/skip-current');
    }

    /** Stops the current donation and clears the whole alert queue. */
    async skipAll(): Promise<SkipAllDonationsResponse> {
        return await this.client.rest.post<SkipAllDonationsResponse>('/v1/donations/skip-all');
    }

    /** Puts an already shown donation at the front of the alert queue. */
    async rerun(id: string): Promise<RerunDonationResponse> {
        return await this.client.rest.post<RerunDonationResponse>(`/v1/donations/${id}/rerun`);
    }
}
