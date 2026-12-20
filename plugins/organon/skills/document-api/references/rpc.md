# Adapter: RPC

Use the approved IDL or published interface for declared operations, messages and wire types.
Identify the version. Leave deployment and enforcement details unconfirmed unless supported separately.

## Interface Discovery

For implementation claims or gaps, trace the exported method through dispatch to its active implementation and models.
Service annotations and generated stubs can locate the entry. A stub alone cannot prove deployment.

## Address And Envelope

Use the gateway's dispatch key when applicable. Otherwise identify the service and method.
Identify the base endpoint from deployment records or configuration. Name missing routing information.

Describe any outer request envelope, dispatch field and business payload.
Include response codes, success flags, messages, data and trace identifiers where defined.
Describe field positions only when the transport requires them.

## Auth

Use declared authentication requirements. For enforcement, check method annotations, gateway filters and interceptors.
If auth remains unknown, mark it `unconfirmed` and name the missing source.

## Requiredness

Use the IDL's presence semantics and defaults. Distinguish declared requirements from observed enforcement.
For enforcement, inspect active validation groups, assertions and defaults. `@Valid` cascades without requiring a non-null object.
Mark unresolved details `unconfirmed`.

## ID Type

Use the wire contract type declared by the interface or model. If persistence uses a different type, document the wire type and mention the mismatch only when it affects callers.
