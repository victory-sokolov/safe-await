/** Verify the built ESM and CommonJS package exports: bun run test:package. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const packageName: string = '@vsokolov/safe-await';
const esm: typeof import('../src/index') = await import(packageName);
const cjs: typeof import('../src/index') = createRequire(import.meta.url)(packageName);

assert.deepEqual(await esm.safeAwait(Promise.resolve(42)), [undefined, 42, 200]);
assert.deepEqual(await cjs.safeAwait(Promise.resolve(42)), [undefined, 42, 200]);
