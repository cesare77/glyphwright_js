// Fa girare il gioco senza browser con input pseudo-casuali: nessuna eccezione,
// nessuno sprite che esce dalla mappa, e le meccaniche principali funzionano.
import { describe, it, expect } from 'vitest';
import { Game, SCREEN } from '../src/game/Game.js';
import { Input } from '../src/input/Input.js';
import { LEVELS } from '../src/levels/index.js';
import { Block } from '../src/entities/Block.js';

function makeGame() {
  const target = new EventTarget();
  const input = new Input(target);
  const game = new Game(LEVELS, input);
  const press = (code, down) => {
    const e = new Event(down ? 'keydown' : 'keyup');
    e.code = code;
    target.dispatchEvent(e);
  };
  return { game, press };
}

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

function runUntilPlayable(game) {
  for (let k = 0; k < 2000 && (game.startPresentation || game.keyTakedPresentation); k++) game.tick();
}

describe('simulazione', () => {
  it('parte dal titolo e Invio avvia la presentazione del livello 1', () => {
    const { game, press } = makeGame();
    expect(game.screen).toBe(SCREEN.TITLE);
    press('Enter', true);
    game.tick();
    expect(game.screen).toBe(SCREEN.PLAY);
    expect(game.startPresentation).toBe(true);
    runUntilPlayable(game);
    expect(game.startPresentation).toBe(false);
    expect(game.player.isVisible()).toBe(true);
    expect(game.level.key.isVisible()).toBe(true);
  });

  it("l'eroe crea e poi dissolve un blocco davanti a se'", () => {
    const { game, press } = makeGame();
    press('Enter', true);
    game.tick();
    press('Enter', false);
    runUntilPlayable(game);
    const p = game.player;
    const target = game.level.getElement(p.getI(), p.getJ() + 1);
    expect(target).toBeInstanceOf(Block);
    expect(target.isActive()).toBe(false);
    press('KeyA', true); game.tick(); press('KeyA', false);
    for (let k = 0; k < 40; k++) game.tick();
    expect(target.isActive()).toBe(true);
    press('KeyA', true); game.tick(); press('KeyA', false);
    for (let k = 0; k < 40; k++) game.tick();
    expect(target.isActive()).toBe(false);
  });

  it("l'eroe salta e ricade nella stessa casella", () => {
    const { game, press } = makeGame();
    press('Enter', true); game.tick(); press('Enter', false);
    runUntilPlayable(game);
    const p = game.player;
    for (let k = 0; k < 30; k++) game.tick(); // lascia finire l'atterraggio dopo la comparsa
    expect(p.falling).toBe(false);
    const y0 = p.y;
    press('ArrowUp', true); game.tick(); press('ArrowUp', false);
    let minY = p.y;
    for (let k = 0; k < 90; k++) { game.tick(); minY = Math.min(minY, p.y); }
    expect(y0 - minY).toBeGreaterThan(48); // supera l'altezza di un blocco
    expect(p.y).toBe(y0);
    expect(p.jumping || p.falling).toBe(false);
  });

  for (const seed of [1, 2, 3, 4, 5, 6]) {
    it(`input casuali per tutti i livelli (seme ${seed})`, () => {
      const rand = rng(seed);
      const codes = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA'];
      for (let lv = 0; lv < LEVELS.length; lv++) {
        const { game, press } = makeGame();
        game.newGame();
        game.loadLevel(lv, 3);
        const held = new Set();
        for (let t = 0; t < 6000; t++) {
          if (t % 12 === 0) {
            const code = codes[Math.floor(rand() * codes.length)];
            if (held.has(code)) { press(code, false); held.delete(code); }
            else { press(code, true); held.add(code); }
          }
          game.tick();
          if (game.screen !== SCREEN.PLAY) break;
          const sprites = [game.player, ...game.level.enemy];
          for (const s of sprites) {
            expect(Number.isFinite(s.x) && Number.isFinite(s.y)).toBe(true);
            expect(s.x).toBeGreaterThanOrEqual(0);
            expect(s.x).toBeLessThanOrEqual(744);
            expect(s.y).toBeGreaterThanOrEqual(0);
            expect(s.y).toBeLessThanOrEqual(624);
          }
        }
      }
    });
  }

  it('finire il bonus uccide l\'eroe e, finite le vite, torna al titolo', () => {
    const { game } = makeGame();
    game.newGame();
    runUntilPlayable(game);
    for (let k = 0; k < 60 * 60 * 15 && game.screen === SCREEN.PLAY; k++) {
      game.level.timer = Math.min(game.level.timer, 20);
      game.tick();
    }
    expect(game.screen).toBe(SCREEN.GAME_OVER);
  });

  it('nella presentazione il cerchio di stelle si chiude sul sigillo', () => {
    const { game, press } = makeGame();
    press('Enter', true); game.tick(); press('Enter', false);
    const fx = game.effect;
    let seen = false;
    let ticks = 0;
    let lastRadius = Infinity;
    for (let k = 0; k < 2000 && game.startPresentation; k++) {
      game.tick();
      if (fx.isStarRotationEffect()) {
        seen = true;
        ticks++;
        const key = game.level.key;
        const r = Math.max(...fx.stars.map((st) => Math.hypot(st.x - key.getX(), st.y - key.getY())));
        expect(r).toBeLessThanOrEqual(lastRadius + 1);
        lastRadius = r;
      }
    }
    expect(seen).toBe(true);
    expect(ticks).toBe(63);
    expect(lastRadius).toBeLessThan(10);
    expect(game.level.key.isVisible()).toBe(true);
  });
});
