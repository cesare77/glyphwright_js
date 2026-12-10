// Porting di management/SolomonManager.java: macchina a stati del gioco.
// In Java c'erano due thread (logica e disegno) a 60 Hz; qui un solo loop
// a passo fisso chiama tick() 60 volte al secondo e il Renderer disegna.
import { Level } from '../level/Level.js';
import { Hero } from '../entities/Hero.js';
import { Effects } from '../render/Effects.js';
import { sfx } from '../audio/Sfx.js';
import { START_LIVES } from '../config.js';

export const SCREEN = { TITLE: 'title', PLAY: 'play', GAME_OVER: 'gameover', VICTORY: 'victory' };

export class Game {
  constructor(levelTexts, input) {
    this.levelTexts = levelTexts;
    this.input = input;
    this.screen = SCREEN.TITLE;
    this.screenTimer = 0;
    this.score = 0;
    this.hiScore = 0;
    this.levelIndex = 0;
    this.frameCount = 0;
    this.level = null;
    this.player = null;
    this.effect = null;
    this.resetFlags();
  }

  resetFlags() {
    this.presentationStep = 0;
    this.keyTakedHandleStep = 0;
    this.keyTakedPresentationStep = 0;
    this.utilityCounter = 0;
    this.startPresentation = false;
    this.keyTakedPresentation = false;
    this.keyTakenHandle = false;
    this.wait = false;
  }

  // Crea livello, eroe ed effetti (il costruttore di SolomonManager)
  loadLevel(index, lives) {
    this.levelIndex = index;
    this.level = new Level(this.levelTexts[index]);
    this.effect = new Effects(this.level);
    this.player = new Hero(lives, true, this.level);
    this.player.setVisualeffect(this.effect);
    this.level.setEnemyTargetPlayer(this.player);
    this.resetFlags();
    this.setStartPresentation();
  }

  newGame() {
    this.score = 0;
    this.loadLevel(0, START_LIVES);
    this.screen = SCREEN.PLAY;
  }

  isInGame() { return this.screen === SCREEN.PLAY; }
  isWaiting() { return this.wait; }

  waiting() {
    if (this.utilityCounter > 0) this.utilityCounter--;
    else this.wait = false;
  }
  setWait(time) {
    this.wait = true;
    this.utilityCounter = time;
  }

  setKeyTakenHandle() {
    this.keyTakedHandleStep = 0;
    this.keyTakenHandle = true;
    this.level.setPaused();
    this.player.setPaused();
  }
  setNotKeyTakenHandle() {
    this.keyTakenHandle = false;
    this.level.setNotPaused();
    this.player.setNotPaused();
  }
  setKeyTakedPresentation() {
    this.player.setNotVisible();
    this.level.setInvisibleElement();
    this.level.setInvisibleEnemy();
    this.keyTakedPresentation = true;
    this.keyTakedPresentationStep = 0;
  }
  setStartPresentation() {
    this.player.setNotVisible();
    this.level.setInvisibleElement();
    this.level.setInvisibleEnemy();
    this.startPresentation = true;
    this.presentationStep = 0;
  }

  // Presentazione dopo una morte con il sigillo gia' preso
  doKeyTakedPresentation() {
    const { level, player, effect } = this;
    const s = this.keyTakedPresentationStep;
    if (s === 0) {
      level.door.setStartAnimation();
      this.keyTakedPresentationStep++;
    } else if (s === 1 && !level.door.isOnStartAnimation()) {
      effect.setKeyDoorEffect(level.door, player);
      this.keyTakedPresentationStep++;
      sfx.play('sigil');
    } else if (s === 2 && !effect.isKeyDoorEffect()) {
      sfx.stop('sigil');
      effect.setNuvolaPlayer(player);
      this.keyTakedPresentationStep++;
    } else if (s === 3 && !effect.isNuvolaPlayerEffect()) {
      player.setVisible();
      this.keyTakedPresentationStep++;
      this.setWait(30);
    } else if (s === 4 && !this.isWaiting()) {
      level.key.set_X(player.startX);
      level.key.set_Y(player.startY);
      this.setKeyTakenHandle();
      this.keyTakedPresentationStep++;
    } else if (s === 5 && !this.keyTakenHandle) {
      level.door.setOpened();
      level.key.setNotVisible();
      this.setWait(30);
      this.keyTakedPresentationStep++;
    } else if (s === 6 && !this.isWaiting()) {
      level.setVisibleElement();
      this.setWait(30);
      this.keyTakedPresentationStep++;
    } else if (s === 7 && !this.isWaiting()) {
      level.setVisibleEnemy();
      this.keyTakedPresentation = false;
    }
  }

