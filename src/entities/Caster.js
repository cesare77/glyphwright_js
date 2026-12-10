// Fisica e azioni condivise tra l'eroe (Player.java) e il nemico Hexer (Witch.java).
// In Java le due classi avevano lo stesso codice duplicato, con differenze solo
// nei fotogrammi delle animazioni: qui sono parametri (this.anim).
import { Sprite, idiv } from '../engine/Sprite.js';
import { COLS, ROWS } from '../config.js';
import { Block } from './Block.js';
import { Ember } from './enemies/Ember.js';

// Indici delle animazioni (righe dell'atlante)
export const ACT = {
  left: 0, right: 1,
  jumpLeft: 2, jumpRight: 3,       // usate anche per la caduta
  downLeft: 4, downRight: 5,
  actionLeft: 6, actionRight: 7,
  deathLeft: 8, deathRight: 9,
  deathFireLeft: 10, deathFireRight: 11,
  explosion: 12,
};

// Fotogrammi dell'animazione salto/caduta
export const AIR = { prep: 0, rise: 1, move: 2, blocked: 3, bump: 4 };

export class Caster extends Sprite {
  constructor(level, rightTurned, anim) {
    super();
    this.level = level;
    this.anim = anim; // { runFrames, runDelay, crouchFrames }
    this.runCounter = 0;
    this.airRunCounter = 0;
    this.utilityCounter = 0;
    this.deathCounter = 0;
    this.Counter = 0;
    this.imageCounter = 0;
    this.actionCounter = 0;
    this.i_Block = 0;
    this.j_Block = 0;
    this.block = null;
    this.operating = false;
    this.falling = false;
    this.jumping = false;
    this.running = false;
    this.dropped = false;
    this.rightTurned = false;
    this.leftTurned = false;
    this.tempJumping = false;
    this.tempFalling = false;
    this.tempRunning = false;
    this.tempDropped = false;
    this.collisionBlockTraced = false;
    this.collisionSilverBlockTraced = false;
    this.actionMutableTraced = false;
    this.actionImmutableTraced = false;
    this.effectActive = false;
    this.pause = false;
    this.deltaX = 3;
    this.deltaY = 3;
    this.state = 1;
    this.active = true;
    this.visible = false;
    this.setHavingEffect();
    if (rightTurned) {
      this.rightTurned = true;
      this.currentAction = ACT.right;
    } else {
      this.leftTurned = true;
      this.currentAction = ACT.left;
    }
    this.storedAction = this.currentAction;
  }

  // ---- stato ----
  isPaused() { return this.pause; }
  isAnyDying() { return false; }
  isOperating() { return this.operating; }
  isFalling() { return this.falling; }
  isJumping() { return this.jumping; }
  isRunning() { return this.running; }
  isDropped() { return this.dropped; }
  isLeftTurned() { return this.leftTurned; }
  isRightTurned() { return this.rightTurned; }
  isCollisionBlockTraced() { return this.collisionBlockTraced; }
  isCollisionSilverBlockTraced() { return this.collisionSilverBlockTraced; }
  isActionMutableTraced() { return this.actionMutableTraced; }
  isActionImmutableTraced() { return this.actionImmutableTraced; }
  isCollide_Up() { return this.collide_Up; }
  isCollide_UpLeft() { return this.collide_upLeft; }
  isCollide_UpRight() { return this.collide_UpRight; }
  isEffectActive() { return this.effectActive; }

  setPaused() { this.pause = true; }
  setNotPaused() { this.pause = false; }
  setVisualeffect(e) { this.effect = e; }

  resetPosition() {
    this.x = this.startX;
    this.y = this.startY;
  }

  resetState() {
    this.operating = false;
    this.jumping = false;
    this.dropped = false;
    this.running = false;
    this.falling = false;
    this.Counter = 0;
    this.deathCounter = 0;
    this.utilityCounter = 0;
    this.imageCounter = 0;
    this.actionCounter = 0;
    this.runCounter = 0;
    this.airRunCounter = 0;
    this.tempDropped = false;
    this.tempFalling = false;
    this.tempJumping = false;
    this.tempRunning = false;
    this.collisionBlockTraced = false;
    this.collisionSilverBlockTraced = false;
    this.actionMutableTraced = false;
    this.actionImmutableTraced = false;
    this.effectActive = false;
  }

  // Bounding box (identica in Player e Witch)
  collisionX() { return this.x + 9; }
  collisionMaxX() { return this.x + this.width - 9; }
  collisionY() { return this.y + 4; }
  collisionMaxY() { return this.y + this.height - 3; }

  // ---- inversione di direzione ----
  reverseDirection() {
    const crouch = this.anim.crouchFrames && this.dropped;
    if (this.rightTurned) {
      this.rightTurned = false;
      this.leftTurned = true;
      this.currentAction = crouch ? ACT.downLeft : ACT.left;
    } else if (this.leftTurned) {
      this.leftTurned = false;
      this.rightTurned = true;
      this.currentAction = crouch ? ACT.downRight : ACT.right;
    }
    this.currentImage = 0;
  }

