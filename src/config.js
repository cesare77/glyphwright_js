// Configurazione globale. Il nome del gioco si cambia solo qui.
export const GAME_TITLE = 'Glyphwright';
export const GAME_SUBTITLE = "L'apprendista dei glifi";

export const TILE = 48;            // lato di una casella in pixel
export const COLS = 15;            // xSize in Map.java
export const ROWS = 12;            // ySize in Map.java
export const BORDER_X = 24;        // pixelIndex_J_adjustment
export const BORDER_Y = 48;        // pixelIndex_I_adjustment

export const MAP_WIDTH = COLS * TILE + BORDER_X;   // 744
export const MAP_HEIGHT = ROWS * TILE + BORDER_Y;  // 624

export const CANVAS_W = 768;
export const CANVAS_H = 672;

export const FPS = 60;
// Durata di un tick: in Java era `1000/60` tra interi, cioe' 16 ms (62,5 tick al secondo)
export const TICK_MS = Math.trunc(1000 / FPS);
export const START_LIVES = 3;

// Tasti (KeyboardEvent.code)
export const KEYS = {
  up: ['ArrowUp'],
  down: ['ArrowDown'],
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  action: ['KeyA', 'Space'],
  enter: ['Enter', 'NumpadEnter'],
};
