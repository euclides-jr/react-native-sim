export type View = {
  id: number;
  type: string;
  label?: string;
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
