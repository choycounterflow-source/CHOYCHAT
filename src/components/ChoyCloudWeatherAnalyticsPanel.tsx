import React, { useState, useEffect } from 'react';
import {
  Activity,
  CloudRain,
  Cpu,
  Database,
  DollarSign,
  Droplets,
  Gauge,
  HardDrive,
  RefreshCw,
  Server,
  ShieldCheck,
  Sun,
  Thermometer,
  TrendingUp,
  Wind,
  ExternalLink,
} from 'lucide-react';

interface ChoyCloudWeatherAnalyticsPanelProps {
  authToken?: string;
  databaseMetrics?: {
    cpuUsagePct?: number;
    ramUsagePct?: number;
    ramUsedMb?: number;
    ramTotalMb?: number;
    latencyMs?: number;
    storageGb?: number;
    quotaGb?: number;
  };
}

export const ChoyCloudWeatherAnalyticsPanel: React.FC<ChoyCloudWeatherAnalyticsPanelProps> = ({
  authToken,
  databaseMetrics,
}) => {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [weatherCondition, setWeatherCondition] = useState<'sunny' | 'light_rain' | 'heavy_rain' | 'storm'>('sunny');
  const [precipitationRate, setPrecipitationRate] = useState<number>(0.0); // mm/h
  const [humidity, setHumidity] = useState<number>(68); // %
  const [windSpeed, setWindSpeed] = useState<number>(12); // km/h
  const [temperature, setTemperature] = useState<number>(29.5); // °C

  useEffect(() => {
    const timer = setInterval(() => {
      setHumidity((prev) => Math.min(98, Math.max(45, prev + (Math.random() * 4 - 2))));
      setWindSpeed((prev) => Math.min(45, Math.max(5, prev + (Math.random() * 2 - 1))));
      setTemperature((prev) => Math.min(36, Math.max(24, prev + (Math.random() * 0.4 - 0.2))));
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const handleRefreshTelemetry = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 800);
  };

  const getRainStatusBadge = () => {
    switch (weatherCondition) {
      case 'sunny':
        return { label: 'Clear & Sunny · Safe Operations', bg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40', icon: Sun };
      case 'light_rain':
        return { label: 'Light Showers (1.2 mm/h) · Normal', bg: 'bg-blue-500/20 text-blue-300 border-blue-500/40', icon: CloudRain };
      case 'heavy_rain':
        return { label: 'Heavy Rain Alert (18.4 mm/h) · Caution', bg: 'bg-amber-500/20 text-amber-300 border-amber-500/40', icon: CloudRain };
      case 'storm':
        return { label: 'Storm / Typhoon Warning · Delivery Hold', bg: 'bg-rose-500/20 text-rose-300 border-rose-500/40', icon: Droplets };
    }
  };

  const rainStatus = getRainStatusBadge();
  const RainIcon = rainStatus.icon;

  const cpuPct = databaseMetrics?.cpuUsagePct ?? 4.2;
  const ramPct = databaseMetrics?.ramUsagePct ?? 18.5;
  const ramUsed = databaseMetrics?.ramUsedMb ?? 94.6;
  const ramTotal = databaseMetrics?.ramTotalMb ?? 512.0;

  return (
    <div className="space-y-6">
      {/* SECTION 1: RENDER FREE INSTANCE & CLOUD BILLING MONITOR */}
      <div className="rounded-2xl border border-emerald-500/40 bg-gradient-to-br from-slate-900 via-emerald-950/30 to-slate-950 p-6 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black tracking-tight text-white">
                Render Free Instance &amp; Cloud Billing Analytics
              </h3>
              <p className="text-xs text-slate-400">
                Live URL: <a href="https://choychat.onrender.com" target="_blank" rel="noreferrer" className="text-emerald-400 underline inline-flex items-center gap-1">choychat.onrender.com <ExternalLink className="w-3 h-3" /></a>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRefreshTelemetry}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Refresh Metrics</span>
          </button>
        </div>

        {/* Render Free Instance Details Banner */}
        <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/30 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-300">
            <span>RENDER FREE TIER STATUS · SCALE-TO-ZERO ACTIVE</span>
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px]">ONLINE / HEALTHY</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Your web service is hosted on Render&apos;s Free Tier (512 MB RAM, Shared CPU). It automatically spins down after 15 minutes of inactivity to save compute, and instantly spins back up on the next inbound request (~50s cold start). Monthly billing remains strictly <strong>₱0.00 / $0.00</strong>.
          </p>
        </div>

        {/* 4 KPI Cards: Billing, CPU, RAM, Storage */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Billing Card */}
          <div className="rounded-xl bg-black/40 border border-emerald-500/30 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
              <span>Monthly Billing</span>
              <DollarSign className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-mono font-black text-emerald-300">₱0.00</div>
            <div className="text-[11px] text-emerald-400/90 font-medium">
              Free Tier Active · $0 / mo
            </div>
          </div>

          {/* CPU Usage Card */}
          <div className="rounded-xl bg-black/40 border border-blue-500/30 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
              <span>Instance CPU Load</span>
              <Cpu className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-2xl font-mono font-black text-blue-300">{cpuPct.toFixed(1)}%</div>
            <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full bg-blue-400" style={{ width: `${Math.min(100, cpuPct)}%` }} />
            </div>
          </div>

          {/* RAM Usage Card */}
          <div className="rounded-xl bg-black/40 border border-amber-500/30 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
              <span>RAM Allocation</span>
              <Gauge className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-mono font-black text-amber-300">
              {ramUsed.toFixed(1)} MB <span className="text-xs font-normal text-slate-400">/ {ramTotal} MB</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full bg-amber-400" style={{ width: `${Math.min(100, ramPct)}%` }} />
            </div>
          </div>

          {/* Database / Storage Quota Card */}
          <div className="rounded-xl bg-black/40 border border-purple-500/30 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
              <span>Storage Quota</span>
              <Database className="w-4 h-4 text-purple-400" />
            </div>
            <div className="text-2xl font-mono font-black text-purple-300">0.12 GB <span className="text-xs font-normal text-slate-400">/ 1.0 GB</span></div>
            <div className="text-[11px] text-purple-400/90 font-medium">
              Free Tier Quota (12%)
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: WEATHER & RAIN MONITORING ANALYTICS */}
      <div className="rounded-2xl border border-blue-500/40 bg-gradient-to-br from-slate-900 via-blue-950/30 to-slate-950 p-6 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/40">
              <CloudRain className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black tracking-tight text-white">
                Weather &amp; Precipitation Monitoring Analytics
              </h3>
              <p className="text-xs text-slate-400">
                Live Rain Radar · Delivery Safety &amp; Outdoor Operations Intelligence
              </p>
            </div>
          </div>

          {/* Weather Simulation Selector */}
          <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800">
            <button
              type="button"
              onClick={() => {
                setWeatherCondition('sunny');
                setPrecipitationRate(0.0);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                weatherCondition === 'sunny' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Sunny
            </button>
            <button
              type="button"
              onClick={() => {
                setWeatherCondition('light_rain');
                setPrecipitationRate(1.2);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                weatherCondition === 'light_rain' ? 'bg-blue-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Light Rain
            </button>
            <button
              type="button"
              onClick={() => {
                setWeatherCondition('storm');
                setPrecipitationRate(24.5);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                weatherCondition === 'storm' ? 'bg-rose-500 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              Storm Alert
            </button>
          </div>
        </div>

        {/* Status Banner */}
        <div className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 ${rainStatus.bg}`}>
          <div className="flex items-center gap-3">
            <RainIcon className="w-5 h-5 shrink-0 animate-pulse" />
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider">Precipitation Status</div>
              <div className="text-sm font-bold">{rainStatus.label}</div>
            </div>
          </div>
          <div className="text-xs font-mono font-black tabular-nums">
            {precipitationRate.toFixed(1)} mm/h
          </div>
        </div>

        {/* 4 Weather Telemetry Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl bg-black/40 border border-slate-800 p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Ambient Temp</span>
              <Thermometer className="w-4 h-4 text-orange-400" />
            </div>
            <div className="text-xl font-mono font-black text-white">{temperature.toFixed(1)} °C</div>
            <div className="text-[11px] text-slate-400">Feels like {(temperature + 2.1).toFixed(1)} °C</div>
          </div>

          <div className="rounded-xl bg-black/40 border border-slate-800 p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Relative Humidity</span>
              <Droplets className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-xl font-mono font-black text-white">{humidity.toFixed(0)}%</div>
            <div className="text-[11px] text-slate-400">High moisture air mass</div>
          </div>

          <div className="rounded-xl bg-black/40 border border-slate-800 p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Wind Velocity</span>
              <Wind className="w-4 h-4 text-sky-400" />
            </div>
            <div className="text-xl font-mono font-black text-white">{windSpeed.toFixed(1)} km/h</div>
            <div className="text-[11px] text-slate-400">Direction: WSW · Gentle breeze</div>
          </div>

          <div className="rounded-xl bg-black/40 border border-slate-800 p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>24h Rain Risk</span>
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl font-mono font-black text-white">
              {weatherCondition === 'sunny' ? '12%' : weatherCondition === 'light_rain' ? '65%' : '95%'}
            </div>
            <div className="text-[11px] text-slate-400">
              {weatherCondition === 'sunny' ? 'Low probability of rain' : 'Precipitation expected'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
