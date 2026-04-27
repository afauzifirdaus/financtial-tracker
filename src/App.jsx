import { useState, useEffect } from "react";

const MONTHS = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];

const DEFAULT_PLAN = {
  income: 10750000,
  items: [
    { id: 1, label: "🏠 Kos", planned: 1650000, category: "fixed" },
    { id: 2, label: "🍽️ Makan & Minum", planned: 2250000, category: "fixed" },
    { id: 3, label: "🚗 Transportasi", planned: 800000, category: "fixed" },
    { id: 4, label: "💑 Nafkah Istri", planned: 3000000, category: "fixed" },
    { id: 5, label: "👩 Ibu (Listrik & Air)", planned: 500000, category: "fixed" },
    { id: 6, label: "📱 Tagihan", planned: 150000, category: "fixed" },
    { id: 7, label: "🎬 Hiburan", planned: 500000, category: "variable" },
    { id: 8, label: "👔 Lifestyle", planned: 300000, category: "variable" },
    { id: 9, label: "🎲 Tak Terduga", planned: 300000, category: "variable" },
  ]
};

const fmt = (n) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
const fmtShort = (n) => {
  if (Math.abs(n) >= 1000000) return (n / 1000000).toFixed(1).replace(".", ",") + " jt";
  if (Math.abs(n) >= 1000) return (n / 1000).toFixed(0) + " rb";
  return n.toString();
};

const now = new Date();
const STORAGE_KEY = "finance_tracker_data";

