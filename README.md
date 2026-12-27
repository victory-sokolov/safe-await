# @vsokolov/safe-await

Typed, dependency-free promise and HTTP error handling. Returns `[error, data, status]` instead of requiring a `try/catch` around each operation.

```sh
bun add @vsokolov/safe-await
# or npm install @vsokolov/safe-await
```

```ts
import { safeAwait, safeAwaitFetch } from '@vsokolov/safe-await';

const [error, data] = await safeAwait(() => Promise.resolve({ id: 1 }));
if (!error) console.log(data.id);

const [requestError, user, status] = await safeAwaitFetch<{ id: number }>(
    () => fetch('https://example.com/api/user'),
);
if (requestError) console.error(status, requestError.message);
else console.log(user.id);
```

## API

| Function | Success data | Status |
| --- | --- | --- |
| `safeAwait(input, config?)` | Resolved value; legacy HTTP-shaped values are unwrapped | 200 or the HTTP status |
| `safeAwaitFetch(input, config?)` | JSON, text, Blob or undefined for no body | Response status |
| `safeAwaitAxios(input, config?)` | Original Axios response data | Response status |
| `safeAwaitUndici(input, config?)` | Original Undici body (stream remains unread) | Response status |
| `createSafeAwait(normalizer)` | Custom sync or async normalizer result data | Normalizer status |

Each input accepts a promise/thenable or a callback (including synchronous callbacks). Capture synchronous exceptions by passing a callback, not by calling it before passing its result.

All adapters return `[undefined, data, status]` on success or `[Error, errorData, status]` on failure. Error payloads default to `unknown`; supply an optional second generic on an HTTP adapter for a known error body. The caller is responsible for validating JSON at runtime. Existing Error instances are preserved; other rejection values are wrapped with `cause`. HTTP status outside 200–299 is a failure, even when the underlying client resolves it. Failures with no HTTP status use 500 as a fallback, not an actual server response code. A malformed response uses its actual HTTP status and an Error with the parsing exception as its cause.

The Fetch adapter consumes the body once; JSON includes `+json` media types, text includes `text/*` and XML, and other content becomes a Blob. Empty/no-content responses have undefined data. To retain a raw Fetch Response, use `safeAwait` instead. For Undici, always consume or cancel the returned body yourself (including error bodies) so connections can be reused.

## Error policy and cleanup

`safeAwait` and custom normalizers rethrow native programming errors (`TypeError`, `SyntaxError`, `RangeError`, `ReferenceError`, `EvalError`, `URIError`) by default. HTTP adapters capture these because transport failures can also be native errors. Override with `{ rethrowNativeErrors: true | false }`.

```ts
await safeAwait(() => doWork(), {
    rethrowNativeErrors: false,
    finally: async () => releaseResource(),
});
```

A callback alone is also accepted as the second argument. Cleanup runs once and is awaited on success and failure; cleanup errors propagate.

## Development

```sh
bun install --frozen-lockfile
bun run lint
bun run format:check
bun run typecheck
bun run test:coverage
bun run build
```

The package exports ESM and CommonJS with separate TypeScript declarations. Oxlint and Oxfmt use `@vsokolov/oxc-config`.
