import { describe, it, expect } from 'vitest';
import { Level, parseLevel } from '../src/level/Level.js';
import { LEVELS } from '../src/levels/index.js';
import { Block } from '../src/entities/Block.js';
import { StoneBlock } from '../src/entities/StoneBlock.js';
import { Hero } from '../src/entities/Hero.js';

describe('livelli', () => {
  it('tutti i livelli sono validi e contengono eroe, sigillo e portale', () => {
    for (const text of LEVELS) {
      const data = parseLevel(text);
      expect(data.rows).toHaveLength(12);
      const all = data.rows.join('');
      for (const ch of 'pkd') expect(all.split(ch)).toHaveLength(2);
      const level = new Level(text);
      expect(level.key).toBeTruthy();
      expect(level.door).toBeTruthy();
    }
  });

  it('legge anche il formato originale con le istruzioni (level.solomon)', () => {
    const text = `INSTRUCTION\nh: hghost.\nEND_INSTRUCTION\ntime:10000\nmap:\n${[
      '---------------', '-------d-------', '--h------------', '-----sbbbs-----',
      '-----b---b-----', '-----sbbbs-----', '-------h-------', '---f-------f---',
      '---sbb-o-bbs---', '---bpbbbbbkb---', '---bbb---bbb---', '-w-------------',
    ].join('\n')}\nend_map`;
    const level = new Level(text);
    expect(level.timer).toBe(10000);
    expect(level.enemy).toHaveLength(6);
    expect(level.getElement(3, 5)).toBeInstanceOf(StoneBlock);
    expect(level.getElement(3, 6)).toBeInstanceOf(Block);
    expect(level.getElement(3, 6).isActive()).toBe(true);
    expect([level.i_player, level.j_player]).toEqual([9, 4]);
  });

  it('rifiuta righe della lunghezza sbagliata', () => {
    expect(() => parseLevel('map:\n---\nend_map')).toThrow();
  });
});

describe('coordinate (divisione intera come in Java)', () => {
  it('getI/getJ di uno sprite allineato alla casella', () => {
    const level = new Level(LEVELS[0]);
    const hero = new Hero(3, true, level);
    expect(hero.getI()).toBe(level.i_player);
    expect(hero.getJ()).toBe(level.j_player);
    expect(hero.x).toBe(level.j_player * 48 + 24);
    expect(hero.y).toBe(level.i_player * 48 + 48);
  });
});

describe('grafo', () => {
  it('trova il percorso minimo evitando la pietra', () => {
    const rows = [
      '---------------', '---------------', '---------------', '---------------',
      '---------------', '---------------', '---------------', '---------------',
      '---------------', '--s------------', '--s---------kd-', 'p-s--w---------',
    ];
    const level = new Level(`time:1000\nmap:\n${rows.join('\n')}\nend_map`);
    const src = { getI: () => 11, getJ: () => 0 };
    const dst = { getI: () => 11, getJ: () => 4 };
    const path = level.grafo.pathFinder(src, dst);
    expect(path[0]).toMatchObject({ i: 11, j: 0 });
    expect(path.at(-1)).toMatchObject({ i: 11, j: 4 });
    // deve girare sopra la colonna di pietra (righe 9-11, colonna 2)
    expect(path.length - 1).toBe(4 + 3 * 2);
    expect(path.some((v) => v.j === 2 && v.i >= 9)).toBe(false);
  });

  it('non va in ciclo infinito se il bersaglio e\' irraggiungibile', () => {
    const rows = [
      '---------------', '---------------', '---------------', '---------------',
      '---------------', '---------------', '---------------', '---------------',
      '---------------', 'sss------------', '--s---------kd-', 'p-s------------',
    ];
    const level = new Level(`time:1000\nmap:\n${rows.join('\n')}\nend_map`);
    const path = level.grafo.pathFinder({ getI: () => 11, getJ: () => 0 }, { getI: () => 0, getJ: () => 14 });
    expect(path).toHaveLength(1);
  });
});
