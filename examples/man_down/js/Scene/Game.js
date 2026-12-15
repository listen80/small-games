/**
 * 主游戏场景 Game
 *  - 维护平台列表 lines 与玩家列表 mans
 *  - 按当前关卡配置推进平台 / 玩家、按间隔生成新平台
 *  - 存活达到目标帧数 → 过关 Clear；全员出局 → 失败 GameOver
 */
import { Group, Color, TouchPad, Text, ProgressBar, randInt, randFloat } from "Engine";
import { Man, MAN_SIZE, LIFE_MAX } from "../Com/man.js";
import {
  BLock, Move, Thorn, Miss, Flip, BLOCK_W,
} from "../Com/platforms.js";
import { LEVELS, FPS } from "../config.js";

const WIDTH = 940;
const HEIGHT = 800;
const PIXEL = -200;         // 初始纵向偏移

export default class Game extends Group {
  /**
   * @param {object} [data]
   * @param {number} [data.players] 玩家数：1 单人，2 双人（默认 2）
   * @param {number} [data.level] 关卡序号（从 1 开始）
   */
  constructor(data = {}) {
    super();
    this.players = data.players || 2;
    this.level = data.level || 1;
    this.conf = LEVELS[this.level - 1] || LEVELS[0];
    this.targetFrames = this.conf.targetSeconds * FPS;

    this.lines = [];
    this.mans = [];
    this.tick = 0;
    this.flag = false;
    this._ended = false;

    // 背景渐变节点（引擎 Color 支持 linear 渐变配置）
    this.bg = new Color(
      { x: 0, y: 0, w: WIDTH, h: HEIGHT },
      {
        type: "linear",
        from: [0, 0],
        to: [0, HEIGHT],
        stops: [[0, "#01b9f5"], [1, "#9dd9ed"]],
      }
    );
    this.add(this.bg);

    // 顶部 HUD：关卡 + 剩余存活时间
    this.hud = new Text(
      { x: WIDTH / 2, y: 52 },
      "",
      { size: 22, color: "#fff", align: "center", baseline: "middle", bold: true }
    );
    this.add(this.hud);
  }

  onAppear(engine) {
    const imgs = engine.loader.imgs;
    this.lineImgs = {
      block: imgs.block, move: imgs.move, thorn: imgs.thorn,
      miss: imgs.block, flip: imgs.flip,
    };
    this.lineAudioKey = {
      block: 'block', thorn: 'thorn',
      miss: 'miss', flip: 'flip', move: null,
    };

    // 按模式生成玩家：1P = A/D（左血条）、2P = 方向键（右血条）
    const man1 = new Man({
      x: this.players === 1 ? WIDTH / 2 - MAN_SIZE : WIDTH / 2 - 64 - 5,
      left: 'a', right: 'd',
      img: imgs.player2,
    });
    this._attachLifeBar(man1, 30);
    this.addMan(man1);
    if (this.players === 2) {
      const man2 = new Man({
        x: WIDTH / 2 + 5, left: 'ArrowLeft', right: 'ArrowRight',
        img: imgs.player1,
      });
      this._attachLifeBar(man2, WIDTH - 210);
      this.addMan(man2);
    }

    // 移动端虚拟方向盘：1P 左下 A/D；双人时 2P 右上方向键
    const pad = new TouchPad({
      logicalW: WIDTH,
      logicalH: HEIGHT,
      btn: 58,
      dpad: [
        { key: 'a', label: '◀', dir: 'left' },
        { key: 'd', label: '▶', dir: 'right' },
      ],
      dpad2: this.players === 2 ? [
        { key: 'ArrowLeft', label: '◀', dir: 'left' },
        { key: 'ArrowRight', label: '▶', dir: 'right' },
      ] : [],
    });
    this.add(pad);

    // 初始普通砖
    const start = new BLock((WIDTH - BLOCK_W) / 2, HEIGHT + PIXEL, this.conf.platformSpeed);
    this.decorate(start, 'block');
    this.addLine(start);
  }

  decorate(line, type) {
    line.img = this.lineImgs[type];
    line.audioKey = this.lineAudioKey[type];
  }

