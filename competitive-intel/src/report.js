'use strict';

const fs = require('fs');
const path = require('path');

function scoreColor(score) {
  if (score >= 8) return { bg: '#10b981', text: '#fff', label: 'Alto Fit' };
  if (score >= 6) return { bg: '#f59e0b', text: '#000', label: 'Médio Fit' };
  if (score >= 4) return { bg: '#6366f1', text: '#fff', label: 'Fit Parcial' };
  return { bg: '#6b7280', text: '#fff', label: 'Baixo Fit' };
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch { return dateStr; }
}

function daysRunning(startDate, endDate) {
  if (!startDate) return null;
  const end = endDate ? new Date(endDate) : new Date();
  const diff = Math.round((end - new Date(startDate)) / 86400000);
  return diff > 0 ? diff : null;
}

function renderMedia(ad) {
  const thumb = ad.thumbnailUrl || ad.imageUrl;
  const video = ad.videoUrl;

  if (video) {
    return `
      <div class="media-wrapper">
        <video muted loop playsinline preload="none" poster="${thumb || ''}"
               class="ad-media" onclick="this.paused?this.play():this.pause()">
          <source src="${video}" type="video/mp4" referrerpolicy="no-referrer">
        </video>
        <div class="media-badge video-badge">▶ Vídeo</div>
      </div>`;
  }
  if (thumb) {
    return `
      <div class="media-wrapper">
        <img src="${thumb}" alt="Criativo do anúncio" class="ad-media" referrerpolicy="no-referrer"
             loading="lazy" onerror="this.parentElement.innerHTML='<div class=\\'no-media\\'>Mídia indisponível</div>'">
        <div class="media-badge image-badge">🖼 Imagem</div>
      </div>`;
  }
  return `<div class="no-media">Sem criativo disponível</div>`;
}

function renderCard(ad, index) {
  const a = ad.analysis || {};
  const score = a.fitScore || 0;
  const color = scoreColor(score);
  const days = daysRunning(ad.startDate, ad.endDate);
  const triggers = (a.emotionalTriggers || []).slice(0, 3);

  const copyBody = ad.bodyText || ad.description || '';
  const copyDisplay = copyBody.length > 280 ? copyBody.slice(0, 280) + '...' : copyBody;

  return `
    <div class="ad-card" data-score="${score}" data-angle="${a.salesAngle || ''}">
      <div class="card-header">
        <span class="ad-index">#${String(index + 1).padStart(2, '0')}</span>
        <div class="page-info">
          <span class="page-name">${escapeHtml(ad.pageName || 'Anunciante desconhecido')}</span>
          ${ad.isActive ? '<span class="status-badge active">● Ativo</span>' : '<span class="status-badge inactive">● Inativo</span>'}
        </div>
        <div class="fit-score-badge" style="background:${color.bg};color:${color.text}">
          <span class="score-num">${score}</span><span class="score-max">/10</span>
          <span class="score-label">${color.label}</span>
        </div>
      </div>

      ${renderMedia(ad)}

      <div class="card-body">
        <div class="ad-dates">
          <span title="Início da veiculação">📅 ${formatDate(ad.startDate)}</span>
          ${days ? `<span class="days-badge">${days}d rodando</span>` : ''}
          ${ad.endDate ? `<span title="Fim">→ ${formatDate(ad.endDate)}</span>` : '<span class="still-running">ainda ativo</span>'}
        </div>

        ${ad.headline ? `<h3 class="ad-headline">${escapeHtml(ad.headline)}</h3>` : ''}
        ${copyDisplay ? `
        <div class="ad-copy">
          <p class="copy-text">${escapeHtml(copyDisplay)}</p>
          ${copyBody.length > 280 ? `<button class="expand-btn" onclick="toggleCopy(this)">Ver mais ↓</button>
          <p class="copy-full hidden">${escapeHtml(copyBody)}</p>` : ''}
        </div>` : '<p class="no-copy">Copy não disponível</p>'}

        ${ad.cta ? `<div class="cta-box">${escapeHtml(ad.cta)}</div>` : ''}

        <div class="insight-box">
          <div class="insight-header">
            <span class="insight-icon">🧠</span>
            <span class="insight-title">Insight da IA</span>
            <span class="angle-tag">${escapeHtml(a.salesAngle || 'N/A')}</span>
          </div>

          <div class="insight-grid">
            <div class="insight-item">
              <span class="insight-label">Por que esse score?</span>
              <p class="insight-value">${escapeHtml(a.fitReason || '—')}</p>
            </div>
            <div class="insight-item">
              <span class="insight-label">Como o ângulo foi usado</span>
              <p class="insight-value">${escapeHtml(a.angleExplanation || '—')}</p>
            </div>
            <div class="insight-item full-width">
              <span class="insight-label">💡 Como adaptar para o seu produto</span>
              <p class="insight-value highlight">${escapeHtml(a.adaptationTip || '—')}</p>
            </div>
            ${a.copyStructure ? `
            <div class="insight-item full-width">
              <span class="insight-label">Estrutura da Copy</span>
              <p class="insight-value mono">${escapeHtml(a.copyStructure)}</p>
            </div>` : ''}
          </div>

          ${triggers.length > 0 ? `
          <div class="triggers-row">
            <span class="insight-label">Gatilhos:</span>
            ${triggers.map(t => `<span class="trigger-chip">${escapeHtml(t)}</span>`).join('')}
          </div>` : ''}
        </div>
      </div>
    </div>`;
}

