# Linux Command Center

A web control panel for your own Ubuntu machine. It shows live CPU, memory, network and disk usage, lists running processes, lets you start, stop and restart a short list of systemd services, and ranks the shell commands you use most.

Everything runs on the machine it monitors. The app listens on `127.0.0.1` only, so nobody else on your network can reach it.

| Page | What you see |
| --- | --- |
| Overview | Live CPU, memory and network graphs, per-core load, temperature, OS, kernel and uptime |
| Processes | Searchable table of the top 100 processes, sorted by CPU or memory, with a pause button |
| Disks | Usage per mounted disk, plus one stacked bar for all of them |
| Services | Status of Nginx, Docker, SSH and Cron, with start, stop and restart buttons for an approved list |
| Top commands | Your 15 most-used programs, counted from your shell history |

## How it fits together

The project has three folders:

| Folder | What it is | Where it runs |
| --- | --- | --- |
| `server/` | Node + Express + TypeScript API. Reads system data and runs `systemctl`. | `127.0.0.1:4000` |
| `web/` | Vue 3 + Vuetify + Pinia + Vue Router app | Vite on `localhost:5173` in development; served by the API server in production |
| `shared/` | `api.ts`, one TypeScript type per API response | Imported by both sides, never run on its own |

A browser can't read `/proc` or run `systemctl`, which is why there's a separate API server. The browser only ever calls `/api/...` on its own origin: in development Vite forwards those calls to the API server, and in production the API server serves the built Vue app itself, so you end up with one program on one port.

## Requirements

Check these before you start:

- **Ubuntu 22.04 or newer** with systemd. Desktop, server and WSL2 all work. Run `ps -p 1 -o comm=`; it should print `systemd`.
- **Node 22 or newer** and **npm 10 or newer**. Check with `node -v` and `npm -v`.
- **sudo rights** on the machine, but only if you want the service buttons to work. The app itself never runs as root.
- A shell history file (`~/.bash_history` or `~/.zsh_history`) for the Top commands page.

Optional:

- `lm-sensors` (`sudo apt install lm-sensors`) if the Temperature card shows N/A on real hardware.
- `jq` (`sudo apt install jq`) for readable `curl` output while testing the API.
- VS Code with the Vue (Official) extension, if you plan to change the code.

## Quick start (development)

These steps assume the project lives in `~/projects/command-center`. If you put it somewhere else, adjust the paths, including the one in the systemd unit further down.

### 1. Install dependencies

```bash
cd ~/projects/command-center/server && npm install
cd ~/projects/command-center/web && npm install
```

### 2. Choose which services the app may control

Open `server/src/config.ts` and edit `SERVICES` to match what you actually run. Each entry lists the actions allowed for that service:

```ts
export const SERVICES: ServiceConfig[] = [
  { id: 'nginx', label: 'Nginx', unit: 'nginx.service', actions: ['start', 'stop', 'restart'] },
  { id: 'docker', label: 'Docker', unit: 'docker.service', actions: ['start', 'stop', 'restart'] },
  // Restart only: stopping SSH on a remote machine would lock you out.
  { id: 'ssh', label: 'SSH', unit: 'ssh.service', actions: ['restart'] },
  { id: 'cron', label: 'Cron', unit: 'cron.service', actions: ['restart'] },
]
```

A service that isn't installed still appears, greyed out as "not installed". Remove it from the list if you don't want to see it.

### 3. Start the API server

```bash
cd ~/projects/command-center/server
npm run dev
```

You should see `Command Center API on http://127.0.0.1:4000`. In another terminal, check that it answers:

```bash
curl -s http://127.0.0.1:4000/api/health
# {"ok":true}
```

### 4. Start the web app

In a second terminal:

```bash
cd ~/projects/command-center/web
npm run dev
```

Open <http://localhost:5173>. The graphs on the Overview page fill in over the first minute.

Keep both terminals running while you develop. Each one reloads by itself when you save a file.

At this point every page works except the service buttons, which fail with a "Permission denied" message until you complete the next step. That failure is deliberate.

