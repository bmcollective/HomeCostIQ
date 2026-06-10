import React, { useState, useMemo } from "react";
import {
  PieChart, Pie, Cell, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, Tooltip,
} from "recharts";

/* ------------------------------------------------------------------ *
 * HomeCostIQ — single-file estimator
 * Engine version: v1-illustrative
 *
 * IMPORTANT: every rate below is a ROUGH ILLUSTRATIVE APPROXIMATION,
 * not sourced/verified data. Do not treat any output as authoritative.
 * Replace RATE_TABLE with real EIA/Census/state data before trusting.
 * ------------------------------------------------------------------ */

// climate: drives heating/cooling load + seasonality
// elec = residential ¢/kWh, gas = $/therm, tax = effective % of value,
// ins = annual $ per $1,000 of home value
const RATE_TABLE = {
  AL:{n:"Alabama",elec:14,gas:1.4,tax:0.41,ins:8,climate:"hot"},
  AK:{n:"Alaska",elec:24,gas:1.1,tax:1.04,ins:6,climate:"cold"},
  AZ:{n:"Arizona",elec:14,gas:1.5,tax:0.63,ins:7,climate:"hot"},
  AR:{n:"Arkansas",elec:12,gas:1.3,tax:0.64,ins:9,climate:"hot"},
  CA:{n:"California",elec:30,gas:1.9,tax:0.71,ins:5,climate:"mild"},
  CO:{n:"Colorado",elec:15,gas:1.0,tax:0.51,ins:8,climate:"cold"},
  CT:{n:"Connecticut",elec:28,gas:1.7,tax:1.79,ins:7,climate:"cold"},
  DE:{n:"Delaware",elec:16,gas:1.4,tax:0.58,ins:6,climate:"mixed"},
  DC:{n:"Dist. of Columbia",elec:16,gas:1.4,tax:0.57,ins:6,climate:"mixed"},
  FL:{n:"Florida",elec:15,gas:2.0,tax:0.86,ins:14,climate:"hot"},
  GA:{n:"Georgia",elec:14,gas:1.4,tax:0.90,ins:8,climate:"hot"},
  HI:{n:"Hawaii",elec:42,gas:4.5,tax:0.29,ins:5,climate:"hot"},
  ID:{n:"Idaho",elec:11,gas:1.0,tax:0.63,ins:6,climate:"cold"},
  IL:{n:"Illinois",elec:16,gas:1.1,tax:2.08,ins:7,climate:"cold"},
  IN:{n:"Indiana",elec:15,gas:1.2,tax:0.84,ins:6,climate:"mixed"},
  IA:{n:"Iowa",elec:14,gas:1.1,tax:1.52,ins:6,climate:"cold"},
  KS:{n:"Kansas",elec:14,gas:1.1,tax:1.34,ins:9,climate:"mixed"},
  KY:{n:"Kentucky",elec:12,gas:1.3,tax:0.83,ins:6,climate:"mixed"},
  LA:{n:"Louisiana",elec:12,gas:1.3,tax:0.56,ins:16,climate:"hot"},
  ME:{n:"Maine",elec:26,gas:1.8,tax:1.24,ins:6,climate:"cold"},
  MD:{n:"Maryland",elec:17,gas:1.4,tax:1.05,ins:6,climate:"mixed"},
  MA:{n:"Massachusetts",elec:30,gas:1.9,tax:1.14,ins:7,climate:"cold"},
  MI:{n:"Michigan",elec:18,gas:1.0,tax:1.38,ins:7,climate:"cold"},
  MN:{n:"Minnesota",elec:15,gas:1.0,tax:1.11,ins:7,climate:"cold"},
  MS:{n:"Mississippi",elec:13,gas:1.4,tax:0.79,ins:10,climate:"hot"},
  MO:{n:"Missouri",elec:12,gas:1.2,tax:0.97,ins:8,climate:"mixed"},
  MT:{n:"Montana",elec:12,gas:1.0,tax:0.74,ins:7,climate:"cold"},
  NE:{n:"Nebraska",elec:12,gas:1.0,tax:1.63,ins:9,climate:"cold"},
  NV:{n:"Nevada",elec:15,gas:1.2,tax:0.55,ins:6,climate:"hot"},
  NH:{n:"New Hampshire",elec:25,gas:1.8,tax:1.93,ins:6,climate:"cold"},
  NJ:{n:"New Jersey",elec:18,gas:1.2,tax:2.23,ins:6,climate:"mixed"},
  NM:{n:"New Mexico",elec:14,gas:1.0,tax:0.67,ins:7,climate:"mixed"},
  NY:{n:"New York",elec:23,gas:1.6,tax:1.40,ins:7,climate:"cold"},
  NC:{n:"North Carolina",elec:13,gas:1.4,tax:0.80,ins:7,climate:"mixed"},
  ND:{n:"North Dakota",elec:11,gas:0.9,tax:0.98,ins:8,climate:"cold"},
  OH:{n:"Ohio",elec:16,gas:1.1,tax:1.53,ins:6,climate:"mixed"},
  OK:{n:"Oklahoma",elec:12,gas:1.1,tax:0.89,ins:14,climate:"hot"},
  OR:{n:"Oregon",elec:13,gas:1.4,tax:0.93,ins:5,climate:"mild"},
  PA:{n:"Pennsylvania",elec:17,gas:1.3,tax:1.49,ins:6,climate:"mixed"},
  RI:{n:"Rhode Island",elec:28,gas:1.8,tax:1.40,ins:7,climate:"cold"},
  SC:{n:"South Carolina",elec:14,gas:1.5,tax:0.56,ins:9,climate:"hot"},
  SD:{n:"South Dakota",elec:13,gas:1.0,tax:1.17,ins:8,climate:"cold"},
  TN:{n:"Tennessee",elec:12,gas:1.3,tax:0.66,ins:7,climate:"mixed"},
  TX:{n:"Texas",elec:15,gas:1.4,tax:1.68,ins:12,climate:"hot"},
  UT:{n:"Utah",elec:11,gas:0.9,tax:0.57,ins:6,climate:"mixed"},
  VT:{n:"Vermont",elec:21,gas:1.7,tax:1.83,ins:6,climate:"cold"},
  VA:{n:"Virginia",elec:14,gas:1.4,tax:0.82,ins:6,climate:"mixed"},
  WA:{n:"Washington",elec:11,gas:1.3,tax:0.87,ins:6,climate:"mild"},
  WV:{n:"West Virginia",elec:14,gas:1.3,tax:0.57,ins:6,climate:"mixed"},
  WI:{n:"Wisconsin",elec:17,gas:1.0,tax:1.61,ins:6,climate:"cold"},
  WY:{n:"Wyoming",elec:12,gas:0.9,tax:0.56,ins:7,climate:"cold"},
};

