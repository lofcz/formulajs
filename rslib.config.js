import { readFileSync } from 'node:fs'

import { defineConfig } from '@rslib/core'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
const banner = { js: `/* ${pkg.name} v${pkg.version} */` }

// The declarations come from the JavaScript sources through TypeScript 6. TypeScript 7 (and with it tsrs) types a
// function that reads `arguments` without its rest parameter, so SUM(1, 2) would not compile for a consumer.
const node = (format, filename) => ({
  id: format,
  format,
  source: { entry: { index: './src/index.js' } },
  dts: { distPath: `types/${format}`, autoExtension: true },
  redirect: { dts: { extension: true } },
  output: { target: 'node', distPath: `lib/${format}`, filename: { js: filename } }
})

// The browser bundles carry bessel and jstat inside, so that one script tag is enough.
const browser = (id, filename, output) => ({
  id,
  format: 'umd',
  umdName: 'formulajs',
  banner,
  source: { entry: { formula: './src/index.js' } },
  output: { target: 'web', autoExternal: false, distPath: 'lib/browser', filename: { js: filename }, ...output }
})

export default defineConfig({
  syntax: 'es2020',
  lib: [
    node('esm', 'index.mjs'),
    node('cjs', 'index.cjs'),
    browser('umd', 'formula.js'),
    browser('umd-min', 'formula.min.js', { minify: true, sourceMap: true })
  ]
})
