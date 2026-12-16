/* Storage layer for the comparison set and named groups.
 *
 * Today: browser localStorage only (this device and browser; no login).
 * Later: swap `Store.adapter` for an account-backed adapter with the same
 * async get/set interface (for example one that calls an API after sign-in).
 * The rest of the app only calls the Store methods below, never localStorage.
 */
(function () {
  const PREFIX = 'sep.dashboard.v1.';

  const LocalAdapter = {
    name: 'This browser only',
    async get(key) {
      try { return JSON.parse(localStorage.getItem(PREFIX + key)); } catch (e) { return null; }
    },
    async set(key, value) {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    },
  };

  /* Example shape for later (not active):
  const AccountAdapter = {
    name: 'Synced to your account',
    async get(key) { const r = await fetch('/api/prefs/' + key, {credentials: 'include'}); return r.ok ? r.json() : null; },
    async set(key, value) { await fetch('/api/prefs/' + key, {method: 'PUT', credentials: 'include', body: JSON.stringify(value)}); },
  };
  */

  const Store = {
    adapter: LocalAdapter,
    async getSelection() { return (await this.adapter.get('selection')) || []; },
    async setSelection(ids) { await this.adapter.set('selection', [...new Set(ids)]); },
    async listGroups() { return (await this.adapter.get('groups')) || []; },
    async saveGroup(name, ids) {
      const groups = await this.listGroups();
      const i = groups.findIndex(g => g.name.toLowerCase() === name.toLowerCase());
      const g = { name, states: [...new Set(ids)], saved: new Date().toISOString() };
      if (i >= 0) groups[i] = g; else groups.push(g);
      await this.adapter.set('groups', groups);
      return groups;
    },
    async deleteGroup(name) {
      const groups = (await this.listGroups()).filter(g => g.name !== name);
      await this.adapter.set('groups', groups);
      return groups;
    },
    // Issues flagged by users ("issues to look at"). Later: an account adapter shares these with the owner.
    async listIssues() { return (await this.adapter.get('issues')) || []; },
    async addIssue(issue) {
      const list = await this.listIssues();
      const id = 'ISS-' + Date.now().toString(36).toUpperCase();
      list.unshift({ id, status: 'Open', created: new Date().toISOString(), ...issue });
      await this.adapter.set('issues', list); return list;
    },
    async updateIssue(id, patch) {
      const list = (await this.listIssues()).map(i => i.id === id ? { ...i, ...patch, updated: new Date().toISOString() } : i);
      await this.adapter.set('issues', list); return list;
    },
    async deleteIssue(id) { const list = (await this.listIssues()).filter(i => i.id !== id); await this.adapter.set('issues', list); return list; },
    async importIssues(arr) {
      const list = await this.listIssues(); const have = new Set(list.map(i => i.id));
      arr.forEach(i => { if (i && i.id && !have.has(i.id)) list.push(i); });
      list.sort((a, b) => (b.created || '').localeCompare(a.created || ''));
      await this.adapter.set('issues', list); return list;
    },
    async getPref(k) { return this.adapter.get('pref.' + k); },
    async setPref(k, v) { return this.adapter.set('pref.' + k, v); },
    async exportAll() { return { selection: await this.getSelection(), groups: await this.listGroups(), issues: await this.listIssues() }; },
    async importAll(obj) {
      if (Array.isArray(obj.selection)) await this.setSelection(obj.selection);
      if (Array.isArray(obj.groups)) await this.adapter.set('groups', obj.groups);
    },
  };

  window.Store = Store;
})();
