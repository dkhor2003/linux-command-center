import { Router } from "express";
import { SERVICES, type ServiceConfig } from "../config";
import { run } from "../lib/run";
import { parseShow } from "../lib/systemctl";
import type { ServiceAction, ServiceStatus } from "../../../shared/api";
import { error } from "node:console";

export const servicesRouter = Router()

const ACTIONS: ServiceAction[] = ['start', 'stop', 'restart']

async function getStatus(service: ServiceConfig): Promise<ServiceStatus> {
    const result = await run('systemctl', [
        'show',
        service.unit,
        '--no-pager',
        '--property=LoadState,ActiveState,SubState,UnitFileState,Description'
    ])

    const props = parseShow(result.stdout)

    return {
        id: service.id,
        label: service.label,
        unit: service.unit,
        installed: result.ok && props.LoadState === 'loaded',
        activeState: props.ActiveState ?? 'unknown',
        subState: props.SubState ?? '',
        enabled: props.UnitFileState ?? '',
        description: props.Description ?? '',
        allowedActions: service.actions
    }
}

servicesRouter.get('/', async (_req, res) => {
    res.json(await Promise.all(SERVICES.map(getStatus)))
})

servicesRouter.post('/:id/:action', async (req, res) => {
    const service = SERVICES.find((each) => each.id === req.params.id)
    const action = ACTIONS.find((each) => each === req.params.action)

    if (!service) return res.status(404).json({ error: 'Unknown service' })
    if (!action || !service.actions.includes(action)) {
        return res.status(403).json({ error: `Action not allowed for ${service.label}` })
    } 

    // -n: never prompt for a password. Without a sudoers rule this fails at once
    const result = await run('sudo', ['-n', 'systemctl', action, service.unit], 30_000)

    if (!result.ok) {
        const needsSudoers = result.stderr.includes('password is required')
        return res.status(500).json({
            error: needsSudoers
                ? 'Permission denied: add this action to /etc/sudoers.d/command-center'
                : result.stderr.trim() || `Could not ${action} ${service.label}`
        })
    }

    res.json(await getStatus(service))
})