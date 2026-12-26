import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, mock, test } from 'node:test';
import { HubConnectionBuilder } from '@microsoft/signalr';
import { WebSocketServer, type WebSocket } from 'ws';
import { Client } from '../../src';

// A minimal SignalR hub: it accepts the handshake and confirms every invocation.
const SEPARATOR = '\x1e';
const invocations: string[] = [];
let socket: WebSocket;
let rejectInvocations = false;
let negotiate: { url: string; authorization?: string };
let requestedUrl: string;

const server = http.createServer((req, res) => {
    negotiate = { url: req.url!, authorization: req.headers.authorization };
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
        negotiateVersion: 1,
        connectionId: 'id',
        connectionToken: 'token',
        availableTransports: [{ transport: 'WebSockets', transferFormats: ['Text'] }]
    }));
});

const send = (message: object) => socket.send(JSON.stringify(message) + SEPARATOR);
const sendEvent = (target: string, data: unknown) => send({ type: 1, target, arguments: [data] });

const hub = new WebSocketServer({ server });
hub.on('connection', (ws) => {
    socket = ws;
    ws.on('message', (raw) => {
        for (const part of String(raw).split(SEPARATOR).filter(Boolean)) {
            const message = JSON.parse(part);
            if (message.protocol) {
                send({});
            } else if (message.type === 1) {
                invocations.push(message.target);
                send({ type: 3, invocationId: message.invocationId, ...(rejectInvocations && { error: 'rejected' }) });
            }
        }
    });
});

function next(client: Client, event: string): Promise<any> {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`No ${event} event`)), 8000);
        client.once(event, (data) => {
            clearTimeout(timer);
            resolve(data);
        });
    });
}

const originalWithUrl = HubConnectionBuilder.prototype.withUrl;

before(async () => {
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address() as AddressInfo;
    HubConnectionBuilder.prototype.withUrl = function (this: HubConnectionBuilder, url: string, options: any) {
        requestedUrl = url;
        return originalWithUrl.call(this, url.replace('https://donatex.gg/api', `http://127.0.0.1:${port}`), options);
    } as typeof originalWithUrl;
});

after(() => {
    HubConnectionBuilder.prototype.withUrl = originalWithUrl;
    hub.close();
    server.close();
});

test('gateway: events, subscriptions and reconnects', async () => {
    const logged = mock.method(console, 'error', () => {});
    const client = new Client({ affectsOnline: false });
    let disconnects = 0;
    let errors = 0;
    client.on('disconnected', () => disconnects++);
    client.on('error', () => errors++);

    // Subscriptions made before connecting are sent on connect
    await client.roulettes.subscribe();
    assert.deepEqual(invocations, []);
    const ready = next(client, 'ready');
    await client.ws.connect('token');
    await ready;
    assert.equal(requestedUrl, 'https://donatex.gg/api/public-donations-hub?affectsOnline=false');
    assert.match(negotiate.url, /affectsOnline=false/);
    assert.equal(negotiate.authorization, 'Bearer token');
    assert.deepEqual(invocations, ['SubscribeToRoulette']);

    await client.donatophone.subscribe();
    assert.equal(invocations.at(-1), 'SubscribeToDonatophone');

    let event = next(client, 'DonationRerun');
    sendEvent('DonationRerun', { id: 'd', withAIResponse: true, timestamp: '2026-01-01T00:00:00Z' });
    assert.equal((await event).withAiResponse, true);

    event = next(client, 'GoalUpdated');
    sendEvent('GoalUpdated', null);
    assert.equal(await event, null);
    assert.equal(logged.mock.callCount(), 0);

    // Only active subscriptions are restored
    await client.roulettes.unsubscribe();
    invocations.length = 0;
    event = next(client, 'reconnected');
    socket.terminate();
    await event;
    assert.deepEqual(invocations, ['SubscribeToDonatophone']);

    // A rejected subscription is not restored
    rejectInvocations = true;
    await assert.rejects(client.roulettes.subscribe());
    rejectInvocations = false;
    invocations.length = 0;
    event = next(client, 'reconnected');
    socket.terminate();
    await event;
    assert.deepEqual(invocations, ['SubscribeToDonatophone']);
    assert.equal(disconnects, 0);

    await client.destroy();
    await client.destroy();
    assert.equal(disconnects, 1);
    assert.equal(errors, 0);
    logged.mock.restore();
});

test('gateway: a failed subscription makes connect fail', async () => {
    const client = new Client();
    let disconnects = 0;
    client.on('disconnected', () => disconnects++);
    await client.donatophone.subscribe();

    rejectInvocations = true;
    const error = next(client, 'error');
    await assert.rejects(client.ws.connect('token'), /rejected/);
    rejectInvocations = false;

    assert.match((await error).message, /rejected/);
    assert.equal(requestedUrl, 'https://donatex.gg/api/public-donations-hub');
    assert.equal(disconnects, 0);
});
