export class DataLoader {
  constructor() {
    this.maps = new Map();
    this.stories = new Map();
    this.spirits = null;
  }
  async loadSpirits() {
    if (this.spirits) return this.spirits;
    const res = await fetch('data/spirits.json');
    if (!res.ok) throw new Error('Errore nel caricamento di data/spirits.json');
    this.spirits = await res.json();
    return this.spirits;
  }
  async loadMap(mapId) {
    if (this.maps.has(mapId)) return this.maps.get(mapId);
    const res = await fetch(`data/maps/${mapId}.json`);
    if (!res.ok) throw new Error(`Mappa non trovata: data/maps/${mapId}.json`);
    const data = await res.json();
    this.maps.set(mapId, data);
    return data;
  }
  async loadStory(storyId = 'cap1') {
    if (this.stories.has(storyId)) return this.stories.get(storyId);
    const res = await fetch(`data/story/${storyId}.json`);
    if (!res.ok) throw new Error(`Storia non trovata: data/story/${storyId}.json`);
    const data = await res.json();
    this.stories.set(storyId, data);
    return data;
  }
}