  addLine(line) {
    this.lines.push(line);
    this.add(line);
  }

  removeLine(line) {
    const i = this.lines.indexOf(line);
    if (i >= 0) this.lines.splice(i, 1);
    this.removeChild(line);
  }

  /** 为玩家挂载固定在顶部的血条（场景层持有，不随人物位移） */
  _attachLifeBar(man, x) {
    man.lifeBar = new ProgressBar(
      { x, y: 20, w: 180, h: 20 },
      { bg: "rgba(0,0,0,0.6)", bar: "#f21", border: "#fff", radius: 0 }
    );
    this.add(man.lifeBar);
  }

  addMan(man) {
    this.mans.push(man);
    this.add(man);
  }

  removeMan(man) {
    const i = this.mans.indexOf(man);
    if (i >= 0) this.mans.splice(i, 1);
    this.removeChild(man);
    if (man.lifeBar) {
      this.removeChild(man.lifeBar);
      man.lifeBar = null;
    }
  }

  /** 安全播放音效（走引擎 Sound，兜住自动播放拦截） */
  playAudio(key) {
    if (!key) return;
    this.getEngine().sound.play(key, { force: true });
  }

  /** 按当前关卡权重挑选平台类型 */
  _pickType(ran) {
    const w = this.conf.weights;
    let acc = 0;
    for (const type of ['block', 'move', 'miss', 'flip', 'thorn']) {
      acc += w[type];
      if (ran <= acc) return type;
    }
    return 'block';
  }

  /** 随机生成一块平台（速度随关卡） */
  spawnLine() {
    const ran = randFloat();
    const type = this._pickType(ran);
    const speed = this.conf.platformSpeed;
    let line;
    switch (type) {
      case 'thorn': line = new Thorn(randInt(WIDTH - BLOCK_W), HEIGHT, speed); break;
      case 'move':  line = new Move(randInt(WIDTH - BLOCK_W), HEIGHT, speed);  break;
      case 'miss':  line = new Miss(randInt(WIDTH - BLOCK_W), HEIGHT, speed);   break;
      case 'flip':  line = new Flip(randInt(WIDTH - BLOCK_W), HEIGHT, speed);   break;
      default:      line = new BLock(randInt(WIDTH - BLOCK_W), HEIGHT, speed);  break;
    }
    this.decorate(line, type);
    this.addLine(line);
  }

  /** 过关：还有下一关进 Clear，否则进 Win */
  _win() {
    if (this._ended) return;
    this._ended = true;
    const hasNext = this.level < LEVELS.length;
    const target = hasNext ? "Clear" : "Win";
    this.getEngine().goto(target, {
      players: this.players,
      level: this.level,
      nextLevel: this.level + 1,
    });
  }

  /** 失败：全员出局 */
  _lose() {
    if (this._ended) return;
    this._ended = true;
    this.getEngine().goto("GameOver", { players: this.players, level: this.level });
  }

  step(controller, dt) {
    // 亮帧标记：每 24 帧前 12 帧亮
    this.flag = this.tick % 24 < 12;

    // 平台推进
    for (let i = this.lines.length - 1; i >= 0; i--) {
      this.lines[i].step(controller, dt, this.flag);
    }

    // 失败：全部出局
    if (this.mans.length === 0) {
      this._lose();
      return;
    }

    // 玩家推进 + 刷新血条比例
    for (let i = this.mans.length - 1; i >= 0; i--) {
      const man = this.mans[i];
      man.step(controller, dt);
      man.lifeBar?.setRatio(man.life / LIFE_MAX);
    }

    // 过关判定：存活达到目标帧数
    if (this.tick >= this.targetFrames) {
      this._win();
      return;
    }

    // 更新 HUD 剩余秒数
    const remain = Math.max(0, Math.ceil((this.targetFrames - this.tick) / FPS));
    this.hud.val(`第 ${this.level} 关    剩余 ${remain} 秒`);

    // 按间隔生成新平台
    if (this.tick % this.conf.spawnInterval === 0) this.spawnLine();

    this.tick++;
  }
}
