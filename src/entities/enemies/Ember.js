// Porting di sprite/enemy/BlueFlame.java: una fiamma ferma che uccide al contatto.
import { Sprite } from '../../engine/Sprite.js';
import { ART } from '../../art/atlas.js';
import { ROWS } from '../../config.js';

const NORMAL = 0;
const DROP = 1;          // fiamma "spenta" dopo un incantesimo
const MAX_CYCLE_COUNT = 11;
const DROP_CYCLE = 20;
const NORMAL_CYCLE = 28;
const X_COLLISION_ADJ = 18;
const Y_COLLISION_ADJ = 12;

export class Ember extends Sprite {
  constructor(i, j, level) {
    super();
    this.level = level;
    this.count = 0;
    this.cycleCount = 0;
    this.x = this.startX = this.getX_Map(j);
    this.y = this.startY = this.getY_Map(i);
    this.setActive();
    this.setVisible();
  }

  frame() { return ART.ember?.[this.currentAction]?.[this.currentImage]; }

  reStart() {
    this.setNormal();
    this.x = this.startX;
    this.y = this.startY;
  }

  collisionX() { return this.x + X_COLLISION_ADJ; }
  collisionMaxX() { return this.x + this.width - X_COLLISION_ADJ; }
  collisionY() { return this.y + Y_COLLISION_ADJ; }
  collisionMaxY() { return this.y + this.height; }

  update() {
    this.animation();
    this.collide();
    this.gravity();
  }

  animation() {
    if (this.isNormal()) {
      this.count = this.count % NORMAL_CYCLE;
      const frames = { 0: 0, 4: 1, 8: 2, 12: 0, 16: 3, 20: 2, 24: 3 };
      if (this.count in frames) this.setCurrentImage(frames[this.count]);
      this.count++;
    } else {
      this.count = this.count % DROP_CYCLE;
      if (this.count === 0) { this.setCurrentImage(0); this.cycleCount++; }
      else if (this.count === 5) this.setCurrentImage(1);
      else if (this.count === 10) this.setCurrentImage(2);
      else if (this.count === 15) this.setCurrentImage(3);
      this.count++;
      if (this.cycleCount === MAX_CYCLE_COUNT) {
        this.setNormal();
        this.cycleCount = 0;
      }
    }
  }

  collide() {
    if (this.getI() >= ROWS - 1) {
      this.collide_down = this.collisionMaxY() >= this.level.mapHeight;
    } else {
      const below = this.level.getElement(this.getI() + 1, this.getJ());
      if (below.isActive()) {
        if (this.collisionMaxY() >= below.collisionY()) this.collide_down = true;
      } else this.collide_down = false;
    }
  }

  gravity() {
    if (!this.isCollideDown()) {
      if (!this.isNormal()) this.setNormal();
      this.moveDown(3);
    }
  }

  setNormal() { this.currentAction = NORMAL; }
  setDrop() { this.currentAction = DROP; }
  isNormal() { return this.currentAction === NORMAL; }
}
