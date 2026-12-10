export type View = {
  id: number;
  type: string;
  label?: string;
  text?: string;
  testID?: string;
  role?: string;
  name?: string;
  state?: AccessibilityState;
  value?: string;
  hidden: boolean;
  children: View[];
};

export interface Engine {
  commit(root: View): void;
  find(label: string): View;
  reset(): void;
}

export class MemoryEngine implements Engine {
  private root?: View;
  commit(root: View) {
    this.root = structuredClone(root);
  }

  queryAll(query: Query): View[] {
    return selectViews(this.root, query);
  }

  reset() {
    this.root = undefined;
  }

  find(label: string): View {
    const matches: View[] = [];

    function walk(node: View) {
      if (node.hidden) return;
      if (node.label === label) matches.push(node);
      node.children.forEach(walk);
    }

    if (this.root) walk(this.root);
    if (matches.length !== 1)
      throw new Error(`Expected one visible ${label}, found ${matches.length}`);

    return structuredClone(matches[0]);
  }
}

export type AccessibilityState = {
  disabled?: boolean;
  selected?: boolean;
  checked?: boolean | "mixed";
  busy?: boolean;
  expanded?: boolean;
};

export type Query = {
  text?: string;
  testID?: string;
  role?: string;
  name?: string;
  state?: AccessibilityState;
  value?: string;
  exact?: boolean;
  within?: Query;
};

function matches(node: View, query: Query): boolean {
  function textMatches(
    actual: string | undefined,
    expected: string | undefined,
  ) {
    return (
      expected === undefined ||
      (query.exact === false
        ? actual?.includes(expected) === true
        : actual === expected)
    );
  }

  return (
    textMatches(node.text, query.text) &&
    textMatches(node.name, query.name) &&
    (query.testID === undefined || node.testID === query.testID) &&
    (query.role === undefined || node.role === query.role) &&
    (query.value === undefined || node.value === query.value) &&
    Object.entries(query.state ?? {}).every(
      ([key, value]) => node.state?.[key as keyof AccessibilityState] === value,
    )
  );
}

function collect(root: View | undefined, query: Query): View[] {
  const results: View[] = [];
  const scopes = query.within
    ? new Set(collect(root, query.within))
    : undefined;

  function visit(node: View, inScope: boolean) {
    if (node.hidden) return;
    if (inScope && node.type !== "Root" && matches(node, query))
      results.push(node);
    const childInScope = inScope || scopes?.has(node) === true;

    for (const child of node.children) visit(child, childInScope);
  }

  if (root) visit(root, !scopes);

  return results;
}

function describe(node: View) {
  function field(key: string, value: string | undefined) {
    return value === undefined
      ? ""
      : ` ${key}=${JSON.stringify(value.slice(0, 80))}`;
  }

  return (
    node.type +
    field("role", node.role) +
    field("name", node.name ?? node.label) +
    field("testID", node.testID)
  );
}

export class QueryError extends Error {}

export function queryError(
  root: View | undefined,
  query: Query,
  candidates: View[],
  expected: string,
) {
  const excerpt: string[] = [];

  function visit(node: View, depth: number) {
    if (node.hidden || excerpt.length >= 12) return;
    excerpt.push("  ".repeat(Math.min(depth, 8)) + describe(node));
    for (const child of node.children) visit(child, depth + 1);
  }

  if (root) visit(root, 0);

  return new QueryError(
    `Expected ${expected} for ${JSON.stringify(query).slice(0, 240)}, found ${candidates.length}\n` +
      `Candidates (up to 5): ${candidates.slice(0, 5).map(describe).join(", ") || "(none)"}\n` +
      `Visible tree excerpt (up to 12 nodes):\n${excerpt.join("\n") || "(empty)"}`,
  );
}

export function selectViews(root: View | undefined, query: Query): View[] {
  return structuredClone(collect(root, query));
}
