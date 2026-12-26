# API Reference

This document outlines the available Managers and Structures in `@hitomihiumi/donatex.js`.

---

## The `Client` Class

The main hub for interacting with the API.

### Constructor
* `new Client(options?: ClientOptions)`
  *Options:* `affectsOnline?` (boolean, `true` by default) - whether the Gateway connection switches on the "live" status on the donation page.

### Properties
* `client.user`: (`Profile | null`) The profile of the authenticated user. Available after `ready`.
* `client.donations`: (`DonationManager`) Manages donations.
* `client.music`: (`MusicManager`) Manages the music widget.
* `client.webhooks`: (`WebhookManager`) Manages webhooks.
* `client.profiles`: (`ProfileManager`) Manages user profiles.
* `client.goals`: (`GoalManager`) Reads the active goal.
* `client.donatophone`: (`DonatophoneManager`) Manages the Donatophone timer.
* `client.roulettes`: (`RouletteManager`) Reads roulettes and their spins.
* `client.stream`: (`StreamManager`) Manages the "live" status.
* `client.aiCharacters`: (`AICharacterManager`) Reads AI characters.

### Methods
* `client.login(token: string): Promise<string>` - Authenticates the client and connects to the Gateway.
* `client.destroy(): Promise<void>` - Disconnects the client and clears the token.

---

## Managers

Managers are accessed via the `Client` instance (e.g., `client.donations`).

### `DonationManager`

* **`fetch(options: FetchDonationsOptions): Promise<Donation[]>`**
  Fetches the donation history.
  *Options:* `take` (number, up to 100), `skip?` (number), `query?` (string), `hideTest?` (boolean), `sortOrder?` (`NewestFirst` or `OldestFirst`), and either `period?` (`Day`, `Week`, `Month`, `AllTime`, `CurrentStream`, `Last24Hours`, `Last7Days`, `Last30Days`, `CurrentYear`, `Last365Days`) or `startDate?` with `endDate?` (UTC, `YYYY-MM-DD`).

* **`fetchTop(options: FetchTopDonatorsOptions): Promise<TopDonator[]>`**
  Fetches the top donators for a period.
  *Options:* `period`, `count?` (1-100, 10 by default).

* **`sendTest(data: TestDonationOptions): Promise<void>`**
  Sends a test donation.
  *Options:* `username`, `amount`, `currency`, `message?`, `withAIResponse?`, `aiPresetId?`, `musicLink?`.

* **`skip(id?: string): Promise<SkipDonationResponse | void>`**
  Skips a specific donation by ID. If no ID is provided, skips the *currently playing* donation on the widget.

* **`skipAll(): Promise<SkipAllDonationsResponse>`**
  Stops the current donation and clears the whole alert queue.

* **`rerun(id: string): Promise<RerunDonationResponse>`**
  Puts an already shown donation at the front of the alert queue.

### `GoalManager`

* **`fetchCurrent(): Promise<Goal | null>`**
  Returns the active goal, or `null` if there is none.

### `DonatophoneManager`

* **`fetchCurrent(): Promise<Donatophone | null>`**
  Returns the timer, or `null` if the streamer has not set it up.

* **`start(id)`, `pause(id)`, `resume(id)`, `stop(id)`: `Promise<Donatophone>`**
  Control the countdown. `stop` ends the run and resets the timer to `Draft`.

* **`setInitialTime(id: string, milliseconds: number): Promise<Donatophone>`**
  Sets the starting time. Only works in the `Draft` status.

* **`setDonationsEnabled(id: string, enabled: boolean): Promise<Donatophone>`**
  Switches whether donations extend the timer.

* **`adjustTime(id: string, options: AdjustDonatophoneTimeOptions): Promise<Donatophone>`**
  Adds or subtracts time. After a network failure fetch the state before retrying, otherwise the time may change twice.
  *Options:* `deltaSeconds`, `expectedRunStartedAtUtc` (`currentRunStartedAtUtc` exactly as received), `allowFinish?`.

* **`subscribe()`, `unsubscribe()`: `Promise<void>`**
  Switch the `DonatophoneStateChanged` and `DonatophoneTimeAdded` events.

### `RouletteManager`

* **`fetch(): Promise<RouletteList>`**
  Returns the widget state and the list of roulettes.

* **`fetchSpins(options?: FetchRouletteSpinsOptions): Promise<RouletteSpin[]>`**
  Returns completed spins, newest first.
  *Options:* `skip?`, `take?` (1-100, 20 by default), `rouletteId?`, `donationId?`, `completedSince?` (Date or ISO 8601 string).

* **`fetchSpin(spinId: string): Promise<RouletteSpin>`**
  Returns one completed spin.

