// Porting di level/Map.java: griglia del livello, nemici, sigillo, portale, timer.
import { COLS, ROWS, TILE, MAP_WIDTH, MAP_HEIGHT } from '../config.js';
import { OUT_OF_BOUNDS } from '../engine/Sprite.js';
import { Graph } from '../engine/Graph.js';
import { Block } from '../entities/Block.js';
import { StoneBlock } from '../entities/StoneBlock.js';
import { Sigil } from '../entities/Sigil.js';
import { Portal } from '../entities/Portal.js';
import { Ember } from '../entities/enemies/Ember.js';
import { Wisp } from '../entities/enemies/Wisp.js';
import { Brute } from '../entities/enemies/Brute.js';
import { Hexer } from '../entities/enemies/Hexer.js';

// Valori di mapMemory, come in Java
const MEM_EMPTY = 0;
const MEM_BLOCK = 1;
const MEM_FIXED = 2;

const TIMER_CYCLE = 6;

/**
 * Legge il formato testuale dei livelli (lo stesso di level.solomon):
 *   name:<titolo>   (opzionale, nuovo)
 *   time:<bonus iniziale, multiplo di 10>
 *   map:
 *   <ROWS righe da COLS caratteri>
 *   end_map
 */
export function parseLevel(text) {
  const lines = text.replace(/\r/g, '').split('\n');
  const out = { name: '', time: 10000, rows: [] };
  let started = !lines.includes('END_INSTRUCTION');
  for (let k = 0; k < lines.length; k++) {
    const line = lines[k];
    if (line === 'END_INSTRUCTION') { started = true; continue; }
    if (!started) continue;
    const [key, ...rest] = line.split(':');
    if (key === 'time') out.time = parseInt(rest.join(':'), 10);
    else if (key === 'name') out.name = rest.join(':').trim();
    else if (key === 'map') {
      for (let i = 0; i < ROWS; i++) out.rows.push(lines[++k] ?? '');
    }
  }
  if (out.rows.length !== ROWS || out.rows.some((r) => r.length !== COLS)) {
    throw new Error(`Livello non valido: servono ${ROWS} righe da ${COLS} caratteri`);
  }
  if (out.time % 10 !== 0) throw new Error('Il tempo deve essere un multiplo di 10');
  return out;
}

export class Level {
  constructor(text) {
    const data = parseLevel(text);
    this.name = data.name;
    this.xSize = COLS;
    this.ySize = ROWS;
    this.mapWidth = MAP_WIDTH;
    this.mapHeight = MAP_HEIGHT;
    this.timer = data.time;
    this.startTimer = data.time;
    this.timerCount = 0;
    this.pause = false;
    this.utilityEnemyIndex = 0;
    this.tempFlame = null;
    this.key = null;
    this.door = null;
    this.i_player = 0;
    this.j_player = 0;
    this.enemy = [];
    this.map = [];
    this.mapMemory = [];
    this.build(data.rows);
    if (!this.key || !this.door) throw new Error('Il livello deve contenere un sigillo (k) e un portale (d)');
    this.grafo = new Graph(this);
  }

  build(rows) {
    for (let i = 0; i < ROWS; i++) {
      this.map.push([]);
      this.mapMemory.push([]);
      for (let j = 0; j < COLS; j++) {
        const ch = rows[i][j];
        let tile = new Block(i, j);
        let mem = MEM_EMPTY;
        switch (ch) {
          case 'b': tile = new Block(i, j, true); mem = MEM_BLOCK; break;
          case 's': tile = new StoneBlock(i, j); mem = MEM_FIXED; break;
          case 'k': this.key = new Sigil(i, j, this); break;
          case 'd': this.door = new Portal(i, j, this); mem = MEM_FIXED; break;
          case 'h': this.enemy.push(new Wisp(i, j, this)); break;
          case 'f': this.enemy.push(new Ember(i, j, this)); break;
          case 'o': this.enemy.push(new Brute(i, j, this)); break;
          case 'w': this.enemy.push(new Hexer(i, j, true, this)); break;
          case 'p': this.i_player = i; this.j_player = j; break;
          default: break;
        }
        this.map[i].push(tile);
        this.mapMemory[i].push(mem);
      }
    }
  }

  // Riporta i blocchi allo stato iniziale
  initElement() {
    for (let i = 0; i < ROWS; i++) {
      for (let j = 0; j < COLS; j++) {
        const b = this.map[i][j];
        if (!(b instanceof Block)) continue;
        if (this.mapMemory[i][j] === MEM_BLOCK) b.restartActive();
        else b.restartNotActive();
      }
    }
  }

  setInvisibleElement() {
    this.forEachTile((t) => { if (t.isActive()) t.setNotVisible(); });
  }
  setVisibleElement() {
    this.forEachTile((t) => { if (t.isActive()) t.setVisible(); });
  }
  setInvisibleEnemy() {
    for (const e of this.enemy) if (e.isActive()) e.setNotVisible();
  }
  setVisibleEnemy() {
    for (const e of this.enemy) if (e.isActive()) e.setVisible();
  }
  resetSprites() {
    for (const e of this.enemy) e.reStart();
  }
  reStart() {
    this.setNotPaused();
    this.initElement();
    this.resetSprites();
    this.resetTimer();
  }

  forEachTile(fn) {
    for (const row of this.map) for (const t of row) fn(t);
  }

  handleTimer() {
    this.timerCount = this.timerCount % TIMER_CYCLE;
    if (this.timerCount === 0 && this.timer > 0) this.timer -= 10;
    this.timerCount++;
  }

  drawElement(ctx) {
    this.door.draw(ctx);
    this.key.draw(ctx);
    this.forEachTile((t) => t.draw(ctx));
  }
  drawEnemy(ctx) {
    for (const e of this.enemy) e.draw(ctx);
  }
  drawEnemyVisualEffect(ctx) {
    for (const e of this.enemy) if (e.isHavingEffect() && e.effect) e.effect.draw(ctx);
  }

  setEnemyTargetPlayer(player) {
    for (const e of this.enemy) if (e.isIntelligence()) e.setPlayerTarget(player);
  }

  update() {
    if (!this.isPaused()) {
      this.handleTimer();
      for (const e of this.enemy) e.update();
    }
    this.door.update();
    this.key.update();
  }

  getX_Map(j) { return j * TILE + TILE / 2; }
  getY_Map(i) { return i * TILE + TILE; }
  getEnemy(k) { return this.enemy[k]; }

  setPaused() { this.pause = true; }
  setNotPaused() { this.pause = false; }
  resetTimer() { this.timer = this.startTimer; }
  isPaused() { return this.pause; }

  isSpriteTaken(i, j) {
    for (let k = 0; k < this.enemy.length; k++) {
      const e = this.enemy[k];
      if (e.isActive() && e.getI() === i && e.getJ() === j) {
        this.utilityEnemyIndex = k;
        return true;
      }
    }
    return false;
  }
  isKeyTaken(i, j) { return this.key.getI() === i && this.key.getJ() === j; }
  isDoorTaken(i, j) { return this.door.getI() === i && this.door.getJ() === j; }
  inMap(i, j) { return i >= 0 && j >= 0 && i < ROWS && j < COLS; }
  isBlock(i, j) { return this.inMap(i, j) && this.map[i][j] instanceof Block; }
  isSilverBlock(i, j) { return this.inMap(i, j) && this.map[i][j] instanceof StoneBlock; }
  getElement(i, j) { return this.inMap(i, j) ? this.map[i][j] : OUT_OF_BOUNDS; }
}
