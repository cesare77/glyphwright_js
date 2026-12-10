// Porting di video/VisualEffect.java: scintille, nuvole di comparsa, stella sigillo->portale,
// cerchio di stelle che si chiude sul sigillo.
import { ART } from '../art/atlas.js';
import { COLS, ROWS } from '../config.js';

export const FX = {
  bonus: 0,
  down: 1,
  left: 2,
  right: 3,
  spriteLeft: 4,
  spriteRight: 5,
  puffSigil: 6,   // nuvolaKey
  puffHero: 7,    // nuvolaPlayer
  littleStar: 8,
  bigStar: 9,
  door: 10,
  key: 11,
};

const MAX_STAR_EFFECT = 2;
const MAX_KEY_DOOR_COUNT = 64;
const STAR_SHINE_CYCLE = 5;
const KEY_DOOR_CYCLE = 5;

// Cerchio di stelle. In Java c'erano solo le costanti (starsSize, MaxStarRotationCount,
// starRotationCycle) e l'array stars[], senza il codice che li usasse: l'effetto e' nuovo.
const STARS_SIZE = 16;               // stelle nel cerchio
const MAX_STAR_ROTATION_COUNT = 64;  // tick per chiudere il cerchio
const STAR_ROTATION_RADIUS = 336;    // raggio iniziale in pixel (7 caselle)
// Rotazione a ogni tick: un giro e mezzo mentre il cerchio si chiude. Non deve essere
// un multiplo della distanza tra due stelle (2*PI/16), altrimenti il cerchio sembra fermo.
const STAR_ROTATION_STEP = (Math.PI * 3) / MAX_STAR_ROTATION_COUNT;

export class Effects {
  constructor(level) {
    this.level = level;
    this.visible = false;
    this.effectDown = false;
    this.effectLeft = false;
    this.effectRight = false;
    this.effectBonus = false;
    this.effectSpriteLeft = false;
    this.effectSpriteRight = false;
    this.effectNuvolaKey = false;
    this.effectNuvolaPlayer = false;
    this.effectKeyDoor = false;
    this.starShineFlag = false;
    this.doorEffectFlag = false;
    this.keyEffectFlag = false;
    this.effectDownCounter = 0;
    this.effectLeftCounter = 0;
    this.effectRightCounter = 0;
    this.utility_X_Counter = 0;
    this.utility_Y_Counter = 0;
    this.imageCounter = 0;
    this.utilityCounter = 0;
    this.utilityCycleCounter = 0;
    this.xTarget = 0;
    this.yTarget = 0;
    this.star = { x: 0, y: 0 };
    this.effectStarRotation = false;
    this.effectStarRotationCounter = 0;
    this.starRotationAngle = 0;
    this.stars = Array.from({ length: STARS_SIZE }, () => ({ x: 0, y: 0 }));
    this.currentImage = 0;
    this.currentEffect = 0;
    this.i_effect = 0;
    this.j_effect = 0;
    this.x_effect = 0;
    this.y_effect = 0;
  }

  draw(ctx) {
    if (!this.isVisible()) return;
    if (this.isStarRotationEffect()) {
      const img = ART.fx?.[FX.littleStar]?.[this.currentImage];
      if (img) for (const s of this.stars) ctx.drawImage(img, s.x, s.y);
      return;
    }
    const img = ART.fx?.[this.currentEffect]?.[this.currentImage];
    if (img) ctx.drawImage(img, this.x_effect, this.y_effect);
  }

  // ---- impostazione effetti ----
  setDoorEffect() {
    this.doorEffectFlag = true;
    this.currentEffect = FX.door;
    this.currentImage = 0;
    this.resetCounter();
    this.setEffectCoordinate(this.level.door.getX(), this.level.door.getY());
  }
  setNotDoorEffect() { this.doorEffectFlag = false; this.setNotVisible(); this.resetEffectPosition(); }

  setKeyEffect() {
    this.keyEffectFlag = true;
    this.currentEffect = FX.key;
    this.currentImage = 0;
    this.resetCounter();
    this.setEffectCoordinate(this.level.key.getX(), this.level.key.getY());
  }
  setNotKeyEffect() { this.keyEffectFlag = false; this.setNotVisible(); this.resetEffectPosition(); }

