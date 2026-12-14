/**
 * 通用对象池：复用高频生成/销毁的实体（子弹、敌人、粒子等）
 * - create() 创建新实例；reset(obj) 每次取用时复位
 */
export default class Pool {
  /**
   * @param {Function} create 创建实例的工厂
   * @param {Function} [reset] 复用时的复位函数
   */
  constructor(create, reset) {
    this._create = create;
    this._reset = reset || null;
    this._free = [];
  }

  /** 取一个实例（池里有则复用，否则新建） */
  obtain() {
    const obj = this._free.pop() || this._create();
    this._reset?.(obj);
    return obj;
  }

  /** 回收实例回池中 */
  release(obj) {
    if (obj) this._free.push(obj);
  }

  clear() { this._free = []; }
}
