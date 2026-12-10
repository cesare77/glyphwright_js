// Porting di sprite/enemy/Witch.java: un mago rivale che usa la stessa fisica
// dell'eroe e insegue il giocatore con il percorso minimo calcolato sul grafo.
import { Caster, ACT } from '../Caster.js';
import { collideCaster } from '../../engine/collide.js';
import { ART } from '../../art/atlas.js';
import { Effects } from '../../render/Effects.js';
import { Block } from '../Block.js';

const GAP = 30; // ogni quanti frame ricalcola il percorso ("stupidity" in Java)

export class Hexer extends Caster {
  constructor(i, j, rightTurned, level) {
    super(level, rightTurned, { runFrames: 4, runDelay: 8, crouchFrames: false });
    this.x = this.startX = this.getX_Map(j);
    this.y = this.startY = this.getY_Map(i);
    this.stupidity = GAP;
    this.pathIndex = 0;
    this.vertexTemp = null;
    this.goalPath = null;
    this.path = [];
    this.castBelow = false;
    this.effect = new Effects(level);
    this.setIntelligence();
  }

  frame() { return ART.hexer?.[this.currentAction]?.[this.currentImage]; }

  reStart() {
    this.resetState();
    this.resetPosition();
    this.vertexTemp = null;
    this.stupidity = GAP;
  }

  update() {
    if (this.isPaused()) return;
    this.collisionClear();
    collideCaster(this, this.level);
    this.artificialIntelligence();
    this.action();
    this.jump();
    this.fall();
    this.run();
    this.settleOnFloor();
    if ((this.running || this.falling || this.jumping) && this.dropped) this.dropped = false;
  }

  // ---- elementi attorno ----
  el(di, dj) { return this.level.getElement(this.getI() + di, this.getJ() + dj); }
  getRightElement() { return this.el(0, 1); }
  getLeftElement() { return this.el(0, -1); }
  getUpElement() { return this.el(-1, 0); }
  getDownElement() { return this.el(1, 0); }
  getDiagonalDownRightElement() { return this.el(1, 1); }
  getDiagonalDownLeftElement() { return this.el(1, -1); }
  isUpRightTraversable() {
    return !(this.isOn_Up_Border() || this.isOn_Right_HorizontalBorder()) &&
      !this.level.isSilverBlock(this.getI() - 1, this.getJ() + 1);
  }
  isLeftTraversable() {
    return !this.isOn_Left_HorizontalBorder() && !this.level.isSilverBlock(this.getI(), this.getJ() - 1);
  }

  // ---- posizione rispetto al prossimo passo del percorso ----
  isOnVertexPath() { return this.getI() === this.vertexTemp.i && this.getJ() === this.vertexTemp.j; }
  isAtLeftSideOfVertexPath() { return this.getJ() < this.vertexTemp.j; }
  isAtRightSideOfVertexPath() { return this.getJ() > this.vertexTemp.j; }
  isAtUpSideOfVertexPath() { return this.getI() < this.vertexTemp.i; }
  isAtDownSideOfVertexPath() { return this.getI() > this.vertexTemp.i; }
  isVertexPathOnRight() { return this.isAtLeftSideOfVertexPath(); }
  isVertexPathOnLeft() { return this.isAtRightSideOfVertexPath(); }
  isVertexPathOnDown() { return this.isAtUpSideOfVertexPath(); }
  isVertexPathOnUp() { return this.isAtDownSideOfVertexPath(); }
  isVertexPathOnUpRight() { return this.isAtDownSideOfVertexPath() && this.isAtLeftSideOfVertexPath(); }
  isVertexPathOnUpLeft() { return this.isAtDownSideOfVertexPath() && this.isAtRightSideOfVertexPath(); }
  isVertexPathOnDownRight() { return this.isAtUpSideOfVertexPath() && this.isAtLeftSideOfVertexPath(); }
  isVertexPathOnDownLeft() { return this.isAtUpSideOfVertexPath() && this.isAtRightSideOfVertexPath(); }
  isVertexPathOnAnyRight() {
    return this.isVertexPathOnDownRight() || this.isVertexPathOnRight() || this.isVertexPathOnUpRight();
  }
  isVertexPathOnAnyLeft() {
    return this.isVertexPathOnDownLeft() || this.isVertexPathOnLeft() || this.isVertexPathOnUpLeft();
  }
  isGoalPathOnRight() { return this.getJ() < this.goalPath.j; }
  isGoalPathOnLeft() { return this.getJ() > this.goalPath.j; }
  isGoalPathOnUp() { return this.getI() < this.goalPath.i && this.getJ() === this.goalPath.j; }

