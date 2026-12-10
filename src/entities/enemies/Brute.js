// Porting di sprite/enemy/Orco.java: golem che cammina, si ferma sui bordi,
// abbatte i blocchi e carica l'eroe quando lo vede sulla sua stessa riga.
import { Sprite } from '../../engine/Sprite.js';
import { collideWalker } from '../../engine/collide.js';
import { ART } from '../../art/atlas.js';
import { Effects } from '../../render/Effects.js';

const LEFT = 0;
const RIGHT = 1;
const LEFT_RUN = 2;
const RIGHT_RUN = 3;
const LEFT_ACTION = 4;
const RIGHT_ACTION = 5;
const FALL = 6;

const WALK_FRAMES = 6;   // imageSizeJ in Orco.java
const FALL_FRAMES = 2;

export class Brute extends Sprite {
  constructor(i, j, level) {
    super();
    this.level = level;
    this.waitCounter = 0;
    this.counterMovement = 0;
    this.counterImage = 0;
    this.cycleMovement = 1;
    this.cycleImage = 1;
    this.utilityCounter = 0;
    this.waitingUtility = false;
    this.waiting = false;
    this.walking = false;
    this.running = false;
    this.tempRunning = false;
    this.operating = false;
    this.falling = false;
    this.actionBlock = false;
    this.actionEffect = false;
    this.block = null;
    this.x = this.startX = this.getX_Map(j);
    this.y = this.startY = this.getY_Map(i);
    this.setActive();
    this.setVisible();
    this.deltaX = 2;
    this.deltaY = 2;
    this.effect = new Effects(level);
    this.setHavingEffect();
    this.setIntelligence();
    // In Java il golem partiva fermo e camminava solo dopo il primo reStart();
    // qui parte subito come dopo un reStart.
    this.setFalling();
  }

  frame() { return ART.brute?.[this.currentAction]?.[this.currentImage]; }

  reStart() {
    this.setNullState();
    this.tempRunning = false;
    this.actionBlock = false;
    this.actionEffect = false;
    this.setFalling();
    this.x = this.startX;
    this.y = this.startY;
  }

  // ---- stati ----
  setOperating() {
    this.setNullState();
    this.operating = true;
    this.setCurrentAction(this.isLeftTurned() ? LEFT_ACTION : RIGHT_ACTION);
    this.setCurrentImage(0);
  }
  setWaiting() {
    this.setNullState();
    this.waitingUtility = true;
    this.waiting = true;
    this.setCurrentAction(this.isLeftTurned() ? LEFT_ACTION : RIGHT_ACTION);
    this.setCurrentImage(0);
  }
  setWalking() {
    this.setNullState();
    this.cycleImage = 8;
    this.cycleMovement = 5;
    this.walking = true;
    this.setCurrentAction(this.isLeftTurned() ? LEFT : RIGHT);
    this.setCurrentImage(0);
  }
  setRunning() {
    this.setNullState();
    this.tempRunning = false;
    this.running = true;
    this.cycleImage = 5;
    this.cycleMovement = 4;
    this.setCurrentAction(this.isLeftTurned() ? LEFT_RUN : RIGHT_RUN);
    this.setCurrentImage(0);
  }
  setFalling() {
    // Ricorda la direzione: l'animazione di caduta e' unica
    this.facingLeft = this.isLeftTurned();
    this.setNullState();
    this.cycleImage = 4;
    this.cycleMovement = 1;
    this.falling = true;
    this.setCurrentAction(FALL);
    this.setCurrentImage(0);
  }
  setNullState() {
    this.counterMovement = 0;
    this.counterImage = 0;
    this.utilityCounter = 0;
    this.waitCounter = 0;
    this.waitingUtility = false;
    if (this.walking) this.walking = false;
    else if (this.running) this.running = false;
    else if (this.operating) this.operating = false;
    else if (this.falling) this.falling = false;
    else if (this.waiting) this.waiting = false;
  }

  isTargetPlayerOnLeft() {
    const p = this.playerTarget;
    return !!p && p.isVisible() && p.getI() === this.getI() && p.getJ() <= this.getJ();
  }
  isTargetPlayerOnRight() {
    const p = this.playerTarget;
    return !!p && p.isVisible() && p.getI() === this.getI() && p.getJ() >= this.getJ();
  }
  isLeftTurned() {
    const a = this.currentAction;
    if (a === FALL) return !!this.facingLeft;
    return a === LEFT || a === LEFT_RUN || a === LEFT_ACTION;
  }
  isRightTurned() {
    const a = this.currentAction;
    if (a === FALL) return !this.facingLeft;
    return a === RIGHT || a === RIGHT_RUN || a === RIGHT_ACTION;
  }

  update() {
    this.collisionClear();
    collideWalker(this, this.level);
    this.artificialIntelligence();
    this.walk();
    this.fall();
    this.action();
    this.doWaiting();
    this.run();
  }

  reverseDirection() {
    this.currentAction = this.isLeftTurned() ? RIGHT : LEFT;
    this.setWalking();
  }

  castAtWall() {
    this.setOperating();
    this.actionEffect = true;
    if (this.isLeftTurned()) this.effect.setEffectLeft();
    else this.effect.setEffectRight();
    this.effect.setPosition(this.getI(), this.getJ());
  }

