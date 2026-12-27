import { describe, expect, expectTypeOf, it } from 'vitest';

import { safeAwaitAxios, safeAwaitFetch, safeAwaitUndici } from '../src';

function json(body: string, status = 200, contentType = 'application/json'): Response {
    return new Response(body, { status, headers: { 'content-type': contentType } });
}

describe('Fetch adapter', () => {
    it.each(['false', '0', 'null', '""'])('preserves JSON value %s', async value => {
        expect(await safeAwaitFetch(Promise.resolve(json(value)))).toEqual([
            undefined,
            JSON.parse(value),
            200,
        ]);
    });

    it('handles vendor JSON and problem JSON', async () => {
        const result = await safeAwaitFetch<{ value: number }>(
            Promise.resolve(json('{"value":1}', 201, 'application/vnd.api+json')),
        );
        expect(result).toEqual([undefined, { value: 1 }, 201]);
        const [error, data, status] = await safeAwaitFetch(
            Promise.resolve(
                json('{"message":"missing"}', 404, 'application/problem+json'),
            ),
        );
        expect(error).toBeInstanceOf(Error);
        expect(data).toEqual({ message: 'missing' });
        expect(status).toBe(404);
    });

    it('consumes body without mutating response', async () => {
        const response = json('true');
        expect(await safeAwaitFetch(Promise.resolve(response))).toEqual([
            undefined,
            true,
            200,
        ]);
        expect(response.bodyUsed).toBe(true);
        expect(response).not.toHaveProperty('data');
    });

    it('supports text and binary', async () => {
        expect(await safeAwaitFetch(Promise.resolve(new Response('test')))).toEqual([
            undefined,
            'test',
            200,
        ]);
        const [error, data] = await safeAwaitFetch<Blob>(
            Promise.resolve(
                new Response(new Uint8Array([0, 1, 255]), {
                    headers: { 'content-type': 'application/octet-stream' },
                }),
            ),
        );
        expect(error).toBeUndefined();
        expect(data).toBeInstanceOf(Blob);
        if (data instanceof Blob)
            expect(new Uint8Array(await data.arrayBuffer())).toEqual(
                new Uint8Array([0, 1, 255]),
            );
    });

    it.each([204, 205, 304])('handles empty HTTP %s', async status => {
        const result = await safeAwaitFetch(
            Promise.resolve(new Response(null, { status })),
        );
        expect(result[0] === undefined).toBe(status < 300);
        expect(result[1]).toBeUndefined();
        expect(result[2]).toBe(status);
    });

    it('captures malformed JSON with response status and cause', async () => {
        const [error, data, status] = await safeAwaitFetch(
            Promise.resolve(json('{', 200)),
        );
        expect(error?.cause).toBeInstanceOf(SyntaxError);
        expect(data).toBeUndefined();
        expect(status).toBe(200);
    });

    it('captures network errors and aborts', async () => {
        const network = new TypeError('fetch failed');
        const abort = new DOMException('aborted', 'AbortError');
        expect((await safeAwaitFetch(Promise.reject(network)))[0]).toBe(network);
        expect((await safeAwaitFetch(Promise.reject(abort)))[0]).toBe(abort);
    });
});

describe('Axios adapter', () => {
    it('infers payload and preserves status', async () => {
        const result = await safeAwaitAxios(
            Promise.resolve({ data: { id: 1 }, status: 201 }),
        );
        if (result[0] === undefined)
            expectTypeOf(result[1]).toEqualTypeOf<{ id: number }>();
        expect(result).toEqual([undefined, { id: 1 }, 201]);
    });

    it('keeps Axios error identity and data', async () => {
        const error = Object.assign(new Error('bad request'), {
            isAxiosError: true,
            response: { data: false, status: 400 },
        });
        expect(await safeAwaitAxios(Promise.reject(error))).toEqual([error, false, 400]);
    });

    it('handles non-2xx resolved responses', async () => {
        const [error, data, status] = await safeAwaitAxios(
            Promise.resolve({ data: null, status: 403 }),
        );
        expect(error).toBeInstanceOf(Error);
        expect(data).toBeNull();
        expect(status).toBe(403);
    });
});

describe('Undici adapter', () => {
    it('preserves stream identity and status', async () => {
        const body = { text: async () => 'stream' };
        expect(await safeAwaitUndici(Promise.resolve({ body, statusCode: 201 }))).toEqual(
            [undefined, body, 201],
        );
    });

    it('preserves error bodies from non-2xx responses', async () => {
        const [error, data, status] = await safeAwaitUndici(
            Promise.resolve({ body: '', statusCode: 503 }),
        );
        expect(error).toBeInstanceOf(Error);
        expect(data).toBe('');
        expect(status).toBe(503);
    });

    it('supports rejected Undici errors with body and statusCode', async () => {
        const error = Object.assign(new Error('unavailable'), {
            statusCode: 503,
            body: 'try later',
        });
        expect(await safeAwaitUndici(Promise.reject(error))).toEqual([
            error,
            'try later',
            503,
        ]);
    });
});

it('accepts a real Fetch promise without external network access', async () => {
    expect(
        await safeAwaitFetch(() => fetch('data:application/json,%7B%22ok%22%3Atrue%7D')),
    ).toEqual([undefined, { ok: true }, 200]);
});

it('handles empty JSON and XML content', async () => {
    expect(await safeAwaitFetch(Promise.resolve(json('')))).toEqual([
        undefined,
        undefined,
        200,
    ]);
    expect(
        await safeAwaitFetch(Promise.resolve(json('<value/>', 200, 'application/xml'))),
    ).toEqual([undefined, '<value/>', 200]);
});
