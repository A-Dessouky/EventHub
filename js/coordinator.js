/* ===================================================
   EventHub — Coordinator Dashboard Logic
   =================================================== */

/* ---------- AUTH GUARD ---------- */
DB.init();
const user = DB.getCurrentUser();
if (!user || user.role !== 'coordinator') {
  window.location.href = 'index.html';
}

/* ---------- STATE ---------- */
let eventsFilter = 'all';
let editingEventId = null;
let charts = {};

/* ---------- INIT ---------- */
document.getElementById('sidebarName').textContent    = user.name;
document.getElementById('sidebarAvatar').textContent  = user.name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();

updateEventsCountBadge();
showView('dashboard');

/* ===================================================
   NAVIGATION
   =================================================== */
function showView(name) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  document.getElementById(`view-${name}`)?.classList.add('active');
  document.getElementById(`nav-${name}`)?.classList.add('active');

  const titles = {
    dashboard: ['Dashboard', `Welcome back, ${user.name.split(' ')[0]}!`],
    events:    ['My Events', 'View and manage all your events'],
    create:    ['Create Event', 'Publish a new event'],
    detail:    ['Event Detail', 'RSVPs, check-ins, and settings'],
    reminders: ['Send Reminders', 'Notify your attendees'],
    analytics: ['Analytics', 'Engagement metrics and insights'],
  };

  const [title, sub] = titles[name] || ['', ''];
  document.getElementById('headerTitle').textContent = title;
  document.getElementById('headerSub').textContent   = sub;

  /* Render view-specific content */
  if (name === 'dashboard') renderDashboard();
  if (name === 'events')    renderEventsList();
  if (name === 'reminders') renderReminders();
  if (name === 'analytics') renderAnalytics();
  if (name === 'create' && !editingEventId) resetCreateForm();
}

/* ===================================================
   TOAST NOTIFICATIONS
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
function categoryBadge(cat) {
  return `<span class="badge badge-cat-${cat}">${DB.categoryLabel(cat)}</span>`;
}

function statusBadge(status) {
  const map = { upcoming: 'badge-info', completed: 'badge-gray', ongoing: 'badge-success' };
  const labels = { upcoming: '⏳ Upcoming', completed: '✅ Completed', ongoing: '🔴 Live' };
  return `<span class="badge ${map[status] || 'badge-gray'}">${labels[status] || status}</span>`;
}

function updateEventsCountBadge() {
  const events = DB.getCoordinatorEvents(user.id);
  document.getElementById('eventsCount').textContent = events.length;
}

function avatarLetters(name) {
  return name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
}

/* ===================================================
   DASHBOARD VIEW
   =================================================== */
