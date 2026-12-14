/**
 * 本地存档：localStorage 封装，JSON 序列化，带命名空间
 */
export default class Storage {
  constructor(namespace = "game") {
    this.ns = namespace;
  }

  _key(key) { return `${this.ns}:${key}`; }

  set(key, value) {
    try {
      localStorage.setItem(this._key(key), JSON.stringify(value));
      return true;
    } catch (_) { return false; }
  }

  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(this._key(key));
      return raw == null ? fallback : JSON.parse(raw);
    } catch (_) { return fallback; }
  }

  remove(key) {
    try { localStorage.removeItem(this._key(key)); } catch (_) {}
  }

  clear() {
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith(`${this.ns}:`))
        .forEach((k) => localStorage.removeItem(k));
    } catch (_) {}
  }
}