const SEASON_LABELS = ["Winter", "Spring", "Summer", "Fall"];

// seasonality weights per climate for variable utilities
const UTIL_SEASON = {
  cold:  [0.35, 0.20, 0.25, 0.20],
  hot:   [0.20, 0.22, 0.40, 0.18],
  mixed: [0.30, 0.20, 0.30, 0.20],
  mild:  [0.26, 0.24, 0.26, 0.24],
};
const LAWN_SEASON = [0.05, 0.35, 0.40, 0.20];
const EVEN_SEASON = [0.25, 0.25, 0.25, 0.25];

const CATEGORY_META = {
  Utilities:   { color: "#C2683A" },
  Maintenance: { color: "#2F5D5A" },
  "Lawn & pest": { color: "#7C8B3E" },
  "Fixed costs": { color: "#5A7491" },
  Other:       { color: "#C99A2E" },
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ------------------------- the engine -------------------------
function estimate(inp) {
  const r = RATE_TABLE[inp.state] || RATE_TABLE.TX;
  const climate = r.climate;
  const sqft = Math.max(200, inp.sqft);
  const adults = Math.max(1, inp.adults);
  const children = Math.max(0, inp.children);
  const occFactor = 1 + 0.15 * (adults - 1) + 0.1 * children;
  const age = clamp(2026 - inp.yearBuilt, 0, 150);
  const ageFactor = 1 + clamp((age - 15) / 100, 0, 0.5);

  const lines = []; // {cat, name, annual, season}
  const push = (cat, name, annual, season) =>
    lines.push({ cat, name, annual: Math.round(annual), season });

  // ---------- UTILITIES ----------
  const utilSeason = UTIL_SEASON[climate];
  // electricity
  let kwh = sqft * 5.5 * occFactor;
  if (climate === "hot") kwh += sqft * 2.8;
  if (inp.heating === "electric") kwh += sqft * 4.2;
  if (inp.heating === "heatpump") kwh += sqft * 2.6;
  const elec = kwh * (r.elec / 100);
  push("Utilities", "Electricity", elec, utilSeason);

  // gas (only if gas/oil heating, plus base appliance gas)
  let gas = 0;
  if (inp.heating === "gas" || inp.heating === "oil") {
    const hf = climate === "cold" ? 0.5 : climate === "mixed" ? 0.35 : 0.2;
    gas = sqft * hf * r.gas + 180; // heating + base (water heat/cooking)
  }
  if (gas > 0) push("Utilities", "Natural gas / heating fuel", gas, utilSeason);

  // water / sewer / trash
  const water = 300 + (adults + children) * 120;
  push("Utilities", "Water", water, EVEN_SEASON);
  push("Utilities", "Sewer", water * 0.6, EVEN_SEASON);
  push("Utilities", "Trash & recycling", 280, EVEN_SEASON);

  // ---------- MAINTENANCE & REPAIRS ----------
  const maintBase = inp.homeValue * 0.01 * ageFactor;
  const maintDIY = inp.modeMaint === "diy";
  // DIY removes ~50% of the ~60% labor portion => factor 0.7
  const maintFactor = maintDIY ? 0.7 : 1;
  const maintParts = [
    ["HVAC service & repair", 0.30],
    ["Roof & exterior", 0.20],
    ["Plumbing", 0.20],
    ["Appliances", 0.30],
  ];
  maintParts.forEach(([name, share]) =>
    push("Maintenance", name, maintBase * share * maintFactor, EVEN_SEASON)
  );

  // ---------- LAWN & PEST ----------
  const yardSqft = Math.max(0, inp.lotSqft - sqft);
  const lawnDIY = inp.modeLawn === "diy";
  const lawn = lawnDIY
    ? yardSqft * 0.004 + 160        // equipment, fuel, materials
    : yardSqft * 0.018 + 240;       // contractor mowing + seasonal landscaping
  if (inp.lotSqft > sqft) push("Lawn & pest", "Lawn & landscaping", lawn, LAWN_SEASON);
  const pest = lawnDIY ? 130 : 520;
  push("Lawn & pest", "Pest control", pest, [0.20, 0.30, 0.30, 0.20]);

  // ---------- FIXED COSTS ----------
  // cleaning by frequency
  const cleanDIY = inp.modeClean === "diy";
  const perVisit = Math.max(120, sqft * 0.08);
  const visits = { none: 0, monthly: 12, biweekly: 26, weekly: 52 }[inp.cleanFreq];
  const cleaning = cleanDIY ? (visits > 0 ? 250 : 0) : perVisit * visits;
  if (cleaning > 0) push("Fixed costs", "Cleaning", cleaning, EVEN_SEASON);

  push("Fixed costs", "Internet / cable", 70 * 12, EVEN_SEASON);

  const insurance = (inp.homeValue / 1000) * r.ins;
  push("Fixed costs", "Homeowners insurance", insurance, EVEN_SEASON);

  const tax = inp.homeValue * (r.tax / 100);
  push("Fixed costs", "Property tax", tax, EVEN_SEASON);

  // ---------- OTHER (user lines) ----------
  (inp.customLines || []).forEach((c) => {
    const amt = Number(c.annual) || 0;
    if (amt > 0 && c.name.trim()) push("Other", c.name.trim(), amt, EVEN_SEASON);
  });

  // ---------- roll up ----------
  const byCat = {};
  let annual = 0;
  const seasonTotals = [0, 0, 0, 0];
  lines.forEach((l) => {
    annual += l.annual;
    byCat[l.cat] = (byCat[l.cat] || 0) + l.annual;
    l.season.forEach((w, i) => (seasonTotals[i] += l.annual * w));
  });

  const breakdown = Object.keys(byCat).map((cat) => ({
    cat,
    annual: Math.round(byCat[cat]),
    color: CATEGORY_META[cat]?.color || "#888",
  }));

  return {
    annual: Math.round(annual),
    monthly: Math.round(annual / 12),
    quarterly: Math.round(annual / 4),
    seasonal: seasonTotals.map(Math.round),
    breakdown,
    lines,
    rate: r,
    version: "v1-illustrative",
  };
}

// ------------------------- UI bits -------------------------
const usd = (n) => "$" + Math.round(n).toLocaleString("en-US");

const COL = {
  ink: "#16302F",
  paper: "#FBFAF6",
  panel: "#FFFFFF",
  line: "#E2DED4",
  copper: "#C2683A",
  slate: "#5A7491",
  sub: "#6A726E",
};

function Field({ label, children, hint }) {
  return (
    <label style={{ display: "block", marginBottom: 16 }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: COL.ink, marginBottom: 6, letterSpacing: 0.2 }}>
        {label}
      </div>
      {children}
      {hint && <div style={{ fontSize: 11, color: COL.sub, marginTop: 4 }}>{hint}</div>}
    </label>
  );
}

