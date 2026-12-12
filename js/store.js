// Reads and writes data/reponses.json in the GitHub repo through the GitHub API.
// The token in config.js is a fine-grained token limited to this one repo's contents.
(function () {
  const FILE = 'data/reponses.json';
  const API = 'https://api.github.com';
  const cfg = window.APP_CONFIG || {};

  function repoInfo() {
    const host = location.hostname;
    if (host.endsWith('.github.io')) {
      return { owner: host.split('.')[0], repo: location.pathname.split('/').filter(Boolean)[0] || cfg.repo };
    }
    return { owner: cfg.owner, repo: cfg.repo };
  }

  function token() {
    if (!cfg.t) return '';
    try { return atob(cfg.t).split('').reverse().join(''); } catch (e) { return ''; }
  }

  function b64ToUtf8(b64) {
    const bin = atob(b64.replace(/\s/g, ''));
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  }

  function utf8ToB64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }

  function headers() {
    return { Authorization: 'Bearer ' + token(), Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  }

  function apiUrl() {
    const { owner, repo } = repoInfo();
    return `${API}/repos/${owner}/${repo}/contents/${FILE}`;
  }

  async function loadWithSha() {
    if (!token()) {
      const res = await fetch(FILE + '?v=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) throw new Error('Impossible de lire les réponses (' + res.status + ')');
      return { data: await res.json(), sha: null };
    }
    const res = await fetch(apiUrl() + '?t=' + Date.now(), { headers: headers(), cache: 'no-store' });
    if (!res.ok) throw new Error('Impossible de lire les réponses (' + res.status + ')');
    const json = await res.json();
    return { data: JSON.parse(b64ToUtf8(json.content)), sha: json.sha };
  }

  // mutate(data) changes the freshest copy; retried if someone else saved at the same time.
  async function save(mutate, message) {
    if (!token()) throw new Error("L'enregistrement n'est pas encore configuré (jeton manquant).");
    for (let attempt = 0; attempt < 5; attempt++) {
      const { data, sha } = await loadWithSha();
      mutate(data);
      const body = JSON.stringify(data, null, 2) + '\n';
      const res = await fetch(apiUrl(), {
        method: 'PUT',
        headers: { ...headers(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: message || 'Mise à jour des réponses', content: utf8ToB64(body), sha }),
      });
      if (res.ok) return data;
      if (res.status === 409 || res.status === 422) { await new Promise((r) => setTimeout(r, 600 + Math.random() * 900)); continue; }
      throw new Error("Échec de l'enregistrement (" + res.status + ')');
    }
    throw new Error('Trop de modifications en même temps, réessayez dans un instant.');
  }

  window.Store = {
    load: async () => (await loadWithSha()).data,
    save,
    canSave: () => !!token(),
  };
})();
