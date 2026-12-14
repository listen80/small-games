import { Spirit } from "Engine";

// 草地图块 - 可以隐藏坦克（绝对坐标，挂在独立草层）
export class Grass extends Spirit {
    constructor(x, y) {
        super({ x, y, w: 1, h: 1 });
    }
    onAppear($engine) {
        this.src($engine.loader.imgs.grass);
    }
}

// 水地图块 - 不可穿透（相对格内坐标，挂在地图格 Group 下）
export class Water extends Spirit {
    constructor() {
        super({ x: 0, y: 0, w: 1, h: 1 });
        this.isPenetrated = false;
    }
    onAppear($engine) {
        this.src($engine.loader.imgs.water);
    }
}

// 墙地图块 - 可以被炮弹摧毁
export class Wall extends Spirit {
    constructor() {
        super({ x: 0, y: 0, w: 1, h: 1 });
        this.defense = 100;
    }
    onAppear($engine) {
        this.src($engine.loader.imgs.wall);
    }
}

// 钢地图块 - 不可被摧毁
export class Steel extends Spirit {
    constructor() {
        super({ x: 0, y: 0, w: 1, h: 1 });
        this.defense = 200;
    }
    onAppear($engine) {
        this.src($engine.loader.imgs.steel);
    }
}

// 冰地图块 - 使坦克滑动（可通行，z=-1）
export class Ice extends Spirit {
    constructor() {
        super({ x: 0, y: 0, w: 1, h: 1, z: -1 });
    }
    onAppear($engine) {
        this.src($engine.loader.imgs.ice);
    }
}

// 基地地图块 - 游戏目标（60×60 素材，占 2×2 格）
export class Home extends Spirit {
    constructor() {
        super({ x: 0, y: 0, w: 2, h: 2 });
    }
    onAppear($engine) {
        this.src($engine.loader.imgs.home);
    }
}