  setNuvolaPlayer(sprite) {
    this.effectNuvolaPlayer = true;
    this.currentEffect = FX.puffHero;
    this.resetCounter();
    this.x_effect = sprite.getX();
    this.y_effect = sprite.getY();
    this.setVisible();
  }
  setNotNuvolaPlayer() { this.effectNuvolaPlayer = false; this.setNotVisible(); }

  setStarShine(x, y) {
    this.setEffectCoordinate(x, y);
    this.starShineFlag = true;
    this.resetCounter();
    this.currentEffect = FX.littleStar;
    this.setVisible();
  }
  setNotStarShine() { this.starShineFlag = false; this.setNotVisible(); }

  /** Sedici stelle in cerchio attorno a (x, y) che ruotano e si stringono fino al centro. */
  setStarRotationEffect(x, y) {
    this.resetCounter();
    this.xTarget = x;
    this.yTarget = y;
    this.effectStarRotation = true;
    this.effectStarRotationCounter = 0;
    this.starRotationAngle = 0;
    this.currentEffect = FX.littleStar;
    this.currentImage = 0;
    this.placeStars();
    this.setVisible();
  }
  setNotStarRotationEffect() {
    this.effectStarRotation = false;
    this.effectStarRotationCounter = 0;
    this.setNotVisible();
  }

  placeStars() {
    const left = 1 - this.effectStarRotationCounter / MAX_STAR_ROTATION_COUNT;
    const r = STAR_ROTATION_RADIUS * left;
    for (let k = 0; k < STARS_SIZE; k++) {
      const a = this.starRotationAngle + (k / STARS_SIZE) * Math.PI * 2;
      this.stars[k].x = Math.round(this.xTarget + Math.cos(a) * r);
      this.stars[k].y = Math.round(this.yTarget + Math.sin(a) * r);
    }
  }

  starRotation() {
    this.effectStarRotationCounter++;
    this.starRotationAngle += STAR_ROTATION_STEP;
    // Le stelle scintillano come quella che va dal portale al sigillo
    this.utilityCounter = this.utilityCounter % KEY_DOOR_CYCLE;
    if (this.utilityCounter === 0) {
      this.currentImage = this.imageCounter % MAX_STAR_EFFECT;
      this.imageCounter++;
    }
    this.utilityCounter++;
    if (this.effectStarRotationCounter >= MAX_STAR_ROTATION_COUNT) this.setNotStarRotationEffect();
    else this.placeStars();
  }

  setNuvolaKey(sprite) {
    this.effectNuvolaKey = true;
    this.currentEffect = FX.puffSigil;
    this.setVisible();
    this.x_effect = sprite.getX();
    this.y_effect = sprite.getY();
    this.resetCounter();
  }
  setNotNuvolaKey() { this.effectNuvolaKey = false; this.setNotVisible(); }

  setKeyDoorEffect(source, target) {
    this.star.x = source.getX();
    this.star.y = source.getY();
    this.xTarget = target.getX();
    this.yTarget = target.getY();
    this.setVisible();
    this.resetCounter();
    this.utility_X_Counter = MAX_KEY_DOOR_COUNT;
    this.utility_Y_Counter = MAX_KEY_DOOR_COUNT;
    this.effectKeyDoor = true;
    this.currentEffect = FX.littleStar;
  }
  setNotKeyDoorEffect() {
    this.effectKeyDoor = false;
    this.setNotVisible();
    this.star.x = 0;
    this.star.y = 0;
    this.xTarget = 0;
    this.yTarget = 0;
  }

  setPosition(i, j) {
    i = Math.max(0, Math.min(ROWS - 1, i));
    j = Math.max(0, Math.min(COLS - 1, j));
    this.i_effect = i;
    this.j_effect = j;
    const el = this.level.getElement(i, j);
    this.x_effect = el.getX();
    this.y_effect = el.getY();
  }
  setEffectCoordinate(x, y) { this.x_effect = x; this.y_effect = y; }
  resetEffectPosition() { this.x_effect = 0; this.y_effect = 0; }
  resetCounter() {
    this.imageCounter = 0;
    this.utilityCounter = 0;
    this.utilityCycleCounter = 0;
    this.utility_X_Counter = 0;
    this.utility_Y_Counter = 0;
  }

