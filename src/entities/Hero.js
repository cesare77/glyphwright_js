// Porting di sprite/player/Player.java: l'apprendista controllato dal giocatore.
import { Caster, ACT } from './Caster.js';
import { collideCaster } from '../engine/collide.js';
import { Ember } from './enemies/Ember.js';
import { ART } from '../art/atlas.js';
import { sfx } from '../audio/Sfx.js';

const DEATH_CYCLE = 5;

export class Hero extends Caster {
  constructor(lives, rightTurned, level) {
    super(level, rightTurned, { runFrames: 6, runDelay: 4, crouchFrames: true });
    this.lives = lives;
    this.keyCollision = false;
    this.doorCollision = false;
    this.dying = false;
    this.dyingFire = false;
    this.setPositionWithIndex(level.i_player, level.j_player);
  }

  frame() { return ART.hero?.[this.currentAction]?.[this.currentImage]; }

  setPositionWithIndex(i, j) {
    const cell = this.level.getElement(i, j);
    this.x = this.startX = cell.getX();
    this.y = this.startY = cell.getY();
  }

  // ---- stato ----
  isDoorCollision() { return this.doorCollision; }
  isAnyDying() { return this.dying || this.dyingFire; }
  isDying() { return this.dying; }
  isDyingFire() { return this.dyingFire; }

  setKeyCollision() {
    this.keyCollision = true;
    this.level.key.setKeyTaked();
  }
  setDoorCollision() { this.doorCollision = true; }
  setNotDoorCollision() { this.doorCollision = false; }

  setDying(fire) {
    this.resetState();
    this.level.setPaused();
    if (fire) this.dyingFire = true;
    else this.dying = true;
    sfx.play('death');
  }

  update() {
    if (this.isPaused()) return;
    this.collisionClear();
    this.collide();
    this.action();
    this.jump();
    this.fall();
    this.run();
    this.death();
    this.settleOnFloor();
  }

  restart() {
    this.setNotPaused();
    this.resetState();
    this.resetPosition();
  }

  collisionClear() {
    super.collisionClear();
    this.keyCollision = false;
  }

  // Collisioni con mappa, nemici, sigillo e portale (Player.collide + collideWith)
  collide() {
    const level = this.level;
    const I = this.getI();
    const J = this.getJ();
    let touching = null;
    collideCaster(this, level, (i, j) => {
      if (i === I && j === J && !touching && level.isSpriteTaken(i, j)) {
        touching = level.getEnemy(level.utilityEnemyIndex);
      }
    });
    if (level.isKeyTaken(I, J)) this.setKeyCollision();
    if (level.isDoorTaken(I, J)) this.setDoorCollision();
    if (touching && !this.isAnyDying()) this.setDying(touching instanceof Ember);
  }

  // Animazione di morte (Player.death)
  death() {
    if (this.level.timer === 0 && !this.isAnyDying()) {
      this.setDying(false);
      return;
    }
    if (!this.isAnyDying()) return;

    if (this.deathCounter === 0) {
      if (this.isDying()) this.setCurrentAction(this.isLeftTurned() ? ACT.deathLeft : ACT.deathRight);
      else this.setCurrentAction(this.isLeftTurned() ? ACT.deathFireLeft : ACT.deathFireRight);
    }
    const c = this.deathCounter;
    if (c === 0) {
      this.setCurrentImage(0);
      this.deathCounter++;
    } else if (this.isCollide_AnyDown() && c > 0 && c <= 17) {
      if (c === 6) { this.setCurrentImage(1); this.deathCounter++; }
      else if (c <= 10) this.deathCounter++;
      else if (c >= 11) {
        this.utilityCounter = this.utilityCounter % DEATH_CYCLE;
        if (this.utilityCounter === 0) {
          this.setCurrentImage(this.imageCounter === 0 ? 2 : 3);
          this.imageCounter = this.imageCounter === 0 ? 1 : 0;
          this.deathCounter++;
        }
        this.utilityCounter++;
      }
    } else if (!this.isCollide_AnyDown() && c <= 5) {
      this.moveDown(3);
    } else if (c === 18) {
      this.setCurrentAction(ACT.explosion);
      this.setCurrentImage(0);
      this.deathCounter++;
    } else if (c >= 19 && c <= 61) {
      this.deathCounter++;
    } else if (c === 62) {
      this.deathCounter = 0;
      this.utilityCounter = 0;
      this.imageCounter = 0;
      this.dying = false;
      this.dyingFire = false;
      this.setCurrentAction(this.storedAction);
      this.lives--;
      this.setPaused();
    }
  }
}
