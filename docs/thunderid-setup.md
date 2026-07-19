# ThunderID Setup

ThunderID is the auth server for this demo. Locally it runs at:

- Backend: `https://localhost:8090`
- Console: `https://localhost:8090/console`

The app reads identity and authorization from ThunderID-issued tokens through `@thunderid/nextjs`. Local project data is intentionally in memory so the walkthrough stays focused on IAM and AI authorization.

## Load The Demo Bundle

The reproducible IAM setup lives in `thunderid-config/project-tracker.yaml`.

For a fresh local instance, import the bundle once, then start ThunderID:

```bash
cd thunderid/v1.0.0-alpha
./thunderid bootstrap -defaults ../../../thunderid-config -admin-password LocalAdmin123!
./start.sh
```

If ThunderID is already running, stop it before starting the bundled runtime again. The local server starts on `https://localhost:8090`. The Console admin user for this demo instance is `admin` with password `LocalAdmin123!`.

The bundle creates:

- Resource server: `Project Tracker API` with handle `project-tracker`.
- Application: `Project Tracker`, OAuth client ID `PROJECT_TRACKER`.
- Agent: `PROJECT-TRACKER-ASSISTANT`, OAuth client ID `PROJECT_TRACKER_ASSISTANT`.
- Demo users: `ava.owner`, `milo.manager`, and `nia.viewer`.
- Role groups: `Project Tracker Owners`, `Project Tracker Managers`, and `Project Tracker Viewers`.

## Permissions

The resource tree generates these scoped permissions:

- `org:read`
- `project:read`
- `project:create`
- `issue:read`
- `issue:create`
- `issue:update`
- `ai-assistant:use`
- `ai-issue:summarize`
- `ai-issue:create`

The app accepts direct permission claims when ThunderID includes them. It also understands ThunderID group claims for the demo role groups, because the default app token template includes `groups`.

## Environment

`.env.local` is already prepared for the local demo:

```bash
NEXT_PUBLIC_THUNDERID_BASE_URL=https://localhost:8090
NEXT_PUBLIC_THUNDERID_CLIENT_ID=PROJECT_TRACKER
NEXT_PUBLIC_THUNDERID_SCOPES=openid profile email group
THUNDERID_CLIENT_SECRET=project-tracker-local-secret-change-me
THUNDERID_SECRET=local-project-tracker-session-secret-change-before-production
AI_GATEWAY_API_KEY=
AI_GATEWAY_MODEL=openai/gpt-4o-mini
NODE_TLS_REJECT_UNAUTHORIZED=0
```

Set `AI_GATEWAY_API_KEY` before using the assistant. Without it, the route returns a clear configuration error and does not create issues.

## Demo Users

- `ava.owner` / `AvaOwner123!`: owner, all Project Tracker permissions.
- `milo.manager` / `MiloManager123!`: manager, issue create/update plus AI issue creation.
- `nia.viewer` / `NiaViewer123!`: read-only, AI mutations are denied.

## What To Verify

- Unauthenticated users are redirected before reaching `/dashboard` or protected API routes.
- Users only see organizations/projects that map to their ThunderID identity.
- Missing scopes disable UI controls and are checked again in route handlers.
- AI summarize requires `ai-issue:summarize`.
- AI issue creation requires both `ai-issue:create` and `issue:create`.
- Audit events identify human actions separately from `PROJECT-TRACKER-ASSISTANT on behalf of ...`.