function Slider({ value, min, max, step, onChange, display }) {
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontSize: 18, fontWeight: 700, fontFamily: "'Space Grotesk', sans-serif", color: COL.ink, fontVariantNumeric: "tabular-nums" }}>
          {display}
        </span>
      </div>
      <input
        type="range"
        min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ width: "100%", accentColor: COL.copper }}
      />
    </div>
  );
}

function Stepper({ value, min, onChange, label }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <button
        onClick={() => onChange(Math.max(min, value - 1))}
        style={btnSmall}
      >−</button>
      <span style={{ minWidth: 28, textAlign: "center", fontWeight: 700, fontFamily: "'Space Grotesk', sans-serif" }}>{value}</span>
      <button onClick={() => onChange(value + 1)} style={btnSmall}>+</button>
      {label && <span style={{ fontSize: 12, color: COL.sub }}>{label}</span>}
    </div>
  );
}

const btnSmall = {
  width: 30, height: 30, borderRadius: 8, border: `1px solid ${COL.line}`,
  background: COL.paper, cursor: "pointer", fontSize: 18, lineHeight: "1",
  color: COL.ink, fontWeight: 600,
};

const selectStyle = {
  width: "100%", padding: "9px 10px", borderRadius: 8,
  border: `1px solid ${COL.line}`, background: COL.paper, color: COL.ink,
  fontSize: 14, fontFamily: "inherit",
};

