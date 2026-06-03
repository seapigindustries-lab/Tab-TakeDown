const STORAGE_KEY = 'savedSessions';

function escapeHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function getFavicon(url, favIconUrl) {
  if (favIconUrl) {
    return favIconUrl;
  }
  try {
    const urlObj = new URL(url);
    if (urlObj.protocol === 'chrome:' || urlObj.protocol === 'chrome-extension:') {
      return '';
    }
    return `https://www.google.com/s2/favicons?domain=${urlObj.hostname}&sz=32`;
  } catch {
    return '';
  }
}

function getSiteInfo(url, title) {
  const urlObj = new URL(url);
  const hostname = urlObj.hostname.replace('www.', '');
  
  const siteTypes = [
    { pattern: /youtube\.com|youtu\.be/, type: 'video' },
    { pattern: /reddit\.com|old\.reddit/, type: 'social' },
    { pattern: /twitter\.com|x\.com/, type: 'social' },
    { pattern: /facebook\.com/, type: 'social' },
    { pattern: /instagram\.com/, type: 'social' },
    { pattern: /linkedin\.com/, type: 'work' },
    { pattern: /github\.com|gitlab\.com|bitbucket\.org/, type: 'code' },
    { pattern: /stackoverflow\.com|stackexchange\.com/, type: 'code' },
    { pattern: /codepen\.io/, type: 'code' },
    { pattern: /jsfiddle\.net|replit\.com/, type: 'code' },
    { pattern: /amazon\.com|amzn\.to/, type: 'shopping' },
    { pattern: /ebay\.com/, type: 'shopping' },
    { pattern: /netflix\.com/, type: 'video' },
    { pattern: /spotify\.com/, type: 'music' },
    { pattern: /soundcloud\.com/, type: 'music' },
    { pattern: /discord\.com/, type: 'social' },
    { pattern: /slack\.com/, type: 'work' },
    { pattern: /notion\.so/, type: 'docs' },
    { pattern: /figma\.com/, type: 'design' },
    { pattern: /docs\.google\.com|sheets\.google\.com|slides\.google\.com/, type: 'docs' },
    { pattern: /drive\.google\.com/, type: 'docs' },
    { pattern: /mail\.google\.com|gmail\.com/, type: 'mail' },
    { pattern: /outlook\.com|hotmail\.com|live\.com/, type: 'mail' },
    { pattern: /wikipedia\.org/, type: 'reference' },
    { pattern: /medium\.com|substack\.com/, type: 'article' },
    { pattern: /news\.google\.com/, type: 'news' },
    { pattern: /craigslist\.org/, type: 'classifieds' },
    { pattern: /twitch\.tv/, type: 'video' },
    { pattern: /hulu\.com/, type: 'video' },
    { pattern: /primevideo\.com/, type: 'video' },
    { pattern: /zoom\.us/, type: 'video' },
    { pattern: /meet\.google\.com/, type: 'video' },
    { pattern: /dropbox\.com/, type: 'cloud' },
    { pattern: /cloudflare\.com/, type: 'tech' },
    { pattern: /paypal\.com/, type: 'finance' },
    { pattern: /chase\.com|bankofamerica\.com|wellsfargo\.com|citibank\.com/, type: 'finance' },
    { pattern: /coinbase\.com|binance\.com|kraken\.com/, type: 'finance' },
    { pattern: /steam\.store|steampowered\.com/, type: 'gaming' },
    { pattern: /epicgames\.com/, type: 'gaming' },
    { pattern: /localhost|127\.0\.0\.1/, type: 'dev' },
    { pattern: /file:\/\//, type: 'dev' },
  ];
  
  for (const site of siteTypes) {
    if (site.pattern.test(url)) {
      return { ...site, hostname };
    }
  }
  
  const extension = urlObj.pathname.split('.').pop()?.toLowerCase();
  if (['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'].includes(extension)) {
    return { type: 'document', hostname };
  }
  
  if (urlObj.protocol === 'file:') {
    return { type: 'dev', hostname };
  }
  
  if (urlObj.protocol === 'chrome:') {
    return { type: 'browser', hostname };
  }
  
  if (url.startsWith('data:')) {
    return { type: 'data', hostname };
  }
  
  return { type: 'web', hostname };
}

async function loadSavedSessions() {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  const sessions = result[STORAGE_KEY] || [];
  
  const select = document.getElementById('savedSessions');
  select.innerHTML = sessions.length 
    ? sessions.map(s => `<option value="${s.id}">${s.name} (${s.count} tabs)</option>`).join('')
    : '<option value="">-- No saved sessions --</option>';
  
  return sessions;
}

document.getElementById('saveTabs').addEventListener('click', async () => {
  const win = await chrome.windows.getLastFocused();
  const allTabs = await chrome.tabs.query({});
  const tabs = await chrome.tabs.query({ windowId: win.id });
  console.log('Window:', win.id, 'Window tabs:', tabs.length, 'All tabs:', allTabs.length);
  const sessionId = Date.now().toString();
  const sessionName = new Date().toLocaleString();
  
  const sessionData = {
    id: sessionId,
    name: sessionName,
    count: tabs.length,
    tabs: tabs.map(t => ({ title: t.title, url: t.url, favIconUrl: t.favIconUrl, notes: '' }))
  };
  
  const result = await chrome.storage.local.get(STORAGE_KEY);
  const sessions = result[STORAGE_KEY] || [];
  sessions.unshift(sessionData);
  await chrome.storage.local.set({ savedSessions: sessions });
  
  chrome.tabs.create({ url: chrome.runtime.getURL('viewer.html?sessionId=' + sessionId) });
  loadSavedSessions();
});

document.getElementById('loadSession').addEventListener('click', async () => {
  const select = document.getElementById('savedSessions');
  const sessionId = select.value;
  if (!sessionId) return;
  
  chrome.tabs.create({ url: chrome.runtime.getURL('viewer.html?sessionId=' + sessionId) });
});

document.getElementById('deleteSession').addEventListener('click', async () => {
  const select = document.getElementById('savedSessions');
  const sessionId = select.value;
  if (!sessionId) return;
  
  if (confirm("Delete this saved session?")) {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    const sessions = result[STORAGE_KEY] || [];
    const filtered = sessions.filter(s => s.id !== sessionId);
    await chrome.storage.local.set({ savedSessions: filtered });
    loadSavedSessions();
  }
});

document.getElementById('renameSession').addEventListener('click', async () => {
  const select = document.getElementById('savedSessions');
  const sessionId = select.value;
  if (!sessionId) return;
  
  const result = await chrome.storage.local.get(STORAGE_KEY);
  const sessions = result[STORAGE_KEY] || [];
  const session = sessions.find(s => s.id === sessionId);
  if (!session) return;
  
  const newName = prompt('Rename Tab-Sheet:', session.name);
  if (newName && newName.trim() && newName.trim() !== session.name) {
    session.name = newName.trim();
    session.count = session.tabs.length;
    await chrome.storage.local.set({ savedSessions: sessions });
    loadSavedSessions();
  }
});

loadSavedSessions();
