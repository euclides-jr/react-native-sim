type Task = {
  id: number;
  due: number;
  order: number;
  callback: () => unknown;
  interval?: number;
};

// Negative handles cannot collide with Node's positive numeric timer IDs.
let nextHandle = -1;

export class Scheduler {
  private tasks = new Map<number, Task>();
  private order = 0;
  now = 0;

  get pending(): number {
    return this.tasks.size;
  }

  schedule(callback: () => unknown, delay: number, interval?: number): number {
    if (typeof callback !== "function")
      throw new TypeError("Timer callback must be a function");
    if (!Number.isFinite(delay) || delay < 0)
      throw new RangeError("Timer delay must be finite and nonnegative");
    if (!Number.isFinite(this.now + delay))
      throw new RangeError("Virtual timer deadline overflow");
    const id = nextHandle--;

    this.tasks.set(id, {
      id,
      due: this.now + delay,
      order: this.order++,
      callback,
      interval,
    });

    return id;
  }

  cancel(id: number) {
    this.tasks.delete(id);
  }

  next(): Task | undefined {
    return [...this.tasks.values()].sort(
      (a, b) => a.due - b.due || a.order - b.order,
    )[0];
  }

  fire(): unknown {
    const task = this.next();

    if (!task) return;
    this.now = task.due;
    this.tasks.delete(task.id);
    if (task.interval !== undefined) {
      this.tasks.set(task.id, {
        ...task,
        due: task.due + task.interval,
        order: this.order++,
      });
    }

    return task.callback();
  }

  clear() {
    this.tasks.clear();
  }
}
