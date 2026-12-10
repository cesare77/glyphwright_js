// Porting di sprite/element/Door.java: il portale d'uscita.
import { Sprite } from '../engine/Sprite.js';
import { ART } from '../art/atlas.js';

const CLOSED = 0;
const HALF_1 = 1;
const HALF_2 = 2;
const HALF_3 = 0; // in Java semiAperta_3 non era inizializzato e valeva 0
const OPEN = 4;

export class Portal extends Sprite {
  constructor(i, j, level) {
    super();
    this.level = level;
    this.x = this.getX_Map(j);
    this.y = this.getY_Map(i);
    this.imageCounter = 0;
    this.opened = false;
    this.closed = true;
    this.startAnimationFlag = false;
    this.openDoorFlag = false;
    this.setImmutable();
    this.setNotVisible();
    this.setActive();
  }

  frame() { return ART.portal?.[this.currentImage]; }

  update() {
    this.startAnimation();
    this.openDoor();
  }

  setClosed() {
    this.closed = true;
    this.setCurrentImage(CLOSED);
    this.opened = false;
  }
  setOpened() { this.opened = true; }
  setNullState() {
    this.startAnimationFlag = false;
    this.openDoorFlag = false;
    this.imageCounter = 0;
  }
  setStartAnimation() {
    this.setNullState();
    this.setVisible();
    this.startAnimationFlag = true;
  }
  setNotStartAnimation() { this.startAnimationFlag = false; }
  setOpeningDoor() { this.openDoorFlag = true; }
  setNotOpeningDoor() { this.openDoorFlag = false; }

  isClosed() { return this.closed; }
  isOpened() { return this.opened; }
  isOnStartAnimation() { return this.startAnimationFlag; }
  isOnOpeningDoor() { return this.openDoorFlag; }

  // Lampeggio iniziale del portale
  startAnimation() {
    if (!this.isOnStartAnimation()) return;
    const c = this.imageCounter;
    if (c === 0) this.setCurrentImage(CLOSED);
    else if (c === 2) this.setCurrentImage(OPEN);
    else if (c === 7) this.setCurrentImage(HALF_1);
    else if (c === 12) this.setCurrentImage(HALF_2);
    else if (c === 15) { this.setCurrentImage(CLOSED); this.setNotStartAnimation(); }
    if (this.isOnStartAnimation()) this.imageCounter++;
  }

  // Apertura del portale dopo la raccolta del sigillo
  openDoor() {
    if (!this.isOnOpeningDoor()) return;
    const c = this.imageCounter;
    if (c === 0) this.setCurrentImage(OPEN);
    else if (c === 5) this.setCurrentImage(CLOSED);
    else if (c === 10) this.setCurrentImage(HALF_1);
    else if (c === 15) this.setCurrentImage(HALF_2);
    else if (c === 20) this.setCurrentImage(HALF_3);
    else if (c === 25) {
      this.setCurrentImage(OPEN);
      this.setNotOpeningDoor();
      this.setOpened();
    }
    if (this.isOnOpeningDoor()) this.imageCounter++;
  }
}
