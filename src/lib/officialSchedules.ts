// 公式ソースから確定日程を取得するモジュール
// FRB（FOMC）・日銀・BLS（雇用統計・CPI等）の公式スケジュールをスクレイピング

export interface OfficialEvent {
  date: string        // YYYY-MM-DD
  time: string        // HH:MM JST
  country: 'JP' | 'US'
  category: 'economic' | 'government'
  title: string
  rank: 1 | 2 | 3
}

// --------- FRB: FOMC日程 ---------
// https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm
export async function fetchFOMCDates(year: number): Promise<OfficialEvent[]> {
  try {
    const res = await fetch(
      `https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm`,
      { next: { revalidate: 86400 } }
    )
    if (!res.ok) return []
    const html = await res.text()

    // FRBページからFOMC日程を抽出
    // パターン例: "January 28-29" or "March 18-19"
    const events: OfficialEvent[] = []
    const monthMap: Record<string, string> = {
      January: '01', February: '02', March: '03', April: '04',
      May: '05', June: '06', July: '07', August: '08',
      September: '09', October: '10', November: '11', December: '12'
    }

    // 年のセクションを特定
    const yearSection = html.includes(String(year))
    if (!yearSection) return []

    // FOMC日程パターン: "Month DD-DD" の2日目が発表日
    const pattern = /([A-Z][a-z]+)\s+(\d+)[-–](\d+)/g
    let match
    while ((match = pattern.exec(html)) !== null) {
      const [, monthName, , endDay] = match
      const month = monthMap[monthName]
      if (!month) continue

      const date = `${year}-${month}-${endDay.padStart(2, '0')}`
      // 重複チェック
      if (events.some(e => e.date === date)) continue

      events.push({
        date,
        time: '03:00', // FOMC発表はJST午前3時（ET 14:00）
        country: 'US',
        category: 'economic',
        title: 'FOMC 政策金利発表',
        rank: 3,
      })
    }
    return events.slice(0, 8) // FOMCは年8回
  } catch {
    return []
  }
}

// --------- 日銀: 金融政策決定会合日程 ---------
// https://www.boj.or.jp/mopo/mpmdeci/mpmsche_mpm/index.htm
export async function fetchBOJDates(year: number): Promise<OfficialEvent[]> {
  try {
    const res = await fetch(
      `https://www.boj.or.jp/mopo/mpmdeci/mpmsche_mpm/index.htm`,
      { next: { revalidate: 86400 } }
    )
    if (!res.ok) return []
    const html = await res.text()

    const events: OfficialEvent[] = []
    // 日銀ページ: "令和X年XX月XX日" 形式
    // または "YYYY年MM月DD日" 形式を探す
    const pattern = new RegExp(`${year}年(\\d{1,2})月(\\d{1,2})日[^<]*（2日目）`, 'g')
    const pattern2 = new RegExp(`(\\d{1,2})月(\\d{1,2})日[^<]*（2日目）`, 'g')

    let match
    const checkPattern = html.includes(String(year)) ? pattern : pattern2
    while ((match = checkPattern.exec(html)) !== null) {
      const month = match[1].padStart(2, '0')
      const day = match[2].padStart(2, '0')
      events.push({
        date: `${year}-${month}-${day}`,
        time: '12:00',
        country: 'JP',
        category: 'economic',
        title: '日銀 金融政策決定会合（結果発表）',
        rank: 3,
      })
    }
    return events.slice(0, 8)
  } catch {
    return []
  }
}

// --------- BLS: 雇用統計・CPI発表日程 ---------
// https://www.bls.gov/schedule/news_release/empsit.htm (雇用統計)
// https://www.bls.gov/schedule/news_release/cpi.htm (CPI)
export async function fetchBLSDates(year: number): Promise<OfficialEvent[]> {
  const targets = [
    {
      url: 'https://www.bls.gov/schedule/news_release/empsit.htm',
      title: '米雇用統計（非農業部門雇用者数）',
      time: '21:30',
      rank: 3 as const,
    },
    {
      url: 'https://www.bls.gov/schedule/news_release/cpi.htm',
      title: '米消費者物価指数（CPI）',
      time: '21:30',
      rank: 3 as const,
    },
  ]

  const events: OfficialEvent[] = []

  for (const target of targets) {
    try {
      const res = await fetch(target.url, { next: { revalidate: 86400 } })
      if (!res.ok) continue
      const html = await res.text()

      // BLSページ: "January 10, 2025" 形式
      const monthMap: Record<string, string> = {
        January: '01', February: '02', March: '03', April: '04',
        May: '05', June: '06', July: '07', August: '08',
        September: '09', October: '10', November: '11', December: '12'
      }
      const pattern = new RegExp(
        `([A-Z][a-z]+)\\s+(\\d+),\\s+${year}`, 'g'
      )
      let match
      while ((match = pattern.exec(html)) !== null) {
        const month = monthMap[match[1]]
        if (!month) continue
        const day = match[2].padStart(2, '0')
        events.push({
          date: `${year}-${month}-${day}`,
          time: target.time,
          country: 'US',
          category: 'economic',
          title: target.title,
          rank: target.rank,
        })
      }
    } catch {
      continue
    }
  }

  return events
}

// --------- 全公式日程をまとめて取得 ---------
export async function fetchAllOfficialDates(year: number): Promise<OfficialEvent[]> {
  const [fomc, boj, bls] = await Promise.allSettled([
    fetchFOMCDates(year),
    fetchBOJDates(year),
    fetchBLSDates(year),
  ])

  const results: OfficialEvent[] = [
    ...(fomc.status === 'fulfilled' ? fomc.value : []),
    ...(boj.status === 'fulfilled' ? boj.value : []),
    ...(bls.status === 'fulfilled' ? bls.value : []),
  ]

  return results
}
