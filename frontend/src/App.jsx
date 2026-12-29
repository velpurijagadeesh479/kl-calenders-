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
  const todayIstIso = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
  const [istYear, istMonth] = todayIstIso.split('-').map(Number);
  const currentYm = `${istYear}-${String(istMonth).padStart(2, '0')}`;
  const defaultMonth = MONTHS.includes(currentYm) ? currentYm : 'All Months';

  const [activePage, setActivePage] = useState('dashboard'); // dashboard | calendar
  const [programFilter, setProgramFilter] = useState('ALL');
  const [selectedId, setSelectedId] = useState(OFFICIAL_CALENDARS[0].id);
  const [semesterFilter, setSemesterFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [monthFilter, setMonthFilter] = useState(defaultMonth);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('month'); // month | timeline
  const [activeMonth, setActiveMonth] = useState({ year: istYear, month: istMonth - 1 });
  const [downloadModalCal, setDownloadModalCal] = useState(null);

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
    const COLOR_MAP = {
      COMMENCEMENT: { bg: '#d9f99d', text: '#1a2e05', border: '#a3e635' },
      COMPLETION: { bg: '#e2e8f0', text: '#0f172a', border: '#94a3b8' },
      EXAMINATION: { bg: '#e17c7c', text: '#ffffff', border: '#be123c' },
      REGISTRATION: { bg: '#fef08a', text: '#1e293b', border: '#eab308' },
      DEADLINE: { bg: '#fde047', text: '#1e293b', border: '#ca8a04' },
      ASSIGNMENT: { bg: '#ddd6fe', text: '#4c1d95', border: '#a78bfa' },
      HOLIDAY: { bg: '#ccfbf1', text: '#115e59', border: '#5eead4' },
      ACADEMIC_EVENT: { bg: '#fef08a', text: '#1e293b', border: '#eab308' }
    };

    const fmtShort = (d) =>
      new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' }).replace(/ /g, '-');

    const semBlocks = (cal.semesters || [])
      .map((sem) => {
        const events = sem.events || [];
        // Months covered by this semester
        const mKeys = new Set();
        events.forEach((ev) => {
          let cur = new Date(ev.startDate + 'T00:00:00');
          const end = new Date(ev.endDate + 'T00:00:00');
          while (cur <= end) {
            mKeys.add(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}`);
            cur.setMonth(cur.getMonth() + 1);
            cur.setDate(1);
          }
        });
        const sortedMonths = [...mKeys].sort();

        const miniMonths = sortedMonths
          .map((ym) => {
            const [y, m] = ym.split('-').map(Number);
            const first = new Date(y, m - 1, 1);
            const last = new Date(y, m, 0);
            const label = first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
            let cells = '';
            for (let i = 0; i < first.getDay(); i++) cells += `<td class="empty"></td>`;
            let col = first.getDay();
            let rowsHtml = '';
            for (let d = 1; d <= last.getDate(); d++) {
              const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
              const dayEv = events
                .filter((ev) => ev.startDate <= iso && ev.endDate >= iso)
                .sort((a, b) => (a.category === 'EXAMINATION' ? -1 : b.category === 'EXAMINATION' ? 1 : 0))[0];
              const isSun = col === 0;
              const style = dayEv
                ? `background:${(COLOR_MAP[dayEv.category] || COLOR_MAP.ACADEMIC_EVENT).bg};color:${(COLOR_MAP[dayEv.category] || COLOR_MAP.ACADEMIC_EVENT).text};font-weight:700`
                : isSun
                ? 'background:#f1f5f9;color:#475569'
                : '';
              cells += `<td style="${style}">${d}</td>`;
              col++;
              if (col === 7) {
                rowsHtml += `<tr>${cells}</tr>`;
                cells = '';
                col = 0;
              }
            }
            if (col > 0) {
              while (col < 7) {
                cells += `<td class="empty"></td>`;
                col++;
              }
              rowsHtml += `<tr>${cells}</tr>`;
            }
            return `<div class="mini-month">
              <div class="mm-title">${label}</div>
              <table class="mm-tbl">
                <thead><tr><th>Sun</th><th>Mon</th><th>Tue</th><th>Wed</th><th>Thu</th><th>Fri</th><th>Sat</th></tr></thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>`;
          })
          .join('');

        const academicEv = events.filter((e) => ['REGISTRATION', 'ACADEMIC_EVENT', 'ASSIGNMENT'].includes(e.category));
        const semInEv = events.filter((e) => e.category === 'EXAMINATION' && /in-|mid/i.test(e.title));
        const endLabEv = events.filter((e) => e.category === 'EXAMINATION' && !/in-|mid/i.test(e.title));
        const keyDates = events.filter((e) => ['COMMENCEMENT', 'COMPLETION', 'DEADLINE', 'HOLIDAY'].includes(e.category));

        const makeRangeRows = (list) =>
          list.map((e) => `<tr><td class="dt">${fmtShort(e.startDate)}</td><td class="dt">${fmtShort(e.endDate)}</td><td>${e.title}</td></tr>`).join('');

        const keyRows = keyDates
          .map((e) => `<tr><td class="dt">${fmtShort(e.startDate)}</td><td>${e.title}</td></tr>`)
          .join('');

        return `<div class="sem-row">
          <div class="sem-left">
            <div class="sem-title">${sem.name}</div>
            <div class="mm-grid">${miniMonths}</div>
          </div>
          <div class="sem-mid">
            ${academicEv.length ? `<table class="ev-tbl"><tr class="hdr-yellow"><th colspan="3">Academic events</th></tr><tr class="sub-yellow"><th>Start</th><th>End</th><th>Description</th></tr>${makeRangeRows(academicEv)}</table>` : ''}
            ${semInEv.length ? `<table class="ev-tbl"><tr class="hdr-sub"><th colspan="3">SEM-IN / MID Term Examinations</th></tr><tr class="sub-blue"><th>Start</th><th>End</th><th>Description</th></tr>${makeRangeRows(semInEv)}</table>` : ''}
            ${endLabEv.length ? `<table class="ev-tbl"><tr class="hdr-sub"><th colspan="3">LAB & SEM END Examinations</th></tr><tr class="sub-red"><th>Start</th><th>End</th><th>Description</th></tr>${makeRangeRows(endLabEv)}</table>` : ''}
          </div>
          <div class="sem-right">
            <table class="ev-tbl">
              <tr class="hdr-yellow"><th colspan="2">${sem.code} Key Dates</th></tr>
              <tr class="sub-yellow"><th>Date</th><th>Description</th></tr>
              ${keyRows || '<tr><td colspan="2">—</td></tr>'}
            </table>
          </div>
        </div>`;
      })
      .join('');

    const existing = document.getElementById('klu-pdf-frame');
    if (existing) existing.remove();

    const iframe = document.createElement('iframe');
    iframe.id = 'klu-pdf-frame';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(`<!doctype html><html><head><title>${cal.title}</title>
      <style>
        @page{size:A4 landscape;margin:5mm}
        *{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}
        body{font-family:Arial,Helvetica,sans-serif;margin:0;padding:0;color:#0f172a;background:#fff;font-size:6.8px}
        .sheet-header{background:#92d050;color:#0f172a;font-weight:700;text-align:center;font-size:10px;padding:3px 6px;border:1px solid #334155;margin-bottom:3px}
        .sem-row{display:grid;grid-template-columns:1.35fr 1fr 0.75fr;gap:4px;border:1px solid #334155;padding:3px;margin-bottom:3px;break-inside:avoid}
        .sem-title{font-weight:700;text-align:center;font-size:7.5px;margin-bottom:2px;text-transform:uppercase}
        .mm-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:3px}
        .mini-month{border:1px solid #475569}
        .mm-title{font-weight:700;text-align:center;font-size:6.5px;padding:1px;background:#f8fafc;border-bottom:1px solid #475569}
        .mm-tbl{width:100%;border-collapse:collapse;table-layout:fixed;font-size:5.8px}
        .mm-tbl th{background:#cbd5e1;border:0.5px solid #64748b;padding:0.5px;font-weight:700;text-align:center}
        .mm-tbl td{border:0.5px solid #94a3b8;padding:0.8px 0;text-align:center}
        .mm-tbl td.empty{background:#f8fafc}
        .ev-tbl{width:100%;border-collapse:collapse;margin-bottom:2px;font-size:6px}
        .ev-tbl th,.ev-tbl td{border:0.5px solid #334155;padding:1px 2.5px;text-align:left;line-height:1.15}
        .hdr-yellow th{background:#fff;text-align:center;font-weight:700;font-size:6.2px}
        .hdr-sub th{background:#fff;text-align:center;font-weight:700;font-size:6px}
        .sub-yellow th{background:#facc15;font-weight:700}
        .sub-blue th{background:#4f81bd;color:#fff;font-weight:700}
        .sub-red th{background:#e17c7c;color:#fff;font-weight:700}
        .dt{white-space:nowrap;width:38px;text-align:center;font-weight:600}
      </style></head><body>
      <div class="sheet-header">${cal.title}</div>
      ${semBlocks}
      </body></html>`);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
      setTimeout(() => iframe.remove(), 1000);
    }, 200);
  };
  const downloadWebsitePdf = (cal = selectedCalendar) => {
    const COLOR_MAP = {
      COMMENCEMENT: { bg: '#d1fae5', text: '#065f46', border: '#a7f3d0', dot: '#10b981', label: 'Commencement' },
      COMPLETION: { bg: '#e2e8f0', text: '#1e293b', border: '#cbd5e1', dot: '#475569', label: 'Completion' },
      EXAMINATION: { bg: '#ffe4e6', text: '#9f1239', border: '#fecdd3', dot: '#e11d48', label: 'Examination' },
      REGISTRATION: { bg: '#dbeafe', text: '#1e40af', border: '#bfdbfe', dot: '#2563eb', label: 'Registration' },
      DEADLINE: { bg: '#fef3c7', text: '#92400e', border: '#fde68a', dot: '#f59e0b', label: 'Deadline' },
      ASSIGNMENT: { bg: '#ede9fe', text: '#5b21b6', border: '#ddd6fe', dot: '#7c3aed', label: 'Project Review' },
      HOLIDAY: { bg: '#ccfbf1', text: '#115e59', border: '#99f6e4', dot: '#14b8a6', label: 'Holiday' },
      ACADEMIC_EVENT: { bg: '#e0e7ff', text: '#3730a3', border: '#c7d2fe', dot: '#4f46e5', label: 'Academic Event' }
    };
    const events = flattenEvents(cal);
    const monthKeys = new Set();
    events.forEach((ev) => {
      let cur = new Date(ev.startDate + 'T00:00:00');
      const end = new Date(ev.endDate + 'T00:00:00');
      while (cur <= end) {
        monthKeys.add(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}`);
        cur.setMonth(cur.getMonth() + 1);
        cur.setDate(1);
      }
    });
    const legendHtml = Object.values(COLOR_MAP)
      .map((c) => `<span class="pill" style="background:${c.bg};color:${c.text};border-color:${c.border}"><span class="dot" style="background:${c.dot}"></span>${c.label}</span>`)
      .join('');
    const monthsHtml = [...monthKeys].sort().map((ym) => {
      const [y, m] = ym.split('-').map(Number);
      const first = new Date(y, m - 1, 1);
      const last = new Date(y, m, 0);
      const title = first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
      let cells = '';
      for (let i = 0; i < first.getDay(); i++) cells += `<div class="cell empty"></div>`;
      for (let d = 1; d <= last.getDate(); d++) {
        const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const dayEvents = events.filter((ev) => ev.startDate <= iso && ev.endDate >= iso).sort((a, b) => {
          const as = a.startDate === a.endDate ? 0 : 1;
          const bs = b.startDate === b.endDate ? 0 : 1;
          if (as !== bs) return as - bs;
          return 0;
        });
        const c = dayEvents[0] ? COLOR_MAP[dayEvents[0].category] || COLOR_MAP.ACADEMIC_EVENT : null;
        cells += c
          ? `<div class="cell active" style="background:${c.bg};color:${c.text};border-color:${c.border}">${d}</div>`
          : `<div class="cell">${d}</div>`;
      }
      const mEvents = events.filter((ev) => ev.startDate.startsWith(ym) || ev.endDate.startsWith(ym));
      const evList = mEvents.map((ev) => {
        const c = COLOR_MAP[ev.category] || COLOR_MAP.ACADEMIC_EVENT;
        const range = ev.startDate === ev.endDate ? ev.startDate.slice(8) : `${ev.startDate.slice(8)}–${ev.endDate.slice(8)}`;
        return `<div class="ev"><span class="dot" style="background:${c.dot}"></span><span><strong>${range}:</strong> ${ev.title} <span class="tag" style="background:${c.bg};color:${c.text};border-color:${c.border}">${c.label}</span></span></div>`;
      }).join('');
      return `<div class="card"><h3>${title}</h3><div class="grid dow"><div>Sun</div><div>Mon</div><div>Tue</div><div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div></div><div class="grid">${cells}</div>${evList ? `<div class="ev-box"><div class="ev-head">EVENTS & COLOR KEY</div>${evList}</div>` : ''}</div>`;
    }).join('');
    const existing = document.getElementById('klu-pdf-frame');
    if (existing) existing.remove();
    const iframe = document.createElement('iframe');
    iframe.id = 'klu-pdf-frame';
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(`<!doctype html><html><head><title>${cal.title}</title><style>@page{size:A4 landscape;margin:4mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}body{font-family:Inter,Arial,sans-serif;margin:0;padding:4px;color:#0f172a;background:#fff}h1{font-size:11px;margin:0 0 1px}.meta{color:#64748b;font-size:7px;margin-bottom:4px}.legend{display:flex;flex-wrap:wrap;gap:3px;margin-bottom:5px}.pill{display:inline-flex;align-items:center;gap:3px;padding:1px 6px;border-radius:999px;font-size:6.5px;font-weight:600;border:1px solid}.dot{display:inline-block;width:5px;height:5px;border-radius:50%;flex-shrink:0}.months{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}.card{border:1px solid #e2e8f0;border-radius:6px;padding:4px;break-inside:avoid}.card h3{font-size:7.5px;margin:0 0 2px;text-align:center}.grid{display:grid;grid-template-columns:repeat(7,1fr);gap:1px}.dow{font-size:5.5px;color:#64748b;text-align:center;font-weight:600;margin-bottom:1px}.cell{height:12px;display:flex;align-items:center;justify-content:center;font-size:6px;border-radius:2px;border:0.5px solid #f1f5f9}.cell.empty{border-color:transparent}.cell.active{font-weight:700}.ev-box{margin-top:3px;padding-top:2px;border-top:0.5px solid #e2e8f0}.ev-head{font-size:5px;font-weight:700;color:#64748b;margin-bottom:1px}.ev{display:flex;align-items:flex-start;gap:2px;font-size:5.2px;line-height:1.15;margin-bottom:1px}.ev .dot{margin-top:1.5px;width:3.5px;height:3.5px}.tag{display:none}</style></head><body><h1>${cal.title}</h1><div class="meta">${cal.programLabel} · ${cal.regulation} · A.Y. ${cal.academicYear} · Source: ${cal.sourcePdf}</div><div class="legend">${legendHtml}</div><div class="months">${monthsHtml}</div></body></html>`);
    doc.close();
    setTimeout(() => { iframe.contentWindow.focus(); iframe.contentWindow.print(); setTimeout(() => iframe.remove(), 1000); }, 200);
  };

  const downloadJson = (cal = selectedCalendar) => setDownloadModalCal(cal);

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
                                    const sortedEvents = [...cell.events].sort((a, b) => {
                                      const aSingle = a.startDate === a.endDate ? 0 : 1;
                                      const bSingle = b.startDate === b.endDate ? 0 : 1;
                                      if (aSingle !== bSingle) return aSingle - bSingle;
                                      const prio = { HOLIDAY: 0, DEADLINE: 1, COMPLETION: 2, COMMENCEMENT: 3, EXAMINATION: 4, ASSIGNMENT: 5, REGISTRATION: 6, ACADEMIC_EVENT: 7 };
                                      return (prio[a.category] ?? 9) - (prio[b.category] ?? 9);
                                    });
                                    const primary = sortedEvents[0];
                                    const st = primary ? CATEGORY_STYLES[primary.category] || CATEGORY_STYLES.ACADEMIC_EVENT : null;
                                    const tooltip = sortedEvents.map((e) => e.title).join('\n');
                                    const uniqueDots = [...new Set(sortedEvents.map((e) => (CATEGORY_STYLES[e.category] || CATEGORY_STYLES.ACADEMIC_EVENT).dot))];
                                    const isToday = cell.iso === todayIstIso;
                                    return (
                                      <div
                                        key={i}
                                        title={(isToday ? 'Today (IST)\n' : '') + (tooltip || '') || undefined}
                                        className={`relative h-12 flex flex-col items-center justify-center rounded-lg text-sm font-medium border ${
                                          st ? `${st.badge} font-bold cursor-help` : 'bg-white border-slate-100 text-slate-700'
                                        } ${isToday ? 'ring-2 ring-[#2563EB] ring-offset-1 font-extrabold' : ''}`}
                                      >
                                        <span>{cell.day}</span>
                                        {isToday && (
                                          <span className="text-[8px] font-bold uppercase leading-none text-[#2563EB]">
                                            Today
                                          </span>
                                        )}
                                        {!isToday && uniqueDots.length > 1 && (
                                          <span className="flex gap-0.5 mt-0.5">
                                            {uniqueDots.slice(0, 4).map((dot, di) => (
                                              <span key={di} className={`w-1.5 h-1.5 rounded-full ${dot}`} />
                                            ))}
                                          </span>
                                        )}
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
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-xl bg-blue-50 border border-blue-200 text-xs">
                      <span className="font-semibold text-[#1D4ED8] flex items-center gap-2">
                        <Clock className="w-4 h-4" /> Today (IST): {formatDate(todayIstIso)}
                      </span>
                      <span className="text-slate-600">Timezone: Asia/Kolkata (UTC+05:30)</span>
                    </div>

                    {filteredEvents.length === 0 ? (
                      <p className="text-sm text-slate-500 py-8 text-center">No events match your filters.</p>
                    ) : (
                      <div className="relative pl-7 border-l-2 border-blue-200 space-y-4">
                        {[...filteredEvents]
                          .sort((a, b) => a.startDate.localeCompare(b.startDate))
                          .map((ev) => {
                            const st = CATEGORY_STYLES[ev.category] || CATEGORY_STYLES.ACADEMIC_EVENT;
                            const isPast = ev.endDate < todayIstIso;
                            const isOngoing = ev.startDate <= todayIstIso && ev.endDate >= todayIstIso;
                            return (
                              <div key={ev.id} className="relative">
                                <span
                                  className={`absolute -left-[35px] top-4 w-4 h-4 rounded-full ring-4 ring-white ${
                                    isOngoing ? 'bg-[#2563EB] animate-pulse' : st.dot
                                  }`}
                                />
                                <div
                                  className={`p-4 rounded-2xl border transition shadow-sm ${
                                    isOngoing
                                      ? 'bg-blue-50/70 border-[#2563EB] ring-1 ring-[#2563EB]/20'
                                      : isPast
                                      ? 'bg-slate-50/80 border-slate-200 opacity-75'
                                      : 'bg-white border-slate-200 hover:border-slate-300'
                                  }`}
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${st.badge}`}>
                                        {st.label}
                                      </span>
                                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                                        isOngoing
                                          ? 'bg-[#2563EB] text-white'
                                          : isPast
                                          ? 'bg-slate-200 text-slate-600'
                                          : 'bg-emerald-100 text-emerald-700'
                                      }`}>
                                        {isOngoing ? 'Today / Ongoing' : isPast ? 'Completed' : 'Upcoming'}
                                      </span>
                                    </div>
                                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 px-2.5 py-1 rounded-lg">
                                      <Clock className="w-3.5 h-3.5 text-[#2563EB]" />
                                      {ev.startDate === ev.endDate
                                        ? formatDate(ev.startDate)
                                        : `${formatDate(ev.startDate)} – ${formatDate(ev.endDate)}`}
                                    </span>
                                  </div>
                                  <div className="font-bold text-slate-900 text-sm sm:text-base">{ev.title}</div>
                                  <div className="text-xs text-slate-500 mt-1">
                                    {ev.semesterName}
                                    {ev.description && ev.description !== ev.title ? ` · ${ev.description}` : ''}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>
          )}
        </main>

      {downloadModalCal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4"
          onClick={() => setDownloadModalCal(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-sm w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-slate-900 mb-1">Choose Calendar Format</h3>
            <p className="text-xs text-slate-500 mb-5">{downloadModalCal.categoryLabel}</p>
            <div className="space-y-3">
              <button
                onClick={() => {
                  const cal = downloadModalCal;
                  setDownloadModalCal(null);
                  downloadPdf(cal);
                }}
                className="w-full py-3 px-4 rounded-xl bg-[#00B800] hover:bg-[#009900] text-white text-sm font-semibold transition flex items-center justify-center gap-2"
              >
                <FileText className="w-4 h-4" /> KL Calendar
              </button>
              <button
                onClick={() => {
                  const cal = downloadModalCal;
                  setDownloadModalCal(null);
                  downloadWebsitePdf(cal);
                }}
                className="w-full py-3 px-4 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-white text-sm font-semibold transition flex items-center justify-center gap-2"
              >
                <Calendar className="w-4 h-4" /> Website Calendar
              </button>
            </div>
            <button
              onClick={() => setDownloadModalCal(null)}
              className="mt-4 w-full py-2 text-xs font-medium text-slate-500 hover:text-slate-700"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <footer className="bg-white border-t border-slate-200 mt-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row justify-between gap-2 text-xs text-slate-500">
          <div>Koneru Lakshmaiah Education Foundation (KL University) • Green Fields, Vaddeswaram</div>
          <div>Official A.Y. 2026–27 Academic Calendar Portal</div>
        </div>
      </footer>
    </div>
  );
}