function renderDashboard() {
  const m = DB.getMetrics(user.id);

  /* Stats */
  document.getElementById('statsGrid').innerHTML = `
    <div class="stat-card">
      <div class="stat-icon">📅</div>
      <div class="stat-value">${m.totalEvents}</div>
      <div class="stat-label">Total Events</div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">⏳</div>
      <div class="stat-value">${m.upcomingEvents}</div>
      <div class="stat-label">Upcoming</div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">🎟️</div>
      <div class="stat-value">${m.totalRsvps}</div>
      <div class="stat-label">Total RSVPs</div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">✅</div>
      <div class="stat-value">${m.totalCheckedIn}</div>
      <div class="stat-label">Checked In</div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">📈</div>
      <div class="stat-value">${m.attendanceRate}%</div>
      <div class="stat-label">Attendance Rate</div>
      <div class="progress-bar-wrap" style="margin-top:8px;">
        <div class="progress-bar ${m.attendanceRate >= 70 ? 'success' : m.attendanceRate >= 40 ? 'warning' : 'danger'}"
             style="width:${m.attendanceRate}%"></div>
      </div>
    </div>
  `;

  /* Recent events list */
  const events = DB.getCoordinatorEvents(user.id).slice(0, 5);
  const listEl = document.getElementById('recentEventsList');
  if (!events.length) {
    listEl.innerHTML = `<div class="empty-state" style="padding:40px 20px;">
      <div class="empty-icon">📭</div>
      <h3>No events yet</h3>
      <p>Create your first event to get started.</p>
      <button class="btn btn-primary" onclick="showView('create')">Create Event</button>
    </div>`;
    return;
  }

  listEl.innerHTML = events.map(ev => `
    <div onclick="showEventDetail('${ev.id}')" style="display:flex;align-items:center;gap:14px;padding:14px 18px;border-bottom:1px solid var(--border);cursor:pointer;transition:background 0.15s;" onmouseover="this.style.background='var(--bg)'" onmouseout="this.style.background=''">
      <div class="event-card-banner cat-${ev.category}" style="width:48px;height:48px;min-width:48px;border-radius:10px;font-size:22px;display:flex;align-items:center;justify-content:center;">
        ${ev.imageEmoji}
      </div>
      <div style="flex:1;min-width:0;">
        <div style="font-weight:600;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${ev.title}</div>
        <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">${DB.formatDate(ev.date)} · ${ev.rsvps.length} RSVPs</div>
      </div>
      <div>${statusBadge(ev.status)}</div>
    </div>
  `).join('');

  /* Recent reminders */
  const reminders = DB.getReminders().filter(r => {
    const ev = DB.getEvent(r.eventId);
    return ev && ev.coordinatorId === user.id;
  }).slice(0, 3);

  const remEl = document.getElementById('recentReminders');
  if (!reminders.length) {
    remEl.innerHTML = `<p class="text-muted" style="font-size:13px;">No reminders sent yet.</p>`;
  } else {
    remEl.innerHTML = reminders.map(r => `
      <div style="padding:8px 0;border-bottom:1px solid var(--border);">
        <div style="font-size:13px;font-weight:600;">📨 ${r.eventTitle || 'Reminder'}</div>
        <div style="font-size:11.5px;color:var(--text-muted);">${new Date(r.sentAt).toLocaleDateString()} · ${r.sentTo?.length || 0} recipients</div>
      </div>
    `).join('');
  }
}

/* ===================================================
   EVENTS LIST VIEW
   =================================================== */
function setEventsFilter(btn, filter) {
  eventsFilter = filter;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderEventsList();
}

function renderEventsList() {
  const search = (document.getElementById('eventsSearch')?.value || '').toLowerCase();
  let events = DB.getCoordinatorEvents(user.id);

  if (eventsFilter !== 'all') events = events.filter(e => e.status === eventsFilter);
  if (search) events = events.filter(e =>
    e.title.toLowerCase().includes(search) ||
    e.category.toLowerCase().includes(search) ||
    e.location.toLowerCase().includes(search)
  );

  const container = document.getElementById('eventsListContainer');

  if (!events.length) {
    container.innerHTML = `<div class="empty-state">
      <div class="empty-icon">📭</div>
      <h3>No events found</h3>
      <p>${search ? 'No results match your search.' : 'Create your first event to get started.'}</p>
      <button class="btn btn-primary" onclick="showView('create')">+ Create Event</button>
    </div>`;
    return;
  }

  container.innerHTML = `<div class="events-grid">${events.map(ev => renderEventCard(ev)).join('')}</div>`;
}

