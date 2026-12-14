import { Node } from "./Base.js";

export class Array2 extends Node {
  constructor(map) {
    super();
    this.map = JSON.parse(JSON.stringify(map));
  }
  step(controller, dt) {
    super.step(controller, dt);
    for (let i = 0; i < this.map.length; i++) {
      for (let j = 0; j < this.map[i].length; j++) {
        this.map[i][j]?.step?.(controller, dt);
      }
    }
  }
  draw(ctx) {
    for (let i = 0; i < this.map.length; i++) {
      for (let j = 0; j < this.map[i].length; j++) {
        this.map[i][j].draw?.(ctx);
      }
    }
  }
  setEngine(engine) {
    super.setEngine(engine);
    for (let i = 0; i < this.map.length; i++) {
      for (let j = 0; j < this.map[i].length; j++) {
        this.map[i][j].setEngine(engine);
      }
    }
  }
}
