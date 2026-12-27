export { safeAwaitAxios } from './adapters/axios';
export { safeAwaitFetch } from './adapters/fetch';
export { safeAwaitUndici } from './adapters/undici';
export { safeAwait, createSafeAwait } from './safe-await';
export type {
    Awaitable,
    HttpError,
    HttpResponse,
    SafeAwaitConfig,
    SafeAwaitOptions,
    SafeAwaitResult,
    UndiciResponse,
} from './types';
