const rub = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

/** Копейки → «131 786 ₽» (целые рубли без дробной части, иначе с копейками). */
export function formatRub(kopecks: number): string {
  const value = kopecks / 100
  const text = Number.isInteger(value)
    ? rub.format(value)
    : new Intl.NumberFormat('ru-RU', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(value)
  // неразрывные пробелы, чтобы сумма и ₽ не разъезжались по строкам
  return `${text.replace(/\s/g, '\u00A0')}\u00A0₽`
}
