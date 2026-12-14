/**
 * 轻量事件总线：节点/场景间解耦通信
 */
export default class Bus {
  constructor() {
    this._map = new Map();
  }

  on(event, fn) {
    if (!this._map.has(event)) this._map.set(event, new Set());
    this._map.get(event).add(fn);
    return () => this.off(event, fn);
  }

  off(event, fn) {
    const set = this._map.get(event);
    if (set) set.delete(fn);
  }

  emit(event, payload) {
    const set = this._map.get(event);
    if (!set) return;
    [...set].forEach((fn) => {
      try { fn(payload); } catch (e) { console.error(e); }
    });
  }

  clear() { this._map.clear(); }
}
