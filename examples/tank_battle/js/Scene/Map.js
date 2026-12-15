import { Group, Text, Array2, Color, TouchPad } from "Engine";
import { GAME_WIDTH, GAME_HEIGHT } from "Data/size.js";

import { maps } from "Data/maps.js";

import { Grass, Water, Steel, Home, Wall, Ice } from "Com/Block.js";
import { Enemy } from "Com/Enemy.js";
import { Player } from "Com/Player.js";

import { Bullet, Boom } from "Com/Tank.js";

export class MapBlock extends Group {
  constructor({ level = 1 } = {}) {
    super();
    this.rect({ x: 2, y: 1 });
    this.level = level;
    this.round = level - 1;
    this.map = maps[this.round % maps.length];
    this.homeDestroyed = false;
  }

  onAppear($engine) {
    this.imgs = $engine.loader.imgs;
    this.createLayers();
    this.createBoard();
    this.createPlayer1P();
    this.createPlayer2P();
    this.createEnemy();
  }

  /** 每帧处理子弹：碰撞墙体 / 坦克 / 基地，越界销毁 */
  step(controller, dt) {
    super.step(controller, dt);
    for (const bullet of this.bulletArray.children()) {
      if (!bullet.visible) continue;
      const hit = this.hitTest(bullet);
      if (hit) {
        if (hit.block) this._hitBlock(bullet, hit.block);
        else if (hit.tank) this._hitTank(bullet, hit.tank);
        continue;
      }
      // 飞出地图边界
      if (!this._inBounds(Math.floor(bullet.x), Math.floor(bullet.y))) {
        bullet.remove();
      }
    }

    // 胜负结算：基地被毁或玩家全灭 → 失败；敌方全灭 → 胜利
    if (this.homeDestroyed || this.playerArray.children().length === 0) {
      this.getEngine().goto("Result", { win: false });
      return;
    }
    if (this.enemyArray.children().length === 0) {
      this.getEngine().goto("Result", { win: true });
      return;
    }
  }

  _hitBlock(bullet, block) {
    const kind = block.constructor.name;
    if (kind === "Steel" || kind === "Water") {
      // 不可摧毁：子弹被挡下，不留毁墙
      bullet.remove();
      return;
    }
    if (kind === "Home") {
      // 基地被击中：爆炸 + 移除，标记失败
      const cell = block.parent().rect();
      this.spawnBoom(cell.x, cell.y, 2, 2);
      bullet.remove();
      block.remove();
      this.homeDestroyed = true;
      return;
    }
    // 普通砖墙：扣防御，可被摧毁
    block.defense -= 100;
    this.spawnBoom(bullet.x, bullet.y, bullet.w, bullet.h);
    if (block.defense < 100) block.remove();
    bullet.remove();
  }

  _hitTank(bullet, tank) {
    this.spawnBoom(tank.x, tank.y, tank.w, tank.h);
    tank.remove();
    bullet.remove();
  }

  /** 格子坐标是否落在地图范围内 */
  _inBounds(x, y) {
    const m = this.map2Array.map;
    return y >= 0 && y < m.length && x >= 0 && x < m[0].length;
  }

  /** 取某格占据的可碰撞块（墙/钢/水/家），草丛/冰不挡 */
  _cellBlock(x, y) {
    if (!this._inBounds(x, y)) return null;
    const row = this.map2Array.map[y];
    const cell = row && row[x];
    if (!cell || !cell.size()) return null;
    const block = cell.find(() => true);
    if (!block || (block.rect().z ?? 0) < 0) return null; // 冰层 z=-1 可通行
    return block;
  }

