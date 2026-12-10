# Glyphwright

Puzzle-platform in JavaScript (HTML5 Canvas, ES modules, nessuna dipendenza a runtime).
Un apprendista mago crea e dissolve blocchi di cristallo per raggiungere il sigillo
che apre il portale d'uscita, prima che il bonus arrivi a zero.

Il motore deriva dal progetto d'esame Java che si trova in `../SolomonsKey102199_2026`.
Grafica, suoni, livelli e nome sono nuovi e generati in codice: il progetto non usa
alcun file PNG o WAV.

## Avvio

```bash
npm install
npm run dev        # server di sviluppo (http://localhost:5173)
npm test           # test (Vitest)
npm run build      # build di produzione in dist/
```

Parametri di debug nell'URL: `?start` avvia subito una partita, `?level=N` parte dal
livello N, `?ticks=N` fa avanzare la simulazione di N tick.

## Comandi

| Tasto | Azione |
| --- | --- |
| ← → | corri |
| ↑ | salta (una testata incrina un blocco, la seconda lo rompe) |
| ↓ | accucciati (l'azione agisce in diagonale verso il basso) |
| A / Spazio | crea o dissolvi il blocco davanti |
| Invio | inizia la partita |
| M | audio on/off |

## Corrispondenza con il codice Java

| Java | JavaScript |
| --- | --- |
| `management/SolomonManager` | `src/game/Game.js` |
| `management/SolomonKeyListener` | `src/input/Input.js` |
| `level/Map` + `level.solomon` | `src/level/Level.js` + `src/levels/*.txt` |
| `sprite/Sprite` | `src/engine/Sprite.js` |
| collisioni in `Player`/`Witch`/`HGhost`/`Orco` | `src/engine/collide.js` |
| `utility/Graph`, `Vertex` | `src/engine/Graph.js` |
| `sprite/player/Player` | `src/entities/Hero.js` (+ `Caster.js`) |
| `sprite/element/Block`, `SilverBlock`, `Key`, `Door` | `Block.js`, `StoneBlock.js`, `Sigil.js`, `Portal.js` |
| `sprite/enemy/BlueFlame`, `HGhost`, `Orco`, `Witch` | `Ember.js`, `Wisp.js`, `Brute.js`, `Hexer.js` |
| `video/SolomonPanel`, `SolomonFrame` | `src/render/Renderer.js` |
| `video/VisualEffect` | `src/render/Effects.js` |
| `sound/*` | `src/audio/Sfx.js` (Web Audio) |
| immagini PNG | `src/art/SpriteFactory.js` (pixel-art generata) |

I due thread Java (logica e disegno) sono diventati un solo loop `requestAnimationFrame`
a passo fisso di 16 ms (62,5 tick al secondo, come il `1000/60` intero di Java). La logica conta i frame come in Java, quindi
velocità e tempi delle animazioni sono gli stessi.

## Differenze rispetto all'originale Java

- **Player e Witch** avevano lo stesso codice di fisica duplicato: ora condividono `Caster.js`.
- **Collisioni**: i casi di bordo ripetuti sono stati unificati in una sola funzione che
  salta le caselle fuori mappa.
- **Grafo**: Dijkstra con pesi unitari è diventato una visita in ampiezza che dà gli
  stessi percorsi. Con un bersaglio irraggiungibile il Java andava in ciclo infinito;
  ora restituisce un percorso vuoto.
- **Witch → Hexer**: `moveIA_Down()` era vuoto e il nemico si bloccava quando il percorso
  scendeva; ora dissolve il blocco sotto di sé. Una ricorsione infinita in `moveIA_Right()`
  è stata rimossa. I vertici del percorso sono copie, così il grafo non viene modificato.
- **Orco → Brute**: parte subito camminando (in Java solo dopo la prima morte del giocatore),
  mantiene la direzione dopo una caduta e non resta bloccato in "operating".
- **Livelli**: il formato a caratteri è lo stesso, con una riga `name:` opzionale. In Java
  `split("")` (Java 6/7) produceva una stringa vuota iniziale e spostava la mappa di una
  colonna; qui le colonne vengono lette correttamente. Ci sono quattro livelli e il punteggio
  somma il bonus rimasto alla fine di ogni livello.
- **Effetti sonori**: in Java `soundEffect()` era commentato; ora creazione, rottura e testata
  dei blocchi hanno un suono.

## Livelli

Sono file di testo in `src/levels/`, elencati in `src/levels/index.js`. La mappa ha
12 righe da 15 caratteri:

```
-  vuoto            b  blocco di cristallo   s  blocco di pietra
p  eroe             k  sigillo               d  portale
h  spirito (wisp)   f  fiamma (ember)        o  golem (brute)   w  mago rivale (hexer)
```

`time:` è il bonus iniziale (multiplo di 10): scende di 10 ogni 6 tick, cioè 100
unità al secondo.
- **Cerchio di stelle**: in Java `VisualEffect` dichiarava 16 stelle (`stars[]`,
  `MaxStarRotationCount = 64`, `starRotationCycle = 4`) ma l'effetto non era mai stato
  scritto. Ora, all'inizio del livello, dopo la stella che va dal portale al sigillo, 16 stelle
  in un cerchio di 7 caselle di raggio ruotano e si chiudono in 64 tick nel punto dove
  appare il sigillo.
