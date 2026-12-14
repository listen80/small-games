import Style from "../Support/Style.js";
import Loader from "../Support/Loader.js";
import Canvas from "./Canvas.js";
import Sound from "./Sound.js";
import Controller from "./Controller.js";
import Animator from "../Node/Animator.js";
import Bus from "../Support/Bus.js";
import Timer from "../Support/Timer.js";
import Storage from "../Support/Storage.js";
import { Group } from "../Node/Base.js";

/** 游戏状态枚举 */
export const GameState = {
  READY: "ready",
  PLAYING: "playing",
  PAUSED: "paused",
  OVER: "over",
};

export class Engine {
  #scenes = {};
  #lastTime = 0;
  #sceneStack = [];

  constructor(all) {
    const { scenes, config, resource } = all;
    this.all = all;
    this.state = GameState.READY;
    document.__engine = this;

    this.bus = new Bus();
    this.timer = new Timer();
    this.animator = new Animator();
    this.storage = new Storage(config?.namespace || "game");

    this.initBase(config);
    this.#scenes = {};
    this.registryScenes(scenes);
    this.render();
    this.goto(resource ? "Loading" : "Title");
  }

  registryScenes(allScenes) {
    this.#scenes = { ...this.#scenes, ...allScenes };
  }

  /** 切换场景（销毁旧根节点），data 透传给场景构造器 */
  goto(name, data) {
    const Scene = this.#scenes[name];
    if (!Scene) throw new Error(`场景 ${name} 不存在`);

    if (this.renderRoot) {
      this.renderRoot.onHide?.();
      this.destroyTree(this.renderRoot);
    }

    const root = new Scene(data);
    this.renderRoot = root;
    root.setEngine(this);
    this.#sceneStack = [name];
  }

  pushScene(name, data) {
    const Scene = this.#scenes[name];
    if (!Scene) throw new Error(`场景 ${name} 不存在`);
    if (this.renderRoot) this.renderRoot.onHide?.();
    const root = new Scene(data);
    this.renderRoot = root;
    root.setEngine(this);
    this.#sceneStack.push(name);
  }

  popScene(data) {
    this.#sceneStack.pop();
    const prev = this.#sceneStack[this.#sceneStack.length - 1];
    if (prev) this.goto(prev, data);
  }

  destroyTree(node) {
    if (node instanceof Group) {
      [...node.children()].forEach((c) => this.destroyTree(c));
    }
    node.onDestroy?.();
  }

  initBase(config) {
    this.config = config || {};
    this.style = new Style(config);
    this.loader = new Loader(config);
    this.canvaser = new Canvas(config, this.loader);
    this.sound = new Sound(config, this.loader);
    this.controller = new Controller(config);
    this.debug = this.config.debug || {};
  }

  setState(state) { this.state = state; }
  pause() { this.state = GameState.PAUSED; }
  resume() { this.state = GameState.PLAYING; }

  /** 当前鼠标/触屏在逻辑坐标系中的位置 */
  pointer() {
    return this.canvaser.toLogical(this.controller.mouse.x, this.controller.mouse.y);
  }

  render() {
    const render = () => {
      const now = performance.now();
      const dt = now - (this.#lastTime || now);
      this.#lastTime = now;

      this.timer.update(dt);
      this.animator.update(dt);

      if (this.renderRoot && this.state !== GameState.PAUSED) {
        this.renderRoot.step(this.controller, dt);
        this.controller.calc();
      }
      this.canvaser.clear();
      if (this.renderRoot) this.renderRoot.draw(this.canvaser.ctx);

      // FPS 统计与调试浮层
      this.fps = this.fps || { frames: 0, time: 0, value: 0 };
      this.fps.frames++;
      this.fps.time += dt;
      if (this.fps.time >= 1000) {
        this.fps.value = Math.round((this.fps.frames * 1000) / this.fps.time);
        this.fps.frames = 0;
        this.fps.time = 0;
      }
      if (this.debug.showFps) this._drawFps();

      requestAnimationFrame(render);
    };
    render();
  }

  _drawFps() {
    const ctx = this.canvaser.ctx;
    ctx.save();
    ctx.fillStyle = "lime";
    ctx.font = "16px monospace";
    ctx.textAlign = "left";
    ctx.fillText(`FPS: ${this.fps.value}`, 10, 24);
    ctx.restore();
  }
}
