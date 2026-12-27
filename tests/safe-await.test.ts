import { describe, expect, expectTypeOf, it, vi } from 'vitest';

import { createSafeAwait, safeAwait } from '../src';

const failure = new Error('failed');

describe('safeAwait', () => {
    it.each([false, 0, '', null, undefined])('preserves %s', async value => {
        expect(await safeAwait(Promise.resolve(value))).toEqual([undefined, value, 200]);
    });

    it('infers the resolved type', async () => {
        const result = await safeAwait(Promise.resolve({ count: 1 }));
        if (result[0] === undefined)
            expectTypeOf(result[1]).toEqualTypeOf<{ count: number }>();
        expect(result).toEqual([undefined, { count: 1 }, 200]);
    });

    it('preserves original errors and their stack', async () => {
        const result = await safeAwait(Promise.reject(failure));
        expect(result).toEqual([failure, undefined, 500]);
        expect(result[0]).toBe(failure);
    });

    it.each([undefined, null, false, 0, 'oops', { message: 'oops' }])(
        'normalizes rejection %s',
        async reason => {
            const [error, data, status] = await safeAwait(Promise.reject(reason));
            expect(error).toBeInstanceOf(Error);
            expect(error?.cause).toBe(reason);
            expect(data).toBeUndefined();
            expect(status).toBe(500);
        },
    );

    it('supports synchronous functions and synchronous throws', async () => {
        expect(await safeAwait(() => 42)).toEqual([undefined, 42, 200]);
        expect(
            await safeAwait(() => {
                throw failure;
            }),
        ).toEqual([failure, undefined, 500]);
    });

    it('handles resolved Error objects', async () => {
        expect(await safeAwait(Promise.resolve(failure))).toEqual([
            failure,
            undefined,
            500,
        ]);
    });

    it.each([TypeError, RangeError, ReferenceError, SyntaxError, URIError, EvalError])(
        'rethrows native %s by default',
        async Exception => {
            const error = new Exception('programming error');
            await expect(safeAwait(Promise.reject(error))).rejects.toBe(error);
            expect(
                (
                    await safeAwait(Promise.reject(error), { rethrowNativeErrors: false })
                )[0],
            ).toBe(error);
        },
    );

    it('waits for async cleanup and runs once', async () => {
        const order: string[] = [];
        const cleanup = vi.fn(async () => {
            await Promise.resolve();
            order.push('clean');
        });
        await safeAwait(Promise.resolve(1), cleanup);
        order.push('done');
        expect(order).toEqual(['clean', 'done']);
        expect(cleanup).toHaveBeenCalledTimes(1);
    });

    it('cleans up after both captured and rethrown failures', async () => {
        const cleanup = vi.fn();
        await safeAwait(Promise.reject(failure), cleanup);
        await expect(
            safeAwait(Promise.reject(new TypeError('bad')), cleanup),
        ).rejects.toThrow('bad');
        expect(cleanup).toHaveBeenCalledTimes(2);
    });

    it('propagates rejected cleanup', async () => {
        await expect(
            safeAwait(Promise.resolve(1), () => Promise.reject(failure)),
        ).rejects.toBe(failure);
    });

    it('normalizes legacy HTTP-shaped values and raw Fetch responses', async () => {
        expect(await safeAwait(Promise.resolve({ data: false, status: 201 }))).toEqual([
            undefined,
            false,
            201,
        ]);
        expect(await safeAwait(Promise.resolve({ body: 0, statusCode: 202 }))).toEqual([
            undefined,
            0,
            202,
        ]);
        const response = new Response('body');
        expect(await safeAwait(Promise.resolve(response))).toEqual([
            undefined,
            response,
            200,
        ]);
    });

    it('supports a custom async normalizer', async () => {
        const custom = createSafeAwait(async (value: string) => ({
            data: Number(value),
            status: 201,
        }));
        expect(await custom(Promise.resolve('42'))).toEqual([undefined, 42, 201]);
    });
});

it('retains the response and status for a rejected Response', async () => {
    const response = new Response('missing', { status: 404 });
    const [error, data, status] = await safeAwait(Promise.reject(response));
    expect(error).toBeInstanceOf(Error);
    expect(data).toBe(response);
    expect(status).toBe(404);
});

it('retains null payloads on plain rejected HTTP objects', async () => {
    const [error, data, status] = await safeAwait(
        Promise.reject({ statusCode: 404, body: null, data: 'fallback' }),
    );
    expect(error).toBeInstanceOf(Error);
    expect(data).toBeNull();
    expect(status).toBe(404);
});

it('rethrows native errors contained in an HTTP failure payload', async () => {
    const error = new TypeError('bad payload');
    await expect(
        safeAwait(Promise.reject({ response: { data: error, status: 422 } })),
    ).rejects.toBe(error);
    expect(
        await safeAwait(Promise.reject({ response: { data: error, status: 422 } }), {
            rethrowNativeErrors: false,
        }),
    ).toEqual([expect.any(Error), error, 422]);
});

it('preserves application status on a resolved error payload', async () => {
    expect(await safeAwait(Promise.resolve({ data: failure, status: 202 }))).toEqual([
        failure,
        undefined,
        202,
    ]);
});

it('uses a status from a plain rejected object', async () => {
    expect(
        await safeAwait(
            Promise.reject({ message: 'forbidden', status: 403, data: false }),
        ),
    ).toEqual([expect.any(Error), false, 403]);
});
