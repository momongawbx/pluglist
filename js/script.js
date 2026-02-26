// ═══════════════════════════════
//  DATA
// ═══════════════════════════════
const STORAGE_KEY_P = 'pluglist_plugins';
const STORAGE_KEY_C = 'pluglist_cats';

const CAT_COLORS = ['#4f46e5','#16a34a','#d97706','#dc2626','#0891b2','#9333ea','#be185d','#475569'];
const EMOJIS = ['🔌','🎨','🖼️','✏️','📐','🔧','💡','🎯','⚡','🌟','📏','🔍','🎭','🪄','📦','🖋️','🧩','🎪','🔗','🛠️','📋','💼'];

const DEFAULT_CATS = [
  { id: 'c1', name: 'デザイン', color: '#4f46e5' },
  { id: 'c2', name: '開発', color: '#16a34a' },
  { id: 'c3', name: 'ユーティリティ', color: '#d97706' },
];

const DEFAULT_PLUGINS = [
  { id: 'p1', name: 'Auto Layout Helper', cat: 'c1', icon: '📐', url: 'https://www.figma.com/community/plugin/784805207180695965', memo: 'Shift+A でクイック起動。\nフレームをレスポンシブにするのに最適。', tags: ['レイアウト', 'フレーム', '自動整列'], fav: false, usedAt: null, useCount: 0, date: '2025-01-10' },
  { id: 'p2', name: 'Iconify', cat: 'c1', icon: '🎨', url: 'https://www.figma.com/community/plugin/735098390272716381', memo: '400,000以上のアイコンを検索して挿入できる。\nMaterial Icons / Lucide など主要セット対応。', tags: ['アイコン', 'SVG', '素材'], fav: true, usedAt: '2026-02-24T10:00:00Z', useCount: 12, date: '2025-01-15' },
  { id: 'p3', name: 'Tokens Studio', cat: 'c2', icon: '🔧', url: 'https://www.figma.com/community/plugin/843461159747178978', memo: 'デザイントークンをGitHubと同期管理。\nJSONで書き出してコードに渡せる。', tags: ['トークン', 'GitHub', '変数'], fav: false, usedAt: '2026-02-20T09:00:00Z', useCount: 5, date: '2025-01-20' },
  { id: 'p4', name: 'Lorem ipsum', cat: 'c3', icon: '✏️', url: '', memo: 'テキストレイヤーを選択して実行するとダミーテキストを一括入力。', tags: ['テキスト', 'ダミー', '文字'], fav: false, usedAt: null, useCount: 0, date: '2025-01-22' },
];

function loadCats() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY_C)) || DEFAULT_CATS; } catch { return DEFAULT_CATS; }
}
function loadPlugins() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY_P)) || DEFAULT_PLUGINS; } catch { return DEFAULT_PLUGINS; }
}
function saveCats() { localStorage.setItem(STORAGE_KEY_C, JSON.stringify(cats)); }
function savePluginsStore() { localStorage.setItem(STORAGE_KEY_P, JSON.stringify(plugins)); }

let cats = loadCats();
let plugins = loadPlugins();
let activeCat = 'all';
let editingId = null;
let pickedEmoji = '🔌';
let pickedColor = CAT_COLORS[0];

// ═══════════════════════════════
//  RENDER
// ═══════════════════════════════
function getCat(id) { return cats.find(c => c.id === id); }

function render() {
  renderSidebar();
  renderGrid();
}

function renderSidebar() {
  document.getElementById('totalCount').textContent = `${plugins.length} plugins`;

  document.getElementById('count-all').textContent = plugins.length;

  document.getElementById('nav-all').className = 'nav-item' + (activeCat === 'all' ? ' active' : '');

  let html = '';
  cats.forEach(c => {
    const count = plugins.filter(p => p.cat === c.id).length;
    const isActive = activeCat === c.id;
    html += `<div class="nav-item ${isActive ? 'active' : ''}" style="--cat-color:${c.color}" onclick="selectCat('${c.id}')">
      <div class="nav-left">
        <div class="nav-dot"></div>
        <span>${esc(c.name)}</span>
      </div>
      <span class="nav-count">${count}</span>
    </div>`;
  });
  document.getElementById('catNavList').innerHTML = html;
}


