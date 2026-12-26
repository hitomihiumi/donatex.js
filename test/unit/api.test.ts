import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { Client, Donation, Donatophone, DonateXAPIError } from '../../src';

const realFetch = globalThis.fetch;
const RUN_STARTED_AT = '2026-12-20T18:20:00.123456Z';

let client: Client;
let response: Response;
let request: { url: string; method: string; body: unknown };

function reply(body: unknown, status = 200, headers: Record<string, string> = {}) {
    const text = typeof body === 'string' || body === null ? body : JSON.stringify(body);
    response = new Response(text, { status, headers });
}

function assertRequest(method: string, path: string, body?: unknown) {
    assert.deepEqual(request, { method, url: `https://donatex.gg/api${path}`, body });
}

beforeEach(() => {
    globalThis.fetch = (async (url: string, options: RequestInit) => {
        request = {
            url,
            method: options.method!,
            body: options.body ? JSON.parse(options.body as string) : undefined
        };
        return response;
    }) as typeof fetch;

    client = new Client();
    client.rest.setToken('token');
});

afterEach(() => {
    globalThis.fetch = realFetch;
});

test('donations: fetch maps the API object', async () => {
    reply([{
        id: 'd',
        timestamp: '2026-10-12T18:42:07Z',
        withAIResponse: true,
        aiCharacterId: 'a',
        voiceFilePath: null,
        videoMessageDurationMs: 14250
    }]);
    const [donation] = await client.donations.fetch({ take: 2, period: 'Last7Days', sortOrder: 'OldestFirst' });

    assertRequest('GET', '/v1/donations?take=2&period=Last7Days&sortOrder=OldestFirst');
    assert.ok(donation instanceof Donation);
    assert.equal(donation.withAiResponse, true);
    assert.equal(donation.aiCharacterId, 'a');
    assert.equal(donation.videoMessageDurationMs, 14250);
    assert.equal(donation.timestamp.toISOString(), '2026-10-12T18:42:07.000Z');
});

test('donations: sendTest accepts an empty 200 response', async () => {
    reply('');
    await client.donations.sendTest({ username: 'u', amount: 1, currency: 'RUB' });
    assertRequest('POST', '/v1/test-donation', { username: 'u', amount: 1, currency: 'RUB' });
});

test('donations: queue commands', async () => {
    reply(null, 204);
    await client.donations.skip('d');
    assertRequest('POST', '/v1/donations/d/skip');

    reply({ skippedCount: 0, skippedDonationIds: [] });
    await client.donations.skipAll();
    assertRequest('POST', '/v1/donations/skip-all');

    reply({ donationId: 'd', unskipped: false });
    await client.donations.rerun('d');
    assertRequest('POST', '/v1/donations/d/rerun');
});

test('donations: fetchTop', async () => {
    reply([]);
    await client.donations.fetchTop({ period: 'Month', count: 5 });
    assertRequest('GET', '/v1/top-donators?period=Month&count=5');
});

test('goals and donatophone: 404 means null, other errors are thrown', async () => {
    reply('goal_not_found', 404);
    assert.equal(await client.goals.fetchCurrent(), null);

    reply({ error: 'not found' }, 404);
    assert.equal(await client.donatophone.fetchCurrent(), null);

    reply('', 403);
    await assert.rejects(client.goals.fetchCurrent(), { name: 'DonateXAPIError', status: 403 });
});

test('errors: 429 exposes Retry-After', async () => {
    reply({ error: 'Rate limit exceeded' }, 429, { 'Retry-After': '12' });
    await assert.rejects(client.roulettes.fetch(), (error) => {
        assert.ok(error instanceof DonateXAPIError);
        assert.equal(error.retryAfter, 12);
        assert.match(error.body, /Rate limit/);
        return true;
    });
});

test('donatophone: commands', async () => {
    const state = { id: 'p', status: 'Running', currentRunStartedAtUtc: RUN_STARTED_AT };
    reply(state);
    const donatophone = await client.donatophone.fetchCurrent();
    assert.ok(donatophone instanceof Donatophone);

    for (const command of ['start', 'pause', 'resume', 'stop'] as const) {
        reply(state);
        await donatophone[command]();
        assertRequest('POST', `/v1/donatophones/p/${command}`);
    }

    reply(state);
    await donatophone.setInitialTime(1000);
    assertRequest('POST', '/v1/donatophones/p/initial-time', { milliseconds: 1000 });

    reply(state);
    await donatophone.setDonationsEnabled(false);
    assertRequest('POST', '/v1/donatophones/p/donations', { enabled: false });

    reply(state);
    await donatophone.adjustTime(-60);
    assertRequest('POST', '/v1/donatophones/p/adjust-time', {
        deltaSeconds: -60,
        expectedRunStartedAtUtc: RUN_STARTED_AT,
        allowFinish: false
    });
});

test('roulettes: fetchSpins serializes dates', async () => {
    reply({ items: [] });
    assert.deepEqual(await client.roulettes.fetchSpins({ completedSince: new Date('2026-11-27T08:00:00Z') }), []);
    assertRequest('GET', '/v1/roulettes/spins?completedSince=2026-11-27T08%3A00%3A00.000Z');
});

test('stream: setStatus', async () => {
    reply({ isOnline: true, expiresAt: null });
    await client.stream.setStatus({ isOnline: true });
    assertRequest('POST', '/v1/stream/status', { isOnline: true });
});

test('webhooks: activate and delete update the structure', async () => {
    reply([{ id: 'w', isActive: false, failureCount: 5 }]);
    const [webhook] = await client.webhooks.fetch();

    reply(null, 204);
    await webhook.activate();
    assert.equal(webhook.isActive, true);
    assert.equal(webhook.failureCount, 0);

    reply(null, 204);
    await webhook.delete();
    assert.equal(webhook.isActive, false);
});