function renderEventCard(ev) {
  const students = DB.getStudents();
  const attendanceRate = ev.rsvps.length ? Math.round(ev.checkedIn.length / ev.rsvps.length * 100) : 0;

  return `
    <div class="event-card" onclick="showEventDetail('${ev.id}')">
      <div class="event-card-banner cat-${ev.category}">${ev.imageEmoji}</div>
      <div class="event-card-body">
        <div class="event-card-tags">
          ${categoryBadge(ev.category)}
          ${statusBadge(ev.status)}
        </div>
        <div class="event-card-title">${ev.title}</div>
        <div class="event-card-meta">
          <span>📅 ${DB.formatDate(ev.date)}</span>
          <span>📍 ${ev.location}</span>
          <span>🎟️ ${ev.rsvps.length} / ${ev.capacity} RSVPs</span>
          ${ev.status === 'completed' ? `<span>✅ ${ev.checkedIn.length} checked in (${attendanceRate}%)</span>` : ''}
        </div>
        <div class="progress-bar-wrap">
          <div class="progress-bar ${attendanceRate >= 70 ? 'success' : 'warning'}" style="width:${(ev.rsvps.length/ev.capacity*100).toFixed(0)}%"></div>
        </div>
        <div class="event-card-footer">
          <span class="event-card-capacity"><strong>${ev.capacity - ev.rsvps.length}</strong> spots left</span>
          <div style="display:flex;gap:6px;" onclick="event.stopPropagation()">
            <button class="btn btn-ghost btn-sm" onclick="openEditEvent('${ev.id}')">✏️ Edit</button>
            <button class="btn btn-danger btn-sm" onclick="confirmDeleteEvent('${ev.id}')">🗑️</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

/* ===================================================
   EVENT DETAIL VIEW
   =================================================== */
function showEventDetail(eventId) {
  const ev      = DB.getEvent(eventId);
  if (!ev) return;
  const students = DB.getStudents();
  const rsvpdStudents    = ev.rsvps.map(id => students.find(s => s.id === id)).filter(Boolean);
  const checkedInStudents = ev.checkedIn.map(id => students.find(s => s.id === id)).filter(Boolean);
  const reminders = DB.getEventReminders(eventId);
  const attendanceRate = ev.rsvps.length ? Math.round(ev.checkedIn.length / ev.rsvps.length * 100) : 0;

  document.getElementById('eventDetailContent').innerHTML = `
    <div class="event-detail-hero cat-${ev.category}" style="background:none;">
      <div class="event-card-banner cat-${ev.category}" style="width:100%;height:160px;border-radius:var(--radius-md);font-size:72px;display:flex;align-items:center;justify-content:center;position:relative;">
        ${ev.imageEmoji}
        <div class="event-detail-back" onclick="showView('events')">← Back</div>
      </div>
    </div>

    <div class="event-detail-info">
      <div>
        <div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
          ${categoryBadge(ev.category)} ${statusBadge(ev.status)}
          ${(ev.tags||[]).map(t=>`<span class="badge badge-gray">${t}</span>`).join('')}
        </div>
        <div class="event-detail-title">${ev.title}</div>
        <div class="event-detail-meta">
          <span>📅 ${DB.formatDateTime(ev.date)}</span>
          ${ev.endDate ? `<span>→ ${DB.formatTime(ev.endDate)}</span>` : ''}
          <span>📍 ${ev.location}</span>
          <span>👥 Capacity: ${ev.capacity}</span>
        </div>
        <p style="font-size:14px;color:var(--text-muted);margin-top:12px;line-height:1.7;">${ev.description}</p>
      </div>
      <div class="event-detail-actions">
        <button class="btn btn-secondary" onclick="openEditEvent('${ev.id}')">✏️ Edit Event</button>
        <button class="btn btn-primary" onclick="showView('reminders')">🔔 Send Reminder</button>
        <button class="btn btn-danger btn-sm" onclick="confirmDeleteEvent('${ev.id}')">🗑️ Delete</button>
      </div>
    </div>

    <!-- Check-in code -->
    <div class="checkin-code-display" style="max-width:300px;margin-bottom:24px;">
      <div class="code-label">Check-In Code</div>
      <div class="code-value">${ev.checkInCode}</div>
    </div>

    <div class="detail-cols">
      <!-- Left: RSVPs + Check-ins -->
      <div style="display:flex;flex-direction:column;gap:20px;">
        <!-- Attendee Stats -->
        <div class="card">
          <div class="card-header">
            <span class="card-title">Attendance Overview</span>
          </div>
          <div class="card-body">
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;text-align:center;margin-bottom:16px;">
              <div>
                <div style="font-size:28px;font-weight:800;">${ev.rsvps.length}</div>
                <div style="font-size:12px;color:var(--text-muted);">RSVPs</div>
              </div>
              <div>
                <div style="font-size:28px;font-weight:800;color:var(--success);">${ev.checkedIn.length}</div>
                <div style="font-size:12px;color:var(--text-muted);">Checked In</div>
              </div>
              <div>
                <div style="font-size:28px;font-weight:800;color:var(--primary);">${attendanceRate}%</div>
                <div style="font-size:12px;color:var(--text-muted);">Attendance Rate</div>
              </div>
            </div>
            <div class="progress-bar-wrap">
              <div class="progress-bar ${attendanceRate >= 70 ? 'success' : 'warning'}" style="width:${attendanceRate}%"></div>
            </div>
          </div>
        </div>

        <!-- RSVPs -->
        <div class="card">
          <div class="card-header">
            <span class="card-title">RSVPs (${rsvpdStudents.length})</span>
            ${ev.status !== 'completed' ? `<span style="font-size:12px;color:var(--text-muted);">${ev.capacity - ev.rsvps.length} spots remaining</span>` : ''}
          </div>
          <div class="card-body">
            ${rsvpdStudents.length ? `
              <div class="attendee-list">
                ${rsvpdStudents.map(s => `
                  <div class="attendee-item">
                    <div class="attendee-avatar">${avatarLetters(s.name)}</div>
                    <div class="attendee-info">
                      <div class="attendee-name">${s.name}</div>
                      <div class="attendee-email">${s.email}</div>
                    </div>
                    <div>
                      ${ev.checkedIn.includes(s.id)
                        ? `<span class="badge badge-success">✅ Checked In</span>`
                        : `<button class="btn btn-success btn-sm" onclick="markCheckedIn('${ev.id}','${s.id}')">Check In</button>`
                      }
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : `<p class="text-muted" style="font-size:13px;">No RSVPs yet.</p>`}
          </div>
        </div>
      </div>

      <!-- Right: Reminders + Capacity -->
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="card">
          <div class="card-header"><span class="card-title">Capacity</span></div>
          <div class="card-body" style="text-align:center;">
            <div style="font-size:36px;font-weight:800;color:var(--primary);">${ev.rsvps.length}<span style="font-size:18px;color:var(--text-muted);">/${ev.capacity}</span></div>
            <div style="font-size:12px;color:var(--text-muted);margin-bottom:10px;">spots filled</div>
            <div class="progress-bar-wrap">
              <div class="progress-bar ${(ev.rsvps.length/ev.capacity) > 0.9 ? 'danger' : (ev.rsvps.length/ev.capacity) > 0.6 ? 'warning' : ''}"
                   style="width:${(ev.rsvps.length/ev.capacity*100).toFixed(0)}%"></div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><span class="card-title">Reminders Sent (${reminders.length})</span></div>
          <div class="card-body">
            ${reminders.length ? reminders.map(r=>`
              <div style="padding:8px 0;border-bottom:1px solid var(--border);">
                <div style="font-size:13px;font-weight:600;">📨 ${r.type === 'custom' ? 'Custom' : r.type}</div>
                <div style="font-size:11.5px;color:var(--text-muted);">${new Date(r.sentAt).toLocaleDateString()} · ${r.sentTo?.length||0} recipients</div>
                <div style="font-size:12px;color:var(--text-muted);margin-top:4px;">${r.message?.slice(0,80)}…</div>
              </div>
            `).join('') : `<p class="text-muted" style="font-size:13px;">No reminders sent for this event.</p>`}
            <button class="btn btn-secondary" style="width:100%;margin-top:12px;" onclick="showView('reminders')">
              + Send Reminder
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  showView('detail');
  document.getElementById('nav-events').classList.add('active');
}

