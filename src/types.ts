export interface IProfile {
    id: string;
    username: string;
    avatarUrl?: string;
}

export interface IDonation {
    id: string;
    username: string;
    message: string;
    withAiResponse: boolean;
    /** ID of the AI character that answers the donation, or null if none was recorded. */
    aiCharacterId: string | null;
    currency: Currency;
    amount: number;
    amountInRub: number;
    timestamp: Date;
    wasShown: boolean;
    isTest: boolean;
    isPotentiallyUnsafe: boolean;
    isFeePaidByUser: boolean;
    /** URL of the text-to-speech recording, or null if it was not generated. */
    voiceFilePath: string | null;
    paidVoice: string;
    aiResponse: string | null;
    aiResponseVoiceFilePath: string | null;
    /** Empty string if no music was ordered. */
    musicLink: string;
    /** URL of the voice message recorded by the donor. */
    voiceMessagePath: string | null;
    voiceMessageDurationMs: number | null;
    /** URL of the round video message (MP4). Null while it is hidden by moderation. */
    videoMessagePath: string | null;
    videoMessagePosterPath: string | null;
    videoMessageDurationMs: number | null;
}

export enum Currency {
    USD = 'USD',
    EUR = 'EUR',
    KZT = 'KZT',
    RUB = 'RUB',
}

export type Period =
    | 'Day'
    | 'Week'
    | 'Month'
    | 'AllTime'
    | 'CurrentStream'
    | 'Last24Hours'
    | 'Last7Days'
    | 'Last30Days'
    | 'CurrentYear'
    | 'Last365Days';

export type SortOrder = 'NewestFirst' | 'OldestFirst';

export interface BaseMusic {
    hasTrack: boolean;
    widgetId: string | null;
    donationId: string | null;
    musicLink: string | null;
}

export interface CurrentMusic extends BaseMusic {
    isPlaying: boolean;
    widgetConnected: boolean;
    isPaused: boolean;
}

export interface SkipMusicResponse extends BaseMusic {
    skipped: boolean;
    markedAsPlayed?: boolean;
}

export interface SkipDonationResponse {
    skipped: boolean;
    skippedDonationId: string | null;
}

export interface SkipAllDonationsResponse {
    skippedCount: number;
    skippedDonationIds: string[];
}

export interface RerunDonationResponse {
    donationId: string;
    /** True if the donation had been skipped and that mark was removed. */
    unskipped: boolean;
}

export interface Goal {
    id: string;
    name: string;
    currentAmount: number;
    goalAmount: number;
    /** Always RUB. */
    currency: string;
    /** May exceed 100. */
    progressPercent: number;
    isCompleted: boolean;
}

export interface TopDonator {
    rank: number;
    username: string;
    totalAmountInRub: number;
    /** Always RUB. */
    currency: string;
    /** ISO 8601, UTC. */
    lastDonationDate: string;
}

export interface AICharacter {
    id: string;
    name: string;
    /** Null if the streamer hides prompts. */
    prompt: string | null;
    /** Null if it is not set or the streamer hides prompts. */
    systemPrompt: string | null;
    avatarUrl: string | null;
    color: string;
}

export interface StreamStatus {
    /** Resulting status on the donation page, DonateX widgets included. */
    isOnline: boolean;
    /** ISO 8601, UTC. Null after the status was switched off. */
    expiresAt: string | null;
}

export interface Roulette {
    id: string;
    name: string;
    /** `Accumulate` sums donations up, `Single` counts each donation separately. */
    conditionMode: 'Accumulate' | 'Single';
    /** Current price of one spin, RUB. */
    currentThreshold: number;
    /** Accumulated amount, RUB. */
    collectionAmount: number;
    maxSpins: number;
}

export interface RouletteList {
    enabled: boolean;
    activeRouletteId: string | null;
    items: Roulette[];
}

export interface RouletteWinner {
    /** Null if the item was deleted from the roulette. */
    itemId: string | null;
    name: string;
    rarity: string;
}

export interface RouletteSpin {
    spinId: string;
    rouletteId: string;
    donationId: string;
    sequence: number;
    /** ISO 8601, UTC. */
    completedAt: string;
    winner: RouletteWinner;
}

export type DonatophoneStatus = 'Draft' | 'Running' | 'Finished';

export interface IDonatophone {
    id: string;
    title: string;
    status: DonatophoneStatus;
    isTimerPaused: boolean;
    donationsEnabled: boolean;
    /** Kept as the original string: `adjust-time` needs it without rounding. */
    currentRunStartedAtUtc: string | null;
    initialDurationMilliseconds: number;
    /** Time left at the moment of `stateUpdatedAtUtc`. */
    remainingMilliseconds: number;
    stateUpdatedAtUtc: string;
    /** Countdown speed; 0 means the countdown is frozen. */
    countdownRate: number;
    /** Grows with every change of the same Donatophone; gaps are possible. */
    stateRevision: number;
    timeAdjustmentMilliseconds: number | null;
    /** Null if the time limit is disabled. */
    availableTimeExtensionMilliseconds: number | null;
    isTimeExtensionLimitReached: boolean;
    effectivePricePerMinute: number;
    priceMultiplier: number;
    minutePriceRub: number;
    totalAddedMillisecondsCurrentRun: number;
    totalCollectedAmountCurrentRun: number;
}

export interface DonatophoneTimeAdded {
    donatophoneId: string;
    donationId: string;
    runStartedAtUtc: string;
    addedMilliseconds: number;
}

export type WebhookEventType =
    | 'DonationCreated'
    | 'RouletteSpinCompleted'
    | 'DonatophoneStateChanged'
    | 'DonatophoneTimeAdded';

export interface Webhook {
    id: string;
    url: string;
    clientId: string | null;
    eventType: WebhookEventType;
    isActive: boolean;
    failureCount: number;
}

export interface CreateWebhookResponse extends Webhook {}
