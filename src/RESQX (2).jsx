import React, { useState, useEffect, useRef, useCallback, useMemo, createContext, useContext, useReducer } from "react";
import {
  AlertTriangle, MapPin, Users, Truck, Activity, Radio, Shield, Zap,
  ChevronRight, X, Navigation, Camera, Mic, Wifi, WifiOff, CheckCircle2,
  Clock, TrendingUp, TrendingDown, Siren, Home, LayoutGrid, ArrowRight,
  Ambulance, Building2, Bell, Minus, Plus, Loader2, Baby, HeartPulse,
  Lock, RadioTower, Waves, Copy, Volume2, Play, Pause, RotateCcw, Sliders, Maximize, Bot
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AreaChart, Area, LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";

/* ============================================================
   RESQ-X — DEMO MODE DISASTER RESPONSE INTELLIGENCE PLATFORM
   Phase 1: Design system, Landing, Nav, Command Center, GIS Map,
            Central demo state, Citizen SOS
   ============================================================ */

const PRIORITY = {
  P1: { label: "P1 CRITICAL", dot: "bg-red-500", text: "text-red-400", ring: "ring-red-500", bg: "bg-red-500/10 border-red-500/20", glow: "rgba(239,68,68,0.2)" },
  P2: { label: "P2 HIGH", dot: "bg-amber-500", text: "text-amber-400", ring: "ring-amber-500", bg: "bg-amber-500/10 border-amber-500/20", glow: "rgba(245,158,11,0.2)" },
  P3: { label: "P3 MODERATE", dot: "bg-yellow-400", text: "text-yellow-400", ring: "ring-yellow-400", bg: "bg-yellow-400/10 border-yellow-400/20", glow: "rgba(250,204,21,0.15)" },
  SAFE: { label: "SAFE / RESOLVED", dot: "bg-emerald-500", text: "text-emerald-400", ring: "ring-emerald-500", bg: "bg-emerald-500/10 border-emerald-500/20", glow: "rgba(16,185,129,0.15)" },
};
const AI_BLUE = { text: "text-indigo-400", dot: "bg-indigo-400", glow: "rgba(129,140,248,0.2)" };

/* ---------------------------- DEMO DATA ---------------------------- */
const SECTORS = [
  { name: "Sector 62", x: 46, y: 40 },
  { name: "Sector 63", x: 58, y: 33 },
  { name: "Sector 78", x: 30, y: 55 },
  { name: "Pari Chowk", x: 62, y: 62 },
  { name: "Alpha 1", x: 70, y: 44 },
  { name: "Beta 2", x: 24, y: 30 },
  { name: "Knowledge Park III", x: 52, y: 70 },
  { name: "Surajpur", x: 20, y: 68 },
  { name: "Jagat Farm", x: 78, y: 26 },
  { name: "Gamma 2", x: 36, y: 20 },
];

function seedRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}
const rnd = seedRandom(42);

const DISASTER_TYPES = ["Flood", "Fire", "Earthquake", "Medical", "Landslide"];

function genIncident(i, forcedSector) {
  const sector = forcedSector || SECTORS[Math.floor(rnd() * SECTORS.length)];
  const type = DISASTER_TYPES[Math.floor(rnd() * DISASTER_TYPES.length)];
  const roll = rnd();
  const priority = roll > 0.82 ? "P1" : roll > 0.55 ? "P2" : roll > 0.2 ? "P3" : "SAFE";
  const score = priority === "P1" ? 85 + Math.floor(rnd() * 14)
    : priority === "P2" ? 60 + Math.floor(rnd() * 20)
    : priority === "P3" ? 30 + Math.floor(rnd() * 25)
    : 5 + Math.floor(rnd() * 15);
  const people = 1 + Math.floor(rnd() * 9);
  const elderly = Math.round(rnd() * Math.min(2, people));
  const children = Math.round(rnd() * Math.min(2, people));
  const injured = Math.round(rnd() * Math.min(2, people));
  const trapped = priority === "P1" ? Math.round(rnd()) : 0;
  const trust = 55 + Math.floor(rnd() * 44);
  const reports = 1 + Math.floor(rnd() * 12);
  const trustFlags = {
    gps: rnd() > 0.15,
    multipleReports: reports > 1,
    imageEvidence: rnd() > 0.4,
    timestampConsistent: trust > 50,
    nearbyCorroboration: reports > 3,
    fieldConfirmed: priority !== "SAFE" && rnd() > 0.55,
  };
  const conflict = (priority === "P1" || priority === "P2") && rnd() > 0.72
    ? { citizen: "Road completely blocked.", field: "Road partially accessible." }
    : null;
  return {
    id: `IN-${1000 + i}`,
    sector: sector.name,
    x: sector.x + (rnd() * 6 - 3),
    y: sector.y + (rnd() * 6 - 3),
    type,
    priority,
    score,
    people,
    elderly,
    children,
    injured,
    trapped,
    trust,
    trustFlags,
    conflict,
    status: priority === "SAFE" ? "RESOLVED" : rnd() > 0.6 ? "TEAM ASSIGNED" : "AWAITING TRIAGE",
    reports,
    time: `${8 + Math.floor(rnd() * 3)}:${String(Math.floor(rnd() * 59)).padStart(2, "0")}`,
  };
}
const DEMO_INCIDENTS = Array.from({ length: 14 }, (_, i) => genIncident(i));

const TEAMS = [
  { id: "R-07", skill: "FLOOD + MEDICAL", status: "AVAILABLE", x: 40, y: 45 },
  { id: "R-03", skill: "FIRE + RESCUE", status: "AVAILABLE", x: 65, y: 30 },
  { id: "R-11", skill: "STRUCTURAL + MEDICAL", status: "EN ROUTE", x: 55, y: 60 },
  { id: "R-05", skill: "FLOOD RESCUE", status: "ON SITE", x: 25, y: 65 },
];

const HOSPITALS = [
  { name: "Kailash Hospital", x: 50, y: 45, capacity: "Emergency Capacity Available", beds: 14, trauma: true },
  { name: "Yatharth Hospital", x: 62, y: 55, capacity: "Limited Capacity", beds: 3, trauma: true },
  { name: "Sharda Hospital", x: 35, y: 60, capacity: "Emergency Capacity Available", beds: 9, trauma: false },
];

const SHELTERS = [
  { name: "Shelter Alpha — Sector 62 Community Hall", x: 45, y: 50, capacity: 200, occupancy: 132 },
  { name: "Shelter Beta — Beta 2 School", x: 30, y: 35, capacity: 150, occupancy: 40 },
  { name: "Shelter Gamma — Pari Chowk Indoor Stadium", x: 68, y: 48, capacity: 100, occupancy: 91 },
];

const DEMO_VOLUNTEERS = [
  { id: "V-01", name: "Aman", skill: "Flood Rescue", sector: "Sector 62", distanceKm: 2.2, status: "AVAILABLE" },
  { id: "V-02", name: "Priya", skill: "First Aid", sector: "Sector 63", distanceKm: 3.5, status: "AVAILABLE" },
  { id: "V-03", name: "Rohit", skill: "Logistics", sector: "Alpha 1", distanceKm: 1.8, status: "ASSIGNED" },
  { id: "V-04", name: "Sana", skill: "Medical Support", sector: "Pari Chowk", distanceKm: 4.1, status: "AVAILABLE" },
  { id: "V-05", name: "Karan", skill: "Flood Rescue", sector: "Knowledge Park III", distanceKm: 2.9, status: "AVAILABLE" },
];

function nearestHospital(inc) {
  let best = null, bestD = Infinity;
  HOSPITALS.forEach((h) => {
    const d = Math.hypot(h.x - inc.x, h.y - inc.y);
    if (d < bestD) { bestD = d; best = h; }
  });
  return best ? { ...best, km: +(bestD * 0.18).toFixed(1) } : null;
}

/* AI Resource Optimizer — matches best AVAILABLE team to an incident by skill fit, distance and priority. Deterministic, no ML — pure demo scoring. */
function recommendTeam(inc) {
  const available = TEAMS.filter((t) => t.status === "AVAILABLE");
  if (available.length === 0) return null;
  const scored = available.map((t) => {
    const dist = Math.hypot(t.x - inc.x, t.y - inc.y);
    const km = Math.max(0.8, +(dist * 0.18).toFixed(1));
    const eta = Math.max(4, Math.round(km * 2.6));
    const skillMatch = t.skill.toUpperCase().includes(inc.type.toUpperCase()) ? 1 : (inc.type === "Medical" && t.skill.includes("MEDICAL")) ? 1 : 0.5;
    let match = Math.round(60 + skillMatch * 25 + (inc.priority === "P1" ? 8 : 4) - Math.min(15, km));
    match = Math.max(45, Math.min(98, match));
    return { team: t, km, eta, match, skillMatch };
  }).sort((a, b) => b.match - a.match);
  return scored[0];
}

function priorityFromForm(f) {
  let s = 0;
  s += f.trapped ? 30 : 0;
  s += f.injured * 8;
  s += f.elderly * 6;
  s += f.children * 5;
  s += f.medical ? 15 : 0;
  s += f.type === "Flood" || f.type === "Earthquake" ? 12 : 6;
  const score = Math.min(98, 40 + s);
  const priority = score >= 85 ? "P1" : score >= 60 ? "P2" : score >= 35 ? "P3" : "SAFE";
  return { score, priority };
}

/* Deterministic bilingual (Hindi/English) AI report-understanding extractor. No API — keyword based, works fully offline in demo mode. */
function extractReport(text) {
  const lower = (text || "").toLowerCase();
  let disaster = null;
  if (/paani|baadh|flood|water level/.test(lower)) disaster = "Flood";
  else if (/\baag\b|fire|jal gaya/.test(lower)) disaster = "Fire";
  else if (/bhukamp|earthquake|hila|hilna/.test(lower)) disaster = "Earthquake";
  else if (/landslide|pahad|dhas/.test(lower)) disaster = "Landslide";
  else if (/tabiyat|medical|hospital|heart|dil ka/.test(lower)) disaster = "Medical";

  const peopleMatch = lower.match(/(\d+)\s*(log|people|person|persons)/);
  const people = peopleMatch ? parseInt(peopleMatch[1], 10) : null;

  const elderly = /dadi|dada|budhe|budhi|elderly|grandmother|grandfather/.test(lower) ? 1 : 0;
  const medical = /tabiyat kharab|medical emergency|hospital|dil ka|heart attack|unconscious|behosh/.test(lower);
  const trapped = /fass|trapped|phase|atak|stuck/.test(lower);

  let severity = "MODERATE";
  if (medical || trapped) severity = "CRITICAL";
  else if (people && people >= 4) severity = "HIGH";

  return { disaster, people, elderly, medical, trapped, severity };
}

/* ---------------------------- CENTRAL STATE ---------------------------- */
const AppCtx = createContext(null);
function useApp() { return useContext(AppCtx); }

function reducer(state, action) {
  switch (action.type) {
    case "ADD_INCIDENT":
      return { ...state, incidents: [action.incident, ...state.incidents] };
    case "SELECT_INCIDENT":
      return { ...state, selectedId: action.id };
    case "SET_VIEW":
      return { ...state, view: action.view, selectedId: action.selectedId ?? state.selectedId };
    case "ADD_MISSION":
      return {
        ...state,
        missions: [action.mission, ...state.missions],
        incidents: state.incidents.map((i) => (i.id === action.mission.incidentId ? { ...i, status: "TEAM ACCEPTED" } : i)),
      };
    case "REJECT_PLAN":
      return { ...state, incidents: state.incidents.map((i) => (i.id === action.id ? { ...i, status: "PLAN REJECTED — REVIEW" } : i)) };
    case "ADVANCE_MISSION": {
      const mission = state.missions.find((m) => m.id === action.id);
      if (!mission) return state;
      return {
        ...state,
        missions: state.missions.map((m) => (m.id === action.id ? { ...m, status: action.nextStatus } : m)),
        incidents: state.incidents.map((i) => {
          if (i.id !== mission.incidentId) return i;
          if (action.nextStatus === "COMPLETED") return { ...i, status: "RESOLVED", priority: "SAFE" };
          return { ...i, status: `TEAM ${action.nextStatus}` };
        }),
      };
    }
    case "REQUEST_BACKUP":
      return { ...state, missions: state.missions.map((m) => (m.id === action.id ? { ...m, backup: true } : m)) };
    case "ASSIGN_VOLUNTEER":
      return { ...state, volunteers: state.volunteers.map((v) => (v.id === action.id ? { ...v, status: "ASSIGNED" } : v)) };
    default:
      return state;
  }
}

function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, {
    incidents: DEMO_INCIDENTS,
    selectedId: DEMO_INCIDENTS[0].id,
    view: "landing",
    missions: [],
    volunteers: DEMO_VOLUNTEERS,
  });
  const stats = useMemo(() => {
    const p1 = state.incidents.filter((i) => i.priority === "P1").length;
    const people = state.incidents.reduce((a, i) => a + i.people, 0);
    return {
      active: state.incidents.length,
      p1,
      people,
      teams: TEAMS.filter((t) => t.status === "AVAILABLE").length,
      ambulances: 6,
      shelter: 58,
    };
  }, [state.incidents]);
  return <AppCtx.Provider value={{ ...state, dispatch, stats }}>{children}</AppCtx.Provider>;
}

/* ---------------------------- UI ATOMS ---------------------------- */
function GlassPanel({ className = "", children, glow = false }) {
  return (
    <div
      className={`relative rounded-xl border border-[#1e293b]/60 bg-[#0f172a]/60 shadow-lg backdrop-blur-md transition-all duration-300 ${className}`}
      style={glow ? { boxShadow: "0 0 40px rgba(56,189,248,0.08), inset 0 1px 0 rgba(255,255,255,0.05)" } : { boxShadow: "inset 0 1px 0 rgba(255,255,255,0.05), 0 4px 20px rgba(0,0,0,0.2)" }}
    >
      {children}
    </div>
  );
}

function PBadge({ p, size = "sm" }) {
  const cfg = PRIORITY[p] || PRIORITY.SAFE;
  return (
    <span className={`inline-flex items-center gap-1.5 font-mono tracking-[0.1em] px-2 py-0.5 rounded border ${cfg.bg} ${cfg.text} ${size === "lg" ? "text-xs px-2.5 py-1" : "text-[10px]"}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot} ${p === "P1" ? "animate-pulse" : ""}`} style={{ boxShadow: `0 0 8px ${cfg.glow}` }}></span>
      <span className="font-bold">{cfg.label}</span>
    </span>
  );
}

function useCountUp(target, duration = 1400, start = false) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!start) return;
    let raf;
    const t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, start]);
  return val;
}

function MetricTile({ label, value, suffix = "", accent = "text-cyan-400", start = true, icon: Icon }) {
  const v = useCountUp(value, 1200, start);
  return (
    <div className="group flex flex-col gap-1.5 px-5 py-4 border-r border-[#1e293b]/60 last:border-r-0 min-w-[130px] hover:bg-white/[0.02] transition-colors">
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-slate-400">
        {Icon ? <Icon size={12} className={accent} /> : null}
        {label}
      </div>
      <div className={`font-mono text-3xl font-light tracking-tight text-white`}>
        {v}<span className={`text-lg font-medium ml-0.5 ${accent}`}>{suffix}</span>
      </div>
    </div>
  );
}