## Let the app start and stop services (sudoers)

Starting or stopping a systemd service needs root. Rather than run the server as root, you give your own user permission to run exactly the `systemctl` commands in `SERVICES`, without a password, and nothing else.

Find your user name and the path to `systemctl`:

```bash
whoami
command -v systemctl   # usually /usr/bin/systemctl
```

Open a new sudoers file with `visudo`. Always use `visudo` here, not a normal editor: it checks the syntax before saving, and a broken sudoers file can stop `sudo` working for everything.

```bash
sudo visudo -f /etc/sudoers.d/command-center
```

Paste the following, replace `YOUR_USER` with the output of `whoami`, and keep exactly one line per action you listed in `SERVICES`:

```
# Command Center: only these exact commands, no password.
Cmnd_Alias COMMAND_CENTER = \
    /usr/bin/systemctl start nginx.service, \
    /usr/bin/systemctl stop nginx.service, \
    /usr/bin/systemctl restart nginx.service, \
    /usr/bin/systemctl start docker.service, \
    /usr/bin/systemctl stop docker.service, \
    /usr/bin/systemctl restart docker.service, \
    /usr/bin/systemctl restart ssh.service, \
    /usr/bin/systemctl restart cron.service

YOUR_USER ALL=(root) NOPASSWD: COMMAND_CENTER
```

The file name must not contain a `.`, or sudo ignores it.

Check that it worked:

```bash
sudo -l                                          # the COMMAND_CENTER alias should be listed
sudo -n systemctl restart cron.service && echo ok
```

**Whenever you change `SERVICES`, change this file too.** The two lists repeat the same rule on purpose: the app decides what to offer, and sudo independently decides what's possible. If the app had a bug, sudo would still refuse anything that isn't in the file.

## Configuration

All settings live in `server/src/config.ts`.

