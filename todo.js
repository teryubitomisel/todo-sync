const crypto = require("crypto");

class TodoSync {
  constructor(userId) {
    this.userId = userId;
    this.todos = [];
    this.version = 0;
    this.listeners = [];
  }

  add(text, priority = "medium") {
    const todo = {
      id: crypto.randomUUID(),
      text, priority, done: false,
      created: new Date().toISOString(),
      updated: new Date().toISOString(),
    };
    this.todos.push(todo);
    this.version++;
    this.notify("add", todo);
    return todo;
  }

  toggle(id) {
    const todo = this.todos.find(t => t.id === id);
    if (todo) {
      todo.done = !todo.done;
      todo.updated = new Date().toISOString();
      this.version++;
      this.notify("update", todo);
    }
    return todo;
  }

  remove(id) {
    const idx = this.todos.findIndex(t => t.id === id);
    if (idx >= 0) {
      const [removed] = this.todos.splice(idx, 1);
      this.version++;
      this.notify("remove", removed);
      return removed;
    }
  }

  filter(status) {
    if (status === "done") return this.todos.filter(t => t.done);
    if (status === "pending") return this.todos.filter(t => !t.done);
    return [...this.todos];
  }

  onSync(callback) { this.listeners.push(callback); }
  notify(action, data) { this.listeners.forEach(cb => cb({ action, data, version: this.version })); }

  merge(remoteTodos, remoteVersion) {
    if (remoteVersion <= this.version) return;
    const merged = new Map(this.todos.map(t => [t.id, t]));
    for (const rt of remoteTodos) {
      if (!merged.has(rt.id) || new Date(rt.updated) > new Date(merged.get(rt.id).updated)) {
        merged.set(rt.id, rt);
      }
    }
    this.todos = [...merged.values()];
    this.version = Math.max(this.version, remoteVersion);
  }

  stats() {
    return { total: this.todos.length, done: this.todos.filter(t => t.done).length, pending: this.todos.filter(t => !t.done).length };
  }
}

module.exports = { TodoSync };
