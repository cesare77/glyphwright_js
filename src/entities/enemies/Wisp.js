// Porting di sprite/enemy/HGhost.java: spirito che vola in orizzontale
// e, quando sbatte contro un blocco di cristallo, lo dissolve.
import { Sprite } from '../../engine/Sprite.js';
import { collideWalker } from '../../engine/collide.js';
import { ART } from '../../art/atlas.js';
import { Effects } from '../../render/Effects.js';

const LEFT = 0;
const RIGHT = 1;
const LEFT_ACTION = 2;
const RIGHT_ACTION = 3;

export class Wisp extends Sprite {
  constructor(i, j, level) {
    super();
    this.level = level;
    this.counterMovement = 0;
    this.counterImage = 0;
    this.cycleMovement = 0;
    this.utilityCounter = 0;
    this.waitCounter = 0;
    this.flying = false;
    this.operating = false;
    this.block = null;
    this.x = this.startX = this.getX_Map(j);
    this.y = this.startY = this.getY_Map(i);
    this.setActive();
    this.setVisible();
    this.deltaX = 1;
    this.deltaY = 1;
    this.effect = new Effects(level);
    this.setHavingEffect();
    this.setIntelligence();
    this.currentAction = LEFT;
    this.setFlying();
  }

  frame() { return ART.wisp?.[this.currentAction]?.[this.currentImage]; }

  reStart() {
    this.setNullState();
    this.setFlying();
    this.x = this.startX;
    this.y = this.startY;
  }

  setOperating() {
    this.setNullState();
    this.operating = true;
    this.setCurrentAction(this.isLeftTurned() ? LEFT_ACTION : RIGHT_ACTION);
    this.setCurrentImage(0);
  }

  setFlying() {
    this.setNullState();
    this.cycleMovement = 10;
    this.flying = true;
    this.setCurrentAction(this.isLeftTurned() ? LEFT : RIGHT);
    this.setCurrentImage(0);
  }

  setNullState() {
    this.counterMovement = 0;
    this.counterImage = 0;
    this.utilityCounter = 0;
    this.waitCounter = 0;
    this.flying = false;
    this.operating = false;
  }

  isLeftTurned() { return this.currentAction === LEFT || this.currentAction === LEFT_ACTION; }
  isRightTurned() { return this.currentAction === RIGHT || this.currentAction === RIGHT_ACTION; }
  isFlying() { return this.flying; }
  isOperating() { return this.operating; }

  update() {
    this.collisionClear();
    collideWalker(this, this.level);
    this.artificialIntelligence();
    this.fly();
    this.action();
  }

  reverseDirection() {
    this.currentAction = this.isLeftTurned() ? RIGHT : LEFT;
    this.setFlying();
  }

  fly() {
    if (!this.isFlying()) return;
    if (this.counterImage === 0) this.setCurrentImage(0);
    else if (this.counterImage === 11) this.setCurrentImage(1);
    else if (this.counterImage === 17) this.setCurrentImage(2);
    else if (this.counterImage === 23) this.counterImage = -1;
    this.counterImage++;
    this.counterMovement = this.counterMovement % this.cycleMovement;
    if (this.counterMovement !== 0) {
      if (this.isLeftTurned()) { if (!this.collide_left) this.x -= 3; }
      else if (!this.collide_right) this.x += 3;
    }
    this.counterMovement++;
  }

  action() {
    if (!this.isOperating()) return;
    const c = this.counterImage;
    if (c === 0) this.setCurrentImage(0);
    else if (c === 9) this.setCurrentImage(1);
    else if (c === 12) this.setCurrentImage(2);
    else if (c === 17) this.setCurrentImage(3);
    else if (c === 33) { this.reverseDirection(); return; }
    if (c >= 9 && c <= 24 && this.block) this.block.update();
    this.counterImage++;
  }

  artificialIntelligence() {
    const blocked = (this.isLeftTurned() && this.collide_left) || (this.isRightTurned() && this.collide_right);
    if (!blocked || this.isOperating()) return;
    const onL = this.isOn_Left_HorizontalBorder();
    const onR = this.isOn_Right_HorizontalBorder();
    if ((!onL && !onR) || (onL && !this.isLeftTurned()) || (onR && !this.isRightTurned())) {
      let target = null;
      if (this.collide_left && this.level.isBlock(this.getI(), this.getJ() - 1)) {
        target = this.level.getElement(this.getI(), this.getJ() - 1);
      }
      if (this.collide_right && this.level.isBlock(this.getI(), this.getJ() + 1)) {
        target = this.level.getElement(this.getI(), this.getJ() + 1);
      }
      if (target) {
        this.block = target;
        this.setOperating();
        this.block.setTouched();
      } else {
        this.reverseDirection();
      }
    } else if ((onL && this.collide_left) || (onR && this.collide_right)) {
      this.reverseDirection();
    }
  }

  collisionX() { return this.x + 3; }
  collisionMaxX() { return this.x + this.width - 3; }
  collisionY() { return this.y + 3; }
  collisionMaxY() { return this.y + this.height - 3; }
}