/* ---------------------------- GIS MAP ---------------------------- */
function GISMap({ incidents, selectedId, onSelect, mode = "INCIDENTS", height = "100%", cinematic = false, highlightIds = [] }) {
  return (
    <div className="relative w-full h-full overflow-hidden bg-[#060913]" style={{ minHeight: height }}>
      {/* base grid + texture */}
      <svg viewBox="0 0 1000 600" className="absolute inset-0 w-full h-full">
        <defs>
          <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#1e293b" strokeWidth="0.5" strokeOpacity="0.5" />
          </pattern>
          <radialGradient id="mapGlow" cx="50%" cy="45%" r="65%">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#060913" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1000" height="600" fill="#060913" />
        <rect width="1000" height="600" fill="url(#mapGlow)" />
        <rect width="1000" height="600" fill="url(#grid)" />

        {/* pseudo road network */}
        {[
          "M0,120 C 200,140 400,90 1000,150",
          "M0,340 C 250,300 650,380 1000,320",
          "M120,0 C 160,220 100,420 180,600",
          "M620,0 C 560,220 640,420 560,600",
          "M0,480 C 300,460 700,520 1000,470",
        ].map((d, i) => (
          <path key={i} d={d} fill="none" stroke="#124155" strokeWidth="2.5" strokeDasharray="1 0" opacity="0.55" />
        ))}

        {/* animated data lines */}
        {[
          "M100,500 L400,300",
          "M900,100 L600,300",
          "M150,120 L450,320",
        ].map((d, i) => (
          <path key={"a" + i} d={d} fill="none" stroke="#22d3ee" strokeWidth="1.4" strokeDasharray="6 10" opacity="0.5">
            <animate attributeName="stroke-dashoffset" from="0" to="-160" dur="4s" repeatCount="indefinite" />
          </path>
        ))}

        {/* sector labels */}
        {SECTORS.map((s) => (
          <text key={s.name} x={s.x * 10} y={s.y * 6 - 14} fill="#3b5568" fontSize="10" fontFamily="monospace" letterSpacing="1">
            {s.name.toUpperCase()}
          </text>
        ))}

        {/* incidents */}
        {incidents.map((inc) => {
          const cx = inc.x * 10, cy = inc.y * 6;
          const isSel = inc.id === selectedId;
          const isHL = highlightIds.includes(inc.id);
          const vulnCount = (inc.elderly || 0) + (inc.children || 0) + (inc.injured || 0) + (inc.trapped || 0);
          let colorHex = inc.priority === "P1" ? "#ef4444" : inc.priority === "P2" ? "#f97316" : inc.priority === "P3" ? "#eab308" : "#22c55e";
          let baseR = isSel ? 6 : 4.5;
          if (mode === "VULNERABILITY") {
            colorHex = vulnCount >= 4 ? "#a855f7" : vulnCount >= 2 ? "#818cf8" : "#38bdf8";
            baseR = Math.max(3, Math.min(11, 3 + vulnCount * 1.6));
          }
          return (
            <g key={inc.id} onClick={() => onSelect && onSelect(inc.id)} style={{ cursor: onSelect ? "pointer" : "default" }}>
              <circle cx={cx} cy={cy} r={isSel ? 16 : 10} fill={colorHex} opacity="0.15">
                <animate attributeName="r" values={`${isSel ? 14 : 8};${isSel ? 22 : 16};${isSel ? 14 : 8}`} dur="2.2s" repeatCount="indefinite" />
              </circle>
              <circle cx={cx} cy={cy} r={baseR} fill={colorHex} stroke="#020617" strokeWidth="1.5" />
              {(isSel || isHL) && (
                <circle cx={cx} cy={cy} r="16" fill="none" stroke={isHL ? "#22d3ee" : colorHex} strokeWidth={isHL ? 1.6 : 1} opacity="0.85" />
              )}
              {mode === "VULNERABILITY" && vulnCount > 0 && (
                <text x={cx} y={cy - baseR - 4} fill="#c4b5fd" fontSize="9" fontFamily="monospace" textAnchor="middle">{vulnCount}</text>
              )}
            </g>
          );
        })}

        {/* correlation lines for a viewed cluster */}
        {highlightIds.length > 1 && (() => {
          const members = incidents.filter((i) => highlightIds.includes(i.id));
          const lines = [];
          for (let k = 0; k < members.length - 1; k++) {
            lines.push(
              <line
                key={members[k].id + "-link"}
                x1={members[k].x * 10} y1={members[k].y * 6}
                x2={members[k + 1].x * 10} y2={members[k + 1].y * 6}
                stroke="#22d3ee" strokeWidth="1.2" strokeDasharray="5 5" opacity="0.65"
              />
            );
          }
          return <g>{lines}</g>;
        })()}
      </svg>

      {/* radar sweep */}
      {cinematic && (
        <motion.div
          className="absolute pointer-events-none"
          style={{
            top: "10%", left: "30%", width: "45%", height: "60%", borderRadius: "50%",
            background: "conic-gradient(from 0deg, rgba(34,211,238,0.22), transparent 35%)",
            mixBlendMode: "screen",
          }}
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 6, ease: "linear" }}
        />
      )}

      <div className="absolute top-3 left-3 flex items-center gap-2 rounded border border-slate-700 bg-slate-950 bg-opacity-70 px-2 py-1 text-[10px] font-mono uppercase tracking-widest text-cyan-400">
        <Radio size={11} className="animate-pulse" /> {mode} MODE — DEMO
      </div>
    </div>
  );
}

