import express from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import itemsRoutes from './routes/items.js'
import ExpressError from './assets/expressErrors.js'

const app = express()
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

app.use(express.json())
app.use('/items', itemsRoutes)
app.use(express.static(path.join(rootDir, 'dist')))

app.use((req, res, next) => {
  next(new ExpressError('Not Found', 404))
})

app.use((err, req, res, _next) => {
  res.status(err.status || 500).json({ error: err.message })
})

export default app
