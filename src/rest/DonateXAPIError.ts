/**
 * Thrown when the DonateX API answers with a non-2xx status.
 */
export class DonateXAPIError extends Error {
    /** HTTP status code. */
    public readonly status: number;
    /** Raw response body: plain text, JSON or an empty string, depending on the endpoint. */
    public readonly body: string;
    /** Seconds to wait before the next request. Only set for 429 responses. */
    public readonly retryAfter: number | null;

    constructor(status: number, statusText: string, body: string, retryAfter: number | null = null) {
        super(`[DonateX API Error] ${status} ${statusText}: ${body}`);
        this.name = 'DonateXAPIError';
        this.status = status;
        this.body = body;
        this.retryAfter = retryAfter;
    }
}
