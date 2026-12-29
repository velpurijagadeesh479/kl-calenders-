import React, { useMemo, useState } from 'react';
import {
  Calendar, Search, LayoutGrid, GitCommit, Download,
  GraduationCap, Clock, ChevronLeft, ChevronRight,
  Bell, BookOpen, FileText
} from 'lucide-react';
import { OFFICIAL_CALENDARS, CATEGORY_STYLES, flattenEvents } from './data/calendars.js';

const MONTHS = [
  'All Months', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11',
  '2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06', '2027-07'
];

function formatDate(d) {
  if (!d) return '';
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatCategoryLabel(label) {
  return (label || '')
    .replace(/\bFirst Year\b/gi, 'I')
    .replace(/\bSecond Year\b/gi, 'II')
    .replace(/\bThird & Fourth Year\b/gi, 'III & IV');
}

function monthLabel(ym) {
  if (ym === 'All Months') return ym;
  const [y, m] = ym.split('-');
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export default function App() {
  const now = new Date();
  const currentYm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const defaultMonth = MONTHS.includes(currentYm) ? currentYm : 'All Months';

  const [activePage, setActivePage] = useState('dashboard'); // dashboard | calendar
  const [programFilter, setProgramFilter] = useState('ALL');
  const [selectedId, setSelectedId] = useState(OFFICIAL_CALENDARS[0].id);
  const [semesterFilter, setSemesterFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [monthFilter, setMonthFilter] = useState(defaultMonth);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('month'); // month | timeline
  const [activeMonth, setActiveMonth] = useState({ year: now.getFullYear(), month: now.getMonth() });

  const showAdmin = activePage === 'admin';
  const showCalendar = activePage === 'calendar';
  const showTimetable = activePage === 'timetable';
  const setShowAdmin = (val) => setActivePage(val ? 'admin' : 'dashboard');

  const visibleCalendars = useMemo(() => {
    if (programFilter === 'ALL') return OFFICIAL_CALENDARS;
    return OFFICIAL_CALENDARS.filter((c) => c.program === programFilter);
  }, [programFilter]);

  const selectedCalendar = useMemo(
    () => OFFICIAL_CALENDARS.find((c) => c.id === selectedId) || OFFICIAL_CALENDARS[0],
    [selectedId]
  );

  const allEvents = useMemo(() => flattenEvents(selectedCalendar), [selectedCalendar]);

  const filteredEvents = useMemo(() => {
    return allEvents.filter((ev) => {
      if (semesterFilter !== 'ALL' && ev.semesterCode !== semesterFilter) return false;
      if (categoryFilter !== 'ALL' && ev.category !== categoryFilter) return false;
      if (monthFilter !== 'All Months' && !ev.startDate.startsWith(monthFilter) && !ev.endDate.startsWith(monthFilter)) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!ev.title.toLowerCase().includes(q) && !(ev.description || '').toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [allEvents, semesterFilter, categoryFilter, monthFilter, search]);

  const downloadPdf = (cal = selectedCalendar) => {
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) {
      window.print();
      return;
    }
    const rows = (cal.semesters || [])
      .map(
        (sem) => `
        <h2>${sem.name}</h2>
        <table>
          <thead><tr><th>Start Date</th><th>End Date</th><th>Event</th><th>Category</th></tr></thead>
          <tbody>
            ${(sem.events || [])
              .map(
                (ev) => `<tr>
                  <td>${formatDate(ev.startDate)}</td>
                  <td>${formatDate(ev.endDate)}</td>
                  <td><strong>${ev.title}</strong>${ev.description && ev.description !== ev.title ? `<br/><small>${ev.description}</small>` : ''}</td>
                  <td>${(CATEGORY_STYLES[ev.category]?.label) || ev.category}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>`
      )
      .join('');

    win.document.write(`<!doctype html><html><head><title>${cal.title}</title>
      <style>
        body{font-family:Inter,Arial,sans-serif;padding:28px;color:#0f172a}
        h1{font-size:20px;margin:0 0 4px}
        .meta{color:#64748b;font-size:12px;margin-bottom:20px}
        h2{font-size:15px;margin:20px 0 8px;color:#1d4ed8;border-bottom:1px solid #cbd5e1;padding-bottom:4px}
        table{width:100%;border-collapse:collapse;font-size:12px;margin-bottom:12px}
        th,td{border:1px solid #e2e8f0;padding:8px 10px;text-align:left;vertical-align:top}
        th{background:#f1f5f9;font-weight:600}
        small{color:#64748b}
      </style></head><body>
      <h1>${cal.title}</h1>
      <div class="meta">${cal.programLabel} · ${cal.regulation} · A.Y. ${cal.academicYear} · Source: ${cal.sourcePdf}</div>
      ${rows}
      <script>window.onload=function(){window.print();};</script>
      </body></html>`);
    win.document.close();
  };
  const downloadJson = downloadPdf;

  const monthsToShow = useMemo(() => {
    if (monthFilter !== 'All Months') {
      const [y, m] = monthFilter.split('-');
      return [{ year: Number(y), month: Number(m) - 1 }];
    }
    const keys = new Set();
    allEvents.forEach((ev) => {
      let cur = new Date(ev.startDate + 'T00:00:00');
      const end = new Date(ev.endDate + 'T00:00:00');
      while (cur <= end) {
        keys.add(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}`);
        cur.setMonth(cur.getMonth() + 1);
        cur.setDate(1);
      }
    });
    return [...keys].sort().map((ym) => {
      const [y, m] = ym.split('-');
      return { year: Number(y), month: Number(m) - 1 };
    });
  }, [monthFilter, allEvents]);

  const buildMonthGrid = (year, month) => {
    const first = new Date(year, month, 1);
    const last = new Date(year, month + 1, 0);
    const startPad = first.getDay();
    const cells = [];
    for (let i = 0; i < startPad; i++) cells.push(null);
    for (let day = 1; day <= last.getDate(); day++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayEvents = filteredEvents.filter((ev) => ev.startDate <= iso && ev.endDate >= iso);
      cells.push({ day, iso, events: dayEvents });
    }
    return cells;
  };

  const selectableMonths = MONTHS.filter((m) => m !== 'All Months');
  const slideMonth = (delta) => {
    const idx = selectableMonths.indexOf(monthFilter);
    if (idx === -1) {
      setMonthFilter(selectableMonths[0]);
      return;
    }
    const nextIdx = idx + delta;
    if (nextIdx >= 0 && nextIdx < selectableMonths.length) {
      const nextYm = selectableMonths[nextIdx];
      setMonthFilter(nextYm);
      const [y, m] = nextYm.split('-');
      setActiveMonth({ year: Number(y), month: Number(m) - 1 });
    }
  };

  const shiftMonth = (delta) => {
    slideMonth(delta);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FC] text-slate-900">
      {/* KLU ERP Portal Blue Navbar */}
      <header className="sticky top-0 z-30 bg-gradient-to-r from-[#4A80F0] to-[#5B95F9] text-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => setShowAdmin(false)}>
            <GraduationCap className="w-6 h-6 text-white" />
            <span className="font-bold text-lg tracking-tight">KLU Calendar Portal</span>
          </div>

          <nav className="hidden md:flex items-center gap-1.5 text-sm font-medium">
            {[
              { key: 'ALL', label: 'Dashboard' },
              { key: 'B.TECH', label: 'B.Tech' },
              { key: 'M.TECH', label: 'M.Tech' }
            ].map((tab) => {
              const active = programFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => { setActivePage('dashboard'); setProgramFilter(tab.key); }}
                  className={`px-4 py-1.5 rounded-lg transition ${
                    active
                      ? 'bg-white/25 border border-white/40 text-white shadow-sm'
                      : 'text-white/90 hover:bg-white/10'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              title="Notifications"
              className="relative p-2 rounded-full bg-white/15 border border-white/30 hover:bg-white/25 transition"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 pb-12">
          {/* Dashboard Page */}
          {!showCalendar && (
          <>
          {/* Centered Welcome Heading (matching template) */}
          <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 pb-6 text-center">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              Welcome, <span className="text-[#2563EB]">A.Y. 2026–27</span>
            </h1>
            <p className="text-slate-500 mt-2 text-sm sm:text-base">
              Explore the official KL University academic calendars, exam schedules, and key dates
            </p>
            {/* Mobile program pills */}
            <div className="mt-4 flex md:hidden justify-center gap-2">
              {[
                { key: 'ALL', label: 'All' },
                { key: 'B.TECH', label: 'B.Tech' },
                { key: 'M.TECH', label: 'M.Tech' }
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setProgramFilter(tab.key)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
                    programFilter === tab.key
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-white text-slate-600 border border-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </section>

          {/* Important Documents Card with Gradient Top Border */}
          <section className="max-w-5xl mx-auto px-4 sm:px-6">
            <div className="bg-white rounded-2xl shadow-md border border-slate-100 overflow-hidden">
              <div className="h-1 bg-gradient-to-r from-[#3B82F6] via-[#8B5CF6] to-[#F59E0B]" />
              <div className="p-6 sm:p-8">
                <h2 className="text-xl font-bold text-slate-900 flex items-center justify-center gap-2 mb-6">
                  <FileText className="w-5 h-5 text-[#2563EB]" /> Official Academic Calendars
                </h2>

                <div className="grid sm:grid-cols-2 gap-4">
                  {visibleCalendars.map((cal, idx) => {
                    const isSelected = cal.id === selectedCalendar.id;
                    const isOrange = idx % 2 === 1;
                    return (
                      <div
                        key={cal.id}
                        className={`p-5 rounded-2xl border transition bg-white ${
                          isSelected
                            ? 'border-[#3B82F6] ring-2 ring-[#3B82F6]/15 shadow-sm'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-start gap-3 mb-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            isOrange ? 'bg-orange-50 text-orange-500' : 'bg-emerald-50 text-emerald-600'
                          }`}>
                            <Calendar className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="font-bold text-slate-900 leading-snug">{formatCategoryLabel(cal.categoryLabel)}</h3>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {cal.programLabel} • {cal.regulation} • {cal.semesters.length} terms
                            </p>
                          </div>
                        </div>
                        <p className="text-xs text-slate-500 mb-4 line-clamp-2">{cal.title}</p>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setSelectedId(cal.id);
                              setSemesterFilter('ALL');
                              setActivePage('calendar');
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white transition ${
                              isOrange
                                ? 'bg-[#F59E0B] hover:bg-[#D97706]'
                                : 'bg-[#00B800] hover:bg-[#009900]'
                            }`}
                          >
                            <BookOpen className="w-4 h-4" /> View Calendar
                          </button>
                          <button
                            onClick={() => downloadJson(cal)}
                            title="Download Calendar"
                            className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-semibold transition ${
                              isOrange
                                ? 'bg-orange-50 border-orange-100 text-orange-600 hover:bg-orange-100'
                                : 'bg-emerald-50 border-emerald-100 text-emerald-700 hover:bg-emerald-100'
                            }`}
                          >
                            <Download className="w-4 h-4" /> Download
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
          </>
          )}

          {/* Separate Calendar Detail Page */}
          {showCalendar && (
          <section id="calendar-viewer" className="max-w-6xl mx-auto px-4 sm:px-6 mt-8">
            <div className="mb-4 flex items-center justify-between gap-2">
              <button
                onClick={() => setActivePage('dashboard')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-sm transition"
              >
                <ChevronLeft className="w-4 h-4" /> Back to Dashboard
              </button>
              <button
                onClick={() => downloadJson(selectedCalendar)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00B800] text-white text-sm font-semibold hover:bg-[#009900] shadow-sm transition"
              >
                <Download className="w-4 h-4" /> Download
              </button>
            </div>
            <div className="bg-white rounded-2xl shadow-md border border-slate-100 overflow-hidden">
              <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{selectedCalendar.title}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Source PDF: {selectedCalendar.sourcePdf}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex bg-slate-100 p-1 rounded-lg">
                    {[
                      { id: 'month', icon: LayoutGrid, label: 'Month' },
                      { id: 'timeline', icon: GitCommit, label: 'Timeline' }
                    ].map(({ id, icon: Icon, label }) => (
                      <button
                        key={id}
                        onClick={() => setViewMode(id)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium transition ${
                          viewMode === id ? 'bg-white text-[#2563EB] shadow-sm' : 'text-slate-600'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" /> {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Filters */}
              <div className="p-4 bg-[#F8FAFC] border-b border-slate-100 grid sm:grid-cols-2 gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search events, exams..."
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20"
                  />
                </div>
                <select
                  value={monthFilter}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMonthFilter(val);
                    if (val !== 'All Months') {
                      const [y, m] = val.split('-');
                      setActiveMonth({ year: Number(y), month: Number(m) - 1 });
                    }
                  }}
                  className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                >
                  {MONTHS.map((m) => (
                    <option key={m} value={m}>{monthLabel(m)}</option>
                  ))}
                </select>
              </div>

              {/* View Body */}
              <div className="p-5 sm:p-6">
                {viewMode === 'list' && (
                  <div className="space-y-3">
                    {filteredEvents.length === 0 ? (
                      <p className="text-sm text-slate-500 py-8 text-center">No events match your filters.</p>
                    ) : (
                      filteredEvents.map((ev) => {
                        const style = CATEGORY_STYLES[ev.category] || CATEGORY_STYLES.ACADEMIC_EVENT;
                        return (
                          <div key={ev.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border border-slate-200 rounded-xl hover:bg-slate-50 transition">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${style.badge}`}>
                                  {style.label}
                                </span>
                                <span className="text-xs text-slate-500">{ev.semesterName}</span>
                              </div>
                              <div className="font-semibold text-slate-900">{ev.title}</div>
                              {ev.description && ev.description !== ev.title && (
                                <div className="text-xs text-slate-500">{ev.description}</div>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 text-sm font-medium text-slate-700 shrink-0 bg-blue-50 px-3 py-1.5 rounded-lg">
                              <Clock className="w-4 h-4 text-[#2563EB]" />
                              {ev.startDate === ev.endDate
                                ? formatDate(ev.startDate)
                                : `${formatDate(ev.startDate)} – ${formatDate(ev.endDate)}`}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {viewMode === 'month' && (
                  <div className="space-y-6">
                    {/* Color Legend */}
                    <div className="flex flex-wrap gap-2 text-xs">
                      {Object.entries(CATEGORY_STYLES).map(([key, st]) => (
                        <span key={key} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-medium ${st.badge}`}>
                          <span className={`w-2 h-2 rounded-full ${st.dot}`} /> {st.label}
                        </span>
                      ))}
                    </div>

                    {/* All Months Grid (matches official PDF layout) */}
                    <div className={`grid gap-5 ${monthsToShow.length === 1 ? 'grid-cols-1' : 'md:grid-cols-2 lg:grid-cols-3'}`}>
                      {monthsToShow.map(({ year, month }) => {
                        const cells = buildMonthGrid(year, month);
                        const title = new Date(year, month, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
                        const monthEvents = filteredEvents.filter((ev) => {
                          const ym = `${year}-${String(month + 1).padStart(2, '0')}`;
                          return ev.startDate.startsWith(ym) || ev.endDate.startsWith(ym);
                        });
                        return (
                          <div key={`${year}-${month}`} className="border border-slate-200 rounded-xl p-4 bg-white shadow-sm transition-all">
                            <div className="flex items-center justify-between mb-4">
                              {monthsToShow.length === 1 ? (
                                <button
                                  onClick={() => slideMonth(-1)}
                                  disabled={selectableMonths.indexOf(monthFilter) <= 0}
                                  title="Previous month"
                                  className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-35 disabled:cursor-not-allowed transition"
                                >
                                  <ChevronLeft className="w-5 h-5 text-slate-700" />
                                </button>
                              ) : <div />}
                              <h3 className="font-bold text-lg text-slate-900 text-center">{title}</h3>
                              {monthsToShow.length === 1 ? (
                                <button
                                  onClick={() => slideMonth(1)}
                                  disabled={selectableMonths.indexOf(monthFilter) >= selectableMonths.length - 1}
                                  title="Next month"
                                  className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-35 disabled:cursor-not-allowed transition"
                                >
                                  <ChevronRight className="w-5 h-5 text-slate-700" />
                                </button>
                              ) : <div />}
                            </div>
                            <div className={`grid gap-6 ${monthsToShow.length === 1 ? 'md:grid-cols-[1.4fr_1fr]' : 'grid-cols-1'}`}>
                              <div>
                                <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-slate-500 mb-2">
                                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d}>{d}</div>)}
                                </div>
                                <div className="grid grid-cols-7 gap-1.5">
                                  {cells.map((cell, i) => {
                                    if (!cell) return <div key={i} className="h-12" />;
                                    const primary = [...cell.events].sort((a, b) =>
                                      a.category === 'EXAMINATION' ? -1 : b.category === 'EXAMINATION' ? 1 : 0
                                    )[0];
                                    const st = primary ? CATEGORY_STYLES[primary.category] || CATEGORY_STYLES.ACADEMIC_EVENT : null;
                                    const tooltip = cell.events.map((e) => e.title).join('\n');
                                    return (
                                      <div
                                        key={i}
                                        title={tooltip || undefined}
                                        className={`h-12 flex items-center justify-center rounded-lg text-sm font-medium border ${
                                          st ? `${st.badge} font-bold cursor-help` : 'bg-white border-slate-100 text-slate-700'
                                        }`}
                                      >
                                        {cell.day}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>

                              <div className="border-t md:border-t-0 md:border-l border-slate-100 pt-3 md:pt-0 md:pl-4 flex flex-col justify-start">
                                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                                  Events & Color Key
                                </div>
                                {monthEvents.length === 0 ? (
                                  <p className="text-xs text-slate-400">No events scheduled for this month.</p>
                                ) : (
                                  <div className="space-y-2">
                                    {monthEvents.map((ev) => {
                                      const st = CATEGORY_STYLES[ev.category] || CATEGORY_STYLES.ACADEMIC_EVENT;
                                      return (
                                        <div key={ev.id} className="flex items-start gap-2 text-xs leading-snug">
                                          <span className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${st.dot}`} />
                                          <div>
                                            <span className="font-semibold text-slate-900">
                                              {ev.startDate.slice(8)}
                                              {ev.endDate !== ev.startDate ? `–${ev.endDate.slice(8)}` : ''}:
                                            </span>{' '}
                                            <span className="text-slate-700">{ev.title}</span>
                                            <span className={`ml-1.5 inline-block text-[10px] px-1.5 py-0.5 rounded-full border ${st.badge}`}>
                                              {st.label}
                                            </span>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {viewMode === 'timeline' && (
                  <div className="relative pl-6 border-l-2 border-blue-100 space-y-5">
                    {filteredEvents.map((ev) => {
                      const st = CATEGORY_STYLES[ev.category] || CATEGORY_STYLES.ACADEMIC_EVENT;
                      return (
                        <div key={ev.id} className="relative">
                          <span className={`absolute -left-[31px] top-1.5 w-3.5 h-3.5 rounded-full ring-4 ring-white ${st.dot}`} />
                          <div className="text-xs font-semibold text-[#2563EB]">
                            {ev.startDate === ev.endDate ? formatDate(ev.startDate) : `${formatDate(ev.startDate)} – ${formatDate(ev.endDate)}`}
                          </div>
                          <div className="font-semibold text-slate-900 mt-0.5">{ev.title}</div>
                          <div className="text-xs text-slate-500">{ev.semesterName} • {st.label}</div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </section>
          )}
        </main>

      <footer className="bg-white border-t border-slate-200 mt-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row justify-between gap-2 text-xs text-slate-500">
          <div>Koneru Lakshmaiah Education Foundation (KL University) • Green Fields, Vaddeswaram</div>
          <div>Official A.Y. 2026–27 Academic Calendar Portal</div>
        </div>
      </footer>
    </div>
  );
}
