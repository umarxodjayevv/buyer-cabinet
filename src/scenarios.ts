import type { RowState } from './types'

export type StepId = 'received' | 'matching' | 'offer' | 'invoice' | 'shipping'
export type PaymentState = 'no-invoice' | 'unpaid' | 'awaiting' | 'paid'

export interface Step {
  id: StepId
  title: string
  hint: string
}

/**
 * Цепочка обработки заявки. Оплата в неё НЕ входит — это отдельная дорожка
 * (см. PaymentState), потому что обработка и оплата идут независимо.
 */
export const STEPS: Step[] = [
  { id: 'received', title: 'Заявка принята', hint: 'Мы получили список товаров' },
  { id: 'matching', title: 'Подбор товаров', hint: 'Подбираем товары у поставщиков' },
  { id: 'offer', title: 'Согласование предложения', hint: 'Вы проверяете подобранное' },
  { id: 'invoice', title: 'Счёт выставлен', hint: 'Счёт готов к оплате' },
  { id: 'shipping', title: 'Передано в отгрузку', hint: 'Комплектуем и отправляем' },
]

export interface Scenario {
  key: string
  /** короткое имя для демо-переключателя */
  label: string
  step: StepId
  payment: PaymentState
  /** Как показывать 10-ю позицию (единственную без подбора в учебных данных) */
  pendingItemState: RowState
  /** Все позиции ещё не подобраны (самый первый этап) */
  allPending?: boolean
  headline: string
  description: string
  /** Требуется ли действие от покупателя */
  action: null | { title: string; text: string; button?: string }
}

export const SCENARIOS: Scenario[] = [
  {
    key: 'received',
    label: '1. Принята',
    step: 'received',
    payment: 'no-invoice',
    pendingItemState: 'pending',
    allPending: true,
    headline: 'Заявка принята в работу',
    description:
      'Менеджер уже видит вашу заявку. Скоро мы начнём подбирать товары у поставщиков — цены и сроки появятся здесь.',
    action: null,
  },
  {
    key: 'matching',
    label: '2. Подбор',
    step: 'matching',
    payment: 'unpaid',
    pendingItemState: 'pending',
    headline: 'Подбираем товары: готово 9 из 10 позиций',
    description:
      'Для девяти позиций уже есть предложение поставщика. Одна позиция ещё ждёт подбора — итог предварительный и может измениться.',
    action: null,
  },
  {
    key: 'offer',
    label: '3. Согласование',
    step: 'offer',
    payment: 'unpaid',
    pendingItemState: 'unavailable',
    headline: 'Предложение готово — проверьте и подтвердите',
    description:
      'Подбор завершён. Позицию 10 подобрать не удалось, поэтому в сумму и счёт она не входит. Итог теперь окончательный.',
    action: {
      title: 'Нужно ваше решение',
      text: 'Проверьте подобранные товары и подтвердите предложение — после этого мы выставим счёт. Если позицию 10 нужно заменить, напишите менеджеру.',
      button: 'Подтвердить предложение',
    },
  },
  {
    key: 'invoice',
    label: '4. Счёт',
    step: 'invoice',
    payment: 'awaiting',
    pendingItemState: 'unavailable',
    headline: 'Счёт выставлен — ждём оплату',
    description:
      'Обработка заявки завершена, предложение согласовано. Отгрузка начнётся после поступления оплаты.',
    action: {
      title: 'Нужна оплата',
      text: 'Скачайте счёт и оплатите его. В учебном прототипе платёж не предусмотрен — счёт не предназначен для реальной оплаты.',
    },
  },
  {
    key: 'shipping',
    label: '5. Оплачено',
    step: 'shipping',
    payment: 'paid',
    pendingItemState: 'unavailable',
    headline: 'Оплата получена — готовим отгрузку',
    description:
      'Мы комплектуем заказ. Сроки отгрузки по каждой позиции указаны ниже и отсчитываются от даты оплаты.',
    action: null,
  },
]

export const PAYMENT_LABEL: Record<PaymentState, { label: string; tone: 'muted' | 'warn' | 'ok' }> = {
  'no-invoice': { label: 'Счёта ещё нет', tone: 'muted' },
  unpaid: { label: 'Не оплачено', tone: 'muted' },
  awaiting: { label: 'Ожидает оплаты', tone: 'warn' },
  paid: { label: 'Оплачено', tone: 'ok' },
}
