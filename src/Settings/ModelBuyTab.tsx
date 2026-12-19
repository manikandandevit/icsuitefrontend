import { useEffect, useState, type CSSProperties } from 'react'
import { Modal } from '../IntelligentHub/AgentModals'
import { BUY_AMOUNTS, PREMIUM_MODELS, type PremiumModel } from './premiumModels.data'

const INK = 'var(--c-text)'
const MUTED = 'rgba(var(--c-text-rgb), 0.68)'

const short = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const usd = new Intl.NumberFormat('en', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 3 })
// How many tokens the money buys at a price for 1 million tokens
const tokensFor = (money: number, pricePerMillion: number) => short.format((money / pricePerMillion) * 1_000_000)

const css = `
.mb-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.mb-card { display: flex; flex-direction: column; gap: 12px; padding: 14px; border: 1px solid rgba(var(--c-text-rgb), 0.14); border-radius: 8px; background: var(--c-card); transition: border-color .15s, box-shadow .15s; }
.mb-card:hover { border-color: var(--c-main); box-shadow: 0 6px 20px rgba(var(--c-dark-rgb), 0.1); }
.mb-icon { display: grid; place-items: center; flex: none; width: 40px; height: 40px; border: 1px solid rgba(var(--c-text-rgb), 0.12); border-radius: 8px; background: #FFFFFF; }
.mb-icon img { width: 24px; height: 24px; object-fit: contain; }
.mb-facts { display: grid; grid-template-columns: repeat(3, 1fr); margin: 0; padding: 10px 0; border-radius: 6px; background: var(--c-tint); }
.mb-facts div { padding: 0 10px; }
.mb-facts div + div { border-left: 1px solid rgba(var(--c-text-rgb), 0.12); }
.mb-facts dt { font-size: 11px; color: ${MUTED}; }
.mb-facts dd { margin: 2px 0 0; font-size: 13px; font-weight: 700; color: ${INK}; }
.mb-buy { flex: none; height: 34px; padding: 0 16px; border: 0; border-radius: 6px; background: var(--c-main); color: var(--c-button-ink); font-size: 13px; font-weight: 600; cursor: pointer; }
.mb-buy:hover { background: var(--c-main-strong); }
.mb-buy:disabled { opacity: 0.5; cursor: not-allowed; }
.mb-amounts { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
.mb-amount { height: 40px; border: 1px solid rgba(var(--c-text-rgb), 0.2); border-radius: 6px; background: var(--c-card); color: ${INK}; font-size: 14px; font-weight: 700; cursor: pointer; }
.mb-amount[aria-pressed="true"] { border-color: var(--c-main); background: rgba(var(--c-main-rgb), 0.08); color: var(--c-main-ink); }
.mb-other { display: flex; align-items: center; gap: 8px; height: 40px; padding: 0 14px; border: 1px solid rgba(var(--c-text-rgb), 0.2); border-radius: 6px; font-size: 13px; color: ${INK}; }
.mb-other input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: inherit; }
.mb-other:focus-within { border-color: var(--c-main); }
.mb-bar { height: 8px; border-radius: 99px; background: rgba(var(--c-text-rgb), 0.12); overflow: hidden; }
.mb-bar i { display: block; height: 100%; border-radius: 99px; background: var(--c-main); transform-origin: left; animation: mb-fill .9s cubic-bezier(.2,.7,.2,1) both; }

.mb-stage { position: relative; height: 230px; border-radius: 8px; overflow: hidden; background: radial-gradient(circle at 50% 50%, rgba(var(--c-main-rgb), 0.55), transparent 62%), var(--c-dark); }
.mb-stage > * { position: absolute; left: 50%; top: 50%; }
.mb-ring { border: 1.5px solid rgba(255, 255, 255, 0.2); border-top-color: #FFFFFF; border-radius: 50%; translate: -50% -50%; animation: mb-spin 2.4s linear infinite; }
.mb-ring.two { border-top-color: transparent; border-right-color: var(--c-accent); border-left-color: var(--c-accent); animation-duration: 3.6s; animation-direction: reverse; }
.mb-ring.three { border-style: dashed; border-color: rgba(255, 255, 255, 0.16); animation-duration: 14s; }
.mb-core { display: grid; place-items: center; width: 76px; height: 76px; border-radius: 20px; background: #FFFFFF; translate: -50% -50%; animation: mb-pulse 1.2s ease-in-out infinite; }
.mb-core img { width: 44px; height: 44px; object-fit: contain; }
.mb-token { width: 9px; height: 9px; margin: -4.5px; border-radius: 50%; background: var(--c-accent); box-shadow: 0 0 12px var(--c-accent); opacity: 0; animation: mb-in 1.3s ease-in infinite; }
.mb-token:nth-child(even) { background: #FFFFFF; box-shadow: 0 0 12px #FFFFFF; }
.mb-wave { width: 76px; height: 76px; border: 2px solid #FFFFFF; border-radius: 50%; translate: -50% -50%; opacity: 0; animation: mb-wave 1.1s ease-out both; }
.mb-wave.late { animation-delay: .18s; }
.mb-check { display: grid; place-items: center; width: 30px; height: 30px; margin: 22px 0 0 22px; border: 3px solid #FFFFFF; border-radius: 50%; background: #16A34A; animation: mb-pop .45s .15s cubic-bezier(.3,1.6,.5,1) both; }
.mb-stage.done .mb-ring { animation-play-state: paused; opacity: 0.5; }
.mb-stage.done .mb-core { animation: none; }

@keyframes mb-fill { from { transform: scaleX(0); } }
@keyframes mb-spin { to { rotate: 360deg; } }
@keyframes mb-pulse { 50% { scale: 1.07; box-shadow: 0 0 34px rgba(255, 255, 255, 0.55); } }
@keyframes mb-in { from { transform: rotate(var(--a)) translateX(230px); opacity: 0; } 25% { opacity: 1; } 85% { opacity: 1; } to { transform: rotate(var(--a)) translateX(34px); opacity: 0; } }
@keyframes mb-wave { from { opacity: .9; scale: 1; } to { opacity: 0; scale: 4; } }
@keyframes mb-pop { from { scale: 0; } }
@media (max-width: 1000px) { .mb-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) { .mb-grid { grid-template-columns: minmax(0, 1fr); } }
@media (prefers-reduced-motion: reduce) { .mb-ring, .mb-core, .mb-token, .mb-wave, .mb-check, .mb-bar i { animation: none; } }
.mb-buy:focus-visible, .mb-amount:focus-visible { outline: 2px solid var(--c-main); outline-offset: 2px; }
`