function Toggle({ value, onChange }) {
  // value: "diy" | "contractor"
  return (
    <div style={{ display: "inline-flex", border: `1px solid ${COL.line}`, borderRadius: 8, overflow: "hidden" }}>
      {["diy", "contractor"].map((opt) => {
        const active = value === opt;
        return (
          <button
            key={opt}
            onClick={() => onChange(opt)}
            style={{
              padding: "6px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer",
              border: "none", textTransform: "capitalize",
              background: active ? COL.ink : "transparent",
              color: active ? "#fff" : COL.sub,
            }}
          >
            {opt === "diy" ? "DIY" : "Contractor"}
          </button>
        );
      })}
    </div>
  );
}

// ------------------------- main -------------------------
export default function HomeCostIQ() {
  const [inp, setInp] = useState({
    state: "TX",
    sqft: 2200,
    bedrooms: 3,
    bathrooms: 2,
    yearBuilt: 2005,
    lotSqft: 8000,
    heating: "gas",
    homeValue: 420000,
    adults: 2,
    children: 1,
    modeMaint: "contractor",
    modeLawn: "diy",
    modeClean: "contractor",
    cleanFreq: "monthly",
    customLines: [],
  });
  const [cadence, setCadence] = useState("monthly");
  const set = (k, v) => setInp((s) => ({ ...s, [k]: v }));

  const out = useMemo(() => estimate(inp), [inp]);

  const cadenceValue =
    cadence === "monthly" ? out.monthly :
    cadence === "quarterly" ? out.quarterly :
    cadence === "annual" ? out.annual : null;

  const addLine = () =>
    set("customLines", [...inp.customLines, { name: "", annual: "" }]);
  const updLine = (i, k, v) => {
    const c = [...inp.customLines];
    c[i] = { ...c[i], [k]: v };
    set("customLines", c);
  };
  const rmLine = (i) => set("customLines", inp.customLines.filter((_, j) => j !== i));

  return (
    <div style={{ background: COL.paper, minHeight: "100vh", color: COL.ink, fontFamily: "'Inter', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap');
        * { box-sizing: border-box; }
        input[type=range] { height: 4px; }
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-thumb { background: #d8d3c6; border-radius: 4px; }
      `}</style>

      {/* header */}
      <header style={{ borderBottom: `1px solid ${COL.line}`, padding: "16px 24px", display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 22, letterSpacing: -0.5 }}>
          HomeCost<span style={{ color: COL.copper }}>IQ</span>
        </div>
        <div style={{ fontSize: 13, color: COL.sub }}>
          What it really costs to run a US home
        </div>
      </header>

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start" }}>
        {/* -------- INPUT PANEL -------- */}
        <div style={{ flex: "1 1 360px", minWidth: 320, padding: 24, borderRight: `1px solid ${COL.line}` }}>
          <SectionTitle>Property</SectionTitle>

          <Field label="State">
            <select value={inp.state} onChange={(e) => set("state", e.target.value)} style={selectStyle}>
              {Object.keys(RATE_TABLE).sort((a, b) => RATE_TABLE[a].n.localeCompare(RATE_TABLE[b].n)).map((k) => (
                <option key={k} value={k}>{RATE_TABLE[k].n}</option>
              ))}
            </select>
          </Field>

          <Field label="Living area" hint="square feet">
            <Slider value={inp.sqft} min={400} max={8000} step={50}
              onChange={(v) => set("sqft", v)} display={`${inp.sqft.toLocaleString()} sqft`} />
          </Field>

          <Field label="Lot size" hint="total parcel; yard = lot − living area">
            <Slider value={inp.lotSqft} min={1000} max={87120} step={500}
              onChange={(v) => set("lotSqft", v)} display={`${inp.lotSqft.toLocaleString()} sqft`} />
          </Field>

          <Field label="Home value" hint="drives property tax + insurance + maintenance baseline">
            <Slider value={inp.homeValue} min={80000} max={2500000} step={10000}
              onChange={(v) => set("homeValue", v)} display={usd(inp.homeValue)} />
          </Field>

          <Field label="Year built">
            <Slider value={inp.yearBuilt} min={1900} max={2026} step={1}
              onChange={(v) => set("yearBuilt", v)} display={`${inp.yearBuilt}`} />
          </Field>

          <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
            <Field label="Bedrooms"><Stepper value={inp.bedrooms} min={0} onChange={(v) => set("bedrooms", v)} /></Field>
            <Field label="Bathrooms"><Stepper value={inp.bathrooms} min={1} onChange={(v) => set("bathrooms", v)} /></Field>
          </div>

          <Field label="Heating type">
            <select value={inp.heating} onChange={(e) => set("heating", e.target.value)} style={selectStyle}>
              <option value="gas">Natural gas furnace</option>
              <option value="oil">Oil / propane</option>
              <option value="electric">Electric resistance</option>
              <option value="heatpump">Heat pump</option>
            </select>
          </Field>

          <SectionTitle>Occupants</SectionTitle>
          <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
            <Field label="Adults"><Stepper value={inp.adults} min={1} onChange={(v) => set("adults", v)} /></Field>
            <Field label="Children"><Stepper value={inp.children} min={0} onChange={(v) => set("children", v)} /></Field>
          </div>

          <SectionTitle>Who does the work?</SectionTitle>
          <ModeRow label="Maintenance & repairs" value={inp.modeMaint} onChange={(v) => set("modeMaint", v)} />
          <ModeRow label="Lawn & pest" value={inp.modeLawn} onChange={(v) => set("modeLawn", v)} />
          <ModeRow label="Cleaning" value={inp.modeClean} onChange={(v) => set("modeClean", v)} />
          {inp.modeClean === "contractor" && (
            <Field label="Cleaning frequency">
              <select value={inp.cleanFreq} onChange={(e) => set("cleanFreq", e.target.value)} style={selectStyle}>
                <option value="none">None</option>
                <option value="monthly">Monthly</option>
                <option value="biweekly">Every 2 weeks</option>
                <option value="weekly">Weekly</option>
              </select>
            </Field>
          )}

          <SectionTitle>Other line items</SectionTitle>
          {inp.customLines.map((c, i) => (
            <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "center" }}>
              <input value={c.name} placeholder="e.g. HOA dues"
                onChange={(e) => updLine(i, "name", e.target.value)}
                style={{ ...selectStyle, flex: 2 }} />
              <input value={c.annual} placeholder="$/yr" type="number"
                onChange={(e) => updLine(i, "annual", e.target.value)}
                style={{ ...selectStyle, flex: 1 }} />
              <button onClick={() => rmLine(i)} style={btnSmall}>×</button>
            </div>
          ))}
          <button onClick={addLine} style={{ ...btnSmall, width: "auto", padding: "6px 14px", borderRadius: 8, fontSize: 13 }}>
            + Add line item
          </button>
        </div>

        {/* -------- RESULTS PANEL -------- */}
        <div style={{ flex: "2 1 480px", minWidth: 340, padding: 24 }}>
          {/* cadence switch */}
          <div style={{ display: "inline-flex", border: `1px solid ${COL.line}`, borderRadius: 10, overflow: "hidden", marginBottom: 20, flexWrap: "wrap" }}>
            {["monthly", "quarterly", "seasonal", "annual"].map((c) => {
              const active = cadence === c;
              return (
                <button key={c} onClick={() => setCadence(c)}
                  style={{
                    padding: "8px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer",
                    border: "none", textTransform: "capitalize",
                    background: active ? COL.ink : "transparent", color: active ? "#fff" : COL.sub,
                  }}>
                  {c}
                </button>
              );
            })}
          </div>

          {/* headline number */}
          <div style={{ marginBottom: 24 }}>
            {cadence !== "seasonal" ? (
              <>
                <div style={{ fontSize: 13, color: COL.sub, marginBottom: 4 }}>
                  Estimated {cadence} cost to operate this home
                </div>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 56, fontWeight: 700, lineHeight: 1, color: COL.ink, fontVariantNumeric: "tabular-nums" }}>
                  {usd(cadenceValue)}
                </div>
                <div style={{ fontSize: 13, color: COL.sub, marginTop: 6 }}>
                  {usd(out.annual)} per year · {usd(out.monthly)}/mo · {usd(out.quarterly)}/qtr
                </div>
              </>
            ) : (
              <>
                <div style={{ fontSize: 13, color: COL.sub, marginBottom: 10 }}>
                  Seasonal distribution (weighted, not just annual ÷ 4)
                </div>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  {out.seasonal.map((v, i) => (
                    <div key={i} style={{ flex: "1 1 120px", border: `1px solid ${COL.line}`, borderRadius: 10, padding: 12, background: COL.panel }}>
                      <div style={{ fontSize: 12, color: COL.sub }}>{SEASON_LABELS[i]}</div>
                      <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 24, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{usd(v)}</div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* breakdown: donut + seasonal bar */}
          <div style={{ display: "flex", gap: 20, flexWrap: "wrap", marginBottom: 8 }}>
            <div style={{ flex: "1 1 240px", background: COL.panel, border: `1px solid ${COL.line}`, borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Where the money goes (annual)</div>
              <div style={{ height: 200 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={out.breakdown} dataKey="annual" nameKey="cat" innerRadius={50} outerRadius={80} paddingAngle={2}>
                      {out.breakdown.map((d, i) => <Cell key={i} fill={d.color} />)}
                    </Pie>
                    <Tooltip formatter={(v, n) => [usd(v), n]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {out.breakdown.map((d) => (
                  <div key={d.cat} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 13 }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ width: 10, height: 10, borderRadius: 2, background: d.color, display: "inline-block" }} />
                      {d.cat}
                    </span>
                    <span style={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{usd(d.annual)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ flex: "1 1 240px", background: COL.panel, border: `1px solid ${COL.line}`, borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Cost by season</div>
              <div style={{ height: 232 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={out.seasonal.map((v, i) => ({ season: SEASON_LABELS[i], cost: v }))}>
                    <XAxis dataKey="season" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis hide />
                    <Tooltip formatter={(v) => usd(v)} />
                    <Bar dataKey="cost" radius={[6, 6, 0, 0]} fill={COL.slate} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* line item table */}
          <div style={{ background: COL.panel, border: `1px solid ${COL.line}`, borderRadius: 12, padding: 16, marginTop: 12 }}>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10 }}>Line items</div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ color: COL.sub, textAlign: "left" }}>
                  <th style={th}>Item</th>
                  <th style={{ ...th, textAlign: "right" }}>Annual</th>
                  <th style={{ ...th, textAlign: "right" }}>Monthly</th>
                </tr>
              </thead>
              <tbody>
                {out.lines.map((l, i) => (
                  <tr key={i} style={{ borderTop: `1px solid ${COL.line}` }}>
                    <td style={td}>
                      <span style={{ width: 8, height: 8, borderRadius: 2, background: CATEGORY_META[l.cat]?.color, display: "inline-block", marginRight: 8 }} />
                      {l.name}
                    </td>
                    <td style={{ ...td, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{usd(l.annual)}</td>
                    <td style={{ ...td, textAlign: "right", color: COL.sub, fontVariantNumeric: "tabular-nums" }}>{usd(l.annual / 12)}</td>
                  </tr>
                ))}
                <tr style={{ borderTop: `2px solid ${COL.ink}` }}>
                  <td style={{ ...td, fontWeight: 700 }}>Total</td>
                  <td style={{ ...td, textAlign: "right", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{usd(out.annual)}</td>
                  <td style={{ ...td, textAlign: "right", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{usd(out.monthly)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* assumptions */}
          <div style={{ background: "#FFF8F0", border: `1px solid #EBD8C4`, borderRadius: 12, padding: 16, marginTop: 12, fontSize: 12.5, color: "#5C4631", lineHeight: 1.6 }}>
            <div style={{ fontWeight: 700, marginBottom: 6, color: COL.copper }}>Assumptions & caveats</div>
            <div>
              Engine <strong>{out.version}</strong>. State rates are <strong>rough illustrative
              approximations</strong>, not sourced or verified data, so treat every figure as a
              ballpark only. For {out.rate.n}: electricity ~{out.rate.elec}¢/kWh,
              property tax ~{out.rate.tax}% of value, insurance ~${out.rate.ins}/$1k,
              climate profile "{out.rate.climate}". Maintenance uses the 1% rule scaled by home
              age. DIY trims roughly the labor half of maintenance, lawn, pest, and cleaning.
              Excludes mortgage principal & interest, HOA unless added, and major one-off
              replacements.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const th = { padding: "6px 4px", fontWeight: 600, fontSize: 12 };
const td = { padding: "8px 4px" };

function SectionTitle({ children }) {
  return (
    <div style={{
      fontFamily: "'Space Grotesk', sans-serif", fontSize: 12, fontWeight: 600,
      textTransform: "uppercase", letterSpacing: 1.2, color: COL.copper,
      marginTop: 8, marginBottom: 14, paddingBottom: 6, borderBottom: `1px solid ${COL.line}`,
    }}>
      {children}
    </div>
  );
}

function ModeRow({ label, value, onChange }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
      <span style={{ fontSize: 13, fontWeight: 500 }}>{label}</span>
      <Toggle value={value} onChange={onChange} />
    </div>
  );
}
