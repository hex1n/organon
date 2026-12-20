# Adapter: HTTP / REST

Identify the HTTP method, full path, inputs and response from the approved operation definition when available.
Use the active route for implementation claims or missing details. Distinguish actual behavior from the documented contract.

## Interface Discovery

For a route in code, combine gateway, application, router and method prefixes.
Check annotations, router registrations or decorators in the target project.
Verify the base URL from the applicable schema, configuration or deployment documents.

## Address And Response Wrapper

Use `METHOD {baseUrl}{prefix}{path}` or the project's equivalent.
Describe the response wrapper once. Include status codes, error payloads and the business result.
When checking behavior, include the handler's error paths.
Mark undocumented responses `unconfirmed`. Do not invent handling for them.

## Parameter Positions

Identify each request field as `path`, `query`, `header`, `cookie` or `body`.
Use the operation schema or active binding. Include nested body fields.

## Auth

Check applicable security declarations and operation overrides.
For enforcement, check route guards, middleware, filters and path rules.
If auth remains unknown, mark it `unconfirmed` and name the missing source.

## Requiredness

Use the schema's presence rules and defaults for the contract.
A path variable is required in its matched route. Document any route without it separately.
Distinguish an absent request body from an absent, null or empty field.

For enforcement, check binding, defaults and active validation, including group selection, deserializers and custom checks.
A bound value can still fail validation. A cascade validates a nested object when present without requiring its presence.
Record conditional constraints explicitly.

## ID Type

Use the wire type declared by the handler signature, schema, or DTO.