function ModelTitle({ model }: { model: PremiumModel }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <span className="mb-icon">
        <img src={`/ai/${model.icon}.svg`} alt="" />
      </span>
      <div style={{ minWidth: 0 }}>
        <h3 style={{ margin: 0, fontSize: 13, fontWeight: 700, color: INK }}>{model.name}</h3>
        <div style={{ fontSize: 12, color: MUTED }}>{model.company}</div>
      </div>
    </div>
  )
}

// What the money left on a model can still be used for
function Available({ model, money }: { model: PremiumModel; money: number }) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12, color: MUTED }}>
        Available
        <strong style={{ color: INK }}>{usd.format(money)}</strong>
      </div>
      <div className="mb-bar">
        <i />
      </div>
      <div style={{ marginTop: 6, fontSize: 12, lineHeight: 1.5, color: MUTED }}>
        {tokensFor(money, model.input)} input or {tokensFor(money, model.output)} output tokens
      </div>
    </div>
  )
}

const BUY_MS = 2600

// The model in the middle with tokens flying into it
function BuyAnimation({ model, done }: { model: PremiumModel; done: boolean }) {
  return (
    <div className={done ? 'mb-stage done' : 'mb-stage'} aria-hidden="true">
      <span className="mb-ring three" style={{ width: 196, height: 196 }} />
      <span className="mb-ring two" style={{ width: 158, height: 158 }} />
      <span className="mb-ring" style={{ width: 120, height: 120 }} />
      {!done &&
        Array.from({ length: 16 }, (_, i) => (
          <span key={i} className="mb-token" style={{ '--a': `${i * 67.5}deg`, animationDelay: `${i * 0.08}s` } as CSSProperties} />
        ))}
      {done && (
        <>
          <span className="mb-wave" />
          <span className="mb-wave late" />
        </>
      )}
      <span className="mb-core">
        <img src={`/ai/${model.icon}.svg`} alt="" />
      </span>
      {done && (
        <span className="mb-check">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 13l4 4L19 7" />
          </svg>
        </span>
      )}
    </div>
  )
}

