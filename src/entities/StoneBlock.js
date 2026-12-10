// Porting di sprite/element/SilverBlock.java: blocco di pietra indistruttibile.
import { Sprite } from '../engine/Sprite.js';
import { ART } from '../art/atlas.js';

export class StoneBlock extends Sprite {
  constructor(i, j) {
    super();
    this.x = this.getX_Map(j);
    this.y = this.getY_Map(i);
    this.active = true;
    this.visible = true;
    this.immutable = true;
  }

  isSolid() { return true; }

  frame() { return ART.stone; }
}
