import { defineConfig } from '@rstest/core'

export default defineConfig({
  include: ['test/**/*.js'],
  coverage: {
    include: ['src/**/*.js'],
    exclude: ['src/index.js']
  }
})