function generateHTML(ads) {
  const now = new Date().toLocaleString('pt-BR');
  const avgScore = (ads.reduce((s, a) => s + (a.analysis?.fitScore || 0), 0) / ads.length).toFixed(1);
  const activeCount = ads.filter(a => a.isActive).length;
  const angles = {};
  ads.forEach(a => {
    const angle = a.analysis?.salesAngle || 'N/A';
    angles[angle] = (angles[angle] || 0) + 1;
  });
  const topAngle = Object.entries(angles).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';

  const cards = ads.map((ad, i) => renderCard(ad, i)).join('\n');

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Inteligência Competitiva — Restauração de Fotos</title>
<script src="https://cdn.tailwindcss.com"></script>
<style>
  :root {
    --bg-primary: #0a0b0e;
    --bg-card: #111318;
    --bg-card-hover: #161a22;
    --border: #1e2330;
    --border-bright: #2a3348;
    --text-primary: #e8eaf0;
    --text-secondary: #8b95a8;
    --text-muted: #4a5568;
    --accent: #6366f1;
    --accent-glow: rgba(99,102,241,0.15);
    --green: #10b981;
    --yellow: #f59e0b;
    --purple: #8b5cf6;
    --red: #ef4444;
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    background: var(--bg-primary);
    color: var(--text-primary);
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
    min-height: 100vh;
    -webkit-font-smoothing: antialiased;
  }

  /* ── Header ── */
  .site-header {
    background: linear-gradient(180deg, #0d0f14 0%, transparent 100%);
    border-bottom: 1px solid var(--border);
    padding: 32px 24px 28px;
    position: sticky;
    top: 0;
    z-index: 100;
    backdrop-filter: blur(20px);
    background-color: rgba(10,11,14,0.92);
  }
  .header-inner { max-width: 1400px; margin: 0 auto; }
  .header-top { display: flex; align-items: center; gap: 16px; margin-bottom: 20px; flex-wrap: wrap; }
  .logo-mark {
    width: 42px; height: 42px; border-radius: 10px;
    background: linear-gradient(135deg, var(--accent) 0%, var(--purple) 100%);
    display: flex; align-items: center; justify-content: center;
    font-size: 20px; flex-shrink: 0;
  }
  .site-title { font-size: 22px; font-weight: 700; letter-spacing: -0.3px; }
  .site-subtitle { font-size: 13px; color: var(--text-secondary); margin-top: 2px; }
  .badge-generated {
    margin-left: auto; font-size: 11px; color: var(--text-muted);
    border: 1px solid var(--border); padding: 4px 10px; border-radius: 20px;
  }

  /* ── Stats bar ── */
  .stats-bar {
    display: flex; gap: 12px; flex-wrap: wrap;
  }
  .stat-pill {
    background: var(--bg-card); border: 1px solid var(--border);
    border-radius: 24px; padding: 6px 16px;
    display: flex; align-items: center; gap: 8px;
    font-size: 13px;
  }
  .stat-pill .stat-val { font-weight: 700; color: var(--text-primary); }
  .stat-pill .stat-key { color: var(--text-secondary); }

  /* ── Filters ── */
  .filters-bar {
    max-width: 1400px; margin: 0 auto;
    padding: 20px 24px;
    display: flex; gap: 10px; flex-wrap: wrap; align-items: center;
  }
  .filter-label { font-size: 13px; color: var(--text-secondary); margin-right: 4px; }
  .filter-btn {
    padding: 6px 14px; border-radius: 20px; font-size: 12px; font-weight: 500;
    border: 1px solid var(--border); background: transparent;
    color: var(--text-secondary); cursor: pointer; transition: all 0.15s;
  }
  .filter-btn:hover, .filter-btn.active {
    background: var(--accent); border-color: var(--accent);
    color: #fff;
  }
  .search-input {
    margin-left: auto; background: var(--bg-card); border: 1px solid var(--border);
    color: var(--text-primary); border-radius: 8px; padding: 7px 14px;
    font-size: 13px; outline: none; min-width: 220px;
    transition: border-color 0.15s;
  }
  .search-input:focus { border-color: var(--accent); }
  .search-input::placeholder { color: var(--text-muted); }

  /* ── Grid ── */
  .cards-grid {
    max-width: 1400px; margin: 0 auto; padding: 0 24px 60px;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));
    gap: 20px;
  }

  /* ── Card ── */
  .ad-card {
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: 16px;
    overflow: hidden;
    transition: border-color 0.2s, transform 0.2s, box-shadow 0.2s;
    display: flex; flex-direction: column;
  }
  .ad-card:hover {
    border-color: var(--border-bright);
    transform: translateY(-2px);
    box-shadow: 0 8px 32px rgba(0,0,0,0.4);
  }

  .card-header {
    display: flex; align-items: center; gap: 10px;
    padding: 14px 16px 10px;
    border-bottom: 1px solid var(--border);
    flex-wrap: wrap; gap: 8px;
  }
  .ad-index {
    font-size: 11px; font-weight: 700; color: var(--text-muted);
    font-variant-numeric: tabular-nums; flex-shrink: 0;
  }
  .page-info { flex: 1; min-width: 0; }
  .page-name { font-size: 13px; font-weight: 600; display: block;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .status-badge {
    font-size: 10px; font-weight: 600; padding: 2px 8px; border-radius: 20px;
    display: inline-block; margin-top: 3px;
  }
  .status-badge.active { background: rgba(16,185,129,0.12); color: var(--green); }
  .status-badge.inactive { background: rgba(107,114,128,0.12); color: var(--text-muted); }

  .fit-score-badge {
    display: flex; align-items: center; gap: 3px;
    padding: 5px 12px; border-radius: 10px; flex-shrink: 0;
  }
  .score-num { font-size: 18px; font-weight: 800; line-height: 1; }
  .score-max { font-size: 11px; opacity: 0.7; }
  .score-label { font-size: 10px; font-weight: 600; margin-left: 4px; opacity: 0.85; }

  /* ── Media ── */
  .media-wrapper { position: relative; background: #0d0f14; max-height: 240px; overflow: hidden; }
  .ad-media {
    width: 100%; max-height: 240px; object-fit: cover; display: block; cursor: pointer;
  }
  .media-badge {
    position: absolute; top: 8px; right: 8px;
    font-size: 10px; font-weight: 600; padding: 3px 8px; border-radius: 20px;
    backdrop-filter: blur(6px);
  }
  .video-badge { background: rgba(239,68,68,0.85); color: #fff; }
  .image-badge { background: rgba(99,102,241,0.8); color: #fff; }
  .no-media {
    height: 80px; display: flex; align-items: center; justify-content: center;
    font-size: 12px; color: var(--text-muted); background: #0d0f14;
  }

  /* ── Body ── */
  .card-body { padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 10px; flex: 1; }

  .ad-dates {
    display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
    font-size: 11px; color: var(--text-muted);
  }
  .days-badge {
    background: rgba(99,102,241,0.12); color: var(--accent);
    padding: 2px 8px; border-radius: 20px; font-weight: 600;
  }
  .still-running { color: var(--green); font-size: 10px; font-weight: 600; }

  .ad-headline {
    font-size: 15px; font-weight: 700; line-height: 1.4;
    color: var(--text-primary);
  }

  .ad-copy { }
  .copy-text { font-size: 13px; line-height: 1.6; color: var(--text-secondary); }
  .copy-full { font-size: 13px; line-height: 1.6; color: var(--text-secondary); }
  .copy-full.hidden { display: none; }
  .expand-btn {
    background: none; border: none; color: var(--accent); font-size: 12px;
    cursor: pointer; padding: 4px 0; font-weight: 500;
  }
  .no-copy { font-size: 12px; color: var(--text-muted); font-style: italic; }

  .cta-box {
    background: rgba(99,102,241,0.08); border: 1px solid rgba(99,102,241,0.2);
    border-radius: 8px; padding: 6px 12px;
    font-size: 12px; font-weight: 600; color: var(--accent);
    display: inline-block; align-self: flex-start;
  }

  /* ── Insight Box ── */
  .insight-box {
    background: linear-gradient(135deg, rgba(99,102,241,0.05) 0%, rgba(139,92,246,0.05) 100%);
    border: 1px solid rgba(99,102,241,0.2);
    border-radius: 12px; padding: 14px;
    margin-top: 4px;
  }
  .insight-header {
    display: flex; align-items: center; gap: 8px; margin-bottom: 12px;
  }
  .insight-icon { font-size: 16px; }
  .insight-title { font-size: 13px; font-weight: 700; color: var(--text-primary); flex: 1; }
  .angle-tag {
    font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;
    background: linear-gradient(135deg, var(--accent), var(--purple));
    color: #fff; padding: 3px 10px; border-radius: 20px;
  }

  .insight-grid {
    display: grid; grid-template-columns: 1fr 1fr; gap: 10px;
  }
  .insight-item { }
  .insight-item.full-width { grid-column: 1 / -1; }
  .insight-label {
    font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;
    color: var(--text-muted); display: block; margin-bottom: 4px;
  }
  .insight-value {
    font-size: 12px; line-height: 1.5; color: var(--text-secondary);
  }
  .insight-value.highlight {
    color: #c4b5fd;
    background: rgba(139,92,246,0.08);
    padding: 8px 10px; border-radius: 8px;
    border-left: 2px solid var(--purple);
  }
  .insight-value.mono {
    font-family: 'SF Mono', 'Fira Code', monospace; font-size: 11px;
    background: rgba(0,0,0,0.3); padding: 6px 10px; border-radius: 6px;
    color: #a8b4c8;
  }

  .triggers-row {
    margin-top: 10px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
  }
  .trigger-chip {
    font-size: 10px; font-weight: 600; padding: 3px 9px; border-radius: 20px;
    background: rgba(245,158,11,0.1); color: var(--yellow);
    border: 1px solid rgba(245,158,11,0.2);
  }

  /* ── Footer ── */
  .site-footer {
    border-top: 1px solid var(--border); padding: 24px;
    text-align: center; font-size: 12px; color: var(--text-muted);
  }
  .empty-state {
    max-width: 1400px; margin: 60px auto; text-align: center;
    color: var(--text-muted); font-size: 14px; padding: 0 24px;
  }

  /* ── Scrollbar ── */
  ::-webkit-scrollbar { width: 6px; }
  ::-webkit-scrollbar-track { background: var(--bg-primary); }
  ::-webkit-scrollbar-thumb { background: var(--border-bright); border-radius: 3px; }
</style>
</head>
<body>

<header class="site-header">
  <div class="header-inner">
    <div class="header-top">
      <div class="logo-mark">📸</div>
      <div>
        <div class="site-title">Inteligência Competitiva</div>
        <div class="site-subtitle">Facebook Ads Library · Restauração de Fotos com IA</div>
      </div>
      <div class="badge-generated">Gerado em ${now}</div>
    </div>
    <div class="stats-bar">
      <div class="stat-pill">
        <span class="stat-val">${ads.length}</span>
        <span class="stat-key">anúncios analisados</span>
      </div>
      <div class="stat-pill">
        <span class="stat-val">${activeCount}</span>
        <span class="stat-key">ainda ativos</span>
      </div>
      <div class="stat-pill">
        <span class="stat-val">${avgScore}</span>
        <span class="stat-key">score médio de fit</span>
      </div>
      <div class="stat-pill">
        <span class="stat-val">${topAngle}</span>
        <span class="stat-key">ângulo mais usado</span>
      </div>
    </div>
  </div>
</header>

<div class="filters-bar">
  <span class="filter-label">Filtrar por:</span>
  <button class="filter-btn active" onclick="filterCards('all', this)">Todos (${ads.length})</button>
  <button class="filter-btn" onclick="filterCards('active', this)">Ativos (${activeCount})</button>
  <button class="filter-btn" onclick="filterCards('high', this)">Score Alto (≥8)</button>
  <button class="filter-btn" onclick="filterCards('medium', this)">Score Médio (5–7)</button>
  <input type="text" class="search-input" id="searchInput"
         placeholder="🔍  Buscar por anunciante ou ângulo..."
         oninput="searchCards(this.value)">
</div>

<main class="cards-grid" id="cardsGrid">
${cards}
</main>

<div class="empty-state" id="emptyState" style="display:none">
  Nenhum anúncio corresponde ao filtro. Tente outra busca.
</div>

<footer class="site-footer">
  Motor de Inteligência Competitiva · Dados extraídos via Apify + Facebook Ads Library · Análise por IA
</footer>

<script>
  function toggleCopy(btn) {
    const full = btn.nextElementSibling;
    if (full.classList.contains('hidden')) {
      full.classList.remove('hidden');
      btn.textContent = 'Ver menos ↑';
    } else {
      full.classList.add('hidden');
      btn.textContent = 'Ver mais ↓';
    }
  }

  function filterCards(type, btn) {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('searchInput').value = '';

    const cards = document.querySelectorAll('.ad-card');
    let visible = 0;
    cards.forEach(card => {
      let show = true;
      if (type === 'active') show = card.querySelector('.status-badge.active') !== null;
      if (type === 'high') show = parseInt(card.dataset.score) >= 8;
      if (type === 'medium') {
        const s = parseInt(card.dataset.score);
        show = s >= 5 && s < 8;
      }
      card.style.display = show ? '' : 'none';
      if (show) visible++;
    });
    document.getElementById('emptyState').style.display = visible === 0 ? 'block' : 'none';
  }

  function searchCards(query) {
    const q = query.toLowerCase().trim();
    const cards = document.querySelectorAll('.ad-card');
    let visible = 0;
    cards.forEach(card => {
      const text = card.textContent.toLowerCase();
      const show = !q || text.includes(q);
      card.style.display = show ? '' : 'none';
      if (show) visible++;
    });
    document.getElementById('emptyState').style.display = visible === 0 ? 'block' : 'none';
  }

  // Auto-play videos on hover
  document.querySelectorAll('video.ad-media').forEach(v => {
    v.addEventListener('mouseenter', () => v.play().catch(() => {}));
    v.addEventListener('mouseleave', () => { v.pause(); v.currentTime = 0; });
  });
</script>
</body>
</html>`;
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function runReportGenerator(analyzedAds) {
  let ads = analyzedAds;

  if (!ads) {
    const inputPath = path.join(__dirname, '..', 'output', 'analyzed_ads.json');
    if (!fs.existsSync(inputPath)) throw new Error('analyzed_ads.json não encontrado. Rode o analyzer primeiro.');
    ads = JSON.parse(fs.readFileSync(inputPath, 'utf-8'));
  }

  console.log(`\n🎨  Gerando dashboard HTML para ${ads.length} anúncios...`);

  const html = generateHTML(ads);
  const outputPath = path.join(__dirname, '..', 'output', 'report.html');
  fs.writeFileSync(outputPath, html, 'utf-8');

  console.log(`✅  Dashboard gerado: output/report.html\n`);
  return outputPath;
}

module.exports = { runReportGenerator };
