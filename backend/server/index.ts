import cors from 'cors'
import cookieParser from 'cookie-parser'
import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import express from 'express'

import { adminUsersRouter } from './routes/adminUsers.js'
import { authRouter } from './routes/auth.js'

dotenv.config()

const app = express()
const port = Number(process.env.SERVER_PORT ?? 5174)
const clientOrigin = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173'
const shouldServeClient = process.env.SERVE_CLIENT === 'true'

app.use(
  cors({
    origin: clientOrigin,
    credentials: true,
  }),
)
app.use(express.json())
app.use(cookieParser())

app.get('/api/health', (_req, res) => {
  res.json({ ok: true })
})

app.use('/api', authRouter)
app.use('/api/admin', adminUsersRouter)

if (shouldServeClient) {
  const distPath = fileURLToPath(
    new URL('../../frontend/dist', import.meta.url),
  )
  app.use(express.static(distPath))
  app.get(/.*/, (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'))
  })
}

app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`Auth API listening on http://localhost:${port}`)
})
