import { useEffect, useMemo, useState } from 'react'
import type { Order, OrderItem, RowState } from './types'
import { SCENARIOS, STEPS, PAYMENT_LABEL, type Scenario } from './scenarios'
import { formatRub } from './format'

const DEFAULT_KEY = 'matching'

function readKeyFromUrl(): string {
  const k = new URLSearchParams(window.location.search).get('state')
  return SCENARIOS.some((s) => s.key === k) ? (k as string) : DEFAULT_KEY
}

export default function App() {
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [key, setKey] = useState<string>(readKeyFromUrl)

  useEffect(() => {
    fetch('./order.json')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json() as Promise<Order>
      })
      .then(setOrder)
      .catch((e) => setError(String(e)))
  }, [])

  const selectScenario = (next: string) => {
    setKey(next)
    const url = new URL(window.location.href)
    url.searchParams.set('state', next)
    window.history.replaceState(null, '', url)
  }

  const scenario = SCENARIOS.find((s) => s.key === key) ?? SCENARIOS[1]

  if (error) return <div className="boot">Не удалось загрузить заявку: {error}</div>
  if (!order) return <div className="boot">Загружаем заявку…</div>

  return (
    <>
      <main className="page">
        <Header order={order} scenario={scenario} />
        <StatusPanel scenario={scenario} onAction={selectScenario} />
        <Stepper scenario={scenario} />
        <Items order={order} scenario={scenario} />
        <Summary order={order} scenario={scenario} />
        <Payer order={order} />
      </main>
      <DemoSwitcher current={key} onSelect={selectScenario} />
    </>
  )
}

/* ---------- Шапка ---------- */

function Header({ order, scenario }: { order: Order; scenario: Scenario }) {
  const pay = PAYMENT_LABEL[scenario.payment]
  return (
    <header className="header">
      <div>
        <p className="eyebrow">Кабинет покупателя</p>
        <h1>Заявка №{order.number}</h1>
        <p className="muted">
          {order.payer.name} · {order.totalCount} позиций
        </p>
      </div>
      <div className="header-badges">
        <span className="badge badge-process">
          <span className="badge-label">Обработка</span>
          {STEPS.find((s) => s.id === scenario.step)!.title}
        </span>
        <span className={`badge badge-pay badge-${pay.tone}`}>
          <span className="badge-label">Оплата</span>
          {pay.label}
        </span>
      </div>
    </header>
  )
}

/* ---------- Что сейчас происходит и нужно ли действие ---------- */

function StatusPanel({
  scenario,
  onAction,
}: {
  scenario: Scenario
  onAction: (key: string) => void
}) {
  return (
    <section className="panel status" aria-live="polite">
      <h2>{scenario.headline}</h2>
      <p>{scenario.description}</p>
      {scenario.action ? (
        <div className="action action-needed">
          <strong>{scenario.action.title}</strong>
          <p>{scenario.action.text}</p>
          {scenario.action.button && (
            <button className="btn btn-primary" onClick={() => onAction('invoice')}>
              {scenario.action.button}
            </button>
          )}
        </div>
      ) : (
        <div className="action action-none">
          <strong>Действий от вас не требуется</strong>
          <p>Мы сообщим, когда статус изменится.</p>
        </div>
      )}
    </section>
  )
}

/* ---------- Этапы обработки ---------- */

