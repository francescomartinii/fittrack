import { useState, useEffect, useRef } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Home, Apple, Dumbbell, TrendingUp, Bot, Plus, Camera, Search, X, Droplets, Trash2, Send, ChevronRight, Play, Heart, Timer, CheckCircle, SkipForward, Zap } from "lucide-react";

const G = "#16a34a", GL = "#f0fdf4", TODAY = new Date().toISOString().split("T")[0];
const MEALS = ["Colazione", "Pranzo", "Cena", "Spuntino"];
const SCHEDA_COLORS = ["#3b82f6", "#8b5cf6", "#f59e0b", "#ef4444", "#06b6d4", "#ec4899"];

const SAMPLE_SCHEDE = [
    {
        id: 1, name: "Push Day", color: "#3b82f6", exercises: [
            { id: 1, name: "Bench Press", sets: 4, reps: 8, rest: 90, weight: 80 },
            { id: 2, name: "Shoulder Press", sets: 3, reps: 10, rest: 60, weight: 50 },
            { id: 3, name: "Tricep Pushdown", sets: 3, reps: 12, rest: 60, weight: 25 },
        ]
    },
    {
        id: 2, name: "Pull Day", color: "#8b5cf6", exercises: [
            { id: 1, name: "Deadlift", sets: 4, reps: 5, rest: 120, weight: 100 },
            { id: 2, name: "Pull-ups", sets: 4, reps: 8, rest: 90, weight: 0 },
            { id: 3, name: "Bicep Curl", sets: 3, reps: 12, rest: 60, weight: 15 },
        ]
    },
    {
        id: 3, name: "Leg Day", color: "#f59e0b", exercises: [
            { id: 1, name: "Squat", sets: 4, reps: 8, rest: 120, weight: 90 },
            { id: 2, name: "Leg Press", sets: 3, reps: 12, rest: 90, weight: 120 },
            { id: 3, name: "Calf Raises", sets: 4, reps: 15, rest: 45, weight: 60 },
        ]
    },
];

