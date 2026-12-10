---
name: sim-compatibility
description: Diagnose or extend this simulator's package resolution, React Native adapters, upstream dependency compatibility, and real React Navigation integration. Use for import failures, adapter APIs, loader changes, or dependency upgrades; not ordinary formatting or device UI testing.
---

# Simulator compatibility

Read `docs/compatibility.md` for current support and `src/register.mjs` for the
actual mappings. This workflow adapts Re.Pack's minimal reproductions and
Reanimated's distinction between loaded JS variants and native execution; see
`docs/agent-guidance.md` for pinned sources.

## Establish the boundary

Record the failing import or operation, Node version, installed package versions,
and whether the failure occurs during resolution, module evaluation, mount,
interaction, or teardown. Inspect `node_modules` for the installed implementation
and declarations. Repository HEAD documentation may describe a different version.

Check package exports, extension selection, peer dependencies, and the renderer's
React compatibility line. Verify the file that runs instead of assuming a
`.native` variant or a published entry matches the type declarations.

## Reproduce and change the smallest seam

- Use a bootstrapped Node subprocess for resolver failures and import-time side
  effects. Include ESM and CommonJS when the module-resolution contract covers both.
- Use a mounted component for host behavior. Use normal `react-native` imports and
  official navigation packages for integration coverage, rather than importing a
  shim directly or mocking navigation hooks.
- Fix resolution in the loader, simulated platform behavior in `src/compat`, and
  snapshot/interactions in the runtime. Do not patch consumers to hide a broken
  library contract or alter installed package files.
- Implement a bounded behavior or reject it explicitly. An importable symbol, a
  registered listener, or a method returning successfully does not prove event
  delivery, native layout, gestures, or transitions work.
- Register native module factories through simulation options. Import codegen-style
  specs inside `createSimulator().run()` so import-time lookups have context; test
  cached handles against another simulation to catch retained state. Required
  lookups fail explicitly, while `TurboModuleRegistry.get()` may return `null`.
- For dependency changes, preserve a single compatible React installation and
  regenerate the npm lockfile normally. Review dependency-tree and CI changes.

## Evidence

For a bug, the regression should show the reported failure without the fix and
the intended behavior with it. For added support, test the observable result and
relevant unsupported cases. Re-run the real navigation flow when touching loader
or host primitives. Keep the compatibility table aligned with verified support.

Use the focused bootstrap command from `AGENTS.md`, then `npm run check` before
handoff. Report the failing stage, implementation selected, supported result,
checks run, and any remaining gap. Native claims need separate native evidence;
this workflow does not require starting a simulator for headless changes.
