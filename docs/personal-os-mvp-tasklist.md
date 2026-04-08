# Personal OS MVP Task List

Goal: make the system minimally usable end-to-end with the smallest practical scope.

## MVP scope

The MVP flow is:

1. Capture input into Supabase
2. Create a task from captured input or directly
3. Retrieve due tasks
4. Document the flow clearly enough that it can be run manually

## Tasks

- [x] Audit current scripts against the MVP flow and note missing pieces
- [x] Create a single documented happy-path for `capture -> task -> due list`
- [x] Add any missing helper script(s) or CLI improvements needed for the happy-path
- [x] Improve documentation with exact run commands and expected outputs
- [x] Add pragmatic tests for the MVP flow where possible without requiring live DB access
- [x] Verify local consistency (schema/docs/scripts/tests)
- [ ] Commit the MVP changes

## Notes

Prefer small cohesive changes over redesign.
If live Supabase verification is blocked by environment, still make the codepath and docs coherent and explicit about that gap.

## Verification completed

- `npm test` passed
- `npm run db:smoke` passed against live Supabase
- `npm run db:roundtrip` passed against live Supabase
- direct flow verified live with `npm run mvp:run`
- message-derived task flow verified live with `store_message.mjs` + `create_task_from_message.mjs` + `list_due_tasks.mjs`
