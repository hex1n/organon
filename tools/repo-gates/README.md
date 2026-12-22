# Repository gates

An optional Stop hook for Claude Code and Codex. Before an agent stops, it runs
`docs/tools/run-agent-gates.mjs` in the repositories you name and in their
worktrees. It runs nothing anywhere else. The organon plugin does not register it.

Requirements: Node.js 18.3 or newer and Git.

## Enable a repository

Link the tool with the existing agent tools installer:

```sh
node scripts/install-agent-tools.cjs
node scripts/install-agent-tools.cjs --apply
```

Then add this handler to your own `~/.claude/settings.json` or `~/.codex/hooks.json`.
Merge it with any existing `Stop` entry. Repeat `--repo` for each repository. Use absolute paths.

```json
{
  "hooks": {
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node \"/home/you/.agents/tools/repo-gates/stop-gates.mjs\" --repo \"/path/to/repository\"",
            "timeout": 180
          }
        ]
      }
    ]
  }
}
```

In Codex, review and trust the hook before it can run.

Naming a repository trusts every branch you check out there. Remove its `--repo`
before you check out code that you would not run.

## Contract

- The dispatcher receives the Stop input on stdin and `ASDF_SHARED_JAVA_FORMATTER=1`.
- Exit 0 passes. JSON on stdout goes to the runtime unchanged.
- A nonzero exit blocks the stop and reports `failures` from the dispatcher's JSON, or its last output.
- The hook stops waiting after 170 seconds and blocks. `--timeout-ms` changes this limit.
- A hook without `--repo` blocks and names the missing setting.

Run `node scripts/contract-repo-gates.mjs` after a change.
