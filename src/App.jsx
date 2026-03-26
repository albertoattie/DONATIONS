import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_KEY;
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const MONTH_NAMES = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
const CATEGORY_COLORS = { "Salud":"#7eb8a4","Alimentación":"#e8a87c","Vivienda":"#7a9fc4","Educación":"#b07eb8","Medio Ambiente":"#8fba7a" };
const CAT_EMOJI = { "Salud":"🏥","Alimentación":"🌽","Vivienda":"🏠","Educación":"📚","Medio Ambiente":"🌿" };

export default function App() {
  const [donations, setDonations] = useState([]);
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [showForm, setShowForm] = useState(false);
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [filter, setFilter] = useState("all");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ beneficiary:"", amount:"", category:"Salud", date:"", notes:"", status:"pending" });
  const [goalForm, setGoalForm] = useState({ label:"", target:"", color:"#c8a96e" });

  useEffect(() => { fetchAll(); }, []);

  async function fetchAll() {
    setLoading(true);
    const [{ data: don }, { data: gls }] = await Promise.all([
      supabase.from("donations").select("*").order("date", { ascending: false }),
      supabase.from("goals").select("*").order("created_at", { ascending: true }),
    ]);
    setDonations(don || []);
    setGoals(gls || []);
    setLoading(false);
  }

  const approved = donations.filter(d => d.status === "approved");
  const pending = donations.filter(d => d.status === "pending");
  const totalApproved = approved.reduce((s, d) => s + Number(d.amount), 0);
  const totalPending = pending.reduce((s, d) => s + Number(d.amount), 0);

  const monthlyData = MONTH_NAMES.map((m, i) => ({
    month: m,
    total: approved.filter(d => new Date(d.date).getMonth() === i).reduce((s, d) => s + Number(d.amount), 0)
  }));

  const categoryData = Object.entries(
    donations.reduce((acc, d) => { acc[d.category] = (acc[d.category] || 0) + Number(d.amount); return acc; }, {})
  ).map(([cat, val]) => ({ cat, val }));

  const handleAdd = async () => {
    if (!form.beneficiary || !form.amount || !form.date) return;
    setSaving(true);
    const { data, error } = await supabase.from("donations").insert([{
      beneficiary: form.beneficiary, amount: Number(form.amount),
      category: form.category, date: form.date, notes: form.notes, status: form.status,
    }]).select().single();
    if (!error) setDonations(prev => [data, ...prev]);
    setForm({ beneficiary:"", amount:"", category:"Salud", date:"", notes:"", status:"pending" });
    setShowForm(false); setSaving(false);
  };

  const handleAddGoal = async () => {
    if (!goalForm.label || !goalForm.target) return;
    setSaving(true);
    const { data, error } = await supabase.from("goals").insert([{
      label: goalForm.label, target: Number(goalForm.target), color: goalForm.color,
    }]).select().single();
    if (!error) setGoals(prev => [...prev, data]);
    setGoalForm({ label:"", target:"", color:"#c8a96e" });
    setShowGoalForm(false); setSaving(false);
  };

  const toggleStatus = async (id, current) => {
    const next = current === "approved" ? "pending" : "approved";
    await supabase.from("donations").update({ status: next }).eq("id", id);
    setDonations(prev => prev.map(d => d.id === id ? { ...d, status: next } : d));
  };

  const remove = async (id) => {
    await supabase.from("donations").delete().eq("id", id);
    setDonations(prev => prev.filter(d => d.id !== id));
  };

  const removeGoal = async (id) => {
    await supabase.from("goals").delete().eq("id", id);
    setGoals(prev => prev.filter(g => g.id !== id));
  };

  const filtered = filter === "all" ? donations : donations.filter(d => d.status === filter);

  return (
    <div style={{ fontFamily:"'DM Serif Display', Georgia, serif", background:"#0f0e0c", minHeight:"100vh", color:"#e8e0d0" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:wght@300;400;500&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:#1a1917}::-webkit-scrollbar-thumb{background:#c8a96e55;border-radius:2px}
        .tab-btn{background:none;border:none;color:#8a8070;cursor:pointer;font-family:'DM Sans',sans-serif;font-size:13px;font-weight:500;padding:8px 16px;border-radius:20px;transition:all .2s;letter-spacing:.05em;text-transform:uppercase}
        .tab-btn.active{background:#c8a96e22;color:#c8a96e}.tab-btn:hover:not(.active){color:#e8e0d0}
        .card{background:#1a1917;border:1px solid #2a2822;border-radius:16px;padding:24px}
        .btn-primary{background:#c8a96e;color:#0f0e0c;border:none;border-radius:10px;padding:10px 20px;font-family:'DM Sans',sans-serif;font-size:13px;font-weight:600;cursor:pointer;transition:all .2s;letter-spacing:.03em;display:inline-flex;align-items:center;justify-content:center;gap:6px}
        .btn-primary:hover{background:#d9bc85;transform:translateY(-1px)}.btn-primary:disabled{opacity:.5;cursor:not-allowed;transform:none}
        .btn-ghost{background:none;border:1px solid #2a2822;color:#8a8070;border-radius:8px;padding:7px 14px;font-family:'DM Sans',sans-serif;font-size:12px;cursor:pointer;transition:all .2s}
        .btn-ghost:hover{border-color:#c8a96e55;color:#c8a96e}
        .input{background:#111010;border:1px solid #2a2822;border-radius:10px;color:#e8e0d0;font-family:'DM Sans',sans-serif;font-size:14px;padding:10px 14px;width:100%;outline:none;transition:border .2s}
        .input:focus{border-color:#c8a96e55}
        .badge-approved{background:#7eb8a420;color:#7eb8a4;border:1px solid #7eb8a430;border-radius:20px;padding:3px 10px;font-size:11px;font-family:'DM Sans',sans-serif;font-weight:500;cursor:pointer}
        .badge-pending{background:#e8a87c20;color:#e8a87c;border:1px solid #e8a87c30;border-radius:20px;padding:3px 10px;font-size:11px;font-family:'DM Sans',sans-serif;font-weight:500;cursor:pointer}
        .filter-btn{background:none;border:1px solid #2a2822;color:#8a8070;border-radius:20px;padding:5px 14px;font-family:'DM Sans',sans-serif;font-size:12px;cursor:pointer;transition:all .2s}
        .filter-btn.active{border-color:#c8a96e55;color:#c8a96e;background:#c8a96e11}
        .row{display:flex;align-items:center;gap:12px;padding:14px 0;border-bottom:1px solid #1e1d1b}.row:last-child{border-bottom:none}
        .overlay{position:fixed;inset:0;background:#000000bb;display:flex;align-items:center;justify-content:center;z-index:100;padding:20px}
        .modal{background:#1a1917;border:1px solid #2a2822;border-radius:20px;padding:28px;width:100%;max-width:400px}
        .label{font-family:'DM Sans',sans-serif;font-size:11px;color:#8a8070;letter-spacing:.08em;text-transform:uppercase;margin-bottom:6px}
        .progress-bar{background:#2a2822;border-radius:100px;height:8px;overflow:hidden}
        .progress-fill{height:100%;border-radius:100px;transition:width .6s cubic-bezier(.4,0,.2,1)}
        .spinner{width:16px;height:16px;border:2px solid #0f0e0c55;border-top-color:#0f0e0c;border-radius:50%;animation:spin .7s linear infinite}
        @keyframes spin{to{transform:rotate(360deg)}}
        .skeleton{background:linear-gradient(90deg,#1a1917 25%,#222120 50%,#1a1917 75%);background-size:200% 100%;animation:shimmer 1.4s infinite;border-radius:16px}
        @keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
      `}</style>

      {/* Header */}
      <div style={{ borderBottom:"1px solid #1e1d1b", padding:"0 24px" }}>
        <div style={{ maxWidth:900, margin:"0 auto", display:"flex", alignItems:"center", justifyContent:"space-between", height:64 }}>
          <div style={{ display:"flex", alignItems:"baseline", gap:8 }}>
            <span style={{ fontSize:22, letterSpacing:"-.02em" }}>donatio</span>
            <span style={{ width:7, height:7, background:"#c8a96e", borderRadius:"50%", display:"inline-block", marginBottom:3 }}></span>
          </div>
          <nav style={{ display:"flex", gap:4 }}>
            {[["dashboard","Dashboard"],["donations","Donaciones"],["goals","Metas"]].map(([id,label]) => (
              <button key={id} className={`tab-btn ${activeTab===id?"active":""}`} onClick={() => setActiveTab(id)}>{label}</button>
            ))}
          </nav>
        </div>
      </div>

      <div style={{ maxWidth:900, margin:"0 auto", padding:"32px 24px" }}>
        {loading ? (
          <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
            {[120,80,200].map((h,i) => <div key={i} className="skeleton" style={{ height:h }} />)}
          </div>
        ) : (
          <>
            {activeTab === "dashboard" && (
              <div style={{ display:"flex", flexDirection:"column", gap:24 }}>
                <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16 }}>
                  {[
                    { label:"Total Donado", value:`$${(totalApproved+totalPending).toLocaleString()}`, sub:`${donations.length} donaciones` },
                    { label:"Aprobado", value:`$${totalApproved.toLocaleString()}`, sub:`${approved.length} confirmadas`, color:"#7eb8a4" },
                    { label:"Pendiente", value:`$${totalPending.toLocaleString()}`, sub:`${pending.length} en revisión`, color:"#e8a87c" },
                  ].map((s,i) => (
                    <div key={i} className="card">
                      <div className="label">{s.label}</div>
                      <div style={{ fontSize:28, letterSpacing:"-.03em", color:s.color||"#c8a96e", marginTop:4 }}>{s.value}</div>
                      <div style={{ fontFamily:"'DM Sans',sans-serif", fontSize:12, color:"#5a5650", marginTop:4 }}>{s.sub}</div>
                    </div>
                  ))}
                </div>
                <div style={{ display:"grid", gridTemplateColumns:"2fr 1fr", gap:16 }}>
                  <div className="card">
                    <div className="label" style={{ marginBottom:20 }}>Donaciones por mes</div>
                    <ResponsiveContainer width="100%" height={160}>
                      <AreaChart data={monthlyData}>
                        <defs>
                          <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#c8a96e" stopOpacity={0.3}/>
                            <stop offset="100%" stopColor="#c8a96e" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="month" tick={{ fill:"#5a5650", fontSize:11, fontFamily:"DM Sans" }} axisLine={false} tickLine={false}/>
                        <YAxis hide/>
                        <Tooltip contentStyle={{ background:"#252320", border:"1px solid #3a3830", borderRadius:8, color:"#e8e0d0", fontFamily:"DM Sans", fontSize:12 }}/>
                        <Area type="monotone" dataKey="total" stroke="#c8a96e" strokeWidth={2} fill="url(#g1)"/>
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="card">
                    <div className="label" style={{ marginBottom:20 }}>Por categoría</div>
                    <ResponsiveContainer width="100%" height={160}>
                      <BarChart data={categoryData} barSize={18}>
                        <XAxis dataKey="cat" tick={{ fill:"#5a5650", fontSize:10, fontFamily:"DM Sans" }} axisLine={false} tickLine={false}/>
                        <YAxis hide/>
                        <Tooltip contentStyle={{ background:"#252320", border:"1px solid #3a3830", borderRadius:8, color:"#e8e0d0", fontFamily:"DM Sans", fontSize:12 }}/>
                        <Bar dataKey="val" radius={[4,4,0,0]}>
                          {categoryData.map((e,i) => <Cell key={i} fill={CATEGORY_COLORS[e.cat]||"#c8a96e"}/>)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="card">
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
                    <div className="label">Recientes</div>
                    <button className="btn-ghost" onClick={() => setActiveTab("donations")}>Ver todas →</button>
                  </div>
                  {donations.slice(0,4).map(d => (
                    <div key={d.id} className="row">
                      <div style={{ width:36, height:36, borderRadius:10, background:`${CATEGORY_COLORS[d.category]||"#c8a96e"}20`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                        <span style={{ fontSize:16 }}>{CAT_EMOJI[d.category]||"💛"}</span>
                      </div>
                      <div style={{ flex:1 }}>
                        <div style={{ fontFamily:"'DM Sans',sans-serif", fontSize:14, fontWeight:500 }}>{d.beneficiary}</div>
                        <div style={{ fontFamily:"'DM Sans',sans-serif", fontSize:12, color:"#5a5650" }}>{d.date} · {d.category}</div>
                      </div>
                      <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:16, color:"#c8a96e" }}>${Number(d.amount).toLocaleString()}</div>
                      <span className={d.status==="approved"?"badge-approved":"badge-pending"}>{d.status==="approved"?"Aprobado":"Pendiente"}</span>
                    </div>
                  ))}
                  {donations.length===0 && <div style={{ padding:"24px 0", textAlign:"center", fontFamily:"'DM Sans',sans-serif", fontSize:13, color:"#5a5650" }}>Aún no hay donaciones.</div>}
                </div>
              </div>
            )}

            {activeTab === "donations" && (
              <div style={{ display:"flex", flexDirection:"column", gap:20 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                  <div>
                    <h1 style={{ fontSize:28, letterSpacing:"-.03em" }}>Donaciones</h1>
                    <p style={{ fontFamily:"'DM Sans',sans-serif", fontSize:13, color:"#5a5650", marginTop:2 }}>{donations.length} registros en total</p>
                  </div>
                  <button className="btn-primary" onClick={() => setShowForm(true)}>+ Nueva donación</button>
                </div>
                <div style={{ display:"flex", gap:8 }}>
                  {[["all","Todas"],["approved","Aprobadas"],["pending","Pendientes"]].map(([v,l]) => (
                    <button key={v} className={`filter-btn ${filter===v?"active":""}`} onClick={() => setFilter(v)}>{l}</button>
                  ))}
                </div>
                <div className="card" style={{ padding:0 }}>
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 120px 100px 90px 110px", gap:12, padding:"12px 20px", borderBottom:"1px solid #1e1d1b" }}>
                    {["Beneficiario","Categoría","Fecha","Monto","Estado"].map(h => <div key={h} className="label" style={{ marginBottom:0 }}>{h}</div>)}
                  </div>
                  {filtered.length===0 && <div style={{ padding:40, textAlign:"center", fontFamily:"'DM Sans',sans-serif", fontSize:13, color:"#5a5650" }}>No hay donaciones</div>}
                  {filtered.map(d => (
                    <div key={d.id} style={{ display:"grid", gridTemplateColumns:"1fr 120px 100px 90px 110px", gap:12, padding:"14px 20px", borderBottom:"1px solid #1a1917", alignItems:"center", transition:"background .15s" }}
                      onMouseEnter={e => e.currentTarget.style.background="#1e1d1b"}
                      onMouseLeave={e => e.currentTarget.style.background="transparent"}>
                      <div>
                        <div style={{ fontFamily:"'DM Sans',sans-serif", fontSize:14, fontWeight:500 }}>{d.beneficiary}</div>
                        {d.notes && <div style={{ fontFamily:"'DM Sans',sans-serif", fontSize:11, color:"#5a5650", marginTop:2 }}>{d.notes}</div>}
                      </div>
                      <div style={{ fontFamily:"'DM Sans',sans-serif", fontSize:12, color:CATEGORY_COLORS[d.category]||"#c8a96e" }}>{d.category}</div>
                      <div style={{ fontFamily:"'DM Sans',sans-serif", fontSize:12, color:"#5a5650" }}>{d.date}</div>
                      <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:16, color:"#c8a96e" }}>${Number(d.amount).toLocaleString()}</div>
                      <div style={{ display:"flex", gap:8, alignItems:"center" }}>
                        <button onClick={() => toggleStatus(d.id, d.status)} style={{ background:"none", border:"none", padding:0, cursor:"pointer" }}>
                          <span className={d.status==="approved"?"badge-approved":"badge-pending"}>{d.status==="approved"?"✓ Ok":"⏳ Pend."}</span>
                        </button>
                        <button onClick={() => remove(d.id)} style={{ background:"none", border:"none", color:"#5a5650", cursor:"pointer", fontSize:18, lineHeight:1 }}>×</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "goals" && (
              <div style={{ display:"flex", flexDirection:"column", gap:20 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                  <div>
                    <h1 style={{ fontSize:28, letterSpacing:"-.03em" }}>Metas</h1>
                    <p style={{ fontFamily:"'DM Sans',sans-serif", fontSize:13, color:"#5a5650", marginTop:2 }}>Seguimiento de objetivos</p>
                  </div>
                  <button className="btn-primary" onClick={() => setShowGoalForm(true)}>+ Nueva meta</button>
                </div>
                {goals.length===0 && <div className="card" style={{ textAlign:"center", padding:40 }}><div style={{ fontFamily:"'DM Sans',sans-serif", fontSize:13, color:"#5a5650" }}>No hay metas todavía.</div></div>}
                {goals.map(g => {
                  const relevant = g.label.includes("Salud") ? approved.filter(d => d.category==="Salud").reduce((s,d)=>s+Number(d.amount),0)
                    : g.label.includes("Educación") ? approved.filter(d=>d.category==="Educación").reduce((s,d)=>s+Number(d.amount),0)
                    : totalApproved;
                  const pct = Math.min(100, Math.round((relevant/g.target)*100));
                  return (
                    <div key={g.id} className="card">
                      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:16 }}>
                        <div>
                          <div style={{ fontSize:18, letterSpacing:"-.02em" }}>{g.label}</div>
                          <div style={{ fontFamily:"'DM Sans',sans-serif", fontSize:12, color:"#5a5650", marginTop:4 }}>${relevant.toLocaleString()} de ${Number(g.target).toLocaleString()}</div>
                        </div>
                        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                          <div style={{ fontSize:32, letterSpacing:"-.04em", color:g.color }}>{pct}%</div>
                          <button onClick={() => removeGoal(g.id)} style={{ background:"none", border:"none", color:"#5a5650", cursor:"pointer", fontSize:18 }}>×</button>
                        </div>
                      </div>
                      <div className="progress-bar"><div className="progress-fill" style={{ width:`${pct}%`, background:g.color }}/></div>
                      <div style={{ display:"flex", justifyContent:"space-between", marginTop:10 }}>
                        <div style={{ fontFamily:"'DM Sans',sans-serif", fontSize:11, color:"#5a5650" }}>{pct>=100?"🎉 Meta alcanzada":`Faltan $${(g.target-relevant).toLocaleString()}`}</div>
                        <div style={{ fontFamily:"'DM Sans',sans-serif", fontSize:11, color:"#5a5650" }}>Meta: ${Number(g.target).toLocaleString()}</div>
                      </div>
                    </div>
                  );
                })}
                <div className="card">
                  <div className="label" style={{ marginBottom:20 }}>Resumen de performance</div>
                  <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16 }}>
                    {[
                      { label:"Donación promedio", value:`$${donations.length?Math.round((totalApproved+totalPending)/donations.length).toLocaleString():0}` },
                      { label:"Categoría principal", value:categoryData.sort((a,b)=>b.val-a.val)[0]?.cat||"—" },
                      { label:"Tasa de aprobación", value:`${donations.length?Math.round((approved.length/donations.length)*100):0}%` },
                    ].map((s,i) => (
                      <div key={i} style={{ textAlign:"center", padding:16, background:"#111010", borderRadius:12 }}>
                        <div className="label">{s.label}</div>
                        <div style={{ fontSize:22, letterSpacing:"-.03em", color:"#c8a96e", marginTop:4 }}>{s.value}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {showForm && (
        <div className="overlay" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2 style={{ fontSize:20, letterSpacing:"-.02em", marginBottom:20 }}>Nueva Donación</h2>
            <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
              <div><div className="label">Beneficiario *</div><input className="input" placeholder="Nombre de la organización" value={form.beneficiary} onChange={e => setForm(f=>({...f,beneficiary:e.target.value}))}/></div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                <div><div className="label">Monto *</div><input className="input" type="number" placeholder="0" value={form.amount} onChange={e => setForm(f=>({...f,amount:e.target.value}))}/></div>
                <div><div className="label">Fecha *</div><input className="input" type="date" value={form.date} onChange={e => setForm(f=>({...f,date:e.target.value}))}/></div>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                <div><div className="label">Categoría</div><select className="input" value={form.category} onChange={e => setForm(f=>({...f,category:e.target.value}))}>{Object.keys(CATEGORY_COLORS).map(c=><option key={c}>{c}</option>)}</select></div>
                <div><div className="label">Estado</div><select className="input" value={form.status} onChange={e => setForm(f=>({...f,status:e.target.value}))}><option value="pending">Pendiente</option><option value="approved">Aprobado</option></select></div>
              </div>
              <div><div className="label">Notas</div><input className="input" placeholder="Opcional" value={form.notes} onChange={e => setForm(f=>({...f,notes:e.target.value}))}/></div>
              <div style={{ display:"flex", gap:10, marginTop:4 }}>
                <button className="btn-primary" style={{ flex:1 }} onClick={handleAdd} disabled={saving}>{saving?<span className="spinner"/>:"Agregar donación"}</button>
                <button className="btn-ghost" onClick={() => setShowForm(false)}>Cancelar</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showGoalForm && (
        <div className="overlay" onClick={() => setShowGoalForm(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2 style={{ fontSize:20, letterSpacing:"-.02em", marginBottom:20 }}>Nueva Meta</h2>
            <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
              <div><div className="label">Nombre *</div><input className="input" placeholder="ej. Meta Anual 2026" value={goalForm.label} onChange={e => setGoalForm(f=>({...f,label:e.target.value}))}/></div>
              <div><div className="label">Monto objetivo *</div><input className="input" type="number" placeholder="0" value={goalForm.target} onChange={e => setGoalForm(f=>({...f,target:e.target.value}))}/></div>
              <div><div className="label">Color</div><input className="input" type="color" value={goalForm.color} onChange={e => setGoalForm(f=>({...f,color:e.target.value}))} style={{ height:44, padding:6, cursor:"pointer" }}/></div>
              <div style={{ display:"flex", gap:10, marginTop:4 }}>
                <button className="btn-primary" style={{ flex:1 }} onClick={handleAddGoal} disabled={saving}>{saving?<span className="spinner"/>:"Crear meta"}</button>
                <button className="btn-ghost" onClick={() => setShowGoalForm(false)}>Cancelar</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