  /**
   * 移动碰撞：目标矩形（格子坐标）是否被障碍/地图边界挡住
   * @param {object} entity 坦克（未使用，保留签名）
   * @param {{x,y,w,h}} dist 目标矩形（格子）
   * @returns {Array} 命中的障碍块（空数组 = 可移动）
   */
  calcCollisions(entity, dist) {
    const hits = [];
    const x0 = Math.floor(dist.x);
    const y0 = Math.floor(dist.y);
    const x1 = Math.ceil(dist.x + dist.w) - 1;
    const y1 = Math.ceil(dist.y + dist.h) - 1;

    // 越出地图边界视为阻挡（返回一个占位障碍即可）
    if (x0 < 0 || y0 < 0 || x1 >= this.map[0].length || y1 >= this.map.length) {
      hits.push({ constructor: { name: "Boundary" }, rect: () => ({ z: 0 }) });
      return hits;
    }
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const block = this._cellBlock(x, y);
        if (block) hits.push(block);
      }
    }
    return hits;
  }

  /** 子弹命中检测：返回 { block } 或 { tank } */
  hitTest(bullet) {
    const { x, y, w, h } = bullet.bounds();
    const pts = [
      { x: Math.floor(x), y: Math.floor(y) },
      { x: Math.floor(x + w - 1), y: Math.floor(y) },
      { x: Math.floor(x), y: Math.floor(y + h - 1) },
      { x: Math.floor(x + w - 1), y: Math.floor(y + h - 1) },
    ];
    for (const p of pts) {
      const block = this._cellBlock(p.x, p.y);
      if (block) return { block };
    }
    // 坦克命中：按子弹阵营过滤——玩家子弹(isMy)只打敌方，敌方子弹只打玩家，避免友军互伤
    const tanks = bullet.isMy
      ? this.enemyArray.children()
      : this.playerArray.children();
    for (const t of tanks) {
      if (!t.visible) continue;
      const r = t.bounds();
      if (x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y) {
        return { tank: t };
      }
    }
    return null;
  }

  /** 生成一枚爆炸节点并加入爆炸层 */
  spawnBoom(x, y, w, h) {
    const boom = new Boom({
      x, y, w, h,
      destoryProps: {
        img: this.imgs.blast,
        frames: [1, 2, 1, 0],
        interval: 1,
        size: 32,
      },
    });
    this.boomArray.add(boom);
  }

  createFire(player) {
    const bullet = new Bullet({
      x: player.x,
      y: player.y,
      face: player.face,
      keys: player.keys,
      baseSpeed: player.speed,
      isMy: player.isMy,
      img: {
        bullet: this.imgs.bullet,
        blast: this.imgs.blast,
      },
    });
    this.bulletArray.add(bullet);
    this.getEngine().sound.play('attack', { force: true });
  }

  createLayers() {
    this.playerArray = new Group();
    this.enemyArray = new Group();
    this.boomArray = new Group();
    this.bulletArray = new Group();
    this.grassArray = new Group();
    this.info = new Group();

    this.info.rect({ x: 28, y: 26 });
    this.info.add(new Text({}, this.level));
    this.map2Array = new Array2(this.map);

    this.add(
      this.map2Array,
      this.playerArray,
      this.enemyArray,
      this.boomArray,
      this.bulletArray,
      this.grassArray,
      this.info
    );
  }

  createBoard() {
    const map = this.map;
    // 定位基地（9）锚点，计算其 2×2 覆盖格，避免周边墙体按绘制顺序盖住基地贴图
    let hx = -1, hy = -1;
    for (let y = 0; y < map.length; y++) {
      for (let x = 0; x < map[y].length; x++) {
        if (map[y][x] === 9) { hx = x; hy = y; break; }
      }
      if (hx >= 0) break;
    }
    const homeSet = new Set();
    if (hx >= 0) {
      for (let dy = 0; dy < 2; dy++) {
        for (let dx = 0; dx < 2; dx++) homeSet.add((hx + dx) + "," + (hy + dy));
      }
    }

    for (let y = 0; y < map.length; y++) {
      for (let x = 0; x < map[y].length; x++) {
        const current = new Group();
        current.rect({ x, y });
        this.map2Array.map[y][x] = current;
        const inHome = homeSet.has(x + "," + y);

        switch (map[y][x]) {
          case 1:
          case 8:
            if (!inHome) current.add(new Wall());
            break;
          case 2:
            if (!inHome) current.add(new Steel());
            break;
          case 3:
            this.grassArray.add(new Grass(x, y));
            break;
          case 4:
            if (!inHome) current.add(new Water());
            break;
          case 5:
            if (!inHome) current.add(new Ice());
            break;
          case 9:
            current.add(new Home());
            break;
          default:
            break;
        }
      }
    }
  }

  createPlayer1P() {
    const player = new Player(
      "1p",
      8,
      24,
      this.imgs.p1,
      {
        up: "w",
        right: "d",
        down: "s",
        left: "a",
        fire: " ",
      }
    );
    this.playerArray.add(player);
  }

  createPlayer2P() {
    const player = new Player(
      "2p",
      17,
      24,
      this.imgs.p2,
      {
        up: "ArrowUp",
        right: "ArrowRight",
        down: "ArrowDown",
        left: "ArrowLeft",
        fire: "Shift",
      },
      "right"
    );
    this.playerArray.add(player);
  }

  createEnemy() {
    const { imgs } = this;
    this.enemyArray.add(
      new Enemy(0, 0, imgs),
      new Enemy(12, 0, imgs),
      new Enemy(24, 0, imgs)
    );
  }
}

export default class Map extends Group {
  constructor(data = {}) {
    super();
    this.rect({ x: 0, y: 0 });
    this.level = data.level || 1;
    this.map = maps[(this.level - 1) % maps.length];
  }

  onAppear($engine) {
    this.grayBg = new Color({}, "gray");
    this.grayBg.rect({ x: 0, y: 0, w: 32, h: 28 });

    this.blackBg = new Color({}, "black");
    this.blackBg.rect({ x: 2, y: 1, w: 26, h: 26 });

    this.mapBlack = new MapBlock({ level: this.level });
    this.add(this.grayBg, this.blackBg, this.mapBlack);

    // 移动端虚拟方向盘：左侧 WASD，右侧开火
    this.pad = new TouchPad({
      logicalW: GAME_WIDTH,
      logicalH: GAME_HEIGHT,
      btn: 64,
      dpad: [
        { key: 'w', label: '▲', dir: 'up' },
        { key: 'a', label: '◀', dir: 'left' },
        { key: 's', label: '▼', dir: 'down' },
        { key: 'd', label: '▶', dir: 'right' },
      ],
      actions: [{ key: ' ', label: '弹', size: 64 }],
    });
    this.add(this.pad);
  }
}
