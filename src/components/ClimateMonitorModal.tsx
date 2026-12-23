import {
  Activity,
  AlertTriangle,
  Clock,
  CloudRain,
  Droplets,
  Flame,
  RefreshCw,
  ShieldCheck,
  Snowflake,
  Sun,
  Thermometer,
  Vibrate,
  Wind,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { ClimateLiveSnapshot, ClimateLogEntry } from '../types/civic';

interface ClimateMonitorModalProps {
  isOpen: boolean;
  snapshot: ClimateLiveSnapshot | null;
  logs: ClimateLogEntry[];
  loading: boolean;
  error: string | null;
  heatLimit: number;
  coldLimit: number;
  onChangeHeatLimit: (next: number) => void;
  onChangeColdLimit: (next: number) => void;
  onRefresh: () => void;
  onTestVibration: (kind: 'heat' | 'cold') => void;
  onClose: () => void;
}

function getAqiBadgeClass(aqi: number): string {
  if (aqi <= 50) return 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30';
  if (aqi <= 100) return 'bg-amber-500/15 text-amber-700 border-amber-500/30';
  if (aqi <= 200) return 'bg-orange-500/15 text-orange-700 border-orange-500/30';
  return 'bg-red-500/20 text-red-700 border-red-500/40';
}

function formatHour(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(11, 16);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function ClimateMonitorModal({
  isOpen,
  snapshot,
  logs,
  loading,
  error,
  heatLimit,
  coldLimit,
  onChangeHeatLimit,
  onChangeColdLimit,
  onRefresh,
  onTestVibration,
  onClose,
}: ClimateMonitorModalProps) {
  const [activeSubTab, setActiveSubTab] = useState<'live' | 'logs'>('live');

  if (!isOpen) return null;

  const isSevereHeat = snapshot?.alert_level === 'severe_heat';
  const isSevereCold = snapshot?.alert_level === 'severe_cold';
  const isSevereAqi = snapshot?.alert_level === 'severe_aqi';
  const isDanger = isSevereHeat || isSevereCold || isSevereAqi;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Live Climate, AQI & Safety Monitor"
    >
      <div className="clay-card relative max-h-[92vh] w-full max-w-2xl overflow-y-auto p-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--cl-line)] pb-3.5">
          <div>
            <span className="font-mono text-[10px] font-bold tracking-wider text-[var(--cl-leaf-strong)] uppercase">
              All-Time Climate &amp; School/Public Ground Monitor
            </span>
            <h2 className="font-display text-lg font-bold text-[var(--cl-ink)]">
              {snapshot?.city || 'Local Area'} — Live Weather &amp; AQI
            </h2>
            {snapshot?.fetched_at && (
              <p className="mt-0.5 text-[11px] text-[var(--cl-ink-2)]">
                Real-time API · Updated {new Date(snapshot.fetched_at).toLocaleTimeString()}
                {snapshot.logged ? ' · Logged to Cloud' : ''}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="clay-btn inline-flex h-9 cursor-pointer items-center gap-1.5 px-3 text-xs font-bold disabled:opacity-50"
              title="Refresh real-time climate data"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={onClose}
              className="clay-btn inline-flex h-9 w-9 cursor-pointer items-center justify-center"
              aria-label="Close climate monitor"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Sub-tabs: Live Aspects vs Logged History */}
        <div className="neu-inset mt-3.5 grid grid-cols-2 gap-1 p-1">
          <button
            type="button"
            onClick={() => setActiveSubTab('live')}
            className={`min-h-[36px] cursor-pointer rounded-xl text-xs font-bold transition ${
              activeSubTab === 'live'
                ? 'clay-nav-active text-[var(--cl-leaf-strong)]'
                : 'text-[var(--cl-ink-2)]'
            }`}
          >
            Live Climate &amp; Forecast
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('logs')}
            className={`min-h-[36px] cursor-pointer rounded-xl text-xs font-bold transition ${
              activeSubTab === 'logs'
                ? 'clay-nav-active text-[var(--cl-leaf-strong)]'
                : 'text-[var(--cl-ink-2)]'
            }`}
          >
            Logged History ({logs.length})
          </button>
        </div>

        {error && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-bold text-red-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {activeSubTab === 'live' ? (
          <div className="mt-4 space-y-4">
            {!snapshot && loading ? (
              <div className="neu-inset flex h-40 items-center justify-center text-xs font-semibold text-[var(--cl-ink-2)]">
                Fetching real-time climate, wind &amp; AQI...
              </div>
            ) : snapshot ? (
              <>
                {/* School Ground & Public Safety Status Banner */}
                <div
                  className={`rounded-2xl border p-4 ${
                    isDanger
                      ? 'border-red-500/45 bg-red-600/12 text-[var(--cl-ink)]'
                      : snapshot.alert_level === 'caution'
                        ? 'border-amber-500/40 bg-amber-500/10 text-[var(--cl-ink)]'
                        : 'border-emerald-500/35 bg-emerald-500/10 text-[var(--cl-ink)]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {isSevereHeat ? (
                      <Flame className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                    ) : isSevereCold ? (
                      <Snowflake className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" />
                    ) : isDanger || snapshot.alert_level === 'caution' ? (
                      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                    ) : (
                      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    )}
                    <div>
                      <p className="font-display text-sm font-bold">{snapshot.alert_title}</p>
                      <p className="mt-0.5 text-xs text-[var(--cl-ink-2)]">
                        {snapshot.alert_reason}
                      </p>
                      <p className="mt-1.5 text-xs font-semibold text-[var(--cl-ink)]">
                        School Ground &amp; Public Advisory: {snapshot.ground_advisory}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Primary Metrics Grid */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  <div className="neu-inset p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--cl-ink-2)]">
                      <Thermometer className="h-3.5 w-3.5 text-orange-500" />
                      Temperature
                    </div>
                    <p className="mt-1 font-display text-2xl font-bold text-[var(--cl-ink)]">
                      {snapshot.temperature_c}°C
                    </p>
                    <p className="text-[11px] text-[var(--cl-ink-2)]">
                      Feels like {snapshot.apparent_temp_c}°C
                    </p>
                  </div>

                  <div className="neu-inset p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--cl-ink-2)]">
                      <Activity className="h-3.5 w-3.5 text-[var(--cl-leaf-strong)]" />
                      Live AQI (US)
                    </div>
                    <p className="mt-1 font-display text-2xl font-bold text-[var(--cl-ink)]">
                      {snapshot.aqi}
                    </p>
                    <span
                      className={`mt-0.5 inline-block rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${getAqiBadgeClass(
                        snapshot.aqi
                      )}`}
                    >
                      {snapshot.aqi_category}
                    </span>
                  </div>

                  <div className="neu-inset p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--cl-ink-2)]">
                      <Wind className="h-3.5 w-3.5 text-sky-500" />
                      Wind Speed
                    </div>
                    <p className="mt-1 font-display text-2xl font-bold text-[var(--cl-ink)]">
                      {snapshot.wind_speed_kmh} <span className="text-xs font-semibold">km/h</span>
                    </p>
                    <p className="text-[11px] text-[var(--cl-ink-2)]">
                      Gusts {snapshot.wind_gusts_kmh} km/h
                    </p>
                  </div>

                  <div className="neu-inset p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--cl-ink-2)]">
                      <Droplets className="h-3.5 w-3.5 text-blue-500" />
                      Humidity &amp; Rain
                    </div>
                    <p className="mt-1 font-display text-lg font-bold text-[var(--cl-ink)]">
                      {snapshot.humidity}%
                    </p>
                    <p className="text-[11px] text-[var(--cl-ink-2)]">
                      Precip {snapshot.precipitation_mm} mm
                    </p>
                  </div>

                  <div className="neu-inset p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--cl-ink-2)]">
                      <Sun className="h-3.5 w-3.5 text-amber-500" />
                      Climate &amp; UV
                    </div>
                    <p className="mt-1 font-display text-sm font-bold text-[var(--cl-ink)]">
                      {snapshot.weather_label}
                    </p>
                    <p className="text-[11px] text-[var(--cl-ink-2)]">
                      Max UV: {snapshot.uv_index_max ?? 'N/A'}
                    </p>
                  </div>

                  <div className="neu-inset p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--cl-ink-2)]">
                      <CloudRain className="h-3.5 w-3.5 text-indigo-500" />
                      Pollutants (µg/m³)
                    </div>
                    <p className="mt-1 text-xs font-bold text-[var(--cl-ink)]">
                      PM2.5: {snapshot.pm25 ?? 'N/A'} · PM10: {snapshot.pm10 ?? 'N/A'}
                    </p>
                    <p className="text-[11px] text-[var(--cl-ink-2)]">
                      O₃: {snapshot.ozone ?? 'N/A'} · NO₂: {snapshot.no2 ?? 'N/A'}
                    </p>
                  </div>
                </div>

                {/* Expected Climate (Next 12 Hours + Today/Tomorrow Summary) */}
                <div className="neu-inset p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-[var(--cl-ink)]">
                      Expected Climate (Next 12 Hours &amp; Tomorrow)
                    </h3>
                    <span className="text-[11px] font-semibold text-[var(--cl-ink-2)]">
                      Today: {snapshot.today_min_c ?? '--'}° / {snapshot.today_max_c ?? '--'}° ·
                      Tomorrow: {snapshot.tomorrow_min_c ?? '--'}° / {snapshot.tomorrow_max_c ?? '--'}° ({snapshot.tomorrow_label})
                    </span>
                  </div>

                  <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                    {snapshot.hourly_forecast.map((h) => (
                      <div
                        key={h.time}
                        className="min-w-[92px] shrink-0 rounded-xl border border-[var(--cl-line)] bg-[var(--cl-card)] p-2.5 text-center"
                      >
                        <p className="font-mono text-[10px] font-bold text-[var(--cl-ink-2)]">
                          {formatHour(h.time)}
                        </p>
                        <p className="mt-1 font-display text-sm font-bold text-[var(--cl-ink)]">
                          {h.temp_c}°C
                        </p>
                        <p className="text-[10px] text-[var(--cl-ink-2)]">{h.weather_label}</p>
                        <p className="mt-1 text-[10px] font-semibold text-sky-600">
                          {h.precip_prob}% · {h.wind_kmh}km/h
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Severe Heat & Cold Thresholds + Vibration Trigger */}
                <div className="neu-inset space-y-3 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-[var(--cl-ink)]">
                      Severe Heat &amp; Cold Phone Vibration Limits
                    </h3>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--cl-leaf-strong)]">
                      <Vibrate className="h-3.5 w-3.5" />
                      Auto-Vibrate Active
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="flex items-center justify-between rounded-xl border border-[var(--cl-line)] bg-[var(--cl-card)] px-3 py-2">
                      <div>
                        <p className="text-xs font-bold text-[var(--cl-ink)]">Severe Heat Limit</p>
                        <p className="text-[11px] text-[var(--cl-ink-2)]">Vibrates at ≥ {heatLimit}°C</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onChangeHeatLimit(Math.max(30, heatLimit - 1))}
                          className="clay-btn h-7 w-7 cursor-pointer text-xs font-bold"
                        >
                          -
                        </button>
                        <span className="w-9 text-center font-mono text-xs font-bold">
                          {heatLimit}°
                        </span>
                        <button
                          type="button"
                          onClick={() => onChangeHeatLimit(Math.min(52, heatLimit + 1))}
                          className="clay-btn h-7 w-7 cursor-pointer text-xs font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-[var(--cl-line)] bg-[var(--cl-card)] px-3 py-2">
                      <div>
                        <p className="text-xs font-bold text-[var(--cl-ink)]">Severe Cold Limit</p>
                        <p className="text-[11px] text-[var(--cl-ink-2)]">Vibrates at ≤ {coldLimit}°C</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onChangeColdLimit(Math.max(-15, coldLimit - 1))}
                          className="clay-btn h-7 w-7 cursor-pointer text-xs font-bold"
                        >
                          -
                        </button>
                        <span className="w-9 text-center font-mono text-xs font-bold">
                          {coldLimit}°
                        </span>
                        <button
                          type="button"
                          onClick={() => onChangeColdLimit(Math.min(20, coldLimit + 1))}
                          className="clay-btn h-7 w-7 cursor-pointer text-xs font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onTestVibration('heat')}
                      className="clay-btn inline-flex min-h-[36px] flex-1 cursor-pointer items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold text-orange-600"
                    >
                      <Flame className="h-3.5 w-3.5" />
                      Test Heat Vibration
                    </button>
                    <button
                      type="button"
                      onClick={() => onTestVibration('cold')}
                      className="clay-btn inline-flex min-h-[36px] flex-1 cursor-pointer items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold text-sky-600"
                    >
                      <Snowflake className="h-3.5 w-3.5" />
                      Test Cold Vibration
                    </button>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {logs.length === 0 ? (
              <div className="neu-inset p-6 text-center text-xs font-semibold text-[var(--cl-ink-2)]">
                No logged climate entries yet. Tap Refresh to log a live reading.
              </div>
            ) : (
              logs.map((entry) => (
                <div
                  key={entry.id}
                  className="neu-inset flex flex-wrap items-center justify-between gap-2 p-3"
                >
                  <div>
                    <p className="text-xs font-bold text-[var(--cl-ink)]">
                      {entry.city} · {entry.temperature_c}°C (Feels {entry.apparent_temp_c}°C) · AQI{' '}
                      {entry.aqi}
                    </p>
                    <p className="text-[11px] text-[var(--cl-ink-2)]">
                      {entry.weather_label} · Wind {entry.wind_speed_kmh} km/h · Humidity{' '}
                      {entry.humidity}%
                    </p>
                    {entry.alert_reason && (
                      <p className="mt-0.5 text-[11px] font-medium text-[var(--cl-ink-2)]">
                        {entry.alert_reason}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${
                        entry.alert_level.startsWith('severe')
                          ? 'border-red-500/40 bg-red-500/15 text-red-700'
                          : entry.alert_level === 'caution'
                            ? 'border-amber-500/40 bg-amber-500/15 text-amber-700'
                            : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700'
                      }`}
                    >
                      {entry.alert_level.replace('_', ' ')}
                    </span>
                    <p className="mt-1 flex items-center justify-end gap-1 text-[10px] text-[var(--cl-ink-2)]">
                      <Clock className="h-3 w-3" />
                      {new Date(entry.logged_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
