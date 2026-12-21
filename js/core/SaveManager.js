const SAVE_KEY = 'aethelgard_cap1_save_v2';
export class SaveManager {
  static defaultState() {
    return {
      version: 2,
      zone: 'villaggio_piazza',
      position: { x: 600, y: 540 },
      flags: {
        intro_vista: false,
        tutorial_completato: false,
        has_stilo: false,
        avamposto_visitato: false,
        boss_intro_vista: false,
        boss_sconfitto: false
      },
      companions: [],
      capturedSpiritIds: [],
      clearedObstacles: [],
      fragments: 0,
      stiloLevel: 1,
      stiloMaxHp: 100,
      trailMaxLen: 95
    };
  }
  static hasSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return Boolean(parsed && parsed.version === 2);
    } catch { return false; }
  }
  static load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return this.defaultState();
      const parsed = JSON.parse(raw);
      const base = this.defaultState();
      return {
        ...base, ...parsed,
        position: { ...base.position, ...(parsed.position || {}) },
        flags: { ...base.flags, ...(parsed.flags || {}) },
        companions: Array.isArray(parsed.companions) ? parsed.companions : [],
        capturedSpiritIds: Array.isArray(parsed.capturedSpiritIds) ? parsed.capturedSpiritIds : [],
        clearedObstacles: Array.isArray(parsed.clearedObstacles) ? parsed.clearedObstacles : []
      };
    } catch { return this.defaultState(); }
  }
  static save(state) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, updatedAt: Date.now() })); } catch {}
  }
  static reset() {
    try { localStorage.removeItem(SAVE_KEY); } catch {}
    return this.defaultState();
  }
}