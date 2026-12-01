---
trigger: always_on
---
# Agent Orchestration (Antigravity 2.0 Native — ECC Adapted)

## Available Subagents in `.agents/agents/`

Invoke subagents natively using the `invoke_subagent` tool with their exact `TypeName` (no `ecc:` prefix):

```json
{
  "TypeName": "security-reviewer",
  "Role": "REST API & JWT Security Auditor",
  "Prompt": "..."
}
```

| Subagent (`TypeName`) | Purpose | When to Use |
|---|---|---|
| `planner` | Implementation planning | Complex features, multi-file refactors |
| `architect` | System & API architecture | Structural design decisions |
| `tdd-guide` | Test-driven development | New features, bug fixes, edge-case coverage |
| `code-reviewer` | General code quality review | After writing or modifying code |
| `security-reviewer` | OWASP, JWT, RBAC & SQL security | Auth, `/api/v1` endpoints, user inputs, before commits |
| `database-reviewer` | MySQL/SQL schema, pools & transactions | `custodia_sena_db` queries, indexes, migrations |
| `typescript-reviewer` | Strict TypeScript & async safety | `.ts` services, Vite backend middleware, types |
| `react-reviewer` | React 19 hooks, state & render perf | `.tsx` components, modals, portals |
| `a11y-architect` | WCAG 2.2 accessibility & keyboard nav | Forms, dialogs, tables, interactive UI |
| `build-error-resolver` | Minimal-diff TypeScript/Vite repair | When `tsc --noEmit` or `vite build` fails |
| `silent-failure-hunter` | Catch swallowed errors & silent fallbacks | API client, DB sync, async handlers |
| `performance-optimizer` | Bundle, query & render optimization | Large chunks, slow renders, N+1 queries |
| `e2e-runner` | Critical user-flow validation | Login, claim validation, CRUD workflows |
| `refactor-cleaner` | Dead code & duplication cleanup | Codebase maintenance |
| `doc-updater` | Technical & OpenAPI documentation sync | When endpoints, schemas, or roles change |

## Immediate Agent Usage

1. Complex feature requests → `planner` / `architect`
2. React `.tsx` changes → `react-reviewer` (and `a11y-architect` for interactive UI)
3. TypeScript / `/api/v1` backend changes → `typescript-reviewer` + `security-reviewer`
4. MySQL (`custodia_sena_db`) / `database/` changes → `database-reviewer`
5. Build or type errors → `build-error-resolver`

## Parallel Task Execution & Delegation Completion Contract

1. **Always launch independent subagent reviews in parallel** in a single turn (`security-reviewer` + `react-reviewer` + `database-reviewer`).
2. **If you delegate, you own collection.** Wait for subagent notifications, integrate their findings, apply fixes, verify with `tsc --noEmit` and `npm run build`, and return the final consolidated result to the user.
3. **Decompose only when parallel perspectives or context isolation add real value.** Do not re-delegate trivial one-file lookups.