  artificialIntelligence() {
    const level = this.level;
    const I = this.getI();
    const J = this.getJ();
    if (!this.collide_down && !this.operating && !this.falling) {
      this.setFalling();
    } else if (this.collide_down &&
      ((this.isLeftTurned() && this.collide_left) || (this.isRightTurned() && this.collide_right)) &&
      !this.operating) {
      const onL = this.isOn_Left_HorizontalBorder();
      const onR = this.isOn_Right_HorizontalBorder();
      if ((!onL && !onR) || (onL && !this.isLeftTurned()) || (onR && !this.isRightTurned())) {
        let target = null;
        if (this.collide_left && level.isBlock(I, J - 1)) target = level.getElement(I, J - 1);
        if (this.collide_right && level.isBlock(I, J + 1)) target = level.getElement(I, J + 1);
        if (target) {
          this.block = target;
          this.setOperating();
          this.actionBlock = true;
          this.block.setTouched();
        } else {
          this.castAtWall();
        }
      } else if ((onL && this.collide_left) || (onR && this.collide_right)) {
        this.castAtWall();
      }
    } else if (!this.isOn_Down_Border()) {
      // Si ferma sul ciglio di una piattaforma
      if (this.isLeftTurned() && this.collide_down && !this.collide_left && !this.collide_downLeft &&
        !this.isOn_Left_HorizontalBorder() && !this.waiting) {
        if (!level.getElement(I + 1, J - 1).isActive() && !this.operating &&
          this.collisionX() <= level.getElement(I, J - 1).collisionMaxX()) this.setWaiting();
      } else if (this.isRightTurned() && this.collide_down && !this.collide_right && !this.collide_downRight &&
        !this.isOn_Right_HorizontalBorder() && !this.waiting) {
        if (!level.getElement(I + 1, J + 1).isActive() && !this.operating &&
          this.collisionMaxX() >= level.getElement(I, J + 1).collisionX()) this.setWaiting();
      }
    }

    // Vede l'eroe sulla stessa riga: si prepara a caricare
    if (this.isLeftTurned() && this.isTargetPlayerOnLeft() && !this.operating &&
      !this.falling && !this.running && !this.waitingUtility) {
      this.tempRunning = true;
      this.setOperating();
    }
    if (this.isRightTurned() && this.isTargetPlayerOnRight() && !this.operating &&
      !this.falling && !this.running && !this.waitingUtility) {
      this.tempRunning = true;
      this.setOperating();
    }
  }

  stepAnimation(frames) {
    this.counterImage = this.counterImage % this.cycleImage;
    if (this.counterImage === 0) {
      this.currentImage = this.utilityCounter % frames;
      if (this.utilityCounter === frames) this.utilityCounter = 0;
      this.utilityCounter++;
    }
    this.counterImage++;
  }

  stepMove(px) {
    this.counterMovement = this.counterMovement % this.cycleMovement;
    if (this.counterMovement === 0) {
      if (this.isLeftTurned()) { if (!this.collide_left) this.x -= px; }
      else if (!this.collide_right) this.x += px;
    }
    this.counterMovement++;
  }

  walk() {
    if (!this.walking) return;
    this.stepAnimation(WALK_FRAMES);
    this.stepMove(1);
  }

  run() {
    if (!this.running) return;
    this.stepAnimation(WALK_FRAMES);
    this.stepMove(2);
  }

  doWaiting() {
    if (!this.waiting) return;
    if (this.utilityCounter === 25) this.reverseDirection();
    else this.utilityCounter++;
  }

  action() {
    if (!this.operating) return;
    const c = this.counterImage;
    if (c === 0) this.setCurrentImage(0);
    else if (c === 7) this.setCurrentImage(1);
    else if (c === 10) this.setCurrentImage(2);
    else if (c === 29) this.setCurrentImage(3);
    if (this.counterImage <= 29) this.counterImage++;
    if (this.counterImage !== 30) return;

    if (this.waitCounter <= 5) { this.waitCounter++; return; }
    if (this.tempRunning) { this.setRunning(); return; }
    if (this.actionBlock && this.block && this.block.isTouched()) {
      this.block.update();
    } else if (this.actionEffect && this.effect.isActive()) {
      this.effect.updateSpriteEffect();
    } else if (!(this.block && this.block.isTouched()) && !this.effect.isActive()) {
      if (this.actionBlock) { this.actionBlock = false; this.setWalking(); }
      else if (this.actionEffect) { this.actionEffect = false; this.reverseDirection(); }
      else this.setWalking(); // in Java restava bloccato in "operating"
    }
  }

  fall() {
    if (!this.falling) return;
    this.counterImage = this.counterImage % this.cycleImage;
    if (this.counterImage === 0) {
      this.currentImage = this.utilityCounter % FALL_FRAMES;
      if (this.utilityCounter === FALL_FRAMES) this.utilityCounter = 0;
      this.utilityCounter++;
    }
    this.counterImage++;
    this.counterMovement = this.counterMovement % this.cycleMovement;
    if (this.counterMovement === 0) {
      if (!this.collide_down) this.y += 3;
      else {
        this.currentAction = this.facingLeft ? LEFT : RIGHT;
        this.setWalking();
      }
    }
  }

  collisionX() { return this.x + 12; }
  collisionMaxX() { return this.x + this.width - 12; }
  collisionY() { return this.y + 6; }
  collisionMaxY() { return this.y + this.height - 3; }
}
