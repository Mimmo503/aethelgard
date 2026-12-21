// AssetLoader Zero-Config Drop-In:
// Cerca automaticamente tutti gli sprite e tile esterni dentro /assets/.
// Se un file non è ancora presente, fallisce in silenzio e il motore usa il fallback procedurale.
export class AssetLoader {
  constructor() {
    this.images = new Map();
    this.manifest = {
      player: 'assets/sprites/player.png',
      lyra: 'assets/sprites/lyra.png',
      bulla_1: 'assets/sprites/bulla_1.png',
      bulla_2: 'assets/sprites/bulla_2.png',
      scintilla: 'assets/sprites/scintilla.png',
      spirit_muschietto: 'assets/sprites/spirit_muschietto.png',
      spirit_fiammetto: 'assets/sprites/spirit_fiammetto.png',
      spirit_golem: 'assets/sprites/spirit_golem.png',
      boss_cervo: 'assets/sprites/boss_cervo.png',
      portrait_player: 'assets/sprites/portrait_player.png',
      portrait_lyra: 'assets/sprites/portrait_lyra.png',
      portrait_bulla: 'assets/sprites/portrait_bulla.png',
      tileset_aethelgard: 'assets/tiles/tileset_aethelgard.png',
      tree_canopy: 'assets/tiles/tree_canopy.png',
      house_village: 'assets/tiles/house_village.png',
      obelisk_corrupted: 'assets/tiles/obelisk_corrupted.png'
    };
  }
  loadImageSafe(key, src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => { this.images.set(key, img); resolve(true); };
      img.onerror = () => resolve(false);
      img.src = src;
    });
  }
  async loadAll() {
    await Promise.all(Object.entries(this.manifest).map(([k, s]) => this.loadImageSafe(k, s)));
    return this.images.size;
  }
  get(key) { return this.images.get(key) || null; }
  has(key) { return this.images.has(key); }
}