// Avvio: crea grafica, input, gioco e il loop a passo fisso (16 ms a tick, come in Java).
import { buildArt } from './art/SpriteFactory.js';
import { Input } from './input/Input.js';
import { Game } from './game/Game.js';
import { Renderer } from './render/Renderer.js';
import { sfx } from './audio/Sfx.js';
import { TICK_MS } from './config.js';
import { LEVELS } from './levels/index.js';

buildArt();

const canvas = document.getElementById('game');
const input = new Input(window);
input.onFirstInput = () => sfx.unlock();
input.onToggleMute = () => sfx.toggleMute();

const game = new Game(LEVELS, input);
const renderer = new Renderer(canvas);

// Debug: ?start avvia subito una partita, ?level=N parte dal livello N (1..)
const params = new URLSearchParams(location.search);
if (params.has('start') || params.has('level')) {
  game.newGame();
  const n = parseInt(params.get('level') ?? '1', 10) - 1;
  if (n > 0 && n < LEVELS.length) game.loadLevel(n, game.player.lives);
  // ?ticks=N fa avanzare la simulazione di N tick (utile per screenshot e prove)
  const ticks = parseInt(params.get('ticks') ?? '0', 10);
  for (let k = 0; k < ticks; k++) game.tick();
}

const STEP = TICK_MS;
let last = performance.now();
let acc = 0;

function frame(now) {
  acc += Math.min(now - last, 250); // dopo una pausa lunga non recupera all'infinito
  last = now;
  while (acc >= STEP) {
    game.tick();
    acc -= STEP;
  }
  renderer.draw(game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Comodo per il debug dalla console del browser
window.game = game;
