// ==================== BIOMAN — Suivi de performance TikTok ====================
// Données stockées localement dans le navigateur (localStorage), aucune donnée
// n'est envoyée à un serveur externe.

const STORAGE_KEY = 'bioman_tiktok_posts';

const MONTHS = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];

let posts = loadPosts();
let currentDate = new Date();
let selectedDayKey = null;
let selectedStatus = 'nonpublie';

let evolutionChart, retentionChart, hourChart;

// ---------- Storage helpers ----------
function loadPosts(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  }catch(e){
    console.error('Erreur de lecture du stockage local', e);
    return [];
  }
}
function savePosts(){
  try{
    localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
  }catch(e){
    console.error('Erreur d\'écriture du stockage local', e);
  }
}
function dateKey(y,m,d){
  return `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
}
function findPost(key){
  return posts.find(p => p.date === key);
}

// ==================== TABS ====================
document.querySelectorAll('.tab-btn').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    document.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.tab-panel').forEach(p=>p.classList.add('hidden'));
    const tab = btn.dataset.tab;
    document.getElementById(
      tab === 'calendrier' ? 'panel-calendrier' : tab === 'stats' ? 'panel-stats' : 'panel-graphs'
    ).classList.remove('hidden');

    if(tab === 'stats') renderStats();
    if(tab === 'graphs') renderGraphs();
  });
});

// ==================== CALENDRIER ====================
function populateSelectors(){
  const monthSelect = document.getElementById('monthSelect');
  const yearSelect = document.getElementById('yearSelect');
  monthSelect.innerHTML = MONTHS.map((m,i)=>`<option value="${i}">${m}</option>`).join('');
  const thisYear = new Date().getFullYear();
  const years = [];
  for(let y = thisYear - 2; y <= thisYear + 3; y++) years.push(y);
  yearSelect.innerHTML = years.map(y=>`<option value="${y}">${y}</option>`).join('');
}

function renderCalendar(){
  const y = currentDate.getFullYear();
  const m = currentDate.getMonth();
  document.getElementById('monthSelect').value = m;
  document.getElementById('yearSelect').value = y;

  const grid = document.getElementById('calendarGrid');
  grid.innerHTML = '';

  const firstDay = new Date(y, m, 1);
  // Monday = 0 ... Sunday = 6
  let startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(y, m + 1, 0).getDate();

  for(let i=0; i<startOffset; i++){
    const empty = document.createElement('div');
    empty.className = 'day-cell empty';
    grid.appendChild(empty);
  }

  const today = new Date();
  let counts = {publie:0, programme:0, nonpublie:0};

  for(let d=1; d<=daysInMonth; d++){
    const key = dateKey(y,m,d);
    const post = findPost(key);
    const cell = document.createElement('div');
    cell.className = 'day-cell';
    if(post) {
      cell.classList.add('status-' + post.status);
      counts[post.status]++;
    }
    if(today.getFullYear()===y && today.getMonth()===m && today.getDate()===d){
      cell.classList.add('today');
    }
    cell.innerHTML = `<span class="day-num">${d}</span>` +
      (post ? `<span class="day-tag">${escapeHtml(post.title || 'Sans titre')}</span>` : '');
    cell.addEventListener('click', ()=> openModal(key, y, m, d));
    grid.appendChild(cell);
  }

  document.getElementById('legendCounts').innerHTML =
    `<span><b>${counts.publie}</b> publiés</span>` +
    `<span><b>${counts.programme}</b> programmés</span>` +
    `<span><b>${counts.nonpublie}</b> à faire</span>`;
}

function escapeHtml(str){
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

document.getElementById('prevMonth').addEventListener('click', ()=>{
  currentDate.setMonth(currentDate.getMonth() - 1);
  renderCalendar();
});
document.getElementById('nextMonth').addEventListener('click', ()=>{
  currentDate.setMonth(currentDate.getMonth() + 1);
  renderCalendar();
});
document.getElementById('monthSelect').addEventListener('change', e=>{
  currentDate.setMonth(parseInt(e.target.value));
  renderCalendar();
});
document.getElementById('yearSelect').addEventListener('change', e=>{
  currentDate.setFullYear(parseInt(e.target.value));
  renderCalendar();
});

// ==================== MODAL ====================
const modalOverlay = document.getElementById('modalOverlay');

function openModal(key, y, m, d){
  selectedDayKey = key;
  const post = findPost(key);

  document.getElementById('modalDate').textContent = `${d} ${MONTHS[m].toLowerCase()} ${y}`;
  document.getElementById('postTitle').value = post ? post.title || '' : '';
  document.getElementById('postVues').value = post ? post.vues ?? '' : '';
  document.getElementById('postLikes').value = post ? post.likes ?? '' : '';
  document.getElementById('postComments').value = post ? post.comments ?? '' : '';
  document.getElementById('postRetention').value = post ? post.retention ?? '' : '';
  document.getElementById('postHour').value = post ? post.hour || '11:00' : '11:00';
  selectedStatus = post ? post.status : 'nonpublie';
  updateStatusButtons();

  document.getElementById('deleteBtn').classList.toggle('hidden', !post);
  modalOverlay.classList.remove('hidden');
}

function closeModal(){
  modalOverlay.classList.add('hidden');
  selectedDayKey = null;
}
document.getElementById('closeModal').addEventListener('click', closeModal);
modalOverlay.addEventListener('click', e=>{ if(e.target === modalOverlay) closeModal(); });

document.querySelectorAll('.seg-btn').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    selectedStatus = btn.dataset.status;
    updateStatusButtons();
  });
});
function updateStatusButtons(){
  document.querySelectorAll('.seg-btn').forEach(b=>{
    b.classList.toggle('active', b.dataset.status === selectedStatus);
  });
}

document.getElementById('saveBtn').addEventListener('click', ()=>{
  if(!selectedDayKey) return;
  const title = document.getElementById('postTitle').value.trim();
  const vues = parseInt(document.getElementById('postVues').value) || 0;
  const likes = parseInt(document.getElementById('postLikes').value) || 0;
  const comments = parseInt(document.getElementById('postComments').value) || 0;
  const retention = parseFloat(document.getElementById('postRetention').value) || 0;
  const hour = document.getElementById('postHour').value || '11:00';

  const existingIndex = posts.findIndex(p => p.date === selectedDayKey);
  const record = { date: selectedDayKey, title, vues, likes, comments, retention, hour, status: selectedStatus };

  if(existingIndex >= 0) posts[existingIndex] = record;
  else posts.push(record);

  savePosts();
  closeModal();
  renderCalendar();
});

document.getElementById('deleteBtn').addEventListener('click', ()=>{
  if(!selectedDayKey) return;
  posts = posts.filter(p => p.date !== selectedDayKey);
  savePosts();
  closeModal();
  renderCalendar();
});

// ==================== STATISTIQUES ====================
function renderStats(){
  const sorted = [...posts].sort((a,b)=> a.date.localeCompare(b.date));

  const totalVues = posts.reduce((s,p)=>s+ (p.vues||0), 0);
  const totalLikes = posts.reduce((s,p)=>s+ (p.likes||0), 0);
  const totalComments = posts.reduce((s,p)=>s+ (p.comments||0), 0);
  const withRetention = posts.filter(p=>p.retention>0);
  const avgRetention = withRetention.length
    ? withRetention.reduce((s,p)=>s+p.retention,0) / withRetention.length
    : 0;
  const engagement = totalVues > 0 ? ((totalLikes + totalComments) / totalVues) * 100 : 0;

  document.getElementById('totalVues').textContent = totalVues.toLocaleString('fr-FR');
  document.getElementById('totalLikes').textContent = totalLikes.toLocaleString('fr-FR');
  document.getElementById('totalComments').textContent = totalComments.toLocaleString('fr-FR');
  document.getElementById('engagementRate').textContent = engagement.toFixed(1) + '%';
  document.getElementById('avgRetention').textContent = avgRetention.toFixed(1) + '%';

  const list = document.getElementById('postsList');
  if(sorted.length === 0){
    list.innerHTML = '<div class="empty-state">Aucune publication enregistrée pour l\'instant.<br>Ajoute une publication depuis le calendrier.</div>';
    return;
  }

  list.innerHTML = sorted.map(p=>{
    const [y,m,d] = p.date.split('-');
    return `<div class="post-row" data-date="${p.date}">
      <div class="post-main">
        <span class="status-dot" style="background:${statusColor(p.status)}"></span>
        <div class="post-info">
          <div class="post-title">${escapeHtml(p.title || 'Sans titre')}</div>
          <div class="post-date">${d}/${m}/${y} · ${p.hour || ''}</div>
        </div>
      </div>
      <div class="post-stats">
        <span>&#128064; ${p.vues||0}</span>
        <span>&#10084;&#65039; ${p.likes||0}</span>
        <span>&#128172; ${p.comments||0}</span>
      </div>
    </div>`;
  }).join('');

  list.querySelectorAll('.post-row').forEach(row=>{
    row.addEventListener('click', ()=>{
      const key = row.dataset.date;
      const [y,m,d] = key.split('-').map(Number);
      currentDate = new Date(y, m-1, 1);
      openModal(key, y, m-1, d);
    });
  });
}

function statusColor(status){
  if(status === 'publie') return '#24d17a';
  if(status === 'programme') return '#f5a623';
  return '#fb4b5a';
}

// ==================== GRAPHIQUES ====================
function renderGraphs(){
  const sorted = [...posts]
    .filter(p => (p.vues||0) > 0 || (p.likes||0) > 0 || (p.comments||0) > 0)
    .sort((a,b)=> a.date.localeCompare(b.date));

  const labels = sorted.map(p=>{
    const [y,m,d] = p.date.split('-');
    return `${d}/${m}`;
  });

  const cyan = '#25F4EE', magenta = '#FE2C55', gold = '#F4C542';

  // ---- Évolution vues / likes / commentaires ----
  const evCtx = document.getElementById('evolutionChart');
  if(evolutionChart) evolutionChart.destroy();
  evolutionChart = new Chart(evCtx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        { label: 'Vues', data: sorted.map(p=>p.vues||0), borderColor: cyan, backgroundColor: 'rgba(37,244,238,0.15)', tension:0.3, fill:true },
        { label: "J'aime", data: sorted.map(p=>p.likes||0), borderColor: magenta, backgroundColor: 'transparent', tension:0.3 },
        { label: 'Commentaires', data: sorted.map(p=>p.comments||0), borderColor: gold, backgroundColor: 'transparent', tension:0.3 },
      ]
    },
    options: chartOptions()
  });

  // ---- Rétention ----
  const retCtx = document.getElementById('retentionChart');
  if(retentionChart) retentionChart.destroy();
  retentionChart = new Chart(retCtx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{ label: 'Rétention (%)', data: sorted.map(p=>p.retention||0), backgroundColor: 'rgba(254,44,85,0.55)', borderRadius:6 }]
    },
    options: chartOptions()
  });

  // ---- Vues moyennes par heure ----
  const hourBuckets = {};
  posts.forEach(p=>{
    if(!p.hour || !(p.vues>0)) return;
    const h = p.hour.split(':')[0] + 'h';
    if(!hourBuckets[h]) hourBuckets[h] = [];
    hourBuckets[h].push(p.vues);
  });
  const hourLabels = Object.keys(hourBuckets).sort();
  const hourAverages = hourLabels.map(h => {
    const arr = hourBuckets[h];
    return Math.round(arr.reduce((s,v)=>s+v,0) / arr.length);
  });

  const hourCtx = document.getElementById('hourChart');
  if(hourChart) hourChart.destroy();
  hourChart = new Chart(hourCtx, {
    type: 'bar',
    data: { labels: hourLabels, datasets: [{ label: 'Vues moyennes', data: hourAverages, backgroundColor: 'rgba(37,244,238,0.55)', borderRadius:6 }] },
    options: chartOptions()
  });

  const insight = document.getElementById('bestHourInsight');
  if(hourLabels.length > 0){
    const bestIndex = hourAverages.indexOf(Math.max(...hourAverages));
    insight.innerHTML = `&#9889; Ton meilleur créneau jusqu'ici semble être autour de <b>${hourLabels[bestIndex]}</b> (${hourAverages[bestIndex]} vues en moyenne).`;
  } else {
    insight.textContent = 'Ajoute des vues et une heure de publication pour voir ton meilleur créneau.';
  }

  // ---- Tableau ----
  const tbody = document.querySelector('#statsTable tbody');
  const tableSorted = [...posts].sort((a,b)=> b.date.localeCompare(a.date));
  tbody.innerHTML = tableSorted.map(p=>{
    const [y,m,d] = p.date.split('-');
    return `<tr>
      <td>${d}/${m}/${y}</td>
      <td>${escapeHtml(p.title || '—')}</td>
      <td>${p.hour || '—'}</td>
      <td>${p.vues||0}</td>
      <td>${p.likes||0}</td>
      <td>${p.comments||0}</td>
      <td>${p.retention ? p.retention + '%' : '—'}</td>
    </tr>`;
  }).join('') || '<tr><td colspan="7" style="text-align:center;color:var(--text-dim)">Aucune donnée</td></tr>';
}

function chartOptions(){
  return {
    responsive: true,
    plugins: {
      legend: { labels: { color: '#9797a3', font: { size: 11 } } }
    },
    scales: {
      x: { ticks: { color: '#9797a3' }, grid: { color: 'rgba(255,255,255,0.05)' } },
      y: { ticks: { color: '#9797a3' }, grid: { color: 'rgba(255,255,255,0.05)' }, beginAtZero: true }
    }
  };
}

// ==================== INIT ====================
populateSelectors();
renderCalendar();
