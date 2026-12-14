/**
 * Man Down 入口（ES Module）
 *  - 通过 importmap 映射 Engine 与本地 js 目录
 *  - 继承引擎 Engine，注册 Loading / Title / Level / Game / Clear / GameOver / Win 场景
 */
import { Engine, Node } from "Engine";
import * as config from "./js/config.js";
import Loading from "./js/Scene/Loading.js";
import Title from "./js/Scene/Title.js";
import Level from "./js/Scene/Level.js";
import Game from "./js/Scene/Game.js";
import Clear from "./js/Scene/Clear.js";
import GameOver from "./js/Scene/GameOver.js";
import Win from "./js/Scene/Win.js";

// BOX_SIZE=1：rect 坐标即像素坐标
Node.boxSize = config.BOX_SIZE;

export default class ManDownGame extends Engine {
  constructor() {
    super({
      scenes: { Loading, Title, Level, Game, Clear, GameOver, Win },
      config,
      resource: { imgList: config.imgList, audioList: config.audioList },
    });
  }
}

// 启动
new ManDownGame();
