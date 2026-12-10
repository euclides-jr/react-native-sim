---
name: sim-runtime-testing
description: Change or verify this simulator's interaction dispatch, text and visibility queries, snapshots, async updates, scheduling, and mount cleanup. Use for runtime semantic bugs or regression tests; not app UI design or migrating a suite to Jest/RNTL.
---

# Runtime semantics and regression tests

Use the existing `node:test` and `node:assert/strict` harness. RNTL's contributor
guides inform these principles, but its Jest matchers, automatic cleanup,
`userEvent`, and fake-timer helpers are not installed here. Read
`docs/compatibility.md` before choosing an expected behavior.

## Choose the evidence

Separate the operation under test: snapshot lookup, accessibility visibility,
single synthetic callback, full user interaction, navigation event, or native
event. Current `press()` and `type()` invoke handlers directly; they do not prove
responder negotiation, bubbling, key-by-key input, or gesture delivery.

For new event semantics, inspect the installed RN component/view configuration
for payload shape and direct versus bubbling dispatch. Do not assume all
user-triggered events bubble. Keep navigation focus/blur distinct from TextInput
focus/blur. Document platform differences rather than inferring them from names.

## Preserve the semantic boundaries

- Query and interaction tests should exercise user-observable labels and state,
  not composite names, fiber internals, or retained snapshot IDs.
- Verify hidden descendants cannot be found or invoked; distinguish accessibility
  hiding from pixel visibility. When adding ARIA support, test its precedence over
  corresponding legacy accessibility props and update the advertised contract.
- Test disabled and read-only rejection with handler counters so a rejected action
  cannot silently invoke the handler first.
- If implementing uncontrolled native state, keep it attached to host lifetime;
  controlled React props take precedence. Do not invent this state for callbacks
  that the API only promises to invoke.
- Keep snapshot/query isolation and replacement/reset semantics observable. New
  engine implementations must preserve the same contract.

## Async and cleanup

Await `mount()`, actions, and `close()`. Put cleanup in `finally`. Runtime APIs own
React's async `act()` boundaries; assertions should observe committed updates.
Do not add nested `act()` in tests to compensate for an unflushed runtime method.

When changing timers or subscriptions, test ordering, cancellation, teardown, and
isolation between mounts at the affected boundary. Prefer controlled clocks and
explicit conditions over arbitrary sleeps. App-context global timeouts, intervals,
immediates, and frame callbacks use the simulation's virtual queue. Advance it
through `app.advanceTime()` or bounded `app.runAllTimers()`; each callback flushes
React before the next deadline. Native promises still use JS microtask checkpoints,
and Date/performance clocks, explicit `node:timers` imports, and host I/O are not
virtualized. Do not introduce Jest fake timers or RNTL cleanup assumptions into
this Node harness. Test async handlers by awaiting dispatch, asserting intermediate
state, then advancing the timer-backed completion.

Run the smallest reproduction first and `npm run check` before handoff. State
what the test proves and what still requires native/device evidence. Pinned
sources and adaptation rationale are in `docs/agent-guidance.md`.