export default function FinancialTracker() {
  const [month, setMonth] = useState(now.getMonth());
  const [year, setYear] = useState(now.getFullYear());
  const [income, setIncome] = useState(DEFAULT_PLAN.income);
  const [items, setItems] = useState(DEFAULT_PLAN.items.map(i => ({ ...i, actual: "" })));
  const [editingIncome, setEditingIncome] = useState(false);
  const [savedMonths, setSavedMonths] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch { return {}; }
  });
  const [saved, setSaved] = useState(false);

  const key = `${year}-${month}`;

  useEffect(() => {
    const stored = savedMonths[key];
    if (stored) {
      setIncome(stored.income);
      setItems(stored.items);
    } else {
      setIncome(DEFAULT_PLAN.income);
      setItems(DEFAULT_PLAN.items.map(i => ({ ...i, actual: "" })));
    }
  }, [key]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(savedMonths)); } catch {}
  }, [savedMonths]);

  const totalPlanned = items.reduce((s, i) => s + i.planned, 0);
  const totalActual = items.reduce((s, i) => s + (parseFloat(i.actual) || 0), 0);
  const savingsPlanned = income - totalPlanned;
  const savingsActual = income - totalActual;
  const allFilled = items.every(i => i.actual !== "");

  const handleActual = (id, val) => {
    const clean = val.replace(/[^0-9]/g, "");
    setItems(prev => prev.map(i => i.id === id ? { ...i, actual: clean } : i));
  };

  const handleSave = () => {
    setSavedMonths(prev => ({ ...prev, [key]: { income, items } }));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear(y => y - 1); } else setMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear(y => y + 1); } else setMonth(m => m + 1);
  };

  const pct = (actual, planned) => planned ? Math.min((actual / planned) * 100, 100) : 0;
  const isOver = (actual, planned) => actual > planned;

  return (
    <div style={{ fontFamily: "'Sora', sans-serif", minHeight: "100vh", background: "#0f1117", color: "#e8e8f0", padding: "20px 16px 40px" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700&family=Space+Mono:wght@400;700&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: #1a1d27; } ::-webkit-scrollbar-thumb { background: #3a3d52; border-radius: 2px; }
        input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none; }
        .card { background: #1a1d27; border-radius: 16px; border: 1px solid #2a2d3e; }
        .bar-track { height: 6px; border-radius: 3px; background: #2a2d3e; overflow: hidden; }
        .bar-fill { height: 100%; border-radius: 3px; transition: width .4s ease; }
        .amt-input { background: #0f1117; border: 1px solid #2a2d3e; border-radius: 8px; color: #e8e8f0; font-family: 'Space Mono', monospace; font-size: 13px; padding: 6px 10px; width: 100%; outline: none; transition: border-color .2s; }
        .amt-input:focus { border-color: #5b8dee; }
        .btn { border: none; cursor: pointer; border-radius: 10px; font-family: 'Sora', sans-serif; font-weight: 600; transition: all .2s; }
        .nav-btn { background: #1a1d27; border: 1px solid #2a2d3e; color: #9090b0; padding: 8px 14px; font-size: 18px; }
        .nav-btn:hover { background: #2a2d3e; color: #e8e8f0; }
        .save-btn { background: #5b8dee; color: #fff; padding: 12px 28px; font-size: 15px; width: 100%; margin-top: 12px; }
        .save-btn:hover { background: #4a7ddd; transform: translateY(-1px); }
        .save-btn.done { background: #3dbd7a; }
        .row-item { display: grid; grid-template-columns: 1fr auto; gap: 8px; align-items: center; padding: 12px 0; border-bottom: 1px solid #1e2130; }
        .row-item:last-child { border-bottom: none; }
        .tag-savings { background: linear-gradient(135deg, #1a2a4a, #1e2a3a); border: 1px solid #5b8dee44; border-radius: 14px; padding: 18px; margin-top: 16px; }
      `}</style>

      <div style={{ textAlign: "center", marginBottom: 24 }}>
        <div style={{ fontSize: 11, letterSpacing: 3, color: "#5b5b7a", textTransform: "uppercase", marginBottom: 4 }}>Financial Tracker</div>
        <h1 style={{ fontSize: 26, fontWeight: 700, margin: 0, background: "linear-gradient(135deg, #e8e8f0, #8888bb)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Anggaran Bulanan</h1>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 16, marginBottom: 20 }}>
        <button className="btn nav-btn" onClick={prevMonth}>‹</button>
        <div style={{ textAlign: "center", minWidth: 120 }}>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{MONTHS[month]}</div>
          <div style={{ fontSize: 13, color: "#5b5b7a", fontFamily: "'Space Mono', monospace" }}>{year}</div>
        </div>
        <button className="btn nav-btn" onClick={nextMonth}>›</button>
      </div>

      <div className="card" style={{ padding: 16, marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 11, color: "#5b5b7a", letterSpacing: 1, textTransform: "uppercase" }}>Pendapatan Bulan Ini</div>
            {editingIncome ? (
              <input className="amt-input" style={{ marginTop: 6, fontSize: 16, fontWeight: 700 }} type="number"
                value={income} onChange={e => setIncome(parseInt(e.target.value) || 0)}
                onBlur={() => setEditingIncome(false)} autoFocus />
            ) : (
              <div style={{ fontSize: 20, fontWeight: 700, color: "#3dbd7a", cursor: "pointer", marginTop: 2 }}
                onClick={() => setEditingIncome(true)}>{fmt(income)} <span style={{ fontSize: 12, color: "#5b5b7a" }}>✏️</span></div>
            )}
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 11, color: "#5b5b7a", textTransform: "uppercase", letterSpacing: 1 }}>Sisa Rencana</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: savingsPlanned >= 0 ? "#3dbd7a" : "#f06a6a", marginTop: 2 }}>{fmt(savingsPlanned)}</div>
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: "4px 16px", marginBottom: 16 }}>
        {["fixed", "variable"].map(cat => (
          <div key={cat}>
            <div style={{ paddingTop: 14, paddingBottom: 6, fontSize: 10, letterSpacing: 2, color: "#5b5b7a", textTransform: "uppercase" }}>
              {cat === "fixed" ? "⚙️ Pengeluaran Tetap" : "🎛️ Pengeluaran Variabel"}
            </div>
            {items.filter(i => i.category === cat).map(item => {
              const actual = parseFloat(item.actual) || 0;
              const over = isOver(actual, item.planned);
              const p = pct(actual, item.planned);
              return (
                <div key={item.id} className="row-item">
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 4 }}>{item.label}</div>
                    <div style={{ fontSize: 11, color: "#5b5b7a", marginBottom: 6, fontFamily: "'Space Mono', monospace" }}>
                      Rencana: {fmtShort(item.planned)}
                      {item.actual !== "" && (
                        <span style={{ marginLeft: 8, color: over ? "#f06a6a" : "#3dbd7a" }}>
                          {over ? `▲ +${fmtShort(actual - item.planned)}` : `✓ -${fmtShort(item.planned - actual)}`}
                        </span>
                      )}
                    </div>
                    <div className="bar-track">
                      <div className="bar-fill" style={{
                        width: `${p}%`,
                        background: over ? "linear-gradient(90deg, #f06a6a, #e04a4a)" : p > 80 ? "linear-gradient(90deg, #f0a06a, #e08040)" : "linear-gradient(90deg, #5b8dee, #3dbd7a)"
                      }} />
                    </div>
                  </div>
                  <input className="amt-input" style={{ width: 110, textAlign: "right" }}
                    type="number" placeholder="Aktual"
                    value={item.actual}
                    onChange={e => handleActual(item.id, e.target.value)}
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className="card" style={{ padding: 16 }}>
        <div style={{ fontSize: 11, color: "#5b5b7a", letterSpacing: 2, textTransform: "uppercase", marginBottom: 12 }}>Ringkasan</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          {[
            { label: "Total Rencana", value: totalPlanned, color: "#9090b0" },
            { label: "Total Aktual", value: totalActual, color: allFilled ? (totalActual > totalPlanned ? "#f06a6a" : "#5b8dee") : "#9090b0" },
          ].map(({ label, value, color }) => (
            <div key={label} style={{ background: "#0f1117", borderRadius: 10, padding: 12 }}>
              <div style={{ fontSize: 11, color: "#5b5b7a", marginBottom: 4 }}>{label}</div>
              <div style={{ fontSize: 15, fontWeight: 700, color, fontFamily: "'Space Mono', monospace" }}>{fmt(value)}</div>
            </div>
          ))}
        </div>

        <div className="tag-savings">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div>
              <div style={{ fontSize: 11, color: "#5b8dee99", letterSpacing: 1, textTransform: "uppercase" }}>💰 Tabungan Bulan Ini</div>
              <div style={{ fontSize: 22, fontWeight: 700, marginTop: 4, color: savingsActual >= 1000000 ? "#3dbd7a" : savingsActual >= 0 ? "#f0c26a" : "#f06a6a" }}>
                {allFilled ? fmt(savingsActual) : fmt(savingsPlanned)}
              </div>
              <div style={{ fontSize: 12, color: "#5b5b7a", marginTop: 2 }}>
                {allFilled ? "Realisasi" : "Estimasi berdasarkan rencana"}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 11, color: "#5b5b7a" }}>Target</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: "#5b8dee" }}>Rp 1.000.000</div>
              {allFilled && (
                <div style={{ fontSize: 11, marginTop: 2, color: savingsActual >= 1000000 ? "#3dbd7a" : "#f06a6a" }}>
                  {savingsActual >= 1000000 ? `✅ +${fmt(savingsActual - 1000000)}` : `❌ -${fmt(1000000 - savingsActual)}`}
                </div>
              )}
            </div>
          </div>
          <div style={{ marginTop: 14 }}>
            <div className="bar-track" style={{ height: 8 }}>
              <div className="bar-fill" style={{
                width: `${Math.min(((allFilled ? savingsActual : savingsPlanned) / 2000000) * 100, 100)}%`,
                background: "linear-gradient(90deg, #5b8dee, #3dbd7a)"
              }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#5b5b7a", marginTop: 4 }}>
              <span>0</span><span>1 jt (target)</span><span>2 jt</span>
            </div>
          </div>
        </div>

        <button className={`btn save-btn ${saved ? "done" : ""}`} onClick={handleSave}>
          {saved ? "✅ Tersimpan!" : "Simpan Bulan Ini"}
        </button>
      </div>

      {Object.keys(savedMonths).length > 0 && (
        <div style={{ marginTop: 20 }}>
          <div style={{ fontSize: 11, color: "#5b5b7a", letterSpacing: 2, textTransform: "uppercase", marginBottom: 10 }}>📈 Riwayat Tabungan</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {Object.entries(savedMonths).sort().map(([k, v]) => {
              const [y, m] = k.split("-");
              const totalExp = v.items.reduce((s, i) => s + (parseFloat(i.actual) || i.planned), 0);
              const sav = v.income - totalExp;
              return (
                <div key={k} className="card" style={{ padding: "10px 14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ fontWeight: 600 }}>{MONTHS[parseInt(m)]} {y}</div>
                  <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 14, fontWeight: 700, color: sav >= 0 ? "#3dbd7a" : "#f06a6a" }}>
                    {fmt(sav)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
