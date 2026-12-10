# RNTL platform integration plan

The platform layer supplies scoped native modules, virtual timers, hardware
back, and inbound URLs for applications rendered with React Native Testing
Library v14. The standard React Native Jest preset provides React Native
component behavior. RNTL and React Navigation own their respective UI and
navigation contracts.

## Platform integration

- Provide one explicit scope from application import through RNTL unmount.
- Register native modules with per-scope factories and route both module
  lookup APIs through that registry.
- Expose clock advancement for application timers and RNTL user interactions.
- Inject hardware back and inbound URLs through scoped subscriptions.
- Keep Jest interception specific to the application imports that need
  platform bindings.

The repository integration verifies this path with the existing navigation and
storage examples. Before making the helper a public package API, validate the
same setup in a separately installed consumer, including resolver
configuration, teardown after failures, and import-time native specs.

## Compatibility and isolation

- Run the RNTL integration in CI across supported Node releases and record the
  tested React, RN, renderer, navigation, and adapter combination.
- Verify repeated scopes, Jest workers, fresh processes, and cleanup when
  work remains pending. Keep application store and module cache boundaries
  explicit.
- Validate a separately developed React Native application through its normal
  imports and record the platform services that it needs.
- Verify Android platform selection, the safe-area behavior needed by pilots,
  and automatic navigator back wiring before adding those guarantees.
- Compare matching flows on a device when available. Record differences in
  event behavior and timings.

## Completion criteria

A consumer can configure Jest and exercise its application with RNTL without
changing business logic. Native factories, timers, and subscriptions are
isolated across tests. The documented dependency combinations pass in CI.
The [compatibility contract](compatibility.md) identifies which behavior the
headless suite verifies and which requires device validation.
