import { Client } from '../client/Client';
import { Base } from './Base';
import { DonatophoneStatus, IDonatophone } from '../types';

/**
 * A snapshot of the Donatophone timer. Methods return a new snapshot and leave this one unchanged.
 */
export class Donatophone extends Base implements IDonatophone {
    public title: string;
    public status: DonatophoneStatus;
    public isTimerPaused: boolean;
    public donationsEnabled: boolean;
    public currentRunStartedAtUtc: string | null;
    public initialDurationMilliseconds: number;
    public remainingMilliseconds: number;
    public stateUpdatedAtUtc: string;
    public countdownRate: number;
    public stateRevision: number;
    public timeAdjustmentMilliseconds: number | null;
    public availableTimeExtensionMilliseconds: number | null;
    public isTimeExtensionLimitReached: boolean;
    public effectivePricePerMinute: number;
    public priceMultiplier: number;
    public minutePriceRub: number;
    public totalAddedMillisecondsCurrentRun: number;
    public totalCollectedAmountCurrentRun: number;

    constructor(client: Client, data: IDonatophone) {
        super(client, data);
        this.title = data.title;
        this.status = data.status;
        this.isTimerPaused = data.isTimerPaused;
        this.donationsEnabled = data.donationsEnabled;
        this.currentRunStartedAtUtc = data.currentRunStartedAtUtc;
        this.initialDurationMilliseconds = data.initialDurationMilliseconds;
        this.remainingMilliseconds = data.remainingMilliseconds;
        this.stateUpdatedAtUtc = data.stateUpdatedAtUtc;
        this.countdownRate = data.countdownRate;
        this.stateRevision = data.stateRevision;
        this.timeAdjustmentMilliseconds = data.timeAdjustmentMilliseconds;
        this.availableTimeExtensionMilliseconds = data.availableTimeExtensionMilliseconds;
        this.isTimeExtensionLimitReached = data.isTimeExtensionLimitReached;
        this.effectivePricePerMinute = data.effectivePricePerMinute;
        this.priceMultiplier = data.priceMultiplier;
        this.minutePriceRub = data.minutePriceRub;
        this.totalAddedMillisecondsCurrentRun = data.totalAddedMillisecondsCurrentRun;
        this.totalCollectedAmountCurrentRun = data.totalCollectedAmountCurrentRun;
    }

    public async setInitialTime(milliseconds: number): Promise<Donatophone> {
        return await this.client.donatophone.setInitialTime(this.id, milliseconds);
    }

    public async start(): Promise<Donatophone> {
        return await this.client.donatophone.start(this.id);
    }

    public async pause(): Promise<Donatophone> {
        return await this.client.donatophone.pause(this.id);
    }

    public async resume(): Promise<Donatophone> {
        return await this.client.donatophone.resume(this.id);
    }

    public async stop(): Promise<Donatophone> {
        return await this.client.donatophone.stop(this.id);
    }

    public async setDonationsEnabled(enabled: boolean): Promise<Donatophone> {
        return await this.client.donatophone.setDonationsEnabled(this.id, enabled);
    }

    /**
     * Adds time to the current run, or takes it away if `deltaSeconds` is negative.
     * @param allowFinish Pass true only if the subtraction is meant to end the run.
     */
    public async adjustTime(deltaSeconds: number, allowFinish = false): Promise<Donatophone> {
        if (!this.currentRunStartedAtUtc) {
            throw new Error('[DonateX API] Cannot adjust time: the Donatophone is not running.');
        }

        return await this.client.donatophone.adjustTime(this.id, {
            deltaSeconds,
            expectedRunStartedAtUtc: this.currentRunStartedAtUtc,
            allowFinish
        });
    }
}
