/* ===================================================
   EventHub — Student Dashboard Logic
   =================================================== */

/* ---------- AUTH GUARD ---------- */
DB.init();
const user = DB.getCurrentUser();
if (!user || user.role !== 'student') {
  window.location.href = 'index.html';
}

/* ---------- STATE ---------- */
let browseCategory = 'all';
let myEventsFilter = 'upcoming';
let prevView       = 'discover';

/* ---------- INIT ---------- */
document.getElementById('sidebarName').textContent   = user.name;
document.getElementById('sidebarAvatar').textContent = user.name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();

updateRsvpBadge();
showView('discover');

/* ===================================================
   NAVIGATION
   =================================================== */
function showView(name) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  document.getElementById(`view-${name}`)?.classList.add('active');
  document.getElementById(`nav-${name}`)?.classList.add('active');

  const titles = {
    discover:    ['✨ Recommended', `Hello ${user.name.split(' ')[0]}! Here's what we picked for you.`],
    browse:      ['All Events', 'Browse and RSVP to upcoming events'],
    detail:      ['Event Details', ''],
    myevents:    ['My RSVPs', 'Events you\'re registered for'],
    checkin:     ['Check-In', 'Enter your event code to check in'],
    preferences: ['Preferences', 'Customize your event feed'],
  };

  const [title, sub] = titles[name] || ['', ''];
  document.getElementById('headerTitle').textContent = title;
  document.getElementById('headerSub').textContent   = sub;

  if (name === 'discover')    renderDiscover();
  if (name === 'browse')      renderBrowse();
  if (name === 'myevents')    renderMyEvents();
  if (name === 'checkin')     renderCheckinView();
  if (name === 'preferences') renderPreferences();
}

/* ===================================================
   TOAST
   =================================================== */