  // Presentazione di inizio livello
  doStartPresentation() {
    const { level, player, effect } = this;
    const s = this.presentationStep;
    if (s === 0) {
      level.key.setNotVisible();
      level.door.setStartAnimation();
      this.presentationStep++;
    } else if (s === 1 && !level.door.isOnStartAnimation()) {
      effect.setKeyDoorEffect(level.door, level.key);
      this.presentationStep++;
      sfx.play('sigil');
    } else if (s === 2 && !effect.isKeyDoorEffect()) {
      // Cerchio di stelle che si chiude dove apparira' il sigillo
      effect.setStarRotationEffect(level.key.getX(), level.key.getY());
      this.presentationStep++;
    } else if (s === 3 && !effect.isStarRotationEffect()) {
      sfx.stop('sigil');
      effect.setStarShine(level.key.getX(), level.key.getY());
      this.presentationStep++;
    } else if (s === 4 && !effect.isStarShine()) {
      level.key.setVisible();
      effect.setNuvolaKey(level.key);
      this.presentationStep++;
    } else if (s === 5 && !effect.isNuvolaKeyEffect()) {
      effect.setNuvolaPlayer(player);
      sfx.play('appear');
      this.presentationStep++;
    } else if (s === 6 && !effect.isNuvolaPlayerEffect()) {
      level.setVisibleElement();
      player.setVisible();
      this.setWait(30);
      this.presentationStep++;
    } else if (s === 7 && !this.isWaiting()) {
      this.startPresentation = false;
      level.setVisibleEnemy();
    }
  }

  // Raccolta del sigillo: rotazione, nuvola, stella verso il portale, apertura
  doKeyTakenHandle() {
    const { level, effect } = this;
    const s = this.keyTakedHandleStep;
    if (s === 0) {
      level.key.setKeyRotation();
      this.keyTakedHandleStep++;
    } else if (s === 1 && !level.key.isKeyRotation()) {
      effect.setNuvolaKey(level.key);
      this.keyTakedHandleStep++;
    } else if (s === 2 && !effect.isNuvolaKeyEffect()) {
      effect.setKeyDoorEffect(level.key, level.door);
      this.keyTakedHandleStep++;
      sfx.play('sigil');
    } else if (s === 3 && !effect.isKeyDoorEffect()) {
      sfx.stop('sigil');
      level.door.setOpeningDoor();
      this.keyTakedHandleStep++;
    } else if (s === 4 && !level.door.isOnOpeningDoor()) {
      this.setNotKeyTakenHandle();
      level.key.setNotActive();
    }
  }

  restart() {
    this.player.restart();
    this.level.reStart();
    if (this.level.key.isKeyTaked()) this.setKeyTakedPresentation();
    else this.setStartPresentation();
  }

  // Un tick di logica (SolomonManager.run + logic)
  tick() {
    this.frameCount++;
    this.input.processKeyEventList();

    if (this.screen !== SCREEN.PLAY) {
      if (this.screenTimer > 0) this.screenTimer--;
      if (this.input.takeEnter() && this.screenTimer === 0) this.newGame();
      return;
    }
    this.input.takeEnter();
    this.input.applyToHero(this.player);
    this.logic();
  }

  logic() {
    const { level, player, effect } = this;
    if (!this.startPresentation && !this.keyTakenHandle && !this.keyTakedPresentation) {
      sfx.startMusic();
      if (!player.isPaused()) player.update();
      else this.restart();
      if (!level.isPaused()) level.update();
      if (level.key.isKeyTaked() && level.key.isActive()) this.setKeyTakenHandle();
    } else if (this.startPresentation && !this.keyTakenHandle) {
      sfx.stopMusic();
      this.doStartPresentation();
      level.door.update();
      effect.updateSpriteEffect();
      if (this.isWaiting()) this.waiting();
    } else if (this.keyTakenHandle && !this.startPresentation) {
      sfx.stopMusic();
      this.doKeyTakenHandle();
      level.key.update();
      effect.updateSpriteEffect();
      level.door.update();
    } else if (this.keyTakedPresentation) {
      sfx.stopMusic();
      this.doKeyTakedPresentation();
      level.door.update();
      level.key.update();
      effect.updateSpriteEffect();
      if (this.isWaiting()) this.waiting();
    }

    if (player.lives === -1) {
      this.gameOver(SCREEN.GAME_OVER);
    } else if (player.isDoorCollision() && level.door.isOpened() && level.key.isKeyTaked()) {
      this.levelCleared();
    }
  }

  levelCleared() {
    sfx.stopMusic();
    sfx.play('clear');
    this.score += this.level.timer;
    const lives = this.player.lives;
    if (this.levelIndex + 1 < this.levelTexts.length) this.loadLevel(this.levelIndex + 1, lives);
    else this.gameOver(SCREEN.VICTORY);
  }

  gameOver(screen) {
    sfx.stopMusic();
    this.hiScore = Math.max(this.hiScore, this.score);
    this.screen = screen;
    this.screenTimer = 90; // evita di ripartire subito con un Invio rimasto premuto
  }
}
