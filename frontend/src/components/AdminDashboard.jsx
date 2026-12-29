import React, { useState, useEffect } from 'react';
import { Shield, Upload, CheckCircle2, RefreshCw, LogOut, FileText } from 'lucide-react';

export default function AdminDashboard({ onClose, calendars }) {
  const [token, setToken] = useState(localStorage.getItem('klu_admin_token') || '');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [syncLogs, setSyncLogs] = useState([]);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadProgram, setUploadProgram] = useState('B.TECH');
  const [uploadCategory, setUploadCategory] = useState('second-year-btech');
  const [extractResult, setExtractResult] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');

  const login = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      localStorage.setItem('klu_admin_token', data.token);
      setToken(data.token);
    } catch (err) {
      setAuthError(err.message + ' (Ensure Spring Boot backend is running on :8080)');
    }
  };

  const loadSyncLogs = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/admin/github/status', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) setSyncLogs(await res.json());
    } catch {
      // Backend offline
    }
  };

  useEffect(() => {
    loadSyncLogs();
  }, [token]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!uploadFile) return;
    setStatusMsg('Uploading and extracting PDF...');
    const form = new FormData();
    form.append('file', uploadFile);
    form.append('program', uploadProgram);
    form.append('category', uploadCategory);
    form.append('academicYear', '2026-27');
    try {
      const res = await fetch('/api/admin/calendars/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form
      });
      const data = await res.json();
      setExtractResult(data);
      setStatusMsg(data.message || 'Extraction complete. Preview below.');
    } catch (err) {
      setStatusMsg('Upload failed: ' + err.message);
    }
  };

  const triggerSync = async (calendarId) => {
    setStatusMsg(`Syncing ${calendarId} to GitHub...`);
    try {
      const res = await fetch(`/api/admin/github/sync?calendarId=${encodeURIComponent(calendarId)}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const log = await res.json();
      setStatusMsg(`GitHub Sync: ${log.status} — ${log.message}`);
      loadSyncLogs();
    } catch (err) {
      setStatusMsg('Sync request failed: ' + err.message);
    }
  };

  const logout = () => {
    localStorage.removeItem('klu_admin_token');
    setToken('');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-klu-red text-white">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Admin Dashboard</h2>
            <p className="text-sm text-slate-500">Upload official PDFs, approve calendars, and monitor GitHub sync</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {token && (
            <button onClick={logout} className="inline-flex items-center gap-1.5 px-3 py-2 text-sm border rounded-lg hover:bg-slate-100">
              <LogOut className="w-4 h-4" /> Logout
            </button>
          )}
          <button onClick={onClose} className="px-4 py-2 text-sm font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800">
            Back to Student View
          </button>
        </div>
      </div>

      {!token ? (
        <form onSubmit={login} className="max-w-md mx-auto bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h3 className="text-lg font-semibold">Administrator Sign In</h3>
          {authError && <div className="p-3 text-sm bg-rose-50 text-rose-700 rounded-lg border border-rose-200">{authError}</div>}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
            <input value={username} onChange={(e) => setUsername(e.target.value)} className="w-full border rounded-lg px-3 py-2" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border rounded-lg px-3 py-2" placeholder="Default: KluAdmin@2026" required />
          </div>
          <button type="submit" className="w-full bg-klu-red text-white py-2.5 rounded-lg font-medium hover:bg-klu-dark">
            Sign In
          </button>
        </form>
      ) : (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h3 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <Upload className="w-5 h-5 text-klu-red" /> Upload & Extract Calendar PDF
            </h3>
            <form onSubmit={handleUpload} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Program</label>
                  <select value={uploadProgram} onChange={(e) => setUploadProgram(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm">
                    <option value="B.TECH">B.Tech</option>
                    <option value="M.TECH">M.Tech</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
                  <select value={uploadCategory} onChange={(e) => setUploadCategory(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm">
                    <option value="first-year">First Year</option>
                    <option value="second-year-btech">Second Year - B.Tech</option>
                    <option value="second-year-try-semester">Second Year - Try Semester</option>
                    <option value="third-year">Third / Fourth Year</option>
                    <option value="mtech-first-year">M.Tech First Year</option>
                    <option value="mtech-second-year">M.Tech Second Year</option>
                  </select>
                </div>
              </div>
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => setUploadFile(e.target.files[0])}
                className="w-full text-sm border rounded-lg p-2"
                required
              />
              <button type="submit" className="w-full bg-klu-red text-white py-2.5 rounded-lg font-medium hover:bg-klu-dark">
                Extract PDF Preview
              </button>
            </form>
            {statusMsg && <div className="mt-4 p-3 text-sm bg-blue-50 text-blue-800 rounded-lg border border-blue-200">{statusMsg}</div>}
            {extractResult && (
              <div className="mt-4 p-4 bg-slate-50 rounded-xl border text-sm">
                <div className="font-semibold mb-1">{extractResult.filename} ({extractResult.pages} pages)</div>
                <div className="text-slate-600">
                  {extractResult.requiresOcr ? 'OCR Required (scanned PDF detected).' : `Found ${extractResult.extractedEvents?.length || 0} candidate events.`}
                </div>
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h3 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <RefreshCw className="w-5 h-5 text-klu-red" /> Published Calendars & GitHub Sync
            </h3>
            <div className="space-y-2 max-h-72 overflow-y-auto mb-4">
              {calendars.map((c) => (
                <div key={c.id} className="flex items-center justify-between p-3 border rounded-xl text-sm">
                  <div className="min-w-0">
                    <div className="font-medium truncate flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-klu-red shrink-0" /> {c.categoryLabel}
                    </div>
                    <div className="text-xs text-slate-500">{c.programLabel} • v{c.version}</div>
                  </div>
                  <button
                    onClick={() => triggerSync(c.id)}
                    className="shrink-0 ml-2 px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-700"
                  >
                    Sync GitHub
                  </button>
                </div>
              ))}
            </div>
            <div className="border-t pt-3">
              <div className="text-xs font-semibold text-slate-500 uppercase mb-2">Recent Sync Logs</div>
              {syncLogs.length === 0 ? (
                <p className="text-xs text-slate-400">No sync logs yet. Configure GITHUB_TOKEN on the backend to enable auto-push.</p>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {syncLogs.map((l) => (
                    <div key={l.id} className="text-xs p-2 bg-slate-50 rounded border flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                      <div>
                        <span className="font-semibold">{l.status}</span> — {l.message}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
