import { execute } from '../safe-await';
import type {
    Awaitable,
    SafeAwaitConfig,
    SafeAwaitResult,
    UndiciResponse,
} from '../types';

/** Returns the original body (including an Undici stream) without consuming it. */
export async function safeAwaitUndici<T = unknown, TError = unknown>(
    input: Awaitable<UndiciResponse<T>>,
    config?: SafeAwaitConfig,
): Promise<SafeAwaitResult<T, TError>> {
    return execute(
        input,
        response => ({
            data: response.body,
            headers: response.headers,
            status: response.statusCode,
        }),
        config,
        false,
    ) as Promise<SafeAwaitResult<T, TError>>;
}
