import { Ease } from "./Ease.js";

/**
 * 补间动画管理器：统一注册 / 更新 / 销毁
 * 每个动画绑定目标对象与目标属性，支持缓动、完成回调
 */
export default class Animator {
  constructor() {
    this._anims = [];
  }

  /**
   * 播放一个补间
   * @param {object} target 目标对象
   * @param {object} to 目标属性键值
   * @param {object} opts { duration, timing, onUpdate, onComplete }
   * @returns {Ease} 动画实例
   */
  add(target, to, opts = {}) {
    const ease = new Ease(opts).to(target, to, opts);
    this._anims.push(ease);
    return ease;
  }

  update(dt) {
    for (let i = this._anims.length - 1; i >= 0; i--) {
      const anim = this._anims[i];
      anim.update(dt);
      if (anim.finished) this._anims.splice(i, 1);
    }
  }

  clear() { this._anims = []; }
}
