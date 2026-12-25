import { createApp } from './app.js'
if (process.argv.includes('--dev')) {
  const { build } = await import('vite')
  await build()
}
const instance = await createApp()
const port = Number(process.env.PORT || 3000)
instance.server.listen(port, process.env.HOST || '127.0.0.1', () =>
  console.log(`Krikbuzz Live listening on port ${port}`)
)
for (const signal of ['SIGINT', 'SIGTERM'])
  process.once(signal, async () => {
    await instance.close()
    process.exit(0)
  })
