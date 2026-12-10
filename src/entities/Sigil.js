// Porting di sprite/element/Key.java: il sigillo che apre il portale.
import { Sprite } from '../engine/Sprite.js';
import { ART } from '../art/atlas.js';

const NORMAL = 0;
const ROTATION = 1;
const Y_ROTATION_ADJUSTMENT = 24;
const X_COLLISION_ADJ = 18;
const Y_COLLISION_ADJ = 12;

export class Sigil extends Sprite {
  constructor(i, j, level) {
    super();
    this.level = level;
    this.x = this.getX_Map(j);
    this.y = this.getY_Map(i);
    this.startX = this.x;
    this.startY = this.y;
    this.rotationCounter = 0;
    this.keyTaked = false;
    this.keyRotation = false;
    this.setCurrentAction(NORMAL);
    this.setImmutable();
    this.setNotVisible();
    this.setActive();
  }

  frame() { return ART.sigil?.[this.currentImage]; }

  update() {
    if (this.isKeyRotation()) this.doKeyRotation();
  }

  collisionX() { return this.x + X_COLLISION_ADJ; }
  collisionMaxX() { return this.x + this.width - X_COLLISION_ADJ; }
  collisionY() { return this.y + Y_COLLISION_ADJ; }
  collisionMaxY() { return this.y + this.height; }

  setNormal() {
    this.set_Y(this.startY);
    this.setCurrentImage(NORMAL);
    this.keyRotation = false;
  }
  setRotation() {
    this.rotationCounter = 0;
    this.set_Y(this.y - Y_ROTATION_ADJUSTMENT);
    this.setCurrentImage(ROTATION);
  }
  setKeyRotation() {
    this.keyRotation = true;
    this.setKeyTaked();
    this.setRotation();
  }
  setNotKeyRotation() { this.keyRotation = false; }
  setKeyTaked() { this.keyTaked = true; }
  setNotKeyTaked() { this.keyTaked = false; }
  isKeyRotation() { return this.keyRotation; }
  isKeyTaked() { return this.keyTaked; }

  // Animazione di rotazione dopo la raccolta (Key.keyRotation)
  doKeyRotation() {
    const c = this.rotationCounter;
    if (c === 0) this.setNotVisible();
    else if (c === 5) { this.setVisible(); this.currentImage++; }
    else if (c >= 7 && c <= 12) this.currentImage++;
    else if (c === 14 || c === 17 || c === 20 || c === 22) this.currentImage++;
    else if (c >= 24 && c <= 25) this.currentImage++;
    else if (c >= 27 && c <= 29) this.currentImage++;
    else if (c === 31) this.setCurrentImage(5);
    else if (c >= 32 && c <= 33) this.currentImage--;
    else if (c === 34) this.setCurrentImage(17);
    else if (c === 36) {
      this.setNotVisible();
      this.setNotKeyRotation();
      this.setNormal();
    }
    if (this.isKeyRotation()) this.rotationCounter++;
  }
}
