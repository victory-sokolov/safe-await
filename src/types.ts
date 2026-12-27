export type HttpResponse<T = unknown> = {
    data: T;
    status: number;
    statusText?: string;
    headers?: unknown;
};

export type HttpError = Error & {
    response?: HttpResponse;
    status?: number;
    statusCode?: number;
};

export type SafeAwaitResult<T, TError = unknown> =
    | [error: undefined, data: T, status: number]
    | [error: HttpError, data: TError | undefined, status: number];

export type Awaitable<T> = PromiseLike<T> | (() => T | PromiseLike<T>);

export type SafeAwaitOptions = {
    finally?: () => unknown;
    rethrowNativeErrors?: boolean;
};

export type SafeAwaitConfig = SafeAwaitOptions | (() => unknown);

export type UndiciResponse<T = unknown> = {
    statusCode: number;
    headers?: unknown;
    body: T;
};
