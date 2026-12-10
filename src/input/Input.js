// Porting di management/SolomonKeyListener.java.
// Gli eventi di tastiera finiscono in una coda e vengono elaborati una volta
// per tick di logica (processKeyEventList), come nel thread Java.
import { KEYS } from '../config.js';
import { ACT } from '../entities/Caster.js';

const codeToKey = new Map();
for (const [name, codes] of Object.entries(KEYS)) for (const c of codes) codeToKey.set(c, name);

export class Input {
  constructor(target = window) {
    this.queue = [];
    this.pressed = { up: false, down: false, left: false, right: false, action: false, enter: false };
    this.onFirstInput = null;
    this.onToggleMute = null;
    const handler = (e, down) => {
      if (down && e.code === 'KeyM' && this.onToggleMute) this.onToggleMute();
      const key = codeToKey.get(e.code);
      if (!key) return;
      e.preventDefault();
      if (down && this.onFirstInput) this.onFirstInput();
      this.queue.push({ key, down });
    };
    target.addEventListener('keydown', (e) => handler(e, true));
    target.addEventListener('keyup', (e) => handler(e, false));
    target.addEventListener('blur', () => {
      for (const k of Object.keys(this.pressed)) this.pressed[k] = false;
    });
  }

  processKeyEventList() {
    while (this.queue.length) {
      const { key, down } = this.queue.shift();
      this.pressed[key] = down;
    }
  }

  /** Invio premuto (consuma la pressione). */
  takeEnter() {
    const was = this.pressed.enter;
    this.pressed.enter = false;
    return was;
  }

  // Traduce lo stato dei tasti in comandi per l'eroe (SolomonKeyListener.processKey)
  applyToHero(p) {
    const k = this.pressed;

    if (k.action && !p.isOperating() && !p.isAnyDying()) p.operating = true;

    if (k.up) {
      if (!p.collide_Up && !p.falling && !p.operating && p.isCollide_AnyDown() && !p.isAnyDying()) {
        p.jumping = true;
        p.currentAction = p.leftTurned ? ACT.jumpLeft : ACT.jumpRight;
      }
    }

    if (k.down) {
      if (p.isCollide_AnyDown() && !p.jumping && !p.falling && !p.operating && !p.isAnyDying()) {
        p.dropped = true;
        p.currentAction = p.leftTurned ? ACT.downLeft : ACT.downRight;
      }
    } else if (p.dropped && !p.operating && !p.isAnyDying()) {
      p.dropped = false;
      p.currentAction = p.leftTurned ? ACT.left : ACT.right;
    }

    if (k.right && !k.left && !p.isAnyDying()) {
      if (!p.collide_right && !p.collide_UpRight && !p.operating) {
        if (p.rightTurned) p.running = true;
        else p.reverseDirection();
      }
    } else if (p.running && p.rightTurned && !p.operating && !p.isAnyDying()) {
      p.running = false;
      p.currentImage = 0;
    }

    if (k.left && !k.right) {
      // Come in Java si controlla collide_UpRight anche per la sinistra (probabile svista
      // dell'originale, mantenuta per non cambiare la sensazione dei comandi).
      if (!p.collide_left && !p.collide_UpRight && !p.operating && !p.isAnyDying()) {
        if (p.leftTurned) p.running = true;
        else p.reverseDirection();
      }
    } else if (p.running && p.leftTurned && !p.operating && !p.isAnyDying()) {
      p.running = false;
      p.currentImage = 0;
    }
  }
}
