// Collisioni a griglia sulle 8 caselle vicine.
// In Java (Player.collide, Witch.collide, HGhost.collide, Orco.collide) il codice
// era ripetuto per ogni caso di bordo; qui c'e' un'unica funzione che salta le
// caselle fuori mappa, con le stesse regole di contatto.
import { MAP_WIDTH, MAP_HEIGHT, BORDER_X, BORDER_Y, COLS, ROWS } from '../config.js';

const inMap = (i, j) => i >= 0 && j >= 0 && i < ROWS && j < COLS;

/** Collisioni con i bordi della mappa. */
export function collideMapBorders(s, withTop) {
  if (s.collisionMaxY() >= MAP_HEIGHT) s.collide_down = true;
  if (s.collisionMaxX() >= MAP_WIDTH) s.collide_right = true;
  if (s.collisionX() <= BORDER_X) s.collide_left = true;
  if (withTop && s.collisionY() <= BORDER_Y - 3) s.collide_Up = true;
}

/**
 * Collisioni stile Player/Witch: controlla anche la riga superiore.
 * `onCell(i, j)` viene chiamata per ogni casella 3x3 (centro compreso),
 * per rilevare nemici, sigillo e portale come faceva Player.collide.
 */
export function collideCaster(s, level, onCell) {
  collideMapBorders(s, true);
  const I = s.getI();
  const J = s.getJ();
  for (let di = -1; di < 2; di++) {
    for (let dj = -1; dj < 2; dj++) {
      if (onCell) onCell(I + di, J + dj);
      if (di === 0 && dj === 0) continue;
      if (!inMap(I + di, J + dj) || !inMap(I, J)) continue;
      const t = level.getElement(I + di, J + dj);
      if (!t.isSolid()) continue;
      s.tempSprite = t;
      const cx = s.collisionX(), cmx = s.collisionMaxX();
      const cy = s.collisionY(), cmy = s.collisionMaxY();
      if (di === -1 && dj === -1) {
        if (cx <= t.collisionMaxX() - 3 && cy <= t.collisionMaxY() - 3) s.collide_upLeft = true;
      } else if (di === -1 && dj === 0) {
        if (cy <= t.collisionMaxY() - 3 && cx <= t.collisionMaxX() && cmx >= t.collisionX()) s.collide_Up = true;
      } else if (di === -1 && dj === 1) {
        if (cmx >= t.collisionX() + 3 && cy <= t.collisionMaxY() - 3) s.collide_UpRight = true;
      } else if (di === 0 && dj === -1) {
        if (cx <= t.collisionMaxX() && cy <= t.collisionMaxY() && cmy >= t.collisionY()) s.collide_left = true;
      } else if (di === 0 && dj === 1) {
        if (cmx >= t.collisionX() && cy <= t.collisionMaxY() && cmy >= t.collisionY()) s.collide_right = true;
      } else if (di === 1 && dj === -1) {
        if (cx <= t.collisionMaxX() - 3 && cmy >= t.collisionY()) s.collide_downLeft = true;
      } else if (di === 1 && dj === 0) {
        if (cmy >= t.collisionY() && cx <= t.collisionMaxX() - 3 && cmx >= t.collisionX() + 3) s.collide_down = true;
      } else if (di === 1 && dj === 1) {
        if (cmx >= t.collisionX() + 3 && cmy >= t.collisionY()) s.collide_downRight = true;
      }
    }
  }
}

/** Collisioni stile HGhost/Orco: solo riga corrente e riga inferiore. */
export function collideWalker(s, level) {
  collideMapBorders(s, false);
  const I = s.getI();
  const J = s.getJ();
  if (!inMap(I, J)) return;
  for (let di = 0; di < 2; di++) {
    for (let dj = -1; dj < 2; dj++) {
      if (di === 0 && dj === 0) continue;
      if (!inMap(I + di, J + dj)) continue;
      const t = level.getElement(I + di, J + dj);
      if (!t.isSolid()) continue;
      s.tempSprite = t;
      const cx = s.collisionX(), cmx = s.collisionMaxX();
      const cy = s.collisionY(), cmy = s.collisionMaxY();
      if (di === 0 && dj === -1) {
        if (cx <= t.collisionMaxX() && cy <= t.collisionMaxY() && cmy >= t.collisionY()) s.collide_left = true;
      } else if (di === 0 && dj === 1) {
        if (cmx >= t.collisionX() && cy <= t.collisionMaxY() && cmy >= t.collisionY()) s.collide_right = true;
      } else if (di === 1 && dj === -1) {
        if (cx <= t.collisionMaxX() - 3 && cmy >= t.collisionY()) s.collide_downLeft = true;
      } else if (di === 1 && dj === 0) {
        if (cmy >= t.collisionY() && cx <= t.collisionMaxX() && cmx >= t.collisionX()) s.collide_down = true;
      } else if (di === 1 && dj === 1) {
        if (cmx >= t.collisionX() + 3 && cmy >= t.collisionY()) s.collide_downRight = true;
      }
    }
  }
}
