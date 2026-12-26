# Getting Started with donatex.js

This guide will help you set up and authenticate your `@hitomihiumi/donatex.js` client.

## 1. Obtaining a Token

The DonateX API supports two types of authentication:
1. **External Token (Single Streamer):** Ideal for personal bots and scripts. You can generate a permanent token in your DonateX dashboard under "Settings -> API and access".
2. **OAuth 2.0 (Multiple Streamers):** Ideal for public applications (SaaS, Web Apps) that require users to log in with their DonateX accounts.

*Pass the obtained token to the `client.login()` method.*

## 2. Initialization & Login

Unlike older versions, you do not pass the token to the `Client` constructor. Instead, instantiate the client and call `login()`.

```typescript
import { Client } from '@hitomihiumi/donatex.js';

const client = new Client();

client.on('ready', () => {
    console.log(`Logged in as ${client.user?.username}`);
});

// Start the authentication and WebSocket connection process
client.login('YOUR_TOKEN_HERE').catch(console.error);
```

### What happens during `login()`?
1. The client sets the authorization token for the REST manager.
2. It fetches the authenticated user's profile (`/v1/user/me`) and populates `client.user`.
3. It connects to the SignalR Gateway to start listening for real-time events.

### "Live" status

While the client is connected to the Gateway, the streamer is shown as live on their donation page. If your app runs around the clock (a bot, for example), turn this off. Events are delivered either way:

```typescript
const client = new Client({ affectsOnline: false });
```

You can also control the status yourself with `client.stream.setStatus({ isOnline: true })`. After the first call Gateway connections stop affecting it.

## 3. Listening to Real-Time Events

The client connects to the DonateX SignalR Hub. You can listen to incoming donations using the `DonationCreated` event.

```typescript
client.on('DonationCreated', (donation) => {
    console.log(`${donation.username} donated ${donation.amountInRub} RUB!`);
    console.log(`Message: ${donation.message}`);
    
    // Check if AI responded
    if (donation.withAiResponse && donation.aiResponse) {
        console.log(`AI said: ${donation.aiResponse}`);
    }
});
```

| Event | Argument | When |
| --- | --- | --- |
| `DonationCreated` | `Donation` | A new paid or test donation. |
| `DonationRerun` | `Donation` | A donation was replayed or approved after moderation. |
| `GoalUpdated` | `Goal \| null` | The active goal changed; `null` means there is no active goal. |
| `DonatophoneStateChanged` | `Donatophone` | The timer state changed. Requires `client.donatophone.subscribe()`. |
| `DonatophoneTimeAdded` | `DonatophoneTimeAdded` | A donation extended the timer. Requires `client.donatophone.subscribe()`. |
| `RouletteSpinCompleted` | `RouletteSpin` | A spin for a real donation finished. Requires `client.roulettes.subscribe()`. |

The same donation may arrive both as `DonationCreated` and `DonationRerun`, so deduplicate by `id` if it matters.

Donatophone and roulette events need a subscription. The library restores it after reconnects:

```typescript
client.on('ready', async () => {
    await client.donatophone.subscribe();
    await client.roulettes.subscribe();
});

client.on('DonatophoneStateChanged', (donatophone) => {
    console.log(donatophone.status, donatophone.remainingMilliseconds);
});

client.on('RouletteSpinCompleted', (spin) => {
    console.log(`Prize: ${spin.winner.name}`);
});
```

## 4. Handling Errors & Disconnections

Make sure to listen for `error` and `disconnected` events to handle network issues gracefully.

```typescript
client.on('error', (error) => {
    console.error('Gateway Error:', error);
});

client.on('reconnected', () => {
    // Donations made while the connection was down are not resent: fetch them if you need them
    console.log('Reconnected to the Gateway.');
});

client.on('disconnected', (error) => {
    console.log('Disconnected from the Gateway.', error);
});
```

Failed API requests throw a `DonateXAPIError` with the HTTP `status`, the raw response `body` and, for 429 responses, `retryAfter` in seconds:

```typescript
import { DonateXAPIError } from '@hitomihiumi/donatex.js';

try {
    await client.donations.rerun(donationId);
} catch (error) {
    if (error instanceof DonateXAPIError && error.status === 429) {
        console.log(`Rate limited, retry in ${error.retryAfter} s`);
    } else {
        throw error;
    }
}
```