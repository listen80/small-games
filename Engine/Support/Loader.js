export default class Loader {
  constructor(config = {}) {
    this.imgs = {};
    this.audios = {};
    this.imgBase = config.imgBase || "images/";
    this.audioBase = config.audioBase || "audio/";
  }

  /**
   * 预载图片与音频
   * @param {{imgList:Object, audioList:Object}} resource
   * @param {Function} onDone 全部完成回调
   * @param {Function} [onProgress] 进度回调 (ratio 0~1)
   */
  loadResource({ imgList, audioList }, onDone, onProgress) {
    const entries = [
      ...Object.entries(imgList || {}).map(([k, s]) => ({ kind: "img", key: k, src: s })),
      ...Object.entries(audioList || {}).map(([k, s]) => ({ kind: "audio", key: k, src: s })),
    ];
    const total = entries.length;
    if (total === 0) { onDone && onDone(); return; }

    let done = 0;
    const settle = () => {
      done++;
      onProgress && onProgress(done / total);
      if (done === total) onDone && onDone();
    };

    entries.forEach(({ kind, key, src }) => {
      if (kind === "img") this.loadImage(key, src, settle);
      else this.loadAudio(key, src, settle);
    });
  }

  loadAudio(key, src, fn) {
    const audio = document.createElement("audio");
    const finish = () => { this.audios[key] = audio; fn && fn(); };
    audio.addEventListener("canplaythrough", finish, { once: true });
    audio.addEventListener("error", finish, { once: true });
    audio.src = this.audioBase + src;
  }

  loadImage(key, src, fn) {
    // 复用已缓存的同名图片
    if (this.imgs[key]) { fn && fn(); return; }
    const img = new Image();
    const finish = () => { this.imgs[key] = img; fn && fn(); };
    img.addEventListener("load", finish, { once: true });
    img.addEventListener("error", finish, { once: true });
    img.src = this.imgBase + src;
  }

  /** 取已加载图片 */
  image(key) { return this.imgs[key]; }
  /** 取已加载音频 */
  audio(key) { return this.audios[key]; }
}
