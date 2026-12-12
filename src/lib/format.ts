const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

const currencyWithDecimals = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export const formatPrice = (value: number): string => currency.format(value)

export const formatMoney = (value: string, currencyCode: string = 'USD'): string => {
  const num = Number(value)
  if (currencyCode === 'USD') {
    return currencyWithDecimals.format(num)
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currencyCode,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num)
}

export const padIndex = (index: number): string => String(index + 1).padStart(2, '0')
