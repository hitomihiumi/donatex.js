import { RawDonationData } from './Donation';
import { DonatophoneTimeAdded, IDonatophone, RouletteSpin, WebhookEventType } from '../types';

interface WebhookDataMap {
    DonationCreated: RawDonationData;
    RouletteSpinCompleted: RouletteSpin;
    DonatophoneStateChanged: IDonatophone;
    DonatophoneTimeAdded: DonatophoneTimeAdded;
}

/** JSON body that DonateX sends to a webhook URL. Narrow it by `eventType`. */
export type WebhookPayload = {
    [E in WebhookEventType]: { eventType: E; data: WebhookDataMap[E]; timestamp: string };
}[WebhookEventType];
