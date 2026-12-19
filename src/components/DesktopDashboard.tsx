import {
  Building2,
  CheckCircle2,
  Clock,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { getOfflineDrafts, syncOfflineDrafts } from '../services/offlineDraftService';
import { updateComplaintStatusOnBackend } from '../services/openMindAiService';
import type { CivicReport, ComplaintStatus } from '../types/civic';

interface DesktopDashboardProps {
  reports: CivicReport[];
  loading: boolean;
  onRefresh: () => void;
}

const ALL_STATUSES: ComplaintStatus[] = [
  'Draft',
  'Ready to Share',
  'Opened in WhatsApp',
  'Submitted (Verified)',
  'Acknowledged',
  'In Progress',
  'Resolved',
  'Rejected',
];

export function DesktopDashboard({ reports, loading, onRefresh }: DesktopDashboardProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [selectedReport, setSelectedReport] = useState<CivicReport | null>(reports[0] || null);
  const [syncing, setSyncing] = useState(false);

  const offlineDrafts = getOfflineDrafts();

  const filteredReports = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reports.filter((r) => {
      if (statusFilter && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.id.toLowerCase().includes(q) ||
        r.issue_title.toLowerCase().includes(q) ||
        r.issue_category.toLowerCase().includes(q) ||
        r.address.toLowerCase().includes(q) ||
        r.ward.toLowerCase().includes(q)
      );
    });
  }, [reports, query, statusFilter]);

  const stats = useMemo(() => {
    const total = reports.length;
    const submitted = reports.filter((r) => r.status === 'Submitted (Verified)').length;
    const inProgress = reports.filter(
      (r) => r.status === 'Acknowledged' || r.status === 'In Progress'
    ).length;
    const resolved = reports.filter((r) => r.status === 'Resolved').length;
    return { total, submitted, inProgress, resolved };
  }, [reports]);

  const handleSyncOffline = async () => {
    setSyncing(true);
    try {
      await syncOfflineDrafts();
      onRefresh();
    } finally {
      setSyncing(false);
    }
  };

  const handleStatusChange = async (id: string, nextStatus: ComplaintStatus) => {
    try {
      await updateComplaintStatusOnBackend(id, nextStatus, `Status updated to ${nextStatus}`);
      onRefresh();
      if (selectedReport?.id === id) {
        setSelectedReport({ ...selectedReport, status: nextStatus });
      }
    } catch {
      // Handle silently or show toast
    }
  };

  return (
    <div className="space-y-6">
      {/* Real Backend Statistics */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <div className="clay-card p-6 md:col-span-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-200">
              Citizen Accountability Ledger
            </span>
            <ShieldAlert className="h-4 w-4 text-white" />
          </div>
          <div className="mt-4 flex items-baseline gap-3">
            <span className="font-display text-4xl font-bold text-white">{stats.total}</span>
            <span className="text-sm font-bold text-zinc-400">Verified Backend Reports</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-zinc-400">
            All statistics reflect real persisted reports in the backend database.
          </p>
        </div>

        <div className="clay-card p-5 md:col-span-3">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Submitted (Verified)
          </span>
          <p className="mt-3 font-display text-3xl font-bold text-white">
            {stats.submitted}
          </p>
          <p className="mt-1 text-xs text-zinc-400">Confirmed sent by citizen</p>
        </div>

        <div className="clay-card p-5 md:col-span-2">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            In Progress
          </span>
          <p className="mt-3 font-display text-3xl font-bold text-zinc-200">{stats.inProgress}</p>
          <p className="mt-1 text-xs text-zinc-400">Active municipal work</p>
        </div>

        <div className="clay-card p-5 md:col-span-2">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Resolved
          </span>
          <p className="mt-3 font-display text-3xl font-bold text-emerald-300">{stats.resolved}</p>
          <p className="mt-1 text-xs text-zinc-400">Confirmed resolved</p>
        </div>
      </div>

      {offlineDrafts.length > 0 && (
        <div className="clay-card flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-xs font-bold text-zinc-200">
            {offlineDrafts.length} offline draft(s) waiting to sync to backend.
          </p>
          <button
            type="button"
            onClick={handleSyncOffline}
            disabled={syncing}
            className="clay-btn-primary inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing...' : 'Sync Now'}
          </button>
        </div>
      )}

      {/* Main Split: List + Timeline Inspector */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="clay-card p-5 lg:col-span-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-bold text-white">Tracked Complaints</h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-48">
                <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-zinc-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search ID, ward, issue..."
                  className="neu-inset min-h-[40px] w-full py-2 pr-3 pl-9 text-xs text-white outline-none"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="neu-inset min-h-[40px] cursor-pointer px-2.5 text-xs font-bold text-white"
              >
                <option value="">All Statuses</option>
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={onRefresh}
                className="clay-btn flex h-10 w-10 cursor-pointer items-center justify-center text-zinc-100"
                aria-label="Refresh reports"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {filteredReports.length === 0 ? (
              <div className="neu-inset py-12 text-center">
                <p className="text-sm font-bold text-zinc-200">No complaints found.</p>
                <p className="mt-1 text-xs text-zinc-400">
                  Submit a report from the Citizen Reporter tab to track its progress here.
                </p>
              </div>
            ) : (
              filteredReports.map((report) => {
                const isSelected = selectedReport?.id === report.id;
                return (
                  <button
                    key={report.id}
                    type="button"
                    onClick={() => setSelectedReport(report)}
                    className={`flex w-full cursor-pointer items-start gap-3.5 p-3.5 text-left transition-all ${
                      isSelected ? 'neu-inset' : 'clay-btn'
                    }`}
                  >
                    <img
                      src={report.image_url}
                      alt={report.issue_title}
                      className="h-14 w-14 shrink-0 rounded-xl border border-white/10 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-bold text-white">
                          {report.issue_title}
                        </span>
                        <span className="shrink-0 rounded-lg bg-[#121216] px-2.5 py-0.5 text-[10px] font-bold text-zinc-100">
                          {report.status}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-zinc-400">
                        {report.issue_category} · {report.ward}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] text-zinc-400">
                        <span>{report.id}</span>
                        <span>· {report.source_type === 'ai-generated' ? 'Smart Scan' : 'Manual'}</span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Inspector & Timeline */}
        <div className="clay-card p-5 lg:col-span-5">
          {selectedReport ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs text-zinc-400">{selectedReport.id}</span>
                  <h3 className="text-lg font-bold text-white">
                    {selectedReport.issue_title}
                  </h3>
                </div>
                <select
                  value={selectedReport.status}
                  onChange={(e) =>
                    handleStatusChange(
                      selectedReport.id,
                      e.target.value as ComplaintStatus
                    )
                  }
                  className="neu-inset min-h-[38px] cursor-pointer px-2.5 py-1 text-xs font-bold text-white outline-none"
                >
                  {ALL_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="neu-inset overflow-hidden p-1.5">
                <img
                  src={selectedReport.image_url}
                  alt={selectedReport.issue_title}
                  className="h-44 w-full rounded-xl object-cover"
                />
              </div>

              <div className="neu-inset space-y-2 p-3.5 text-xs">
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white" />
                  <span className="text-white">{selectedReport.address}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                  <span className="font-bold text-white">
                    {selectedReport.municipal_authority} ({selectedReport.responsible_department})
                  </span>
                </div>
              </div>

              {/* Status Timeline */}
              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-zinc-200">
                  Verified Status Timeline
                </h4>
                <div className="neu-inset space-y-2.5 p-3.5">
                  {selectedReport.history?.map((h, idx) => (
                    <div key={`${h.changed_at}-${idx}`} className="flex items-start gap-2.5 text-xs">
                      {h.status === 'Resolved' ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                      ) : (
                        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-white" />
                      )}
                      <div>
                        <p className="font-bold text-white">{h.status}</p>
                        {h.note && <p className="text-zinc-400">{h.note}</p>}
                        <p className="font-mono text-[10px] text-zinc-400">
                          {new Date(h.changed_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Citizen Resolution Verification */}
              {selectedReport.status === 'Resolved' && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/40 p-3 text-xs text-emerald-950">
                  <p className="font-bold">Resolution Verification</p>
                  <p className="mt-1">
                    If the work is incomplete on the ground, you can reopen this complaint.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleStatusChange(selectedReport.id, 'In Progress')}
                    className="clay-btn mt-2 min-h-[36px] cursor-pointer px-3 py-1 text-xs font-bold text-zinc-100"
                  >
                    Reopen Complaint
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="neu-inset py-12 text-center">
              <p className="text-sm font-bold text-zinc-200">No report selected</p>
              <p className="mt-1 text-xs text-zinc-400">
                Select a complaint on the left to view its verified timeline.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