  // ---- azione: crea/distrugge il blocco davanti (o in basso se accucciato) ----
  action() {
    if (!this.operating) return;
    const c = this.actionCounter;
    if (c === 0) {
      if (this.running) { this.tempRunning = true; this.running = false; }
      if (this.jumping) { this.tempJumping = true; this.jumping = false; }
      if (this.falling) { this.tempFalling = true; this.falling = false; }
      if (this.dropped) { this.tempDropped = true; this.dropped = false; }
      this.tracciaBlocco();
      if (this.isActionMutableTraced()) {
        this.block = this.level.getElement(this.i_Block, this.j_Block);
        this.block.setTouched();
      }
      this.actionCounter++;
    } else if (c === 1) {
      this.currentAction = this.leftTurned ? ACT.actionLeft : ACT.actionRight;
      this.currentImage = (this.anim.crouchFrames && this.tempDropped) ? 3 : 0;
      this.actionCounter++;
    } else if (c >= 2 && c <= 3) this.actionCounter++;
    else if (c === 4) { this.currentImage++; this.actionCounter++; }
    else if (c >= 5 && c <= 6) this.actionCounter++;
    else if (c === 7) { this.currentImage++; this.actionCounter++; }
    else if (c >= 8 && c <= 14) this.actionCounter++;
    else if (c === 15) {
      this.currentAction = this.leftTurned ? ACT.left : ACT.right;
      this.currentImage = 0;
      this.actionCounter++;
    }

    if (this.actionCounter === 16 && !this.effect.isActive()) {
      this.operating = false;
      if (this.tempRunning) { this.running = true; this.tempRunning = false; }
      if (this.tempJumping) { this.jumping = true; this.tempJumping = false; }
      if (this.tempFalling) { this.falling = true; this.tempFalling = false; }
      if (this.tempDropped) { this.dropped = true; this.tempDropped = false; }
      this.actionCounter = 0;
    }
    if (this.isActionMutableTraced()) this.block.update();
    if (this.isEffectActive()) this.effect.updateSpriteEffect();
    if (this.actionCounter === 0) {
      if (this.isActionMutableTraced()) {
        this.actionMutableTraced = false;
        this.collision_Horizontal_Avoidance(this.block);
      } else {
        this.actionImmutableTraced = false;
      }
      this.effectActive = false;
    }
  }

  /** Bersaglio dell'azione nella casella (i_Block, j_Block): blocco, nemico o elemento fisso. */
  tracciaBlocco() {
    const level = this.level;
    const down = this.tempDropped;
    this.i_Block = this.getI() + (down ? 1 : 0);
    this.j_Block = this.getJ() + (this.isLeftTurned() ? -1 : 1);
    const i = this.i_Block;
    const j = this.j_Block;

    if (level.isSpriteTaken(i, j)) {
      const enemy = level.getEnemy(level.utilityEnemyIndex);
      if (enemy instanceof Ember) {
        // Un incantesimo sulla fiamma la fa spegnere per un po'
        level.tempFlame = enemy;
        enemy.setDrop();
      } else {
        this.actionImmutableTraced = true;
        this.effectActive = true;
        if (this.isLeftTurned()) this.effect.setEffectSpriteRight();
        else this.effect.setEffectSpriteLeft();
        this.effect.setPosition(i, j);
      }
      return;
    }
    if (down) {
      if (level.isDoorTaken(i, j)) {
        this.actionImmutableTraced = true; this.effectActive = true; this.effect.setDoorEffect();
      } else if (level.isKeyTaken(i, j) && level.key.isActive()) {
        this.actionImmutableTraced = true; this.effectActive = true; this.effect.setKeyEffect();
      } else if (i > ROWS - 1 || j < 0 || j > COLS - 1 || level.isSilverBlock(i, j)) {
        this.actionImmutableTraced = true;
        this.effectActive = true;
        if (j < 0 || j > COLS - 1) {
          if (this.leftTurned) { this.effect.setEffectLeft(); this.effect.setPosition(i - 1, j + 1); }
          else { this.effect.setEffectRight(); this.effect.setPosition(i - 1, j - 1); }
        } else {
          this.effect.setEffectDown();
          this.effect.setPosition(i - 1, j);
        }
      } else {
        this.actionMutableTraced = true;
      }
      return;
    }
    if (j < 0 || j > COLS - 1 || level.isSilverBlock(i, j)) {
      this.actionImmutableTraced = true;
      this.effectActive = true;
      if (this.isLeftTurned()) { this.effect.setEffectLeft(); this.effect.setPosition(i, j + 1); }
      else { this.effect.setEffectRight(); this.effect.setPosition(i, j - 1); }
    } else if (level.isDoorTaken(i, j)) {
      this.actionImmutableTraced = true; this.effectActive = true; this.effect.setDoorEffect();
    } else if (level.isKeyTaken(i, j) && level.key.isActive()) {
      this.actionImmutableTraced = true; this.effectActive = true; this.effect.setKeyEffect();
    } else if (level.isBlock(i, j)) {
      this.actionMutableTraced = true;
    }
  }