function toast(msg, type = 'info') {
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span class="toast-icon">${icons[type]}</span><span>${msg}</span>`;
  document.getElementById('toastContainer').appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

/* ===================================================
   UTILS
   =================================================== */
function updateRsvpBadge() {
  const fresh = DB.getStudent(user.id);
  if (fresh) document.getElementById('rsvpCount').textContent = (fresh.rsvps || []).length;
}

function getStudentFresh() {
  return DB.getStudent(user.id) || user;
}

function categoryBadge(cat) {
  return `<span class="badge badge-cat-${cat}">${DB.categoryLabel(cat)}</span>`;
}

function isRsvpd(eventId) {
  return getStudentFresh().rsvps?.includes(eventId) || false;
}

function isCheckedIn(eventId) {
  return getStudentFresh().checkedIn?.includes(eventId) || false;
}

function rsvpButton(ev) {
  if (ev.status === 'completed') return `<span class="badge badge-gray">Event Ended</span>`;
  if (isCheckedIn(ev.id)) return `<span class="badge badge-success">✅ Attended</span>`;
  if (isRsvpd(ev.id))     return `<button class="btn btn-ghost btn-sm" onclick="cancelRsvp('${ev.id}',event)">Cancel RSVP</button>`;
  if (ev.rsvps.length >= ev.capacity) return `<span class="badge badge-danger">Full</span>`;
  return `<button class="btn btn-primary btn-sm" onclick="doRsvp('${ev.id}',event)">RSVP</button>`;
}

/* ===================================================
   EVENT CARD RENDERER
   =================================================== */
function renderEventCard(ev, showDetail = true) {
  const daysLabel = DB.daysUntil(ev.date);
  const spotsLeft = ev.capacity - ev.rsvps.length;
  const rsvpd     = isRsvpd(ev.id);
  const checkedIn = isCheckedIn(ev.id);

  return `
    <div class="event-card${rsvpd ? ' rsvpd' : ''}" onclick="${showDetail ? `showStudentDetail('${ev.id}')` : ''}">
      ${rsvpd && !checkedIn ? `<div style="background:var(--primary);color:#fff;font-size:11px;font-weight:700;text-align:center;padding:4px;letter-spacing:0.5px;">🎟️ REGISTERED</div>` : ''}
      ${checkedIn ? `<div style="background:var(--success);color:#fff;font-size:11px;font-weight:700;text-align:center;padding:4px;letter-spacing:0.5px;">✅ ATTENDED</div>` : ''}
      <div class="event-card-banner cat-${ev.category}">${ev.imageEmoji}</div>
      <div class="event-card-body">
        <div class="event-card-tags">
          ${categoryBadge(ev.category)}
          ${ev.status === 'upcoming' ? `<span class="badge badge-info">${daysLabel}</span>` : `<span class="badge badge-gray">Completed</span>`}
        </div>
        <div class="event-card-title">${ev.title}</div>
        <div class="event-card-meta">
          <span>📅 ${DB.formatDate(ev.date)}</span>
          <span>📍 ${ev.location}</span>
          <span>🎟️ ${ev.rsvps.length} registered</span>
        </div>
        <div class="event-card-footer" onclick="event.stopPropagation()">
          <span class="event-card-capacity">
            ${ev.status === 'upcoming' ? `<strong>${spotsLeft > 0 ? spotsLeft : 'No'}</strong> spots left` : ''}
          </span>
          ${rsvpButton(ev)}
        </div>
      </div>
    </div>
  `;
}

/* ===================================================
   DISCOVER VIEW
   =================================================== */
function renderDiscover() {
  const stu  = getStudentFresh();
  const recs = DB.getRecommendations(user.id);

  /* Banner */
  const hasPref = stu.preferences?.length > 0;
  document.getElementById('recBannerSub').textContent = hasPref
    ? `Based on your interests: ${stu.preferences.map(DB.categoryLabel).join(', ')}`
    : 'Set preferences to get a personalized feed';

  /* Top picks (score > 5, or first 4) */
  const topPicks = recs.filter(e => !isRsvpd(e.id)).slice(0, 4);
  document.getElementById('recommendedGrid').innerHTML = topPicks.length
    ? topPicks.map(e => renderEventCard(e)).join('')
    : `<div class="empty-state" style="padding:40px 16px;grid-column:1/-1;">
        <div class="empty-icon">🎉</div>
        <h3>You're all caught up!</h3>
        <p>You've RSVPd to all recommended events, or no upcoming events match your preferences.</p>
        <button class="btn btn-primary" onclick="showView('browse')">Browse All Events</button>
       </div>`;

  /* Coming soon (next 7 days or upcoming) */
  const soon = DB.getEvents()
    .filter(e => e.status === 'upcoming')
    .sort((a,b) => new Date(a.date) - new Date(b.date))
    .slice(0, 4);

  document.getElementById('soonGrid').innerHTML = soon.length
    ? soon.map(e => renderEventCard(e)).join('')
    : `<p class="text-muted" style="font-size:13px;">No upcoming events.</p>`;
}

/* ===================================================
   BROWSE VIEW
   =================================================== */
function setBrowseFilter(btn, cat) {
  browseCategory = cat;
  document.querySelectorAll('#view-browse .filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderBrowse();
}

function renderBrowse() {
  const search = (document.getElementById('browseSearch')?.value || '').toLowerCase();
  let events = DB.getEvents().filter(e => e.status === 'upcoming');

  if (browseCategory !== 'all') events = events.filter(e => e.category === browseCategory);
  if (search) events = events.filter(e =>
    e.title.toLowerCase().includes(search) ||
    e.description.toLowerCase().includes(search) ||
    e.location.toLowerCase().includes(search) ||
    (e.tags||[]).some(t => t.toLowerCase().includes(search))
  );

  events.sort((a,b) => new Date(a.date) - new Date(b.date));

  document.getElementById('browseGrid').innerHTML = events.length
    ? events.map(e => renderEventCard(e)).join('')
    : `<div class="empty-state" style="grid-column:1/-1;">
        <div class="empty-icon">🔍</div>
        <h3>No events found</h3>
        <p>${search ? 'No results match your search.' : 'No upcoming events in this category.'}</p>
       </div>`;
}

/* ===================================================
   MY EVENTS VIEW
   =================================================== */
function setMyFilter(btn, filter) {
  myEventsFilter = filter;
  document.querySelectorAll('#view-myevents .filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderMyEvents();
}

function renderMyEvents() {
  const stu = getStudentFresh();
  const rsvps = stu.rsvps || [];
  let events = rsvps
    .map(id => DB.getEvent(id))
    .filter(Boolean)
    .filter(e => myEventsFilter === 'upcoming' ? e.status === 'upcoming' : e.status === 'completed');

  events.sort((a,b) => new Date(a.date) - new Date(b.date));

  document.getElementById('myEventsGrid').innerHTML = events.length
    ? events.map(e => renderEventCard(e)).join('')
    : `<div class="empty-state" style="grid-column:1/-1;">
        <div class="empty-icon">${myEventsFilter === 'upcoming' ? '📭' : '📂'}</div>
        <h3>${myEventsFilter === 'upcoming' ? 'No upcoming RSVPs' : 'No past events'}</h3>
        <p>${myEventsFilter === 'upcoming' ? "You haven't RSVPd to any upcoming events." : "You haven't attended any events yet."}</p>
        ${myEventsFilter === 'upcoming' ? `<button class="btn btn-primary" onclick="showView('browse')">Browse Events</button>` : ''}
       </div>`;
}

/* ===================================================
   EVENT DETAIL VIEW (STUDENT)
   =================================================== */
function showStudentDetail(eventId) {
  const ev  = DB.getEvent(eventId);
  if (!ev) return;
  const rsvpd     = isRsvpd(ev.id);
  const checkedIn = isCheckedIn(ev.id);
  const spotsLeft = ev.capacity - ev.rsvps.length;

  document.getElementById('eventDetailContent').innerHTML = `
    <div class="event-card-banner cat-${ev.category}" style="height:160px;border-radius:var(--radius-md);font-size:72px;display:flex;align-items:center;justify-content:center;position:relative;margin-bottom:20px;">
      ${ev.imageEmoji}
      <div class="event-detail-back" onclick="goBack()">← Back</div>
    </div>

    <div class="event-detail-info">
      <div>
        <div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
          ${categoryBadge(ev.category)}
          ${ev.status === 'upcoming' ? `<span class="badge badge-info">${DB.daysUntil(ev.date)}</span>` : `<span class="badge badge-gray">Completed</span>`}
          ${rsvpd ? `<span class="badge badge-success">✅ You're registered</span>` : ''}
          ${checkedIn ? `<span class="badge badge-success">✅ Attended</span>` : ''}
        </div>
        <div class="event-detail-title">${ev.title}</div>
        <div class="event-detail-meta">
          <span>📅 ${DB.formatDateTime(ev.date)}</span>
          ${ev.endDate ? `<span>→ ${DB.formatTime(ev.endDate)}</span>` : ''}
          <span>📍 ${ev.location}</span>
          <span>👥 ${ev.rsvps.length} / ${ev.capacity} registered</span>
        </div>
      </div>
      <div class="event-detail-actions">
        ${ev.status === 'completed'
          ? `<span class="badge badge-gray" style="font-size:13px;padding:8px 14px;">Event Ended</span>`
          : checkedIn
            ? `<span class="badge badge-success" style="font-size:13px;padding:8px 14px;">✅ Attended</span>`
            : rsvpd
              ? `<div style="display:flex;flex-direction:column;gap:8px;align-items:flex-end;">
                   <button class="btn btn-success" onclick="showView('checkin')">✅ Check In Now</button>
                   <button class="btn btn-ghost btn-sm" onclick="cancelRsvp('${ev.id}',event)">Cancel RSVP</button>
                 </div>`
              : spotsLeft > 0
                ? `<button class="btn btn-primary btn-lg" onclick="doRsvp('${ev.id}',event);this.disabled=true;this.textContent='RSVPd!'">RSVP Now</button>`
                : `<span class="badge badge-danger" style="font-size:13px;padding:8px 14px;">At Capacity</span>`
        }
      </div>
    </div>

    <div class="detail-cols">
      <!-- Description + Tags -->
      <div>
        <div class="card">
          <div class="card-header"><span class="card-title">About This Event</span></div>
          <div class="card-body">
            <p style="font-size:14px;line-height:1.75;color:var(--text-muted);">${ev.description}</p>
            ${(ev.tags||[]).length ? `
              <div style="margin-top:14px;display:flex;flex-wrap:wrap;gap:6px;">
                ${ev.tags.map(t=>`<span class="badge badge-gray">#${t}</span>`).join('')}
              </div>` : ''}
          </div>
        </div>
      </div>

      <!-- Sidebar info -->
      <div style="display:flex;flex-direction:column;gap:14px;">
        <div class="card">
          <div class="card-body">
            <div style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;color:var(--text-muted);margin-bottom:10px;">Event Info</div>
            <div style="display:flex;flex-direction:column;gap:10px;font-size:13.5px;">
              <div><span style="font-weight:600;">📅 Date: </span>${DB.formatDate(ev.date)}</div>
              <div><span style="font-weight:600;">⏰ Time: </span>${DB.formatTime(ev.date)}${ev.endDate ? ` – ${DB.formatTime(ev.endDate)}` : ''}</div>
              <div><span style="font-weight:600;">📍 Location: </span>${ev.location}</div>
              <div><span style="font-weight:600;">👥 Registered: </span>${ev.rsvps.length} / ${ev.capacity}</div>
              <div><span style="font-weight:600;">🏷️ Category: </span>${DB.categoryLabel(ev.category)}</div>
            </div>
          </div>
        </div>

        ${rsvpd && ev.status === 'upcoming' ? `
          <div class="checkin-code-display">
            <div class="code-label">Your Check-In Code</div>
            <div class="code-value">${ev.checkInCode}</div>
            <div style="font-size:11px;color:var(--primary);margin-top:6px;">Show this at the event</div>
          </div>` : ''}

        <div class="card">
          <div class="card-body">
            <div style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;color:var(--text-muted);margin-bottom:8px;">Capacity</div>
            <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px;">
              <span>${ev.rsvps.length} registered</span>
              <span>${spotsLeft} left</span>
            </div>
            <div class="progress-bar-wrap">
              <div class="progress-bar ${(ev.rsvps.length/ev.capacity) > 0.9 ? 'danger' : (ev.rsvps.length/ev.capacity) > 0.6 ? 'warning' : ''}"
                   style="width:${(ev.rsvps.length/ev.capacity*100).toFixed(0)}%"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  prevView = document.querySelector('.view.active')?.id?.replace('view-','') || 'discover';
  showView('detail');
  document.getElementById('nav-' + (prevView !== 'detail' ? prevView : 'discover'))?.classList.add('active');
}

function goBack() {
  showView(prevView === 'detail' ? 'discover' : prevView);
}

/* ===================================================
   RSVP ACTIONS
   =================================================== */
function doRsvp(eventId, e) {
  if (e) e.stopPropagation();
  const result = DB.rsvp(eventId, user.id);
  if (result.ok) {
    toast(result.msg, 'success');
    updateRsvpBadge();
    refreshCurrentView();
  } else {
    toast(result.msg, 'error');
  }
}

function cancelRsvp(eventId, e) {
  if (e) e.stopPropagation();
  const ev = DB.getEvent(eventId);
  if (!confirm(`Cancel RSVP for "${ev?.title}"?`)) return;
  const result = DB.cancelRsvp(eventId, user.id);
  if (result.ok) {
    toast(result.msg, 'warning');
    updateRsvpBadge();
    refreshCurrentView();
  } else {
    toast(result.msg, 'error');
  }
}

function refreshCurrentView() {
  const active = document.querySelector('.view.active')?.id?.replace('view-','');
  if (active === 'discover')  renderDiscover();
  if (active === 'browse')    renderBrowse();
  if (active === 'myevents')  renderMyEvents();
}

/* ===================================================
   CHECK-IN VIEW
   =================================================== */
function renderCheckinView() {
  const stu = getStudentFresh();
  const upcoming = (stu.rsvps||[])
    .map(id => DB.getEvent(id))
    .filter(e => e && e.status === 'upcoming');

  const listEl = document.getElementById('checkinEventsList');
  if (!upcoming.length) {
    listEl.innerHTML = `<p class="text-muted" style="font-size:13px;">No upcoming events with active RSVPs.</p>`;
    return;
  }

  listEl.innerHTML = upcoming.map(ev => `
    <div style="display:flex;align-items:center;gap:12px;padding:10px 14px;background:var(--bg);border-radius:var(--radius-sm);border:1px solid var(--border);margin-bottom:8px;">
      <div style="font-size:28px;">${ev.imageEmoji}</div>
      <div style="flex:1;">
        <div style="font-size:13px;font-weight:600;">${ev.title}</div>
        <div style="font-size:12px;color:var(--text-muted);">${DB.formatDate(ev.date)}</div>
      </div>
      <div>
        ${isCheckedIn(ev.id)
          ? `<span class="badge badge-success">✅ Checked In</span>`
          : `<button class="btn btn-primary btn-sm" onclick="quickCheckIn('${ev.checkInCode}')">Use Code: ${ev.checkInCode}</button>`
        }
      </div>
    </div>
  `).join('');

  document.getElementById('checkInResult').innerHTML = '';
}

function quickCheckIn(code) {
  document.getElementById('checkInCodeInput').value = code;
  submitCheckIn();
}

function submitCheckIn() {
  const code = document.getElementById('checkInCodeInput').value.trim().toUpperCase();
  if (!code) { toast('Please enter a check-in code.', 'error'); return; }

  const result = DB.checkInByCode(code, user.id);
  const resultEl = document.getElementById('checkInResult');

  if (result.ok) {
    resultEl.innerHTML = `
      <div style="background:var(--success-bg);border:1px solid #6ee7b7;border-radius:var(--radius-md);padding:20px;text-align:center;">
        <div style="font-size:40px;margin-bottom:8px;">🎉</div>
        <div style="font-size:18px;font-weight:800;color:#065f46;margin-bottom:4px;">Checked In!</div>
        <div style="font-size:14px;color:#065f46;">${result.event?.title}</div>
        <div style="font-size:12px;color:var(--text-muted);margin-top:8px;">${DB.formatDate(result.event?.date)}</div>
      </div>`;
    document.getElementById('checkInCodeInput').value = '';
    toast(result.msg, 'success');
    updateRsvpBadge();
    renderCheckinView();
  } else {
    resultEl.innerHTML = `
      <div style="background:var(--danger-bg);border:1px solid #fca5a5;border-radius:var(--radius-sm);padding:14px;text-align:center;color:#991b1b;font-weight:600;">
        ❌ ${result.msg}
      </div>`;
    toast(result.msg, 'error');
  }
}

/* ===================================================
   PREFERENCES VIEW
   =================================================== */
const CATEGORIES = [
  { id: 'tech',     label: 'Technology',       icon: '💻' },
  { id: 'arts',     label: 'Arts & Culture',   icon: '🎨' },
  { id: 'career',   label: 'Career',           icon: '💼' },
  { id: 'sports',   label: 'Sports',           icon: '🏅' },
  { id: 'social',   label: 'Social',           icon: '🎉' },
  { id: 'academic', label: 'Academic',         icon: '📚' },
  { id: 'health',   label: 'Health & Wellness',icon: '🧘' },
  { id: 'other',    label: 'Other',            icon: '📌' },
];

function renderPreferences() {
  const stu = getStudentFresh();
  const prefs = stu.preferences || [];

  document.getElementById('prefGrid').innerHTML = CATEGORIES.map(c => `
    <div class="pref-chip ${prefs.includes(c.id) ? 'selected' : ''}" onclick="togglePref('${c.id}', this)">
      <span class="pref-icon">${c.icon}</span>
      ${c.label}
    </div>
  `).join('');

  /* Activity stats */
  const rsvps    = (stu.rsvps||[]).length;
  const attended = (stu.checkedIn||[]).length;
  const attRate  = rsvps ? Math.round(attended/rsvps*100) : 0;

  document.getElementById('activityStats').innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;text-align:center;">
      <div>
        <div style="font-size:28px;font-weight:800;">${rsvps}</div>
        <div style="font-size:12px;color:var(--text-muted);">Total RSVPs</div>
      </div>
      <div>
        <div style="font-size:28px;font-weight:800;color:var(--success);">${attended}</div>
        <div style="font-size:12px;color:var(--text-muted);">Attended</div>
      </div>
      <div>
        <div style="font-size:28px;font-weight:800;color:var(--primary);">${attRate}%</div>
        <div style="font-size:12px;color:var(--text-muted);">Attendance Rate</div>
      </div>
    </div>
    <div class="divider"></div>
    <div style="font-size:13px;color:var(--text-muted);">
      <strong style="color:var(--text);">Top interests:</strong>
      ${prefs.length ? prefs.map(p => `<span class="badge badge-primary" style="margin-left:4px;">${DB.categoryLabel(p)}</span>`).join('') : 'None set yet'}
    </div>
  `;
}

function togglePref(catId, el) {
  el.classList.toggle('selected');
}

function savePreferences() {
  const chips = document.querySelectorAll('.pref-chip');
  const newPrefs = [];
  chips.forEach((chip, i) => {
    if (chip.classList.contains('selected')) newPrefs.push(CATEGORIES[i].id);
  });

  const stu = getStudentFresh();
  stu.preferences = newPrefs;
  DB.saveStudent(stu);
  toast('Preferences saved!', 'success');
  renderPreferences();
}

function selectAllPrefs() {
  document.querySelectorAll('.pref-chip').forEach(c => c.classList.add('selected'));
}

function clearPrefs() {
  document.querySelectorAll('.pref-chip').forEach(c => c.classList.remove('selected'));
}

/* ===================================================
   LOGOUT
   =================================================== */
function handleLogout() {
  DB.logout();
  window.location.href = 'index.html';
}