  setEffectDown() { this.effectDown = true; this.currentEffect = FX.down; }
  setNotEffectDown() { this.effectDown = false; this.currentImage = 0; }
  setEffectLeft() { this.effectLeft = true; this.currentEffect = FX.left; }
  setNotEffectLeft() { this.effectLeft = false; this.currentImage = 0; }
  setEffectRight() { this.effectRight = true; this.currentEffect = FX.right; }
  setNotEffectRight() { this.effectRight = false; this.currentImage = 0; }
  setEffectSpriteLeft() { this.effectSpriteLeft = true; this.currentEffect = FX.spriteLeft; }
  setNotEffectSpriteLeft() { this.effectSpriteLeft = false; this.currentImage = 0; }
  setEffectSpriteRight() { this.effectSpriteRight = true; this.currentEffect = FX.spriteRight; }
  setNotEffectSpriteRight() { this.effectSpriteRight = false; this.currentImage = 0; }
  setVisible() { this.visible = true; }
  setNotVisible() { this.visible = false; }

  // ---- stato ----
  isOnKeyEffect() { return this.keyEffectFlag; }
  isOnDoorEffect() { return this.doorEffectFlag; }
  isStarShine() { return this.starShineFlag; }
  isKeyDoorEffect() { return this.effectKeyDoor; }
  isStarRotationEffect() { return this.effectStarRotation; }
  isDownEffect() { return this.effectDown; }
  isLeftEffect() { return this.effectLeft; }
  isRightEffect() { return this.effectRight; }
  isBonusEffect() { return this.effectBonus; }
  isSpriteLeftEffect() { return this.effectSpriteLeft; }
  isSpriteRightEffect() { return this.effectSpriteRight; }
  isNuvolaKeyEffect() { return this.effectNuvolaKey; }
  isNuvolaPlayerEffect() { return this.effectNuvolaPlayer; }
  isVisible() { return this.visible; }
  isActive() {
    return this.isBonusEffect() || this.isDownEffect() || this.isLeftEffect() ||
      this.isNuvolaKeyEffect() || this.isNuvolaPlayerEffect() || this.isRightEffect() ||
      this.isSpriteLeftEffect() || this.isSpriteRightEffect() || this.isKeyDoorEffect() ||
      this.isStarRotationEffect() || this.isStarShine() || this.isOnDoorEffect() || this.isOnKeyEffect();
  }

  updateSpriteEffect() {
    if (this.isDownEffect()) this.downEffect();
    else if (this.isLeftEffect()) this.leftEffect();
    else if (this.isRightEffect()) this.rightEffect();
    else if (this.isKeyDoorEffect()) this.keyDoorEffect();
    else if (this.isStarRotationEffect()) this.starRotation();
    else if (this.isStarShine()) this.starShine();
    else if (this.isNuvolaKeyEffect()) this.nuvolaKey();
    else if (this.isNuvolaPlayerEffect()) this.nuvolaPlayer();
    else if (this.isSpriteLeftEffect()) this.spriteLeftEffect();
    else if (this.isSpriteRightEffect()) this.spriteRightEffect();
    else if (this.isOnDoorEffect()) this.doorEffect();
    else if (this.isOnKeyEffect()) this.keyEffect();
  }

  doorEffect() {
    const c = this.imageCounter;
    if (c === 1) this.setVisible();
    else if (c === 6) this.currentImage = 1;
    else if (c === 11) this.setNotDoorEffect();
    if (this.isOnDoorEffect()) this.imageCounter++;
  }

  keyEffect() {
    const c = this.imageCounter;
    if (c === 1) this.setVisible();
    else if (c === 8) this.currentImage = 1;
    else if (c === 15) this.currentImage = 0;
    else if (c === 18) this.setNotKeyEffect();
    if (this.isOnKeyEffect()) this.imageCounter++;
  }

