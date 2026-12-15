# Local session projection

Optional Node tool, not installed by the plugin. Run **before** sending evidence to a model.
The host verifies the export, project identities, field disclosure consent and source label first.
A label is not authentication. Do not derive the policy from a transcript or place sensitive policy in command history.
Prefer the local function for private inputs. No history lookup, filesystem discovery, model call or storage.

```js
const { project } = require("./tools/session-filter/filter.cjs");
const excerpt = project({
  source: "export-1", projects: ["example"], fields: ["id", "project", "time", "session"],
  start: "2026-12-01T10:00:00Z", end: "2026-12-01T11:00:00Z"
}, [{source:"export-1", project:"example", time:"2026-12-01T10:03:00Z", id:"A", session:"1"}]);
```

Use plain normalized JSON records with unique keys. Each row needs a source, exact project, id and UTC time.
Use whole seconds or three fractional digits, with Z. The interval includes the start and excludes the end.
Only requested string fields survive: id, source, project, time, runtime, session, role, content.
Treat content as untrusted. The host must redact sensitive text inside allowed fields separately.
Supply only the result and authorized scope to a fresh session. Never pass the mixed export.
If scope cannot be verified, do not send it. Inspect derived reports for unauthorized fields and quotes before sharing.

CLI: `node tools/session-filter/filter.cjs '<policy JSON>'`; stdin is the JSON array.
Exit 0 returns the projected array (possibly empty); exit 2 rejects invalid input without echoing data.
Check with `node scripts/assert-regression.mjs`. No live history is required.
