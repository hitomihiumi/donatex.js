import { EventEmitter } from 'events';
import { REST } from '../rest/REST';
import { GatewayConnection, GatewayOptions } from '../gateway/GatewayConnection';
import { DonationManager } from '../managers/DonationManager';
import { ProfileManager } from '../managers/ProfileManager';
import { MusicManager } from '../managers/MusicManager';
import { WebhookManager } from '../managers/WebhookManager';
import { GoalManager } from '../managers/GoalManager';
import { DonatophoneManager } from '../managers/DonatophoneManager';
import { RouletteManager } from '../managers/RouletteManager';
import { StreamManager } from '../managers/StreamManager';
import { AICharacterManager } from '../managers/AICharacterManager';
import { Donation } from '../structures/Donation';
import { Donatophone } from '../structures/Donatophone';
import { Profile } from '../structures/Profile';
import { DonatophoneTimeAdded, Goal, RouletteSpin } from '../types';

export interface ClientOptions extends GatewayOptions {}

export declare interface Client {
    on(event: 'ready', listener: () => void): this;
    on(event: 'reconnected', listener: () => void): this;
    on(event: 'DonationCreated', listener: (donation: Donation) => void): this;
    on(event: 'DonationRerun', listener: (donation: Donation) => void): this;
    on(event: 'GoalUpdated', listener: (goal: Goal | null) => void): this;
    on(event: 'DonatophoneStateChanged', listener: (donatophone: Donatophone) => void): this;
    on(event: 'DonatophoneTimeAdded', listener: (data: DonatophoneTimeAdded) => void): this;
    on(event: 'RouletteSpinCompleted', listener: (spin: RouletteSpin) => void): this;
    on(event: 'error', listener: (error: Error) => void): this;
    on(event: 'disconnected', listener: (error?: Error) => void): this;
}

export class Client extends EventEmitter {
    public readonly rest: REST;
    public readonly ws: GatewayConnection;

    public readonly donations: DonationManager;
    public readonly profiles: ProfileManager;
    public readonly music: MusicManager;
    public readonly webhooks: WebhookManager;
    public readonly goals: GoalManager;
    public readonly donatophone: DonatophoneManager;
    public readonly roulettes: RouletteManager;
    public readonly stream: StreamManager;
    public readonly aiCharacters: AICharacterManager;

    public user: Profile | null = null;

    private token!: string | null;

    constructor(options: ClientOptions = {}) {
        super();

        Object.defineProperty(this, 'token', {
            writable: true,
            enumerable: false,
            configurable: true,
            value: null
        });

        this.rest = new REST();
        this.ws = new GatewayConnection(options);

        this.donations = new DonationManager(this);
        this.profiles = new ProfileManager(this);
        this.music = new MusicManager(this);
        this.webhooks = new WebhookManager(this);
        this.goals = new GoalManager(this);
        this.donatophone = new DonatophoneManager(this);
        this.roulettes = new RouletteManager(this);
        this.stream = new StreamManager(this);
        this.aiCharacters = new AICharacterManager(this);

        this.ws.on('ready', () => this.emit('ready'));
        this.ws.on('error', (err: Error) => this.emit('error', err));
        this.ws.on('reconnected', () => this.emit('reconnected'));
        this.ws.on('disconnected', (err?: Error) => this.emit('disconnected', err));

        this.ws.on('DonationCreated', (rawData) => this.emit('DonationCreated', new Donation(this, rawData)));
        this.ws.on('DonationRerun', (rawData) => this.emit('DonationRerun', new Donation(this, rawData)));
        this.ws.on('GoalUpdated', (goal) => this.emit('GoalUpdated', goal));
        this.ws.on('DonatophoneStateChanged', (state) => this.emit('DonatophoneStateChanged', new Donatophone(this, state)));
        this.ws.on('DonatophoneTimeAdded', (data) => this.emit('DonatophoneTimeAdded', data));
        this.ws.on('RouletteSpinCompleted', (spin) => this.emit('RouletteSpinCompleted', spin));
    }

    public async login(token: string): Promise<string> {
        this.token = token;
        this.rest.setToken(token);

        try {
            this.user = await this.profiles.fetch();

            await this.ws.connect(token);

            return this.token;
        } catch (err) {
            throw new Error(`[DonateX Client] Failed to login: ${err}`, { cause: err });
        }
    }

    public async destroy(): Promise<void> {
        await this.ws.disconnect();
        this.token = null;
        this.user = null;
    }
}