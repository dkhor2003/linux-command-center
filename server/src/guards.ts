// Express Middlewares

import type { NextFunction, Request, Response } from "express";
import { PORT } from "./config";

// CORS
const ALLOWED_HOSTS = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`])

// Blocks DNS rebinding, where a web page on another site tricking 
// your browser into calling this server under a different host name
export function checkHost(
    req: Request,
    res: Response,
    next: NextFunction
) {
    if (!ALLOWED_HOSTS.has(req.headers.host ?? '')) {
        return res.status(403).json({ error: 'Forbidden host' })
    }
    next()
}

// Blocks cross site requests, where any other website can make your 
// browser send a plain POST here. A custom header cannot be added 
// cross-site without this server's permission (CORS), which it never
// gives
export function requireAppHeader(
    req: Request,
    res: Response,
    next: NextFunction
) {
    if (req.method !== 'GET' && req.get('X-Requested-By') !== 'command-center') {
        return res.status(403).json({ error: 'Missing X-Requested-By header' })
    }
    next()
}