import React, { useMemo, useState } from 'react';
import {
  Calendar, Search, LayoutGrid, GitCommit, Download,
  Shield, GraduationCap, Clock, ChevronLeft, ChevronRight,
  BookOpen
} from 'lucide-react';
import { OFFICIAL_CALENDARS, CATEGORY_STYLES, flattenEvents } from './data/calendars.js';
import AdminDashboard from './components/AdminDashboard.jsx';

const MONTHS = [
  'All Months', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11',
  '2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06', '2027-07'
];

function formatDate(d) {
  if (!d) return '';
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function monthLabel(ym) {
  if (ym === 'All Months') return ym;
  const [y, m] = ym.split('-');
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export default function App() {
  const [activePage, setActivePage] = useState('dashboard'); // dashboard | calendar | timetable | admin
  const [programFilter, setProgramFilter] = useState('ALL');
  const [selectedId, setSelectedId] = useState(OFFICIAL_CALENDARS[0].id);
  const [monthFilter, setMonthFilter] = useState('All Months');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('month'); // month | timeline
  const [activeMonth, setActiveMonth] = useState({ year: 2026, month: 6 }); // July 2026

  const showAdmin = activePage === 'admin';
  const showCalendar = activePage === 'calendar';
  const showTimetable = activePage === 'timetable';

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
      if (monthFilter !== 'All Months' && !ev.startDate.startsWith(monthFilter) && !ev.endDate.startsWith(monthFilter)) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!ev.title.toLowerCase().includes(q) && !(ev.description || '').toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [allEvents, monthFilter, search]);

  const downloadJson = (cal = selectedCalendar) => {
    const blob = new Blob([JSON.stringify(cal, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${cal.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const monthGrid = useMemo(() => {
    const { year, month } = activeMonth;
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
  }, [activeMonth, filteredEvents]);

  const shiftMonth = (delta) => {
    setActiveMonth((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-slate-900">
      {/* Quiet Institutional Topbar */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <button
            onClick={() => setActivePage('dashboard')}
            className="flex items-center gap-2 text-slate-900 hover:opacity-80 transition"
          >
            <GraduationCap className="w-5 h-5 text-[#1D4ED8]" strokeWidth={1.75} />
            <span className="font-semibold text-sm tracking-tight">KLU Academic Calendars</span>
          </button>

          <nav className="hidden md:flex items-center gap-1 text-sm">
            {[
              { key: 'ALL', label: 'Dashboard' },
              { key: 'B.TECH', label: 'B.Tech' },
              { key: 'M.TECH', label: 'M.Tech' }
            ].map((tab) => {
              const active = !showAdmin && !showTimetable && programFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => { setActivePage('dashboard'); setProgramFilter(tab.key); }}
                  className={`px-3 py-1.5 rounded-md font-medium transition ${
                    active
                      ? 'bg-slate-100 text-slate-900'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
            <button
              onClick={() => setActivePage('timetable')}
              className={`px-3 py-1.5 rounded-md font-medium transition ${
                showTimetable
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Timetable
            </button>
          </nav>

          <button
            onClick={() => setActivePage(showAdmin ? 'dashboard' : 'admin')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition ${
              showAdmin
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Shield className="w-3.5 h-3.5" strokeWidth={1.5} /> Admin
          </button>
        </div>
      </header>

      {showAdmin ? (
        <main className="flex-1">
          <AdminDashboard onClose={() => setActivePage('dashboard')} calendars={OFFICIAL_CALENDARS} />
        </main>
      ) : showTimetable ? (
        <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10">
          <div className="bg-white rounded-xl border border-slate-200/80 p-8 text-center">
            <h1 className="text-xl font-semibold text-slate-900">Class timetable</h1>
            <p className="text-sm text-slate-500 max-w-md mx-auto mt-2">
              No timetable PDF has been uploaded yet. Upload your official department timetable PDF in the Admin page to populate this schedule.
            </p>
            <div className="mt-6 flex justify-center gap-2">
              <button
                onClick={() => setActivePage('dashboard')}
                className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Back to dashboard
              </button>
              <button
                onClick={() => setActivePage('admin')}
                className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-sm font-medium hover:bg-[#1E40AF]"
              >
                Open admin
              </button>
            </div>
          </div>
        </main>
      ) : (
        <main className="flex-1 pb-12">
          {/* Dashboard Page */}
          {!showCalendar && (
            <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                <div>
                  <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                    Academic calendars, 2026–27
                  </h1>
                  <p className="text-sm text-slate-500 mt-1">
                    Official B.Tech and M.Tech schedules extracted from university PDFs
                  </p>
                </div>
                <div className="flex md:hidden gap-1">
                  {[
                    { key: 'ALL', label: 'All' },
                    { key: 'B.TECH', label: 'B.Tech' },
                    { key: 'M.TECH', label: 'M.Tech' }
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setProgramFilter(tab.key)}
                      className={`px-3 py-1 rounded-md text-xs font-medium ${
                        programFilter === tab.key
                          ? 'bg-slate-900 text-white'
                          : 'bg-white border border-slate-200 text-slate-600'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                {visibleCalendars.map((cal) => {
                  const isSelected = cal.id === selectedCalendar.id;
                  return (
                    <div
                      key={cal.id}
                      className={`p-5 rounded-xl bg-white border transition ${
                        isSelected ? 'border-slate-300' : 'border-slate-200/80 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div>
                          <div className="text-xs font-medium text-slate-500">
                            {cal.programLabel} · {cal.regulation}
                          </div>
                          <h2 className="font-semibold text-slate-900 mt-0.5 leading-snug">
                            {cal.categoryLabel}
                          </h2>
                        </div>
                        <Calendar className="w-4 h-4 text-slate-400 shrink-0 mt-1" strokeWidth={1.5} />
                      </div>
                      <p className="text-xs text-slate-500 mb-4 line-clamp-1">{cal.title}</p>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setSelectedId(cal.id);
                            setActivePage('calendar');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium transition"
                        >
                          <BookOpen className="w-3.5 h-3.5" strokeWidth={1.5} /> View calendar
                        </button>
                        <button
                          onClick={() => downloadJson(cal)}
                          title="Download calendar JSON"
                          className="inline-flex items-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition"
                        >
                          <Download className="w-3.5 h-3.5" strokeWidth={1.5} /> Download
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Separate Calendar Detail Page */}
          {showCalendar && (
            <section id="calendar-viewer" className="max-w-5xl mx-auto px-4 sm:px-6 pt-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <button
                  onClick={() => setActivePage('dashboard')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                >
                  <ChevronLeft className="w-4 h-4" strokeWidth={1.5} /> Dashboard
                </button>
                <button
                  onClick={() => downloadJson(selectedCalendar)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-medium hover:bg-[#1E40AF] transition"
                >
                  <Download className="w-3.5 h-3.5" strokeWidth={1.5} /> Download
                </button>
              </div>

              <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
                <div className="p-5 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h1 className="text-base font-semibold text-slate-900">{selectedCalendar.title}</h1>
                    <p className="text-xs text-slate-500 mt-0.5">Source: {selectedCalendar.sourcePdf}</p>
                  </div>
                  <div className="inline-flex bg-slate-100 p-0.5 rounded-lg self-start">
                    {[
                      { id: 'month', icon: LayoutGrid, label: 'Month' },
                      { id: 'timeline', icon: GitCommit, label: 'Timeline' }
                    ].map(({ id, icon: Icon, label }) => (
                      <button
                        key={id}
                        onClick={() => setViewMode(id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition ${
                          viewMode === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" strokeWidth={1.5} /> {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Filters */}
                <div className="p-4 bg-slate-50/70 border-b border-slate-200/80 grid sm:grid-cols-2 gap-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" strokeWidth={1.5} />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search"
                      className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15 focus:border-[#1D4ED8]"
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
                    className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15 focus:border-[#1D4ED8]"
                  >
                    {MONTHS.map((m) => (
                      <option key={m} value={m}>{monthLabel(m)}</option>
                    ))}
                  </select>
                </div>

                {/* View Body */}
                <div className="p-5">
                  {viewMode === 'month' && (
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <button onClick={() => shiftMonth(-1)} className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50">
                          <ChevronLeft className="w-4 h-4 text-slate-600" strokeWidth={1.5} />
                        </button>
                        <h2 className="text-sm font-semibold text-slate-900">
                          {new Date(activeMonth.year, activeMonth.month, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
                        </h2>
                        <button onClick={() => shiftMonth(1)} className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50">
                          <ChevronRight className="w-4 h-4 text-slate-600" strokeWidth={1.5} />
                        </button>
                      </div>
                      <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-500 mb-1.5">
                        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d} className="py-1">{d}</div>)}
                      </div>
                      <div className="grid grid-cols-7 gap-1">
                        {monthGrid.map((cell, i) => (
                          <div
                            key={i}
                            className={`min-h-[84px] p-1.5 rounded-lg border text-xs ${
                              cell ? 'bg-white border-slate-200/80' : 'bg-slate-50/50 border-transparent'
                            }`}
                          >
                            {cell && (
                              <>
                                <div className="font-medium text-slate-600 tabular-nums mb-1">{cell.day}</div>
                                <div className="space-y-1">
                                  {[...cell.events]
                                    .sort((a, b) => (a.category === 'EXAMINATION' ? -1 : b.category === 'EXAMINATION' ? 1 : 0))
                                    .map((ev) => {
                                      const st = CATEGORY_STYLES[ev.category] || CATEGORY_STYLES.ACADEMIC_EVENT;
                                      return (
                                        <div
                                          key={ev.id}
                                          className={`truncate px-1.5 py-0.5 rounded text-[10px] font-medium border ${st.badge}`}
                                          title={ev.title}
                                        >
                                          {ev.title}
                                        </div>
                                      );
                                    })}
                                </div>
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {viewMode === 'timeline' && (
                    <div className="relative pl-5 border-l border-slate-200 space-y-5">
                      {filteredEvents.map((ev) => {
                        const st = CATEGORY_STYLES[ev.category] || CATEGORY_STYLES.ACADEMIC_EVENT;
                        return (
                          <div key={ev.id} className="relative">
                            <span className={`absolute -left-[25px] top-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-white ${st.dot}`} />
                            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 tabular-nums">
                              <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                              {ev.startDate === ev.endDate ? formatDate(ev.startDate) : `${formatDate(ev.startDate)} – ${formatDate(ev.endDate)}`}
                            </div>
                            <div className="font-medium text-sm text-slate-900 mt-0.5">{ev.title}</div>
                            <div className="text-xs text-slate-500">{ev.semesterName} · {st.label}</div>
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
      )}

      <footer className="bg-white border-t border-slate-200/80 mt-auto">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row justify-between gap-2 text-xs text-slate-500">
          <div>Koneru Lakshmaiah Education Foundation · Green Fields, Vaddeswaram</div>
          <div>A.Y. 2026–27</div>
        </div>
      </footer>
    </div>
  );
}
