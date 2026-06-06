import { Category, Country } from '@/types'

export const CATEGORY_CONFIG: Record<Category, { label: string; color: string; bg: string; dot: string }> = {
  economic:   { label: '経済指標', color: '#2563eb', bg: '#eff6ff', dot: '#3b82f6' },
  government: { label: '政府発表', color: '#059669', bg: '#f0fdf4', dot: '#10b981' },
  corporate:  { label: '企業決算', color: '#db2777', bg: '#fdf2f8', dot: '#f43f8e' },
  manual:     { label: '手動追加', color: '#c2410c', bg: '#fff7ed', dot: '#f97316' },
}

export const COUNTRY_CONFIG: Record<Country, { label: string }> = {
  JP: { label: '日本' },
  US: { label: '米国' },
}

export const DAYS_OF_WEEK = ['月', '火', '水', '木', '金', '土', '日']

// Trading Economics API
export const TE_API_BASE = 'https://api.tradingeconomics.com'

// Japan BOJ/gov events to fetch from Trading Economics
export const JP_INDICATORS = [
  'interest rate',
  'gdp growth rate',
  'inflation rate',
  'unemployment rate',
  'balance of trade',
  'current account',
]

export const US_INDICATORS = [
  'interest rate',
  'non farm payrolls',
  'unemployment rate',
  'inflation rate cpi',
  'gdp growth rate',
  'retail sales',
  'ism manufacturing pmi',
  'ppi',
]
