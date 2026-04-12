---
name: project_single_command_startup
description: SPY bot must start everything via 1 command, designed to integrate into tt-btc-bot project on DigitalOcean VPS
type: project
---

SPY bot needs a single unified startup command that launches both the FastAPI backend and serves the frontend.

**Why:** The project will be integrated into the tt-btc-bot project on a DigitalOcean VPS. The VPS runs 1 script to start it. Must be composable — callable from the tt-btc-bot project's startup flow.

**How to apply:** All startup logic consolidated into one entry point (e.g., `scripts/start.sh` or a Python CLI). No separate commands for API + frontend. Frontend is pre-built static files served by the API or nginx. The single command should be what systemd calls.