function markCheckedIn(eventId, studentId) {
  const result = DB.checkInStudent(eventId, studentId);
  if (result.ok) {
    toast('Student checked in successfully!', 'success');
    showEventDetail(eventId);
  } else {
    toast(result.msg, 'error');
  }
}

/* ===================================================
   CREATE / EDIT EVENT
   =================================================== */
function resetCreateForm() {
  editingEventId = null;
  document.getElementById('editEventId').value = '';
  document.getElementById('eventForm').reset();
  document.getElementById('createViewTitle').textContent = 'Create New Event';
  document.getElementById('submitEventBtn').textContent  = 'Publish Event';
  document.getElementById('eventPreview').innerHTML = `<p class="text-muted" style="font-size:13px;text-align:center;padding:20px 0;">Start filling the form to see a preview</p>`;

  // Set default datetime to tomorrow
  const tomorrow = new Date(Date.now() + 864e5);
  tomorrow.setHours(10, 0, 0, 0);
  document.getElementById('evDate').value = tomorrow.toISOString().slice(0, 16);
}

function openEditEvent(eventId) {
  const ev = DB.getEvent(eventId);
  if (!ev) return;
  editingEventId = eventId;

  document.getElementById('editEventId').value  = ev.id;
  document.getElementById('evTitle').value       = ev.title;
  document.getElementById('evDescription').value = ev.description;
  document.getElementById('evDate').value        = ev.date?.slice(0, 16) || '';
  document.getElementById('evEndDate').value     = ev.endDate?.slice(0, 16) || '';
  document.getElementById('evLocation').value    = ev.location;
  document.getElementById('evCategory').value    = ev.category;
  document.getElementById('evCapacity').value    = ev.capacity;
  document.getElementById('evEmoji').value       = ev.imageEmoji || '🎯';
  document.getElementById('evCode').value        = ev.checkInCode || '';
  document.getElementById('evTags').value        = (ev.tags||[]).join(', ');

  document.getElementById('createViewTitle').textContent = 'Edit Event';
  document.getElementById('submitEventBtn').textContent  = 'Save Changes';

  showView('create');
  updatePreview();
}

