# ThunderID Project Tracker

A compact Next.js project management demo for ThunderID. It looks like a lightweight Jira board, but the point is IAM: signed-in ThunderID users, organization/project membership, scoped permissions, and AI workflows authorized from ThunderID-issued token claims.

## Features

- ThunderID-protected Next.js App Router shell using the real `@thunderid/nextjs` provider and proxy.
- Organization and project-scoped demo data.
- Visible ThunderID scope model.
- Permission-aware issue board.
- Server-side authorization checks for issue, project, and AI mutations.
- AI assistant powered by Vercel AI SDK and Vercel AI Gateway.
- AI-agent audit log showing actions performed on behalf of users.
- Reproducible ThunderID setup artifact in `thunderid-config/project-tracker.yaml`.

## Run Locally

```bash
pnpm install
```

In a second terminal, import and run ThunderID:

```bash
cd thunderid/v1.0.0-alpha
./thunderid bootstrap -defaults ../../../thunderid-config -admin-password LocalAdmin123!
./start.sh
```

Back in the project root, run Next.js:

```bash
pnpm dev
```

ThunderID runs at `https://localhost:8090`, and its Console is at `https://localhost:8090/console`.

To load the full demo IAM setup, see `docs/thunderid-setup.md`. The app expects the `PROJECT_TRACKER` client from that bundle.

## Demo Users

- `ava.owner` / `AvaOwner123!`: full access, including AI issue creation.
- `milo.manager` / `MiloManager123!`: can create/update issues and authorize AI issue creation.
- `nia.viewer` / `NiaViewer123!`: can read project state, but cannot update issues or let AI create issues.

## AI Examples

Try these prompts in the dashboard assistant:

- `Summarize the blockers in this project.`
- `Create an issue to document the consent copy for AI-created issues.`

Set `AI_GATEWAY_API_KEY` before trying the assistant. Without it, the app shows a clear configuration error instead of pretending to run AI.
