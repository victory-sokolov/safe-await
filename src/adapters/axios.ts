import { execute } from '../safe-await';
import type { Awaitable, HttpResponse, SafeAwaitConfig, SafeAwaitResult } from '../types';

export async function safeAwaitAxios<T = unknown, TError = unknown>(
    input: Awaitable<HttpResponse<T>>,
    config?: SafeAwaitConfig,
): Promise<SafeAwaitResult<T, TError>> {
    return execute(input, response => response, config, false) as Promise<
        SafeAwaitResult<T, TError>
    >;
}
