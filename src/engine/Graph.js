// Porting di utility/Graph.java + utility/Vertex.java.
// Ogni casella non di pietra e' un vertice collegato alle 4 caselle adiacenti
// non di pietra. Java usava Dijkstra con pesi unitari: qui una visita in
// ampiezza per livelli, con i vertici di ogni livello in ordine di id, che
// produce esattamente gli stessi percorsi (stessi pareggi) ma in tempo lineare.
import { COLS, ROWS } from '../config.js';

const idOf = (i, j) => i * COLS + j;

export class Graph {
  constructor(level) {
    this.level = level;
    this.adjacency = [];
    for (let i = 0; i < ROWS; i++) {
      for (let j = 0; j < COLS; j++) {
        const adj = [];
        // Stesso ordine di Vertex.initAdjacency: su, sinistra, destra, giu'
        for (const [di, dj] of [[-1, 0], [0, -1], [0, 1], [1, 0]]) {
          const ni = i + di;
          const nj = j + dj;
          if (ni < 0 || nj < 0 || ni >= ROWS || nj >= COLS) continue;
          if (level.isBlock(ni, nj)) adj.push(idOf(ni, nj));
        }
        this.adjacency.push(adj);
      }
    }
  }

  /**
   * Percorso minimo dalla casella di `source` a quella di `target`.
   * Restituisce copie dei vertici ({id, i, j}): il Witch in Java modificava i
   * vertici del percorso, e qui le modifiche non sporcano il grafo.
   */
  pathFinder(source, target) {
    const clampI = (v) => Math.max(0, Math.min(ROWS - 1, v));
    const clampJ = (v) => Math.max(0, Math.min(COLS - 1, v));
    const s = idOf(clampI(source.getI()), clampJ(source.getJ()));
    const t = idOf(clampI(target.getI()), clampJ(target.getJ()));
    const parent = new Array(ROWS * COLS).fill(-1);
    const seen = new Array(ROWS * COLS).fill(false);
    seen[s] = true;
    let frontier = [s];
    let found = s === t;
    while (frontier.length && !found) {
      frontier.sort((a, b) => a - b);
      const next = [];
      for (const v of frontier) {
        for (const w of this.adjacency[v]) {
          if (seen[w]) continue;
          seen[w] = true;
          parent[w] = v;
          next.push(w);
          if (w === t) found = true;
        }
      }
      frontier = next;
    }
    const toVertex = (id) => ({ id, i: Math.trunc(id / COLS), j: id % COLS });
    if (!found) return [toVertex(s)]; // in Java questo caso entrava in un ciclo infinito
    const path = [];
    for (let v = t; v !== -1; v = parent[v]) path.unshift(toVertex(v));
    return path;
  }
}
