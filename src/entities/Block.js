// Porting di sprite/element/Block.java: blocco di cristallo creabile/distruttibile.
import { Sprite, ALIVE, DEAD } from '../engine/Sprite.js';
import { ART } from '../art/atlas.js';
import { sfx } from '../audio/Sfx.js';

export const BLOCK_FRAME = { normal: 0, create: 1, destroyNormal: 4, destroyHead: 6, cracked: 7, shards: 8 };

export class Block extends Sprite {
  constructor(i, j, active = false) {
    super();
    this.interstate = false;
    this.touched = false;
    this.headTouched = false;
    this.nullImage = false;
    this.currentDestruction = false;
    this.createCounter = 0;
    this.destroyCounter = 0;
    this.setPositionWithIndex(i, j);
    this.active = active;
    this.visible = active;
    this.state = active ? ALIVE : DEAD;
    this.immutable = false;
  }

  isSolid() { return this.active; }

  frame() { return this.isNullImage() ? null : ART.block?.[this.currentImage]; }

  update() {
    if (this.isTouched()) {
      if (!this.isActive() && !this.isCurrentDestruction()) this.create();
      else if (this.isActive() || this.isCurrentDestruction()) this.destroy();
      else if (this.isInterstate()) this.destroy();
    } else if (this.isHeadTouched()) {
      if (this.isActive() && !this.isInterstate()) this.partialDestroy_1();
      else if (this.isInterstate() || this.isCurrentDestruction()) this.partialDestroy_2();
    }
  }

  // Creazione completa del blocco
  create() {
    const c = this.createCounter;
    if (c === 0) {
      sfx.play('create');
      this.setVisible();
      this.setNullImage();
      this.createCounter++;
    } else if (c === 1) this.createCounter++;
    else if (c === 2) {
      this.currentImage = 1;
      this.setNotNullImage();
      this.createCounter++;
    } else if (c >= 3 && c <= 6) this.createCounter++;
    else if (c === 7) {
      this.currentImage = 2;
      this.createCounter++;
    } else if (c >= 8 && c <= 11) this.createCounter++;
    else if (c === 12) {
      this.currentImage = 3;
      this.createCounter++;
    } else if (c === 13) {
      this.currentImage = 0;
      this.setActive();
      this.setNotTouched();
      this.createCounter = 0;
    }
  }

  // Distruzione completa del blocco
  destroy() {
    const c = this.destroyCounter;
    if (c === 0) {
      sfx.play('break');
      this.setNotActive();
      this.setNotInterstate();
      this.setCurrentDestruction();
      this.setNullImage();
      this.destroyCounter++;
    } else if (c === 1) this.destroyCounter++;
    else if (c === 2) {
      this.setNotNullImage();
      this.setCurrentImage(4);
      this.destroyCounter++;
    } else if (c >= 3 && c <= 6) this.destroyCounter++;
    else if (c === 7) {
      this.setCurrentImage(5);
      this.destroyCounter++;
    } else if (c >= 8 && c <= 11) this.destroyCounter++;
    else if (c === 12) {
      this.setCurrentImage(8);
      this.destroyCounter++;
    } else if (c >= 13 && c <= 14) this.destroyCounter++;
    else if (c === 15) {
      this.setNotVisible();
      this.setNotCurrentDestruction();
      this.setNotTouched();
      this.destroyCounter = 0;
    }
  }

  // Prima testata: il blocco si incrina
  partialDestroy_1() {
    const c = this.destroyCounter;
    if (c === 0) {
      sfx.play('bump');
      this.setCurrentImage(7);
      this.destroyCounter++;
    } else if (c === 1) this.destroyCounter++;
    else if (c === 2) {
      this.setCurrentImage(6);
      this.destroyCounter++;
    } else if (c >= 3 && c <= 8) this.destroyCounter++;
    else if (c === 9) {
      this.setCurrentImage(7);
      this.destroyCounter = 0;
      this.setNotHeadTouched();
      this.setInterState();
    }
  }

  // Seconda testata: il blocco incrinato si rompe
  partialDestroy_2() {
    const c = this.destroyCounter;
    if (c === 0) {
      sfx.play('break');
      this.setCurrentDestruction();
      this.setNullImage();
      this.destroyCounter++;
    } else if (c === 1) this.destroyCounter++;
    else if (c === 2) {
      this.setNotNullImage();
      this.setCurrentImage(8);
      this.destroyCounter++;
    } else if (c >= 3 && c <= 8) this.destroyCounter++;
    else if (c === 9) {
      this.destroyCounter = 0;
      this.setNotHeadTouched();
      this.setNotVisible();
      this.setNotCurrentDestruction();
      this.setNotInterStateWith(DEAD);
    }
  }

  restartActive() {
    this.resetAnimation();
    this.setActive();
    this.setCurrentImage(BLOCK_FRAME.normal);
    this.setVisible();
  }

  restartNotActive() {
    this.resetAnimation();
    this.setNotActive();
    this.setCurrentImage(BLOCK_FRAME.normal);
    this.setNotVisible();
  }

  /** Non presente in Java: evita che un'animazione interrotta da una morte riparta a meta'. */
  resetAnimation() {
    this.touched = false;
    this.headTouched = false;
    this.interstate = false;
    this.nullImage = false;
    this.currentDestruction = false;
    this.createCounter = 0;
    this.destroyCounter = 0;
  }

  setPositionWithIndex(i, j) {
    this.x = this.getX_Map(j);
    this.y = this.getY_Map(i);
  }

  setCurrentDestruction() { this.currentDestruction = true; }
  setNotCurrentDestruction() { this.currentDestruction = false; }
  setNullImage() { this.nullImage = true; }
  setNotNullImage() { this.nullImage = false; }
  setTouched() { this.touched = true; }
  setNotTouched() { this.touched = false; }
  setHeadTouched() { this.headTouched = true; }
  setNotHeadTouched() { this.headTouched = false; }
  setInterState() { this.interstate = true; }
  setNotInterstate() { this.interstate = false; }
  setNotInterStateWith(tempState) {
    this.interstate = false;
    if (tempState === ALIVE) { this.state = ALIVE; this.active = true; }
    else { this.state = DEAD; this.active = false; }
  }

  isCurrentDestruction() { return this.currentDestruction; }
  isNullImage() { return this.nullImage; }
  isInterstate() { return this.interstate; }
  isTouched() { return this.touched; }
  isHeadTouched() { return this.headTouched; }
}