  isOn_X_Center() { return this.getX() === this.level.getX_Map(this.getJ()); }
  isAround_X_Center() {
    const cx = this.level.getX_Map(this.getJ());
    return this.getX() > cx && this.getX() < cx + 8;
  }

  // ---- comandi (come i tasti del giocatore) ----
  setRunning() {
    if (!this.operating && !this.collide_right && !this.collide_UpRight) {
      this.running = true;
      this.dropped = false;
    }
  }
  setLeftTurned() {
    this.leftTurned = true;
    this.rightTurned = false;
    this.setCurrentAction(ACT.left);
  }
  setRightTurned() {
    this.rightTurned = true;
    this.leftTurned = false;
    this.setCurrentAction(ACT.right);
  }
  setOperating() { this.operating = true; }
  setJump() {
    if (!this.collide_Up && !this.falling && !this.operating && this.isCollide_AnyDown()) this.jumping = true;
  }
  setDropped() {
    if (this.isCollide_AnyDown() && !this.jumping && !this.falling && !this.operating) this.dropped = true;
  }

  // ---- intelligenza artificiale (Witch.artificialIntelligence) ----
  artificialIntelligence() {
    const target = this.playerTarget;
    if (!target) return;
    if ((this.stupidity >= GAP && this.collide_down) || this.vertexTemp === null) {
      this.path = this.level.grafo.pathFinder(this, target);
      this.stupidity = 0;
      this.pathIndex = 0;
      this.vertexTemp = this.path[0];
      this.goalPath = this.path[this.path.length - 1];
    } else this.stupidity++;

    if (this.isOnVertexPath() && !this.jumping) this.nextPathStep();
    if (this.isVertexPathOnAnyLeft()) this.moveIA_Left();
    if (this.isVertexPathOnAnyRight()) this.moveIA_Right();
    if (this.isVertexPathOnUp()) this.moveIA_Up();
    if (this.isVertexPathOnDown() && this.getJ() === this.vertexTemp.j) this.moveIA_Down();
  }

  /**
   * Nuovo: in Witch.java moveIA_Down() era vuoto e il nemico restava fermo
   * quando il percorso scendeva. Qui si centra sulla casella e, se poggia su
   * un blocco di cristallo, lo dissolve per lasciarsi cadere.
   */
  moveIA_Down() {
    if (this.jumping || this.falling || this.operating) return;
    const cx = this.level.getX_Map(this.getJ());
    if (Math.abs(this.x - cx) < 3) this.x = cx;
    if (this.x !== cx) {
      if (this.x < cx) { if (!this.isRightTurned()) this.setRightTurned(); }
      else if (!this.isLeftTurned()) this.setLeftTurned();
      this.setRunning();
      return;
    }
    this.running = false;
    const below = this.getDownElement();
    if (below instanceof Block && below.isActive()) {
      this.castBelow = true;
      this.setOperating();
    }
  }

  tracciaBlocco() {
    if (!this.castBelow) { super.tracciaBlocco(); return; }
    this.castBelow = false;
    this.i_Block = this.getI() + 1;
    this.j_Block = this.getJ();
    if (this.level.isBlock(this.i_Block, this.j_Block)) this.actionMutableTraced = true;
  }

  nextPathStep() {
    this.pathIndex++;
    if (this.pathIndex < this.path.length) this.vertexTemp = this.path[this.pathIndex];
  }

  atStep(blocked) { return this.isOn_X_Center() || blocked; }

