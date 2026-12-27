import dts from 'rollup-plugin-dts';
import esbuild from 'rollup-plugin-esbuild';

const input = 'src/index.ts';

export default [
    {
        input,
        output: [
            { file: 'dist/index.mjs', format: 'esm', sourcemap: true },
            { file: 'dist/index.cjs', format: 'cjs', sourcemap: true },
        ],
        plugins: [esbuild({ target: 'es2022' })],
    },
    {
        input,
        output: [
            { file: 'dist/index.d.mts', format: 'esm' },
            { file: 'dist/index.d.cts', format: 'esm' },
            { file: 'dist/index.d.ts', format: 'esm' },
        ],
        plugins: [dts()],
    },
];