function Stepper({ scenario }: { scenario: Scenario }) {
  const current = STEPS.findIndex((s) => s.id === scenario.step)
  return (
    <section className="panel" aria-label="Этапы обработки заявки">
      <h2 className="section-title">Этапы обработки</h2>
      <ol className="stepper">
        {STEPS.map((step, i) => {
          const state = i < current ? 'done' : i === current ? 'current' : 'todo'
          return (
            <li key={step.id} className={`step step-${state}`} aria-current={state === 'current' ? 'step' : undefined}>
              <span className="step-dot" aria-hidden="true">
                {state === 'done' ? '✓' : i + 1}
              </span>
              <span className="step-text">
                <span className="step-title">{step.title}</span>
                <span className="step-hint">
                  {state === 'done' ? 'Пройдено' : state === 'current' ? step.hint : 'Дальше'}
                </span>
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/* ---------- Позиции ---------- */

function rowStateOf(item: OrderItem, scenario: Scenario): RowState {
  if (scenario.allPending) return 'pending'
  if (item.status === 'matched') return 'matched'
  return scenario.pendingItemState
}

function Items({ order, scenario }: { order: Order; scenario: Scenario }) {
  const matched = order.items.filter((i) => rowStateOf(i, scenario) === 'matched').length
  return (
    <section className="panel" aria-label="Товарные позиции">
      <div className="section-head">
        <h2 className="section-title">Товарные позиции</h2>
        <span className="muted">
          {scenario.allPending ? 'Подбор не начат' : `Подобрано ${matched} из ${order.totalCount}`}
        </span>
      </div>

      <div className="items-head" aria-hidden="true">
        <span>№</span>
        <span>Ваша позиция → предложение поставщика</span>
        <span className="num">Кол-во</span>
        <span className="num">Цена</span>
        <span className="num">Сумма</span>
        <span>Срок отгрузки</span>
      </div>

      <ul className="items">
        {order.items.map((item) => (
          <ItemRow key={item.id} item={item} state={rowStateOf(item, scenario)} scenario={scenario} />
        ))}
      </ul>
    </section>
  )
}

function ItemRow({ item, state, scenario }: { item: OrderItem; state: RowState; scenario: Scenario }) {
  const matched = state === 'matched'
  const eta = scenario.payment === 'paid' && item.shippingEta ? item.shippingEta.replace('после оплаты', 'с даты оплаты') : item.shippingEta
  return (
    <li className={`item item-${state}`}>
      <span className="item-no">{item.id}</span>

      <div className="item-names">
        <div className="name-client">
          <span className="name-label">Вы запросили</span>
          <span className="name-text">{item.clientName}</span>
        </div>
        {matched ? (
          <div className="name-supplier">
            <span className="name-label">Предложено</span>
            <span className="name-text">{item.supplierName}</span>
            <span className="sku">Артикул {item.supplierSku}</span>
          </div>
        ) : state === 'pending' ? (
          <div className="placeholder placeholder-pending">
            <span className="chip chip-wait">Ожидает подбора</span>
            <span>Предложения пока нет — цена и срок появятся после подбора. Позиция не бесплатна.</span>
          </div>
        ) : (
          <div className="placeholder placeholder-unavailable">
            <span className="chip chip-none">Подобрать не удалось</span>
            <span>Позиция не входит в сумму и счёт. Свяжитесь с менеджером, чтобы подобрать замену.</span>
          </div>
        )}
      </div>

      <div className="cell cell-qty num">
        <span className="cell-label">Кол-во</span>
        {item.quantity}&nbsp;{item.unit}
      </div>
      <div className="cell cell-price num">
        <span className="cell-label">Цена</span>
        {matched && item.unitPriceKopecks != null ? formatRub(item.unitPriceKopecks) : <span className="dash">—</span>}
      </div>
      <div className="cell cell-sum num">
        <span className="cell-label">Сумма</span>
        {matched && item.lineTotalKopecks != null ? <strong>{formatRub(item.lineTotalKopecks)}</strong> : <span className="dash">—</span>}
      </div>
      <div className="cell cell-eta">
        <span className="cell-label">Срок отгрузки</span>
        {matched && eta ? eta : <span className="dash">{state === 'pending' ? 'Станет известен после подбора' : '—'}</span>}
      </div>
    </li>
  )
}

/* ---------- Итог и счёт ---------- */

function Summary({ order, scenario }: { order: Order; scenario: Scenario }) {
  const priced = useMemo(
    () => order.items.filter((i) => rowStateOf(i, scenario) === 'matched'),
    [order, scenario],
  )
  const total = priced.reduce((s, i) => s + (i.lineTotalKopecks ?? 0), 0)
  const final = scenario.pendingItemState === 'unavailable' && !scenario.allPending
  const hasInvoice = scenario.payment !== 'no-invoice'
  const pendingCount = order.items.length - priced.length

  return (
    <section className="panel summary" aria-label="Итог и счёт">
      <div className="total">
        <span className="total-label">{final ? 'Итого к оплате' : scenario.allPending ? 'Итого' : 'Итого по оценённым позициям'}</span>
        <span className="total-value">{scenario.allPending ? '—' : formatRub(total)}</span>
        <p className={`total-note ${final || scenario.allPending ? '' : 'total-note-warn'}`}>
          {scenario.allPending
            ? 'Сумма появится, когда мы подберём товары.'
            : final
              ? `Итог окончательный. ${pendingCount === 1 ? 'Одна позиция' : `Позиций: ${pendingCount}`} без предложения в сумму не входит.`
              : `Итог предварительный: учтено ${priced.length} из ${order.totalCount} позиций. Когда подберём оставшуюся позицию, сумма и счёт могут измениться.`}
        </p>
      </div>

      <div className="invoice">
        {hasInvoice ? (
          <>
            <a className="btn btn-primary" href={order.invoice.url.replace(/^\//, './')} download={order.invoice.filename}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 20h16" />
              </svg>
              Скачать счёт (PDF)
            </a>
            <p className="muted small">
              {order.invoice.number} · по {priced.length} подобранным позициям. {order.invoice.note}
            </p>
          </>
        ) : (
          <>
            <button className="btn" disabled>
              Счёт пока недоступен
            </button>
            <p className="muted small">Счёт появится после подбора товаров.</p>
          </>
        )}
      </div>
    </section>
  )
}

/* ---------- Реквизиты ---------- */

function Payer({ order }: { order: Order }) {
  const p = order.payer
  const rows: [string, string][] = [
    ['Плательщик', p.name],
    ['ИНН / КПП', `${p.inn} / ${p.kpp}`],
    ['Адрес', p.address],
    ['Email', p.email],
  ]
  return (
    <section className="panel" aria-label="Реквизиты">
      <h2 className="section-title">Реквизиты плательщика</h2>
      <dl className="requisites">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {p.isFictional && <p className="muted small">{p.note}</p>}
    </section>
  )
}

/* ---------- Демо-переключатель состояний ---------- */

function DemoSwitcher({ current, onSelect }: { current: string; onSelect: (k: string) => void }) {
  return (
    <aside className="demo" aria-label="Демонстрация состояний заявки">
      <span className="demo-title">Демо: состояние заявки</span>
      <div className="demo-buttons" role="group">
        {SCENARIOS.map((s) => (
          <button
            key={s.key}
            className={`demo-btn ${s.key === current ? 'is-active' : ''}`}
            aria-pressed={s.key === current}
            onClick={() => onSelect(s.key)}
          >
            {s.label}
          </button>
        ))}
      </div>
    </aside>
  )
}