  moveIA_Right() {
    if (!this.isRightTurned()) this.setRightTurned();
    if (!this.isVertexPathOnAnyRight() || this.isOn_Right_HorizontalBorder()) return;
    const ready = this.atStep(this.collide_right);
    const right = this.getRightElement();
    if (this.isOn_Down_Border()) {
      if (!this.running) this.setRunning();
      if (right.isActive() && ready) this.setOperating();
      else if (right.isImmutable() && ready) this.setJump();
      return;
    }
    if (!this.running) this.setRunning();
    if (this.getDiagonalDownRightElement().isActive()) {
      if (right.isActive() && ready) this.setOperating();
      else if (right.isImmutable() && ready) this.setJump();
    } else {
      // Nessun appoggio davanti: crea un blocco su cui camminare
      if (right.isActive() && (ready || this.isAround_X_Center())) this.setOperating();
      if (ready && !this.falling) { this.setDropped(); this.setOperating(); }
      if (right.isImmutable() && ready) this.setJump();
    }
    if (right.isActive() && ready) this.setOperating();
    else if (right.isImmutable() && ready) this.setJump();
    else if (!right.isActive() && ready) this.setRunning();
  }

  moveIA_Left() {
    if (!this.isLeftTurned()) this.setLeftTurned();
    if (!this.isVertexPathOnAnyLeft() || this.isOn_Left_HorizontalBorder()) return;
    const ready = this.atStep(this.collide_left);
    const left = this.getLeftElement();
    if (this.isOn_Down_Border()) {
      if (!this.running) this.setRunning();
      if (left.isActive() && ready) this.setOperating();
      else if (left.isImmutable() && ready) this.setJump();
      return;
    }
    if (!this.running) this.setRunning();
    if (this.getDiagonalDownLeftElement().isActive()) {
      if (left.isActive() && ready) this.setOperating();
      else if (left.isImmutable() && ready) this.setJump();
    } else {
      if (left.isActive() && ready) this.setOperating();
      if (ready && !this.falling) { this.setDropped(); this.setOperating(); }
      if (left.isImmutable() && ready) this.setJump();
    }
    if (left.isActive() && ready) this.setOperating();
    else if (left.isImmutable() && ready) this.setJump();
    else if (!left.isActive() && ready) this.setRunning();
  }

  /** Dopo un salto verso un lato, sposta i prossimi passi del percorso (come in Java). */
  bendPath(dj) {
    const next = this.path[this.pathIndex + 1];
    if (!next) return;
    next.i = this.getI() - 1;
    next.j = this.getJ() + dj;
    const post = this.path[this.pathIndex + 2];
    if (post && post.i === next.i && post.j === next.j - dj) {
      post.i = this.getI() - 2;
      post.j = this.getJ();
    }
  }

  moveIA_Up() {
    const up = this.getUpElement();
    const down = this.getDownElement();
    if (this.isGoalPathOnLeft() || this.isGoalPathOnRight()) {
      const toLeft = this.isGoalPathOnLeft();
      const dj = toLeft ? -1 : 1;
      const side = toLeft ? this.getLeftElement() : this.getRightElement();
      const ready = this.atStep(toLeft ? this.collide_left : this.collide_right);
      const turnedAway = toLeft ? this.isRightTurned() : this.isLeftTurned();
      const go = () => (toLeft ? this.moveIA_Left() : this.moveIA_Right());
      if (!up.isActive()) {
        if (this.isOn_Down_Border()) {
          if (side.isActive() && ready) { this.setJump(); this.bendPath(dj); go(); }
          else if (!side.isActive() && ready) { this.setOperating(); if (toLeft) go(); }
          else if (!side.isActive() && turnedAway) { go(); this.setOperating(); }
          else if (toLeft ? this.running : true) { this.setJump(); go(); }
        } else {
          if (side.isActive() && ready && down.isActive()) { this.setJump(); this.bendPath(dj); go(); }
          else if (!side.isActive() && ready && down.isActive()) this.setOperating();
          else if (!side.isActive() && ready && !down.isActive()) go();
          else if (!side.isActive() && turnedAway && down.isActive()) { go(); this.setOperating(); }
        }
      }
    }
    // Blocco sopra la testa: salta per romperlo
    if (up.isActive()) this.setJump();
    // Obiettivo esattamente sopra: sceglie un lato da cui risalire
    if (!up.isActive() && this.isGoalPathOnUp()) {
      if (this.isRightTurned() && this.isUpRightTraversable()) this.goalPath.j = this.goalPath.j + 1;
      else if (this.isLeftTurned() && this.isLeftTraversable()) this.goalPath.j = this.goalPath.j - 1;
      else this.goalPath.j = this.goalPath.j + (this.isRightTurned() ? -1 : 1);
    }
  }
}
