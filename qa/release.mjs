import { preview } from 'vite'
const site = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
try {
  const { port } = site.httpServer.address()
  process.env.QA_URL = 'http://127.0.0.1:' + port + '/'
  console.log('Testing dist', process.env.QA_URL)
  await import('./check.mjs')
  await import('./a11y.mjs')
  await import('./performance.mjs')
} finally {
  await site.close()
}
