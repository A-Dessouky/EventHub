/* ===================================================
   EventHub — Shared Data Layer (localStorage)
   =================================================== */

const DB = (() => {
  const KEYS = {
    coordinators: 'eh_coordinators',
    students:     'eh_students',
    events:       'eh_events',
    reminders:    'eh_reminders',
    currentUser:  'eh_current_user',
    initialized:  'eh_initialized',
  };

  /* ---------- helpers ---------- */
  const read  = key => JSON.parse(localStorage.getItem(key) || 'null');
  const write = (key, val) => localStorage.setItem(key, JSON.stringify(val));
  const uid   = () => Math.random().toString(36).slice(2, 10);
  const daysFromNow = d => new Date(Date.now() + d * 864e5).toISOString();

  /* ---------- seed ---------- */
  function seed() {
    const coordinators = [
      { id: 'c1', name: 'Dr. Sarah Chen',      email: 'sarah@uni.edu',   password: 'coord123', role: 'coordinator' },
      { id: 'c2', name: 'Prof. James Wilson',  email: 'james@uni.edu',   password: 'coord123', role: 'coordinator' },
    ];

    const students = [
      { id: 's1', name: 'Alex Johnson', email: 'alex@student.edu',  password: 'student123', role: 'student', preferences: ['tech', 'career'],    rsvps: ['e1','e3'], checkedIn: ['e3'] },
      { id: 's2', name: 'Maya Patel',   email: 'maya@student.edu',  password: 'student123', role: 'student', preferences: ['arts', 'social'],    rsvps: ['e2','e4'], checkedIn: []     },
      { id: 's3', name: 'Chris Lee',    email: 'chris@student.edu', password: 'student123', role: 'student', preferences: ['sports','social'],   rsvps: ['e1','e2'], checkedIn: ['e1'] },
      { id: 's4', name: 'Emma Davis',   email: 'emma@student.edu',  password: 'student123', role: 'student', preferences: ['tech','academic'],   rsvps: ['e1'],      checkedIn: []     },
      { id: 's5', name: 'Raj Kumar',    email: 'raj@student.edu',   password: 'student123', role: 'student', preferences: ['career','academic'], rsvps: ['e3','e4'], checkedIn: ['e4'] },
    ];

    const events = [
      {
        id: 'e1', title: 'Tech Innovation Summit 2026',
        description: 'A full-day experience featuring keynotes from industry leaders, hands-on workshops, and networking sessions. Topics include AI, cybersecurity, and sustainable tech.',
        date: daysFromNow(7),  endDate: daysFromNow(7.25),
        location: 'Main Auditorium, Building A', category: 'tech', capacity: 200,
        coordinatorId: 'c1', rsvps: ['s1','s3','s4'], checkedIn: ['s3'],
        checkInCode: 'TECH2026', status: 'upcoming', imageEmoji: '💻',
        tags: ['technology','networking','AI'],
      },
      {
        id: 'e2', title: 'Spring Arts Festival',
        description: 'Celebrate creativity with live music performances, visual art exhibitions, interactive installations, and hands-on workshops led by local artists.',
        date: daysFromNow(14), endDate: daysFromNow(14.33),
        location: 'Campus Green & Arts Center', category: 'arts', capacity: 500,
        coordinatorId: 'c1', rsvps: ['s2','s3'], checkedIn: [],
        checkInCode: 'ART2026', status: 'upcoming', imageEmoji: '🎨',
        tags: ['arts','culture','performance'],
      },
      {
        id: 'e3', title: 'Career Fair: Top 50 Companies',
        description: 'Connect with recruiters from 50 leading companies across tech, finance, consulting, and healthcare. Resume reviews available. Business professional attire required.',
        date: daysFromNow(-2), endDate: daysFromNow(-2+0.17),
        location: 'Student Union Ballroom', category: 'career', capacity: 300,
        coordinatorId: 'c1', rsvps: ['s1','s5'], checkedIn: ['s1'],
        checkInCode: 'CAREER26', status: 'completed', imageEmoji: '💼',
        tags: ['career','networking','jobs'],
      },
      {
        id: 'e4', title: 'Intramural Basketball Championship',
        description: 'Cheer on your favorite team in the annual intramural basketball championship finals! Food trucks, giveaways, and post-game celebration.',
        date: daysFromNow(-5), endDate: daysFromNow(-5+0.125),
        location: 'Sports Complex, Court 1', category: 'sports', capacity: 150,
        coordinatorId: 'c2', rsvps: ['s2','s5'], checkedIn: ['s5'],
        checkInCode: 'BBALL26', status: 'completed', imageEmoji: '🏀',
        tags: ['sports','basketball','championship'],
      },
      {
        id: 'e5', title: 'Academic Research Symposium',
        description: 'Student and faculty research presentations across all departments. Poster sessions, lightning talks, and panel discussions on interdisciplinary research.',
        date: daysFromNow(21), endDate: daysFromNow(21.2),
        location: 'Science Building, Floors 2–4', category: 'academic', capacity: 250,
        coordinatorId: 'c2', rsvps: [], checkedIn: [],
        checkInCode: 'SYMP26', status: 'upcoming', imageEmoji: '🔬',
        tags: ['academic','research','science'],
      },
      {
        id: 'e6', title: 'International Food Festival',
        description: 'Taste dishes from 30+ countries, watch live cooking demonstrations, enjoy cultural dances and music. Bring your appetite and curiosity!',
        date: daysFromNow(3), endDate: daysFromNow(3.2),
        location: 'Campus Plaza', category: 'social', capacity: 1000,
        coordinatorId: 'c1', rsvps: [], checkedIn: [],
        checkInCode: 'FOOD26', status: 'upcoming', imageEmoji: '🌍',
        tags: ['food','culture','social'],
      },
      {
        id: 'e7', title: 'Mental Health & Wellness Fair',
        description: 'Free screenings, mindfulness workshops, yoga sessions, and resource booths from campus mental health services and local organizations.',
        date: daysFromNow(10), endDate: daysFromNow(10.2),
        location: 'Student Wellness Center', category: 'health', capacity: 400,
        coordinatorId: 'c2', rsvps: [], checkedIn: [],
        checkInCode: 'WELL26', status: 'upcoming', imageEmoji: '🧘',
        tags: ['health','wellness','mindfulness'],
      },
    ];

    const reminders = [
      { id: 'r1', eventId: 'e1', eventTitle: 'Tech Innovation Summit 2026', message: 'Reminder: Tech Innovation Summit is in 1 week! Don\'t forget to check the agenda.', sentTo: ['s1','s3','s4'], sentAt: new Date(Date.now() - 3600000).toISOString(), type: 'upcoming' },
    ];

    write(KEYS.coordinators, coordinators);
    write(KEYS.students,     students);
    write(KEYS.events,       events);
    write(KEYS.reminders,    reminders);
  }

  /* ---------- public API ---------- */
  const api = {
    init() {
      if (!read(KEYS.initialized)) {
        seed();
        write(KEYS.initialized, true);
      }
    },

    reset() {
      Object.values(KEYS).forEach(k => localStorage.removeItem(k));
      seed();
      write(KEYS.initialized, true);
    },

    /* AUTH */
    login(email, password) {
      const all = [...(read(KEYS.coordinators) || []), ...(read(KEYS.students) || [])];
      const user = all.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
      if (user) write(KEYS.currentUser, user);
      return user || null;
    },
    logout()        { localStorage.removeItem(KEYS.currentUser); },
    getCurrentUser(){ return read(KEYS.currentUser); },

    /* EVENTS */
    getEvents()      { return read(KEYS.events) || []; },
    getEvent(id)     { return this.getEvents().find(e => e.id === id) || null; },

    saveEvent(ev) {
      const list = this.getEvents();
      const i = list.findIndex(e => e.id === ev.id);
      i >= 0 ? list[i] = ev : list.push(ev);
      write(KEYS.events, list);
    },

    createEvent(data) {
      const ev = { id: uid(), ...data, rsvps: [], checkedIn: [], status: 'upcoming', checkInCode: data.checkInCode || uid().toUpperCase().slice(0,8) };
      this.saveEvent(ev);
      return ev;
    },

    deleteEvent(id) {
      write(KEYS.events, this.getEvents().filter(e => e.id !== id));
    },

    getCoordinatorEvents(coordId) { return this.getEvents().filter(e => e.coordinatorId === coordId); },

    /* STUDENTS */
    getStudents()    { return read(KEYS.students) || []; },
    getStudent(id)   { return this.getStudents().find(s => s.id === id) || null; },

    saveStudent(stu) {
      const list = this.getStudents();
      const i = list.findIndex(s => s.id === stu.id);
      if (i >= 0) list[i] = stu;
      write(KEYS.students, list);
      const cur = this.getCurrentUser();
      if (cur && cur.id === stu.id) write(KEYS.currentUser, stu);
    },

    /* RSVP */
    rsvp(eventId, studentId) {
      const ev = this.getEvent(eventId);
      if (!ev) return { ok: false, msg: 'Event not found.' };
      if (ev.rsvps.includes(studentId)) return { ok: false, msg: 'Already RSVPd.' };
      if (ev.rsvps.length >= ev.capacity) return { ok: false, msg: 'Event is at full capacity.' };
      ev.rsvps.push(studentId);
      this.saveEvent(ev);
      const stu = this.getStudent(studentId);
      if (stu && !stu.rsvps.includes(eventId)) { stu.rsvps.push(eventId); this.saveStudent(stu); }
      return { ok: true, msg: 'RSVP confirmed!' };
    },

    cancelRsvp(eventId, studentId) {
      const ev = this.getEvent(eventId);
      if (!ev) return { ok: false, msg: 'Event not found.' };
      ev.rsvps = ev.rsvps.filter(id => id !== studentId);
      ev.checkedIn = ev.checkedIn.filter(id => id !== studentId);
      this.saveEvent(ev);
      const stu = this.getStudent(studentId);
      if (stu) {
        stu.rsvps    = stu.rsvps.filter(id => id !== eventId);
        stu.checkedIn = stu.checkedIn.filter(id => id !== eventId);
        this.saveStudent(stu);
      }
      return { ok: true, msg: 'RSVP cancelled.' };
    },

    /* CHECK-IN */
    checkInByCode(code, studentId) {
      const ev = this.getEvents().find(e => e.checkInCode.toUpperCase() === code.toUpperCase());
      if (!ev) return { ok: false, msg: 'Invalid check-in code.' };
      if (!ev.rsvps.includes(studentId)) return { ok: false, msg: "You haven't RSVPd to this event." };
      if (ev.checkedIn.includes(studentId)) return { ok: false, msg: 'Already checked in!', event: ev };
      ev.checkedIn.push(studentId);
      this.saveEvent(ev);
      const stu = this.getStudent(studentId);
      if (stu && !stu.checkedIn.includes(ev.id)) { stu.checkedIn.push(ev.id); this.saveStudent(stu); }
      return { ok: true, msg: `Checked in to "${ev.title}"!`, event: ev };
    },

    checkInStudent(eventId, studentId) {
      const ev = this.getEvent(eventId);
      if (!ev) return { ok: false, msg: 'Event not found.' };
      if (!ev.rsvps.includes(studentId)) { ev.rsvps.push(studentId); }
      if (ev.checkedIn.includes(studentId)) return { ok: false, msg: 'Already checked in.' };
      ev.checkedIn.push(studentId);
      this.saveEvent(ev);
      const stu = this.getStudent(studentId);
      if (stu && !stu.checkedIn.includes(eventId)) { stu.checkedIn.push(eventId); this.saveStudent(stu); }
      return { ok: true, msg: 'Checked in successfully.' };
    },

    /* REMINDERS */
    getReminders()  { return read(KEYS.reminders) || []; },

    sendReminder(data) {
      const reminders = this.getReminders();
      const r = { id: uid(), ...data, sentAt: new Date().toISOString() };
      reminders.unshift(r);
      write(KEYS.reminders, reminders);
      return r;
    },

    getEventReminders(eventId) { return this.getReminders().filter(r => r.eventId === eventId); },

    /* METRICS */
    getMetrics(coordId) {
      const events   = this.getCoordinatorEvents(coordId);
      const totalRsvps     = events.reduce((s, e) => s + e.rsvps.length, 0);
      const totalCheckedIn = events.reduce((s, e) => s + e.checkedIn.length, 0);
      const completed      = events.filter(e => e.status === 'completed');
      const upcoming       = events.filter(e => e.status === 'upcoming');

      const catBreakdown = {};
      events.forEach(e => { catBreakdown[e.category] = (catBreakdown[e.category] || 0) + 1; });

      const eventsOverTime = events
        .map(e => ({ label: e.title.length > 20 ? e.title.slice(0,20)+'…' : e.title, rsvps: e.rsvps.length, checkedIn: e.checkedIn.length }));

      return {
        totalEvents: events.length,
        upcomingEvents: upcoming.length,
        completedEvents: completed.length,
        totalRsvps,
        totalCheckedIn,
        attendanceRate: totalRsvps ? Math.round(totalCheckedIn / totalRsvps * 100) : 0,
        catBreakdown,
        eventsOverTime,
      };
    },

    /* RECOMMENDATIONS */
    getRecommendations(studentId) {
      const stu    = this.getStudent(studentId);
      const events = this.getEvents().filter(e => e.status === 'upcoming');
      if (!stu) return events;

      return events
        .map(e => {
          let score = 0;
          if (stu.preferences.includes(e.category)) score += 10;
          if (!stu.rsvps.includes(e.id)) score += 3;
          const days = (new Date(e.date) - Date.now()) / 864e5;
          if (days < 7) score += 4;
          return { ...e, score };
        })
        .sort((a, b) => b.score - a.score);
    },

    /* UTILS */
    uid,
    formatDate(iso) {
      if (!iso) return '';
      return new Date(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    },
    formatTime(iso) {
      if (!iso) return '';
      return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    },
    formatDateTime(iso) {
      return `${this.formatDate(iso)} at ${this.formatTime(iso)}`;
    },
    daysUntil(iso) {
      const d = Math.ceil((new Date(iso) - Date.now()) / 864e5);
      if (d < 0) return `${Math.abs(d)} day${Math.abs(d) !== 1 ? 's' : ''} ago`;
      if (d === 0) return 'Today';
      if (d === 1) return 'Tomorrow';
      return `In ${d} days`;
    },
    categoryLabel(cat) {
      const map = { tech: 'Technology', arts: 'Arts', career: 'Career', sports: 'Sports', social: 'Social', academic: 'Academic', health: 'Health & Wellness', other: 'Other' };
      return map[cat] || cat;
    },
  };

  return api;
})();