// Counts up to the number while the animation plays
function CountUp({ to }: { to: number }) {
  const [n, setN] = useState(0)

  useEffect(() => {
    const start = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      const t = Math.min(Math.max(now - start, 0) / (BUY_MS - 300), 1)
      setN(Math.round(to * (1 - (1 - t) ** 3)))
      if (t < 1) frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [to])

  return <>{n.toLocaleString('en')}</>
}

// Design only: no payment is taken and nothing is saved
function BuyModal({ model, available, onBought, onClose }: { model: PremiumModel; available: number; onBought: (money: number) => void; onClose: () => void }) {
  const [amount, setAmount] = useState('1')
  const [step, setStep] = useState<'choose' | 'buying' | 'done'>('choose')
  const money = Number(amount)
  const valid = money >= 1

  useEffect(() => {
    if (step !== 'buying') return
    const timer = setTimeout(() => {
      onBought(money)
      setStep('done')
    }, BUY_MS)
    return () => clearTimeout(timer)
  }, [step, money, onBought])

  if (step !== 'choose') {
    const done = step === 'done'
    return (
      <Modal
        title={done ? 'Tokens added' : 'Adding tokens'}
        onClose={onClose}
        width={480}
        footer={
          done && (
            <button type="button" className="mb-buy" onClick={onClose}>
              Done
            </button>
          )
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <BuyAnimation model={model} done={done} />
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: INK, fontVariantNumeric: 'tabular-nums' }}>
              <CountUp to={Math.round((money / model.input) * 1_000_000)} />
            </div>
            <div style={{ fontSize: 13, color: MUTED }}>
              input tokens of {model.name} for {usd.format(money)}
            </div>
          </div>
          {done && <Available model={model} money={available} />}
          <p style={{ margin: 0, fontSize: 12, textAlign: 'center', color: MUTED }}>This is a preview. No money is taken.</p>
        </div>
      </Modal>
    )
  }

  return (
    <Modal
      title="Buy tokens"
      onClose={onClose}
      width={480}
      footer={
        <button type="button" className="mb-buy" disabled={!valid} onClick={() => setStep('buying')}>
          {valid ? `Pay ${usd.format(money)}` : 'Pay'}
        </button>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <ModelTitle model={model} />
        <div className="mb-amounts">
          {BUY_AMOUNTS.map((a) => (
            <button key={a} type="button" className="mb-amount" aria-pressed={money === a} onClick={() => setAmount(String(a))}>
              ${a}
            </button>
          ))}
        </div>
        <label>
          <span style={{ display: 'block', marginBottom: 6, fontSize: 12, color: MUTED }}>Or type an amount, $1 or more</span>
          <span className="mb-other c-field">
            $
            <input type="number" min={1} step="any" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </span>
        </label>
        <div>
          <div style={{ marginBottom: 6, fontSize: 12, color: MUTED }}>You can use it for</div>
          <dl className="mb-facts" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div>
              <dt>Input tokens</dt>
              <dd>{valid ? tokensFor(money, model.input) : '-'}</dd>
            </div>
            <div>
              <dt>or output tokens</dt>
              <dd>{valid ? tokensFor(money, model.output) : '-'}</dd>
            </div>
          </dl>
        </div>
      </div>
    </Modal>
  )
}

function ModelBuyTab() {
  const [buying, setBuying] = useState<PremiumModel | null>(null)
  // Money available per model. Design only, a page reload clears it.
  const [balance, setBalance] = useState<Record<string, number>>({})

  return (
    <>
      <style>{css}</style>
      <div>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: INK }}>Premium Models</h2>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: MUTED }}>Input and output prices are for 1 million tokens. These are example prices.</p>
      </div>

      <div className="mb-grid">
        {PREMIUM_MODELS.map((m) => (
          <article key={m.name} className="mb-card">
            <ModelTitle model={m} />
            <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: MUTED }}>{m.about}</p>
            <dl className="mb-facts" style={{ marginTop: 'auto' }}>
              <div>
                <dt>Input</dt>
                <dd>{usd.format(m.input)}</dd>
              </div>
              <div>
                <dt>Output</dt>
                <dd>{usd.format(m.output)}</dd>
              </div>
              <div>
                <dt>Context</dt>
                <dd>{short.format(m.context)}</dd>
              </div>
            </dl>
            {balance[m.name] ? (
              <Available key={balance[m.name]} model={m} money={balance[m.name]} />
            ) : (
              <div style={{ minHeight: 56, fontSize: 12, lineHeight: 1.5, color: MUTED }}>
                <strong style={{ color: INK }}>$1</strong> gives {tokensFor(1, m.input)} input or {tokensFor(1, m.output)} output tokens
              </div>
            )}
            <button type="button" className="mb-buy" aria-label={`Buy ${m.name}`} onClick={() => setBuying(m)}>
              {balance[m.name] ? 'Buy More' : 'Buy Now'}
            </button>
          </article>
        ))}
      </div>

      {buying && (
        <BuyModal
          model={buying}
          available={balance[buying.name] ?? 0}
          onBought={(money) => setBalance((b) => ({ ...b, [buying.name]: (b[buying.name] ?? 0) + money }))}
          onClose={() => setBuying(null)}
        />
      )}
    </>
  )
}

export default ModelBuyTab
