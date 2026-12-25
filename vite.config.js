import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'offline-shell',
      closeBundle() {
        const paths = readdirSync('dist', { recursive: true, withFileTypes: true })
          .filter((f) => f.isFile() && f.name !== 'sw.js')
          .map((f) => f.parentPath.replaceAll('\\', '/').replace(/^dist/, '') + '/' + f.name)
        const hash = createHash('sha256')
        const code = readFileSync('client/sw.js', 'utf8')
        for (const path of paths) hash.update(readFileSync('dist' + path))
        const version = hash.update(code).digest('hex').slice(0, 12)
        writeFileSync(
          'dist/sw.js',
          `const CACHE="krik-${version}",FILES=${JSON.stringify(['/', ...paths])};\n${code}`
        )
      },
    },
  ],
})
