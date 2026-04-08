// Deprecated local CLI sync stub.
// Linear synchronization should use OpenClaw's native Linear tools / MCP integration
// so that sync works consistently across environments without requiring `linear` CLI.

console.error(
  [
    'sync_task_to_linear.mjs is deprecated.',
    'Use OpenClaw Linear tool based sync instead of local Linear CLI.',
    'See docs/linear-sync-design.md for the current design.'
  ].join(' ')
);
process.exit(1);
