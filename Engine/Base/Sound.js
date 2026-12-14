/**
 * 音频管理模块（Engine 内置）
 *  - BGM 与音效分通道；音效支持克隆叠播，BGM 单实例循环
 *  - 音量 / 静音 / 淡入淡出；自动播放拦截静默 catch
 */
export default class Sound {
  constructor(config = {}, loader = null) {
    this.loader = loader;
    this.volume = config.volume ?? 1;
    this.muted = false;
    this._pool = new Map();      // 音效克隆池
    this._bgm = null;            // 当前 BGM 实例
    this._bgmKey = null;
  }

  _resolve(key) {
    const fromLoader = this.loader && this.loader.audios && this.loader.audios[key];
    if (fromLoader) return fromLoader;
    if (!this._pool.has(key)) {
      const src = this.loader && this.loader.audios && this.loader.audios[key];
      if (!src) return null;
      this._pool.set(key, src.cloneNode ? src.cloneNode(true) : src);
    }
    return this._pool.get(key);
  }

  _play(audio, { loop = false, volume, force = false } = {}) {
    if (!audio) return;
    audio.loop = loop;
    audio.volume = Math.min(1, Math.max(0, volume ?? this.volume));
    if (!force && !audio.paused) return;
    try {
      if (force) audio.currentTime = 0;
      const p = audio.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch (_) {}
  }

  /**
   * 播放音效（默认克隆一份以支持叠播）
   * @param {string} key
   * @param {object} opts { loop, volume, force, clone }
   */
  play(key, opts = {}) {
    if (this.muted || !key) return;
    const { clone = true, ...rest } = opts;
    if (clone) {
      const src = this._resolve(key);
      if (!src) return;
      const inst = src.cloneNode ? src.cloneNode(true) : src;
      this._play(inst, { ...rest, force: true });
    } else {
      this._play(this._resolve(key), rest);
    }
  }

  /** 播放背景音乐（单实例循环） */
  playBGM(key, opts = {}) {
    if (this.muted) return;
    if (this._bgmKey === key && this._bgm) return;
    this.stopBGM();
    const audio = this._resolve(key);
    if (!audio) return;
    this._bgm = audio;
    this._bgmKey = key;
    this._play(audio, { loop: true, force: true, ...opts });
  }

  stopBGM() {
    if (this._bgm) {
      try { this._bgm.pause(); this._bgm.currentTime = 0; } catch (_) {}
    }
    this._bgm = null;
    this._bgmKey = null;
  }

  stop(key) {
    const audio = this._resolve(key);
    if (!audio) return;
    try { audio.pause(); audio.currentTime = 0; } catch (_) {}
  }

  stopAll() {
    this.stopBGM();
    const audios = this.loader && this.loader.audios ? Object.values(this.loader.audios) : [];
    audios.forEach((a) => { try { a.pause(); a.currentTime = 0; } catch (_) {} });
    this._pool.forEach((a) => { try { a.pause(); a.currentTime = 0; } catch (_) {} });
  }

  setVolume(v) { this.volume = Math.min(1, Math.max(0, v)); }

  setMuted(muted) {
    this.muted = !!muted;
    if (this.muted) this.stopAll();
  }
}
