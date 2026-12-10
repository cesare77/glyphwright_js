// Porting di video/SolomonPanel.java + SolomonFrame.java: disegno del gioco e dell'interfaccia.
import { ART } from '../art/atlas.js';
import { PAL } from '../art/SpriteFactory.js';
import { BORDER_X, BORDER_Y, CANVAS_W, CANVAS_H, MAP_WIDTH, MAP_HEIGHT, GAME_TITLE, GAME_SUBTITLE } from '../config.js';
import { SCREEN } from '../game/Game.js';

const FONT = '"Courier New", ui-monospace, monospace';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
  }

  draw(game) {
    const g = this.ctx;
    g.fillStyle = '#07040f';
    g.fillRect(0, 0, CANVAS_W, CANVAS_H);
    if (game.screen === SCREEN.PLAY) this.drawPlay(game);
    else this.drawTitle(game);
  }

  text(str, x, y, { size = 20, color = '#fff', align = 'left', bold = true, shadow = true } = {}) {
    const g = this.ctx;
    g.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
    g.textAlign = align;
    g.textBaseline = 'top';
    if (shadow) {
      g.fillStyle = '#000';
      g.fillText(str, x + 2, y + 2);
    }
    g.fillStyle = color;
    g.fillText(str, x, y);
  }

  drawFrame() {
    const g = this.ctx;
    // cornice attorno all'area di gioco
    g.fillStyle = PAL.frame;
    g.fillRect(0, BORDER_Y - 6, CANVAS_W, 6);
    g.fillRect(0, MAP_HEIGHT, CANVAS_W, 6);
    g.fillRect(0, BORDER_Y - 6, BORDER_X, MAP_HEIGHT - BORDER_Y + 12);
    g.fillRect(MAP_WIDTH, BORDER_Y - 6, CANVAS_W - MAP_WIDTH, MAP_HEIGHT - BORDER_Y + 12);
    g.fillStyle = PAL.frameLight;
    for (let x = 6; x < CANVAS_W; x += 24) {
      g.fillRect(x, BORDER_Y - 4, 12, 2);
      g.fillRect(x, MAP_HEIGHT + 2, 12, 2);
    }
    for (let y = BORDER_Y + 6; y < MAP_HEIGHT; y += 24) {
      g.fillRect(9, y, 6, 12);
      g.fillRect(MAP_WIDTH + 9, y, 6, 12);
    }
  }

  drawHud(game) {
    const { level, player } = game;
    // 1UP con colore che cicla (oneAnimation in Java)
    const hue = (game.frameCount * 4) % 360;
    this.text('1UP', 12, 8, { size: 22, color: `hsl(${hue} 90% 65%)` });
    this.text(String(game.score).padStart(6, '0'), 72, 8, { size: 22 });
    this.text('BONUS', 300, 8, { size: 22, color: PAL.gold });
    const t = level.timer;
    const timerColor = t <= 2000 && Math.floor(game.frameCount / 15) % 2 ? '#ff5a5a' : '#fff';
    this.text(String(t).padStart(5, ' '), 380, 8, { size: 22, color: timerColor });
    this.text(`HI ${String(Math.max(game.hiScore, game.score)).padStart(6, '0')}`, 756, 8, { size: 22, align: 'right', color: '#b9a8ff' });

    // vite in basso a sinistra
    const lifeY = MAP_HEIGHT + 10;
    for (let k = 0; k < player.lives; k++) {
      this.ctx.drawImage(ART.lifeIcon, 8 + k * 30, lifeY, 30, 30);
    }
    const name = level.name ? ` · ${level.name}` : '';
    this.text(`ROUND ${game.levelIndex + 1}${name}`, 756, MAP_HEIGHT + 16, { size: 20, align: 'right', color: '#d9ccff' });
  }

  drawPlay(game) {
    const g = this.ctx;
    const { level, player, effect } = game;
    g.drawImage(ART.background, BORDER_X, BORDER_Y);
    this.drawFrame();
    this.drawHud(game);
    level.drawElement(g);
    level.drawEnemy(g);
    level.drawEnemyVisualEffect(g);
    player.draw(g);
    effect.draw(g);
  }

  drawTitle(game) {
    const g = this.ctx;
    g.drawImage(ART.background, BORDER_X, BORDER_Y);
    g.fillStyle = 'rgba(7, 4, 15, 0.55)';
    g.fillRect(0, 0, CANVAS_W, CANVAS_H);
    this.drawFrame();

    const cx = CANVAS_W / 2;
    const bob = Math.round(Math.sin(game.frameCount / 20) * 4);
    this.text(GAME_TITLE.toUpperCase(), cx, 110 + bob, { size: 64, align: 'center', color: PAL.gold });
    this.text(GAME_SUBTITLE, cx, 190, { size: 22, align: 'center', color: '#d9ccff' });

    // vetrina dei personaggi
    const row = [ART.hero[1][0], ART.block[0], ART.sigil[0], ART.portal[4], ART.wisp[0][0], ART.ember[0][0], ART.brute[0][0], ART.hexer[0][0]];
    const x0 = cx - (row.length * 56) / 2 + 4;
    row.forEach((img, k) => g.drawImage(img, x0 + k * 56, 250));

    if (game.screen === SCREEN.GAME_OVER) {
      this.text('GAME OVER', cx, 330, { size: 40, align: 'center', color: '#ff6b6b' });
    } else if (game.screen === SCREEN.VICTORY) {
      this.text('HAI SIGILLATO TUTTI I PORTALI!', cx, 330, { size: 30, align: 'center', color: PAL.gem });
    }
    if (game.score || game.hiScore) {
      this.text(`PUNTEGGIO ${game.score}   RECORD ${game.hiScore}`, cx, 380, { size: 20, align: 'center' });
    }
    if (game.screenTimer === 0 && Math.floor(game.frameCount / 30) % 2 === 0) {
      this.text('PREMI INVIO', cx, 430, { size: 30, align: 'center' });
    }
    const help = [
      '← →  corri     ↑  salta     ↓  accucciati',
      'A / SPAZIO  crea o dissolvi un blocco di cristallo',
      'Prendi il sigillo e raggiungi il portale prima che finisca il bonus',
      'M  audio on/off',
    ];
    help.forEach((line, k) => this.text(line, cx, 500 + k * 28, { size: 17, align: 'center', color: '#bfb3e6', bold: false }));
  }
}