  /** Blocco colpito con la testa durante il salto. */
  tracciaCollisionBlock() {
    this.i_Block = this.getI() - 1;
    if (this.isCollide_Up()) this.j_Block = this.getJ();
    else if (this.isCollide_UpLeft()) this.j_Block = this.getJ() - 1;
    else if (this.isCollide_UpRight()) this.j_Block = this.getJ() + 1;
    else return;
    if (this.level.isSilverBlock(this.i_Block, this.j_Block)) this.collisionSilverBlockTraced = true;
  }

  // ---- corsa ----
  run() {
    const { runFrames, runDelay, crouchFrames } = this.anim;
    if (!this.dropped && this.running && !this.jumping && !this.falling) {
      if (this.imageCounter === 0) {
        if (this.currentImage === runFrames) this.currentImage = 1;
        else if (this.currentImage < runFrames) this.currentImage++;
        this.imageCounter++;
      } else if (this.imageCounter === runDelay) this.imageCounter = 0;
      else this.imageCounter++;

      if (this.runCounter >= 0 && this.runCounter <= 2) {
        if (this.rightTurned && !this.collide_right) { this.moveRight(); this.runCounter++; }
        else if (this.leftTurned && !this.collide_left) { this.moveLeft(); this.runCounter++; }
      } else this.runCounter = 0;
    }

    if (this.dropped && this.running && !this.jumping && !this.falling) {
      if (this.imageCounter === 0) {
        if (crouchFrames) {
          if (this.currentImage === 5) this.currentImage = 0;
          else if (this.currentImage < 5) this.currentImage++;
        } else {
          if (this.currentImage === runFrames) this.currentImage = 1;
          else if (this.currentImage < runFrames) this.currentImage++;
        }
        this.imageCounter++;
      } else if (this.imageCounter === runDelay) this.imageCounter = 0;
      else this.imageCounter++;

      // Accucciato si muove un frame su due
      if (this.runCounter === 0) {
        if (this.rightTurned && !this.collide_right) { this.moveRight(); this.runCounter++; }
        else if (this.leftTurned && !this.collide_left) { this.moveLeft(); this.runCounter++; }
      } else this.runCounter = 0;
    }
  }

  // ---- salto (Counter 0..30) ----
  jump() {
    if (this.falling || !this.jumping) return;
    const anyUp = this.collide_Up || this.collide_upLeft || this.collide_UpRight;
    if (!anyUp) {
      this.currentAction = this.rightTurned ? ACT.jumpRight : ACT.jumpLeft;
      const c = this.Counter;
      if (c >= 0 && c <= 5) { this.currentImage = AIR.prep; this.Counter++; }
      else if (c === 6) { this.currentImage = this.running ? AIR.move : AIR.rise; this.Counter++; }
      else if (c === 7) { this.moveUp(6); this.Counter++; }
      else if (c === 8) this.Counter++;
      else if (c >= 9 && c <= 10) { this.moveUp(6); this.Counter++; }
      else if (c >= 11 && c <= 12) { this.moveUp(3); this.Counter++; }
      else if (c === 13) { this.moveUp(6); this.Counter++; }
      else if (c >= 14 && c <= 20) { this.moveUp(3); this.Counter++; }
      else if (c === 21) this.Counter++;
      else if (c === 22) { this.moveUp(3); this.Counter++; }
      else if (c >= 23 && c <= 24) this.Counter++;
      else if (c === 25) { this.moveUp(3); this.Counter++; }
      else if (c >= 26 && c <= 29) this.Counter++;
    } else {
      // Testata contro un blocco
      if (this.Counter >= 21 && this.Counter <= 29) this.Counter++;
      if (this.Counter < 21) this.Counter = 21;
      if (this.getI() !== 0) {
        if (!this.isCollisionBlockTraced() && this.Counter <= 30 && !this.isCollisionSilverBlockTraced()) {
          this.tracciaCollisionBlock();
          if (!this.isCollisionSilverBlockTraced()) {
            const b = this.level.getElement(this.i_Block, this.j_Block);
            if (b instanceof Block) {
              this.collisionBlockTraced = true;
              this.block = b;
              this.block.setHeadTouched();
              this.block.update();
            }
          }
        } else if (this.Counter <= 30 && this.isCollisionBlockTraced()) {
          this.block.update();
        }
      }
    }

    // Movimento orizzontale in aria
    if (this.running && this.Counter >= 8 && this.Counter <= 30 && this.jumping) {
      if (this.airRunCounter >= 0 && this.airRunCounter <= 2) {
        if (this.rightTurned) {
          if (!this.collide_right) {
            this.currentImage = this.collide_Up ? AIR.bump : AIR.move;
            this.moveRight();
          } else this.currentImage = this.collide_Up ? AIR.bump : AIR.rise;
        } else if (this.leftTurned) {
          if (!this.collide_left) {
            this.currentImage = this.collide_Up ? AIR.bump : AIR.move;
            this.moveLeft();
          } else this.currentImage = this.collide_Up ? AIR.bump : AIR.rise;
        }
      } else this.airRunCounter = 0;
      this.airRunCounter++;
    } else if (this.Counter >= 8 && this.Counter <= 30 && this.jumping) {
      const free = this.rightTurned
        ? (!this.collide_Up && !this.collide_upLeft && !this.collide_UpRight)
        : (!this.collide_Up && !this.collide_upLeft);
      this.currentImage = free ? AIR.rise : AIR.bump;
    }

    if (this.Counter === 30) {
      this.jumping = false;
      this.Counter = 0;
      this.collisionBlockTraced = false;
      this.collisionSilverBlockTraced = false;
    }
  }

