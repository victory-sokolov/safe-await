import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        environment: 'node',
        include: ['tests/**/*.test.ts'],
        coverage: {
            include: ['src/**/*.ts'],
            thresholds: { lines: 85, statements: 85, branches: 75, functions: 85 },
        },
    },
});
