// Explicit Jest bootstrap declarations permit spec lookup before an app mounts.
// They never supply instances, methods, constants, or a fallback for live scopes.
let declarations: ReadonlySet<string> | undefined;

export function declareNativeModuleImports(names: Iterable<string>) {
  declarations = new Set(names);
}

export function hasDeclaredNativeModule(name: string): boolean | undefined {
  return declarations?.has(name);
}

export function declaredNativeModuleNames(): Iterable<string> {
  return declarations ?? [];
}
