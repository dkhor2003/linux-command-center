// Server entry point

import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express, { type NextFunction, type Request, type Response } from 'express'
import { HOST, PORT } from './config'
import { checkHost, requireAppHeader } from './guards'
import { systemRouter } from './routes/system'
import { servicesRouter } from './routes/services'
import { commandsRouter } from './routes/commands'

const app = express()

// Express runs app.use and app.get in the order written, 
// so the guards come first and the 404 and error handlers come last.

app.use(checkHost)
app.use('/api', requireAppHeader)

app.get('/api/health', (_req, res) => {
    res.json({ ok: true })
})

app.use('/api/system', systemRouter)
app.use('/api/services', servicesRouter)
app.use('/api/commands', commandsRouter)

// Unknown API paths get a 404 instead of the web app
app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' })
})

// serve the built web app from ../web/dist
const webDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../web/dist')
app.use(express.static(webDist))
app.get('/{*path}', (_req, res, next) => {
    res.sendFile(path.join(webDist, 'index.html'), (error) => error && next())
})

// Any error thrown in a route ends up here as a JSON response
app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error(error)
    res.status(500).json({ error: error.message })
})

app.listen(PORT, HOST, () => {
    console.log(`Command Center API on http://${HOST}:${PORT}`)
})