| Setting | Default | What it does |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Address the server listens on. Leave it alone; see [Security](#security). |
| `PORT` | `4000` | Port for the API server. Override with the `PORT` environment variable, e.g. `PORT=4100 npm run dev`. |
| `SERVICES` | Nginx, Docker, SSH, Cron | The only services the app shows or controls, and which actions each allows. |
| `HISTORY_FILES` | `$HISTFILE`, `~/.bash_history`, `~/.zsh_history` | Shell history files for the Top commands page. The first one that exists is used. |
| `IGNORED_FS_TYPES` | `overlay`, `tmpfs`, `devtmpfs`, `squashfs`, `efivarfs` | Filesystem types hidden from the Disks page. |
| `IGNORED_MOUNT_PREFIXES` | `/snap`, `/usr/lib/wsl`, `/mnt/wslg` | Mount points hidden from the Disks page. |

If you change `PORT`, also change the proxy target in `web/vite.config.ts` so the dev server forwards to the right place.

### Keeping Top commands up to date

Bash only writes `~/.bash_history` when a terminal closes, so commands from terminals that are still open won't show up. To save each command as you run it, add this line to the end of `~/.bashrc` and open a new terminal:

```bash
PROMPT_COMMAND="history -a${PROMPT_COMMAND:+; $PROMPT_COMMAND}"
```

Only program names are counted and shown, never their arguments, so passwords or tokens typed on the command line don't end up on the page.

## Running it for everyday use

In development you run two programs. For daily use, build the web app once and let the API server serve it:

```bash
cd ~/projects/command-center/web && npm run build
cd ~/projects/command-center/server && npm start
```

Open <http://127.0.0.1:4000>. `npm run build` type-checks as it builds; if it fails, fix the errors it lists first. Rebuild after every change to the web app.

### Start it automatically at login

The app can run as a systemd **user** service, which runs as you rather than as root.

First find the folder your Node lives in. It differs between apt and nvm installs:

```bash
dirname "$(command -v node)"
# e.g. /usr/bin or /home/you/.nvm/versions/node/v24.13.1/bin
```

Create `~/.config/systemd/user/command-center.service` and replace both `NODE_BIN` placeholders with that folder:

```ini
[Unit]
Description=Linux Command Center

[Service]
WorkingDirectory=%h/projects/command-center/server
Environment=PATH=NODE_BIN:/usr/local/bin:/usr/bin:/bin
ExecStart=NODE_BIN/npm start
Restart=on-failure

[Install]
WantedBy=default.target
```

`%h` is your home folder. `PATH` has to be set because a service doesn't read `~/.bashrc` and wouldn't find Node otherwise, especially with nvm.

Enable and start it:

```bash
systemctl --user daemon-reload
systemctl --user enable --now command-center
systemctl --user status command-center
journalctl --user -u command-center -f    # live logs, Ctrl+C to leave
```

It now starts whenever you log in. To start it at boot before anyone logs in, run `sudo loginctl enable-linger $USER`.

After pulling changes, rebuild and restart:

```bash
cd ~/projects/command-center/web && npm run build
systemctl --user restart command-center
```

### Using it from another computer

Don't change `HOST`. Open an SSH tunnel from the other computer instead:

```bash
ssh -L 4000:127.0.0.1:4000 you@your-ubuntu-machine
```

While that session is open, <http://localhost:4000> on the other computer reaches the Command Center over the encrypted connection, and only people who can log in over SSH can use it.

## Running on WSL2

Everything works on WSL2, with a few differences:

- **systemd must be on.** If `ps -p 1 -o comm=` doesn't print `systemd`, add this to `/etc/wsl.conf`, run `wsl --shutdown` in PowerShell and reopen Ubuntu:

  ```ini
  [boot]
  systemd=true
  ```

- **No temperatures.** WSL can't read hardware sensors, so the Temperature card shows N/A. That's expected.
- **Disks.** WSL's internal mounts are hidden. Your Windows C: drive appears as `/mnt/c` with type `9p`.
- **Opening the app.** Use your Windows browser at <http://localhost:5173> (or <http://localhost:4000> in production). WSL forwards localhost ports to Windows by default.

## Security

The app can restart services on your computer, so it's built so that only you, at this machine, can do that.

- **Localhost only.** The server listens on `127.0.0.1`, never `0.0.0.0`. There is no login screen, so never change this to expose the app. Use an SSH tunnel for remote access.
- **A fixed allowlist.** The server only knows the services in `SERVICES`. An unknown service gets a 404 and a disallowed action gets a 403. Request text is looked up in that list and never passed to a command.
- **No shell.** Commands run through `execFile` with an array of arguments, so nothing in a request can turn into an extra shell command.
- **Narrow sudo.** The server calls `sudo -n`, which fails at once instead of waiting for a password, and the sudoers file allows only the exact commands you listed.
- **Guards against other websites.** A Host header check blocks DNS rebinding, and every non-GET request must carry `X-Requested-By: command-center`, which a cross-site request can't add because the server never grants CORS.

## API

All endpoints are under `/api`. POST requests need the header `X-Requested-By: command-center`.

| Method and path | Returns | Type in `shared/api.ts` |
| --- | --- | --- |
| `GET /api/health` | `{"ok":true}` | |
| `GET /api/system/overview` | CPU, memory, network rate, OS facts | `Overview` |
| `GET /api/system/temperatures` | CPU temperatures, or `available: false` | `Temperatures` |
| `GET /api/system/disks` | One entry per real mounted disk | `Disk[]` |
| `GET /api/system/processes?sort=cpu\|mem&limit=50` | Top processes (limit capped at 200) | `ProcessInfo[]` |
| `GET /api/services` | Status of every service in the allowlist | `ServiceStatus[]` |
| `POST /api/services/:id/:action` | Runs one allowed action, then returns that service's new status | `ServiceStatus` |
| `GET /api/commands/top?limit=15` | Most-used commands from shell history (limit capped at 50) | `TopCommands` |

Errors come back as JSON in the shape `{"error":"..."}`.

Example:

```bash
curl -s 'http://127.0.0.1:4000/api/system/processes?sort=mem&limit=5' | jq
curl -s -X POST -H 'X-Requested-By: command-center' http://127.0.0.1:4000/api/services/cron/restart
```

## Tests and checks

The unit tests cover the pure functions where a small mistake would quietly give wrong numbers: history parsing, `systemctl show` parsing, and the formatting helpers.

```bash
cd ~/projects/command-center/server && npm test && npm run type-check
cd ~/projects/command-center/web && npx vitest run && npm run type-check && npm run lint
```

`npm run test:unit` in `web/` runs Vitest in watch mode and re-runs the tests as you save.

### Available scripts

| Folder | Script | What it does |
| --- | --- | --- |
| `server/` | `npm run dev` | Runs the API and restarts it on save |
| `server/` | `npm start` | Runs the API (and the built web app, if `web/dist` exists) |
| `server/` | `npm run type-check` | Type-checks without running anything |
| `server/` | `npm test` | Runs the unit tests once |
| `web/` | `npm run dev` | Vite dev server on port 5173, proxying `/api` to port 4000 |
| `web/` | `npm run build` | Type-checks and builds into `web/dist` |
| `web/` | `npm run test:unit` | Runs the unit tests in watch mode |
| `web/` | `npm run type-check` | Type-checks the app |
| `web/` | `npm run lint` | Runs ESLint |

## Project structure

```
command-center/
├── shared/
│   └── api.ts                 # the contract: one type per response
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts           # app, guards, routers, static files
│       ├── config.ts          # host, port, service allowlist
│       ├── guards.ts          # Host check, required header
│       ├── lib/               # run, systemctl parsing, history counting (+ tests)
│       └── routes/            # system, services, commands
└── web/
    ├── vite.config.ts         # @shared alias, /api proxy
    └── src/
        ├── App.vue            # layout, starts the metrics store
        ├── services/api.ts    # typed fetch client
        ├── stores/metrics.ts  # live overview + history
        ├── composables/use-polling.ts
        ├── helpers/format.ts  # bytes, uptime, colours (+ tests)
        ├── components/MetricCard.vue
        └── views/             # Overview, Processes, Disks, Services, Commands
```

## Troubleshooting

| Symptom | Likely cause and fix |
| --- | --- |
| Red "API offline" chip and banner | The API server isn't running. Start `npm run dev` in `server/`. If you changed `PORT`, update the proxy target in `web/vite.config.ts`. |
| `{"error":"Forbidden host"}` | You opened the app by machine name or IP address. Use `localhost` or `127.0.0.1`. In development, check that the proxy has `changeOrigin: true`. |
| "Permission denied: add this action to /etc/sudoers.d/command-center" | The sudoers line is missing or doesn't match. Run `sudo -l`; the command must match exactly, including `/usr/bin/systemctl` and the `.service` suffix. |
| A service shows "not installed" | Its unit name is different on your system. Find it with `systemctl list-unit-files '*ssh*'` (put your service's name between the stars), then fix `unit` in `config.ts` and in the sudoers file. |
| Temperature shows N/A on real hardware | Install `lm-sensors` and check that `sensors` prints readings. On WSL and most VMs, N/A is expected. |
| Top commands is missing recent commands | Bash writes history when a terminal closes. Add the `PROMPT_COMMAND` line from [Keeping Top commands up to date](#keeping-top-commands-up-to-date). zsh users: set `HISTFILE` before starting the server if your history isn't in `~/.zsh_history`. |
| WSL: the page doesn't load in the Windows browser | Try <http://127.0.0.1:5173>, or start Vite with `npm run dev -- --host 127.0.0.1`. |
| `EADDRINUSE` when starting the server | Something already uses port 4000, often an old server still running. Find it with `ss -ltnp 'sport = :4000'`; the `pid=` in the output is the process to stop. |
| Editor shows errors on `@shared/...` imports | Check that `web/tsconfig.app.json` includes `../shared/**/*.ts` and has the `@shared/*` path, then run "Vue: Restart Vue and TS servers" from the VS Code command palette. |
| Stopping Docker prints a warning about `docker.socket` | Normal Docker behaviour: the socket starts Docker again the next time something uses it. |