  starShine() {
    this.utilityCounter = this.utilityCounter % STAR_SHINE_CYCLE;
    if (this.utilityCounter === 0) {
      if (this.utilityCycleCounter === 0) { this.currentImage = 0; this.utilityCycleCounter++; }
      else if (this.utilityCycleCounter === 1) { this.currentEffect = FX.bigStar; this.utilityCycleCounter++; }
      else if (this.utilityCycleCounter === 2) { this.currentImage = 1; this.utilityCycleCounter++; }
      else if (this.utilityCycleCounter === 3) this.setNotStarShine();
    }
    if (this.isStarShine()) this.utilityCounter++;
  }

  nuvolaKey() {
    const c = this.imageCounter;
    if (c === 0) this.currentImage = 0;
    else if (c === 1) this.currentImage = 1;
    else if (c === 6) this.currentImage = 2;
    else if (c === 11) this.currentImage = 3;
    else if (c === 13) this.setNotNuvolaKey();
    if (this.isNuvolaKeyEffect()) this.imageCounter++;
  }

  nuvolaPlayer() {
    const c = this.imageCounter;
    if (c === 0) this.currentImage = 0;
    else if (c === 7) {
      this.currentImage = 1;
      this.x_effect -= 27;
      this.y_effect -= 24;
    } else if (c === 13) {
      this.currentImage = 2;
      this.x_effect += 10;
      this.y_effect += 10;
    } else if (c === 17) this.setNotNuvolaPlayer();
    if (this.isNuvolaPlayerEffect()) this.imageCounter++;
  }

  // Le quattro scintille "a vuoto" condividono la stessa temporizzazione.
  sparkTick(counterName, onEnd) {
    const c = this[counterName];
    if (c === 2) this.setVisible();
    else if (c === 10) this.currentImage = 1;
    else if (c === 15) {
      this[counterName] = 0;
      this.setNotVisible();
      onEnd();
      return;
    }
    this[counterName]++;
  }
  downEffect() { this.sparkTick('effectDownCounter', () => this.setNotEffectDown()); }
  leftEffect() { this.sparkTick('effectLeftCounter', () => this.setNotEffectLeft()); }
  rightEffect() { this.sparkTick('effectRightCounter', () => this.setNotEffectRight()); }
  spriteLeftEffect() { this.sparkTick('effectLeftCounter', () => this.setNotEffectSpriteLeft()); }
  spriteRightEffect() { this.sparkTick('effectRightCounter', () => this.setNotEffectSpriteRight()); }

  keyDoorEffect() {
    this.handleKeyDoorMovement();
    if (this.isKeyDoorEffect()) this.keyDoorAnimation();
  }

  // Avvicinamento progressivo della stella al bersaglio (divisione intera come in Java)
  handleKeyDoorMovement() {
    const verticalGap = this.yTarget - this.star.y;
    const horizontalGap = this.xTarget - this.star.x;
    if (this.utility_Y_Counter >= 0 && verticalGap !== 0) {
      const div = this.utility_Y_Counter--;
      const moveY = div === 0 ? verticalGap : Math.trunc(verticalGap / div);
      this.star.y += moveY !== 0 ? moveY : 1;
    }
    if (this.utility_X_Counter >= 0 && horizontalGap !== 0) {
      const div = this.utility_X_Counter--;
      const moveX = div === 0 ? horizontalGap : Math.trunc(horizontalGap / div);
      this.star.x += moveX !== 0 ? moveX : 1;
    }
    const stuck = this.utility_X_Counter < 0 && this.utility_Y_Counter < 0;
    if ((verticalGap === 0 && horizontalGap === 0) || stuck) {
      this.setNotKeyDoorEffect();
      this.setNotVisible();
    }
  }

  keyDoorAnimation() {
    this.setEffectCoordinate(this.star.x, this.star.y);
    this.utilityCounter = this.utilityCounter % KEY_DOOR_CYCLE;
    if (this.utilityCounter === 0) {
      this.currentImage = this.imageCounter % MAX_STAR_EFFECT;
      this.imageCounter++;
    }
    this.utilityCounter++;
  }
}
