import { useState } from 'react';
import { useStore, updateSettings } from './store';
import {
  ACTIVITY, DEFAULT_BODY, bmi, bmiCategory, healthyRange, bmr, tdee, kgToLb, lbToKg, cmToFtIn, ftInToCm,
} from '../data/body';

const r0 = (n) => Math.round(n);
const r1 = (n) => Math.round(n * 10) / 10;

/* Height, weight, BMI and daily calories. Saved on this device. */
export default function BodyCalc() {
  const { settings } = useStore();
  const b = { ...DEFAULT_BODY, ...settings.body };
  const set = (patch) => updateSettings({ body: { ...b, ...patch } });
  const imperial = b.unit === 'imperial';
  const { ft, inch } = cmToFtIn(b.cm);

  const BMI = bmi(b.kg, b.cm);
  const cat = bmiCategory(BMI);
  const [lo, hi] = healthyRange(b.cm);
  const base = bmr(b);
  const daily = tdee(b);
  const targets = [
    { id: 'lose', label: 'Lose ~0.5 kg (1 lb) a week', kcal: daily - 500 },
    { id: 'maintain', label: 'Maintain weight', kcal: daily },
    { id: 'gain', label: 'Gain lean muscle slowly', kcal: daily + 300 },
  ];
  const w = (kg) => (imperial ? `${r0(kgToLb(kg))} lbs` : `${r1(kg)} kg`);
  // BMI marker position on a 15–40 scale
  const marker = Math.min(Math.max((BMI - 15) / 25, 0), 1);

  return (
    <div className="screen">
      <h1 className="screen__title">Body & calories</h1>

      <section className="panel form-list">
        <div className="field">
          <span>Units</span>
          <div className="seg seg--sm">
            {[['metric', 'kg · cm'], ['imperial', 'lbs · ft']].map(([v, l]) => (
              <button key={v} className={b.unit === v ? 'is-active' : ''} onClick={() => set({ unit: v })}>{l}</button>
            ))}
          </div>
        </div>
        <div className="field">
          <span>Sex <small className="muted">(for the calorie formula)</small></span>
          <div className="seg seg--sm">
            {[['female', 'Female'], ['male', 'Male']].map(([v, l]) => (
              <button key={v} className={b.sex === v ? 'is-active' : ''} onClick={() => set({ sex: v })}>{l}</button>
            ))}
          </div>
        </div>
        <NumField label="Age" value={b.age} unit="years" min={13} max={100} onChange={(v) => set({ age: v })} />
        {imperial ? (
          <div className="field">
            <span>Height</span>
            <div className="num-pair">
              <Num value={ft} min={3} max={8} onChange={(v) => set({ cm: ftInToCm(v, inch) })} /><small>ft</small>
              <Num value={inch} min={0} max={11} onChange={(v) => set({ cm: ftInToCm(ft, v) })} /><small>in</small>
            </div>
          </div>
        ) : (
          <NumField label="Height" value={r0(b.cm)} unit="cm" min={100} max={250} onChange={(v) => set({ cm: v })} />
        )}
        {imperial
          ? <NumField label="Weight" value={r0(kgToLb(b.kg))} unit="lbs" min={66} max={660} onChange={(v) => set({ kg: lbToKg(v) })} />
          : <NumField label="Weight" value={r1(b.kg)} unit="kg" min={30} max={300} step={0.1} onChange={(v) => set({ kg: v })} />}
        <label className="field field--col">
          <span>Activity level</span>
          <select className="select" value={b.activity} onChange={(e) => set({ activity: e.target.value })}>
            {ACTIVITY.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
          </select>
        </label>
      </section>

      <section className="panel">
        <div className="panel__head"><h3>BMI</h3><span className={`chip chip--${cat.tone}`}>{cat.label}</span></div>
        <div className="bmi">
          <b className="bmi__num">{r1(BMI)}</b>
          <div className="bmi__bar"><span style={{ left: `${marker * 100}%` }} /></div>
          <div className="bmi__scale"><span>15</span><span>18.5</span><span>25</span><span>30</span><span>40</span></div>
        </div>
        <p className="muted small">Healthy weight for your height: <b>{w(lo)} – {w(hi)}</b>. BMI doesn’t tell muscle from fat, so treat it as a rough guide.</p>
      </section>

      <section className="panel">
        <h3>Daily calories</h3>
        <div className="kcal-grid">
          <div className="tile"><b className="tile__num">{r0(base)}</b><span className="muted">kcal at rest (BMR)</span></div>
          <div className="tile"><b className="tile__num">{r0(daily)}</b><span className="muted">kcal to maintain</span></div>
        </div>
        <div className="targets">
          {targets.map((t) => (
            <button key={t.id} className={`target ${b.goal === t.id ? 'is-on' : ''}`} onClick={() => set({ goal: t.id })}>
              <span>{t.label}</span><b>{r0(Math.max(t.kcal, b.sex === 'male' ? 1500 : 1200))} kcal</b>
            </button>
          ))}
        </div>
        <p className="muted small">Uses the Mifflin-St Jeor formula. These are estimates. A doctor or dietitian can give personal advice.</p>
      </section>

      <Converter />
    </div>
  );
}

function Converter() {
  const [kg, setKg] = useState('');
  const [lb, setLb] = useState('');
  return (
    <section className="panel">
      <h3>kg ⇄ lbs converter</h3>
      <div className="conv">
        <label><input inputMode="decimal" placeholder="kg" value={kg} onChange={(e) => { const v = e.target.value.replace(/[^\d.]/g, ''); setKg(v); setLb(v ? String(r1(kgToLb(+v))) : ''); }} /><small>kg</small></label>
        <span aria-hidden="true">⇄</span>
        <label><input inputMode="decimal" placeholder="lbs" value={lb} onChange={(e) => { const v = e.target.value.replace(/[^\d.]/g, ''); setLb(v); setKg(v ? String(r1(lbToKg(+v))) : ''); }} /><small>lbs</small></label>
      </div>
    </section>
  );
}

function Num({ value, min, max, step = 1, onChange }) {
  const [draft, setDraft] = useState(null);
  const commit = (v) => {
    const n = parseFloat(v);
    if (Number.isFinite(n)) onChange(Math.min(Math.max(n, min), max));
    setDraft(null);
  };
  return (
    <input className="num" inputMode="decimal" value={draft ?? value} step={step}
      onChange={(e) => setDraft(e.target.value.replace(/[^\d.]/g, ''))}
      onBlur={(e) => commit(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
  );
}
function NumField({ label, value, unit, ...rest }) {
  return (
    <div className="field">
      <span>{label}</span>
      <div className="num-pair"><Num value={value} {...rest} /><small>{unit}</small></div>
    </div>
  );
}