function renderGrid() {
  const q = document.getElementById('searchInput').value.toLowerCase().trim();
  const sort = document.getElementById('sortSelect')?.value || 'date-desc';
  const titleEl = document.getElementById('mainTitle');

  let filtered = [...plugins];

  // ビューフィルター
  if (activeCat !== 'all') {
    filtered = filtered.filter(p => p.cat === activeCat);
  }

  // 検索（名前・メモ・タグ すべて対象）
  if (q) {
    filtered = filtered.filter(p =>
      p.name.toLowerCase().includes(q) ||
      (p.memo || '').toLowerCase().includes(q) ||
      (p.tags || []).some(t => t.toLowerCase().includes(q))
    );
  }

  // ソート
  if (sort === 'date-desc') filtered.sort((a,b) => (b.date||'').localeCompare(a.date||''));
  else if (sort === 'date-asc') filtered.sort((a,b) => (a.date||'').localeCompare(b.date||''));
  else if (sort === 'name-asc') filtered.sort((a,b) => a.name.localeCompare(b.name, 'ja'));

  // タイトル
  if (q) {
    titleEl.innerHTML = `"${esc(q)}" の検索結果`;
  } else if (activeCat !== 'all') {
    const c = getCat(activeCat);
    titleEl.innerHTML = `${esc(c?.name || '')}<em>のプラグイン</em>`;
  } else {
    titleEl.innerHTML = `すべての<em>プラグイン</em>`;
  }

  const grid = document.getElementById('pluginGrid');

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-wrap">
      <div class="empty-illustration">🗂️</div>
      <div class="empty-title">まだプラグインがありません</div>
      <div class="empty-sub">右上の「プラグインを追加」から<br>使っているプラグインを登録しよう</div>
    </div>`;
    return;
  }

  grid.innerHTML = filtered.map((p, i) => {
    const cat = getCat(p.cat);
    const color = cat?.color || '#9c988f';
    const hasUrl = !!(p.url && p.url.trim());
    const clickHandler = hasUrl ? `onclick="openPluginUrl(event, '${p.url.replace(/'/g,"&#39;")}')"` : '';
    const tags = p.tags || [];
    return `<div class="plugin-card ${hasUrl ? 'has-url' : ''}" style="--stripe-color:${color};animation-delay:${i * 0.04}s" ${clickHandler}>
      <div class="card-header">
        <div class="card-icon-name">
          <div class="plugin-emoji">${p.icon}</div>
          <div>
            <div class="plugin-name">${esc(p.name)}</div>
            ${cat ? `<div class="cat-chip" style="--chip-color:${color}"><span class="cat-chip-dot"></span>${esc(cat.name)}</div>` : ''}
          </div>
        </div>
        <div class="card-actions">
          <button class="icon-btn" onclick="event.stopPropagation();openEditModal('${p.id}')" title="編集">
            <svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4z"/></svg>
          </button>
          <button class="icon-btn del" onclick="event.stopPropagation();deletePlugin('${p.id}')" title="削除">
            <svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>
          </button>
        </div>
      </div>
      ${p.memo ? `<div class="memo-box">${esc(p.memo)}</div>` : `<div class="no-memo-text">— メモなし —</div>`}
      ${tags.length ? `<div class="tag-list">${tags.map(t => `<span class="tag-chip" data-tag="${t.replace(/"/g,'&quot;')}" onclick="event.stopPropagation();searchTag(this.dataset.tag)"><span class="tag-hash">#</span>${esc(t)}</span>`).join('')}</div>` : ''}
      <div class="card-footer">
        <div class="added-date">登録日 ${p.date || '—'}</div>
        ${hasUrl ? `<div class="url-badge">
          <svg width="10" height="10" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
          Community
        </div>` : ''}
      </div>
    </div>`;
  }).join('');
}

function esc(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>');
}

function selectCat(id) {
  activeCat = id;
  document.getElementById('searchInput').value = '';
  render();
  updateBottomNav();
}



function searchTag(tag) {
  document.getElementById('searchInput').value = tag;
  activeCat = 'all';
  render();
}

// ═══════════════════════════════
//  PLUGIN MODAL
// ═══════════════════════════════
function buildEmojiGrid() {
  document.getElementById('emojiGrid').innerHTML = EMOJIS.map(e =>
    `<button class="emoji-btn ${e === pickedEmoji ? 'picked' : ''}" onclick="pickEmoji('${e}')">${e}</button>`
  ).join('');
}

function pickEmoji(e) {
  pickedEmoji = e;
  document.querySelectorAll('.emoji-btn').forEach(b => {
    b.classList.toggle('picked', b.textContent === e);
  });
}

