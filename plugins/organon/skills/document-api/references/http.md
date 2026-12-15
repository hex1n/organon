# Adapter: HTTP / REST

An HTTP interface is a method plus a path. Find both in the project's route declarations. Use framework names below as search seeds, not defaults.

## Interface Discovery

+ Start with a current published schema (OpenAPI, JSON Schema, GraphQL SDL) if available. Check it against the route code it describes.
+ Otherwise find the route declarations: controller annotations (Spring `@GetMapping`, ASP.NET `[HttpGet]`, NestJS `@Get`), router registrations (Express, Koa, Gin, chi), or decorators (FastAPI, Flask).
+ Build the full path from all applicable prefixes and the route path. Check gateway prefix, application context or mount path, router or class-level prefix, and method-level path.
+ Verify module layout in the target project. Do not assume a fixed package or directory.
+ Completion criterion: handler, HTTP method, full path, request model, and response model are located.

## Address And Response Wrapper

+ Base URL: read server port, context or mount path, gateway prefix, README, or deployment docs.
+ API line: write `METHOD {baseUrl}{prefix}{path}` or the project profile's equivalent.
+ Check the wrapper fields and status codes the handler and its error handling actually produce. Put the wrapper in conventions. Expand the business payload in the response table. If only a success response is known, mark other responses `unconfirmed`. Do not classify undocumented statuses or tell callers how to handle them.

## Parameter Positions

Include a Position column in HTTP request tables: `path`, `query`, `header`, `cookie`, or `body`. Read the handler binding, such as a parameter annotation, typed extractor, or request property. Follow request body fields to their leaves and mark them `body`.

## Auth

Read existing declarations only: method or class annotations, route guards,
middleware, filters, interceptors, security configuration, and path-prefix
rules. If auth cannot be established, mark it `unconfirmed` and name the missing
source in the document.

## Requiredness

+ Resolve requiredness per concrete route and active parameter binding, including optional parameter types and declared defaults. Document the effective default.
+ A path variable in a matched route template is required. Where a framework lets one handler serve a route without the variable, document the routes separately.
+ Query and header parameters: read the binding's own rule and any validation that can still reject the bound value.
+ Body fields: inspect the validation that runs on this route. Check schema libraries, validation annotations with their groups, deserializers and hand-written checks. A cascade validates a nested object when present. It does not make the object required. Record conditional constraints explicitly.
+ Distinguish an absent request body from an absent, null, or empty field.

## ID Type

Use the wire type declared by the handler signature, schema, or DTO.
