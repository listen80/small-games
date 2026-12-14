/**
 * Tetris 入口（ES Module）
 *  - 继承引擎 Engine，注册 Loading / Title / Level / Game 场景
 *  - 复用引擎画布、输入与移动端适配；方块本体在 Game 场景内挂载
 */
import { Engine, Node } from "Engine";
import * as config from "./js/config.js";
import Loading from "./js/Scene/Loading.js";
import Title from "./js/Scene/Title.js";
import Level from "./js/Scene/Level.js";
import Game from "./js/Scene/Game.js";

Node.boxSize = config.BOX_SIZE;

export default class TetrisGame extends Engine {
  constructor() {
    super({
      scenes: { Loading, Title, Level, Game },
      config,
      resource: { imgList: config.imgList, audioList: config.audioList },
    });
  }
}

new TetrisGame();
