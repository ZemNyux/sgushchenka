import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig({
  base: './',
  server: { port: 5190, strictPort: true, host: '127.0.0.1' },
  build: {
    rolldownOptions: {
      input: { index: resolve('index.html'), story: resolve('story.html') },
      output: {
        codeSplitting: {
          groups: [
            { name: 'webgl', test: /node_modules[\\/]three/ },
            { name: 'motion', test: /node_modules[\\/]gsap/ }
          ]
        }
      }
    },
    chunkSizeWarningLimit: 650
  }
})