/* ---------------------------- NAV ---------------------------- */
function TopNav() {
  const { view, dispatch, stats } = useApp();
  const items = [
    { id: "landing", label: "HOME", icon: Home },
    { id: "sos", label: "CITIZEN SOS", icon: Siren },
    { id: "command", label: "COMMAND CENTER", icon: LayoutGrid },
    { id: "rescue", label: "RESCUE OPS", icon: Ambulance },
    { id: "replay", label: "REPLAY", icon: RotateCcw },
    { id: "whatif", label: "WHAT-IF", icon: Sliders },
    { id: "analytics", label: "ANALYTICS", icon: TrendingUp },
  ];
  return (
    <div className="sticky top-0 z-30 border-b border-[#1e293b]/60 bg-[#060913]/80 backdrop-blur-xl shadow-sm">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between px-6 py-3">
        <div className="flex items-center gap-3 cursor-pointer group" onClick={() => dispatch({ type: "SET_VIEW", view: "landing" })}>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-cyan-400 transition-all group-hover:bg-cyan-500/20 group-hover:border-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.15)]">
            <Shield size={18} />
          </div>
          <div className="flex flex-col">
            <div className="font-mono text-base font-bold tracking-[0.2em] text-white">RESQ-X</div>
            <div className="text-[9px] font-mono uppercase tracking-widest text-slate-500 flex items-center gap-1">
              <span className="h-1 w-1 rounded-full bg-cyan-500 animate-pulse"></span> DEMO SYSTEM
            </div>
          </div>
        </div>
        <div className="hidden lg:flex items-center gap-1.5 rounded-full border border-[#1e293b]/60 bg-[#0f172a]/40 p-1 backdrop-blur-md shadow-inner">
          {items.map((it) => (
            <button
              key={it.id}
              onClick={() => dispatch({ type: "SET_VIEW", view: it.id })}
              className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-[11px] font-mono uppercase tracking-widest transition-all duration-300 ${
                view === it.id ? "bg-cyan-500/15 text-cyan-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]" : "text-slate-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <it.icon size={13} className={view === it.id ? "text-cyan-400" : "text-slate-500"} />
              {it.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-5">
          <div className="hidden sm:flex items-center gap-2 text-[11px] font-mono text-slate-400">
            <span className="text-slate-500 uppercase tracking-widest">Active P1:</span>
            <span className="flex items-center gap-1 rounded bg-red-500/10 border border-red-500/20 px-2 py-0.5 text-red-400 font-bold">
              <Bell size={12} className="animate-pulse" /> {stats.p1}
            </span>
          </div>
          <button
            onClick={() => dispatch({ type: "SET_VIEW", view: "sos" })}
            className="flex items-center gap-2 rounded-lg bg-red-500 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-[0_0_15px_rgba(239,68,68,0.3)] hover:bg-red-400 transition-all active:scale-95"
          >
            <Siren size={14} /> Report
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------- LANDING ---------------------------- */
function AnimatedPipeline() {
  const stages = [
    { label: "SIGNALS DETECTED", value: 143 },
    { label: "CORRELATED", value: 37 },
    { label: "CRITICAL INCIDENTS", value: 12 },
    { label: "RESCUE ACTIONS RECOMMENDED", value: 6 },
  ];
  return (
    <div className="flex flex-col items-center gap-1">
      {stages.map((s, i) => (
        <React.Fragment key={s.label}>
          <div className="flex items-center gap-3 font-mono text-sm">
            <span className="text-2xl font-bold text-cyan-400">{useCountUp(s.value, 1500 + i * 300, true)}</span>
            <span className="tracking-widest text-slate-400">{s.label}</span>
          </div>
          {i < stages.length - 1 && <ChevronRight className="rotate-90 text-slate-600" size={14} />}
        </React.Fragment>
      ))}
    </div>
  );
}

function LandingPage() {
  const { incidents, dispatch } = useApp();
  const { stats } = useApp();
  return (
    <div>
      <div className="relative h-[640px] w-full overflow-hidden border-b border-slate-800">
        <div className="absolute inset-0">
          <GISMap incidents={incidents} mode="LIVE" cinematic />
        </div>
        <div className="absolute inset-0 bg-slate-950" style={{ opacity: 0.55 }} />
        <div className="relative z-10 mx-auto flex h-full max-w-5xl flex-col items-center justify-center px-4 text-center">
          <div className="mb-3 rounded-full border border-sky-700 px-3 py-1 text-[10px] font-mono uppercase tracking-[0.3em] text-sky-400">
            demo simulation
          </div>
          <h1 className="font-mono text-5xl sm:text-7xl font-black tracking-tight text-white">RESQ-X</h1>
          <h2 className="mt-3 text-sm sm:text-lg font-semibold uppercase tracking-[0.25em] text-cyan-400">
            From Disaster Signals to Rescue Intelligence
          </h2>
          <p className="mt-5 max-w-xl text-sm sm:text-base text-slate-400">
            RESQ-X transforms fragmented emergency information into trusted, prioritized and explainable rescue intelligence.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => dispatch({ type: "SET_VIEW", view: "sos" })}
              className="flex items-center gap-2 rounded bg-red-600 px-5 py-3 text-sm font-bold uppercase tracking-wider text-white hover:bg-red-500"
            >
              <Siren size={16} /> Report Emergency
            </button>
            <button
              onClick={() => dispatch({ type: "SET_VIEW", view: "command" })}
              className="flex items-center gap-2 rounded border border-cyan-600 px-5 py-3 text-sm font-bold uppercase tracking-wider text-cyan-400 hover:bg-slate-900"
            >
              Enter Command Center <ArrowRight size={16} />
            </button>
          </div>
          <div className="mt-10">
            <AnimatedPipeline />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-4 flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-slate-500">
          <Activity size={13} /> Live System Status
        </div>
        <GlassPanel className="flex flex-wrap">
          <MetricTile label="Active Incidents" value={stats.active + 129} accent="text-cyan-400" icon={Activity} />
          <MetricTile label="P1 Critical" value={stats.p1} accent="text-red-400" icon={AlertTriangle} />
          <MetricTile label="People at Risk" value={stats.people + 240} accent="text-orange-400" icon={Users} />
          <MetricTile label="Rescue Teams" value={9} accent="text-sky-400" icon={Truck} />
          <MetricTile label="Ambulances" value={stats.ambulances} accent="text-sky-400" icon={Ambulance} />
          <MetricTile label="Shelter Capacity" value={stats.shelter} suffix="%" accent="text-green-400" icon={Home} />
        </GlassPanel>

        <div className="mt-10 grid gap-4 sm:grid-cols-4">
          {[
            { label: "Detect", desc: "Ingest fragmented signals from citizens, teams and sensors.", icon: RadioTower },
            { label: "Understand", desc: "AI classifies, extracts and scores every report.", icon: Zap },
            { label: "Prioritize", desc: "Explainable priority ranks incidents by real risk.", icon: TrendingUp },
            { label: "Coordinate", desc: "Human-approved dispatch across teams and shelters.", icon: Users },
          ].map((c) => (
            <GlassPanel key={c.label} className="p-4">
              <c.icon className="text-cyan-400" size={18} />
              <div className="mt-2 font-mono text-sm font-bold uppercase tracking-wider text-white">{c.label}</div>
              <div className="mt-1 text-xs text-slate-400">{c.desc}</div>
            </GlassPanel>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------- COMMAND CENTER ---------------------------- */
function IncidentRow({ inc, active, onClick }) {
  const cfg = PRIORITY[inc.priority];
  return (
    <button
      onClick={onClick}
      className={`w-full border-b border-[#1e293b]/60 px-5 py-3.5 text-left transition-all duration-200 ${active ? "bg-white/[0.04] border-l-2 border-l-cyan-400 pl-[18px]" : "hover:bg-white/[0.02] border-l-2 border-l-transparent"}`}
    >
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs text-slate-500 tracking-wider">{inc.id}</span>
        <PBadge p={inc.priority} />
      </div>
      <div className="mt-2 flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-200">{inc.sector}</span>
        <span className={`font-mono text-sm font-bold ${cfg.text}`}>{inc.score}</span>
      </div>
      <div className="mt-1.5 flex items-center gap-3 text-[11px] font-mono uppercase tracking-widest text-slate-500">
        <span className="text-slate-400">{inc.type}</span>
        <span className="flex items-center gap-1"><Users size={12} className="text-slate-600" /> {inc.people}</span>
        <span className="truncate">{inc.status}</span>
      </div>
    </button>
  );
}

function ExplainPriority({ inc }) {
  const breakdown = [
    { label: "Severity", v: inc.priority === "P1" ? 25 : inc.priority === "P2" ? 18 : 10 },
    { label: "People at Risk", v: Math.min(20, inc.people * 2) },
    { label: "Vulnerability", v: (inc.elderly + inc.children) * 5 },
    { label: "Injury", v: inc.injured * 7 },
    { label: "Trapped", v: inc.trapped ? 15 : 0 },
    { label: "Accessibility", v: 5 },
  ];
  const total = Math.min(100, breakdown.reduce((a, b) => a + b.v, 0) + 20);
  return (
    <div>
      <div className="flex items-center justify-between">
        <PBadge p={inc.priority} size="lg" />
        <span className="font-mono text-2xl font-bold text-white">{inc.score}<span className="text-sm text-slate-500">/100</span></span>
      </div>
      <div className="mt-4 space-y-2">
        {breakdown.map((b) => (
          <div key={b.label}>
            <div className="flex justify-between text-[11px] text-slate-400"><span>{b.label}</span><span className="font-mono">{b.v}</span></div>
            <div className="mt-0.5 h-1.5 w-full rounded bg-slate-800">
              <div className="h-1.5 rounded bg-cyan-500" style={{ width: `${Math.min(100, b.v * 4)}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 rounded border border-slate-800 bg-slate-950 p-3">
        <div className="text-[10px] font-mono uppercase tracking-widest text-sky-400 mb-1">Why {inc.priority}?</div>
        <p className="text-xs text-slate-400">
          {inc.sector} shows {inc.people} people affected{inc.trapped ? ", including reports of individuals trapped" : ""}{inc.elderly ? `, ${inc.elderly} elderly` : ""}{inc.injured ? `, ${inc.injured} injured` : ""}.
          {" "}Corroborated by {inc.reports} report{inc.reports > 1 ? "s" : ""} with a trust score of {inc.trust}%, indicating {inc.trust > 80 ? "high" : inc.trust > 60 ? "moderate" : "limited"} confidence.
        </p>
      </div>
    </div>
  );
}

function TrustPanel({ inc }) {
  const flags = inc.trustFlags || {};
  const items = [
    ["GPS verified", flags.gps],
    ["Multiple reports", flags.multipleReports],
    ["Image evidence", flags.imageEvidence],
    ["Timestamp consistency", flags.timestampConsistent],
    ["Nearby corroboration", flags.nearbyCorroboration],
    ["Field confirmation", flags.fieldConfirmed],
  ];
  return (
    <div className="mt-5 border-t border-slate-800 pt-4">
      <div className="mb-2 flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-sky-400">
        <Shield size={12} /> Trust & Evidence
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-400">Trust Score</span>
        <span className="font-mono text-xl font-bold text-white">{inc.trust}%</span>
      </div>
      <div className="mt-2 space-y-1">
        {items.map(([label, ok]) => (
          <div key={label} className="flex items-center gap-2 text-xs">
            {ok ? <CheckCircle2 size={13} className="text-green-500" /> : <X size={13} className="text-slate-600" />}
            <span className={ok ? "text-slate-300" : "text-slate-600"}>{label}</span>
          </div>
        ))}
      </div>
      {inc.conflict ? (
        <div className="mt-3 rounded border border-orange-800 bg-slate-950 p-3">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-orange-400">
            <AlertTriangle size={12} /> Conflict Detected
          </div>
          <div className="mt-2 text-xs text-slate-400"><span className="text-slate-500">Citizen:</span> {inc.conflict.citizen}</div>
          <div className="mt-1 text-xs text-slate-400"><span className="text-slate-500">Field team:</span> {inc.conflict.field}</div>
          <div className="mt-2 text-[11px] font-mono font-semibold text-orange-400">NEEDS VERIFICATION</div>
        </div>
      ) : (
        <div className="mt-3 text-[11px] text-green-500">No conflicts detected across corroborating sources.</div>
      )}
    </div>
  );
}

function RescuePlanner({ inc, missions, onApprove, onReject }) {
  const rec = useMemo(() => recommendTeam(inc), [inc]);
  const hospital = useMemo(() => nearestHospital(inc), [inc]);
  const existingMission = missions.find((m) => m.incidentId === inc.id);
  const [modifying, setModifying] = useState(false);
  const [manualTeam, setManualTeam] = useState(rec ? rec.team.id : TEAMS[0].id);

  if (inc.priority === "SAFE") {
    return <div className="mt-5 border-t border-slate-800 pt-4 text-xs text-slate-500">Incident resolved — no active rescue plan required.</div>;
  }

  if (existingMission) {
    return (
      <div className="mt-5 border-t border-slate-800 pt-4">
        <div className="mb-2 flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-green-400">
          <CheckCircle2 size={12} /> Mission {existingMission.id} Dispatched
        </div>
        <div className="rounded border border-green-800 bg-slate-950 p-3">
          <div className="font-mono text-sm font-bold text-white">TEAM {existingMission.teamId} → {existingMission.sector}</div>
          <div className="mt-1 text-[11px] text-slate-500">{existingMission.route} · {existingMission.risk} RISK</div>
          <div className="mt-1 font-mono text-[11px] text-cyan-400">ETA {existingMission.eta} MIN · STATUS: {existingMission.status}</div>
          <div className="mt-1 text-[10px] text-slate-600">Approved {existingMission.approvedAt}</div>
        </div>
      </div>
    );
  }

  if (!rec) {
    return <div className="mt-5 border-t border-slate-800 pt-4 text-xs text-orange-400">No available team to recommend right now — all rescue teams are currently deployed.</div>;
  }

  const routeLabel = rec.km < 3 ? "Route A" : rec.km < 6 ? "Route B" : "Route C";
  const riskLabel = rec.km < 3 ? "LOW" : rec.km < 6 ? "MEDIUM" : "HIGH";
  const teamId = modifying ? manualTeam : rec.team.id;

  return (
    <div className="mt-5 border-t border-slate-800 pt-4">
      <div className="mb-2 flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-sky-400">
        <Truck size={12} /> AI Recommended Response
      </div>
      <div className="rounded border border-slate-800 bg-slate-950 p-3">
        <div className="flex items-center justify-between">
          <span className="font-mono text-base font-bold text-white">TEAM {teamId}</span>
          <span className="font-mono text-lg font-bold text-cyan-400">{rec.match}%</span>
        </div>
        <div className="mt-1 text-[11px] text-slate-500">{rec.km} km · {rec.eta} min · {rec.team.skill}</div>
        <div className="mt-2 flex items-center gap-2 text-[11px]">
          <span className="rounded border border-slate-700 px-1.5 py-0.5 text-slate-400">{routeLabel.toUpperCase()}</span>
          <span className={`rounded border px-1.5 py-0.5 ${riskLabel === "LOW" ? "border-green-800 text-green-400" : riskLabel === "MEDIUM" ? "border-orange-800 text-orange-400" : "border-red-800 text-red-400"}`}>
            {riskLabel} RISK
          </span>
        </div>

        {hospital && (
          <div className="mt-2 border-t border-slate-800 pt-2 text-[11px] text-slate-400">
            <span className="text-slate-500">Nearest hospital:</span> {hospital.name} · {hospital.km} km · {hospital.capacity}
          </div>
        )}

        <div className="mt-2 border-t border-slate-800 pt-2 text-[11px] text-slate-400">
          <div className="mb-1 text-[10px] uppercase tracking-widest text-slate-500">Why?</div>
          <div className="flex items-center gap-1.5"><CheckCircle2 size={11} className="text-green-500" /> High priority ({inc.priority})</div>
          <div className="flex items-center gap-1.5"><CheckCircle2 size={11} className="text-green-500" /> Shortest viable route</div>
          <div className="flex items-center gap-1.5"><CheckCircle2 size={11} className="text-green-500" /> Skill match: {rec.team.skill}</div>
          <div className="flex items-center gap-1.5"><CheckCircle2 size={11} className="text-green-500" /> Team available</div>
        </div>

        {modifying && (
          <div className="mt-2 border-t border-slate-800 pt-2">
            <div className="mb-1 text-[10px] uppercase tracking-widest text-slate-500">Select team manually</div>
            <select value={manualTeam} onChange={(e) => setManualTeam(e.target.value)} className="w-full rounded border border-slate-700 bg-slate-900 p-1.5 text-xs text-white">
              {TEAMS.map((t) => (
                <option key={t.id} value={t.id}>{t.id} — {t.skill} ({t.status})</option>
              ))}
            </select>
          </div>
        )}

        <div className="mt-3 grid grid-cols-3 gap-1.5">
          <button onClick={() => onApprove(inc, { ...rec, km: rec.km, eta: rec.eta }, teamId, routeLabel, riskLabel)} className="rounded bg-green-600 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white hover:bg-green-500">
            Approve
          </button>
          <button onClick={() => setModifying((m) => !m)} className="rounded border border-slate-700 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300 hover:bg-slate-800">
            Modify
          </button>
          <button onClick={() => onReject(inc)} className="rounded border border-red-800 py-1.5 text-[10px] font-bold uppercase tracking-wider text-red-400 hover:bg-slate-800">
            Reject
          </button>
        </div>
        <div className="mt-2 flex items-center gap-1.5 text-[10px] text-slate-600">
          <Lock size={10} /> Human approval required — AI never dispatches autonomously.
        </div>
      </div>
    </div>
  );
}

function VulnerabilityPanel({ incidents }) {
  const bySector = {};
  incidents.forEach((i) => {
    const k = i.sector;
    if (!bySector[k]) bySector[k] = { children: 0, elderly: 0, injured: 0, trapped: 0 };
    bySector[k].children += i.children;
    bySector[k].elderly += i.elderly;
    bySector[k].injured += i.injured;
    bySector[k].trapped += i.trapped;
  });
  const rows = Object.entries(bySector)
    .map(([sector, v]) => ({ sector, ...v, total: v.children + v.elderly + v.injured + v.trapped }))
    .filter((r) => r.total > 0)
    .sort((a, b) => b.total - a.total);
  const top = rows[0];
  return (
    <div>
      <div className="mb-2 flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-sky-400">
        <Users size={12} /> Vulnerability Engine
      </div>
      {top && (
        <div className="rounded border border-purple-800 bg-slate-950 p-3">
          <div className="text-xs uppercase tracking-widest text-slate-500">{top.sector}</div>
          <div className="mt-1 font-mono text-2xl font-bold text-purple-300">{top.total} <span className="text-xs font-normal text-slate-500">vulnerable people</span></div>
          <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] text-slate-400">
            <span>Children <span className="font-mono text-white">{top.children}</span></span>
            <span>Elderly <span className="font-mono text-white">{top.elderly}</span></span>
            <span>Injured <span className="font-mono text-white">{top.injured}</span></span>
            <span>Trapped <span className="font-mono text-white">{top.trapped}</span></span>
          </div>
        </div>
      )}
      <div className="mt-3 space-y-1.5">
        {rows.slice(1, 7).map((r) => (
          <div key={r.sector} className="flex items-center justify-between text-xs">
            <span className="text-slate-400">{r.sector}</span>
            <span className="font-mono text-purple-300">{r.total}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ClusterGrid({ clusters, onView, activeClusterKey }) {
  if (clusters.length === 0) {
    return <p className="text-xs text-slate-500">No correlated report clusters detected right now — incidents are being tracked individually.</p>;
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {clusters.map((c) => (
        <div key={c.id} className={`rounded border p-3 ${activeClusterKey === c.id ? "border-cyan-500" : "border-slate-800"}`}>
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs text-slate-500">{c.id}</span>
            <span className="text-[10px] uppercase tracking-widest text-slate-500">{c.type} · {c.sector}</span>
          </div>
          <div className="mt-2 font-mono text-xs text-slate-400">
            {c.reports} CITIZEN REPORTS
            <div className="my-1 pl-2 text-slate-600">↓ location + time + type + text similarity</div>
            <span className="text-cyan-400">{c.type.toUpperCase()} EVENT {c.id}</span>
          </div>
          <div className="mt-3 grid grid-cols-4 gap-1 text-center">
            <div><div className="font-mono text-base font-bold text-white">{c.reports}</div><div className="text-[9px] uppercase text-slate-500">Reports</div></div>
            <div><div className="font-mono text-base font-bold text-green-400">{c.corroborated}</div><div className="text-[9px] uppercase text-slate-500">Corrob.</div></div>
            <div><div className="font-mono text-base font-bold text-red-400">{c.critical}</div><div className="text-[9px] uppercase text-slate-500">Critical</div></div>
            <div><div className="font-mono text-base font-bold text-cyan-400">{c.confidence}%</div><div className="text-[9px] uppercase text-slate-500">Confidence</div></div>
          </div>
          <button onClick={() => onView(c)} className="mt-3 w-full rounded border border-cyan-700 py-1.5 text-[11px] font-mono uppercase tracking-wider text-cyan-400 hover:bg-slate-900">
            View Cluster
          </button>
        </div>
      ))}
    </div>
  );
}

const MAP_MODES = ["INCIDENTS", "VULNERABILITY", "RESOURCE PRESSURE", "RISK", "EVACUATION"];
const BOTTOM_TABS = ["PEOPLE", "RESOURCES", "RESPONSE", "MISSIONS", "CLUSTERS", "DECISION TRACE", "RISK", "ALERTS"];

/* Builds a deterministic decision timeline for an incident from its own demo data + linked mission, for the Decision Trace tab. */
function buildTrace(inc, mission) {
  let h = 10, m = 31;
  if (/^\d{1,2}:\d{2}$/.test(inc.time)) {
    const p = inc.time.split(":").map(Number);
    h = p[0]; m = p[1];
  }
  const stamp = (off) => {
    const total = h * 60 + m + off;
    const hh = Math.floor(total / 60) % 24, mm = total % 60;
    return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
  };
  const steps = [
    { time: stamp(0), label: "SOS received" },
    { time: stamp(1), label: `${inc.type} classified` },
    { time: stamp(1), label: `${inc.priority} assigned` },
  ];
  if (inc.reports > 1) steps.push({ time: stamp(2), label: `${inc.reports} reports corroborated` });
  if (mission) {
    steps.push({ time: stamp(3), label: `${mission.teamId} recommended` });
    steps.push({ time: stamp(3), label: `${mission.route} selected` });
    steps.push({ time: stamp(4), label: "Human approved" });
    steps.push({ time: stamp(5), label: "Mission dispatched" });
    if (mission.status === "COMPLETED") steps.push({ time: stamp(20), label: "Mission completed" });
  }
  return steps;
}

function DecisionTraceView({ inc, missions }) {
  const [showWhy, setShowWhy] = useState(false);
  if (!inc) return <p className="text-xs text-slate-500">Select an incident to view its decision trace.</p>;
  const mission = missions.find((m) => m.incidentId === inc.id);
  const steps = buildTrace(inc, mission);
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div className="text-[10px] font-mono uppercase tracking-widest text-slate-500">{inc.id} · {inc.sector}</div>
        <button onClick={() => setShowWhy((s) => !s)} className="rounded border border-cyan-700 px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-cyan-400 hover:bg-slate-900">
          Why This Decision?
        </button>
      </div>
      <div>
        {steps.map((s, i) => (
          <div key={i} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span className="font-mono text-[10px] text-slate-500">{s.time}</span>
              <span className="my-1 h-1.5 w-1.5 rounded-full bg-cyan-400" />
              {i < steps.length - 1 && <span className="h-6 w-px bg-slate-700" />}
            </div>
            <div className="pb-4 text-xs text-slate-300">{s.label}</div>
          </div>
        ))}
      </div>
      {showWhy && (
        <div className="mt-1 rounded border border-slate-800 bg-slate-950 p-3 text-xs text-slate-400">
          <div className="mb-1 text-[10px] uppercase tracking-widest text-sky-400">Exact Factors</div>
          <p>
            {inc.priority} assigned with score {inc.score}/100 based on severity, {inc.people} people affected
            {inc.trapped ? ", trapped individuals" : ""}{inc.elderly ? `, ${inc.elderly} elderly` : ""}{inc.injured ? `, ${inc.injured} injured` : ""}.
            {" "}Trust score {inc.trust}% from {inc.reports} corroborating report{inc.reports > 1 ? "s" : ""}.
            {mission ? ` Team ${mission.teamId} chosen for skill match and shortest ETA (${mission.eta} min via ${mission.route}).` : ""}
          </p>
        </div>
      )}
    </div>
  );
}

function BottomTabContent({ tab, incidents, clusters, onViewCluster, activeClusterKey, missions, selected, alerts, onAlertClick }) {
  if (tab === "PEOPLE") {
    const totals = incidents.reduce((a, i) => ({ children: a.children + i.children, elderly: a.elderly + i.elderly, injured: a.injured + i.injured, trapped: a.trapped + i.trapped }), { children: 0, elderly: 0, injured: 0, trapped: 0 });
    return (
      <div className="grid grid-cols-4 gap-4 text-center">
        {[["Children", totals.children, Baby], ["Elderly", totals.elderly, Users], ["Injured", totals.injured, HeartPulse], ["Trapped", totals.trapped, Lock]].map(([l, v, Icon]) => (
          <div key={l} className="rounded border border-slate-800 py-3">
            <Icon className="mx-auto text-cyan-400" size={16} />
            <div className="mt-1 font-mono text-xl font-bold text-white">{v}</div>
            <div className="text-[10px] uppercase tracking-widest text-slate-500">{l}</div>
          </div>
        ))}
      </div>
    );
  }
  if (tab === "RESOURCES") {
    const bars = [["Ambulances", 82], ["Rescue Teams", 71], ["Hospital Capacity", 58], ["Shelter Capacity", 49]];
    const p1Count = incidents.filter((i) => i.priority === "P1").length;
    const availableTeams = TEAMS.filter((t) => t.status === "AVAILABLE").length;
    const shortage = Math.max(0, p1Count - availableTeams);
    return (
      <div>
        <div className="space-y-3">
          {bars.map(([l, v]) => (
            <div key={l}>
              <div className="flex justify-between text-xs text-slate-400"><span>{l}</span><span className="font-mono">{v}%</span></div>
              <div className="mt-1 h-2 w-full rounded bg-slate-800"><div className="h-2 rounded bg-sky-500" style={{ width: `${v}%` }} /></div>
            </div>
          ))}
        </div>
        <div className="mt-4 rounded border border-slate-800 bg-slate-950 p-3">
          <div className="mb-1 text-[10px] font-mono uppercase tracking-widest text-slate-500">Resource Gap</div>
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>P1 incidents: <span className="font-mono text-white">{p1Count}</span></span>
            <span>Available teams: <span className="font-mono text-white">{availableTeams}</span></span>
          </div>
          {shortage > 0 ? (
            <div className="mt-2 font-mono text-sm font-bold text-red-400">SHORTAGE: {shortage} TEAM{shortage > 1 ? "S" : ""}</div>
          ) : (
            <div className="mt-2 font-mono text-sm font-bold text-green-400">RESOURCES SUFFICIENT</div>
          )}
        </div>
      </div>
    );
  }
  if (tab === "RESPONSE") {
    return (
      <div className="flex flex-wrap gap-3">
        {TEAMS.map((t) => (
          <div key={t.id} className="rounded border border-slate-800 px-3 py-2">
            <div className="font-mono text-sm font-bold text-white">{t.id}</div>
            <div className="text-[10px] text-slate-500">{t.skill}</div>
            <div className={`mt-1 text-[10px] font-mono ${t.status === "AVAILABLE" ? "text-green-400" : "text-orange-400"}`}>{t.status}</div>
          </div>
        ))}
      </div>
    );
  }
  if (tab === "MISSIONS") {
    if (!missions || missions.length === 0) {
      return <p className="text-xs text-slate-500">No missions dispatched yet — approve an AI rescue plan from an incident to create one.</p>;
    }
    return (
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {missions.map((m) => (
          <div key={m.id} className="rounded border border-cyan-800 p-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-cyan-400">{m.id}</span>
              <span className="text-[10px] uppercase text-slate-500">{m.status}</span>
            </div>
            <div className="mt-1 text-xs text-white">Team {m.teamId} → {m.sector}</div>
            <div className="mt-1 text-[11px] text-slate-500">{m.route} · {m.risk} RISK · ETA {m.eta} MIN</div>
            <div className="mt-1 text-[10px] text-slate-600">Approved {m.approvedAt}</div>
          </div>
        ))}
      </div>
    );
  }
  if (tab === "CLUSTERS") {
    return <ClusterGrid clusters={clusters} onView={onViewCluster} activeClusterKey={activeClusterKey} />;
  }
  if (tab === "DECISION TRACE") {
    return <DecisionTraceView inc={selected} missions={missions} />;
  }
  if (tab === "RISK") {
    return <p className="text-xs text-slate-400">Risk trend indicates a <span className="text-orange-400 font-semibold">rising</span> trajectory in flood-prone sectors due to sustained rainfall signals. Full trend charts arrive in Analytics (Phase 8).</p>;
  }
  const iconFor = { p1: AlertTriangle, shortage: AlertTriangle, route: MapPin, mission: CheckCircle2 };
  const colorFor = { p1: "text-red-400", shortage: "text-orange-400", route: "text-yellow-300", mission: "text-green-400" };
  return (
    <div className="space-y-2">
      {(!alerts || alerts.length === 0) && <p className="text-xs text-slate-500">No active alerts.</p>}
      {alerts && alerts.map((a) => {
        const Icon = iconFor[a.type] || Bell;
        return (
          <button key={a.id} onClick={() => onAlertClick && onAlertClick(a)} className={`flex w-full items-center gap-2 rounded border border-slate-800 px-3 py-2 text-left text-xs hover:bg-slate-900 ${colorFor[a.type] || "text-slate-300"}`}>
            <Icon size={12} /> {a.text}
          </button>
        );
      })}
    </div>
  );
}

function SituationCockpit({ incidents, stats }) {
  const now = useMemo(() => ({
    p1: stats.p1,
    people: stats.people,
    blockedRoads: 4,
    teams: TEAMS.filter((t) => t.status === "AVAILABLE").length,
  }), [stats.p1, stats.people]);

  const past = useMemo(() => ({
    p1: Math.max(1, Math.round(now.p1 * 0.42)),
    people: Math.max(10, Math.round(now.people * 0.42)),
    blockedRoads: 1,
    teams: now.teams + 3,
  }), [now.p1, now.people, now.teams]);

  const topSector = useMemo(() => {
    const counts = {};
    incidents.forEach((i) => { counts[i.sector] = (counts[i.sector] || 0) + (i.priority === "P1" ? 2 : 1); });
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || "Sector 62";
  }, [incidents]);
  const availTeam = TEAMS.find((t) => t.status === "AVAILABLE");

  const rows = [
    { label: "P1 Incidents", a: past.p1, b: now.p1, badWhenUp: true },
    { label: "People at Risk", a: past.people, b: now.people, badWhenUp: true },
    { label: "Blocked Roads", a: past.blockedRoads, b: now.blockedRoads, badWhenUp: true },
    { label: "Available Teams", a: past.teams, b: now.teams, badWhenUp: false },
  ];
  const deteriorating = now.p1 > past.p1 || now.people > past.people;

  return (
    <GlassPanel className="mb-3 p-4" glow>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-sky-400">
          <Activity size={12} /> Live Situation Intelligence
        </div>
        <div className="flex items-center gap-2">
          {deteriorating && (
            <span className="flex items-center gap-1 rounded border border-red-800 px-2 py-0.5 text-[10px] font-mono uppercase tracking-widest text-red-400">
              <TrendingUp size={11} /> Situation Deteriorating
            </span>
          )}
          <span className="text-[10px] font-mono text-slate-500">15 MIN AGO → NOW</span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {rows.map((r) => {
          const delta = r.b - r.a;
          const pctVal = r.a === 0 ? 100 : Math.round((delta / r.a) * 100);
          const isBad = r.badWhenUp ? delta > 0 : delta < 0;
          return (
            <div key={r.label} className="rounded border border-slate-800 p-3">
              <div className="text-[10px] uppercase tracking-widest text-slate-500">{r.label}</div>
              <div className="mt-1 flex items-baseline gap-1.5 font-mono">
                <span className="text-sm text-slate-500">{r.a}</span>
                <ArrowRight size={10} className="text-slate-600" />
                <span className="text-lg font-bold text-white">{r.b}</span>
              </div>
              <div className={`mt-1 flex items-center gap-1 text-[11px] font-mono ${isBad ? "text-red-400" : "text-green-400"}`}>
                {delta >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                {pctVal >= 0 ? "+" : ""}{pctVal}%
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded border border-slate-800 bg-slate-950 p-3">
          <div className="mb-1 text-[10px] font-mono uppercase tracking-widest text-sky-400">AI Assessment</div>
          <p className="text-xs text-slate-400">
            Situation is deteriorating in {topSector} due to increasing incident concentration and reduced response capacity.
          </p>
        </div>
        <div className="rounded border border-cyan-800 bg-slate-950 p-3">
          <div className="mb-1 text-[10px] font-mono uppercase tracking-widest text-cyan-400">Recommended Action</div>
          <p className="text-xs text-slate-300">Deploy Team {availTeam ? availTeam.id : "R-07"} to {topSector}.</p>
        </div>
      </div>
    </GlassPanel>
  );
}

function CommandBrief({ incidents, stats, onClose }) {
  const worst = useMemo(() => {
    const active = incidents.filter((i) => i.priority !== "SAFE");
    return [...active].sort((a, b) => b.score - a.score)[0] || incidents[0];
  }, [incidents]);
  const p1Count = incidents.filter((i) => i.priority === "P1").length;
  const availableTeams = TEAMS.filter((t) => t.status === "AVAILABLE").length;
  const gap = Math.max(0, p1Count - availableTeams);
  const availTeam = TEAMS.find((t) => t.status === "AVAILABLE");
  const active = incidents.filter((i) => i.priority !== "SAFE");
  const confidence = active.length ? Math.min(97, Math.round(active.reduce((a, i) => a + i.trust, 0) / active.length)) : 80;

  const fields = [
    ["Current Situation", `${p1Count} critical incidents`],
    ["Worst Zone", worst.sector],
    ["People at Risk", stats.people],
    ["Top Threat", `${worst.type}${worst.trapped ? " + trapped individuals" : ""}`],
    ["Resource Gap", gap > 0 ? `${gap} team${gap > 1 ? "s" : ""}` : "None"],
    ["Recommended Action", `Deploy ${availTeam ? availTeam.id : "nearest available team"} to ${worst.sector}`],
    ["Confidence", `${confidence}%`],
  ];
  const briefText = fields.map(([l, v]) => `${l.toUpperCase()}\n${v}`).join("\n\n");

  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(briefText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (e) { /* clipboard unavailable in this context — no-op */ }
  };
  const play = () => {
    if (!("speechSynthesis" in window)) return;
    const utter = new SpeechSynthesisUtterance(briefText.replace(/\n+/g, ". "));
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  };

  return (
    <GlassPanel className="mb-3 p-4" glow>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-sky-400"><Zap size={12} /> 60-Second Command Brief</div>
        <button onClick={onClose} aria-label="Close command brief" className="text-slate-500 hover:text-white"><X size={14} /></button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {fields.map(([l, v]) => (
          <div key={l} className="rounded border border-slate-800 p-3">
            <div className="text-[9px] uppercase tracking-widest text-slate-500">{l}</div>
            <div className="mt-1 font-mono text-sm font-bold text-white">{v}</div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <button onClick={copy} className="flex items-center gap-1.5 rounded border border-slate-700 px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider text-slate-300 hover:bg-slate-800">
          {copied ? <CheckCircle2 size={12} className="text-green-500" /> : <Copy size={12} />} {copied ? "Copied" : "Copy Brief"}
        </button>
        <button onClick={play} className="flex items-center gap-1.5 rounded border border-cyan-700 px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider text-cyan-400 hover:bg-slate-900">
          <Volume2 size={12} /> Play Brief
        </button>
      </div>
    </GlassPanel>
  );
}

function CommandCenter() {
  const { incidents, selectedId, dispatch, stats, missions } = useApp();
  const [mapMode, setMapMode] = useState("INCIDENTS");
  const [tab, setTab] = useState("PEOPLE");
  const [activeClusterKey, setActiveClusterKey] = useState(null);
  const [showBrief, setShowBrief] = useState(false);
  const selected = incidents.find((i) => i.id === selectedId) || incidents[0];

  const approveMission = (inc, rec, teamId, routeLabel, riskLabel) => {
    const mission = {
      id: `RX-${1000 + Math.floor(Math.random() * 900)}`,
      incidentId: inc.id,
      teamId,
      sector: inc.sector,
      eta: rec.eta,
      km: rec.km,
      route: routeLabel,
      risk: riskLabel,
      status: "ACCEPTED",
      approvedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    dispatch({ type: "ADD_MISSION", mission });
  };
  const rejectPlan = (inc) => dispatch({ type: "REJECT_PLAN", id: inc.id });

  const clusters = useMemo(() => {
    const groups = {};
    incidents.forEach((i) => {
      const key = `${i.sector}__${i.type}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(i);
    });
    return Object.entries(groups)
      .filter(([, arr]) => arr.length > 1)
      .map(([, arr], idx) => {
        const reports = arr.reduce((a, i) => a + i.reports, 0);
        const corroborated = Math.max(1, reports - Math.ceil(reports * 0.13));
        const critical = arr.filter((i) => i.priority === "P1").length;
        const confidence = Math.round(arr.reduce((a, i) => a + i.trust, 0) / arr.length);
        return { id: `F-${100 + idx}`, sector: arr[0].sector, type: arr[0].type, reports, corroborated, critical, confidence, memberIds: arr.map((i) => i.id) };
      })
      .sort((a, b) => b.reports - a.reports);
  }, [incidents]);

  const highlightIds = useMemo(() => {
    const c = clusters.find((c) => c.id === activeClusterKey);
    return c ? c.memberIds : [];
  }, [clusters, activeClusterKey]);

  const viewCluster = (c) => {
    setActiveClusterKey(c.id);
    setTab("CLUSTERS");
    dispatch({ type: "SELECT_INCIDENT", id: c.memberIds[0] });
  };

  const alerts = useMemo(() => {
    const list = [];
    incidents.filter((i) => i.priority === "P1").forEach((i) =>
      list.push({ id: `p1-${i.id}`, type: "p1", text: `P1 INCIDENT ESCALATED — ${i.sector} (${i.id})`, incidentId: i.id })
    );
    const p1Count = incidents.filter((i) => i.priority === "P1").length;
    const availableTeams = TEAMS.filter((t) => t.status === "AVAILABLE").length;
    if (p1Count > availableTeams) {
      list.push({ id: "shortage", type: "shortage", text: `RESOURCE SHORTAGE — ${p1Count - availableTeams} team(s) short for active P1s` });
    }
    incidents.filter((i) => i.conflict).forEach((i) =>
      list.push({ id: `route-${i.id}`, type: "route", text: `ROUTE ACCESSIBILITY CHANGED — ${i.sector} (${i.id})`, incidentId: i.id })
    );
    missions.filter((m) => m.status === "COMPLETED").forEach((m) =>
      list.push({ id: `done-${m.id}`, type: "mission", text: `MISSION COMPLETED — ${m.id} (${m.sector})`, incidentId: m.incidentId })
    );
    return list;
  }, [incidents, missions]);

  const handleAlertClick = (a) => {
    if (a.type === "shortage") { setTab("RESOURCES"); return; }
    if (a.type === "mission") { dispatch({ type: "SET_VIEW", view: "rescue" }); return; }
    if (a.incidentId) {
      dispatch({ type: "SELECT_INCIDENT", id: a.incidentId });
      setMapMode("INCIDENTS");
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-3 py-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-mono text-lg font-bold tracking-widest text-white">RESQ-X COMMAND CENTER</h1>
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-red-400">
            <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" /> DISASTER ACTIVE
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => dispatch({ type: "SET_VIEW", view: "mission" })}
            className="flex items-center gap-1.5 rounded border border-slate-700 px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider text-slate-300 hover:bg-slate-800"
          >
            <Maximize size={12} /> Mission Control
          </button>
          <button
            onClick={() => setShowBrief((s) => !s)}
            className="flex items-center gap-1.5 rounded border border-cyan-700 px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider text-cyan-400 hover:bg-slate-900"
          >
            <Zap size={12} /> {showBrief ? "Hide" : "Generate"} Command Brief
          </button>
        </div>
      </div>

      {showBrief && <CommandBrief incidents={incidents} stats={stats} onClose={() => setShowBrief(false)} />}

      <GlassPanel className="mb-3 flex flex-wrap overflow-x-auto">
        <MetricTile label="P1 Critical" value={stats.p1} accent="text-red-400" icon={AlertTriangle} />
        <MetricTile label="People at Risk" value={stats.people} accent="text-orange-400" icon={Users} />
        <MetricTile label="Active SOS" value={stats.active} accent="text-cyan-400" icon={Siren} />
        <MetricTile label="Teams" value={9} accent="text-sky-400" icon={Truck} />
        <MetricTile label="Ambulances" value={stats.ambulances} accent="text-sky-400" icon={Ambulance} />
        <MetricTile label="Shelter" value={stats.shelter} suffix="%" accent="text-green-400" icon={Home} />
      </GlassPanel>

      <SituationCockpit incidents={incidents} stats={stats} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 h-[720px]">
        {/* MAP PANEL - 70% */}
        <GlassPanel className="lg:col-span-8 flex flex-col p-0 overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b border-[#1e293b]/60 bg-[#060913]/40 p-3 backdrop-blur-sm z-10 absolute top-0 left-0 right-0">
            {MAP_MODES.map((m) => (
              <button key={m} onClick={() => setMapMode(m)} className={`rounded-full px-4 py-1.5 text-[10px] font-mono uppercase tracking-widest transition-all ${mapMode === m ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 shadow-[0_0_10px_rgba(34,211,238,0.1)]" : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"}`}>
                {m}
              </button>
            ))}
            {highlightIds.length > 0 && (
              <button onClick={() => setActiveClusterKey(null)} className="ml-auto flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-mono uppercase tracking-widest text-cyan-400 hover:text-white bg-cyan-900/20 border border-cyan-800 transition-colors">
                <X size={12} /> Clear Cluster
              </button>
            )}
          </div>
          <div className="flex-1 w-full h-full">
            <GISMap incidents={incidents} selectedId={selectedId} onSelect={(id) => dispatch({ type: "SELECT_INCIDENT", id })} mode={mapMode} highlightIds={highlightIds} />
          </div>
        </GlassPanel>

        {/* INTELLIGENCE PANEL - 30% */}
        <div className="lg:col-span-4 flex flex-col gap-4 h-[720px]">
          <GlassPanel className="flex-[0.4] overflow-y-auto p-0 flex flex-col">
            <div className="sticky top-0 bg-[#0f172a]/95 backdrop-blur-md z-10 border-b border-[#1e293b]/60 px-5 py-3 text-[10px] font-mono uppercase tracking-[0.2em] text-slate-500 flex justify-between items-center">
              <span>Incidents</span>
              <span className="text-cyan-400 font-bold bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">{incidents.length}</span>
            </div>
            <div className="flex flex-col">
              {incidents.map((inc) => (
                <IncidentRow key={inc.id} inc={inc} active={inc.id === selectedId} onClick={() => dispatch({ type: "SELECT_INCIDENT", id: inc.id })} />
              ))}
            </div>
          </GlassPanel>

          <GlassPanel className="flex-[0.6] overflow-y-auto p-5">
            {mapMode === "VULNERABILITY" ? (
              <VulnerabilityPanel incidents={incidents} />
            ) : (
              <>
                <div className="mb-4 flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.2em] text-indigo-400">
                  <Zap size={14} className="text-indigo-400 drop-shadow-[0_0_5px_rgba(129,140,248,0.5)]" /> AI Explainable Priority
                </div>
                {selected && <ExplainPriority inc={selected} />}
                {selected && <TrustPanel inc={selected} />}
                {selected && <RescuePlanner inc={selected} missions={missions} onApprove={approveMission} onReject={rejectPlan} />}
              </>
            )}
          </GlassPanel>
        </div>
      </div>

      <GlassPanel className="mt-3 p-4">
        <div className="mb-3 flex flex-wrap gap-1">
          {BOTTOM_TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`rounded px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider ${tab === t ? "bg-slate-800 text-cyan-400" : "text-slate-500 hover:text-white"}`}>
              {t}
            </button>
          ))}
        </div>
        <BottomTabContent tab={tab} incidents={incidents} clusters={clusters} onViewCluster={viewCluster} activeClusterKey={activeClusterKey} missions={missions} selected={selected} alerts={alerts} onAlertClick={handleAlertClick} />
      </GlassPanel>
    </div>
  );
}

/* ---------------------------- CITIZEN SOS ---------------------------- */
function Stepper({ label, value, onChange, icon: Icon }) {
  return (
    <div className="flex items-center justify-between rounded border border-slate-800 px-3 py-2">
      <div className="flex items-center gap-2 text-xs text-slate-300"><Icon size={13} className="text-cyan-400" /> {label}</div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => onChange(Math.max(0, value - 1))} className="flex h-6 w-6 items-center justify-center rounded bg-slate-800 text-white"><Minus size={12} /></button>
        <span className="w-4 text-center font-mono text-sm text-white">{value}</span>
        <button type="button" onClick={() => onChange(value + 1)} className="flex h-6 w-6 items-center justify-center rounded bg-slate-800 text-white"><Plus size={12} /></button>
      </div>
    </div>
  );
}

const SOS_STEPS = ["SOS RECEIVED", "LOCATION RECEIVED", "AI TRIAGED", "AUTHORITY ALERTED", "TEAM ASSIGNING"];
const AI_STEPS = ["Disaster classification", "Location analysis", "People assessment", "Vulnerability assessment", "Evidence evaluation", "Priority calculation"];
const EXAMPLE_TEXT = "Paani first floor tak aa gaya hai, hum 5 log hain aur dadi ki tabiyat kharab hai.";

function CitizenSOS() {
  const { dispatch: appDispatch } = useApp();
  const [online, setOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);
  const [queued, setQueued] = useState(false);
  const [synced, setSynced] = useState(false);
  const [form, setForm] = useState({ type: "Flood", adults: 1, children: 0, elderly: 0, injured: 0, trapped: 0, special: 0, desc: "", medical: false });
  const [loc, setLoc] = useState(null);
  const [locStatus, setLocStatus] = useState("idle");
  const [submitted, setSubmitted] = useState(false);
  const [stepIdx, setStepIdx] = useState(-1);
  const [result, setResult] = useState(null);
  const [team, setTeam] = useState(null);
  const [aiRunning, setAiRunning] = useState(false);
  const [aiStepIdx, setAiStepIdx] = useState(-1);
  const [extraction, setExtraction] = useState(null);

  useEffect(() => {
    const on = () => { setOnline(true); if (queued) { setSynced(true); setQueued(false); } };
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, [queued]);

  const getLocation = () => {
    setLocStatus("loading");
    if (!navigator.geolocation) {
      setLoc({ lat: 28.4744, lng: 77.5040, demo: true });
      setLocStatus("done");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => { setLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude, demo: false }); setLocStatus("done"); },
      () => { setLoc({ lat: 28.4744, lng: 77.5040, demo: true }); setLocStatus("done"); },
      { timeout: 4000 }
    );
  };

  const runAIAnalysis = () => {
    setAiRunning(true);
    setAiStepIdx(0);
    setExtraction(null);
    let i = 0;
    const iv = setInterval(() => {
      i += 1;
      setAiStepIdx(i);
      if (i >= AI_STEPS.length - 1) {
        clearInterval(iv);
        const ex = extractReport(form.desc);
        setExtraction(ex);
        setAiRunning(false);
        setForm((f) => ({
          ...f,
          type: ex.disaster || f.type,
          elderly: ex.elderly ? Math.max(f.elderly, 1) : f.elderly,
          medical: ex.medical || f.medical,
        }));
      }
    }, 420);
  };

  const submit = (e) => {
    e.preventDefault();
    if (!online) {
      try { localStorage.setItem("resqx_offline_sos", JSON.stringify({ form, ts: Date.now() })); } catch (err) {}
      setQueued(true);
      return;
    }
    const people = Number(form.adults) + Number(form.children) + Number(form.elderly) + Number(form.injured);
    const { score, priority } = priorityFromForm({ ...form, people });
    setSubmitted(true);
    setStepIdx(0);
    let i = 0;
    const iv = setInterval(() => {
      i += 1;
      setStepIdx(i);
      if (i >= SOS_STEPS.length - 1) {
        clearInterval(iv);
        setResult({ score, priority, people });
        const t = TEAMS.find((t) => t.status === "AVAILABLE") || TEAMS[0];
        setTimeout(() => setTeam({ id: t.id, eta: 6 + Math.floor(Math.random() * 6) }), 900);
        appDispatch({
          type: "ADD_INCIDENT",
          incident: {
            id: `IN-${9000 + Math.floor(Math.random() * 900)}`,
            sector: "Sector 62",
            x: 46, y: 40,
            type: form.type,
            priority,
            score,
            people,
            elderly: Number(form.elderly),
            children: Number(form.children),
            injured: Number(form.injured),
            trapped: Number(form.trapped),
            trust: 88,
            status: "TEAM ASSIGNING",
            reports: 1,
            time: "now",
          },
        });
      }
    }, 650);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className={`mb-4 flex items-center gap-2 rounded border px-3 py-2 text-xs font-mono ${online ? "border-green-800 text-green-400" : "border-orange-800 text-orange-400"}`}>
        {online ? <Wifi size={13} /> : <WifiOff size={13} />}
        {online ? "NETWORK CONNECTED" : "OFFLINE MODE — SOS WILL BE QUEUED LOCALLY (no mesh network, local queue only)"}
      </div>

      {queued && !synced && (
        <GlassPanel className="mb-4 p-4 text-center">
          <div className="font-mono text-sm text-orange-400">⚠ OFFLINE MODE</div>
          <div className="mt-1 text-xs text-slate-400">SOS SAVED LOCALLY — WAITING FOR NETWORK...</div>
        </GlassPanel>
      )}
      {synced && (
        <GlassPanel className="mb-4 p-4 text-center">
          <div className="font-mono text-sm text-green-400">✓ SOS SYNCHRONIZED</div>
        </GlassPanel>
      )}

      {!submitted ? (
        <GlassPanel className="p-6 md:p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500/10 border border-red-500/20 shadow-[0_0_30px_rgba(239,68,68,0.2)] mb-4">
              <Siren className="text-red-500 animate-pulse" size={28} />
            </div>
            <h1 className="font-sans text-2xl font-bold tracking-wide text-white">Emergency SOS</h1>
            <p className="text-slate-400 text-sm mt-1">Report your situation to the nearest available rescue teams.</p>
          </div>
          <form onSubmit={submit} className="space-y-6">
            <div>
              <div className="mb-2 text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold">Disaster Type</div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {["Flood", "Fire", "Earthquake", "Medical", "Landslide", "Other"].map((t) => (
                  <button type="button" key={t} onClick={() => setForm((f) => ({ ...f, type: t }))}
                    className={`rounded-xl border px-3 py-3 text-xs font-semibold transition-all duration-200 ${form.type === t ? "border-cyan-500/50 bg-cyan-500/10 text-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.1)]" : "border-[#1e293b]/60 bg-[#0f172a]/40 text-slate-400 hover:border-slate-600 hover:bg-[#1e293b]/40"}`}>
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#1e293b]/60 bg-[#060913]/40 p-4">
              <div className="mb-3 text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold">People Involved</div>
              <div className="grid grid-cols-2 gap-3">
                <Stepper label="Adults" value={form.adults} onChange={(v) => setForm((f) => ({ ...f, adults: v }))} icon={Users} />
                <Stepper label="Children" value={form.children} onChange={(v) => setForm((f) => ({ ...f, children: v }))} icon={Baby} />
                <Stepper label="Elderly" value={form.elderly} onChange={(v) => setForm((f) => ({ ...f, elderly: v }))} icon={Users} />
                <Stepper label="Injured" value={form.injured} onChange={(v) => setForm((f) => ({ ...f, injured: v }))} icon={HeartPulse} />
                <Stepper label="Trapped" value={form.trapped} onChange={(v) => setForm((f) => ({ ...f, trapped: v }))} icon={Lock} />
                <Stepper label="Special Needs" value={form.special} onChange={(v) => setForm((f) => ({ ...f, special: v }))} icon={Shield} />
              </div>
            </div>

            <div>
              <div className="mb-2 text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold">Location</div>
              <button type="button" onClick={getLocation} className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#1e293b]/60 bg-[#0f172a]/60 py-3.5 text-xs font-semibold text-cyan-400 hover:bg-[#1e293b]/40 transition-colors">
                {locStatus === "loading" ? <Loader2 size={16} className="animate-spin" /> : <Navigation size={16} />}
                {loc ? `LOCATION CAPTURED ${loc.demo ? "(demo fallback)" : ""}` : "USE MY CURRENT LOCATION"}
              </button>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold">
                <span>Description</span>
                <button type="button" onClick={() => setForm((f) => ({ ...f, desc: EXAMPLE_TEXT }))} className="normal-case tracking-normal text-cyan-400 hover:text-cyan-300">
                  Load Example
                </button>
              </div>
              <textarea
                value={form.desc}
                onChange={(e) => setForm((f) => ({ ...f, desc: e.target.value, medical: /tabiyat|medical|hospital|heart/i.test(e.target.value) }))}
                placeholder="e.g. The water reached the first floor, we are 5 people and grandmother is not well."
                rows={3}
                className="w-full rounded-xl border border-[#1e293b]/60 bg-[#060913]/60 p-4 text-sm text-slate-200 placeholder-slate-600 focus:border-cyan-500/50 focus:bg-[#0f172a]/80 focus:outline-none focus:ring-1 focus:ring-cyan-500/50 transition-all"
              />

              <button
                type="button"
                onClick={runAIAnalysis}
                disabled={!form.desc || aiRunning}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 py-3 text-xs font-bold text-indigo-400 hover:bg-indigo-500/20 disabled:opacity-40 transition-all"
              >
                {aiRunning ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
                {aiRunning ? "AI IS ANALYZING..." : "ANALYZE WITH AI"}
              </button>

              {aiRunning && (
                <div className="mt-3 space-y-1.5 rounded-xl border border-[#1e293b]/60 bg-[#060913]/40 p-4">
                  {AI_STEPS.map((s, i) => (
                    <div key={s} className="flex items-center gap-3 text-[11px] font-mono tracking-wider">
                      {i < aiStepIdx ? <CheckCircle2 size={14} className="text-emerald-500" /> : i === aiStepIdx ? <Loader2 size={14} className="animate-spin text-indigo-400" /> : <Clock size={12} className="text-slate-700" />}
                      <span className={i <= aiStepIdx ? "text-slate-300" : "text-slate-600"}>{s}</span>
                    </div>
                  ))}
                </div>
              )}

              <AnimatePresence>
                {extraction && !aiRunning && (
                  <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-3 rounded-xl border border-indigo-500/30 bg-indigo-500/5 p-4 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none"><Zap size={64} className="text-indigo-400" /></div>
                    <div className="mb-2 text-[10px] font-mono uppercase tracking-[0.2em] text-indigo-400 font-bold">AI Extracted Report</div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2 font-mono text-[11px] text-slate-300 relative z-10">
                      <span className="text-slate-500">Disaster:</span><span className="text-white">{extraction.disaster || "Unclear"}</span>
                      <span className="text-slate-500">People:</span><span className="text-white">{extraction.people ?? "Not stated"}</span>
                      <span className="text-slate-500">Elderly:</span><span className="text-white">{extraction.elderly ? "Present" : "None mentioned"}</span>
                      <span className="text-slate-500">Medical:</span><span className="text-white">{extraction.medical ? "YES" : "No"}</span>
                      <span className="text-slate-500">Trapped:</span><span className="text-white">{extraction.trapped ? "Possible" : "No"}</span>
                      <span className="text-slate-500">Severity:</span>
                      <span className={extraction.severity === "CRITICAL" ? "text-red-400 font-bold" : extraction.severity === "HIGH" ? "text-amber-400 font-bold" : "text-yellow-400"}>{extraction.severity}</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="flex gap-3">
              <button type="button" className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#1e293b]/60 bg-[#0f172a]/40 py-3.5 text-xs font-semibold text-slate-300 hover:bg-[#1e293b]/40 transition-colors">
                <Camera size={16} /> Photo
              </button>
              <button type="button" className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#1e293b]/60 bg-[#0f172a]/40 py-3.5 text-xs font-semibold text-slate-300 hover:bg-[#1e293b]/40 transition-colors">
                <Mic size={16} /> Voice
              </button>
            </div>

            <button type="submit" className="relative w-full rounded-xl bg-red-600 py-4 text-sm font-bold uppercase tracking-[0.2em] text-white hover:bg-red-500 transition-all shadow-[0_0_30px_rgba(239,68,68,0.25)] hover:shadow-[0_0_40px_rgba(239,68,68,0.4)] active:scale-[0.98]">
              <span className="relative z-10 flex items-center justify-center gap-2">
                <AlertTriangle size={16} /> SEND EMERGENCY SOS
              </span>
            </button>
          </form>
        </GlassPanel>
      ) : (
        <GlassPanel className="p-6 md:p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-cyan-500/10 border border-cyan-500/20 shadow-[0_0_30px_rgba(34,211,238,0.2)] mb-4">
              <Siren className="text-cyan-400" size={28} />
            </div>
            <h2 className="font-sans text-2xl font-bold tracking-wide text-white">SOS Broadcasted</h2>
            <p className="text-slate-400 text-sm mt-1">Stay calm. Rescue operations are coordinating.</p>
          </div>
          
          <div className="space-y-4 mb-6">
            {SOS_STEPS.map((s, i) => (
              <div key={s} className={`flex items-center gap-4 rounded-xl border p-4 transition-all duration-300 ${i <= stepIdx ? "border-cyan-500/30 bg-[#0f172a]/60 shadow-[0_0_15px_rgba(34,211,238,0.05)]" : "border-[#1e293b]/40 bg-[#060913]/30 opacity-50"}`}>
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 border border-slate-700">
                  {i < stepIdx || (i === stepIdx && result) ? <CheckCircle2 size={16} className="text-emerald-500" /> : i === stepIdx ? <Loader2 size={16} className="animate-spin text-cyan-400" /> : <Clock size={14} className="text-slate-600" />}
                </div>
                <span className={`text-sm font-semibold tracking-wide ${i <= stepIdx ? "text-slate-200" : "text-slate-600"}`}>{s}</span>
              </div>
            ))}
          </div>

          <AnimatePresence>
            {result && (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="mt-6 rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-5 relative overflow-hidden">
                <div className="absolute -right-4 -top-4 opacity-10"><Zap size={100} className="text-indigo-400" /></div>
                <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-indigo-400 font-bold mb-3">AI Triage Result</div>
                <div className="flex items-center justify-between relative z-10">
                  <PBadge p={result.priority} size="lg" />
                  <div className="flex flex-col items-end">
                    <span className="font-mono text-3xl font-light text-white">{result.score}<span className="text-lg text-slate-500 font-medium">/100</span></span>
                    <span className="text-[10px] text-slate-400 uppercase tracking-widest">CRITICALITY SCORE</span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {team && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center relative overflow-hidden">
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay"></div>
                <div className="relative z-10">
                  <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-emerald-500/20 text-emerald-400 mb-3">
                    <Ambulance size={24} />
                  </div>
                  <div className="font-mono text-2xl font-bold text-emerald-400 tracking-wider">TEAM {team.id}</div>
                  <div className="text-xs uppercase tracking-[0.2em] text-slate-300 font-semibold mt-1">Status: En Route</div>
                  <div className="mt-3 inline-block rounded-full bg-emerald-950/50 px-4 py-2 font-mono text-sm text-emerald-300 border border-emerald-500/30">
                    ETA: {String(team.eta).padStart(2, "0")} MIN
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </GlassPanel>
      )}
    </div>
  );
}

/* ---------------------------- RESCUE OPS (Team Dashboard + Hospitals + Shelters + Volunteers) ---------------------------- */
const MISSION_STAGES = ["ACCEPTED", "EN ROUTE", "ON SITE", "RESCUE", "COMPLETED"];
const OPS_TABS = ["TEAM DASHBOARD", "HOSPITALS", "SHELTERS", "VOLUNTEERS"];

function StageStepper({ current }) {
  const idx = MISSION_STAGES.indexOf(current);
  return (
    <div className="flex items-center gap-1 overflow-x-auto pb-2">
      {MISSION_STAGES.map((s, i) => (
        <React.Fragment key={s}>
          <div className={`flex flex-col items-center gap-2 ${i <= idx ? "text-cyan-400" : "text-slate-600"}`}>
            <div className={`flex h-4 w-4 items-center justify-center rounded-full border-2 ${i <= idx ? "border-cyan-400 bg-[#0f172a] shadow-[0_0_10px_rgba(34,211,238,0.5)]" : "border-[#1e293b] bg-[#060913]"}`}>
              {i < idx && <div className="h-1.5 w-1.5 rounded-full bg-cyan-400" />}
              {i === idx && <div className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />}
            </div>
            <span className="whitespace-nowrap text-[9px] font-mono uppercase tracking-[0.2em]">{s}</span>
          </div>
          {i < MISSION_STAGES.length - 1 && <div className={`h-[2px] w-8 sm:w-16 rounded-full ${i < idx ? "bg-cyan-500/50" : "bg-[#1e293b]/60"}`} />}
        </React.Fragment>
      ))}
    </div>
  );
}

function AfterAction({ mission, inc }) {
  const dispatchMin = 2;
  const travelMin = Math.max(1, mission.eta - dispatchMin);
  const rescueMin = 7;
  const totalMin = dispatchMin + travelMin + rescueMin;
  const lesson = inc.trapped
    ? "Trapped-victim reports added verification time before dispatch."
    : mission.risk === "HIGH"
    ? "Road accessibility caused a response delay."
    : "Response proceeded within the expected time envelope.";
  const recommendation = inc.type === "Flood"
    ? `Pre-position one flood rescue team near ${inc.sector} during high-risk rainfall.`
    : `Maintain current team distribution near ${inc.sector}.`;

  return (
    <div className="mt-4 rounded border border-green-800 bg-slate-950 p-4">
      <div className="mb-2 flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-green-400">
        <CheckCircle2 size={12} /> Mission Complete — After-Action
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div><div className="text-[9px] uppercase text-slate-500">People Assisted</div><div className="font-mono text-lg font-bold text-white">{inc.people}</div></div>
        <div><div className="text-[9px] uppercase text-slate-500">Response Time</div><div className="font-mono text-lg font-bold text-white">{totalMin} MIN</div></div>
        <div><div className="text-[9px] uppercase text-slate-500">Dispatch</div><div className="font-mono text-lg font-bold text-white">{dispatchMin} MIN</div></div>
        <div><div className="text-[9px] uppercase text-slate-500">Travel + Rescue</div><div className="font-mono text-lg font-bold text-white">{travelMin + rescueMin} MIN</div></div>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <div className="rounded border border-slate-800 bg-slate-900 p-3 text-xs text-slate-400">
          <div className="mb-1 text-[10px] uppercase tracking-widest text-sky-400">AI Lesson</div>
          {lesson}
        </div>
        <div className="rounded border border-cyan-800 bg-slate-900 p-3 text-xs text-slate-300">
          <div className="mb-1 text-[10px] uppercase tracking-widest text-cyan-400">Future Recommendation</div>
          {recommendation}
        </div>
      </div>
    </div>
  );
}

function TeamDashboard({ missions, incidents, dispatch }) {
  const [selId, setSelId] = useState(missions[0] ? missions[0].id : null);
  useEffect(() => {
    if ((!selId || !missions.find((m) => m.id === selId)) && missions[0]) setSelId(missions[0].id);
  }, [missions, selId]);

  if (missions.length === 0) {
    return (
      <div className="rounded border border-slate-800 bg-slate-950 p-8 text-center text-sm text-slate-500">
        No active missions yet. Approve an AI rescue plan from the Command Center to see it here.
      </div>
    );
  }

  const mission = missions.find((m) => m.id === selId) || missions[0];
  const inc = mission ? incidents.find((i) => i.id === mission.incidentId) : null;
  const medicalNeeds = inc && (inc.injured > 0 || inc.trapped > 0) ? "Medical support required" : "No acute medical needs reported";

  const advance = () => {
    const idx = MISSION_STAGES.indexOf(mission.status);
    const next = MISSION_STAGES[Math.min(MISSION_STAGES.length - 1, idx + 1)];
    dispatch({ type: "ADVANCE_MISSION", id: mission.id, nextStatus: next });
  };
  const backup = () => dispatch({ type: "REQUEST_BACKUP", id: mission.id });

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <GlassPanel className="lg:col-span-4 max-h-[500px] overflow-y-auto p-0">
        <div className="sticky top-0 z-10 border-b border-[#1e293b]/60 bg-[#0f172a]/95 backdrop-blur-md px-4 py-3 text-[10px] font-mono uppercase tracking-[0.2em] text-slate-500 flex justify-between items-center">
          <span>Active Missions</span>
          <span className="text-cyan-400 font-bold bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">{missions.length}</span>
        </div>
        {missions.map((m) => (
          <button key={m.id} onClick={() => setSelId(m.id)} className={`w-full border-b border-[#1e293b]/60 px-4 py-3.5 text-left transition-all duration-200 ${m.id === selId ? "bg-white/[0.04] border-l-2 border-l-cyan-400 pl-[14px]" : "hover:bg-white/[0.02] border-l-2 border-l-transparent"}`}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-sm font-bold text-cyan-400">{m.id}</span>
              <span className="text-[9px] uppercase tracking-widest text-slate-400 bg-[#060913]/50 px-2 py-1 rounded border border-[#1e293b]">{m.status}</span>
            </div>
            <div className="mt-2 text-xs text-slate-200"><span className="text-slate-500">Team {m.teamId}</span> → {m.sector}</div>
            {m.backup && <div className="mt-2 text-[10px] font-mono tracking-widest text-orange-400 animate-pulse bg-orange-500/10 border border-orange-500/20 inline-block px-2 py-0.5 rounded">BACKUP REQUESTED</div>}
          </button>
        ))}
      </GlassPanel>

      {mission && inc && (
        <GlassPanel className="lg:col-span-8 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-mono text-lg font-bold text-white">TEAM {mission.teamId}</div>
              <div className="font-mono text-[11px] text-slate-500">MISSION {mission.id}</div>
            </div>
            <PBadge p={inc.priority} size="lg" />
          </div>

          <div className="mt-4"><StageStepper current={mission.status} /></div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded border border-slate-800 p-2.5"><div className="text-[9px] uppercase text-slate-500">Location</div><div className="mt-1 text-xs text-white">{inc.sector}</div></div>
            <div className="rounded border border-slate-800 p-2.5"><div className="text-[9px] uppercase text-slate-500">People</div><div className="mt-1 font-mono text-xs text-white">{inc.people}</div></div>
            <div className="rounded border border-slate-800 p-2.5"><div className="text-[9px] uppercase text-slate-500">Route</div><div className="mt-1 text-xs text-white">{mission.route}</div></div>
            <div className="rounded border border-slate-800 p-2.5"><div className="text-[9px] uppercase text-slate-500">ETA</div><div className="mt-1 font-mono text-xs text-white">{mission.eta} MIN</div></div>
          </div>

          <div className="mt-3 rounded border border-slate-800 bg-slate-950 p-3 text-xs text-slate-400">
            <span className="text-slate-500">Medical needs:</span> {medicalNeeds}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {mission.status !== "COMPLETED" ? (
              <button onClick={advance} className="rounded bg-cyan-600 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-cyan-500">
                Advance to {MISSION_STAGES[MISSION_STAGES.indexOf(mission.status) + 1]}
              </button>
            ) : (
              <span className="flex items-center gap-1.5 rounded border border-green-800 px-3 py-2 text-xs font-mono text-green-400">
                <CheckCircle2 size={13} /> Mission Completed
              </span>
            )}
            <button onClick={backup} disabled={mission.backup} className="rounded border border-orange-700 px-4 py-2 text-xs font-bold uppercase tracking-wider text-orange-400 hover:bg-slate-900 disabled:opacity-40">
              {mission.backup ? "Backup Requested" : "Need Backup"}
            </button>
          </div>

          {mission.status === "COMPLETED" && <AfterAction mission={mission} inc={inc} />}
        </GlassPanel>
      )}
    </div>
  );
}

function HospitalIntel({ referenceInc }) {
  const rows = useMemo(() => {
    return HOSPITALS.map((h) => ({
      ...h,
      km: referenceInc ? +(Math.hypot(h.x - referenceInc.x, h.y - referenceInc.y) * 0.18).toFixed(1) : null,
    })).sort((a, b) => (a.km ?? 0) - (b.km ?? 0));
  }, [referenceInc]);
  const best = rows[0];
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {rows.map((h) => (
        <GlassPanel key={h.name} className={`p-4 ${h.name === best.name ? "border-cyan-600" : ""}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-white">{h.name}</span>
            {h.name === best.name && <span className="whitespace-nowrap rounded border border-cyan-700 px-1.5 py-0.5 text-[9px] font-mono uppercase text-cyan-400">Recommended</span>}
          </div>
          <div className="mt-2 space-y-1 text-xs text-slate-400">
            <div>Distance: <span className="font-mono text-white">{h.km ?? "—"} km</span></div>
            <div>{h.capacity}</div>
            <div>Available beds: <span className="font-mono text-white">{h.beds}</span></div>
            <div>Trauma support: <span className={h.trauma ? "text-green-400" : "text-slate-500"}>{h.trauma ? "Yes" : "No"}</span></div>
          </div>
        </GlassPanel>
      ))}
    </div>
  );
}

function ShelterIntel({ referenceInc }) {
  const rows = useMemo(() => {
    return SHELTERS.map((s) => {
      const km = referenceInc ? +(Math.hypot(s.x - referenceInc.x, s.y - referenceInc.y) * 0.18).toFixed(1) : null;
      const remaining = s.capacity - s.occupancy;
      const pctFull = Math.round((s.occupancy / s.capacity) * 100);
      return { ...s, km, remaining, pctFull };
    }).sort((a, b) => b.remaining - a.remaining);
  }, [referenceInc]);
  const safest = rows[0];
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {rows.map((s) => (
        <GlassPanel key={s.name} className={`p-4 ${s.name === safest.name ? "border-cyan-600" : ""}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-white">{s.name}</span>
            {s.name === safest.name && <span className="whitespace-nowrap rounded border border-cyan-700 px-1.5 py-0.5 text-[9px] font-mono uppercase text-cyan-400">Safest Available</span>}
          </div>
          <div className="mt-2 text-xs text-slate-400">Distance: <span className="font-mono text-white">{s.km ?? "—"} km</span></div>
          <div className="mt-2">
            <div className="flex justify-between text-[11px] text-slate-400"><span>Occupancy</span><span className="font-mono">{s.occupancy}/{s.capacity}</span></div>
            <div className="mt-1 h-2 w-full rounded bg-slate-800">
              <div className={`h-2 rounded ${s.pctFull > 85 ? "bg-red-500" : s.pctFull > 60 ? "bg-orange-500" : "bg-green-500"}`} style={{ width: `${s.pctFull}%` }} />
            </div>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">Remaining capacity: <span className="font-mono text-white">{s.remaining}</span></div>
        </GlassPanel>
      ))}
    </div>
  );
}

function VolunteerCoord({ volunteers, dispatch }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {volunteers.map((v) => (
        <GlassPanel key={v.id} className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-white">{v.name}</span>
            <span className={`text-[10px] font-mono uppercase ${v.status === "AVAILABLE" ? "text-green-400" : "text-slate-500"}`}>{v.status}</span>
          </div>
          <div className="mt-2 space-y-1 text-xs text-slate-400">
            <div>{v.skill}</div>
            <div>{v.sector} · {v.distanceKm} km</div>
          </div>
          <button
            onClick={() => dispatch({ type: "ASSIGN_VOLUNTEER", id: v.id })}
            disabled={v.status !== "AVAILABLE"}
            className="mt-3 w-full rounded border border-cyan-700 py-1.5 text-[11px] font-mono uppercase tracking-wider text-cyan-400 hover:bg-slate-900 disabled:opacity-30"
          >
            {v.status === "AVAILABLE" ? "Assign" : "Assigned"}
          </button>
        </GlassPanel>
      ))}
    </div>
  );
}

function RescueOps() {
  const { incidents, missions, volunteers, dispatch } = useApp();
  const [opsTab, setOpsTab] = useState("TEAM DASHBOARD");
  const worstIncident = useMemo(() => {
    const active = incidents.filter((i) => i.priority !== "SAFE");
    return [...active].sort((a, b) => b.score - a.score)[0] || incidents[0];
  }, [incidents]);

  return (
    <div className="mx-auto max-w-7xl px-3 py-4">
      <h1 className="font-mono text-lg font-bold tracking-widest text-white">RESCUE OPERATIONS</h1>
      <div className="mt-1 text-[11px] font-mono text-slate-500">Team dashboard · Hospital & shelter intelligence · Volunteer coordination</div>

      <div className="mb-4 mt-3 flex flex-wrap gap-1">
        {OPS_TABS.map((t) => (
          <button key={t} onClick={() => setOpsTab(t)} className={`rounded px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider ${opsTab === t ? "bg-slate-800 text-cyan-400" : "text-slate-500 hover:text-white"}`}>
            {t}
          </button>
        ))}
      </div>

      {opsTab === "TEAM DASHBOARD" && <TeamDashboard missions={missions} incidents={incidents} dispatch={dispatch} />}
      {opsTab === "HOSPITALS" && <HospitalIntel referenceInc={worstIncident} />}
      {opsTab === "SHELTERS" && <ShelterIntel referenceInc={worstIncident} />}
      {opsTab === "VOLUNTEERS" && <VolunteerCoord volunteers={volunteers} dispatch={dispatch} />}
    </div>
  );
}

/* ---------------------------- EMERGENCY REPLAY ---------------------------- */
const REPLAY_EVENTS = [
  { time: "09:00", label: "First SOS", p1: 1, people: 20, blocked: 0, risk: 10 },
  { time: "09:10", label: "Reports increase", p1: 2, people: 45, blocked: 0, risk: 25 },
  { time: "09:20", label: "Risk increases", p1: 3, people: 78, blocked: 1, risk: 40 },
  { time: "09:30", label: "Road blockage", p1: 4, people: 110, blocked: 2, risk: 55 },
  { time: "09:40", label: "Critical zone", p1: 6, people: 160, blocked: 3, risk: 72 },
  { time: "09:45", label: "AI recommendation", p1: 6, people: 160, blocked: 3, risk: 72 },
  { time: "09:50", label: "Rescue dispatched", p1: 6, people: 160, blocked: 3, risk: 68 },
  { time: "10:05", label: "Rescue completed", p1: 4, people: 130, blocked: 2, risk: 50 },
];

/* Deterministic Disaster Demo Simulation scenarios — fixed event sequences, no uncontrolled randomness. */
const SCENARIOS = {
  "Urban Flood": REPLAY_EVENTS,
  "Earthquake": [
    { time: "09:00", label: "Tremor detected", p1: 2, people: 30, blocked: 1, risk: 30 },
    { time: "09:05", label: "Aftershock reports", p1: 4, people: 70, blocked: 2, risk: 50 },
    { time: "09:15", label: "Structural collapse reported", p1: 7, people: 140, blocked: 3, risk: 80 },
    { time: "09:25", label: "Critical zone confirmed", p1: 8, people: 190, blocked: 4, risk: 88 },
    { time: "09:30", label: "AI recommendation", p1: 8, people: 190, blocked: 4, risk: 88 },
    { time: "09:35", label: "Rescue dispatched", p1: 7, people: 175, blocked: 4, risk: 80 },
    { time: "10:00", label: "Rescue completed", p1: 5, people: 140, blocked: 3, risk: 60 },
  ],
  "Fire": [
    { time: "09:00", label: "Fire reported", p1: 1, people: 15, blocked: 0, risk: 25 },
    { time: "09:08", label: "Fire spreading", p1: 3, people: 40, blocked: 1, risk: 45 },
    { time: "09:18", label: "Evacuation triggered", p1: 5, people: 90, blocked: 2, risk: 65 },
    { time: "09:28", label: "Critical zone confirmed", p1: 6, people: 120, blocked: 2, risk: 78 },
    { time: "09:32", label: "AI recommendation", p1: 6, people: 120, blocked: 2, risk: 78 },
    { time: "09:38", label: "Rescue dispatched", p1: 5, people: 100, blocked: 2, risk: 68 },
    { time: "09:55", label: "Fire contained", p1: 2, people: 60, blocked: 1, risk: 40 },
  ],
  "Landslide": [
    { time: "09:00", label: "First report", p1: 1, people: 10, blocked: 1, risk: 20 },
    { time: "09:12", label: "Slope movement continues", p1: 2, people: 35, blocked: 2, risk: 38 },
    { time: "09:24", label: "Road fully blocked", p1: 4, people: 65, blocked: 3, risk: 58 },
    { time: "09:36", label: "Critical zone confirmed", p1: 5, people: 95, blocked: 4, risk: 72 },
    { time: "09:40", label: "AI recommendation", p1: 5, people: 95, blocked: 4, risk: 72 },
    { time: "09:46", label: "Rescue dispatched", p1: 4, people: 80, blocked: 3, risk: 64 },
    { time: "10:10", label: "Rescue completed", p1: 2, people: 50, blocked: 2, risk: 42 },
  ],
};
const SCENARIO_NAMES = Object.keys(SCENARIOS);

function EmergencyReplay() {
  const { incidents } = useApp();
  const [scenario, setScenario] = useState("Urban Flood");
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const events = SCENARIOS[scenario];

  const selectScenario = (name) => {
    setScenario(name);
    setPlaying(false);
    setIdx(0);
  };

  useEffect(() => {
    if (!playing) return;
    if (idx >= events.length - 1) { setPlaying(false); return; }
    const t = setTimeout(() => setIdx((i) => Math.min(events.length - 1, i + 1)), 1400);
    return () => clearTimeout(t);
  }, [playing, idx, events]);

  const event = events[idx];
  const visibleIncidents = useMemo(() => incidents.slice(0, Math.min(incidents.length, 2 + event.p1 * 2)), [incidents, event]);

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-6 h-full flex flex-col">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-mono text-2xl font-bold tracking-[0.2em] text-white">EMERGENCY REPLAY</h1>
          <div className="mt-1 flex items-center gap-2 text-[10px] font-mono text-slate-500 uppercase tracking-widest">
            <span className="flex h-1.5 w-1.5 rounded-full bg-cyan-500"></span> Deterministic Event Sequence
          </div>
        </div>
        
        <div className="flex items-center gap-2 bg-[#0f172a]/60 p-1.5 rounded-full border border-[#1e293b]/60 shadow-inner">
          {SCENARIO_NAMES.map((name) => (
            <button
              key={name}
              onClick={() => selectScenario(name)}
              className={`rounded-full px-4 py-2 text-[11px] font-mono uppercase tracking-widest transition-all ${scenario === name ? "border border-cyan-500/30 bg-cyan-500/15 text-cyan-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]" : "border border-transparent text-slate-400 hover:text-white hover:bg-white/5"}`}
            >
              {name === "Urban Flood" ? "🌊" : name === "Earthquake" ? "🌐" : name === "Fire" ? "🔥" : "⛰️"} {name}
            </button>
          ))}
        </div>
      </div>

      <GlassPanel className="p-5 mb-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1 flex items-center gap-1 overflow-x-auto pb-2 relative">
            <div className="absolute top-[18px] left-0 right-0 h-px bg-[#1e293b] -z-10"></div>
            {events.map((e, i) => (
              <button key={e.time + e.label} onClick={() => { setPlaying(false); setIdx(i); }} className={`flex-1 flex flex-col items-center gap-2 rounded px-2 py-1 transition-all ${i === idx ? "text-cyan-400 scale-105" : i < idx ? "text-slate-400 hover:text-slate-200" : "text-slate-600 hover:text-slate-400"}`}>
                <span className="font-mono text-[10px] font-bold tracking-widest">{e.time}</span>
                <span className={`flex h-3 w-3 items-center justify-center rounded-full border-2 ${i === idx ? "border-cyan-400 bg-[#0f172a] shadow-[0_0_10px_rgba(34,211,238,0.5)]" : i < idx ? "border-cyan-500/50 bg-cyan-500/20" : "border-[#1e293b] bg-[#060913]"}`}>
                  {i === idx && <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse"></span>}
                </span>
                <span className="whitespace-nowrap text-[9px] uppercase tracking-wider">{e.label}</span>
              </button>
            ))}
          </div>
          
          <div className="flex items-center gap-3 pl-6 border-l border-[#1e293b]">
            <button onClick={() => setPlaying((p) => !p)} className="flex w-[120px] justify-center items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-[11px] font-bold uppercase tracking-widest text-white hover:bg-cyan-500 transition-colors shadow-[0_0_15px_rgba(8,145,178,0.3)]">
              {playing ? <Pause size={14} /> : <Play size={14} />} {playing ? "Pause" : idx === 0 ? "Start" : "Resume"}
            </button>
            <button onClick={() => { setPlaying(false); setIdx(0); }} className="flex items-center gap-2 rounded-lg border border-[#1e293b]/80 bg-[#0f172a]/60 px-4 py-2.5 text-[11px] font-bold uppercase tracking-widest text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
              <RotateCcw size={14} /> Reset
            </button>
          </div>
        </div>
      </GlassPanel>

      <div className="flex-1 grid grid-cols-1 gap-4 lg:grid-cols-12 min-h-0">
        <GlassPanel className="lg:col-span-3 flex flex-col justify-center py-6">
          <MetricTile label="P1 Critical" value={event.p1} accent="text-red-400" icon={AlertTriangle} start />
          <MetricTile label="People at Risk" value={event.people} accent="text-orange-400" icon={Users} start />
          <MetricTile label="Blocked Roads" value={event.blocked} accent="text-yellow-400" icon={MapPin} start />
          <MetricTile label="Risk Index" value={event.risk} accent="text-cyan-400" icon={Activity} start />
        </GlassPanel>
        
        <GlassPanel className="lg:col-span-9 h-full p-0 overflow-hidden shadow-[0_0_30px_rgba(0,0,0,0.3)]">
          <GISMap incidents={visibleIncidents} mode="REPLAY" cinematic={playing} />
        </GlassPanel>
      </div>
    </div>
  );
}

/* ---------------------------- WHAT-IF SIMULATOR ---------------------------- */
const CURRENT_STATE = { riskZones: 5, peopleExposed: 120, blockedRoads: 3, teamsRequired: 4 };

function SimSlider({ label, value, onChange, min, max, step = 1, suffix = "" }) {
  return (
    <div>
      <div className="flex justify-between text-xs text-slate-400">
        <span>{label}</span>
        <span className="font-mono text-cyan-400">{value > 0 ? "+" : ""}{value}{suffix}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 w-full accent-cyan-500" />
    </div>
  );
}

function WhatIfSimulator() {
  const [rainfall, setRainfall] = useState(30);
  const [blockage, setBlockage] = useState(20);
  const [teamShortage, setTeamShortage] = useState(-2);
  const [delay, setDelay] = useState(10);
  const [exposure, setExposure] = useState(15);

  const sim = useMemo(() => {
    const riskZones = Math.round(CURRENT_STATE.riskZones + rainfall / 10 + blockage / 15);
    const peopleExposed = Math.round(CURRENT_STATE.peopleExposed * (1 + exposure / 100 + rainfall / 120));
    const blockedRoads = Math.round(CURRENT_STATE.blockedRoads + blockage / 10);
    const teamsRequired = Math.round(CURRENT_STATE.teamsRequired + rainfall / 15 + blockage / 20 + Math.abs(Math.min(0, teamShortage)) + delay / 20);
    return { riskZones, peopleExposed, blockedRoads, teamsRequired };
  }, [rainfall, blockage, teamShortage, delay, exposure]);

  const recommendation = sim.peopleExposed > 350
    ? "Pre-position 2 flood-response teams and activate Shelter B."
    : sim.peopleExposed > 200
    ? "Pre-position 1 flood-response team near the highest-risk sector and place Shelter B on standby."
    : "Current resource posture is adequate — continue monitoring rainfall trend.";

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-8">
      <div className="mb-8">
        <h1 className="font-mono text-2xl font-bold tracking-[0.2em] text-white">WHAT IF?</h1>
        <div className="mt-1 flex items-center gap-2 text-[10px] font-mono tracking-widest text-amber-400 uppercase">
          <AlertTriangle size={14} /> SIMULATION — AI DECISION SUPPORT
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <GlassPanel className="space-y-6 p-6 lg:col-span-5">
          <div className="mb-2 flex items-center justify-between border-b border-[#1e293b]/60 pb-3">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-slate-400">
              <Sliders size={14} className="text-cyan-400" /> Scenario Controls
            </div>
            <button className="text-[9px] font-mono uppercase text-cyan-400 hover:text-cyan-300 tracking-widest bg-cyan-500/10 px-2 py-1 rounded">Reset All</button>
          </div>
          <div className="space-y-5">
            <SimSlider label="Rainfall Intensity" value={rainfall} onChange={setRainfall} min={0} max={80} suffix="%" />
            <SimSlider label="Road Blockage" value={blockage} onChange={setBlockage} min={0} max={60} suffix="%" />
            <SimSlider label="Team Shortage" value={teamShortage} onChange={setTeamShortage} min={-6} max={0} suffix=" teams" />
            <SimSlider label="Response Delay" value={delay} onChange={setDelay} min={0} max={40} suffix=" min" />
            <SimSlider label="Population Exposure" value={exposure} onChange={setExposure} min={0} max={60} suffix="%" />
          </div>
        </GlassPanel>

        <div className="grid gap-4 lg:col-span-7 content-start">
          <div className="grid gap-4 sm:grid-cols-2">
            <GlassPanel className="p-6 relative overflow-hidden">
              <div className="absolute -right-4 -bottom-4 opacity-[0.03]"><Activity size={100} /></div>
              <div className="mb-4 text-[10px] font-mono uppercase tracking-[0.2em] text-slate-500 font-bold">Current State</div>
              <div className="space-y-3 relative z-10">
                {[["Risk zones", CURRENT_STATE.riskZones], ["People exposed", CURRENT_STATE.peopleExposed], ["Blocked roads", CURRENT_STATE.blockedRoads], ["Teams required", CURRENT_STATE.teamsRequired]].map(([l, v]) => (
                  <div key={l} className="flex justify-between items-center border-b border-[#1e293b]/40 pb-2 text-xs text-slate-400 last:border-b-0">
                    <span className="uppercase tracking-wider text-[10px]">{l}</span>
                    <span className="font-mono text-lg text-white font-light">{v}</span>
                  </div>
                ))}
              </div>
            </GlassPanel>
            
            <GlassPanel className="p-6 relative overflow-hidden border-amber-900/40 bg-gradient-to-br from-[#1a110b] to-[#0a0503] shadow-[0_0_30px_rgba(245,158,11,0.05)]">
              <div className="absolute -right-4 -bottom-4 opacity-[0.05]"><TrendingUp size={100} className="text-amber-500" /></div>
              <div className="mb-4 text-[10px] font-mono uppercase tracking-[0.2em] text-amber-500 font-bold">Simulated Projection</div>
              <div className="space-y-3 relative z-10">
                {[["Risk zones", sim.riskZones, CURRENT_STATE.riskZones], ["People exposed", sim.peopleExposed, CURRENT_STATE.peopleExposed], ["Blocked roads", sim.blockedRoads, CURRENT_STATE.blockedRoads], ["Teams required", sim.teamsRequired, CURRENT_STATE.teamsRequired]].map(([l, v, c]) => (
                  <div key={l} className="flex justify-between items-center border-b border-amber-900/30 pb-2 text-xs text-amber-200/60 last:border-b-0">
                    <span className="uppercase tracking-wider text-[10px]">{l}</span>
                    <div className="flex items-center gap-2">
                      {v > c && <span className="text-[9px] font-mono text-amber-500">+{v-c}</span>}
                      <span className="font-mono text-lg font-bold text-amber-400">{v}</span>
                    </div>
                  </div>
                ))}
              </div>
            </GlassPanel>
          </div>
          
          <GlassPanel className="p-6 mt-2 relative overflow-hidden border-indigo-500/30 bg-indigo-500/5 shadow-[0_0_20px_rgba(99,102,241,0.1)]">
            <div className="absolute top-0 right-0 p-4 opacity-[0.03]"><Zap size={120} className="text-indigo-400" /></div>
            <div className="mb-3 flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.2em] text-indigo-400 font-bold relative z-10">
              <Zap size={14} className="text-indigo-400" /> AI Recommendation
            </div>
            <p className="text-base text-slate-200 leading-relaxed relative z-10 font-medium">
              {recommendation}
            </p>
          </GlassPanel>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------- MISSION CONTROL MODE ---------------------------- */
function MissionControl() {
  const { incidents, stats, dispatch } = useApp();

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") dispatch({ type: "SET_VIEW", view: "command" }); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dispatch]);

  const top = useMemo(() => {
    const active = incidents.filter((i) => i.priority !== "SAFE");
    return [...active].sort((a, b) => b.score - a.score)[0] || incidents[0];
  }, [incidents]);
  const availTeam = TEAMS.find((t) => t.status === "AVAILABLE");

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#03050a] text-white">
      {/* Background cinematic grid */}
      <div className="fixed inset-0 pointer-events-none" style={{ background: "radial-gradient(circle at 50% -20%, rgba(14,34,56,0.8) 0%, rgba(3,5,10,1) 100%)" }} />
      <div className="absolute inset-0 pointer-events-none opacity-5" style={{ backgroundImage: "linear-gradient(#22d3ee 1px, transparent 1px), linear-gradient(90deg, #22d3ee 1px, transparent 1px)", backgroundSize: "40px 40px" }}></div>
      
      <div className="relative z-10 flex items-center justify-between border-b border-[#1e293b]/60 bg-[#03050a]/80 backdrop-blur-md px-6 py-4 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.2)]">
            <Shield size={20} />
          </div>
          <div className="flex flex-col">
            <span className="font-mono text-xl font-bold tracking-[0.2em] text-white">MISSION CONTROL</span>
            <span className="text-[10px] font-mono text-cyan-400 tracking-[0.3em] uppercase">Tactical Overview</span>
          </div>
        </div>
        <button onClick={() => dispatch({ type: "SET_VIEW", view: "command" })} className="flex items-center gap-2 rounded-full border border-[#1e293b]/80 bg-[#0f172a]/80 px-4 py-2 text-xs font-mono uppercase tracking-widest text-slate-400 hover:text-white hover:bg-white/5 transition-all">
          <X size={14} /> Exit Mode <span className="text-slate-600">(ESC)</span>
        </button>
      </div>

      <div className="relative z-10 mx-auto max-w-[1600px] px-6 py-6 h-[calc(100vh-80px)] flex flex-col">
        <div className="mb-5 flex items-center gap-2 font-mono text-sm text-red-400 border border-red-500/20 bg-red-500/5 px-4 py-2 rounded-full w-fit shadow-[0_0_20px_rgba(239,68,68,0.15)]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)]" /> DISASTER STATUS: ESCALATING
        </div>

        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <MetricTile label="P1 Critical" value={stats.p1} accent="text-red-400" icon={AlertTriangle} />
          <MetricTile label="People at Risk" value={stats.people} accent="text-orange-400" icon={Users} />
          <MetricTile label="Ambulances" value={stats.ambulances} accent="text-cyan-400" icon={Ambulance} />
          <MetricTile label="Available Teams" value={TEAMS.filter((t) => t.status === "AVAILABLE").length} accent="text-indigo-400" icon={Truck} />
        </div>

        <div className="flex-1 grid gap-4 lg:grid-cols-12 min-h-0">
          <div className="h-full overflow-hidden rounded-xl border border-[#1e293b]/60 lg:col-span-8 shadow-[0_0_30px_rgba(0,0,0,0.5)]">
            <GISMap incidents={incidents} mode="MISSION CONTROL" cinematic />
          </div>
          <div className="lg:col-span-4 h-full flex flex-col">
            {top && (
              <GlassPanel className="relative overflow-hidden border border-red-900/50 bg-gradient-to-b from-[#1a0b12] to-[#0a0508] p-6 h-full flex flex-col justify-center text-center shadow-[0_0_50px_rgba(239,68,68,0.1)]">
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-[0.03]"></div>
                <div className="absolute -top-10 -right-10 opacity-5"><AlertTriangle size={200} className="text-red-500" /></div>
                
                <div className="relative z-10 flex flex-col items-center">
                  <div className="mb-4 inline-block rounded-full bg-red-500/10 border border-red-500/20 px-3 py-1 text-[10px] font-mono uppercase tracking-[0.3em] text-red-400">
                    Highest Priority Alert
                  </div>
                  <div className="font-mono text-4xl font-bold tracking-wider text-white drop-shadow-md">{top.sector}</div>
                  <div className="mt-2 text-sm font-semibold tracking-widest uppercase text-slate-400">{top.type}</div>
                  
                  <div className="mt-8 mb-8 flex flex-col items-center">
                    <div className="font-mono text-7xl font-black text-red-500 tracking-tighter drop-shadow-[0_0_20px_rgba(239,68,68,0.4)]">
                      {top.score}<span className="text-3xl text-red-900 ml-1">/100</span>
                    </div>
                    <div className="text-[10px] uppercase tracking-[0.3em] text-red-400/50 mt-2 font-bold">Priority Score</div>
                  </div>

                  <button className="relative overflow-hidden group w-full max-w-sm rounded-lg bg-red-600 px-6 py-4 text-center font-mono text-sm font-bold uppercase tracking-[0.2em] text-white transition-all hover:bg-red-500 shadow-[0_0_30px_rgba(239,68,68,0.3)] hover:shadow-[0_0_50px_rgba(239,68,68,0.5)] active:scale-[0.98]">
                    <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.1)_50%,transparent_75%)] bg-[length:250%_250%] animate-[shimmer_2s_infinite] pointer-events-none"></div>
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      <Zap size={16} /> Deploy {availTeam ? availTeam.id : "—"}
                    </span>
                  </button>
                </div>
              </GlassPanel>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------- ANALYTICS ---------------------------- */
const INCIDENTS_OVER_TIME = [
  { t: "08:00", count: 12 }, { t: "08:30", count: 25 }, { t: "09:00", count: 41 },
  { t: "09:30", count: 63 }, { t: "10:00", count: 89 }, { t: "10:30", count: 112 },
  { t: "11:00", count: 130 }, { t: "11:30", count: 143 },
];
const RESPONSE_TIME_TREND = [
  { t: "08:00", min: 22 }, { t: "09:00", min: 19 }, { t: "10:00", min: 16 },
  { t: "11:00", min: 14 }, { t: "12:00", min: 13 },
];
const RISK_TREND_DATA = [
  { t: "08:00", risk: 20 }, { t: "09:00", risk: 35 }, { t: "10:00", risk: 58 },
  { t: "11:00", risk: 72 }, { t: "12:00", risk: 65 },
];
const CHART_TOOLTIP = {
  contentStyle: { background: "#0f172a", border: "1px solid #1e293b", borderRadius: 6, fontSize: 11, fontFamily: "monospace" },
  labelStyle: { color: "#94a3b8" },
  itemStyle: { color: "#e2e8f0" },
};
const AXIS_PROPS = { stroke: "#334155", tick: { fill: "#64748b", fontSize: 10 } };

function ChartCard({ title, live, children, height = 180 }) {
  return (
    <GlassPanel className="p-4">
      <div className="mb-2 flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-slate-500">
        <span>{title}</span>
        <span className={live ? "text-green-500" : "text-slate-600"}>{live ? "LIVE" : "DEMO TREND"}</span>
      </div>
      <ResponsiveContainer width="100%" height={height}>
        {children}
      </ResponsiveContainer>
    </GlassPanel>
  );
}

function AnalyticsPage() {
  const { incidents, missions } = useApp();

  const priorityDist = useMemo(() => {
    const counts = { P1: 0, P2: 0, P3: 0, SAFE: 0 };
    incidents.forEach((i) => { counts[i.priority] = (counts[i.priority] || 0) + 1; });
    return [
      { name: "P1", value: counts.P1, fill: "#ef4444" },
      { name: "P2", value: counts.P2, fill: "#f97316" },
      { name: "P3", value: counts.P3, fill: "#eab308" },
      { name: "Safe", value: counts.SAFE, fill: "#22c55e" },
    ];
  }, [incidents]);

  const completedMissions = missions.filter((m) => m.status === "COMPLETED").length;
  const activeMissions = missions.length - completedMissions;
  const completionData = [
    { name: "Completed", value: completedMissions, fill: "#22c55e" },
    { name: "Active", value: activeMissions, fill: "#38bdf8" },
  ];

  const rejectedCount = incidents.filter((i) => i.status === "PLAN REJECTED — REVIEW").length;
  const approvedCount = missions.length;
  const totalDecisions = approvedCount + rejectedCount;
  const acceptanceRate = totalDecisions ? Math.round((approvedCount / totalDecisions) * 100) : 100;

  const peopleAssisted = missions
    .filter((m) => m.status === "COMPLETED")
    .reduce((a, m) => {
      const inc = incidents.find((i) => i.id === m.incidentId);
      return a + (inc ? inc.people : 0);
    }, 0);

  const shelterData = SHELTERS.map((s) => ({ name: s.name.split(" — ")[0], occupancy: Math.round((s.occupancy / s.capacity) * 100) }));
  const hospitalData = HOSPITALS.map((h) => ({ name: h.name.split(" ")[0], beds: h.beds }));
  const utilData = [{ name: "Ambulances", value: 82 }, { name: "Teams", value: 71 }, { name: "Hospitals", value: 58 }, { name: "Shelters", value: 49 }];

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-6">
      <div className="mb-6">
        <h1 className="font-mono text-2xl font-bold tracking-[0.2em] text-white">DISASTER ANALYTICS</h1>
        <div className="mt-1 text-[11px] font-mono text-slate-500 uppercase tracking-widest">
          Charts marked <span className="text-emerald-500 font-bold">LIVE</span> read from current session state
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <div className="xl:col-span-2">
          <ChartCard title="Incidents Over Time" height={220}>
            <AreaChart data={INCIDENTS_OVER_TIME}>
              <defs>
                <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="t" {...AXIS_PROPS} />
              <YAxis {...AXIS_PROPS} />
              <Tooltip {...CHART_TOOLTIP} />
              <Area type="monotone" dataKey="count" stroke="#22d3ee" fill="url(#incGrad)" strokeWidth={2} />
            </AreaChart>
          </ChartCard>
        </div>

        <ChartCard title="Priority Distribution" live height={220}>
          <PieChart>
            <Pie data={priorityDist} dataKey="value" nameKey="name" innerRadius={50} outerRadius={75} paddingAngle={4}>
              {priorityDist.map((d, i) => <Cell key={i} fill={d.fill} />)}
            </Pie>
            <Tooltip {...CHART_TOOLTIP} />
            <Legend wrapperStyle={{ fontSize: 10, fontFamily: "monospace", paddingTop: "10px" }} />
          </PieChart>
        </ChartCard>

        <ChartCard title="Rescue Completion" live height={220}>
          <PieChart>
            <Pie data={completionData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={75} paddingAngle={4}>
              {completionData.map((d, i) => <Cell key={i} fill={d.fill} />)}
            </Pie>
            <Tooltip {...CHART_TOOLTIP} />
            <Legend wrapperStyle={{ fontSize: 10, fontFamily: "monospace", paddingTop: "10px" }} />
          </PieChart>
        </ChartCard>

        <ChartCard title="Response Time Trend">
          <LineChart data={RESPONSE_TIME_TREND}>
            <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="t" {...AXIS_PROPS} />
            <YAxis {...AXIS_PROPS} unit="m" />
            <Tooltip {...CHART_TOOLTIP} />
            <Line type="monotone" dataKey="min" stroke="#38bdf8" strokeWidth={2} dot={{ r: 4, fill: "#0f172a", strokeWidth: 2 }} />
          </LineChart>
        </ChartCard>

        <ChartCard title="Risk Trend">
          <LineChart data={RISK_TREND_DATA}>
            <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="t" {...AXIS_PROPS} />
            <YAxis {...AXIS_PROPS} />
            <Tooltip {...CHART_TOOLTIP} />
            <Line type="monotone" dataKey="risk" stroke="#ef4444" strokeWidth={2} dot={{ r: 4, fill: "#0f172a", strokeWidth: 2 }} />
          </LineChart>
        </ChartCard>

        <ChartCard title="People Assisted (total)" live height={180}>
          <BarChart data={[{ name: "Assisted", value: peopleAssisted }]} layout="vertical">
            <XAxis type="number" {...AXIS_PROPS} />
            <YAxis type="category" dataKey="name" {...AXIS_PROPS} width={60} />
            <Tooltip {...CHART_TOOLTIP} />
            <Bar dataKey="value" fill="#10b981" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ChartCard>

        <ChartCard title="AI Recommendation Acceptance" live height={180}>
          <div className="flex h-full flex-col items-center justify-center pt-2">
            <div className="font-mono text-5xl font-light text-cyan-400">{acceptanceRate}<span className="text-2xl">%</span></div>
            <div className="mt-3 text-center text-[9px] uppercase tracking-[0.2em] text-slate-500 font-bold border border-[#1e293b] bg-[#0f172a]/50 px-3 py-1.5 rounded-full">
              <span className="text-slate-300">{approvedCount}</span> approved · <span className="text-slate-300">{rejectedCount}</span> human override{rejectedCount === 1 ? "" : "s"}
            </div>
          </div>
        </ChartCard>
        
        <ChartCard title="Shelter Occupancy" live>
          <BarChart data={shelterData}>
            <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" {...AXIS_PROPS} />
            <YAxis {...AXIS_PROPS} unit="%" />
            <Tooltip {...CHART_TOOLTIP} />
            <Bar dataKey="occupancy" fill="#a855f7" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartCard>

        <ChartCard title="Hospital Available Beds" live>
          <BarChart data={hospitalData}>
            <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" {...AXIS_PROPS} />
            <YAxis {...AXIS_PROPS} />
            <Tooltip {...CHART_TOOLTIP} />
            <Bar dataKey="beds" fill="#f59e0b" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartCard>
      </div>
    </div>
  );
}

/* ---------------------------- AI COPILOT ---------------------------- */
const COPILOT_EXAMPLES = [
  "Which area needs immediate attention?",
  "What changed recently?",
  "Which incident has highest priority?",
  "Which team should be deployed?",
  "Where is the resource shortage?",
  "Summarize the disaster.",
  "What happens if rainfall increases?",
  "Which shelter should be activated?",
];

/* Rule-based, deterministic — every answer is derived from live app state, never invented. */
function answerCopilot(query, { incidents, missions, stats }) {
  const q = query.toLowerCase();
  const active = incidents.filter((i) => i.priority !== "SAFE");
  const worst = [...active].sort((a, b) => b.score - a.score)[0];
  const availableTeams = TEAMS.filter((t) => t.status === "AVAILABLE").length;
  const p1Count = incidents.filter((i) => i.priority === "P1").length;
  const gap = Math.max(0, p1Count - availableTeams);

  if (/immediate attention|worst|which area/.test(q)) {
    if (!worst) return "All tracked incidents are currently resolved — no area needs immediate attention.";
    return `${worst.sector} needs immediate attention — highest active priority score at ${worst.score}/100 (${worst.priority}), ${worst.people} people affected.`;
  }
  if (/changed recently|what changed/.test(q)) {
    return `Currently tracking ${stats.p1} P1 incidents and ${stats.people} people at risk. Open the Situation Cockpit in Command Center for the full 15-minute before/after comparison.`;
  }
  if (/highest priority/.test(q)) {
    if (!worst) return "No active incident currently carries a priority — everything tracked is resolved.";
    return `${worst.id} in ${worst.sector} has the highest priority: ${worst.priority} at ${worst.score}/100.`;
  }
  if (/which team|deploy/.test(q)) {
    if (!worst) return "No active incident currently needs a team deployed.";
    const rec = recommendTeam(worst);
    if (!rec) return "No team is available to deploy right now — all rescue teams are currently engaged.";
    return `Team ${rec.team.id} is the best match for ${worst.sector} — ${rec.match}% match, ETA ${rec.eta} min, skill: ${rec.team.skill}.`;
  }
  if (/resource shortage|shortage/.test(q)) {
    return gap > 0
      ? `There's a shortage of ${gap} team${gap > 1 ? "s" : ""} — ${p1Count} P1 incidents against ${availableTeams} available team${availableTeams === 1 ? "" : "s"}.`
      : `Resources are currently sufficient — ${availableTeams} available team${availableTeams === 1 ? "" : "s"} for ${p1Count} P1 incident${p1Count === 1 ? "" : "s"}.`;
  }
  if (/summarize|summary/.test(q)) {
    const completed = missions.filter((m) => m.status === "COMPLETED").length;
    return `${incidents.length} tracked reports, ${stats.p1} at P1, ${stats.people} people at risk, ${missions.length} mission${missions.length === 1 ? "" : "s"} dispatched (${completed} completed).`;
  }
  if (/rainfall/.test(q)) {
    return `Rising rainfall increases risk fastest in ${worst ? worst.sector : "flood-prone sectors"} in the current data. Open the What-If Simulator to model exact rainfall scenarios.`;
  }
  if (/shelter/.test(q)) {
    const rows = SHELTERS.map((s) => ({ ...s, remaining: s.capacity - s.occupancy })).sort((a, b) => b.remaining - a.remaining);
    const best = rows[0];
    return `${best.name} should be activated next — it has the most remaining capacity (${best.remaining} of ${best.capacity}).`;
  }
  return "I can answer questions about incident priority, resource shortages, team deployment, and shelter recommendations — all grounded in this session's live data. Try one of the example questions above.";
}

function Copilot() {
  const { incidents, missions, stats } = useApp();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([{ role: "copilot", text: "Ask me about incident priority, team deployment, resource shortages, or shelters — I only use this session's live data, never invented figures." }]);
  const [input, setInput] = useState("");
  const endRef = useRef(null);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const ask = (q) => {
    if (!q.trim()) return;
    const answer = answerCopilot(q, { incidents, missions, stats });
    setMessages((m) => [...m, { role: "user", text: q }, { role: "copilot", text: answer }]);
    setInput("");
  };

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close RESQ-X Copilot" : "Open RESQ-X Copilot"}
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-cyan-600 px-4 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-lg hover:bg-cyan-500"
      >
        <Bot size={16} /> {open ? "Close" : "Copilot"}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-20 right-5 z-40 flex h-[480px] w-[340px] max-w-[90vw] flex-col rounded-lg border border-slate-700 bg-slate-950 bg-opacity-95 shadow-2xl backdrop-blur"
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2.5">
              <div className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-widest text-cyan-400"><Bot size={13} /> RESQ-X Copilot</div>
              <button onClick={() => setOpen(false)} aria-label="Close copilot" className="text-slate-500 hover:text-white"><X size={14} /></button>
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto p-3">
              {messages.map((m, i) => (
                <div key={i} className={`rounded p-2 text-xs ${m.role === "user" ? "ml-6 bg-slate-800 text-white" : "mr-6 border border-slate-800 bg-slate-900 text-slate-300"}`}>
                  {m.text}
                </div>
              ))}
              <div ref={endRef} />
            </div>

            <div className="border-t border-slate-800 p-2">
              <div className="mb-2 flex flex-wrap gap-1">
                {COPILOT_EXAMPLES.slice(0, 4).map((q) => (
                  <button key={q} onClick={() => ask(q)} className="rounded border border-slate-800 px-2 py-1 text-[10px] text-slate-400 hover:border-cyan-700 hover:text-cyan-400">
                    {q}
                  </button>
                ))}
              </div>
              <form onSubmit={(e) => { e.preventDefault(); ask(input); }} className="flex gap-1.5">
                <input
                  value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about the disaster..."
                  aria-label="Ask the copilot a question"
                  className="flex-1 rounded border border-slate-800 bg-slate-900 px-2 py-1.5 text-xs text-white placeholder-slate-600 focus:border-cyan-600 focus:outline-none"
                />
                <button type="submit" aria-label="Send question" className="rounded bg-cyan-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-cyan-500"><ArrowRight size={13} /></button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/* ---------------------------- ROOT ---------------------------- */
function Shell() {
  const { view } = useApp();
  return (
    <div className="min-h-screen bg-[#060913] text-slate-200 selection:bg-cyan-500/30 font-sans tracking-wide">
      <div className="fixed inset-0 pointer-events-none" style={{ background: "radial-gradient(circle at 50% -20%, rgba(14,34,56,0.5) 0%, rgba(6,9,19,1) 80%)" }} />
      <div className="relative z-10 flex flex-col min-h-screen">
        <TopNav />
        <main className="flex-1">
          {view === "landing" && <LandingPage />}
          {view === "sos" && <CitizenSOS />}
          {view === "command" && <CommandCenter />}
          {view === "rescue" && <RescueOps />}
          {view === "replay" && <EmergencyReplay />}
          {view === "whatif" && <WhatIfSimulator />}
          {view === "analytics" && <AnalyticsPage />}
          {view === "mission" && <MissionControl />}
        </main>
        <div className="border-t border-[#1e293b]/40 bg-[#060913] py-6 text-center text-[10px] font-mono uppercase tracking-[0.2em] text-slate-600">
          RESQ-X · Detect · Understand · Prioritize · Coordinate · Respond · Demo Mode
        </div>
        <Copilot />
      </div>
    </div>
  );
}

export default function RESQX() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