function buildCatSelect(selected) {
  document.getElementById('fCat').innerHTML =
    `<option value="">カテゴリなし</option>` +
    cats.map(c => `<option value="${c.id}" ${c.id === selected ? 'selected' : ''}>${c.name}</option>`).join('');
}

function openPluginUrl(e, url) {
  window.open(url, '_blank', 'noopener');
}

function openAddModal() {
  editingId = null;
  pickedEmoji = '🔌';
  document.getElementById('modalTitle').textContent = 'プラグインを追加';
  document.getElementById('fName').value = '';
  document.getElementById('fUrl').value = '';
  document.getElementById('fTags').value = '';
  document.getElementById('fMemo').value = '';
  document.getElementById('fName').classList.remove('error');
  buildEmojiGrid();
  buildCatSelect(activeCat !== 'all' ? activeCat : '');
  openModal('pluginModal');
  setTimeout(() => document.getElementById('fName').focus(), 150);
}

function openEditModal(id) {
  const p = plugins.find(x => x.id === id);
  if (!p) return;
  editingId = id;
  pickedEmoji = p.icon;
  document.getElementById('modalTitle').textContent = 'プラグインを編集';
  document.getElementById('fName').value = p.name;
  document.getElementById('fUrl').value = p.url || '';
  document.getElementById('fTags').value = (p.tags || []).join(' ');
  document.getElementById('fMemo').value = p.memo || '';
  document.getElementById('fName').classList.remove('error');
  buildEmojiGrid();
  buildCatSelect(p.cat);
  openModal('pluginModal');
}

function savePlugin() {
  const name = document.getElementById('fName').value.trim();
  if (!name) {
    document.getElementById('fName').classList.add('error');
    document.getElementById('fName').focus();
    return;
  }
  document.getElementById('fName').classList.remove('error');

  const cat = document.getElementById('fCat').value;
  const url = document.getElementById('fUrl').value.trim();
  const memo = document.getElementById('fMemo').value.trim();
  const tags = document.getElementById('fTags').value.trim()
    .split(/\s+/).filter(Boolean);
  const today = new Date().toISOString().slice(0, 10);

  if (editingId) {
    const p = plugins.find(x => x.id === editingId);
    Object.assign(p, { name, cat, url, memo, tags, icon: pickedEmoji });
  } else {
    plugins.push({ id: 'p' + Date.now(), name, cat, url, memo, tags, icon: pickedEmoji, fav: false, usedAt: null, useCount: 0, date: today });
  }

  savePluginsStore();
  closeModal('pluginModal');
  render();
  toast(editingId ? '✓ 保存しました' : '✓ 追加しました');
}

function deletePlugin(id) {
  const deleted = plugins.find(p => p.id === id);
  if (!deleted) return;
  plugins = plugins.filter(p => p.id !== id);
  savePluginsStore();
  render();
  toastWithUndo('「' + deleted.name + '」を削除しました', () => {
    plugins.push(deleted);
    savePluginsStore();
    render();
  });
}

// ═══════════════════════════════
//  CATEGORY MODAL
// ═══════════════════════════════
function buildColorGrid() {
  document.getElementById('colorGrid').innerHTML = CAT_COLORS.map(c =>
    `<div class="color-swatch ${c === pickedColor ? 'picked' : ''}" style="background:${c}" onclick="pickColor('${c}', this)"></div>`
  ).join('');
}

function pickColor(c, el) {
  pickedColor = c;
  document.querySelectorAll('.color-swatch').forEach(d => d.classList.remove('picked'));
  el.classList.add('picked');
}

function buildCatManage() {
  if (cats.length === 0) {
    document.getElementById('catManageList').innerHTML = `<div style="font-size:12px;color:var(--ink4);font-family:'JetBrains Mono',monospace;padding:8px 0">カテゴリがありません</div>`;
    return;
  }
  document.getElementById('catManageList').innerHTML = cats.map(c =>
    `<div class="cat-row">
      <div class="cat-row-name">
        <div style="width:10px;height:10px;border-radius:50%;background:${c.color}"></div>
        ${esc(c.name)}
        <span style="font-family:'JetBrains Mono',monospace;font-size:10px;color:var(--ink4)">(${plugins.filter(p=>p.cat===c.id).length})</span>
      </div>
      <button class="cat-row-del" onclick="deleteCat('${c.id}')">
        <svg width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg>
      </button>
    </div>`
  ).join('');
}

