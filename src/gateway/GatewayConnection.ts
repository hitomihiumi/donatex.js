import { HubConnectionBuilder, HubConnectionState, LogLevel, HubConnection } from '@microsoft/signalr';
import { EventEmitter } from 'events';
import { RawDonationData } from '../structures/Donation';
import { DonatophoneTimeAdded, Goal, IDonatophone, RouletteSpin } from '../types';

export interface GatewayOptions {
    /**
     * Whether the connection switches on the "live" status on the donation page.
     * True by default. Events are delivered either way.
     */
    affectsOnline?: boolean;
}

/** Event groups that the hub sends only after an explicit subscription. */
export type GatewayTopic = 'Donatophone' | 'Roulette';

export declare interface GatewayConnection {
    on(event: 'ready', listener: () => void): this;
    on(event: 'reconnected', listener: () => void): this;
    on(event: 'error', listener: (error: Error) => void): this;
    on(event: 'disconnected', listener: (error?: Error) => void): this;
    on(event: 'DonationCreated', listener: (donationData: RawDonationData) => void): this;
    on(event: 'DonationRerun', listener: (donationData: RawDonationData) => void): this;
    on(event: 'GoalUpdated', listener: (goal: Goal | null) => void): this;
    on(event: 'DonatophoneStateChanged', listener: (state: IDonatophone) => void): this;
    on(event: 'DonatophoneTimeAdded', listener: (data: DonatophoneTimeAdded) => void): this;
    on(event: 'RouletteSpinCompleted', listener: (spin: RouletteSpin) => void): this;
}

const HUB_URL = 'https://donatex.gg/api/public-donations-hub';

const HUB_EVENTS = [
    'DonationCreated',
    'DonationRerun',
    'GoalUpdated',
    'DonatophoneStateChanged',
    'DonatophoneTimeAdded',
    'RouletteSpinCompleted'
] as const;

export class GatewayConnection extends EventEmitter {
    private connection: HubConnection | null = null;
    private readonly options: GatewayOptions;
    private readonly topics = new Set<GatewayTopic>();

    constructor(options: GatewayOptions = {}) {
        super();
        this.options = options;
    }

    public async connect(token: string): Promise<void> {
        const url = this.options.affectsOnline === false ? `${HUB_URL}?affectsOnline=false` : HUB_URL;

        const connection = new HubConnectionBuilder()
            .withUrl(url, { accessTokenFactory: () => token })
            .withAutomaticReconnect()
            .configureLogging(LogLevel.Warning)
            .build();

        this.connection = connection;

        for (const event of HUB_EVENTS) {
            // The handler must not return a value: SignalR would treat it as a result for the server
            connection.on(event, (data: unknown) => {
                this.emit(event, data);
            });
        }

        connection.onclose((error) => this.handleClose(connection, error));

        connection.onreconnected(async () => {
            try {
                await this.restoreTopics(connection);
            } catch (error) {
                this.emit('error', error as Error);
            }
            this.emit('reconnected');
        });

        try {
            await connection.start();
            await this.restoreTopics(connection);
        } catch (error) {
            this.connection = null;
            await connection.stop();
            this.emit('error', error as Error);
            throw error;
        }

        this.emit('ready');
    }

    public async disconnect(): Promise<void> {
        const connection = this.connection;
        if (connection) {
            await connection.stop();
            this.handleClose(connection);
        }
    }

    /**
     * Subscribes to an event group. The subscription is restored after reconnects;
     * if there is no connection yet, it is made as soon as there is one.
     */
    public async subscribe(topic: GatewayTopic): Promise<void> {
        this.topics.add(topic);

        if (this.connection?.state === HubConnectionState.Connected) {
            try {
                await this.connection.invoke(`SubscribeTo${topic}`);
            } catch (error) {
                this.topics.delete(topic);
                throw error;
            }
        }
    }

    public async unsubscribe(topic: GatewayTopic): Promise<void> {
        this.topics.delete(topic);

        if (this.connection?.state === HubConnectionState.Connected) {
            await this.connection.invoke(`UnsubscribeFrom${topic}`);
        }
    }

    private async restoreTopics(connection: HubConnection): Promise<void> {
        for (const topic of this.topics) {
            await connection.invoke(`SubscribeTo${topic}`);
        }
    }

    private handleClose(connection: HubConnection, error?: Error): void {
        if (this.connection !== connection) return;
        this.connection = null;
        this.emit('disconnected', error);
    }
}
