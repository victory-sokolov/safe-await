import {
    createHttpError,
    isHttpResponse,
    isNativeError,
    isRecord,
    normalizeError,
} from './errors';
import type {
    Awaitable,
    HttpResponse,
    SafeAwaitConfig,
    SafeAwaitOptions,
    SafeAwaitResult,
    UndiciResponse,
} from './types';

const DEFAULT_SUCCESS_STATUS = 200,
    DEFAULT_ERROR_STATUS = 500,
    FIRST_FAILURE_STATUS = 300;

function getOptions(config?: SafeAwaitConfig): SafeAwaitOptions {
    return typeof config === 'function' ? { finally: config } : (config ?? {});
}

function getFailure(reason: unknown, rethrow: boolean): SafeAwaitResult<never> {
    if (rethrow && isNativeError(reason)) {
        throw reason;
    }

    const error = normalizeError(reason),
        status =
            error.response?.status ??
            error.status ??
            error.statusCode ??
            DEFAULT_ERROR_STATUS;
    let data: unknown;

    if (error.response) {
        data = error.response.data;
    } else if (isRecord(reason)) {
        data = 'body' in reason ? reason.body : reason.data;
    }

    if (rethrow && isNativeError(data)) {
        throw data;
    }

    return [error, data, status];
}

export async function execute<TInput, TData>(
    input: Awaitable<TInput>,
    normalize: (value: TInput) => HttpResponse<TData> | PromiseLike<HttpResponse<TData>>,
    config?: SafeAwaitConfig,
    rethrowDefault = true,
): Promise<SafeAwaitResult<TData>> {
    const options = getOptions(config),
        rethrow = options.rethrowNativeErrors ?? rethrowDefault;

    try {
        const value = await (typeof input === 'function' ? input() : input),
            response = await normalize(value);

        if (response.data instanceof Error) {
            if (rethrow && isNativeError(response.data)) {
                throw response.data;
            }
            return [
                response.data,
                undefined,
                response.status === DEFAULT_SUCCESS_STATUS
                    ? DEFAULT_ERROR_STATUS
                    : response.status,
            ];
        }
        if (
            response.status < DEFAULT_SUCCESS_STATUS ||
            response.status >= FIRST_FAILURE_STATUS
        ) {
            throw createHttpError(response);
        }

        return [undefined, response.data, response.status];
    } catch (error) {
        return getFailure(error, rethrow);
    } finally {
        await options.finally?.();
    }
}

function normalizeResponse(value: unknown): HttpResponse {
    if (isHttpResponse(value)) {
        return value;
    }
    if (globalThis.Response !== undefined && value instanceof globalThis.Response) {
        return {
            data: value,
            headers: value.headers,
            status: value.status,
            statusText: value.statusText,
        };
    }
    if (isRecord(value) && typeof value.statusCode === 'number' && 'body' in value) {
        return { data: value.body, headers: value.headers, status: value.statusCode };
    }

    return { data: value, status: DEFAULT_SUCCESS_STATUS };
}

export function safeAwait<T>(
    input: Awaitable<HttpResponse<T> | UndiciResponse<T>>,
    config?: SafeAwaitConfig,
): Promise<SafeAwaitResult<T>>;
export function safeAwait<T>(
    input: Awaitable<T>,
    config?: SafeAwaitConfig,
): Promise<SafeAwaitResult<T>>;
export async function safeAwait(
    input: Awaitable<unknown>,
    config?: SafeAwaitConfig,
): Promise<SafeAwaitResult<unknown>> {
    return execute(input, normalizeResponse, config);
}

export function createSafeAwait<TResponse, TData>(
    normalizer: (
        response: TResponse,
    ) => HttpResponse<TData> | PromiseLike<HttpResponse<TData>>,
) {
    return async (
        input: Awaitable<TResponse>,
        config?: SafeAwaitConfig,
    ): Promise<SafeAwaitResult<TData>> => execute(input, normalizer, config);
}