  // ---- gravita' (Counter 30..57) ----
  fall() {
    const noFloor = !this.collide_down && !this.collide_downLeft && !this.collide_downRight;
    if (noFloor && !this.jumping && !this.operating && !this.isAnyDying()) this.falling = true;
    if (!this.falling || this.jumping) return;

    this.currentAction = this.rightTurned ? ACT.jumpRight : ACT.jumpLeft;
    const c = this.Counter;
    if (!this.isCollide_AnyDown() && c === 0) this.Counter = 30;
    else if (c === 30 && noFloor) { this.moveDown(3); this.Counter++; }
    else if (c >= 31 && c <= 32) this.Counter++;
    else if (c === 33 || c === 34) { this.moveDown(3); this.Counter++; }
    else if (c === 35) this.Counter++;
    else if (c >= 36 && c <= 40) {
      if (noFloor) { this.moveDown(3); this.Counter++; }
      else this.Counter = 48;
    } else if (c === 41) { this.moveDown(6); this.Counter++; }
    else if (c >= 42 && c <= 43) { this.moveDown(3); this.Counter++; }
    else if (c >= 44 && c <= 45) { this.moveDown(6); this.Counter++; }
    else if (c === 46) { this.moveDown(3); this.Counter++; }
    else if (c === 47) { this.moveDown(6); this.Counter++; }
    else if (c === 48 && noFloor) { this.Counter = 44; this.moveDown(); }

    // Movimento orizzontale in caduta
    if (this.running && this.Counter >= 30 && this.Counter <= 47) {
      if (this.airRunCounter >= 0 && this.airRunCounter <= 2) {
        if (this.rightTurned) {
          if (!this.collide_right && !this.collide_downRight) { this.currentImage = AIR.move; this.moveRight(); }
          else this.currentImage = AIR.blocked;
        } else if (this.leftTurned) {
          if (!this.collide_left && !this.collide_downLeft) { this.currentImage = AIR.move; this.moveLeft(); }
          else this.currentImage = AIR.blocked;
        }
      } else this.airRunCounter = 0;
      this.airRunCounter++;
    } else if (!this.running && this.Counter >= 30 && this.Counter <= 47) {
      this.currentImage = AIR.rise;
    }

    // Atterraggio
    if (this.Counter === 48 && this.falling && this.isCollide_AnyDown()) {
      this.currentImage = 0;
      this.Counter++;
      this.onLanding();
    } else if (this.Counter >= 49 && this.Counter <= 56) this.Counter++;
    else if (this.Counter === 57) {
      this.Counter = 0;
      this.currentAction = this.leftTurned ? ACT.left : ACT.right;
      this.currentImage = 0;
      this.falling = false;
    }
  }

  onLanding() {}

  // ---- movimento ----
  moveDown(d) {
    if (d === undefined) { this.y += this.deltaY; return; }
    if (!this.collide_down) this.y += d;
  }
  moveLeft() { if (!this.collide_left) this.x -= this.deltaX; }
  moveRight() { if (!this.collide_right) this.x += this.deltaX; }
  moveUp(d) {
    if (d === undefined) { this.y -= this.deltaY; return; }
    if (!this.collide_Up) this.y -= d;
  }

  /** Applicata a fine update: riallinea i piedi sopra il blocco sottostante. */
  settleOnFloor() {
    if (!this.isOn_Down_Border() && this.isCollideDown()) {
      this.avoidance_Down(this.level.getElement(this.getI() + 1, this.getJ()));
    }
  }
}

export { idiv };
