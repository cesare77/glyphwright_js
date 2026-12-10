// Porting di sprite/Sprite.java
import { TILE, BORDER_X, BORDER_Y, COLS, ROWS } from '../config.js';

export const ALIVE = 1;
export const DEAD = 0;

/** Divisione intera con la semantica di Java (troncamento verso zero). */
export const idiv = (a, b) => Math.trunc(a / b);

export class Sprite {
  constructor() {
    this.state = 0;
    this.x = 0;
    this.y = 0;
    this.startX = 0;
    this.startY = 0;
    this.deltaX = 0;
    this.deltaY = 0;
    this.height = TILE;
    this.width = TILE;
    this.level = null;
    this.tempSprite = null;
    this.playerTarget = null;
    this.effect = null;
    this.currentImage = 0;
    this.currentAction = 0;
    this.intelligence = false;
    this.havingEffect = false;
    this.immutable = false;
    this.active = false;
    this.visible = false;
    this.collisionClear();
  }

  // ---- GET ----
  getX() { return this.x; }
  getY() { return this.y; }
  getJ() { return idiv(this.getXcenter(), this.width); }
  getI() { return idiv(this.getYcenter(), this.height); }
  getXcenter() { return (this.x - BORDER_X) + idiv(this.width, 2); }
  getYcenter() { return (this.y - BORDER_Y) + idiv(this.height, 2); }
  getX_Map(j) { return j * TILE + TILE / 2; }
  getY_Map(i) { return i * TILE + TILE; }

  /** Immagine da disegnare: le sottoclassi la ricavano dall'atlante grafico. */
  frame() { return null; }

  draw(ctx) {
    if (!this.isVisible()) return;
    const img = this.frame();
    if (img) ctx.drawImage(img, this.x, this.y);
  }

  reStart() {}

  // ---- SET ----
  setVisible() { this.visible = true; }
  setNotVisible() { this.visible = false; }
  setActive() { this.state = ALIVE; this.active = true; }
  setNotActive() { this.state = DEAD; this.active = false; }
  setImmutable() { this.immutable = true; }
  setMutable() { this.immutable = false; }
  set_X(x) { this.x = x; }
  set_Y(y) { this.y = y; }
  setCurrentAction(a) { this.currentAction = a; }
  setCurrentImage(i) { this.currentImage = i; }
  setHavingEffect() { this.havingEffect = true; }
  setIntelligence() { this.intelligence = true; }
  setPlayerTarget(p) { this.playerTarget = p; }

  // ---- CONTROLLO ----
  isIntelligence() { return this.intelligence; }
  isHavingEffect() { return this.havingEffect; }
  isVisible() { return this.visible; }
  isImmutable() { return this.immutable; }
  isMutable() { return !this.immutable; }
  isActive() { return this.active; }
  /** Vero se la casella blocca il movimento (Block attivo o SilverBlock in Java). */
  isSolid() { return false; }
  isAlive() { return this.state === ALIVE; }
  isCollideDown() { return this.collide_down; }
  isCollide_AnyUp() { return this.collide_upLeft || this.collide_Up || this.collide_UpRight; }
  isCollide_AnyDown() { return this.collide_down || this.collide_downLeft || this.collide_downRight; }
  isCollide_AnyLeft() { return this.collide_downLeft || this.collide_left || this.collide_upLeft; }
  isCollide_AnyRight() { return this.collide_downRight || this.collide_right || this.collide_UpRight; }
  isOn_Left_HorizontalBorder() { return this.getJ() === 0; }
  isOn_Right_HorizontalBorder() { return this.getJ() === COLS - 1; }
  isOn_Down_Border() { return this.getI() === ROWS - 1; }
  isOn_Up_Border() { return this.getI() === 0; }

  collisionClear() {
    this.collide_upLeft = false;
    this.collide_Up = false;
    this.collide_UpRight = false;
    this.collide_left = false;
    this.collide_right = false;
    this.collide_downLeft = false;
    this.collide_down = false;
    this.collide_downRight = false;
  }

  collision_Horizontal_Avoidance(sprite) {
    if (this.collide_left && !this.isOn_Left_HorizontalBorder()) this.avoidance_Left(sprite);
    else if (this.collide_right && !this.isOn_Right_HorizontalBorder()) this.avoidance_Right(sprite);
  }

  // Le guardie sul numero di passi evitano cicli infiniti se il bersaglio non ha bounding box.
  avoidance_Up(s) { for (let n = 0; n < TILE && this.collisionY() < s.collisionMaxY(); n++) this.y++; }
  avoidance_Down(s) { for (let n = 0; n < TILE && this.collisionMaxY() > s.collisionY(); n++) this.y--; }
  avoidance_Left(s) { for (let n = 0; n < TILE && this.collisionX() < s.collisionMaxX(); n++) this.x++; }
  avoidance_Right(s) { for (let n = 0; n < TILE && this.collisionMaxX() > s.collisionX(); n++) this.x--; }

  moveDown(d) { this.y += d ?? this.deltaY; }

  // Bounding box (le sottoclassi le ridefiniscono)
  collisionX() { return this.x; }
  collisionMaxX() { return this.x + this.width; }
  collisionY() { return this.y; }
  collisionMaxY() { return this.y + this.height; }

  update() {}
}

/**
 * Elemento restituito per caselle fuori dalla mappa: in Java l'accesso
 * avrebbe lanciato ArrayIndexOutOfBoundsException. Si comporta come un muro.
 */
class OutOfBounds extends Sprite {
  constructor() {
    super();
    this.active = false;
    this.immutable = true;
  }
}
export const OUT_OF_BOUNDS = new OutOfBounds();
