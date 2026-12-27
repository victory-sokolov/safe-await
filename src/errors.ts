import type { HttpError, HttpResponse } from './types';

export function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

export function isHttpResponse(value: unknown): value is HttpResponse {
    return isRecord(value) && typeof value.status === 'number' && 'data' in value;
}

export function isNativeError(error: unknown): boolean {
    return (
        error instanceof EvalError ||
        error instanceof RangeError ||
        error instanceof ReferenceError ||
        error instanceof SyntaxError ||
        error instanceof TypeError ||
        error instanceof URIError
    );
}

export function createHttpError(response: HttpResponse): HttpError {
    return Object.assign(
        new Error(
            `HTTP ${response.status}${response.statusText !== undefined && response.statusText !== '' ? ` ${response.statusText}` : ''}`,
        ),
        {
            name: 'HttpError',
            response,
            status: response.status,
        },
    );
}

export function normalizeError(reason: unknown): HttpError {
    if (reason instanceof Error) {
        return reason;
    }
    if (globalThis.Response !== undefined && reason instanceof globalThis.Response) {
        return createHttpError({
            data: reason,
            headers: reason.headers,
            status: reason.status,
            statusText: reason.statusText,
        });
    }

    const message = typeof reason === 'string' ? reason : 'Operation failed',
        error: HttpError = new Error(message, { cause: reason });

    if (!isRecord(reason)) {
        return error;
    }

    if (typeof reason.message === 'string') {
        error.message = reason.message;
    }
    if (typeof reason.status === 'number') {
        error.status = reason.status;
    }
    if (typeof reason.statusCode === 'number') {
        error.statusCode = reason.statusCode;
    }
    if (isHttpResponse(reason.response)) {
        error.response = reason.response;
    } else if (typeof reason.statusCode === 'number') {
        error.response = {
            data: 'body' in reason ? reason.body : reason.data,
            headers: reason.headers,
            status: reason.statusCode,
        };
    }

    return error;
}