* **`subscribe()`, `unsubscribe()`: `Promise<void>`**
  Switch the `RouletteSpinCompleted` event.

### `StreamManager`

* **`setStatus(options: SetStreamStatusOptions): Promise<StreamStatus>`**
  Switches the "live" status on the donation page. After the first call Gateway connections stop affecting it until 30 days pass without calls.
  *Options:* `isOnline`, `expiresInMinutes?` (1-1440, 720 by default).

### `AICharacterManager`

* **`fetch(): Promise<AICharacter[]>`**
  Returns the streamer's AI characters, inactive ones included.

* **`fetchById(id: string): Promise<AICharacter>`**
  Returns one AI character. Its ID can be passed as `aiPresetId` to `client.donations.sendTest()`.

### `MusicManager`

* **`fetchCurrent(): Promise<CurrentMusic>`**
  Returns the current playback state of the music widget (e.g., if it's playing, paused, or if there's a track in the queue).

* **`skip(): Promise<SkipMusicResponse>`**
  Skips the currently playing track on the music widget and marks the associated donation as played.

### `WebhookManager`

* **`fetch(): Promise<WebhookSubscription[]>`**
  Retrieves a list of all active and inactive webhook subscriptions.

* **`create(data: CreateWebhookOptions): Promise<WebhookSubscription>`**
  Creates a new webhook subscription.
  *Options:* `url` (HTTPS required), `secret`, `eventType` (`DonationCreated`, `RouletteSpinCompleted`, `DonatophoneStateChanged` or `DonatophoneTimeAdded`), `clientId?`.

  The body DonateX sends to your URL is described by the `WebhookPayload` type.

* **`delete(subscriptionId: string): Promise<void>`**
  Soft deletes/disables a webhook subscription.

* **`activate(subscriptionId: string): Promise<void>`**
  Reactivates a previously disabled webhook and resets its failure count.

---

## Structures

Structures represent the data returned by the API. They are object-oriented and contain a reference to the `client`, allowing them to have utility methods.

### `Donation`
Represents a donation.

**Properties:**
* `id` (string)
* `username` (string)
* `message` (string)
* `amount` (number) - Original amount.
* `amountInRub` (number) - Converted to RUB.
* `currency` (Currency enum) - USD, EUR, KZT, RUB.
* `timestamp` (Date) - A native JS Date object.
* `voiceFilePath` (string | null) - Text-to-speech recording.
* `voiceMessagePath`, `voiceMessageDurationMs` (string | null, number | null) - Voice message recorded by the donor.
* `videoMessagePath`, `videoMessagePosterPath`, `videoMessageDurationMs` (string | null, string | null, number | null) - Round video message.
* `musicLink` (string) - Empty if no music was ordered.
* `withAiResponse` (boolean)
* `aiCharacterId` (string | null)
* `aiResponse`, `aiResponseVoiceFilePath` (string | null)
* *...and other properties according to the API.*

**Methods:**
* **`donation.skip(): Promise<void>`**
  Skips this specific donation. (Shortcut for `client.donations.skip(donation.id)`).
* **`donation.rerun(): Promise<RerunDonationResponse>`**
  Shows this donation again. (Shortcut for `client.donations.rerun(donation.id)`).

### `Donatophone`
A snapshot of the Donatophone timer. Methods return a new snapshot and leave the current one unchanged.

**Main properties** (see the `IDonatophone` type for all of them):
* `id` (string)
* `title` (string)
* `status` (`Draft`, `Running` or `Finished`) - Stays `Running` while paused.
* `isTimerPaused` (boolean)
* `donationsEnabled` (boolean)
* `remainingMilliseconds` (number) - Time left at `stateUpdatedAtUtc`.
* `countdownRate` (number) - Countdown speed; 0 means frozen.
* `currentRunStartedAtUtc` (string | null)
* `stateRevision` (number)

**Methods:**
* **`start()`, `pause()`, `resume()`, `stop()`, `setInitialTime(milliseconds)`, `setDonationsEnabled(enabled)`**
* **`adjustTime(deltaSeconds: number, allowFinish?: boolean)`**
  Pass `allowFinish: true` only if the subtraction is meant to end the run.

### `WebhookSubscription`
Represents a webhook subscription.

**Properties:**
* `id` (string)
* `url` (string)
* `eventType` (string)
* `isActive` (boolean)
* `failureCount` (number)
* `clientId` (string | null)

**Methods:**
* **`webhook.delete(): Promise<void>`**
  Disables this webhook.
* **`webhook.activate(): Promise<void>`**
  Reactivates this webhook.

### `Profile`
Represents a streamer's profile.

**Properties:**
* `id` (string)
* `username` (string)
* `avatarUrl?` (string)