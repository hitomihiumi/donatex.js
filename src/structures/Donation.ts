import { Client } from '../client/Client';
import { Base } from './Base';
import { IDonation, Currency, RerunDonationResponse, SkipDonationResponse } from '../types';

/** Donation object exactly as the API sends it. */
export type RawDonationData = Omit<IDonation, 'timestamp' | 'withAiResponse'> & {
    timestamp: string;
    withAIResponse: boolean;
};

export class Donation extends Base implements IDonation {
    public username: string;
    public message: string;
    public currency: Currency;
    public amount: number;
    public amountInRub: number;
    public timestamp: Date;
    public isTest: boolean;
    public isPotentiallyUnsafe: boolean;
    public isFeePaidByUser: boolean;
    public voiceFilePath: string | null;
    public paidVoice: string;
    public withAiResponse: boolean;
    public aiCharacterId: string | null;
    public aiResponse: string | null;
    public aiResponseVoiceFilePath: string | null;
    public musicLink: string;
    public wasShown: boolean;
    public voiceMessagePath: string | null;
    public voiceMessageDurationMs: number | null;
    public videoMessagePath: string | null;
    public videoMessagePosterPath: string | null;
    public videoMessageDurationMs: number | null;

    constructor(client: Client, data: RawDonationData) {
        super(client, data);
        this.username = data.username;
        this.message = data.message;
        this.currency = data.currency;
        this.amount = data.amount;
        this.amountInRub = data.amountInRub;
        this.timestamp = new Date(data.timestamp);
        this.isTest = data.isTest;
        this.isPotentiallyUnsafe = data.isPotentiallyUnsafe;
        this.isFeePaidByUser = data.isFeePaidByUser;
        this.voiceFilePath = data.voiceFilePath;
        this.paidVoice = data.paidVoice;
        this.withAiResponse = data.withAIResponse;
        this.aiCharacterId = data.aiCharacterId;
        this.aiResponse = data.aiResponse;
        this.aiResponseVoiceFilePath = data.aiResponseVoiceFilePath;
        this.musicLink = data.musicLink;
        this.wasShown = data.wasShown;
        this.voiceMessagePath = data.voiceMessagePath;
        this.voiceMessageDurationMs = data.voiceMessageDurationMs;
        this.videoMessagePath = data.videoMessagePath;
        this.videoMessagePosterPath = data.videoMessagePosterPath;
        this.videoMessageDurationMs = data.videoMessageDurationMs;
    }

    public async skip(): Promise<void | SkipDonationResponse> {
        return await this.client.donations.skip(this.id);
    }

    public async rerun(): Promise<RerunDonationResponse> {
        return await this.client.donations.rerun(this.id);
    }
}