function openCatModal() {
  pickedColor = CAT_COLORS[0];
  document.getElementById('newCatName').value = '';
  document.getElementById('newCatName').classList.remove('error');
  buildColorGrid();
  buildCatManage();
  openModal('catModal');
  setTimeout(() => document.getElementById('newCatName').focus(), 150);
}

function addCat() {
  const name = document.getElementById('newCatName').value.trim();
  if (!name) {
    document.getElementById('newCatName').classList.add('error');
    document.getElementById('newCatName').focus();
    return;
  }
  document.getElementById('newCatName').classList.remove('error');
  cats.push({ id: 'c' + Date.now(), name, color: pickedColor });
  saveCats();
  document.getElementById('newCatName').value = '';
  buildCatManage();
  render();
  toast(`"${name}" を追加しました`);
}

function deleteCat(id) {
  const cat = getCat(id);
  const count = plugins.filter(p => p.cat === id).length;
  const msg = count > 0
    ? `「${cat?.name}」を削除しますか？\nこのカテゴリのプラグイン ${count} 件はカテゴリなしになります。`
    : `「${cat?.name}」を削除しますか？`;
  if (!confirm(msg)) return;

  cats = cats.filter(c => c.id !== id);
  plugins.forEach(p => { if (p.cat === id) p.cat = ''; });
  saveCats();
  savePluginsStore();
  if (activeCat === id) activeCat = 'all';
  buildCatManage();
  render();
  toast('カテゴリを削除しました');
}

// ═══════════════════════════════
//  MODAL UTILS
// ═══════════════════════════════
function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

document.querySelectorAll('.overlay').forEach(el => {
  el.addEventListener('click', e => { if (e.target === el) el.classList.remove('open'); });
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.overlay.open').forEach(el => el.classList.remove('open'));
  }
});

// ═══════════════════════════════
//  TOAST
// ═══════════════════════════════
let toastTimer;
function toast(msg) {
  const t = document.getElementById('toast');
  t.innerHTML = `<span>${msg}</span>`;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2500);
}

function toastWithUndo(msg, undoFn) {
  const t = document.getElementById('toast');
  t.innerHTML = `<span>${msg}</span><button class="toast-undo" onclick="undoAction()">元に戻す</button>`;
  t.classList.add('show');
  clearTimeout(toastTimer);
  window._undoFn = undoFn;
  toastTimer = setTimeout(() => {
    t.classList.remove('show');
    window._undoFn = null;
  }, 4000);
}

function undoAction() {
  if (window._undoFn) {
    window._undoFn();
    window._undoFn = null;
  }
  const t = document.getElementById('toast');
  t.classList.remove('show');
  clearTimeout(toastTimer);
}

// ═══════════════════════════════
//  EXPORT / IMPORT
// ═══════════════════════════════

// ═══════════════════════════════
//  MOBILE NAV
// ═══════════════════════════════
function updateBottomNav() {
  ['all','cats','search','sort'].forEach(id => {
    const el = document.getElementById('bnav-' + id);
    if (el) el.classList.remove('active');
  });
  if (activeCat === 'all') {
    document.getElementById('bnav-all')?.classList.add('active');
  } else {
    document.getElementById('bnav-cats')?.classList.add('active');
  }
}

function toggleMobileCats() {
  // カテゴリ一覧を動的に生成
  const list = document.getElementById('mobileCatList');
  list.innerHTML = `
    <div class="nav-item ${activeCat === 'all' ? 'active' : ''}" onclick="selectCat('all');closeModal('mobileCatSheet')">
      <div class="nav-left"><span>すべて</span></div>
      <span class="nav-count">${plugins.length}</span>
    </div>
    ${cats.map(c => `
      <div class="nav-item ${activeCat === c.id ? 'active' : ''}" style="--cat-color:${c.color}" onclick="selectCat('${c.id}');closeModal('mobileCatSheet')">
        <div class="nav-left"><div class="nav-dot"></div><span>${esc(c.name)}</span></div>
        <span class="nav-count">${plugins.filter(p=>p.cat===c.id).length}</span>
      </div>
    `).join('')}
  `;
  openModal('mobileCatSheet');
}

function focusMobileSearch() {
  const input = document.getElementById('searchInput');
  input?.focus();
  input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  document.getElementById('bnav-search')?.classList.add('active');
}

function toggleMobileSort() {
  const sel = document.getElementById('sortSelect');
  if (!sel) return;
  const options = [...sel.options];
  const cur = sel.selectedIndex;
  sel.selectedIndex = (cur + 1) % options.length;
  render();
}

// ═══════════════════════════════
//  INIT
// ═══════════════════════════════
render();
