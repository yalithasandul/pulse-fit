import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import TrainerStage from './TrainerStage';
import { useStore, updateTrainer, buyItem, equip, openChest, giftAvailableToday, setHelmetColor, setAccColor } from './store';
import { helmets, accessories, slots, helmetNeon, ACC_COLORS, accColor } from '../data/cosmetics';

export function Diamond({ className = '' }) {
  return (
    <svg className={`diamond ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 3h12l4 6-10 12L2 9z" fill="#5fd4ff" />
      <path d="M2 9h20M9 3l3 6 3-6M12 9v12M6 3l3 6M18 3l-3 6" stroke="#ffffff" strokeOpacity=".55" strokeWidth="1.1" fill="none" strokeLinejoin="round" />
    </svg>
  );
}

export function Wallet() {
  const { wallet, chests } = useStore();
  return (
    <Link to="/app/locker" className="wallet" aria-label={`${wallet} diamonds, ${chests} chests`}>
      <Diamond /><b>{wallet}</b>
      {chests > 0 && <span className="wallet__chest">{chests}</span>}
    </Link>
  );
}

const SKINS = [['#f3cfb3', 'Light'], ['#d9a27c', 'Medium'], ['#a86b47', 'Tan'], ['#6b4430', 'Deep']];
const OUTFITS = ['#9be22d', '#ff5a36', '#ff2e88', '#22c7ff', '#b18cff', '#f2f4f7', '#1f2937'];

export default function Locker() {
  const { settings, wallet, owned, chests } = useStore();
  const t = settings.trainer;
  const [tab, setTab] = useState('helmet');
  const [opening, setOpening] = useState(false);
  const [flash, setFlash] = useState('');
  const [slot, setSlot] = useState('all');

  const isEquipped = (item) => {
    if (item.helmet) return t.helmet === item.helmet;
    if (item.color && !item.slot) return t.hairColor === item.color;
    return t.acc[item.slot] === item.id;
  };
  const [buying, setBuying] = useState(null); // item waiting for the player to confirm the purchase
  const act = (item) => {
    if (owned.includes(item.id)) { equip(item.id); return; }
    setBuying(item); // never buy without asking
  };
  const confirmBuy = () => {
    const item = buying;
    setBuying(null);
    if (item && buyItem(item.id)) { equip(item.id); setFlash(`${item.name} unlocked!`); setTimeout(() => setFlash(''), 1800); }
  };

  const list = tab === 'helmet' ? helmets : accessories.filter((a) => slot === 'all' || a.slot === slot);

  return (
    <div className="screen locker">
      <div className="panel__head"><h1 className="screen__title">Locker</h1><Wallet /></div>

      <div className="locker__top">
        <TrainerStage exercise="idle" mood="happy" className="tstage--locker" zoom />
        <div className="locker__side">
          <div className="chestcard">
            <ChestIcon closed />
            <div>
              <b>{chests} chest{chests === 1 ? '' : 's'}</b>
              <small className="muted">Earn one for every finished workout</small>
            </div>
            <button className="btn btn--sm" disabled={!chests} onClick={() => setOpening(true)}>Open</button>
          </div>
          <div className="giftcard">
            <span className="giftcard__icon">🎁</span>
            <small className="muted">
              {giftAvailableToday() ? 'Finish a workout today to receive a free accessory.' : "Today's free accessory is collected. Come back tomorrow!"}
            </small>
          </div>
          <div className="seg" role="radiogroup" aria-label="Trainer">
            {[['female', 'Female'], ['male', 'Male']].map(([v, l]) => (
              <button key={v} role="radio" aria-checked={t.gender === v} className={t.gender === v ? 'is-active' : ''} onClick={() => updateTrainer({ gender: v })}>{l}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="filters filters--scroll">
        {[['helmet', 'Helmets'], ['gear', 'Accessories'], ['look', 'Skin & outfit']].map(([k, l]) => (
          <button key={k} className={`chip chip--btn ${tab === k ? 'is-active' : ''}`} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === 'gear' && (
        <div className="filters filters--scroll filters--sub">
          {[['all', 'All'], ...Object.entries(slots)].map(([k, l]) => (
            <button key={k} className={`chip chip--btn ${slot === k ? 'is-active' : ''}`} onClick={() => setSlot(k)}>
              {l}{k !== 'all' && t.acc?.[k] ? ' •' : ''}
            </button>
          ))}
        </div>
      )}


      {tab === 'look' ? (
        <section className="panel">
          <div className="field field--col">
            <span>Skin tone</span>
            <div className="swatches">
              {SKINS.map(([c, l]) => (
                <button key={c} aria-label={l} title={l} className={`swatch ${t.skin === c ? 'is-active' : ''}`} style={{ '--s': c }} onClick={() => updateTrainer({ skin: c })} />
              ))}
            </div>
          </div>
          <div className="field field--col">
            <span>Outfit colour</span>
            <div className="swatches">
              {OUTFITS.map((c) => (
                <button key={c} aria-label={c} className={`swatch ${t.outfit === c ? 'is-active' : ''}`} style={{ '--s': c }} onClick={() => updateTrainer({ outfit: c })} />
              ))}
            </div>
          </div>
        </section>
      ) : (
        <div className="items">
          {list.map((item, i) => {
            const have = owned.includes(item.id);
            const on = have && isEquipped(item);
            const col = item.helmet ? (t.helmetColors?.[item.helmet] || helmetNeon.defaults[item.helmet]) : accColor(t, item);
            const paint = (c) => {
              if (item.helmet) setHelmetColor(item.helmet, c); else setAccColor(item.id, c);
              if (!on) equip(item.id);
            };
            const palette = (item.helmet ? helmetNeon.colors : ACC_COLORS).slice(0, 6); // + the colour picker = one row
            return (
              <div key={item.id} className={`item ${on ? 'is-on' : ''} ${have ? '' : 'is-locked'} item--${item.rarity || 'common'}`} style={{ '--d': `${i * 0.03}s` }}>
                <button className="item__main" onClick={() => act(item)}>
                  <span className="item__art" style={{ '--ic': col }}>
                    <ItemGlyph item={item} />
                    <span className="item__tint" style={{ background: col }} aria-hidden="true" />
                  </span>
                  <b>{item.name}</b>
                  {item.slot && <small className="muted">{slots[item.slot]}</small>}
                  <span className="item__state">
                    {on ? (item.slot ? 'Wearing · tap to remove' : 'Equipped')
                      : have ? 'Tap to wear'
                        : <><Diamond /> {item.price}</>}
                  </span>
                </button>
                {have && (
                  <div className="item__colors" role="group" aria-label={`${item.name} colour`}>
                    {palette.map((c) => (
                      <button key={c} className={`cdot ${col === c ? 'is-active' : ''}`} style={{ '--s': c }} aria-label={`Colour ${c}`} title={c} onClick={() => paint(c)} />
                    ))}
                    <label className={`cdot cdot--pick ${palette.includes(col) ? '' : 'is-active'}`} title="Any colour" style={{ '--s': col }}>
                      <input type="color" value={col} aria-label={`Pick any colour for ${item.name}`} onChange={(e) => paint(e.target.value)} />
                      <span aria-hidden="true">🎨</span>
                    </label>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}



      {flash && <div className="toast" role="status">{flash}</div>}
      {opening && <ChestModal onClose={() => setOpening(false)} />}
      {buying && <BuyModal item={buying} wallet={wallet} onCancel={() => setBuying(null)} onBuy={confirmBuy} />}
    </div>
  );
}

/* Asks before spending diamonds, and shows the balance before and after. */
function BuyModal({ item, wallet, onCancel, onBuy }) {
  const enough = wallet >= item.price;
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onCancel]);
  return createPortal(
    <div className="sheet-backdrop buy-modal" onClick={onCancel}>
      <div className="buy-card" role="dialog" aria-modal="true" aria-labelledby="buy-title" onClick={(e) => e.stopPropagation()}>
        <span className="item__art buy-card__art"><ItemGlyph item={item} /></span>
        <span className={`buy-card__rarity item--${item.rarity || 'common'}`}>{item.rarity || 'common'}</span>
        <h3 id="buy-title">{enough ? `Buy ${item.name}?` : 'Not enough diamonds'}</h3>
        <dl className="buy-card__sum">
          <div><dt>Price</dt><dd><Diamond /> {item.price}</dd></div>
          <div><dt>Your balance</dt><dd><Diamond /> {wallet}</dd></div>
          {enough
            ? <div className="is-after"><dt>After buying</dt><dd><Diamond /> {wallet - item.price}</dd></div>
            : <div className="is-short"><dt>You need</dt><dd><Diamond /> {item.price - wallet} more</dd></div>}
        </dl>
        {!enough && <p className="muted buy-card__tip">Finish workouts and open chests to earn diamonds.</p>}
        <div className="confirm-row">
          <button className="btn btn--ghost" onClick={onCancel}>{enough ? 'Cancel' : 'OK'}</button>
          {enough && <button className="btn" onClick={onBuy} autoFocus>Buy for {item.price}</button>}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function ItemGlyph({ item }) {
  if (item.helmet) {
    const shell = { classic: '#eef1f5', racer: 'var(--accent)', glow: '#1c222c', chrome: '#c9d1db' }[item.helmet];
    const visor = item.helmet === 'glow' ? 'var(--accent)' : '#0b1018';
    return (
      <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
        <path d="M6 22a14 15 0 0 1 28 0v6a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z" fill={shell} />
        {item.helmet === 'racer' && <rect x="18" y="7" width="4" height="12" fill="#fff" />}
        <path d="M9 19h22v6a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3z" fill={visor} />
      </svg>
    );
  }
  return <span className="item__emoji">{item.emoji || '✨'}</span>;
}

export function ChestIcon({ closed = true, open = false }) {
  return (
    <svg className={`chest ${open ? 'is-open' : ''}`} viewBox="0 0 64 56" aria-hidden="true">
      <g className="chest__lid">
        <path d="M6 22c0-10 11-16 26-16s26 6 26 16v4H6z" fill="#8a4b22" />
        <path d="M6 22c0-10 11-16 26-16s26 6 26 16" fill="none" stroke="#f2b544" strokeWidth="3" />
        <rect x="28" y="6" width="8" height="20" fill="#f2b544" />
      </g>
      <rect x="6" y="26" width="52" height="26" rx="3" fill="#a65b28" />
      <rect x="6" y="26" width="52" height="5" fill="#6d3816" />
      <rect x="28" y="26" width="8" height="26" fill="#f2b544" />
      <rect x="29" y="30" width="6" height="7" rx="1.5" fill="#6d3816" />
      {closed && null}
    </svg>
  );
}

/* Shake -> pop open -> reveal. */
export function ChestModal({ onClose }) {
  const [stage, setStage] = useState('shake'); // shake | open
  const [prize, setPrize] = useState(null);
  const { chests } = useStore();
  const tap = () => {
    if (stage !== 'shake') return;
    const r = openChest();
    if (!r) return onClose();
    setPrize(r);
    setStage('open');
  };
  const again = () => { setPrize(null); setStage('shake'); };
  return createPortal(
    <div className="sheet-backdrop chest-modal" onClick={onClose}>
      <div className="chest-stage" onClick={(e) => e.stopPropagation()}>
        <div className={`chest-wrap ${stage}`} onClick={tap} role="button" tabIndex={0} aria-label="Tap to open the chest"
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && tap()}>
          {stage === 'open' && <span className="chest-rays" aria-hidden="true" />}
          <ChestIcon open={stage === 'open'} />
        </div>
        {stage === 'shake' && <p className="chest-hint">Tap the chest to open it</p>}
        {prize && (
          <div className={`prize ${prize.rare ? 'is-rare' : ''} ${prize.type === 'item' ? 'is-item' : ''}`}>
            {prize.type === 'item' ? (
              <><span className="eyebrow">New accessory!</span><h3>{prize.item.name}</h3><p className="muted">Wear it from the Locker.</p></>
            ) : (
              <><span className="eyebrow">{prize.rare ? 'Big win!' : 'You got'}</span><h3><Diamond /> {prize.amount}</h3><p className="muted">diamonds</p></>
            )}
            <div className="confirm-row">
              {chests > 0 && <button className="btn" onClick={again}>Open next ({chests})</button>}
              <button className="btn btn--ghost" onClick={onClose}>Done</button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
