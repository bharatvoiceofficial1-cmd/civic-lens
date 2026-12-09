import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Phone,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CivicReport } from '../types/civic';

interface DesktopDashboardProps {
  reports: CivicReport[];
  onUpdateStatus: (id: string, status: CivicReport['status']) => void;
}

export function DesktopDashboard({ reports, onUpdateStatus }: DesktopDashboardProps) {
  const [query, setQuery] = useState('');
  const [selectedReport, setSelectedReport] = useState<CivicReport | null>(reports[0] || null);

  const filteredReports = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return reports;
    return reports.filter(
      (r) =>
        r.analysis.issue_title.toLowerCase().includes(q) ||
        r.analysis.responsible_department.toLowerCase().includes(q) ||
        r.location.address.toLowerCase().includes(q) ||
        r.location.ward.toLowerCase().includes(q) ||
        (r.location.roadRecord?.contractorName.toLowerCase().includes(q) ?? false)
    );
  }, [reports, query]);

  const stats = useMemo(() => {
    const total = reports.length;
    const warrantyFlags = reports.filter((r) => r.analysis.warranty_flag).length;
    const sent = reports.filter((r) => r.status === 'Sent via WhatsApp').length;
    const resolved = reports.filter((r) => r.status === 'Resolved').length;
    return { total, warrantyFlags, sent, resolved };
  }, [reports]);

  return (
    <div className="space-y-6">
      {/* Asymmetric Stats Strip */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-white md:col-span-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-300">
              Public Transparency Ledger
            </span>
            <ShieldAlert className="h-5 w-5 text-sky-300" />
          </div>
          <div className="mt-4 flex items-baseline gap-3">
            <span className="font-display text-4xl font-bold">{stats.total}</span>
            <span className="text-sm text-slate-300">Civic Issues Logged</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            Citizen reports automatically map GPS coordinates to municipal wards, verified contractor registries, and Defect Liability Period deadlines.
          </p>
        </div>

        <div className="rounded-2xl border border-sky-200 bg-sky-50 p-5 md:col-span-3">
          <span className="text-xs font-bold uppercase tracking-wider text-sky-900">
            Active DLP Breaches
          </span>
          <p className="mt-3 font-display text-3xl font-bold text-slate-950">
            {stats.warrantyFlags}
          </p>
          <p className="mt-1 text-xs text-sky-900">
            Issues on roads still under contractor warranty
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 md:col-span-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Dispatched
          </span>
          <p className="mt-3 font-display text-3xl font-bold text-slate-950">{stats.sent}</p>
          <p className="mt-1 text-xs text-slate-600">Sent via WhatsApp</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 md:col-span-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Resolved
          </span>
          <p className="mt-3 font-display text-3xl font-bold text-emerald-700">{stats.resolved}</p>
          <p className="mt-1 text-xs text-slate-600">Verified fixed</p>
        </div>
      </div>

      {/* Main Split: Feed + Inspector */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-bold text-slate-950">Reported Issues & Contractors</h2>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search ward, contractor, issue..."
                className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-950 outline-none focus:border-sky-700 focus:bg-white"
              />
            </div>
          </div>

          <div className="mt-4 divide-y divide-slate-100">
            {filteredReports.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-600">
                No matching reports found.
              </p>
            ) : (
              filteredReports.map((report) => {
                const isSelected = selectedReport?.id === report.id;
                return (
                  <button
                    key={report.id}
                    type="button"
                    onClick={() => setSelectedReport(report)}
                    className={`flex w-full cursor-pointer items-start gap-3.5 rounded-xl p-3 text-left transition-colors ${
                      isSelected ? 'bg-sky-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <img
                      src={report.imageUrl}
                      alt={report.analysis.issue_title}
                      className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-bold text-slate-950">
                          {report.analysis.issue_title}
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            report.status === 'Resolved'
                              ? 'bg-emerald-100 text-emerald-900'
                              : report.status === 'Sent via WhatsApp'
                              ? 'bg-sky-100 text-sky-900'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {report.status}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-600">
                        {report.location.ward} · {report.analysis.responsible_department}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <span className="font-mono">{report.id}</span>
                        {report.location.roadRecord && (
                          <span className="font-bold text-slate-800">
                            • {report.location.roadRecord.contractorName}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Inspector Panel */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          {selectedReport ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs text-slate-500">{selectedReport.id}</span>
                  <h3 className="text-lg font-bold text-slate-950">
                    {selectedReport.analysis.issue_title}
                  </h3>
                </div>
                <select
                  value={selectedReport.status}
                  onChange={(e) =>
                    onUpdateStatus(
                      selectedReport.id,
                      e.target.value as CivicReport['status']
                    )
                  }
                  className="min-h-[38px] cursor-pointer rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-900 outline-none"
                >
                  <option value="Drafted">Drafted</option>
                  <option value="Sent via WhatsApp">Sent via WhatsApp</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>

              <img
                src={selectedReport.imageUrl}
                alt={selectedReport.analysis.issue_title}
                className="h-44 w-full rounded-xl border border-slate-200 object-cover"
              />

              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-700" />
                  <span className="text-slate-900">{selectedReport.location.address}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-600" />
                  <span className="font-bold text-slate-900">
                    {selectedReport.location.municipalCorporation}
                  </span>
                </div>
                {selectedReport.location.roadRecord && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2">
                    <span className="font-bold text-slate-950">
                      {selectedReport.location.roadRecord.contractorName}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-slate-700">
                      <Phone className="h-3 w-3" />
                      {selectedReport.location.roadRecord.contractorPhone}
                    </span>
                  </div>
                )}
              </div>

              {selectedReport.analysis.warranty_flag && (
                <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-950">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
                  Road is within Defect Liability Period — contractor liable for repair.
                </div>
              )}

              <div>
                <div className="mb-1 flex items-center justify-between text-xs font-bold text-slate-600">
                  <span>Application ({selectedReport.analysis.application_language})</span>
                  <span className="inline-flex items-center gap-1">
                    {selectedReport.status === 'Resolved' ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                    ) : (
                      <Clock className="h-3.5 w-3.5 text-sky-700" />
                    )}
                    {new Date(selectedReport.createdAt).toLocaleString()}
                  </span>
                </div>
                <pre className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-3 font-sans text-xs leading-relaxed text-slate-900">
                  {selectedReport.analysis.whatsapp_application_text}
                </pre>
              </div>

              <a
                href={`https://wa.me/${selectedReport.location.municipalWhatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(
                  selectedReport.analysis.whatsapp_application_text
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition-all hover:bg-slate-800"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open in WhatsApp
              </a>
            </div>
          ) : (
            <p className="py-12 text-center text-sm text-slate-600">
              Select a report to inspect contractor & application details.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