function Ring({ val, max, color, size = 110 }) {
    const r = 42, c = 2 * Math.PI * r, d = Math.min(val / max, 1) * c;
    return (
        <svg width={size} height={size} viewBox="0 0 100 100">
            <circle cx="50" cy="50" r={r} fill="none" stroke="#e5e7eb" strokeWidth="9" />
            <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="9"
                strokeDasharray={`${d} ${c}`} strokeLinecap="round" transform="rotate(-90 50 50)"
                style={{ transition: "stroke-dasharray .4s" }} />
            <text x="50" y="45" textAnchor="middle" fontSize="17" fontWeight="600" fill="#111">{val}</text>
            <text x="50" y="60" textAnchor="middle" fontSize="10" fill="#9ca3af">kcal</text>
        </svg>
    );
}
function MBar({ label, val, max, color }) {
    return (
        <div style={{ marginBottom: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#6b7280", marginBottom: 3 }}>
                <span>{label}</span><span>{val}g</span>
            </div>
            <div style={{ height: 6, background: "#e5e7eb", borderRadius: 4, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${Math.min(val / max * 100, 100)}%`, background: color, borderRadius: 4, transition: "width .4s" }} />
            </div>
        </div>
    );
}
function Card({ children, style = {} }) {
    return <div style={{ background: "white", borderRadius: 16, padding: 16, marginBottom: 12, boxShadow: "0 1px 4px rgba(0,0,0,0.07)", ...style }}>{children}</div>;
}
function Btn({ children, onClick, style = {}, secondary, danger }) {
    const bg = danger ? "#ef4444" : secondary ? "#f3f4f6" : G;
    const col = secondary ? "#374151" : "white";
    return <button onClick={onClick} style={{ background: bg, color: col, border: "none", borderRadius: 10, padding: "8px 14px", cursor: "pointer", fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 5, ...style }}>{children}</button>;
}

function RestTimer({ seconds, total, onSkip }) {
    const pct = seconds / total;
    const r = 54, c = 2 * Math.PI * r, d = pct * c;
    return (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, padding: "20px 0" }}>
            <svg width={140} height={140} viewBox="0 0 120 120">
                <circle cx="60" cy="60" r={r} fill="none" stroke="#e5e7eb" strokeWidth="8" />
                <circle cx="60" cy="60" r={r} fill="none" stroke="#3b82f6" strokeWidth="8"
                    strokeDasharray={`${d} ${c}`} strokeLinecap="round" transform="rotate(-90 60 60)"
                    style={{ transition: "stroke-dasharray .9s linear" }} />
                <text x="60" y="55" textAnchor="middle" fontSize="28" fontWeight="700" fill="#111">{seconds}</text>
                <text x="60" y="74" textAnchor="middle" fontSize="12" fill="#9ca3af">secondi</text>
            </svg>
            <p style={{ margin: 0, fontSize: 14, color: "#6b7280", fontWeight: 500 }}>Riposo in corso...</p>
            <button onClick={onSkip} style={{ background: "#f3f4f6", border: "none", borderRadius: 10, padding: "8px 20px", cursor: "pointer", fontSize: 13, display: "flex", alignItems: "center", gap: 6, color: "#374151", fontWeight: 600 }}>
                <SkipForward size={14} /> Salta riposo
            </button>
        </div>
    );
}

export default function FitTrack() {
    const [tab, setTab] = useState("home");
    const [date, setDate] = useState(TODAY);
    const [foods, setFoods] = useState({});
    const [water, setWater] = useState({});
    const [bodyLogs, setBodyLogs] = useState([]);
    const [schede, setSchede] = useState(SAMPLE_SCHEDE);
    const [sessionHistory, setSessionHistory] = useState([]);
    const goals = { cal: 2000, prot: 150, carbs: 200, fat: 65, water: 8 };

    // Session state
    const [session, setSession] = useState(null);
    // session: {scheda, startTime, exIdx, setIdx, phase:'work'|'rest'|'done', restLeft, restTotal, log:[], curReps:'', curWeight:'', curHR:''}

    // AI
    const [aiMsgs, setAiMsgs] = useState([{ role: "assistant", content: "Ciao! Sono il tuo AI Coach 💪 Dimmi come posso aiutarti con dieta o allenamento!" }]);
    const [aiInput, setAiInput] = useState(""), [aiLoad, setAiLoad] = useState(false);
    const aiRef = useRef(null);

    // Food
    const [fModal, setFModal] = useState(null), [fQuery, setFQuery] = useState(""), [fResults, setFResults] = useState([]), [fLoad, setFLoad] = useState(false);
    const [selFood, setSelFood] = useState(null), [fQty, setFQty] = useState("100");
    // Scanner
    const [scanOpen, setScanOpen] = useState(false), [scanMeal, setScanMeal] = useState(null), [scanMsg, setScanMsg] = useState(""), [manBarcode, setManBarcode] = useState("");
    const videoRef = useRef(null), streamRef = useRef(null), intRef = useRef(null);
    // Scheda modals
    const [schedaModal, setSchedaModal] = useState(false);
    const [newScheda, setNewScheda] = useState({ name: "", color: SCHEDA_COLORS[0], exercises: [] });
    const [newExName, setNewExName] = useState(""), newExRef = useRef(null);
    // Body
    const [bModal, setBModal] = useState(false), [nb, setNb] = useState({ weight: "", waist: "", arms: "" });

    const df = foods[date] || [];
    const cal = df.reduce((s, f) => s + f.cal * f.qty / 100, 0) | 0;
    const prot = df.reduce((s, f) => s + f.prot * f.qty / 100, 0) | 0;
    const carbs = df.reduce((s, f) => s + f.carbs * f.qty / 100, 0) | 0;
    const fat = df.reduce((s, f) => s + f.fat * f.qty / 100, 0) | 0;
    const wtr = water[date] || 0;
    const lastW = [...bodyLogs].reverse().find(b => b.weight)?.weight ?? "—";
    const wData = bodyLogs.filter(b => b.weight).map(b => ({ d: b.date.slice(5), kg: b.weight }));

    useEffect(() => { aiRef.current?.scrollIntoView({ behavior: "smooth" }) }, [aiMsgs]);

    // Rest timer countdown
    useEffect(() => {
        if (!session || session.phase !== "rest" || session.restLeft <= 0) return;
        const t = setTimeout(() => setSession(s => s ? { ...s, restLeft: s.restLeft - 1 } : null), 1000);
        return () => clearTimeout(t);
    }, [session?.phase, session?.restLeft]);

    useEffect(() => {
        if (session?.phase === "rest" && session?.restLeft === 0) advanceSession();
    }, [session?.restLeft]);

    const startSession = (scheda) => {
        setSession({
            scheda, startTime: Date.now(), exIdx: 0, setIdx: 0,
            phase: "work", restLeft: 0, restTotal: 0,
            log: [], curReps: "", curWeight: String(scheda.exercises[0]?.weight || ""), curHR: ""
        });
    };

    const completeSet = () => {
        setSession(s => {
            if (!s) return null;
            const ex = s.scheda.exercises[s.exIdx];
            const newLog = [...s.log, { exName: ex.name, setNum: s.setIdx + 1, reps: s.curReps, weight: s.curWeight, hr: s.curHR }];
            return { ...s, log: newLog, phase: "rest", restLeft: ex.rest, restTotal: ex.rest };
        });
    };

    const advanceSession = () => {
        setSession(s => {
            if (!s) return null;
            const { scheda, exIdx, setIdx } = s;
            const ex = scheda.exercises[exIdx];
            if (setIdx + 1 < ex.sets) {
                return { ...s, setIdx: setIdx + 1, phase: "work", curReps: "", curWeight: String(ex.weight || ""), curHR: "" };
            }
            if (exIdx + 1 < scheda.exercises.length) {
                const nextEx = scheda.exercises[exIdx + 1];
                return { ...s, exIdx: exIdx + 1, setIdx: 0, phase: "work", curReps: "", curWeight: String(nextEx.weight || ""), curHR: "" };
            }
            return { ...s, phase: "done" };
        });
    };

    const endSession = () => {
        if (session) {
            const dur = Math.round((Date.now() - session.startTime) / 60000);
            setSessionHistory(h => [...h, { date, schedaName: session.scheda.name, dur, log: session.log, color: session.scheda.color }]);
        }
        setSession(null);
    };

    const totalSets = session ? session.scheda.exercises.reduce((s, e) => s + e.sets, 0) : 0;
    const doneSets = session ? session.log.length : 0;
    const sessionProgress = totalSets > 0 ? doneSets / totalSets : 0;

    // Food helpers
    const searchFood = async (q) => {
        if (!q.trim()) return; setFLoad(true); setFResults([]);
        try {
            const r = await fetch(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&json=1&page_size=8&fields=product_name,nutriments,code&search_simple=1&action=process&lc=it`);
            const d = await r.json();
            setFResults((d.products || []).filter(p => p.product_name && p.nutriments));
        } catch { setFResults([]); }
        setFLoad(false);
    };
    const fetchBarcode = async (code, meal) => {
        setScanMsg("Caricamento...");
        try {
            const r = await fetch(`https://world.openfoodfacts.org/api/v0/product/${code}.json`);
            const d = await r.json();
            if (d.status === 1 && d.product) {
                const p = d.product, n = p.nutriments || {};
                stopScan();
                openFModal(meal, { name: p.product_name || "Prodotto", cal: n["energy-kcal_100g"] || 0, prot: n["proteins_100g"] || 0, carbs: n["carbohydrates_100g"] || 0, fat: n["fat_100g"] || 0 });
            } else { setScanMsg("Prodotto non trovato."); }
        } catch { setScanMsg("Errore di rete."); }
    };
    const openFModal = (meal, pre = null) => { setFModal({ meal }); setFQuery(""); setFResults([]); setSelFood(pre); setFQty("100"); };
    const addFood = () => {
        if (!selFood) return;
        const e = { id: Date.now(), meal: fModal.meal, name: selFood.name, qty: parseFloat(fQty) || 100, cal: +selFood.cal || 0, prot: +selFood.prot || 0, carbs: +selFood.carbs || 0, fat: +selFood.fat || 0 };
        setFoods(f => ({ ...f, [date]: [...(f[date] || []), e] }));
        setFModal(null); setSelFood(null);
    };
    const startScan = async (meal) => {
        setScanMeal(meal); setScanOpen(true); setScanMsg("Avvio fotocamera..."); setManBarcode("");
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
            streamRef.current = stream;
            if (videoRef.current) { videoRef.current.srcObject = stream; videoRef.current.play(); }
            setScanMsg("Inquadra il codice a barre");
            if ("BarcodeDetector" in window) {
                const det = new window.BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e"] });
                intRef.current = setInterval(async () => {
                    try { const bc = await det.detect(videoRef.current); if (bc.length > 0) { clearInterval(intRef.current); fetchBarcode(bc[0].rawValue, meal); } } catch { }
                }, 600);
            } else { setScanMsg("Inserisci il codice manualmente."); }
        } catch { setScanMsg("Fotocamera non disponibile."); }
    };
    const stopScan = () => { clearInterval(intRef.current); streamRef.current?.getTracks().forEach(t => t.stop()); setScanOpen(false); };

    const sendAI = async () => {
        if (!aiInput.trim() || aiLoad) return;
        const msg = aiInput.trim(); setAiInput("");
        const updated = [...aiMsgs, { role: "user", content: msg }];
        setAiMsgs(updated); setAiLoad(true);
        const sys = `Sei un AI coach fitness. Parla in italiano. Dati oggi: Calorie ${cal}/${goals.cal}kcal, Proteine ${prot}g, Acqua ${wtr}/${goals.water} bicchieri, Peso ${lastW}kg. Rispondi in modo conciso e motivante.`;
        try {
            const apiMsgs = updated.filter((m, i) => !(i === 0 && m.role === "assistant"));
            const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 1000, system: sys, messages: apiMsgs }) });
            const d = await r.json();
            setAiMsgs(m => [...m, { role: "assistant", content: d.content?.[0]?.text || "Errore." }]);
        } catch { setAiMsgs(m => [...m, { role: "assistant", content: "Errore di connessione!" }]); }
        setAiLoad(false);
    };

    const addBody = () => {
        if (!nb.weight && !nb.waist && !nb.arms) return;
        setBodyLogs(l => [...l.filter(b => b.date !== date), { date, weight: parseFloat(nb.weight) || null, waist: parseFloat(nb.waist) || null, arms: parseFloat(nb.arms) || null }].sort((a, b) => a.date.localeCompare(b.date)));
        setNb({ weight: "", waist: "", arms: "" }); setBModal(false);
    };

    const addSchedaEx = () => {
        if (!newExName.trim()) return;
        setNewScheda(s => ({ ...s, exercises: [...s.exercises, { id: Date.now(), name: newExName, sets: 3, reps: 10, rest: 60, weight: 0 }] }));
        setNewExName("");
    };
    const updateSchedaEx = (id, k, v) => setNewScheda(s => ({ ...s, exercises: s.exercises.map(e => e.id === id ? { ...e, [k]: parseFloat(v) || 0 } : e) }));
    const removeSchedaEx = id => setNewScheda(s => ({ ...s, exercises: s.exercises.filter(e => e.id !== id) }));
    const saveScheda = () => {
        if (!newScheda.name.trim() || newScheda.exercises.length === 0) return;
        setSchede(ss => [...ss, { ...newScheda, id: Date.now() }]);
        setNewScheda({ name: "", color: SCHEDA_COLORS[0], exercises: [] });
        setSchedaModal(false);
    };
    const deleteScheda = id => setSchede(ss => ss.filter(s => s.id !== id));

    const inp = { border: "1px solid #e5e7eb", borderRadius: 10, padding: "9px 12px", fontSize: 14, width: "100%", boxSizing: "border-box", outline: "none" };
    const overlay = { position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", zIndex: 100, display: "flex", alignItems: "flex-end" };
    const sheet = { background: "white", borderRadius: "20px 20px 0 0", padding: 18, width: "100%", maxHeight: "88vh", overflowY: "auto", boxSizing: "border-box" };

    const NAV = [
        { id: "home", label: "Home", I: Home }, { id: "nutrition", label: "Nutrizione", I: Apple },
        { id: "workout", label: "Workout", I: Dumbbell }, { id: "body", label: "Corpo", I: TrendingUp }, { id: "ai", label: "Coach AI", I: Bot }
    ];

    return (
        <div style={{ fontFamily: "'Inter',sans-serif", maxWidth: 420, margin: "0 auto", height: "100vh", display: "flex", flexDirection: "column", background: "#f9fafb", position: "relative" }}>
            {/* Header */}
            <div style={{ background: "white", padding: "12px 16px 8px", borderBottom: "1px solid #f3f4f6", display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
                <span style={{ fontSize: 20, fontWeight: 700, color: G }}>FitTrack</span>
                <input type="date" value={date} onChange={e => setDate(e.target.value)} style={{ fontSize: 12, color: "#6b7280", border: "1px solid #e5e7eb", borderRadius: 8, padding: "4px 8px" }} />
            </div>

            {/* Content */}
            <div style={{ flex: 1, overflowY: "auto", padding: 14 }}>

                {/* HOME */}
                {tab === "home" && <>
                    <p style={{ fontSize: 15, fontWeight: 600, marginBottom: 12, color: "#111" }}>Panoramica di oggi</p>
                    <Card>
                        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                            <Ring val={cal} max={goals.cal} color={G} />
                            <div style={{ flex: 1 }}>
                                <MBar label="Proteine" val={prot} max={goals.prot} color="#3b82f6" />
                                <MBar label="Carboidrati" val={carbs} max={goals.carbs} color="#f59e0b" />
                                <MBar label="Grassi" val={fat} max={goals.fat} color="#ef4444" />
                            </div>
                        </div>
                    </Card>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
                        <Card style={{ marginBottom: 0 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}><Droplets size={15} color="#3b82f6" /><span style={{ fontSize: 13, fontWeight: 600 }}>Acqua</span></div>
                            <div style={{ fontSize: 22, fontWeight: 700, color: "#3b82f6" }}>{wtr}<span style={{ fontSize: 12, color: "#9ca3af" }}>/{goals.water}</span></div>
                            <div style={{ fontSize: 11, color: "#9ca3af", marginBottom: 8 }}>bicchieri</div>
                            <div style={{ display: "flex", gap: 6 }}>
                                <button onClick={() => setWater(w => ({ ...w, [date]: Math.max(0, (w[date] || 0) - 1) }))} style={{ flex: 1, background: "#eff6ff", border: "none", borderRadius: 8, padding: "4px 0", fontSize: 16, cursor: "pointer" }}>−</button>
                                <button onClick={() => setWater(w => ({ ...w, [date]: (w[date] || 0) + 1 }))} style={{ flex: 1, background: "#3b82f6", color: "white", border: "none", borderRadius: 8, padding: "4px 0", fontSize: 16, cursor: "pointer" }}>+</button>
                            </div>
                        </Card>
                        <Card style={{ marginBottom: 0 }}>
                            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Peso</div>
                            <div style={{ fontSize: 22, fontWeight: 700, color: G }}>{lastW}</div>
                            <div style={{ fontSize: 11, color: "#9ca3af", marginBottom: 8 }}>kg (ultimo)</div>
                            <button onClick={() => { setTab("body"); setBModal(true); }} style={{ width: "100%", background: "#f0fdf4", color: G, border: "none", borderRadius: 8, padding: "5px 0", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>+ Aggiorna</button>
                        </Card>
                    </div>
                    <Card>
                        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Sessioni recenti</div>
                        {sessionHistory.length === 0 ? <div style={{ color: "#9ca3af", fontSize: 13 }}>Nessuna sessione completata</div>
                            : sessionHistory.slice(-3).reverse().map((s, i) => (
                                <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 0", borderBottom: "1px solid #f3f4f6" }}>
                                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: s.color, flexShrink: 0 }} />
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontSize: 13, fontWeight: 500 }}>{s.schedaName}</div>
                                        <div style={{ fontSize: 11, color: "#9ca3af" }}>{s.date} · {s.dur} min · {s.log.length} serie</div>
                                    </div>
                                </div>
                            ))}
                        <button onClick={() => setTab("workout")} style={{ marginTop: 8, fontSize: 12, color: G, background: "none", border: "none", cursor: "pointer", fontWeight: 600, padding: 0 }}>Vai alle schede →</button>
                    </Card>
                </>}

                {/* NUTRITION */}
                {tab === "nutrition" && <>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                        <p style={{ fontSize: 15, fontWeight: 600, margin: 0, color: "#111" }}>Nutrizione</p>
                        <span style={{ fontSize: 14, fontWeight: 700, color: G }}>{cal} kcal</span>
                    </div>
                    <Card>
                        <div style={{ display: "flex", justifyContent: "space-around", textAlign: "center" }}>
                            {[["Proteine", prot, "#3b82f6"], ["Carbs", carbs, "#f59e0b"], ["Grassi", fat, "#ef4444"]].map(([l, v, c]) => (
                                <div key={l}><div style={{ fontSize: 18, fontWeight: 700, color: c }}>{v}g</div><div style={{ fontSize: 11, color: "#6b7280" }}>{l}</div></div>
                            ))}
                        </div>
                    </Card>
                    {MEALS.map(meal => {
                        const mf = df.filter(f => f.meal === meal);
                        const mc = mf.reduce((s, f) => s + f.cal * f.qty / 100, 0) | 0;
                        return (
                            <Card key={meal}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                                    <div><div style={{ fontSize: 14, fontWeight: 600 }}>{meal}</div><div style={{ fontSize: 11, color: "#9ca3af" }}>{mc} kcal</div></div>
                                    <div style={{ display: "flex", gap: 6 }}>
                                        <Btn secondary onClick={() => startScan(meal)}><Camera size={13} />Scan</Btn>
                                        <Btn onClick={() => openFModal(meal)}><Plus size={13} />Aggiungi</Btn>
                                    </div>
                                </div>
                                {mf.map(f => (
                                    <div key={f.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderTop: "1px solid #f3f4f6" }}>
                                        <div>
                                            <div style={{ fontSize: 13, fontWeight: 500 }}>{f.name}</div>
                                            <div style={{ fontSize: 11, color: "#9ca3af" }}>{f.qty}g · P:{(f.prot * f.qty / 100).toFixed(1)}g C:{(f.carbs * f.qty / 100).toFixed(1)}g G:{(f.fat * f.qty / 100).toFixed(1)}g</div>
                                        </div>
                                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                            <span style={{ fontSize: 13, fontWeight: 600, color: G }}>{(f.cal * f.qty / 100).toFixed(0)}</span>
                                            <button onClick={() => setFoods(fd => ({ ...fd, [date]: df.filter(x => x.id !== f.id) }))} style={{ background: "none", border: "none", cursor: "pointer", color: "#ef4444", padding: 0 }}><Trash2 size={14} /></button>
                                        </div>
                                    </div>
                                ))}
                            </Card>
                        );
                    })}
                    <Card>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <Droplets size={18} color="#3b82f6" />
                                <div><div style={{ fontSize: 14, fontWeight: 600 }}>Acqua</div><div style={{ fontSize: 11, color: "#9ca3af" }}>{wtr * 250}ml / {goals.water * 250}ml</div></div>
                            </div>
                            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                                <button onClick={() => setWater(w => ({ ...w, [date]: Math.max(0, (w[date] || 0) - 1) }))} style={{ background: "#eff6ff", border: "none", borderRadius: 8, padding: "4px 12px", fontSize: 17, cursor: "pointer" }}>−</button>
                                <span style={{ fontSize: 18, fontWeight: 700, color: "#3b82f6", minWidth: 22, textAlign: "center" }}>{wtr}</span>
                                <button onClick={() => setWater(w => ({ ...w, [date]: (w[date] || 0) + 1 }))} style={{ background: "#3b82f6", color: "white", border: "none", borderRadius: 8, padding: "4px 12px", fontSize: 17, cursor: "pointer" }}>+</button>
                            </div>
                        </div>
                        <div style={{ display: "flex", gap: 3, marginTop: 10 }}>
                            {Array.from({ length: goals.water }).map((_, i) => <div key={i} style={{ flex: 1, height: 6, borderRadius: 3, background: i < wtr ? "#3b82f6" : "#e5e7eb" }} />)}
                        </div>
                    </Card>
                </>}

                {/* WORKOUT — SCHEDE */}
                {tab === "workout" && <>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                        <p style={{ fontSize: 15, fontWeight: 600, margin: 0, color: "#111" }}>Le mie schede</p>
                        <Btn onClick={() => setSchedaModal(true)}><Plus size={13} />Nuova scheda</Btn>
                    </div>
                    {schede.map(scheda => (
                        <Card key={scheda.id}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                    <div style={{ width: 12, height: 36, borderRadius: 4, background: scheda.color, flexShrink: 0 }} />
                                    <div>
                                        <div style={{ fontSize: 15, fontWeight: 700 }}>{scheda.name}</div>
                                        <div style={{ fontSize: 12, color: "#9ca3af" }}>{scheda.exercises.length} esercizi · {scheda.exercises.reduce((s, e) => s + e.sets, 0)} serie tot.</div>
                                    </div>
                                </div>
                                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                    <button onClick={() => deleteScheda(scheda.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#d1d5db", padding: 4 }}><Trash2 size={14} /></button>
                                    <button onClick={() => startSession(scheda)} style={{ background: scheda.color, color: "white", border: "none", borderRadius: 10, padding: "8px 14px", cursor: "pointer", fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                                        <Play size={13} />Avvia
                                    </button>
                                </div>
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                                {scheda.exercises.map(ex => (
                                    <div key={ex.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "4px 0", borderTop: "1px solid #f9fafb" }}>
                                        <span style={{ color: "#374151" }}>{ex.name}</span>
                                        <span style={{ color: "#9ca3af" }}>{ex.sets}×{ex.reps} · {ex.rest}s riposo</span>
                                    </div>
                                ))}
                            </div>
                        </Card>
                    ))}
                    {sessionHistory.length > 0 && <>
                        <p style={{ fontSize: 14, fontWeight: 600, marginTop: 8, marginBottom: 10, color: "#111" }}>Storico sessioni</p>
                        {[...sessionHistory].reverse().map((s, i) => (
                            <Card key={i}>
                                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                    <div style={{ width: 10, height: 10, borderRadius: "50%", background: s.color, flexShrink: 0 }} />
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontSize: 14, fontWeight: 600 }}>{s.schedaName}</div>
                                        <div style={{ fontSize: 12, color: "#9ca3af" }}>{s.date} · {s.dur} min · {s.log.length} serie completate</div>
                                    </div>
                                </div>
                            </Card>
                        ))}
                    </>}
                </>}

                {/* BODY */}
                {tab === "body" && <>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                        <p style={{ fontSize: 15, fontWeight: 600, margin: 0, color: "#111" }}>Corpo & Misure</p>
                        <Btn onClick={() => setBModal(true)}><Plus size={13} />Aggiorna</Btn>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginBottom: 12 }}>
                        {[["Peso", lastW, "kg"], ["Vita", [...bodyLogs].reverse().find(b => b.waist)?.waist ?? "—", "cm"], ["Braccia", [...bodyLogs].reverse().find(b => b.arms)?.arms ?? "—", "cm"]].map(([l, v, u]) => (
                            <div key={l} style={{ background: "white", borderRadius: 14, padding: "12px 8px", textAlign: "center", boxShadow: "0 1px 4px rgba(0,0,0,0.07)" }}>
                                <div style={{ fontSize: 20, fontWeight: 700, color: G }}>{v}</div>
                                <div style={{ fontSize: 10, color: "#9ca3af" }}>{u}</div>
                                <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>{l}</div>
                            </div>
                        ))}
                    </div>
                    {wData.length > 1 && <Card>
                        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Andamento peso</div>
                        <ResponsiveContainer width="100%" height={150}>
                            <LineChart data={wData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                                <XAxis dataKey="d" tick={{ fontSize: 10 }} />
                                <YAxis tick={{ fontSize: 10 }} domain={["auto", "auto"]} />
                                <Tooltip />
                                <Line type="monotone" dataKey="kg" stroke={G} strokeWidth={2} dot={{ r: 3 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </Card>}
                    {bodyLogs.length > 0 && <Card>
                        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Storico</div>
                        {[...bodyLogs].reverse().slice(0, 10).map((b, i) => (
                            <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid #f3f4f6", fontSize: 13 }}>
                                <span style={{ color: "#6b7280" }}>{b.date}</span>
                                <span style={{ color: "#374151" }}>{b.weight ? b.weight + "kg" : ""}{b.waist ? " · vita " + b.waist + "cm" : ""}{b.arms ? " · br. " + b.arms + "cm" : ""}</span>
                            </div>
                        ))}
                    </Card>}
                </>}

                {/* AI */}
                {tab === "ai" && (
                    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 145px)" }}>
                        <p style={{ fontSize: 15, fontWeight: 600, margin: "0 0 12px", color: "#111" }}>AI Coach</p>
                        <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 10, paddingBottom: 8 }}>
                            {aiMsgs.map((m, i) => (
                                <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
                                    <div style={{ maxWidth: "82%", padding: "10px 14px", borderRadius: m.role === "user" ? "16px 16px 4px 16px" : "16px 16px 16px 4px", background: m.role === "user" ? G : "white", color: m.role === "user" ? "white" : "#111", fontSize: 13, lineHeight: 1.55, boxShadow: "0 1px 4px rgba(0,0,0,0.08)", whiteSpace: "pre-wrap" }}>{m.content}</div>
                                </div>
                            ))}
                            {aiLoad && <div style={{ display: "flex" }}><div style={{ background: "white", borderRadius: "16px 16px 16px 4px", padding: "12px 16px", boxShadow: "0 1px 4px rgba(0,0,0,0.08)" }}><div style={{ display: "flex", gap: 5 }}>{[0, 1, 2].map(i => <div key={i} style={{ width: 7, height: 7, borderRadius: "50%", background: "#d1d5db", animation: `dot ${0.8 + i * 0.15}s ease-in-out infinite alternate` }} />)}</div></div></div>}
                            <div ref={aiRef} />
                        </div>
                        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                            <input value={aiInput} onChange={e => setAiInput(e.target.value)} onKeyDown={e => e.key === "Enter" && sendAI()} placeholder="Chiedi al tuo coach..." style={{ ...inp, flex: 1 }} />
                            <button onClick={sendAI} disabled={aiLoad} style={{ background: G, color: "white", border: "none", borderRadius: 10, padding: "0 16px", cursor: "pointer" }}><Send size={16} /></button>
                        </div>
                    </div>
                )}
            </div>

            {/* Bottom Nav */}
            <div style={{ background: "white", borderTop: "1px solid #f3f4f6", display: "flex", padding: "6px 0 10px", flexShrink: 0 }}>
                {NAV.map(({ id, label, I }) => (
                    <button key={id} onClick={() => setTab(id)} style={{ flex: 1, background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 2, padding: "4px 0" }}>
                        <I size={20} color={tab === id ? G : "#9ca3af"} />
                        <span style={{ fontSize: 10, color: tab === id ? G : "#9ca3af", fontWeight: tab === id ? 600 : 400 }}>{label}</span>
                    </button>
                ))}
            </div>

            {/* ===== SESSION OVERLAY ===== */}
            {session && (
                <div style={{ position: "fixed", inset: 0, background: "#f9fafb", zIndex: 300, display: "flex", flexDirection: "column", overflowY: "auto" }}>
                    {/* Session header */}
                    <div style={{ background: "white", padding: "14px 18px", borderBottom: "1px solid #f3f4f6", display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
                        <div>
                            <div style={{ fontSize: 16, fontWeight: 700, color: session.scheda.color }}>{session.scheda.name}</div>
                            <div style={{ fontSize: 12, color: "#9ca3af" }}>{Math.round((Date.now() - session.startTime) / 60000)} min · {doneSets}/{totalSets} serie</div>
                        </div>
                        <button onClick={endSession} style={{ background: "#fef2f2", color: "#ef4444", border: "none", borderRadius: 10, padding: "7px 14px", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>Fine sessione</button>
                    </div>

                    {/* Progress bar */}
                    <div style={{ height: 4, background: "#e5e7eb" }}>
                        <div style={{ height: "100%", width: `${sessionProgress * 100}%`, background: session.scheda.color, transition: "width .4s" }} />
                    </div>

                    {session.phase === "done" ? (
                        /* SESSION DONE */
                        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24, gap: 16 }}>
                            <div style={{ width: 80, height: 80, borderRadius: "50%", background: "#f0fdf4", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <CheckCircle size={44} color={G} />
                            </div>
                            <div style={{ textAlign: "center" }}>
                                <div style={{ fontSize: 22, fontWeight: 700, color: "#111", marginBottom: 4 }}>Sessione completata!</div>
                                <div style={{ fontSize: 14, color: "#6b7280" }}>{Math.round((Date.now() - session.startTime) / 60000)} minuti · {session.log.length} serie</div>
                            </div>
                            <div style={{ background: "white", borderRadius: 16, padding: 16, width: "100%", boxShadow: "0 1px 4px rgba(0,0,0,0.07)" }}>
                                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10 }}>Riepilogo serie</div>
                                {session.log.map((l, i) => (
                                    <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "5px 0", borderBottom: "1px solid #f3f4f6" }}>
                                        <span style={{ color: "#374151" }}>{l.exName} · S{l.setNum}</span>
                                        <span style={{ color: "#6b7280" }}>{l.reps} rip · {l.weight}kg{l.hr ? ` · ${l.hr}bpm` : ""}</span>
                                    </div>
                                ))}
                            </div>
                            <Btn onClick={endSession} style={{ width: "100%", justifyContent: "center", padding: "12px 0", fontSize: 15 }}>Salva e chiudi</Btn>
                        </div>
                    ) : (
                        <div style={{ flex: 1, padding: 18, display: "flex", flexDirection: "column", gap: 14 }}>
                            {/* Exercise nav */}
                            <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 4 }}>
                                {session.scheda.exercises.map((ex, i) => (
                                    <div key={i} style={{ flexShrink: 0, padding: "5px 12px", borderRadius: 20, background: i === session.exIdx ? session.scheda.color : "#e5e7eb", color: i === session.exIdx ? "white" : "#6b7280", fontSize: 12, fontWeight: i === session.exIdx ? 700 : 400 }}>
                                        {i < session.exIdx ? "✓ " : ""}{ex.name}
                                    </div>
                                ))}
                            </div>

                            {/* Current exercise */}
                            {(() => {
                                const ex = session.scheda.exercises[session.exIdx];
                                return (
                                    <div style={{ background: "white", borderRadius: 20, padding: 20, boxShadow: "0 1px 4px rgba(0,0,0,0.07)" }}>
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
                                            <div>
                                                <div style={{ fontSize: 22, fontWeight: 700, color: "#111" }}>{ex.name}</div>
                                                <div style={{ fontSize: 14, color: session.scheda.color, fontWeight: 600, marginTop: 2 }}>Serie {session.setIdx + 1} di {ex.sets}</div>
                                            </div>
                                            <div style={{ textAlign: "center", background: "#f9fafb", borderRadius: 12, padding: "8px 14px" }}>
                                                <div style={{ fontSize: 20, fontWeight: 700 }}>{ex.reps}</div>
                                                <div style={{ fontSize: 11, color: "#9ca3af" }}>rip. target</div>
                                            </div>
                                        </div>

                                        {session.phase === "rest" ? (
                                            <RestTimer seconds={session.restLeft} total={session.restTotal} onSkip={advanceSession} />
                                        ) : (
                                            <>
                                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
                                                    <div>
                                                        <label style={{ fontSize: 12, color: "#6b7280", display: "block", marginBottom: 5 }}>Ripetizioni</label>
                                                        <input type="number" value={session.curReps} onChange={e => setSession(s => ({ ...s, curReps: e.target.value }))} placeholder={String(ex.reps)} style={{ ...inp, textAlign: "center", fontSize: 20, fontWeight: 700 }} />
                                                    </div>
                                                    <div>
                                                        <label style={{ fontSize: 12, color: "#6b7280", display: "block", marginBottom: 5 }}>Peso (kg)</label>
                                                        <input type="number" value={session.curWeight} onChange={e => setSession(s => ({ ...s, curWeight: e.target.value }))} placeholder={String(ex.weight || 0)} style={{ ...inp, textAlign: "center", fontSize: 20, fontWeight: 700 }} />
                                                    </div>
                                                </div>

                                                {/* HR input (mock Apple Watch) */}
                                                <div style={{ background: "#fff5f5", borderRadius: 12, padding: 12, marginBottom: 14, display: "flex", alignItems: "center", gap: 10 }}>
                                                    <Heart size={20} color="#ef4444" />
                                                    <div style={{ flex: 1 }}>
                                                        <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 4 }}>Frequenza cardiaca (bpm)</div>
                                                        <input type="number" value={session.curHR} onChange={e => setSession(s => ({ ...s, curHR: e.target.value }))} placeholder="es. 145" style={{ border: "none", background: "transparent", fontSize: 18, fontWeight: 700, color: "#ef4444", width: "100%", outline: "none" }} />
                                                    </div>
                                                    <div style={{ fontSize: 10, color: "#fca5a5", textAlign: "center", maxWidth: 70 }}>App iOS: live da Apple Watch</div>
                                                </div>

                                                <button onClick={completeSet} style={{ width: "100%", background: session.scheda.color, color: "white", border: "none", borderRadius: 14, padding: "14px 0", fontSize: 16, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                                                    <Zap size={18} />Completa serie
                                                </button>
                                            </>
                                        )}
                                    </div>
                                );
                            })()}

                            {/* Completed sets log */}
                            {session.log.length > 0 && (
                                <div style={{ background: "white", borderRadius: 16, padding: 14, boxShadow: "0 1px 4px rgba(0,0,0,0.07)" }}>
                                    <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Serie completate</div>
                                    {session.log.map((l, i) => (
                                        <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, padding: "4px 0", borderBottom: "1px solid #f9fafb", color: "#6b7280" }}>
                                            <span>{l.exName} S{l.setNum}</span>
                                            <span>{l.reps || "—"} rip · {l.weight || "—"}kg{l.hr ? ` · ❤️${l.hr}` : ""}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* SCHEDA MODAL */}
            {schedaModal && (
                <div style={overlay}>
                    <div style={sheet}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                            <div style={{ fontSize: 15, fontWeight: 600 }}>Nuova scheda</div>
                            <button onClick={() => setSchedaModal(false)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={20} /></button>
                        </div>
                        <input value={newScheda.name} onChange={e => setNewScheda(s => ({ ...s, name: e.target.value }))} placeholder="Nome scheda (es. Push Day)" style={{ ...inp, marginBottom: 12 }} />
                        <div style={{ marginBottom: 14 }}>
                            <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 6 }}>Colore</div>
                            <div style={{ display: "flex", gap: 8 }}>
                                {SCHEDA_COLORS.map(c => (
                                    <button key={c} onClick={() => setNewScheda(s => ({ ...s, color: c }))} style={{ width: 28, height: 28, borderRadius: "50%", background: c, border: newScheda.color === c ? "3px solid #111" : "3px solid transparent", cursor: "pointer" }} />
                                ))}
                            </div>
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Esercizi</div>
                        {newScheda.exercises.map(ex => (
                            <div key={ex.id} style={{ background: "#f9fafb", borderRadius: 12, padding: 10, marginBottom: 8 }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                                    <div style={{ fontSize: 13, fontWeight: 600 }}>{ex.name}</div>
                                    <button onClick={() => removeSchedaEx(ex.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#ef4444", padding: 0 }}><X size={14} /></button>
                                </div>
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 6 }}>
                                    {[["sets", "Serie"], ["reps", "Rip."], ["rest", "Riposo(s)"], ["weight", "Peso(kg)"]].map(([k, l]) => (
                                        <div key={k}>
                                            <div style={{ fontSize: 10, color: "#9ca3af", marginBottom: 3 }}>{l}</div>
                                            <input type="number" value={ex[k]} onChange={e => updateSchedaEx(ex.id, k, e.target.value)} style={{ ...inp, padding: "5px 6px", fontSize: 13, textAlign: "center" }} />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                        <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                            <input value={newExName} onChange={e => setNewExName(e.target.value)} onKeyDown={e => e.key === "Enter" && addSchedaEx()} placeholder="+ aggiungi esercizio..." style={{ ...inp, flex: 1 }} />
                            <Btn onClick={addSchedaEx}><Plus size={14} /></Btn>
                        </div>
                        <div style={{ display: "flex", gap: 8 }}>
                            <Btn secondary onClick={() => setSchedaModal(false)} style={{ flex: 1, justifyContent: "center" }}>Annulla</Btn>
                            <Btn onClick={saveScheda} style={{ flex: 2, justifyContent: "center" }}>Salva scheda</Btn>
                        </div>
                    </div>
                </div>
            )}

            {/* FOOD MODAL */}
            {fModal && (
                <div style={overlay}>
                    <div style={sheet}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                            <div style={{ fontSize: 15, fontWeight: 600 }}>Aggiungi a {fModal.meal}</div>
                            <button onClick={() => { setFModal(null); setSelFood(null); }} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={20} /></button>
                        </div>
                        {!selFood ? <>
                            <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                                <input value={fQuery} onChange={e => setFQuery(e.target.value)} onKeyDown={e => e.key === "Enter" && searchFood(fQuery)} placeholder="Cerca alimento..." style={{ ...inp, flex: 1 }} />
                                <button onClick={() => searchFood(fQuery)} style={{ background: G, color: "white", border: "none", borderRadius: 10, padding: "0 14px", cursor: "pointer" }}><Search size={16} /></button>
                            </div>
                            {fLoad && <div style={{ textAlign: "center", color: "#9ca3af", fontSize: 13, padding: 12 }}>Ricerca...</div>}
                            {fResults.map((p, i) => {
                                const n = p.nutriments || {};
                                return (
                                    <div key={i} onClick={() => setSelFood({ name: p.product_name, cal: n["energy-kcal_100g"] || 0, prot: n["proteins_100g"] || 0, carbs: n["carbohydrates_100g"] || 0, fat: n["fat_100g"] || 0 })}
                                        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid #f3f4f6", cursor: "pointer" }}>
                                        <div>
                                            <div style={{ fontSize: 13, fontWeight: 500 }}>{p.product_name}</div>
                                            <div style={{ fontSize: 11, color: "#9ca3af" }}>{(n["energy-kcal_100g"] || 0).toFixed(0)} kcal · P:{(n["proteins_100g"] || 0).toFixed(1)}g C:{(n["carbohydrates_100g"] || 0).toFixed(1)}g</div>
                                        </div>
                                        <ChevronRight size={16} color="#9ca3af" />
                                    </div>
                                );
                            })}
                        </> : <>
                            <div style={{ background: "#f9fafb", borderRadius: 12, padding: 14, marginBottom: 14 }}>
                                <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>{selFood.name}</div>
                                <div style={{ fontSize: 12, color: "#6b7280" }}>Per 100g: {(+selFood.cal).toFixed(0)} kcal · P:{(+selFood.prot).toFixed(1)}g · C:{(+selFood.carbs).toFixed(1)}g · G:{(+selFood.fat).toFixed(1)}g</div>
                            </div>
                            <div style={{ marginBottom: 14 }}>
                                <label style={{ fontSize: 13, fontWeight: 600, display: "block", marginBottom: 6 }}>Quantità (grammi)</label>
                                <input type="number" value={fQty} onChange={e => setFQty(e.target.value)} style={inp} />
                            </div>
                            <div style={{ background: GL, borderRadius: 10, padding: 12, marginBottom: 14, fontSize: 13 }}>
                                <div style={{ fontWeight: 600, color: G, marginBottom: 4 }}>Totale per {fQty}g:</div>
                                <div style={{ color: "#374151" }}>{(selFood.cal * (parseFloat(fQty) || 100) / 100).toFixed(0)} kcal · P:{(selFood.prot * (parseFloat(fQty) || 100) / 100).toFixed(1)}g · C:{(selFood.carbs * (parseFloat(fQty) || 100) / 100).toFixed(1)}g · G:{(selFood.fat * (parseFloat(fQty) || 100) / 100).toFixed(1)}g</div>
                            </div>
                            <div style={{ display: "flex", gap: 8 }}>
                                <Btn secondary onClick={() => setSelFood(null)} style={{ flex: 1, justifyContent: "center" }}>← Indietro</Btn>
                                <Btn onClick={addFood} style={{ flex: 2, justifyContent: "center" }}>Aggiungi</Btn>
                            </div>
                        </>}
                    </div>
                </div>
            )}

            {/* SCANNER */}
            {scanOpen && (
                <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.92)", zIndex: 200, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, padding: 20 }}>
                    <div style={{ color: "white", fontSize: 16, fontWeight: 600 }}>Scanner Barcode</div>
                    <video ref={videoRef} style={{ width: "100%", maxWidth: 360, borderRadius: 14, background: "#000", aspectRatio: "4/3", objectFit: "cover" }} autoPlay playsInline muted />
                    <div style={{ color: "#d1d5db", fontSize: 13, textAlign: "center" }}>{scanMsg}</div>
                    <div style={{ display: "flex", gap: 8, width: "100%", maxWidth: 340 }}>
                        <input value={manBarcode} onChange={e => setManBarcode(e.target.value)} placeholder="Inserisci codice manualmente..." style={{ flex: 1, background: "#1f2937", border: "1px solid #374151", color: "white", borderRadius: 10, padding: "9px 12px", fontSize: 13 }} />
                        <button onClick={async () => { if (manBarcode) { clearInterval(intRef.current); await fetchBarcode(manBarcode, scanMeal); } }} style={{ background: G, color: "white", border: "none", borderRadius: 10, padding: "0 14px", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>Cerca</button>
                    </div>
                    <button onClick={stopScan} style={{ background: "#ef4444", color: "white", border: "none", borderRadius: 10, padding: "10px 28px", cursor: "pointer", fontSize: 14 }}>Chiudi</button>
                </div>
            )}

            {/* BODY MODAL */}
            {bModal && (
                <div style={overlay}>
                    <div style={sheet}>
                        <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 14 }}>Misure di oggi</div>
                        {[["weight", "Peso (kg)", "es. 75"], ["waist", "Girovita (cm)", "es. 82"], ["arms", "Braccia (cm)", "es. 35"]].map(([k, l, ph]) => (
                            <div key={k} style={{ marginBottom: 12 }}>
                                <label style={{ fontSize: 12, color: "#6b7280", display: "block", marginBottom: 5 }}>{l}</label>
                                <input type="number" value={nb[k]} onChange={e => setNb(b => ({ ...b, [k]: e.target.value }))} placeholder={ph} style={inp} />
                            </div>
                        ))}
                        <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                            <Btn secondary onClick={() => setBModal(false)} style={{ flex: 1, justifyContent: "center" }}>Annulla</Btn>
                            <Btn onClick={addBody} style={{ flex: 2, justifyContent: "center" }}>Salva</Btn>
                        </div>
                    </div>
                </div>
            )}

            <style>{`@keyframes dot{0%{opacity:.25}100%{opacity:1}}`}</style>
        </div>
    );
}