function cancelEdit() {
  resetCreateForm();
  showView('events');
}

function handleEventSubmit(e) {
  e.preventDefault();
  const tagsRaw = document.getElementById('evTags').value;
  const data = {
    title:       document.getElementById('evTitle').value.trim(),
    description: document.getElementById('evDescription').value.trim(),
    date:        new Date(document.getElementById('evDate').value).toISOString(),
    endDate:     document.getElementById('evEndDate').value ? new Date(document.getElementById('evEndDate').value).toISOString() : null,
    location:    document.getElementById('evLocation').value.trim(),
    category:    document.getElementById('evCategory').value,
    capacity:    parseInt(document.getElementById('evCapacity').value),
    imageEmoji:  document.getElementById('evEmoji').value.trim() || '🎯',
    checkInCode: (document.getElementById('evCode').value.trim().toUpperCase()) || null,
    tags:        tagsRaw.split(',').map(t=>t.trim()).filter(Boolean),
    coordinatorId: user.id,
  };

  const editId = document.getElementById('editEventId').value;
  if (editId) {
    const existing = DB.getEvent(editId);
    DB.saveEvent({ ...existing, ...data });
    toast('Event updated successfully!', 'success');
  } else {
    DB.createEvent(data);
    toast('Event published!', 'success');
  }

  editingEventId = null;
  updateEventsCountBadge();
  showView('events');
}

function confirmDeleteEvent(eventId) {
  const ev = DB.getEvent(eventId);
  if (!ev) return;
  if (confirm(`Delete "${ev.title}"? This cannot be undone.`)) {
    DB.deleteEvent(eventId);
    toast('Event deleted.', 'warning');
    updateEventsCountBadge();
    showView('events');
  }
}

