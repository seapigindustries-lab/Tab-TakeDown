var SESSION_ID = null;

function escapeHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function getFavicon(url, favIconUrl) {
  if (favIconUrl) {
    return favIconUrl;
  }
  try {
    var urlObj = new URL(url);
    if (urlObj.protocol === 'chrome:' || urlObj.protocol === 'chrome-extension:') {
      return '';
    }
    return 'https://www.google.com/s2/favicons?domain=' + urlObj.hostname + '&sz=32';
  } catch(e) {
    return '';
  }
}

function getSiteInfo(url, title) {
  var urlObj = new URL(url);
  var hostname = urlObj.hostname.replace('www.', '');

  var siteTypes = [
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

  for (var i = 0; i < siteTypes.length; i++) {
    if (siteTypes[i].pattern.test(url)) {
      return { type: siteTypes[i].type, hostname: hostname };
    }
  }

  var extension = urlObj.pathname.split('.').pop().toLowerCase();
  if (['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'].indexOf(extension) !== -1) {
    return { type: 'document', hostname: hostname };
  }

  if (urlObj.protocol === 'file:') {
    return { type: 'dev', hostname: hostname };
  }

  if (urlObj.protocol === 'chrome:') {
    return { type: 'browser', hostname: hostname };
  }

  if (url.startsWith('data:')) {
    return { type: 'data', hostname: hostname };
  }

  return { type: 'web', hostname: hostname };
}

function buildPageHTML(session) {
  var tabs = session.tabs;
  var sessionName = session.name;
  var asset = {
    logo: chrome.runtime.getURL('Assets/TabTakeDown-LightMode-Logo.png'),
    favicon: chrome.runtime.getURL('Assets/TabTakeDown-LightMode-Favicon.png'),
    openIcon: chrome.runtime.getURL('Assets/open2.png'),
    closeIcon: chrome.runtime.getURL('Assets/Close 2.png'),
    editIcon: chrome.runtime.getURL('Assets/edit 2.png'),
    startBase: chrome.runtime.getURL('Assets/Start-Base.png'),
    startHead: chrome.runtime.getURL('Assets/Start-Head.png'),
    startButton: chrome.runtime.getURL('Assets/Start-Button.png'),
    bliss: chrome.runtime.getURL('Assets/bliss.png'),
  };

  var tabItems = tabs.map(function(tab, index) {
    var info = getSiteInfo(tab.url, tab.title);
    var domain = info.hostname;
    var favicon = getFavicon(tab.url, tab.favIconUrl);
    var displayUrl = tab.url;
    try {
      displayUrl = new URL(tab.url).href;
    } catch(e) {}

    return '<li class="tab-item" data-type="' + escapeHtml(info.type) + '" data-index="' + index + '" data-title="' + escapeHtml(tab.title || '') + '" data-url="' + escapeHtml(tab.url) + '">' +
      '<div class="window-titlebar" data-action="open-tab">' +
        '<img class="window-icon" src="' + escapeHtml(favicon) + '" alt="">' +
        '<span class="window-title">' + escapeHtml(tab.title || tab.url) + '</span>' +
        '<span class="window-btn window-btn-open"><img src="' + asset.openIcon + '" alt="Open"></span>' +
        '<span class="window-btn window-btn-edit" data-action="edit-tab"><img src="' + asset.editIcon + '" alt="Edit"></span>' +
        '<span class="window-close" data-action="remove-tab"><img src="' + asset.closeIcon + '" alt="Close"></span>' +
      '</div>' +
      '<div class="window-content" data-action="open-tab">' +
        '<div class="tab-icon"><img src="' + escapeHtml(favicon) + '" alt="" width="32" height="32"></div>' +
        '<div class="tab-info">' +
          '<span class="tab-domain">' + escapeHtml(domain) + '</span>' +
          '<span class="tab-url">' + escapeHtml(displayUrl) + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="tab-notes-area">' +
        '<textarea class="tab-notes" data-action="notes-input" data-index="' + index + '" placeholder="Notes...">' + escapeHtml(tab.notes || '') + '</textarea>' +
      '</div>' +
      '<div class="tab-move-area">' +
        '<select class="tab-move-select" data-action="move-tab">' +
          '<option value="">Move to session...</option>' +
        '</select>' +
      '</div>' +
    '</li>';
  }).join('\n');

  var siteSummary = {};
  tabs.forEach(function(tab) {
    var info = getSiteInfo(tab.url, tab.title);
    var type = info.type;
    siteSummary[type] = (siteSummary[type] || 0) + 1;
  });

  return '<!DOCTYPE html>' +
  '<html data-session-id="' + escapeHtml(session.id) + '">' +
  '<head>' +
    '<meta charset="UTF-8">' +
    '<title>' + escapeHtml(sessionName || 'Saved Tabs') + ' - Tab Take Down</title>' +
    '<link rel="icon" href="' + asset.favicon + '" type="image/png">' +
    '<style>' +
      '* { box-sizing: border-box; }' +
      'body { font-family: Tahoma, sans-serif; max-width: 900px; margin: 0 auto; padding: 0 0 32px 0; background: url(\'' + asset.bliss + '\') no-repeat center center fixed; background-size: cover; min-height: 100vh; }' +
      '.start-bar { position: fixed; bottom: 0; left: 0; right: 0; height: 28px; background: url(\'' + asset.startBase + '\') repeat-x left bottom; background-size: 50px 28px; z-index: 100; }' +
      '.start-bar-inner { height: 100%; display: flex; align-items: center; padding: 0; gap: 5px; }' +
      '.start-bar-name { background: url(\'' + asset.startHead + '\') no-repeat center; background-size: 100% 100%; height: 28px; line-height: 28px; padding: 0 14px; color: white; font-size: 12px; font-weight: bold; text-shadow: 1px 1px 1px #333; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex-shrink: 1; min-width: 50px; }' +
      '.start-bar-name:hover { filter: brightness(1.15); }' +
      '.start-bar-sort { background: url(\'' + asset.startButton + '\') no-repeat center; background-size: 100% 100%; height: 23px; line-height: 23px; padding: 0 10px; color: white; font-size: 11px; font-weight: bold; text-shadow: 1px 1px 1px #333; cursor: pointer; white-space: nowrap; border: none; flex-shrink: 0; letter-spacing: 0.3px; }' +
      '.start-bar-sort:hover { filter: brightness(1.12); }' +
      '.start-bar-sort.active { filter: brightness(0.8); }' +
      '.content { background: #ece9d8; padding: 23px; border-radius: 9px 9px 0 0; margin: 23px; box-shadow: 0 2px 12px rgba(0,0,0,0.3); }' +
      '.stats { display: flex; gap: 23px; margin-bottom: 23px; padding: 17px; background: linear-gradient(to bottom, #f5f5f0, #ece9d8); border: 1px solid #a8a390; border-radius: 3px; }' +
      '.stat { text-align: center; }' +
      '.stat-value { font-size: 28px; font-weight: bold; color: #003399; }' +
      '.stat-label { font-size: 12px; color: #666; }' +
      '.metrics { background: linear-gradient(to bottom, #f5f5f0, #ece9d8); border: 1px solid #a8a390; border-radius: 3px; padding: 14px; margin-bottom: 17px; }' +
      '.metrics-title { color: #003399; font-size: 14px; font-weight: bold; margin-bottom: 9px; }' +
      '.metrics-content { display: flex; flex-wrap: wrap; gap: 7px; }' +
      '.metrics-tag { background: linear-gradient(to bottom, #ece9d8, #d4d0c8); border: 1px solid #0f2460; border-radius: 3px; padding: 3px 12px; font-size: 12px; color: #333; cursor: pointer; box-shadow: inset 0 1px 0 rgba(255,255,255,0.5); }' +
      '.metrics-tag:hover { background: linear-gradient(to bottom, #f5f5f0, #e0dcd0); }' +
      '.metrics-tag.active { background: linear-gradient(to bottom, #245edb, #3a6ea5); color: white; }' +
      '.group-header { background: linear-gradient(to bottom, #d4d0c8, #c8c4b8); padding: 5px 12px; font-size: 13px; font-weight: bold; color: #333; border: 1px solid #a8a390; border-radius: 3px 3px 0 0; margin: 17px 0 0 0; }' +
      '.section-title { color: #003399; font-size: 16px; font-weight: bold; margin: 23px 0 12px 0; padding-bottom: 6px; border-bottom: 1px solid #a8a390; display: flex; align-items: center; gap: 12px; }' +
      '.clear-filter { font-size: 12px; color: #666; cursor: pointer; font-weight: normal; }' +
      '.clear-filter:hover { color: #245edb; }' +
      'ul { list-style: none; padding: 0; margin: 0; }' +
      'li.tab-item { margin: 0 0 12px 0; padding: 0; background: white; border: 1px solid #a8a390; border-radius: 3px; overflow: hidden; }' +
      'li.tab-item:hover { background: #f5f5f0; }' +
      '.window-titlebar { background: linear-gradient(to bottom, #245edb, #3a6ea5); padding: 3px 5px 3px 7px; display: flex; align-items: center; justify-content: space-between; cursor: pointer; gap: 2px; }' +
      '.window-icon { width: 18px; height: 18px; border-radius: 2px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }' +
      '.window-icon img { width: 16px; height: 16px; }' +
      '.window-title { color: white; font-size: 13px; font-weight: bold; text-shadow: 1px 1px 1px #1a3a7a; flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-left: 5px; }' +
      '.window-btn { width: 28px; height: 23px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }' +
      '.window-btn img, .window-close img { width: 18px; height: 18px; display: block; }' +
      '.window-close { width: 28px; height: 23px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; cursor: pointer; }' +
      '.window-btn-edit { width: 28px; height: 23px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; cursor: pointer; }' +
      '.tab-notes-area { padding: 7px 12px; border-top: 1px solid #d4d0c8; }' +
      '.tab-notes { width: 100%; font-family: Tahoma, sans-serif; font-size: 12px; padding: 5px 7px; border: 1px solid #a8a390; border-radius: 2px; background: #fafaf5; color: #333; resize: vertical; min-height: 32px; line-height: 1.4; }' +
      '.tab-notes:focus { outline: none; border-color: #245edb; background: white; }' +
      '.tab-move-area { padding: 0 12px 7px 12px; }' +
      '.tab-move-select { width: 100%; font-family: Tahoma, sans-serif; font-size: 12px; padding: 2px 5px; border: 1px solid #a8a390; border-radius: 2px; background: #fafaf5; color: #666; }' +
      '.tab-move-select:focus { outline: none; border-color: #245edb; }' +
      '.window-content { padding: 12px; display: flex; align-items: flex-start; gap: 14px; cursor: pointer; }' +
      '.tab-icon { width: 37px; height: 37px; border-radius: 5px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; background: white; }' +
      '.tab-icon img { width: 28px; height: 28px; }' +
      '.tab-info { flex: 1; min-width: 0; }' +
      '.tab-title { color: #245edb; text-decoration: none; font-size: 14px; display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }' +
      '.tab-title:hover { text-decoration: underline; }' +
      '.tab-domain { color: #666; font-size: 12px; display: block; margin-top: 2px; }' +
      '.tab-url { color: #999; font-size: 12px; display: block; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 580px; }' +
      '.button-row { margin-top: 23px; padding-top: 17px; border-top: 1px solid #a8a390; }' +
      'button { background: linear-gradient(to bottom, #ece9d8, #d4d0c8); border: 1px solid #0f2460; border-radius: 3px; padding: 7px 23px; font-family: Tahoma, sans-serif; font-size: 13px; cursor: pointer; box-shadow: inset 0 1px 0 rgba(255,255,255,0.5), 0 1px 2px rgba(0,0,0,0.3); }' +
      'button:hover { background: linear-gradient(to bottom, #f5f5f0, #e0dcd0); }' +
      'button:active { box-shadow: inset 0 1px 3px rgba(0,0,0,0.2); }' +
      'button.delete { background: linear-gradient(to bottom, #e8a8a8, #d88080); color: white; }' +
      'button.delete:hover { background: linear-gradient(to bottom, #f0b8b8, #e09090); }' +
    '</style>' +
  '</head>' +
  '<body>' +
    '<div class="content" id="content">' +
      '<div class="detailed-only">' +
        '<div class="stats">' +
          '<div class="stat"><div class="stat-value">' + tabs.length + '</div><div class="stat-label">Total Tabs</div></div>' +
          '<div class="stat"><div class="stat-value">' + new Set(tabs.map(function(t) { try { return new URL(t.url).hostname.replace('www.', ''); } catch(e) { return 'unknown'; } })).size + '</div><div class="stat-label">Sites</div></div>' +
          '<div class="stat"><div class="stat-value">' + Object.keys(siteSummary).length + '</div><div class="stat-label">Categories</div></div>' +
        '</div>' +
        '<div class="metrics">' +
          '<div class="metrics-title">Metrics</div>' +
          '<div class="metrics-content">' +
            Object.entries(siteSummary).sort(function(a, b) { return b[1] - a[1]; }).map(function(entry) {
              return '<button class="metrics-tag" data-action="filter" data-filter="' + escapeHtml(entry[0]) + '">' + escapeHtml(entry[0]) + ' (' + entry[1] + ')</button>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="section-title">' +
        '<span id="tabsTitle">' + escapeHtml(sessionName || 'Saved Tabs') + '</span>' +
        '<span class="clear-filter" id="clearFilter" data-action="clear-filter" style="display:none;">(Show All)</span>' +
      '</div>' +
      '<ul id="tabsList">' + tabItems + '</ul>' +
      '<div class="button-row"><button data-action="delete-session">Delete This Session</button></div>' +
    '</div>' +
    '<div class="start-bar">' +
      '<div class="start-bar-inner">' +
        '<span class="start-bar-name" data-action="rename-session">' + escapeHtml(sessionName || 'Saved Tabs') + '</span>' +
        '<span class="start-bar-sort active" data-action="sort" data-sort="default">Default</span>' +
        '<span class="start-bar-sort" data-action="sort" data-sort="alpha">A-Z</span>' +
        '<span class="start-bar-sort" data-action="sort" data-sort="category">Category</span>' +
        '<span class="start-bar-sort" data-action="sort" data-sort="domain">Domain</span>' +
      '</div>' +
    '</div>' +
  '</body>' +
  '</html>';
}

var currentFilter = null;

function esc(str) { return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

function initEventListeners() {
  document.addEventListener('click', function(e) {
    var target = e.target.closest('[data-action]');
    if (!target) return;
    var action = target.getAttribute('data-action');

    if (action === 'open-tab') {
      var item = target.closest('.tab-item');
      if (item && item.dataset.url) {
        window.open(item.dataset.url, '_blank');
      }
      return;
    }

    if (action === 'remove-tab') {
      e.stopPropagation();
      if (!confirm('Remove this tab from the list?')) return;
      var item = target.closest('.tab-item');
      if (!item) return;
      var url = item.dataset.url;
      chrome.storage.local.get('savedSessions', function(result) {
        var sessions = result.savedSessions || [];
        var session = sessions.find(function(s) { return s.id === SESSION_ID; });
        if (!session) return;
        session.tabs = session.tabs.filter(function(t) { return t.url !== url; });
        session.count = session.tabs.length;
        chrome.storage.local.set({ savedSessions: sessions }, function() {
          item.remove();
        });
      });
      return;
    }

    if (action === 'delete-session') {
      if (!confirm("Delete this saved session?")) return;
      try {
        chrome.storage.local.get('savedSessions', function(result) {
          var sessions = result.savedSessions || [];
          var filtered = sessions.filter(function(s) { return s.id !== SESSION_ID; });
          chrome.storage.local.set({ savedSessions: filtered }, function() {
            if (chrome.runtime.lastError) {
              alert('Error: ' + chrome.runtime.lastError.message);
              return;
            }
            window.close();
          });
        });
      } catch(e) {
        alert('Could not delete session. Please use the extension popup.');
      }
      return;
    }

    if (action === 'sort') {
      var sortType = target.getAttribute('data-sort');
      if (!sortType) return;
      sortTabs(sortType);
      return;
    }

    if (action === 'filter') {
      var filterType = target.getAttribute('data-filter');
      if (!filterType) return;
      filterBy(filterType);
      return;
    }

    if (action === 'clear-filter') {
      clearFilter();
      return;
    }

    if (action === 'edit-tab') {
      return;
    }

    if (action === 'rename-session') {
      if (e.target.tagName === 'INPUT') return;
      renameSession(target);
      return;
    }

    if (action === 'move-tab') {
      moveTab(target);
      return;
    }
  });

  document.addEventListener('input', function(e) {
    var target = e.target;
    if (target.getAttribute && target.getAttribute('data-action') === 'notes-input') {
      saveNote(target);
    }
  });
}

function populateMoveDropdowns() {
  chrome.storage.local.get('savedSessions', function(result) {
    var others = (result.savedSessions || []).filter(function(s) { return s.id !== SESSION_ID; });
    var selects = document.querySelectorAll('.tab-move-select');
    selects.forEach(function(sel) {
      var html = '<option value="">Move to session...</option>';
      others.forEach(function(s) {
        html += '<option value="' + s.id + '">' + esc(s.name) + ' (' + s.count + ' tabs)</option>';
      });
      sel.innerHTML = html;
    });
  });
}

function renameSession(target) {
  var currentName = target.textContent;
  var input = document.createElement('input');
  input.type = 'text';
  input.value = currentName;
  input.style.cssText = 'font:inherit;color:inherit;background:rgba(255,255,255,0.2);border:1px solid white;border-radius:2px;padding:2px 6px;width:100%;';
  target.textContent = '';
  target.appendChild(input);
  input.focus();
  input.select();
  function finish() {
    var newName = input.value.trim() || currentName;
    target.textContent = newName;
    chrome.storage.local.get('savedSessions', function(result) {
      var sessions = result.savedSessions || [];
      var session = sessions.find(function(s) { return s.id === SESSION_ID; });
      if (session) { session.name = newName; chrome.storage.local.set({ savedSessions: sessions }, function() {}); }
    });
  }
  input.addEventListener('blur', finish);
  input.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') { input.blur(); }
    if (e.key === 'Escape') { input.value = currentName; input.blur(); }
  });
}

function moveTab(select) {
  var targetId = select.value;
  if (!targetId) return;
  var item = select.closest('.tab-item');
  if (!item) return;
  var index = parseInt(item.dataset.index);

  chrome.storage.local.get('savedSessions', function(result) {
    var sessions = result.savedSessions || [];
    var src = sessions.find(function(s) { return s.id === SESSION_ID; });
    var dst = sessions.find(function(s) { return s.id === targetId; });
    if (!src || !dst) return;
    var tab = src.tabs[index];
    if (!tab) return;
    src.tabs = src.tabs.filter(function(t, i) { return i !== index; });
    src.count = src.tabs.length;
    dst.tabs.push(tab);
    dst.count = dst.tabs.length;
    chrome.storage.local.set({ savedSessions: sessions }, function() {
      item.remove();
      populateMoveDropdowns();
    });
  });
}

var notesTimers = {};
function saveNote(textarea) {
  var index = textarea.dataset.index;
  var note = textarea.value;
  if (notesTimers[index]) clearTimeout(notesTimers[index]);
  notesTimers[index] = setTimeout(function() {
    chrome.storage.local.get('savedSessions', function(result) {
      var sessions = result.savedSessions || [];
      var session = sessions.find(function(s) { return s.id === SESSION_ID; });
      if (!session || !session.tabs[index]) return;
      session.tabs[index].notes = note;
      chrome.storage.local.set({ savedSessions: sessions }, function() {});
    });
  }, 500);
}

function sortTabs(sortType) {
  try {
    var list = document.getElementById('tabsList');
    var items = Array.from(document.querySelectorAll('.tab-item'));
    var headers = document.querySelectorAll('.group-header');
    headers.forEach(function(h) { h.remove(); });

    document.querySelectorAll('.start-bar-sort').forEach(function(btn) { btn.classList.remove('active'); });
    document.querySelector('.start-bar-sort[data-sort="' + sortType + '"]').classList.add('active');

    if (sortType === 'alpha') {
      items.sort(function(a, b) {
        return a.dataset.title.localeCompare(b.dataset.title);
      });
    } else if (sortType === 'category') {
      var typeOrder = ['video', 'social', 'code', 'docs', 'shopping', 'music', 'gaming', 'mail', 'finance', 'work', 'news', 'reference', 'dev', 'web'];
      items.sort(function(a, b) {
        var orderA = typeOrder.indexOf(a.dataset.type);
        var orderB = typeOrder.indexOf(b.dataset.type);
        return (orderA === -1 ? 99 : orderA) - (orderB === -1 ? 99 : orderB);
      });

      var lastType = '';
      items.forEach(function(item) {
        var thisType = item.dataset.type || 'other';
        if (thisType !== lastType) {
          var header = document.createElement('div');
          header.className = 'group-header';
          header.textContent = '=== ' + thisType.toUpperCase() + ' ===';
          list.appendChild(header);
          lastType = thisType;
        }
        list.appendChild(item);
      });
      return;
    } else if (sortType === 'domain') {
      items.sort(function(a, b) {
        try {
          var da = new URL(a.dataset.url).hostname.replace('www.', '');
          var db = new URL(b.dataset.url).hostname.replace('www.', '');
          return da.localeCompare(db);
        } catch(e) { return 0; }
      });
      var lastDomain = '';
      items.forEach(function(item) {
        try {
          var thisDomain = new URL(item.dataset.url).hostname.replace('www.', '');
        } catch(e) { var thisDomain = 'unknown'; }
        if (thisDomain !== lastDomain) {
          var header = document.createElement('div');
          header.className = 'group-header';
          header.textContent = '=== ' + thisDomain.toUpperCase() + ' ===';
          list.appendChild(header);
          lastDomain = thisDomain;
        }
        list.appendChild(item);
      });
      return;
    } else {
      items.sort(function(a, b) {
        return parseInt(a.dataset.index) - parseInt(b.dataset.index);
      });
    }

    items.forEach(function(item) { list.appendChild(item); });
  } catch(e) {
    console.log('Sort error:', e);
  }
}

function filterBy(type) {
  try {
    currentFilter = type;
    var items = document.querySelectorAll('.tab-item');
    var tags = document.querySelectorAll('.metrics-tag');

    tags.forEach(function(tag) { tag.classList.remove('active'); });
    document.querySelector('.metrics-tag[data-filter="' + type + '"]').classList.add('active');

    items.forEach(function(item) {
      item.style.display = item.dataset.type === type ? 'block' : 'none';
    });

    document.getElementById('clearFilter').style.display = 'inline';
    document.getElementById('tabsTitle').textContent = 'Filtered: ' + type;
  } catch(e) {
    console.log('Filter error:', e);
  }
}

function clearFilter() {
  try {
    currentFilter = null;
    var items = document.querySelectorAll('.tab-item');
    var tags = document.querySelectorAll('.metrics-tag');

    tags.forEach(function(tag) { tag.classList.remove('active'); });
    items.forEach(function(item) { item.style.display = 'block'; });

    document.getElementById('clearFilter').style.display = 'none';
    document.getElementById('tabsTitle').textContent = document.querySelector('.start-bar-name').textContent;
  } catch(e) {
    console.log('Clear filter error:', e);
  }
}

function renderSession(session) {
  SESSION_ID = session.id;
  var html = buildPageHTML(session);
  document.open();
  document.write(html);
  document.close();
  initEventListeners();
  populateMoveDropdowns();
}

chrome.storage.local.get('savedSessions', function(result) {
  var params = new URLSearchParams(window.location.search);
  var sessionId = params.get('sessionId');
  var sessions = result.savedSessions || [];
  var session = sessions.find(function(s) { return s.id === sessionId; });
  if (session) {
    renderSession(session);
  } else {
    document.body.textContent = 'Session not found.';
  }
});
