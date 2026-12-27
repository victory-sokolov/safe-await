import { createHttpError } from '../errors';
import { execute } from '../safe-await';
import type { Awaitable, HttpResponse, SafeAwaitConfig, SafeAwaitResult } from '../types';
import { readBody } from './body';

async function normalize(response: Response): Promise<HttpResponse> {
    const metadata = {
        headers: response.headers,
        status: response.status,
        statusText: response.statusText,
    };

    try {
        const data =
            response.body === null
                ? undefined
                : await readBody(
                      response,
                      response.headers.get('content-type'),
                      response.status,
                  );
        return { ...metadata, data };
    } catch (error_) {
        const error = createHttpError({ ...metadata, data: undefined });
        throw Object.assign(error, {
            message: 'Failed to read HTTP response',
            cause: error_,
        });
    }
}

export async function safeAwaitFetch<T = unknown, TError = unknown>(
    input: Awaitable<Response>,
    config?: SafeAwaitConfig,
): Promise<SafeAwaitResult<T, TError>> {
    return execute(input, normalize, config, false) as Promise<
        SafeAwaitResult<T, TError>
    >;
}