/* Live preview */
function updatePreview() {
  const title    = document.getElementById('evTitle')?.value || '';
  const category = document.getElementById('evCategory')?.value || 'other';
  const date     = document.getElementById('evDate')?.value || '';
  const location = document.getElementById('evLocation')?.value || '';
  const capacity = document.getElementById('evCapacity')?.value || '';
  const emoji    = document.getElementById('evEmoji')?.value || '🎯';
  const desc     = document.getElementById('evDescription')?.value || '';

  if (!title) {
    document.getElementById('eventPreview').innerHTML = `<p class="text-muted" style="font-size:13px;text-align:center;padding:20px 0;">Start filling the form to see a preview</p>`;
    return;
  }

  document.getElementById('eventPreview').innerHTML = `
    <div class="event-card-banner cat-${category}" style="border-radius:var(--radius-sm);font-size:36px;height:80px;display:flex;align-items:center;justify-content:center;margin-bottom:10px;">${emoji}</div>
    <div class="event-card-tags" style="margin-bottom:8px;">${categoryBadge(category)}</div>
    <div style="font-size:14px;font-weight:700;margin-bottom:6px;">${title}</div>
    ${desc ? `<div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;line-height:1.5;">${desc.slice(0,120)}${desc.length>120?'…':''}</div>` : ''}
    <div style="font-size:12px;color:var(--text-muted);">
      ${date ? `<div>📅 ${DB.formatDate(date)}</div>` : ''}
      ${location ? `<div>📍 ${location}</div>` : ''}
      ${capacity ? `<div>👥 ${capacity} spots</div>` : ''}
    </div>
  `;
}

/* Attach live preview listeners */
['evTitle','evDescription','evDate','evLocation','evCategory','evCapacity','evEmoji'].forEach(id => {
  document.getElementById(id)?.addEventListener('input', updatePreview);
  document.getElementById(id)?.addEventListener('change', updatePreview);
});

/* ===================================================
   REMINDERS VIEW
   =================================================== */
function renderReminders() {
  /* Populate event selector */
  const select = document.getElementById('reminderEvent');
  const events = DB.getCoordinatorEvents(user.id).filter(e => e.status === 'upcoming');
  select.innerHTML = `<option value="">Choose an event…</option>` +
    events.map(e => `<option value="${e.id}">${e.title} (${DB.formatDate(e.date)})</option>`).join('');

  /* Reminder log */
  renderReminderLog();
}

function updateReminderPreview() {
  const eventId = document.getElementById('reminderEvent').value;
  const type    = document.getElementById('reminderType').value;
  const message = document.getElementById('reminderMessage').value;
  const ev      = eventId ? DB.getEvent(eventId) : null;

  if (!ev && !message) {
    document.getElementById('reminderPreview').textContent = 'Select an event and write a message to preview.';
    return;
  }

  const templates = {
    upcoming: `Hi [Name],\n\nThis is a friendly reminder that "${ev?.title}" is coming up on ${ev ? DB.formatDate(ev.date) : '[date]'}.\n\nLocation: ${ev?.location || '[location]'}\n\nSee you there!`,
    lastcall: `Hi [Name],\n\nLast chance to RSVP for "${ev?.title}"!\n\nDate: ${ev ? DB.formatDate(ev.date) : '[date]'}\nLocation: ${ev?.location || '[location]'}\n\nSpots are filling fast — RSVP now on EventHub.`,
    checkin:  `Hi [Name],\n\nCheck-in is now open for "${ev?.title}"!\n\nYour check-in code: ${ev?.checkInCode || '[CODE]'}\n\nSee you soon!`,
    custom:   message || '[Your custom message will appear here]',
  };

  if (type !== 'custom' && ev) {
    document.getElementById('reminderMessage').value = templates[type];
  }
  document.getElementById('reminderPreview').textContent = message || templates[type] || '';
}

function handleSendReminder(e) {
  e.preventDefault();
  const eventId = document.getElementById('reminderEvent').value;
  const type    = document.getElementById('reminderType').value;
  const message = document.getElementById('reminderMessage').value.trim();
  const ev      = DB.getEvent(eventId);

  if (!ev) { toast('Please select an event.', 'error'); return; }

  const reminder = DB.sendReminder({
    eventId,
    eventTitle: ev.title,
    message,
    type,
    sentTo: ev.rsvps,
  });

  toast(`Reminder sent to ${ev.rsvps.length} attendee${ev.rsvps.length !== 1 ? 's' : ''}!`, 'success');
  document.getElementById('reminderMessage').value = '';
  document.getElementById('reminderEvent').value   = '';
  renderReminderLog();
}

function renderReminderLog() {
  const reminders = DB.getReminders().filter(r => {
    const ev = DB.getEvent(r.eventId);
    return ev && ev.coordinatorId === user.id;
  });
  const logEl = document.getElementById('reminderLog');

  if (!reminders.length) {
    logEl.innerHTML = `<p class="text-muted" style="font-size:13px;">No reminders sent yet.</p>`;
    return;
  }

  logEl.innerHTML = `<div class="reminder-log">
    ${reminders.map(r => `
      <div class="reminder-item">
        <div class="reminder-dot"></div>
        <div class="reminder-info">
          <h4>📨 ${r.eventTitle || 'Event Reminder'}</h4>
          <p>${new Date(r.sentAt).toLocaleString()} · ${r.sentTo?.length||0} recipients · <span class="badge badge-gray">${r.type}</span></p>
          <p style="margin-top:4px;font-size:12px;color:var(--text);">${r.message?.slice(0,120)}…</p>
        </div>
      </div>
    `).join('')}
  </div>`;
}

/* ===================================================
   ANALYTICS VIEW
   =================================================== */
function renderAnalytics() {
  const m = DB.getMetrics(user.id);

  document.getElementById('analyticsStats').innerHTML = `
    <div class="stat-card"><div class="stat-icon">📅</div><div class="stat-value">${m.totalEvents}</div><div class="stat-label">Total Events</div></div>
    <div class="stat-card"><div class="stat-icon">🎟️</div><div class="stat-value">${m.totalRsvps}</div><div class="stat-label">Total RSVPs</div></div>
    <div class="stat-card"><div class="stat-icon">✅</div><div class="stat-value">${m.totalCheckedIn}</div><div class="stat-label">Total Check-Ins</div></div>
    <div class="stat-card"><div class="stat-icon">📈</div><div class="stat-value">${m.attendanceRate}%</div><div class="stat-label">Avg Attendance Rate</div></div>
    <div class="stat-card"><div class="stat-icon">🔔</div><div class="stat-value">${DB.getReminders().filter(r=>{const e=DB.getEvent(r.eventId);return e&&e.coordinatorId===user.id;}).length}</div><div class="stat-label">Reminders Sent</div></div>
  `;

  /* Destroy old charts */
  Object.values(charts).forEach(c => c?.destroy());
  charts = {};

  /* Chart 1: RSVPs vs Check-ins per event */
  const { eventsOverTime } = m;
  if (eventsOverTime.length) {
    charts.bar = new Chart(document.getElementById('chartRsvpCheckin'), {
      type: 'bar',
      data: {
        labels: eventsOverTime.map(e => e.label),
        datasets: [
          { label: 'RSVPs', data: eventsOverTime.map(e => e.rsvps), backgroundColor: 'rgba(99,102,241,0.7)', borderRadius: 6 },
          { label: 'Checked In', data: eventsOverTime.map(e => e.checkedIn), backgroundColor: 'rgba(16,185,129,0.7)', borderRadius: 6 },
        ],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: 'top' } },
        scales: {
          y: { beginAtZero: true, ticks: { stepSize: 1 }, grid: { color: 'rgba(0,0,0,0.05)' } },
          x: { grid: { display: false } },
        },
      },
    });
  }

  /* Chart 2: Category breakdown (doughnut) */
  const catLabels = Object.keys(m.catBreakdown).map(DB.categoryLabel);
  const catData   = Object.values(m.catBreakdown);
  const catColors = ['#6366f1','#8b5cf6','#10b981','#f59e0b','#ef4444','#3b82f6','#14b8a6','#94a3b8'];

  if (catData.length) {
    charts.doughnut = new Chart(document.getElementById('chartCategory'), {
      type: 'doughnut',
      data: {
        labels: catLabels,
        datasets: [{ data: catData, backgroundColor: catColors, borderWidth: 2, borderColor: '#fff' }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 12 } } } },
        cutout: '65%',
      },
    });
  }

  /* Chart 3: Attendance rate per event (horizontal bar) */
  const events = DB.getCoordinatorEvents(user.id).filter(e => e.rsvps.length > 0);
  const attRates = events.map(e => e.rsvps.length ? Math.round(e.checkedIn.length / e.rsvps.length * 100) : 0);

  if (events.length) {
    charts.attendance = new Chart(document.getElementById('chartAttendance'), {
      type: 'bar',
      data: {
        labels: events.map(e => e.title.length > 18 ? e.title.slice(0,18)+'…' : e.title),
        datasets: [{
          label: 'Attendance Rate (%)',
          data: attRates,
          backgroundColor: attRates.map(r => r >= 70 ? 'rgba(16,185,129,0.7)' : r >= 40 ? 'rgba(245,158,11,0.7)' : 'rgba(239,68,68,0.7)'),
          borderRadius: 6,
        }],
      },
      options: {
        indexAxis: 'y',
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { beginAtZero: true, max: 100, grid: { color: 'rgba(0,0,0,0.05)' }, ticks: { callback: v => v + '%' } },
          y: { grid: { display: false } },
        },
      },
    });
  }
}

/* ===================================================
   LOGOUT
   =================================================== */
function handleLogout() {
  DB.logout();
  window.location.href = 'index.html';
}
