import { Client } from '../client/Client';
import { Base } from './Base';
import { Webhook, WebhookEventType } from '../types';

export class WebhookSubscription extends Base implements Webhook {
    public url: string;
    public clientId: string | null;
    public eventType: WebhookEventType;
    public isActive: boolean;
    public failureCount: number;

    constructor(client: Client, data: Webhook) {
        super(client, data);
        this.url = data.url;
        this.clientId = data.clientId;
        this.eventType = data.eventType;
        this.isActive = data.isActive;
        this.failureCount = data.failureCount;
    }

    public async delete(): Promise<void> {
        await this.client.webhooks.delete(this.id);
        this.isActive = false;
    }

    public async activate(): Promise<void> {
        await this.client.webhooks.activate(this.id);
        this.isActive = true;
        this.failureCount = 0;
    }
}