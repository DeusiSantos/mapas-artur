import { jsx, jsxs, Fragment } from "react/jsx-runtime";
import { Link, useNavigate, useSearchParams, Routes, Route, Navigate } from "react-router-dom";
import { createContext, useMemo, useContext, useState, useEffect, useRef } from "react";
import { Wind, Thermometer, Sun, Droplets, CloudRain, CheckCircle2, Info, AlertTriangle, AlertOctagon, RefreshCw, Loader2, CloudMoon, Moon, CloudLightning, CloudRainWind, CloudDrizzle, CloudFog, Cloud, CloudSun, Maximize2, ShieldCheck, Map as Map$1, Search, ArrowDownUp, History, Clock, CalendarDays, MapPin, BarChart3, ListChecks } from "lucide-react";
import { useQuery, QueryClient } from "@tanstack/react-query";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, parseISO } from "date-fns";
import { pt } from "date-fns/locale";
import L from "leaflet";
import { ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Bar, AreaChart, ReferenceLine, Area, Cell, LineChart, Legend, Line } from "recharts";
const DEFAULT_CONFIG = {
  basePath: "/clima",
  forecastUrl: "https://api.open-meteo.com/v1/forecast",
  floodUrl: "https://flood-api.open-meteo.com/v1/flood"
};
const ConfigContext = createContext(DEFAULT_CONFIG);
const useClimaConfig = () => useContext(ConfigContext);
function ClimaProvider({ children, basePath, forecastUrl, floodUrl, apiKey }) {
  const parent = useClimaConfig();
  const value = useMemo(
    () => ({
      basePath: (basePath ?? parent.basePath).replace(/\/+$/, ""),
      forecastUrl: forecastUrl ?? parent.forecastUrl,
      floodUrl: floodUrl ?? parent.floodUrl,
      apiKey: apiKey ?? parent.apiKey
    }),
    [parent, basePath, forecastUrl, floodUrl, apiKey]
  );
  return /* @__PURE__ */ jsx(ConfigContext.Provider, { value, children });
}
function useClimaPaths() {
  const { basePath } = useClimaConfig();
  return {
    room: basePath || "/",
    alerts: `${basePath}/alertas`,
    province: (name) => `${basePath}/provincia${name ? `?p=${encodeURIComponent(name)}` : ""}`
  };
}
const PROVINCE_COORDS = {
  "Bengo": [-8.83, 13.83],
  "Benguela": [-12.58, 13.4],
  "Bié": [-12.58, 17.67],
  "Cabinda": [-5.55, 12.19],
  "Cuando Cubango": [-16.17, 18.67],
  "Cuanza Norte": [-9.25, 15.17],
  "Cuanza Sul": [-10.92, 15.17],
  "Cunene": [-16.5, 16],
  "Huambo": [-12.78, 15.73],
  "Huíla": [-14.92, 14.92],
  "Luanda": [-8.84, 13.23],
  "Lunda Norte": [-8.42, 19.17],
  "Lunda Sul": [-10.33, 20],
  "Malanje": [-9.53, 16.33],
  "Moxico": [-13.42, 21.42],
  "Namibe": [-15.2, 12],
  "Uíge": [-7.62, 15.08],
  "Zaire": [-6.5, 13]
};
const WEATHER_THRESHOLDS = {
  /** Nível "leve" (atenção) */
  rainMinor: 20,
  heatMinor: 35,
  windMinor: 45,
  floodMinorRatio: 1.25,
  dryPastMinor: 20,
  dryNextMinor: 20,
  /** Precipitação diária (mm) */
  rainWarning: 50,
  rainCritical: 100,
  /** Temperatura máxima (°C) */
  heatWarning: 38,
  heatCritical: 42,
  /** Rajadas de vento (km/h) */
  windWarning: 60,
  windCritical: 90,
  /** Razão pico/caudal actual do rio */
  floodWarningRatio: 1.5,
  floodCriticalRatio: 2.5,
  /** Caudal de pico mínimo (m³/s): evita alertas em rios minúsculos onde a razão é enganadora */
  floodMinPeak: 50,
  /** Veranico: precipitação acumulada (mm) nos últimos 14 dias e nos próximos 7 */
  dryPastWarning: 10,
  dryNextWarning: 10,
  dryPastCritical: 2,
  dryNextCritical: 5
};
const ARID_PROVINCES = /* @__PURE__ */ new Set(["Namibe"]);
function isRainySeason(month) {
  return month >= 10 || month <= 3;
}
function peak(values, from) {
  if (!values) return null;
  let best = null;
  for (let i = from; i < values.length; i++) {
    const v = values[i];
    if (v == null || Number.isNaN(v)) continue;
    if (!best || v > best.value) best = { value: v, index: i };
  }
  return best;
}
function sum(values, from, to) {
  if (!values) return null;
  let total = 0;
  let count = 0;
  for (let i = Math.max(from, 0); i < Math.min(to, values.length); i++) {
    const v = values[i];
    if (v == null || Number.isNaN(v)) continue;
    total += v;
    count++;
  }
  return count === 0 ? null : total;
}
const fmt = (n) => Math.round(n).toString();
const fmt1 = (n) => (Math.round(n * 10) / 10).toString().replace(".", ",");
function levelFor(value, minor, warning, critical) {
  if (value >= critical) return "critical";
  if (value >= warning) return "warning";
  if (value >= minor) return "minor";
  return null;
}
function evaluateForecast(province, daily, pastDays, month) {
  const t = WEATHER_THRESHOLDS;
  const alerts = [];
  const rain = peak(daily.precipitation_sum, pastDays);
  const rainLevel = rain && levelFor(rain.value, t.rainMinor, t.rainWarning, t.rainCritical);
  if (rain && rainLevel) {
    alerts.push({
      id: `${province}-heavy_rain`,
      kind: "heavy_rain",
      severity: rainLevel,
      province,
      title: {
        minor: "Chuva moderada prevista",
        warning: "Chuva intensa prevista",
        critical: "Chuva muito intensa prevista"
      }[rainLevel],
      detail: `${fmt(rain.value)} mm em 24 h`,
      date: daily.time[rain.index]
    });
  }
  const heat = peak(daily.temperature_2m_max, pastDays);
  const heatLevel = heat && levelFor(heat.value, t.heatMinor, t.heatWarning, t.heatCritical);
  if (heat && heatLevel) {
    alerts.push({
      id: `${province}-heat`,
      kind: "heat",
      severity: heatLevel,
      province,
      title: {
        minor: "Tempo quente previsto",
        warning: "Calor intenso previsto",
        critical: "Calor extremo previsto"
      }[heatLevel],
      detail: `Máxima de ${fmt(heat.value)} °C`,
      date: daily.time[heat.index]
    });
  }
  const wind = peak(daily.wind_gusts_10m_max, pastDays);
  const windLevel = wind && levelFor(wind.value, t.windMinor, t.windWarning, t.windCritical);
  if (wind && windLevel) {
    alerts.push({
      id: `${province}-wind`,
      kind: "wind",
      severity: windLevel,
      province,
      title: {
        minor: "Vento moderado previsto",
        warning: "Ventos fortes previstos",
        critical: "Ventos muito fortes previstos"
      }[windLevel],
      detail: `Rajadas até ${fmt(wind.value)} km/h`,
      date: daily.time[wind.index]
    });
  }
  if (isRainySeason(month) && !ARID_PROVINCES.has(province)) {
    const past = sum(daily.precipitation_sum, pastDays - 14, pastDays);
    const next = sum(daily.precipitation_sum, pastDays, pastDays + 7);
    if (past != null && next != null) {
      let level = null;
      if (past < t.dryPastCritical && next < t.dryNextCritical) level = "critical";
      else if (past < t.dryPastWarning && next < t.dryNextWarning) level = "warning";
      else if (past < t.dryPastMinor && next < t.dryNextMinor) level = "minor";
      if (level) {
        alerts.push({
          id: `${province}-dry_spell`,
          kind: "dry_spell",
          severity: level,
          province,
          title: {
            minor: "Pouca chuva em época de chuvas",
            warning: "Veranico em época de chuvas",
            critical: "Seca em época de chuvas"
          }[level],
          detail: `${fmt1(past)} mm nos últimos 14 dias; ${fmt1(next)} mm previstos em 7 dias`
        });
      }
    }
  }
  return alerts;
}
function evaluateFlood(province, daily) {
  const t = WEATHER_THRESHOLDS;
  const series = daily.river_discharge;
  if (!series) return [];
  const baseIdx = series.findIndex((v) => v != null && v > 0);
  if (baseIdx < 0) return [];
  const base = series[baseIdx];
  const top = peak(series, baseIdx);
  if (!top || top.value < t.floodMinPeak) return [];
  const ratio = top.value / base;
  const level = levelFor(ratio, t.floodMinorRatio, t.floodWarningRatio, t.floodCriticalRatio);
  if (!level) return [];
  return [
    {
      id: `${province}-flood_risk`,
      kind: "flood_risk",
      severity: level,
      province,
      title: {
        minor: "Ligeira subida do caudal do rio",
        warning: "Subida do caudal do rio",
        critical: "Risco de cheia: caudal a subir muito"
      }[level],
      detail: `Caudal previsto ×${ratio.toFixed(1)} (${fmt(base)} → ${fmt(top.value)} m³/s)`,
      date: daily.time[top.index]
    }
  ];
}
function sortAlerts(alerts) {
  const rank = { critical: 0, warning: 1, minor: 2 };
  return [...alerts].sort(
    (a, b) => rank[a.severity] - rank[b.severity] || a.province.localeCompare(b.province, "pt")
  );
}
const client = new QueryClient();
const withKey = (url, apiKey) => apiKey ? `${url}&apikey=${encodeURIComponent(apiKey)}` : url;
const PAST_DAYS = 14;
const FORECAST_DAYS = 7;
const REFRESH_MS = 15 * 60 * 1e3;
const asArray = (v) => Array.isArray(v) ? v : [v];
async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
  return res.json();
}
async function fetchOverview(config) {
  const names = Object.keys(PROVINCE_COORDS);
  const lat = names.map((p) => PROVINCE_COORDS[p][0]).join(",");
  const lon = names.map((p) => PROVINCE_COORDS[p][1]).join(",");
  const forecastUrl = `${config.forecastUrl}?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,pressure_msl,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_gusts_10m_max,uv_index_max&past_days=${PAST_DAYS}&forecast_days=${FORECAST_DAYS}&timezone=Africa%2FLuanda`;
  const floodUrl = `${config.floodUrl}?latitude=${lat}&longitude=${lon}&daily=river_discharge&forecast_days=${FORECAST_DAYS}`;
  const [forecastRes, floodRes] = await Promise.allSettled([
    getJson(withKey(forecastUrl, config.apiKey)),
    getJson(withKey(floodUrl, config.apiKey))
  ]);
  if (forecastRes.status === "rejected") throw forecastRes.reason;
  const forecast = asArray(forecastRes.value);
  const flood = floodRes.status === "fulfilled" ? asArray(floodRes.value) : [];
  const month = (/* @__PURE__ */ new Date()).getMonth();
  const provinces = names.map((name, i) => {
    var _a, _b, _c, _d;
    const daily = ((_a = forecast[i]) == null ? void 0 : _a.daily) ?? null;
    const river = ((_b = flood[i]) == null ? void 0 : _b.daily) ?? null;
    const alerts = sortAlerts([
      ...daily ? evaluateForecast(name, daily, PAST_DAYS, month) : [],
      ...river ? evaluateFlood(name, river) : []
    ]);
    return {
      name,
      coords: PROVINCE_COORDS[name],
      current: ((_c = forecast[i]) == null ? void 0 : _c.current) ?? null,
      daily,
      flood: river,
      alerts,
      level: ((_d = alerts[0]) == null ? void 0 : _d.severity) ?? null
    };
  });
  return {
    provinces,
    alerts: sortAlerts(provinces.flatMap((p) => p.alerts)),
    fetchedAt: Date.now(),
    floodUnavailable: floodRes.status === "rejected"
  };
}
function useClimateOverview() {
  const config = useClimaConfig();
  return useQuery({
    queryKey: ["climate", "overview", config.forecastUrl, config.floodUrl, config.apiKey],
    queryFn: () => fetchOverview(config),
    staleTime: REFRESH_MS,
    refetchInterval: REFRESH_MS,
    gcTime: 60 * 60 * 1e3,
    retry: 1,
    refetchOnWindowFocus: false
  }, client);
}
function useProvinceHourly(name) {
  const config = useClimaConfig();
  return useQuery({
    queryKey: ["climate", "hourly", name, config.forecastUrl, config.apiKey],
    queryFn: async () => {
      const [lat, lon] = PROVINCE_COORDS[name];
      const url = `${config.forecastUrl}?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,weather_code,precipitation,precipitation_probability,pressure_msl,wind_speed_10m,relative_humidity_2m,is_day&past_hours=24&forecast_hours=24&timezone=Africa%2FLuanda`;
      const res = await getJson(withKey(url, config.apiKey));
      return res.hourly;
    },
    staleTime: REFRESH_MS,
    refetchInterval: REFRESH_MS,
    retry: 1,
    refetchOnWindowFocus: false
  }, client);
}
function describeWeather(code) {
  if (code == null) return { kind: "cloudy", label: "Sem dados" };
  if (code === 0) return { kind: "clear", label: "Céu limpo" };
  if (code === 1 || code === 2) return { kind: "partly", label: "Parcialmente nublado" };
  if (code === 3) return { kind: "cloudy", label: "Nublado" };
  if (code === 45 || code === 48) return { kind: "fog", label: "Nevoeiro" };
  if (code >= 51 && code <= 57) return { kind: "drizzle", label: "Chuvisco" };
  if (code === 65 || code === 67 || code === 82) return { kind: "heavy_rain", label: "Chuva forte" };
  if (code >= 61 && code <= 66 || code === 80 || code === 81) return { kind: "rain", label: "Chuva" };
  if (code >= 95) return { kind: "storm", label: "Trovoada" };
  return { kind: "cloudy", label: "Nublado" };
}
const toUnit = (celsius, unit) => unit === "C" ? celsius : celsius * 9 / 5 + 32;
function formatTemp(celsius, unit) {
  return celsius == null ? "—" : `${Math.round(toUnit(celsius, unit))}°`;
}
function formatNumber(value, digits = 0) {
  return value == null ? "—" : value.toLocaleString("pt-PT", { maximumFractionDigits: digits });
}
const cn = (...inputs) => twMerge(clsx(inputs));
function Button({ className, variant = "default", size, ...props }) {
  return /* @__PURE__ */ jsx(
    "button",
    {
      type: "button",
      className: cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-md border text-sm font-medium transition-colors disabled:opacity-50",
        size === "sm" ? "h-9 px-3" : "h-10 px-4",
        variant === "outline" ? "border-border bg-background text-foreground hover:bg-muted" : "border-primary bg-primary text-primary-foreground hover:bg-primary/90",
        className
      ),
      ...props
    }
  );
}
function Badge({ className, ...props }) {
  return /* @__PURE__ */ jsx("span", { className: cn("inline-flex items-center rounded-full border border-border px-2.5 py-0.5 text-xs font-semibold", className), ...props });
}
function Skeleton({ className }) {
  return /* @__PURE__ */ jsx("div", { className: cn("animate-pulse rounded-md bg-muted", className) });
}
function Input({ className, ...props }) {
  return /* @__PURE__ */ jsx("input", { className: cn("h-10 w-full rounded-md border border-input bg-background px-3 text-sm", className), ...props });
}
function Select({ className, options, ...props }) {
  return /* @__PURE__ */ jsx("select", { className: cn("h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground", className), ...props, children: options.map((o) => /* @__PURE__ */ jsx("option", { value: o.value, children: o.label }, o.value)) });
}
const Table = ({ className, ...p }) => /* @__PURE__ */ jsx("div", { className: "w-full overflow-auto", children: /* @__PURE__ */ jsx("table", { className: cn("w-full text-sm", className), ...p }) });
const TableHeader = (p) => /* @__PURE__ */ jsx("thead", { ...p });
const TableBody = (p) => /* @__PURE__ */ jsx("tbody", { ...p });
const TableRow = ({ className, ...p }) => /* @__PURE__ */ jsx("tr", { className: cn("border-b border-border last:border-b-0 hover:bg-muted/50", className), ...p });
const TableHead = ({ className, ...p }) => /* @__PURE__ */ jsx("th", { className: cn("h-12 px-4 text-left align-middle font-medium text-muted-foreground", className), ...p });
const TableCell = ({ className, ...p }) => /* @__PURE__ */ jsx("td", { className: cn("p-4 align-middle", className), ...p });
function Tabs({ tabs }) {
  var _a;
  const [active, setActive] = useState((_a = tabs[0]) == null ? void 0 : _a.id);
  const current = tabs.find((t) => t.id === active) ?? tabs[0];
  return /* @__PURE__ */ jsxs("div", { children: [
    /* @__PURE__ */ jsx("div", { role: "tablist", className: "inline-flex h-10 items-center rounded-md bg-muted p-1 text-muted-foreground", children: tabs.map((t) => /* @__PURE__ */ jsxs("button", { type: "button", role: "tab", "aria-selected": t.id === current.id, onClick: () => setActive(t.id), className: cn("inline-flex items-center gap-2 whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium", t.id === current.id && "bg-background text-foreground shadow-sm"), children: [
      t.icon,
      t.label
    ] }, t.id)) }),
    /* @__PURE__ */ jsx("div", { role: "tabpanel", className: "mt-2", children: current.content })
  ] });
}
function KPICard({ title, value, subtitle, icon, accent }) {
  return /* @__PURE__ */ jsxs("div", { className: "ma-card relative overflow-hidden p-6", children: [
    /* @__PURE__ */ jsx("span", { className: cn("absolute left-0 top-0 h-1 w-full", accent) }),
    /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between", children: [
      /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsx("p", { className: "text-sm font-medium text-muted-foreground", children: title }),
        /* @__PURE__ */ jsx("p", { className: "font-display text-3xl font-bold", children: value }),
        subtitle && /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children: subtitle })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "ma-icon h-10 w-10", children: icon })
    ] })
  ] });
}
function PageHeader({ title, subtitle }) {
  return /* @__PURE__ */ jsxs("header", { children: [
    /* @__PURE__ */ jsx("h1", { className: "font-display text-xl font-bold text-foreground", children: title }),
    /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground", children: subtitle })
  ] });
}
const LEVELS = {
  critical: { label: "Crítico", icon: AlertOctagon, color: "hsl(var(--ma-destructive))", iconClass: "text-destructive", badge: "border-destructive/50 bg-destructive/10 text-destructive", row: "border-l-destructive bg-destructive/10" },
  warning: { label: "Aviso", icon: AlertTriangle, color: "hsl(var(--ma-warning))", iconClass: "text-warning", badge: "border-warning/50 bg-warning/10 text-foreground", row: "border-l-warning bg-warning/10" },
  minor: { label: "Leve", icon: Info, color: "hsl(var(--ma-info))", iconClass: "text-info", badge: "border-info/50 bg-info/10 text-info", row: "border-l-info bg-info/10" },
  none: { label: "Normal", icon: CheckCircle2, color: "hsl(var(--ma-success))", iconClass: "text-success", badge: "border-success/50 bg-success/10 text-success", row: "border-l-success bg-success/10" }
};
const LEVEL_RANK = { critical: 0, warning: 1, minor: 2, none: 3 };
const KINDS = {
  heavy_rain: { label: "Chuva", icon: CloudRain, advice: "Verificar drenagem e adiar aplicações e colheitas expostas." },
  flood_risk: { label: "Cheias", icon: Droplets, advice: "Vigiar zonas ribeirinhas; preparar retirada de animais e insumos." },
  dry_spell: { label: "Seca", icon: Sun, advice: "Priorizar rega e cobertura do solo; avaliar o calendário de sementeira." },
  heat: { label: "Calor", icon: Thermometer, advice: "Reforçar água para pessoas e animais; evitar trabalho nas horas de pico." },
  wind: { label: "Vento", icon: Wind, advice: "Fixar coberturas e estufas; suspender pulverizações." }
};
const formatDay = (iso, pattern = "EEEE, d 'de' MMMM") => format(parseISO(iso), pattern, { locale: pt });
const normalizeName = (s) => s.normalize("NFD").replace(new RegExp("\\p{Diacritic}", "gu"), "").trim().toLowerCase();
function Panel({ title, icon, action, children, className, flush }) {
  return /* @__PURE__ */ jsxs("section", { className: cn("ma-card min-w-0 overflow-hidden", className), children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 text-primary", children: [
        icon,
        /* @__PURE__ */ jsx("h3", { className: "font-display font-semibold text-foreground", children: title })
      ] }),
      action
    ] }),
    /* @__PURE__ */ jsx("div", { className: flush ? "" : "p-4", children })
  ] });
}
function LevelBadge({ level }) {
  const l = LEVELS[level ?? "none"];
  const Icon = l.icon;
  return /* @__PURE__ */ jsxs(Badge, { className: cn("gap-1 whitespace-nowrap", l.badge), children: [
    /* @__PURE__ */ jsx(Icon, { className: "h-3 w-3" }),
    l.label
  ] });
}
function AlertList({ alerts, empty, showAdvice, link = true, className }) {
  const paths = useClimaPaths();
  if (alerts.length === 0) return /* @__PURE__ */ jsx("p", { className: "p-6 text-center text-sm text-muted-foreground", children: empty });
  return /* @__PURE__ */ jsx("ul", { className: cn("divide-y divide-border overflow-y-auto", className), children: alerts.map((alert) => {
    const level = LEVELS[alert.severity];
    const Icon = KINDS[alert.kind].icon;
    const body = /* @__PURE__ */ jsxs("div", { className: cn("flex items-start gap-3 border-l-4 p-4", level.row, link && "transition-colors hover:bg-muted/50"), children: [
      /* @__PURE__ */ jsx(Icon, { className: cn("mt-0.5 h-4 w-4 shrink-0", level.iconClass) }),
      /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between gap-2", children: [
          /* @__PURE__ */ jsx("p", { className: "text-sm font-medium text-foreground", children: alert.title }),
          /* @__PURE__ */ jsx(LevelBadge, { level: alert.severity })
        ] }),
        /* @__PURE__ */ jsxs("p", { className: "mt-0.5 text-xs text-muted-foreground", children: [
          alert.province,
          " · ",
          alert.detail
        ] }),
        alert.date && /* @__PURE__ */ jsx("p", { className: "mt-1 text-xs text-muted-foreground first-letter:uppercase", children: formatDay(alert.date) }),
        showAdvice && /* @__PURE__ */ jsxs("p", { className: "mt-1 text-xs text-foreground", children: [
          "Recomendação: ",
          KINDS[alert.kind].advice
        ] })
      ] })
    ] });
    return /* @__PURE__ */ jsx("li", { children: link ? /* @__PURE__ */ jsx(Link, { to: paths.province(alert.province), className: "block", children: body }) : body }, alert.id);
  }) });
}
function UnitToggle({ unit, onChange }) {
  return /* @__PURE__ */ jsx("div", { className: "flex gap-1", role: "group", "aria-label": "Unidade de temperatura", children: ["C", "F"].map((u) => /* @__PURE__ */ jsxs(Button, { type: "button", size: "sm", variant: unit === u ? "default" : "outline", "aria-pressed": unit === u, onClick: () => onChange(u), children: [
    "°",
    u
  ] }, u)) });
}
function RefreshButton({ onClick, busy }) {
  return /* @__PURE__ */ jsxs(Button, { type: "button", variant: "outline", size: "sm", onClick, disabled: busy, children: [
    /* @__PURE__ */ jsx(RefreshCw, { className: cn("mr-2 h-4 w-4", busy && "animate-spin") }),
    "Actualizar"
  ] });
}
function LoadState({ error, onRetry }) {
  if (error) {
    return /* @__PURE__ */ jsxs("div", { className: "ma-card flex flex-col items-center gap-3 p-10 text-center", children: [
      /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground", children: "Não foi possível obter os dados do clima. Verifique a ligação à Internet." }),
      /* @__PURE__ */ jsx(Button, { variant: "outline", size: "sm", onClick: onRetry, children: "Tentar de novo" })
    ] });
  }
  return /* @__PURE__ */ jsxs("div", { className: "space-y-4", children: [
    /* @__PURE__ */ jsxs("p", { className: "flex items-center gap-2 text-sm text-muted-foreground", children: [
      /* @__PURE__ */ jsx(Loader2, { className: "h-4 w-4 animate-spin" }),
      "A carregar o clima das províncias…"
    ] }),
    /* @__PURE__ */ jsx(Skeleton, { className: "h-28 w-full" }),
    /* @__PURE__ */ jsx(Skeleton, { className: "h-72 w-full" })
  ] });
}
function SourceNote({ floodUnavailable }) {
  return /* @__PURE__ */ jsxs("p", { className: "text-xs text-muted-foreground", children: [
    "Previsão modelada para a capital de cada província, não são medições de estação. Limiares indicativos, a validar com o INAMET; não substitui avisos oficiais.",
    floodUnavailable && " Previsão de caudais indisponível.",
    " Dados:",
    " ",
    /* @__PURE__ */ jsx("a", { href: "https://open-meteo.com/", target: "_blank", rel: "noopener noreferrer", className: "underline", children: "Open-Meteo.com" }),
    " (CC BY 4.0)."
  ] });
}
const UNIT_KEY = "mapas-artur:unidade";
function useTempUnit() {
  const [unit, setUnit] = useState(() => {
    try {
      return localStorage.getItem(UNIT_KEY) === "F" ? "F" : "C";
    } catch {
      return "C";
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(UNIT_KEY, unit);
    } catch {
    }
  }, [unit]);
  return [unit, setUnit];
}
const DAY = {
  clear: [Sun, "text-accent"],
  partly: [CloudSun, "text-accent"],
  cloudy: [Cloud, "text-muted-foreground"],
  fog: [CloudFog, "text-muted-foreground"],
  drizzle: [CloudDrizzle, "text-info"],
  rain: [CloudRain, "text-info"],
  heavy_rain: [CloudRainWind, "text-info"],
  storm: [CloudLightning, "text-primary"]
};
const NIGHT = {
  clear: [Moon, "text-muted-foreground"],
  partly: [CloudMoon, "text-muted-foreground"]
};
function WeatherIcon({ code, isDay = true, className }) {
  const { kind, label } = describeWeather(code);
  const [Icon, tone] = !isDay && NIGHT[kind] || DAY[kind];
  return /* @__PURE__ */ jsx(Icon, { role: "img", "aria-label": label, className: cn("h-6 w-6 shrink-0", tone, className) });
}
const ramp = (limits, colors) => colors.map((color, i) => ({ color, max: limits[i] ?? Infinity }));
const BLUES = ["#d9e0e8", "#cfe8fb", "#9bd0f5", "#5aaee8", "#3b8fd9", "#2f6fbd"];
const ALERT_RANK = { minor: 1, warning: 2, critical: 3 };
const MAP_LAYERS = [
  {
    id: "temperature",
    label: "Temperatura",
    title: "Temperatura actual",
    value: (p) => {
      var _a;
      return ((_a = p.current) == null ? void 0 : _a.temperature_2m) ?? null;
    },
    classes: ramp([18, 22, 26, 30, 34], ["#5b9bd5", "#9ecbf0", "#a8e6a1", "#f9e27d", "#f6ad49", "#ef6a5a"])
  },
  {
    id: "rain",
    label: "Chuva hoje",
    title: "Chuva acumulada hoje",
    value: (p) => {
      var _a, _b;
      return ((_b = (_a = p.daily) == null ? void 0 : _a.precipitation_sum) == null ? void 0 : _b[PAST_DAYS]) ?? null;
    },
    classes: ramp([1, 5, 10, 20, 50], BLUES)
  },
  {
    id: "probability",
    label: "Prob. de chuva",
    title: "Probabilidade de chuva hoje",
    value: (p) => {
      var _a, _b;
      return ((_b = (_a = p.daily) == null ? void 0 : _a.precipitation_probability_max) == null ? void 0 : _b[PAST_DAYS]) ?? null;
    },
    classes: ramp([20, 40, 60, 80], BLUES.slice(0, 5))
  },
  {
    id: "humidity",
    label: "Humidade",
    title: "Humidade actual",
    value: (p) => {
      var _a;
      return ((_a = p.current) == null ? void 0 : _a.relative_humidity_2m) ?? null;
    },
    classes: ramp([40, 55, 70, 85], ["#fbf1d3", "#dcefc9", "#a9dba4", "#72c083", "#46a06a"])
  },
  {
    id: "wind",
    label: "Vento",
    title: "Rajadas actuais",
    value: (p) => {
      var _a;
      return ((_a = p.current) == null ? void 0 : _a.wind_gusts_10m) ?? null;
    },
    classes: ramp([20, 30, 45, 60], ["#e4e0f7", "#d2c9fb", "#c4b5fd", "#a78bfa", "#8b6ee0"])
  },
  {
    id: "alerts",
    label: "Alertas",
    title: "Nível de alerta (7 dias)",
    value: (p) => p.level ? ALERT_RANK[p.level] : 0,
    classes: ramp([1, 2, 3], ["#a7dfc0", "#8cc4ee", "#f8c35a", "#ee7168"])
  }
];
const NO_DATA_COLOR = "#b6c0cc";
function colorFor(layer, value) {
  if (value == null) return NO_DATA_COLOR;
  return (layer.classes.find((c) => value < c.max) ?? layer.classes[layer.classes.length - 1]).color;
}
const ALERT_LABELS = ["Normal", "Leve", "Aviso", "Crítico"];
function formatLayerValue(layer, value, unit) {
  if (value == null) return "—";
  switch (layer.id) {
    case "temperature":
      return `${Math.round(toUnit(value, unit))}°${unit}`;
    case "rain":
      return `${formatNumber(value, 1)} mm`;
    case "probability":
    case "humidity":
      return `${formatNumber(value)}%`;
    case "wind":
      return `${formatNumber(value)} km/h`;
    case "alerts":
      return ALERT_LABELS[value] ?? "—";
  }
}
function legendFor(layer, unit) {
  if (layer.id === "alerts") return layer.classes.map((c, i) => ({ color: c.color, label: ALERT_LABELS[i] }));
  const show = (v) => layer.id === "temperature" ? Math.round(toUnit(v, unit)) : v;
  const suffix = { temperature: `°${unit}`, rain: " mm", probability: "%", humidity: "%", wind: " km/h", alerts: "" }[layer.id];
  return layer.classes.map((c, i) => {
    const min = i === 0 ? null : layer.classes[i - 1].max;
    let label;
    if (min == null) label = `menos de ${show(c.max)}${suffix}`;
    else if (c.max === Infinity) label = `${show(min)}${suffix} ou mais`;
    else label = `${show(min)} a ${show(c.max)}${suffix}`;
    return { color: c.color, label };
  });
}
const LABEL_POSITIONS = {
  "Bengo": [-8.3, 14.03],
  "Benguela": [-12.93, 13.99],
  "Bié": [-12.32, 17.36],
  "Cabinda": [-5.05, 12.47],
  "Cunene": [-16.5, 15.58],
  "Huambo": [-12.57, 15.75],
  "Huíla": [-14.74, 14.95],
  "Cuando Cubango": [-16.12, 19.52],
  "Cuanza Norte": [-8.95, 15],
  "Cuanza Sul": [-10.83, 15.04],
  "Luanda": [-9.62, 13.79],
  "Lunda Norte": [-8.52, 19.58],
  "Lunda Sul": [-10.17, 20.6],
  "Malanje": [-9.54, 17.05],
  "Moxico": [-12.88, 21.04],
  "Namibe": [-15.49, 12.73],
  "Uíge": [-7.02, 15.47],
  "Zaire": [-6.6, 13.56]
};
function tooltipHtml(p, unit) {
  var _a, _b, _c, _d;
  const c = p.current;
  const rows = [
    ["Temperatura", `${formatTemp(c == null ? void 0 : c.temperature_2m, unit)}${unit}`],
    ["Sensação", `${formatTemp(c == null ? void 0 : c.apparent_temperature, unit)}${unit}`],
    ["Chuva hoje", `${formatNumber((_b = (_a = p.daily) == null ? void 0 : _a.precipitation_sum) == null ? void 0 : _b[PAST_DAYS], 1)} mm`],
    ["Prob. de chuva", `${formatNumber((_d = (_c = p.daily) == null ? void 0 : _c.precipitation_probability_max) == null ? void 0 : _d[PAST_DAYS])}%`],
    ["Humidade", `${formatNumber(c == null ? void 0 : c.relative_humidity_2m)}%`],
    ["Rajadas", `${formatNumber(c == null ? void 0 : c.wind_gusts_10m)} km/h`],
    ["Alerta", LEVELS[p.level ?? "none"].label]
  ];
  return `<strong>${p.name}</strong>${rows.map(([k, v]) => `<div class="wx-tip-row"><span>${k}</span><b>${v}</b></div>`).join("")}`;
}
function NationalMap({ provinces, unit, onSelect }) {
  const container = useRef(null);
  const map = useRef(null);
  const shapes = useRef(null);
  const labels = useRef(null);
  const select = useRef(onSelect);
  select.current = onSelect;
  const [layerId, setLayerId] = useState("temperature");
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const layer = MAP_LAYERS.find((l) => l.id === layerId) ?? MAP_LAYERS[0];
  useEffect(() => {
    const el = container.current;
    if (!el) return;
    let active = true;
    const m = L.map(el, { zoomSnap: 0.1, scrollWheelZoom: false, zoomControl: false, minZoom: 4, maxZoom: 9 });
    L.control.zoom({ position: "bottomleft" }).addTo(m);
    m.setView([-11.2, 17.9], 5.5);
    m.attributionControl.addAttribution('Clima: <a href="https://open-meteo.com/">Open-Meteo.com</a>');
    map.current = m;
    labels.current = L.layerGroup().addTo(m);
    const fit = () => {
      var _a;
      m.invalidateSize();
      const bounds = (_a = shapes.current) == null ? void 0 : _a.getBounds();
      if (bounds == null ? void 0 : bounds.isValid()) m.fitBounds(bounds, { padding: [12, 12] });
    };
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    import("./angolaProvinces-CJ688Nyu.js").then((geo) => {
      if (!active) return;
      shapes.current = L.geoJSON(geo.default, { style: { color: "#ffffff", weight: 2.5, dashArray: "6 5", fillOpacity: 1 } }).addTo(m);
      fit();
      setReady(true);
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
      observer.disconnect();
      m.remove();
      map.current = null;
      shapes.current = null;
    };
  }, []);
  useEffect(() => {
    var _a;
    const group = labels.current;
    if (!group || !ready) return;
    const byName = new Map(provinces.map((p) => [p.name, p]));
    group.clearLayers();
    (_a = shapes.current) == null ? void 0 : _a.eachLayer((shape) => {
      var _a2, _b;
      const path = shape;
      const p = byName.get(((_b = (_a2 = path.feature) == null ? void 0 : _a2.properties) == null ? void 0 : _b.shapeName) ?? "");
      if (!p) return;
      const value = layer.value(p);
      path.setStyle({ fillColor: colorFor(layer, value) });
      path.unbindTooltip().bindTooltip(tooltipHtml(p, unit), { sticky: true, className: "wx-tip" });
      path.off("click").on("click", () => select.current(p.name));
      const position = LABEL_POSITIONS[p.name] ?? p.coords;
      L.marker(position, {
        icon: L.divIcon({ className: "wx-label", iconSize: [0, 0], html: `<div><span>${p.name}</span><strong>${formatLayerValue(layer, value, unit)}</strong></div>` }),
        alt: p.name
      }).bindTooltip(tooltipHtml(p, unit), { className: "wx-tip", direction: "top", offset: [0, -16] }).on("click", () => select.current(p.name)).addTo(group);
    });
  }, [provinces, unit, layer, ready]);
  const legend = /* @__PURE__ */ jsxs("div", { className: "rounded-md border border-border bg-card/95 p-3 text-xs shadow-sm", children: [
    /* @__PURE__ */ jsx("p", { className: "mb-2 font-semibold text-foreground", children: layer.title }),
    /* @__PURE__ */ jsx("ul", { className: "space-y-1", children: legendFor(layer, unit).map((item) => /* @__PURE__ */ jsxs("li", { className: "flex items-center gap-2 text-foreground", children: [
      /* @__PURE__ */ jsx("span", { className: "h-3.5 w-5 shrink-0 rounded-sm border border-black/10", style: { background: item.color } }),
      item.label
    ] }, item.label)) })
  ] });
  return /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
    /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-1", role: "group", "aria-label": "Dado mostrado no mapa", children: MAP_LAYERS.map((l) => /* @__PURE__ */ jsx(Button, { size: "sm", variant: l.id === layerId ? "default" : "outline", "aria-pressed": l.id === layerId, onClick: () => setLayerId(l.id), children: l.label }, l.id)) }),
    /* @__PURE__ */ jsxs("div", { className: "relative", children: [
      /* @__PURE__ */ jsx("div", { ref: container, className: "wx-map relative z-0 h-[26rem] w-full overflow-hidden rounded-md border border-border sm:h-[40rem]", role: "application", "aria-label": `Mapa de Angola: ${layer.title}` }),
      failed && /* @__PURE__ */ jsx("p", { className: "absolute inset-0 flex items-center justify-center text-sm text-muted-foreground", children: "Não foi possível carregar o mapa das províncias." }),
      /* @__PURE__ */ jsx("div", { className: "mt-3 sm:absolute sm:right-3 sm:top-3 sm:mt-0", children: legend })
    ] })
  ] });
}
const GREEN = "var(--ma-chart-green)";
const AMBER = "var(--ma-chart-amber)";
const GRID = "hsl(var(--ma-border))";
const MUTED$1 = "hsl(var(--ma-muted-foreground))";
const axis = { tick: { fill: MUTED$1, fontSize: 11 }, tickLine: false, axisLine: false };
const tooltipStyle = { borderRadius: 8, border: "1px solid hsl(var(--ma-border))", background: "hsl(var(--ma-popover))", color: "hsl(var(--ma-popover-foreground))", fontSize: 12 };
const round1 = (v) => v == null ? null : Math.round(v * 10) / 10;
function ChartCard({ title, note, children }) {
  return /* @__PURE__ */ jsxs(Panel, { title, children: [
    note && /* @__PURE__ */ jsx("p", { className: "mb-2 text-xs text-muted-foreground", children: note }),
    /* @__PURE__ */ jsx("div", { className: "h-56", children: /* @__PURE__ */ jsx(ResponsiveContainer, { width: "100%", height: "100%", children }) })
  ] });
}
function HourlyTempChart({ hourly, unit, nowIndex }) {
  const data = hourly.time.map((t, i) => {
    const v = hourly.temperature_2m[i];
    return { time: `${t.slice(8, 10)}/${t.slice(5, 7)} ${t.slice(11, 13)}h`, temp: v == null ? null : round1(toUnit(v, unit)) };
  });
  return /* @__PURE__ */ jsx(ChartCard, { title: `Temperatura hora a hora (°${unit})`, note: "24 h anteriores e 24 h seguintes", children: /* @__PURE__ */ jsxs(AreaChart, { data, margin: { top: 16, right: 8, left: -16, bottom: 0 }, children: [
    /* @__PURE__ */ jsx(CartesianGrid, { stroke: GRID, vertical: false }),
    /* @__PURE__ */ jsx(XAxis, { dataKey: "time", ...axis, interval: 7, tickFormatter: (v) => v.slice(6) }),
    /* @__PURE__ */ jsx(YAxis, { ...axis, allowDecimals: false, domain: [(min) => Math.floor(min - 1), (max) => Math.ceil(max + 1)] }),
    /* @__PURE__ */ jsx(Tooltip, { contentStyle: tooltipStyle, formatter: (v) => [`${v}°${unit}`, "Temperatura"] }),
    data[nowIndex] && /* @__PURE__ */ jsx(ReferenceLine, { x: data[nowIndex].time, stroke: MUTED$1, strokeDasharray: "4 4", label: { value: "Agora", position: "top", fill: MUTED$1, fontSize: 11 } }),
    /* @__PURE__ */ jsx(Area, { type: "monotone", dataKey: "temp", stroke: AMBER, strokeWidth: 2, fill: AMBER, fillOpacity: 0.12 })
  ] }) });
}
function DailyRainChart({ province }) {
  const daily = province.daily;
  if (!daily) return null;
  const data = daily.time.map((t, i) => {
    var _a;
    return { day: t, rain: round1((_a = daily.precipitation_sum) == null ? void 0 : _a[i]), forecast: i >= PAST_DAYS };
  });
  const max = Math.max(0, ...data.map((d) => d.rain ?? 0));
  return /* @__PURE__ */ jsx(ChartCard, { title: "Chuva diária (mm)", note: "Barras claras: últimos 14 dias · barras escuras: hoje e previsão", children: /* @__PURE__ */ jsxs(BarChart, { data, margin: { top: 16, right: 8, left: -16, bottom: 0 }, barCategoryGap: 2, children: [
    /* @__PURE__ */ jsx(CartesianGrid, { stroke: GRID, vertical: false }),
    /* @__PURE__ */ jsx(XAxis, { dataKey: "day", ...axis, interval: 3, tickFormatter: (v) => formatDay(v, "d/MM") }),
    /* @__PURE__ */ jsx(YAxis, { ...axis }),
    /* @__PURE__ */ jsx(Tooltip, { contentStyle: tooltipStyle, labelFormatter: (v) => formatDay(v), formatter: (v, _n, item) => [`${v} mm`, item.payload.forecast ? "Previsão" : "Passado"] }),
    max >= WEATHER_THRESHOLDS.rainWarning * 0.6 && /* @__PURE__ */ jsx(ReferenceLine, { y: WEATHER_THRESHOLDS.rainWarning, stroke: "hsl(var(--ma-destructive))", strokeDasharray: "4 4", label: { value: "Aviso", fill: MUTED$1, fontSize: 11 } }),
    /* @__PURE__ */ jsx(Bar, { dataKey: "rain", radius: [4, 4, 0, 0], isAnimationActive: false, children: data.map((d) => /* @__PURE__ */ jsx(Cell, { fill: GREEN, fillOpacity: d.forecast ? 1 : 0.4 }, d.day)) })
  ] }) });
}
function DailyTempChart({ province, unit }) {
  const daily = province.daily;
  if (!daily) return null;
  const conv = (v) => v == null ? null : round1(toUnit(v, unit));
  const data = daily.time.map((t, i) => {
    var _a, _b;
    return { day: t, max: conv((_a = daily.temperature_2m_max) == null ? void 0 : _a[i]), min: conv((_b = daily.temperature_2m_min) == null ? void 0 : _b[i]) };
  });
  return /* @__PURE__ */ jsx(ChartCard, { title: `Máximas e mínimas (°${unit})`, note: "Últimos 14 dias e próximos 7", children: /* @__PURE__ */ jsxs(LineChart, { data, margin: { top: 16, right: 20, left: -16, bottom: 0 }, children: [
    /* @__PURE__ */ jsx(CartesianGrid, { stroke: GRID, vertical: false }),
    /* @__PURE__ */ jsx(XAxis, { dataKey: "day", ...axis, interval: 3, tickFormatter: (v) => formatDay(v, "d/MM") }),
    /* @__PURE__ */ jsx(YAxis, { ...axis, allowDecimals: false, domain: [(min) => Math.floor(min - 1), (max) => Math.ceil(max + 1)] }),
    /* @__PURE__ */ jsx(Tooltip, { contentStyle: tooltipStyle, labelFormatter: (v) => formatDay(v) }),
    /* @__PURE__ */ jsx(Legend, { wrapperStyle: { fontSize: 12 }, formatter: (v) => /* @__PURE__ */ jsx("span", { style: { color: MUTED$1 }, children: v }) }),
    data[PAST_DAYS] && /* @__PURE__ */ jsx(ReferenceLine, { x: data[PAST_DAYS].day, stroke: MUTED$1, strokeDasharray: "4 4" }),
    /* @__PURE__ */ jsx(Line, { type: "monotone", dataKey: "max", name: "Máxima", stroke: AMBER, strokeWidth: 2, dot: false }),
    /* @__PURE__ */ jsx(Line, { type: "monotone", dataKey: "min", name: "Mínima", stroke: GREEN, strokeWidth: 2, dot: false })
  ] }) });
}
function RiverChart({ province }) {
  const flood = province.flood;
  const data = (flood == null ? void 0 : flood.time.map((t, i) => {
    var _a;
    return { day: t, flow: round1((_a = flood.river_discharge) == null ? void 0 : _a[i]) };
  })) ?? [];
  if (!data.some((d) => d.flow != null)) {
    return /* @__PURE__ */ jsx(Panel, { title: "Caudal do rio (m³/s)", children: /* @__PURE__ */ jsx("p", { className: "py-16 text-center text-sm text-muted-foreground", children: "Sem previsão de caudal para este local." }) });
  }
  return /* @__PURE__ */ jsx(ChartCard, { title: "Caudal do rio (m³/s)", note: "Rio principal junto à capital, próximos 7 dias", children: /* @__PURE__ */ jsxs(AreaChart, { data, margin: { top: 16, right: 8, left: -8, bottom: 0 }, children: [
    /* @__PURE__ */ jsx(CartesianGrid, { stroke: GRID, vertical: false }),
    /* @__PURE__ */ jsx(XAxis, { dataKey: "day", ...axis, tickFormatter: (v) => formatDay(v, "d/MM") }),
    /* @__PURE__ */ jsx(YAxis, { ...axis }),
    /* @__PURE__ */ jsx(Tooltip, { contentStyle: tooltipStyle, labelFormatter: (v) => formatDay(v), formatter: (v) => [`${v} m³/s`, "Caudal"] }),
    /* @__PURE__ */ jsx(Area, { type: "monotone", dataKey: "flow", stroke: GREEN, strokeWidth: 2, fill: GREEN, fillOpacity: 0.12 })
  ] }) });
}
function NationalRainChart({ provinces, onSelect }) {
  const data = provinces.map((p) => {
    var _a, _b;
    return { name: p.name, rain: Math.round((((_b = (_a = p.daily) == null ? void 0 : _a.precipitation_sum) == null ? void 0 : _b.slice(PAST_DAYS)) ?? []).reduce((a, v) => a + (v ?? 0), 0)) };
  }).sort((a, b) => b.rain - a.rain);
  return /* @__PURE__ */ jsx(Panel, { title: "Chuva prevista nos próximos 7 dias (mm)", children: /* @__PURE__ */ jsx("div", { className: "h-[26rem]", children: /* @__PURE__ */ jsx(ResponsiveContainer, { width: "100%", height: "100%", children: /* @__PURE__ */ jsxs(BarChart, { data, layout: "vertical", margin: { top: 0, right: 24, left: 8, bottom: 0 }, barCategoryGap: 3, children: [
    /* @__PURE__ */ jsx(CartesianGrid, { stroke: GRID, horizontal: false }),
    /* @__PURE__ */ jsx(XAxis, { type: "number", ...axis }),
    /* @__PURE__ */ jsx(YAxis, { type: "category", dataKey: "name", width: 116, interval: 0, ...axis }),
    /* @__PURE__ */ jsx(Tooltip, { contentStyle: tooltipStyle, formatter: (v) => [`${v} mm`, "7 dias"] }),
    /* @__PURE__ */ jsx(Bar, { dataKey: "rain", fill: GREEN, radius: [0, 4, 4, 0], isAnimationActive: false, className: "cursor-pointer", onClick: (d) => onSelect(d.name) })
  ] }) }) }) });
}
function SalaCriticaPage() {
  const { data, isError, isFetching, refetch } = useClimateOverview();
  const [unit, setUnit] = useTempUnit();
  const [search, setSearch] = useState("");
  const room = useRef(null);
  const navigate = useNavigate();
  const paths = useClimaPaths();
  const open = (name) => navigate(paths.province(name));
  const toggleFullscreen = () => {
    var _a, _b;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void ((_b = (_a = room.current) == null ? void 0 : _a.requestFullscreen) == null ? void 0 : _b.call(_a));
  };
  const count = (level) => (data == null ? void 0 : data.alerts.filter((a) => a.severity === level).length) ?? 0;
  const critical = (data == null ? void 0 : data.alerts.filter((a) => a.severity === "critical")) ?? [];
  const provinces = ((data == null ? void 0 : data.provinces) ?? []).filter((p) => normalizeName(p.name).includes(normalizeName(search))).sort((a, b) => LEVEL_RANK[a.level ?? "none"] - LEVEL_RANK[b.level ?? "none"] || a.name.localeCompare(b.name, "pt"));
  return /* @__PURE__ */ jsxs("div", { ref: room, className: "space-y-6 overflow-auto bg-background [&:fullscreen]:p-6", children: [
    /* @__PURE__ */ jsx(PageHeader, { title: "Sala Crítica do Clima", subtitle: "Tempo actual e alertas das províncias de Angola" }),
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
        data && /* @__PURE__ */ jsxs(Badge, { className: "gap-1.5 border-success/50 bg-success/10 text-success", children: [
          /* @__PURE__ */ jsx(CheckCircle2, { className: "h-3.5 w-3.5" }),
          "Actualizado às ",
          new Date(data.fetchedAt).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Luanda" }),
          " (Luanda)"
        ] }),
        isError && data && /* @__PURE__ */ jsxs(Badge, { className: "gap-1.5 border-warning/50 bg-warning/10 text-foreground", children: [
          /* @__PURE__ */ jsx(AlertTriangle, { className: "h-3.5 w-3.5 text-warning" }),
          "A última actualização falhou"
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
        /* @__PURE__ */ jsx(UnitToggle, { unit, onChange: setUnit }),
        /* @__PURE__ */ jsx(RefreshButton, { onClick: () => refetch(), busy: isFetching }),
        /* @__PURE__ */ jsxs(Button, { variant: "outline", size: "sm", onClick: toggleFullscreen, children: [
          /* @__PURE__ */ jsx(Maximize2, { className: "mr-2 h-4 w-4" }),
          "Ecrã inteiro"
        ] })
      ] })
    ] }),
    !data ? /* @__PURE__ */ jsx(LoadState, { error: isError, onRetry: () => refetch() }) : /* @__PURE__ */ jsxs(Fragment, { children: [
      critical.length > 0 && /* @__PURE__ */ jsxs("div", { role: "alert", className: "flex gap-3 rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-destructive", children: [
        /* @__PURE__ */ jsx(AlertOctagon, { className: "h-5 w-5 shrink-0" }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsxs("p", { className: "font-semibold", children: [
            critical.length,
            " ",
            critical.length === 1 ? "alerta crítico" : "alertas críticos"
          ] }),
          /* @__PURE__ */ jsx("p", { className: "flex flex-wrap gap-x-4 text-sm", children: critical.map((a) => /* @__PURE__ */ jsxs(Link, { to: paths.province(a.province), className: "underline-offset-2 hover:underline", children: [
            /* @__PURE__ */ jsx("strong", { children: a.province }),
            ": ",
            a.title
          ] }, a.id)) })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-4", children: [
        /* @__PURE__ */ jsx(KPICard, { title: "Alertas críticos", value: count("critical"), subtitle: "Próximos 7 dias", icon: /* @__PURE__ */ jsx(AlertOctagon, { className: "h-5 w-5" }), accent: "bg-destructive" }),
        /* @__PURE__ */ jsx(KPICard, { title: "Avisos", value: count("warning"), subtitle: "Próximos 7 dias", icon: /* @__PURE__ */ jsx(AlertTriangle, { className: "h-5 w-5" }), accent: "bg-warning" }),
        /* @__PURE__ */ jsx(KPICard, { title: "Alertas leves", value: count("minor"), subtitle: "Em observação", icon: /* @__PURE__ */ jsx(Info, { className: "h-5 w-5" }), accent: "bg-info" }),
        /* @__PURE__ */ jsx(KPICard, { title: "Províncias sem alertas", value: data.provinces.filter((p) => !p.level).length, subtitle: `de ${data.provinces.length} províncias`, icon: /* @__PURE__ */ jsx(ShieldCheck, { className: "h-5 w-5" }), accent: "bg-success" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "grid gap-6 lg:grid-cols-3", children: [
        /* @__PURE__ */ jsx(Panel, { title: "Mapa do clima por província", icon: /* @__PURE__ */ jsx(Map$1, { className: "h-5 w-5" }), className: "lg:col-span-2", children: /* @__PURE__ */ jsx(NationalMap, { provinces: data.provinces, unit, onSelect: open }) }),
        /* @__PURE__ */ jsx(Panel, { title: "Alertas activos", icon: /* @__PURE__ */ jsx(AlertTriangle, { className: "h-5 w-5" }), flush: true, action: /* @__PURE__ */ jsx(Link, { to: paths.alerts, className: "text-sm text-primary hover:underline", children: "Ver todos" }), children: /* @__PURE__ */ jsx(AlertList, { alerts: data.alerts, empty: "Nenhum alerta para os próximos 7 dias.", className: "max-h-[43rem]" }) })
      ] }),
      /* @__PURE__ */ jsx(
        Panel,
        {
          title: "Tempo actual por província",
          icon: /* @__PURE__ */ jsx(Thermometer, { className: "h-5 w-5" }),
          flush: true,
          action: /* @__PURE__ */ jsxs("div", { className: "relative w-full sm:w-64", children: [
            /* @__PURE__ */ jsx(Search, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }),
            /* @__PURE__ */ jsx(Input, { value: search, onChange: (e) => setSearch(e.target.value), placeholder: "Procurar província", "aria-label": "Procurar província", className: "h-9 pl-9" })
          ] }),
          children: /* @__PURE__ */ jsxs(Table, { children: [
            /* @__PURE__ */ jsx(TableHeader, { children: /* @__PURE__ */ jsxs(TableRow, { children: [
              /* @__PURE__ */ jsx(TableHead, { children: "Província" }),
              /* @__PURE__ */ jsx(TableHead, { children: "Tempo" }),
              /* @__PURE__ */ jsx(TableHead, { className: "text-right", children: "Temp." }),
              /* @__PURE__ */ jsx(TableHead, { className: "text-right", children: "Humidade" }),
              /* @__PURE__ */ jsx(TableHead, { className: "text-right", children: "Chuva hoje" }),
              /* @__PURE__ */ jsx(TableHead, { className: "text-right", children: "Rajadas" }),
              /* @__PURE__ */ jsx(TableHead, { children: "Estado" })
            ] }) }),
            /* @__PURE__ */ jsxs(TableBody, { children: [
              provinces.length === 0 && /* @__PURE__ */ jsx(TableRow, { children: /* @__PURE__ */ jsx(TableCell, { colSpan: 7, className: "py-8 text-center text-muted-foreground", children: "Nenhuma província corresponde à pesquisa." }) }),
              provinces.map((p) => {
                var _a, _b, _c, _d, _e, _f, _g, _h;
                return /* @__PURE__ */ jsxs(TableRow, { className: "cursor-pointer", onClick: () => open(p.name), children: [
                  /* @__PURE__ */ jsx(TableCell, { className: "whitespace-nowrap font-medium", children: /* @__PURE__ */ jsx(Link, { to: paths.province(p.name), className: "hover:underline", onClick: (e) => e.stopPropagation(), children: p.name }) }),
                  /* @__PURE__ */ jsx(TableCell, { children: /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-2 whitespace-nowrap text-sm", children: [
                    /* @__PURE__ */ jsx(WeatherIcon, { code: (_a = p.current) == null ? void 0 : _a.weather_code, isDay: ((_b = p.current) == null ? void 0 : _b.is_day) !== 0, className: "h-5 w-5" }),
                    describeWeather((_c = p.current) == null ? void 0 : _c.weather_code).label
                  ] }) }),
                  /* @__PURE__ */ jsx(TableCell, { className: "text-right font-semibold", children: formatTemp((_d = p.current) == null ? void 0 : _d.temperature_2m, unit) }),
                  /* @__PURE__ */ jsxs(TableCell, { className: "text-right", children: [
                    formatNumber((_e = p.current) == null ? void 0 : _e.relative_humidity_2m),
                    " %"
                  ] }),
                  /* @__PURE__ */ jsxs(TableCell, { className: "whitespace-nowrap text-right", children: [
                    formatNumber((_g = (_f = p.daily) == null ? void 0 : _f.precipitation_sum) == null ? void 0 : _g[PAST_DAYS], 1),
                    " mm"
                  ] }),
                  /* @__PURE__ */ jsxs(TableCell, { className: "whitespace-nowrap text-right", children: [
                    formatNumber((_h = p.current) == null ? void 0 : _h.wind_gusts_10m),
                    " km/h"
                  ] }),
                  /* @__PURE__ */ jsx(TableCell, { children: /* @__PURE__ */ jsx(LevelBadge, { level: p.level }) })
                ] }, p.name);
              })
            ] })
          ] })
        }
      ),
      /* @__PURE__ */ jsx(NationalRainChart, { provinces: data.provinces, onSelect: open }),
      /* @__PURE__ */ jsx(SourceNote, { floodUnavailable: data.floodUnavailable })
    ] })
  ] });
}
const MIN_RAIN_MM = 0.1;
const isRainingNow = (precipitation) => (precipitation ?? 0) >= MIN_RAIN_MM;
function rainToday(provinces, limit = 5) {
  const rows = provinces.map((p) => {
    var _a, _b, _c, _d, _e, _f;
    const code = ((_a = p.current) == null ? void 0 : _a.weather_code) ?? null;
    const now = ((_b = p.current) == null ? void 0 : _b.precipitation) ?? 0;
    return {
      name: p.name,
      code,
      now,
      probability: ((_d = (_c = p.daily) == null ? void 0 : _c.precipitation_probability_max) == null ? void 0 : _d[PAST_DAYS]) ?? null,
      total: ((_f = (_e = p.daily) == null ? void 0 : _e.precipitation_sum) == null ? void 0 : _f[PAST_DAYS]) ?? null,
      // Só com precipitação: o código do céu pode indicar chuvisco com 0 mm.
      isRaining: isRainingNow(now)
    };
  });
  const byChance = (a, b) => (b.probability ?? 0) - (a.probability ?? 0) || (b.total ?? 0) - (a.total ?? 0);
  return {
    raining: rows.filter((r) => r.isRaining).sort((a, b) => b.now - a.now || byChance(a, b)),
    likely: rows.filter((r) => !r.isRaining && (r.probability ?? 0) > 0).sort(byChance).slice(0, limit)
  };
}
function HourStrip({
  hourly,
  indexes,
  nowIndex,
  unit,
  label,
  anchor
}) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollLeft = anchor === "end" ? el.scrollWidth : 0;
  }, [hourly, anchor]);
  return /* @__PURE__ */ jsx("div", { ref, className: "flex overflow-x-auto", tabIndex: 0, "aria-label": label, children: indexes.map((i) => {
    const now = i === nowIndex;
    return /* @__PURE__ */ jsxs("div", { className: cn("flex min-w-[5.5rem] flex-1 flex-col items-center gap-1.5 border-r border-border px-2 py-3 last:border-r-0", now && "bg-primary/5"), children: [
      /* @__PURE__ */ jsx("span", { className: cn("text-xs text-muted-foreground", now && "font-semibold text-primary"), children: now ? "Agora" : `${hourly.time[i].slice(11, 13)}h` }),
      /* @__PURE__ */ jsx(WeatherIcon, { code: hourly.weather_code[i], isDay: hourly.is_day[i] !== 0 }),
      /* @__PURE__ */ jsx("span", { className: "font-display text-xl font-bold text-foreground", children: formatTemp(hourly.temperature_2m[i], unit) }),
      /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-1 whitespace-nowrap text-[11px] text-muted-foreground", children: [
        /* @__PURE__ */ jsx(CloudRain, { className: "h-3 w-3" }),
        formatNumber(hourly.precipitation[i], 1),
        " mm"
      ] }),
      /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-1 whitespace-nowrap text-[11px] text-muted-foreground", children: [
        /* @__PURE__ */ jsx(ArrowDownUp, { className: "h-3 w-3" }),
        formatNumber(hourly.pressure_msl[i]),
        " hPa"
      ] })
    ] }, hourly.time[i]);
  }) });
}
const NAMES = Object.keys(PROVINCE_COORDS);
const DEFAULT = "Luanda";
function CurrentPanel({ province, unit, className }) {
  var _a, _b, _c;
  const c = province.current;
  const d = province.daily;
  const stats = [
    { icon: Thermometer, label: "Sensação", value: `${formatTemp(c == null ? void 0 : c.apparent_temperature, unit)}${unit}` },
    { icon: Droplets, label: "Humidade", value: `${formatNumber(c == null ? void 0 : c.relative_humidity_2m)} %` },
    { icon: CloudRain, label: "Chuva agora", value: `${formatNumber(c == null ? void 0 : c.precipitation, 1)} mm` },
    { icon: Wind, label: "Vento / rajadas", value: `${formatNumber(c == null ? void 0 : c.wind_speed_10m)} / ${formatNumber(c == null ? void 0 : c.wind_gusts_10m)} km/h` },
    { icon: ArrowDownUp, label: "Pressão", value: `${formatNumber(c == null ? void 0 : c.pressure_msl)} hPa` },
    { icon: Sun, label: "Índice UV máx.", value: formatNumber((_a = d == null ? void 0 : d.uv_index_max) == null ? void 0 : _a[PAST_DAYS], 1) }
  ];
  return /* @__PURE__ */ jsxs(Panel, { title: `Tempo actual em ${province.name}`, icon: /* @__PURE__ */ jsx(MapPin, { className: "h-5 w-5" }), action: /* @__PURE__ */ jsx(LevelBadge, { level: province.level }), className: cn(className, isRainingNow(c == null ? void 0 : c.precipitation) && "rain-bg"), children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-4", children: [
      /* @__PURE__ */ jsx(WeatherIcon, { code: c == null ? void 0 : c.weather_code, isDay: (c == null ? void 0 : c.is_day) !== 0, className: "h-14 w-14" }),
      /* @__PURE__ */ jsx("p", { className: "font-display text-5xl font-bold text-foreground", children: formatTemp(c == null ? void 0 : c.temperature_2m, unit) }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("p", { className: "font-medium text-foreground", children: describeWeather(c == null ? void 0 : c.weather_code).label }),
        /* @__PURE__ */ jsxs("p", { className: "text-sm text-muted-foreground", children: [
          "Máx. ",
          formatTemp((_b = d == null ? void 0 : d.temperature_2m_max) == null ? void 0 : _b[PAST_DAYS], unit),
          " · Mín. ",
          formatTemp((_c = d == null ? void 0 : d.temperature_2m_min) == null ? void 0 : _c[PAST_DAYS], unit)
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsx("dl", { className: "mt-5 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-border pt-4 sm:grid-cols-3", children: stats.map((s) => /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
      /* @__PURE__ */ jsx("span", { className: "ma-icon h-9 w-9 shrink-0", children: /* @__PURE__ */ jsx(s.icon, { className: "h-4 w-4" }) }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("dt", { className: "text-xs text-muted-foreground", children: s.label }),
        /* @__PURE__ */ jsx("dd", { className: "text-sm font-semibold text-foreground", children: s.value })
      ] })
    ] }, s.label)) })
  ] });
}
function WeekForecast({ province, unit }) {
  const d = province.daily;
  if (!d) return null;
  return /* @__PURE__ */ jsx(Panel, { title: "Previsão para 7 dias", icon: /* @__PURE__ */ jsx(CalendarDays, { className: "h-5 w-5" }), flush: true, children: /* @__PURE__ */ jsxs(Table, { children: [
    /* @__PURE__ */ jsx(TableHeader, { children: /* @__PURE__ */ jsxs(TableRow, { children: [
      /* @__PURE__ */ jsx(TableHead, { children: "Dia" }),
      /* @__PURE__ */ jsx(TableHead, { children: "Tempo" }),
      /* @__PURE__ */ jsx(TableHead, { className: "text-right", children: "Mín." }),
      /* @__PURE__ */ jsx(TableHead, { className: "text-right", children: "Máx." }),
      /* @__PURE__ */ jsx(TableHead, { className: "text-right", children: "Chuva" }),
      /* @__PURE__ */ jsx(TableHead, { className: "text-right", children: "Probab." }),
      /* @__PURE__ */ jsx(TableHead, { className: "text-right", children: "Rajadas" })
    ] }) }),
    /* @__PURE__ */ jsx(TableBody, { children: d.time.slice(PAST_DAYS).map((t, n) => {
      var _a, _b, _c, _d, _e, _f, _g;
      const i = n + PAST_DAYS;
      return /* @__PURE__ */ jsxs(TableRow, { children: [
        /* @__PURE__ */ jsx(TableCell, { className: "whitespace-nowrap font-medium", children: /* @__PURE__ */ jsx("span", { className: "block first-letter:uppercase", children: n === 0 ? "Hoje" : formatDay(t, "EEEE, d/MM") }) }),
        /* @__PURE__ */ jsx(TableCell, { children: /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-2 whitespace-nowrap", children: [
          /* @__PURE__ */ jsx(WeatherIcon, { code: (_a = d.weather_code) == null ? void 0 : _a[i], className: "h-5 w-5" }),
          describeWeather((_b = d.weather_code) == null ? void 0 : _b[i]).label
        ] }) }),
        /* @__PURE__ */ jsx(TableCell, { className: "text-right text-muted-foreground", children: formatTemp((_c = d.temperature_2m_min) == null ? void 0 : _c[i], unit) }),
        /* @__PURE__ */ jsx(TableCell, { className: "text-right font-semibold", children: formatTemp((_d = d.temperature_2m_max) == null ? void 0 : _d[i], unit) }),
        /* @__PURE__ */ jsxs(TableCell, { className: "whitespace-nowrap text-right", children: [
          formatNumber((_e = d.precipitation_sum) == null ? void 0 : _e[i], 1),
          " mm"
        ] }),
        /* @__PURE__ */ jsxs(TableCell, { className: "text-right", children: [
          formatNumber((_f = d.precipitation_probability_max) == null ? void 0 : _f[i]),
          " %"
        ] }),
        /* @__PURE__ */ jsxs(TableCell, { className: "whitespace-nowrap text-right", children: [
          formatNumber((_g = d.wind_gusts_10m_max) == null ? void 0 : _g[i]),
          " km/h"
        ] })
      ] }, t);
    }) })
  ] }) });
}
function ProvinciaClimaPage() {
  var _a, _b;
  const [params, setParams] = useSearchParams();
  const requested = params.get("p");
  const name = requested && NAMES.includes(requested) ? requested : DEFAULT;
  const [unit, setUnit] = useTempUnit();
  const overview = useClimateOverview();
  const hourly = useProvinceHourly(name);
  const province = (_a = overview.data) == null ? void 0 : _a.provinces.find((p) => p.name === name);
  const h = hourly.data;
  const nowIndex = h ? Math.min(24, h.time.length - 1) : 0;
  const range = (from, to) => Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);
  const hourlyMessage = hourly.isError ? "Não foi possível obter os dados horários." : "A carregar…";
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsx(PageHeader, { title: "Clima por Província", subtitle: "Condições actuais, histórico de 24 horas e previsão" }),
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [
      /* @__PURE__ */ jsx(Select, { value: name, onChange: (e) => setParams({ p: e.target.value }), "aria-label": "Província", className: "w-full sm:w-64", options: NAMES.map((n) => ({ value: n, label: n })) }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsx(UnitToggle, { unit, onChange: setUnit }),
        /* @__PURE__ */ jsx(RefreshButton, { onClick: () => {
          void overview.refetch();
          void hourly.refetch();
        }, busy: overview.isFetching || hourly.isFetching })
      ] })
    ] }),
    !province ? /* @__PURE__ */ jsx(LoadState, { error: overview.isError, onRetry: () => overview.refetch() }) : /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsxs("div", { className: "grid gap-6 lg:grid-cols-3", children: [
        /* @__PURE__ */ jsx(CurrentPanel, { province, unit, className: "lg:col-span-2" }),
        /* @__PURE__ */ jsx(Panel, { title: "Alertas", icon: /* @__PURE__ */ jsx(AlertTriangle, { className: "h-5 w-5" }), flush: true, children: /* @__PURE__ */ jsx(AlertList, { alerts: province.alerts, empty: "Sem alertas para os próximos 7 dias.", showAdvice: true, link: false, className: "max-h-72" }) })
      ] }),
      /* @__PURE__ */ jsx(
        Tabs,
        {
          tabs: [
            {
              id: "horas",
              label: "Horas",
              icon: /* @__PURE__ */ jsx(Clock, { className: "h-4 w-4" }),
              content: /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
                /* @__PURE__ */ jsx(Panel, { title: "Histórico de 24 horas", icon: /* @__PURE__ */ jsx(History, { className: "h-5 w-5" }), flush: true, action: /* @__PURE__ */ jsx("span", { className: "text-xs text-muted-foreground", children: "Condições estimadas pelo modelo" }), children: h ? /* @__PURE__ */ jsx(HourStrip, { hourly: h, indexes: range(0, nowIndex + 1), nowIndex, unit, label: "Histórico de 24 horas", anchor: "end" }) : /* @__PURE__ */ jsx("p", { className: "py-8 text-center text-sm text-muted-foreground", children: hourlyMessage }) }),
                /* @__PURE__ */ jsx(Panel, { title: "Próximas 24 horas", icon: /* @__PURE__ */ jsx(Clock, { className: "h-5 w-5" }), flush: true, action: /* @__PURE__ */ jsx("span", { className: "text-xs text-muted-foreground", children: "Previsão" }), children: h ? /* @__PURE__ */ jsx(HourStrip, { hourly: h, indexes: range(nowIndex, h.time.length), nowIndex, unit, label: "Próximas 24 horas", anchor: "start" }) : /* @__PURE__ */ jsx("p", { className: "py-8 text-center text-sm text-muted-foreground", children: hourlyMessage }) })
              ] })
            },
            {
              id: "dias",
              label: "7 dias",
              icon: /* @__PURE__ */ jsx(CalendarDays, { className: "h-4 w-4" }),
              content: /* @__PURE__ */ jsx(WeekForecast, { province, unit })
            },
            {
              id: "graficos",
              label: "Gráficos",
              icon: /* @__PURE__ */ jsx(Thermometer, { className: "h-4 w-4" }),
              content: /* @__PURE__ */ jsxs("div", { className: "grid gap-6 lg:grid-cols-2", children: [
                h && /* @__PURE__ */ jsx(HourlyTempChart, { hourly: h, unit, nowIndex }),
                /* @__PURE__ */ jsx(DailyRainChart, { province }),
                /* @__PURE__ */ jsx(DailyTempChart, { province, unit }),
                /* @__PURE__ */ jsx(RiverChart, { province })
              ] })
            }
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsx(SourceNote, { floodUnavailable: (_b = overview.data) == null ? void 0 : _b.floodUnavailable })
  ] });
}
const KIND_KEYS = Object.keys(KINDS);
const LEVEL_KEYS = ["critical", "warning", "minor"];
const MUTED = "hsl(var(--ma-muted-foreground))";
const CRITERIA = [
  ["Chuva em 24 h", `≥ ${WEATHER_THRESHOLDS.rainMinor} mm`, `≥ ${WEATHER_THRESHOLDS.rainWarning} mm`, `≥ ${WEATHER_THRESHOLDS.rainCritical} mm`],
  ["Cheias (subida do caudal)", `≥ ${WEATHER_THRESHOLDS.floodMinorRatio}×`, `≥ ${WEATHER_THRESHOLDS.floodWarningRatio}×`, `≥ ${WEATHER_THRESHOLDS.floodCriticalRatio}×`],
  ["Seca (14 dias / próximos 7)", `< ${WEATHER_THRESHOLDS.dryPastMinor} / ${WEATHER_THRESHOLDS.dryNextMinor} mm`, `< ${WEATHER_THRESHOLDS.dryPastWarning} / ${WEATHER_THRESHOLDS.dryNextWarning} mm`, `< ${WEATHER_THRESHOLDS.dryPastCritical} / ${WEATHER_THRESHOLDS.dryNextCritical} mm`],
  ["Calor (máxima)", `≥ ${WEATHER_THRESHOLDS.heatMinor} °C`, `≥ ${WEATHER_THRESHOLDS.heatWarning} °C`, `≥ ${WEATHER_THRESHOLDS.heatCritical} °C`],
  ["Vento (rajadas)", `≥ ${WEATHER_THRESHOLDS.windMinor} km/h`, `≥ ${WEATHER_THRESHOLDS.windWarning} km/h`, `≥ ${WEATHER_THRESHOLDS.windCritical} km/h`]
];
function ClimaAlertasPage() {
  const { data, isError, isFetching, refetch } = useClimateOverview();
  const paths = useClimaPaths();
  const [kind, setKind] = useState("all");
  const [level, setLevel] = useState("all");
  const alerts = ((data == null ? void 0 : data.alerts) ?? []).filter((a) => (kind === "all" || a.kind === kind) && (level === "all" || a.severity === level));
  const chart = KIND_KEYS.map((k) => ({
    name: KINDS[k].label,
    ...Object.fromEntries(LEVEL_KEYS.map((l) => [l, (data == null ? void 0 : data.alerts.filter((a) => a.kind === k && a.severity === l).length) ?? 0]))
  }));
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsx(PageHeader, { title: "Alertas Climáticos", subtitle: "Chuva, cheias, seca, calor e vento, do nível leve ao crítico" }),
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex w-full flex-wrap gap-2 sm:w-auto", children: [
        /* @__PURE__ */ jsx(Select, { value: kind, onChange: (e) => setKind(e.target.value), "aria-label": "Tipo de alerta", className: "w-full sm:w-48", options: [{ value: "all", label: "Todos os tipos" }, ...KIND_KEYS.map((k) => ({ value: k, label: KINDS[k].label }))] }),
        /* @__PURE__ */ jsx(Select, { value: level, onChange: (e) => setLevel(e.target.value), "aria-label": "Nível", className: "w-full sm:w-48", options: [{ value: "all", label: "Todos os níveis" }, ...LEVEL_KEYS.map((l) => ({ value: l, label: LEVELS[l].label }))] })
      ] }),
      /* @__PURE__ */ jsx(RefreshButton, { onClick: () => refetch(), busy: isFetching })
    ] }),
    !data ? /* @__PURE__ */ jsx(LoadState, { error: isError, onRetry: () => refetch() }) : /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx(Panel, { title: `${alerts.length} ${alerts.length === 1 ? "alerta" : "alertas"}`, icon: /* @__PURE__ */ jsx(AlertTriangle, { className: "h-5 w-5" }), flush: true, children: /* @__PURE__ */ jsxs(Table, { children: [
        /* @__PURE__ */ jsx(TableHeader, { children: /* @__PURE__ */ jsxs(TableRow, { children: [
          /* @__PURE__ */ jsx(TableHead, { children: "Nível" }),
          /* @__PURE__ */ jsx(TableHead, { children: "Alerta" }),
          /* @__PURE__ */ jsx(TableHead, { children: "Província" }),
          /* @__PURE__ */ jsx(TableHead, { children: "Data prevista" }),
          /* @__PURE__ */ jsx(TableHead, { children: "Recomendação" })
        ] }) }),
        /* @__PURE__ */ jsxs(TableBody, { children: [
          alerts.length === 0 && /* @__PURE__ */ jsx(TableRow, { children: /* @__PURE__ */ jsx(TableCell, { colSpan: 5, className: "py-8 text-center text-muted-foreground", children: "Nenhum alerta com estes filtros nos próximos 7 dias." }) }),
          alerts.map((a) => {
            const Icon = KINDS[a.kind].icon;
            return /* @__PURE__ */ jsxs(TableRow, { children: [
              /* @__PURE__ */ jsx(TableCell, { children: /* @__PURE__ */ jsx(LevelBadge, { level: a.severity }) }),
              /* @__PURE__ */ jsxs(TableCell, { className: "min-w-[14rem]", children: [
                /* @__PURE__ */ jsxs("p", { className: "flex items-center gap-2 font-medium", children: [
                  /* @__PURE__ */ jsx(Icon, { className: cn("h-4 w-4 shrink-0", LEVELS[a.severity].iconClass) }),
                  a.title
                ] }),
                /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children: a.detail })
              ] }),
              /* @__PURE__ */ jsx(TableCell, { className: "whitespace-nowrap", children: /* @__PURE__ */ jsx(Link, { to: paths.province(a.province), className: "text-primary hover:underline", children: a.province }) }),
              /* @__PURE__ */ jsx(TableCell, { className: "whitespace-nowrap text-sm", children: a.date ? formatDay(a.date, "dd/MM/yyyy") : "Em curso" }),
              /* @__PURE__ */ jsx(TableCell, { className: "min-w-[16rem] text-sm text-muted-foreground", children: KINDS[a.kind].advice })
            ] }, a.id);
          })
        ] })
      ] }) }),
      /* @__PURE__ */ jsxs("div", { className: "grid gap-6 lg:grid-cols-2", children: [
        /* @__PURE__ */ jsx(Panel, { title: "Alertas por tipo e nível", icon: /* @__PURE__ */ jsx(BarChart3, { className: "h-5 w-5" }), children: /* @__PURE__ */ jsx("div", { className: "h-64", children: /* @__PURE__ */ jsx(ResponsiveContainer, { width: "100%", height: "100%", children: /* @__PURE__ */ jsxs(BarChart, { data: chart, margin: { top: 8, right: 8, left: -24, bottom: 0 }, children: [
          /* @__PURE__ */ jsx(CartesianGrid, { stroke: "hsl(var(--ma-border))", vertical: false }),
          /* @__PURE__ */ jsx(XAxis, { dataKey: "name", tick: { fill: MUTED, fontSize: 12 }, tickLine: false, axisLine: false }),
          /* @__PURE__ */ jsx(YAxis, { allowDecimals: false, tick: { fill: MUTED, fontSize: 11 }, tickLine: false, axisLine: false }),
          /* @__PURE__ */ jsx(Tooltip, { contentStyle: { borderRadius: 8, fontSize: 12, background: "hsl(var(--ma-popover))", border: "1px solid hsl(var(--ma-border))" } }),
          /* @__PURE__ */ jsx(Legend, { wrapperStyle: { fontSize: 12 }, formatter: (v) => /* @__PURE__ */ jsx("span", { style: { color: MUTED }, children: v }) }),
          LEVEL_KEYS.map((l) => /* @__PURE__ */ jsx(Bar, { dataKey: l, name: LEVELS[l].label, stackId: "n", fill: LEVELS[l].color, stroke: "hsl(var(--ma-card))", strokeWidth: 2, maxBarSize: 40, isAnimationActive: false }, l))
        ] }) }) }) }),
        /* @__PURE__ */ jsxs(Panel, { title: "Critérios (a validar com o INAMET)", icon: /* @__PURE__ */ jsx(ListChecks, { className: "h-5 w-5" }), flush: true, children: [
          /* @__PURE__ */ jsxs(Table, { children: [
            /* @__PURE__ */ jsx(TableHeader, { children: /* @__PURE__ */ jsxs(TableRow, { children: [
              /* @__PURE__ */ jsx(TableHead, { children: "Fenómeno" }),
              /* @__PURE__ */ jsx(TableHead, { children: LEVELS.minor.label }),
              /* @__PURE__ */ jsx(TableHead, { children: LEVELS.warning.label }),
              /* @__PURE__ */ jsx(TableHead, { children: LEVELS.critical.label })
            ] }) }),
            /* @__PURE__ */ jsx(TableBody, { children: CRITERIA.map((row) => /* @__PURE__ */ jsx(TableRow, { children: row.map((cell, i) => /* @__PURE__ */ jsx(TableCell, { className: "text-sm", children: cell }, i)) }, row[0])) })
          ] }),
          /* @__PURE__ */ jsxs("p", { className: "border-t border-border p-4 text-xs text-muted-foreground", children: [
            "Cheias: só rios com caudal de pico ≥ ",
            WEATHER_THRESHOLDS.floodMinPeak,
            " m³/s. Seca: apenas de Novembro a Abril, excluindo o Namibe."
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsx(SourceNote, { floodUnavailable: data.floodUnavailable })
    ] })
  ] });
}
function Rows({ title, rows, raining }) {
  const paths = useClimaPaths();
  return /* @__PURE__ */ jsxs("div", { className: cn(raining && "rain-bg bg-info/5"), children: [
    /* @__PURE__ */ jsx("p", { className: cn("px-4 py-1.5 text-xs font-semibold uppercase tracking-wider", raining ? "bg-info/10 text-info" : "bg-muted/50 text-muted-foreground"), children: title }),
    /* @__PURE__ */ jsx("ul", { className: "divide-y divide-border", children: rows.map((r) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs(Link, { to: paths.province(r.name), className: "flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-muted/50", children: [
      /* @__PURE__ */ jsx(WeatherIcon, { code: r.code, className: "h-4 w-4" }),
      /* @__PURE__ */ jsx("span", { className: "min-w-0 flex-1 truncate text-sm font-medium text-foreground", children: r.name }),
      /* @__PURE__ */ jsx("span", { className: "text-xs text-muted-foreground", children: raining ? `${formatNumber(r.now, 1)} mm agora` : `${formatNumber(r.total, 1)} mm` }),
      /* @__PURE__ */ jsx("span", { className: "w-11 text-right font-display text-sm font-bold text-foreground", children: r.probability == null ? "—" : `${r.probability}%` })
    ] }) }, r.name)) })
  ] });
}
function RainTodayCard() {
  const { data, isLoading, isError } = useClimateOverview();
  const paths = useClimaPaths();
  const rain = data ? rainToday(data.provinces) : null;
  return /* @__PURE__ */ jsxs(Panel, { title: "Chuva Hoje", icon: /* @__PURE__ */ jsx(CloudRain, { className: "h-5 w-5" }), flush: true, action: /* @__PURE__ */ jsx(Link, { to: paths.room, className: "text-sm text-primary hover:underline", children: "Ver clima" }), children: [
    isLoading ? /* @__PURE__ */ jsx("div", { className: "space-y-2 p-4", children: [1, 2, 3].map((i) => /* @__PURE__ */ jsx(Skeleton, { className: "h-8 w-full" }, i)) }) : !rain ? /* @__PURE__ */ jsx("p", { className: "p-6 text-center text-sm text-muted-foreground", children: isError ? "Não foi possível obter a previsão." : "Sem dados." }) : /* @__PURE__ */ jsxs("div", { className: "max-h-[28rem] overflow-y-auto", children: [
      rain.raining.length > 0 && /* @__PURE__ */ jsx(Rows, { title: "A chover agora", rows: rain.raining, raining: true }),
      rain.raining.length === 0 && rain.likely.length > 0 && /* @__PURE__ */ jsx(Rows, { title: "Maior probabilidade hoje", rows: rain.likely }),
      rain.raining.length === 0 && rain.likely.length === 0 && /* @__PURE__ */ jsx("p", { className: "p-6 text-center text-sm text-muted-foreground", children: "Sem chuva prevista para hoje." })
    ] }),
    data && /* @__PURE__ */ jsxs("p", { className: "border-t border-border px-4 py-2 text-[11px] text-muted-foreground", children: [
      "Estimativa às ",
      new Date(data.fetchedAt).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Luanda" }),
      " ·",
      " ",
      /* @__PURE__ */ jsx("a", { href: "https://open-meteo.com/", target: "_blank", rel: "noopener noreferrer", className: "underline", children: "Open-Meteo.com" }),
      " (CC BY 4.0)"
    ] })
  ] });
}
function MapaClimaView() {
  const { data, isError, refetch } = useClimateOverview();
  const [unit] = useTempUnit();
  const navigate = useNavigate();
  const paths = useClimaPaths();
  if (!data) return /* @__PURE__ */ jsx(LoadState, { error: isError, onRetry: () => refetch() });
  return /* @__PURE__ */ jsx(NationalMap, { provinces: data.provinces, unit, onSelect: (name) => navigate(paths.province(name)) });
}
function climaMenu(basePath = "/clima") {
  const base = basePath.replace(/\/+$/, "");
  return {
    label: "Clima",
    href: base || "/",
    icon: CloudSun,
    children: [
      { label: "Sala Crítica", href: base || "/" },
      { label: "Tempo por Província", href: `${base}/provincia` },
      { label: "Alertas Climáticos", href: `${base}/alertas` }
    ]
  };
}
const Root = ({ children }) => /* @__PURE__ */ jsx("div", { className: "ma-root", children });
function standalone(View) {
  return function ClimaComponent(props) {
    return /* @__PURE__ */ jsx(ClimaProvider, { ...props, children: /* @__PURE__ */ jsx(Root, { children: /* @__PURE__ */ jsx(View, {}) }) });
  };
}
function Pages() {
  const paths = useClimaPaths();
  return /* @__PURE__ */ jsxs(Routes, { children: [
    /* @__PURE__ */ jsx(Route, { index: true, element: /* @__PURE__ */ jsx(SalaCriticaPage, {}) }),
    /* @__PURE__ */ jsx(Route, { path: "provincia", element: /* @__PURE__ */ jsx(ProvinciaClimaPage, {}) }),
    /* @__PURE__ */ jsx(Route, { path: "alertas", element: /* @__PURE__ */ jsx(ClimaAlertasPage, {}) }),
    /* @__PURE__ */ jsx(Route, { path: "*", element: /* @__PURE__ */ jsx(Navigate, { to: paths.room, replace: true }) })
  ] });
}
const ClimaRoutes = standalone(Pages);
const SalaCritica = standalone(SalaCriticaPage);
const TempoPorProvincia = standalone(ProvinciaClimaPage);
const AlertasClimaticos = standalone(ClimaAlertasPage);
const ChuvaHoje = standalone(RainTodayCard);
const MapaClima = standalone(MapaClimaView);
export {
  AlertasClimaticos,
  ChuvaHoje,
  ClimaProvider,
  ClimaRoutes,
  DEFAULT_CONFIG,
  MapaClima,
  PROVINCE_COORDS,
  SalaCritica,
  TempoPorProvincia,
  WEATHER_THRESHOLDS,
  climaMenu,
  useClimateOverview,
  useProvinceHourly
};
//# sourceMappingURL=index.js.map
