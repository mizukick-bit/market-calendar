import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { fetchAllOfficialDates, OfficialEvent } from '@/lib/officialSchedules'
import { MarketEvent } from '@/types'
import { nanoid } from 'nanoid'

// 月名（日本語）
const MONTH_NAMES_JP = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']

// 月名（英語）
const MONTH_NAMES_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// 前月（前回値表示のため）
function prevMonthLabel(year: number, month: number): string {
  const d = new Date(year, month - 1, 1)
  return `${d.getFullYear()}年${MONTH_NAMES_JP[d.getMonth()]}`
}

// 主要企業の決算月マップ（月インデックス: 0-11）
const EARNINGS_CALENDAR: Record<string, number[]> = {
  // US
  'NVIDIA（NVDA）': [2, 5, 8, 11],   // Feb, May, Aug, Nov
  'Apple（AAPL）': [1, 4, 7, 10],     // Jan, Apr, Jul, Oct
  'Microsoft（MSFT）': [0, 3, 6, 9],  // Jan, Apr, Jul, Oct → 実際は Oct/Jan/Apr/Jul
  'Amazon（AMZN）': [1, 4, 7, 10],
  'Meta（META）': [1, 4, 7, 10],
  'Alphabet（GOOGL）': [1, 4, 7, 10],
  'Tesla（TSLA）': [0, 3, 6, 9],
  // JP
  'トヨタ自動車（7203）': [1, 5, 7, 10],
  'ソニーグループ（6758）': [1, 5, 7, 10],
  'ソフトバンクグループ（9984）': [1, 5, 7, 10],
  '日本電信電話（NTT）（9432）': [1, 5, 7, 11],
}

// その月に決算を迎える企業
function getEarningsForMonth(month: number): string[] {
  return Object.entries(EARNINGS_CALENDAR)
    .filter(([, months]) => months.includes(month))
    .map(([name]) => name)
}

// Claudeへのプロンプト構築
function buildPrompt(year: number, month: number, officialEvents: OfficialEvent[]): string {
  const monthJP = `${year}年${MONTH_NAMES_JP[month]}`
  const monthEN = MONTH_NAMES_EN[month]
  const prevMonth = prevMonthLabel(year, month)
  const officialJson = JSON.stringify(officialEvents, null, 2)
  const earningsCompanies = getEarningsForMonth(month)

  // 月固有のイベント
  const monthSpecificEvents = []
  if (month === 0) monthSpecificEvents.push('日本 政府施政方針演説（通常国会開会）')
  if (month === 2) monthSpecificEvents.push('日本 日銀展望レポート（春季）', '米国 連邦予算教書')
  if (month === 3) monthSpecificEvents.push('日本 日銀展望レポート（春季）', '米国 Fed議長議会証言（半年次）')
  if (month === 4) monthSpecificEvents.push('日本 骨太の方針（閣議決定）', 'G7サミット（例年6月前後）')
  if (month === 5) monthSpecificEvents.push('日本 骨太の方針', 'G7財務相・中央銀行総裁会議')
  if (month === 7) monthSpecificEvents.push('米国 ジャクソンホール経済シンポジウム（Fed議長講演）')
  if (month === 8) monthSpecificEvents.push('日本 自民党総裁選（該当年のみ）')
  if (month === 9) monthSpecificEvents.push('日本 日銀展望レポート（秋季）')
  if (month === 11) monthSpecificEvents.push('日本 補正予算国会審議', '米国 年末政府債務上限問題')

  return `あなたはマーケットカレンダーのデータ生成AIです。

## タスク
${monthJP}（${monthEN} ${year}）の日本・米国の重要マーケットイベントをJSONで返してください。
最低20件以上のイベントを生成してください。

## 【必須】公式ソースから確定済みのイベント（必ず全件含めること）
${officialJson}

## 【必須】追加すべき経済指標（毎月）
以下は毎月発表されるため、${monthJP}の推定発表日を設定してください：

### 米国指標（全てrank 2〜3）
- 米小売売上高（${prevMonth}分）→ 毎月第2週の水曜 22:30 JST, rank:2
- 米PPI 生産者物価指数（${prevMonth}分）→ 毎月第2週 22:30 JST, rank:2
- 米GDP速報値（四半期末翌月末） → 1月・4月・7月・10月, 22:30 JST, rank:3
- 米ISM製造業景況指数 → 毎月第1営業日 23:00 JST, rank:2
- 米ISM非製造業景況指数（サービス業） → 毎月第3営業日 23:00 JST, rank:2
- 米新規失業保険申請件数 → 毎週木曜 22:30 JST（月に1〜2件代表的なものを選ぶ）, rank:1
- 米住宅着工件数 → 毎月第3週 22:30 JST, rank:1
- 米耐久財受注 → 毎月下旬 22:30 JST, rank:2
- 米個人消費支出（PCEデフレーター） → 毎月末 22:30 JST, rank:3（FRBの最重要指標）
- 米ミシガン大学消費者信頼感指数 → 毎月第2・第4金曜, rank:1

### 日本指標（全てrank 1〜3）
- 日本 GDP速報値 → 四半期（2月・5月・8月・11月）, 08:50 JST, rank:3
- 日本 日銀短観 → 四半期（4月・7月・10月・12月 第1営業日）, 08:50 JST, rank:2
- 日本 貿易統計 → 毎月第3週水曜 08:50 JST, rank:2
- 日本 鉱工業生産指数（速報） → 毎月末 08:50 JST, rank:2
- 日本 小売業販売額 → 毎月末 08:50 JST, rank:1
- 日本 有効求人倍率・完全失業率 → 毎月末 08:30 JST, rank:2
- 日銀展望レポート → 1月・4月・7月・10月（日銀会合と同日）, rank:3

${monthSpecificEvents.length > 0 ? `## 【必須】${monthJP}固有のイベント\n${monthSpecificEvents.map(e => `- ${e}`).join('\n')}\n` : ''}

${earningsCompanies.length > 0 ? `## 【必須】${monthJP}の企業決算（発表予定）\n${earningsCompanies.map(c => `- ${c} 決算発表`).join('\n')}\n決算発表は通常、各社の四半期末から3〜6週後。時刻は「未定」で。\n` : ''}

## 日付精度の要件
- 土日は必ず避けること（企業決算を除く）
- 確定イベントはそのまま使用
- 推定日は過去パターンから算出（上記の「毎月〇週目」ルールに従う）
- 同じ日に複数イベントがあっても問題なし

## 出力形式（JSONのみ、前置き・説明不要）
\`\`\`json
[
  {
    "date": "YYYY-MM-DD",
    "time": "HH:MM",
    "country": "JP" または "US",
    "category": "economic" または "government" または "corporate",
    "title": "イベント名（日本語）",
    "rank": 1〜3（3が最重要・相場が大きく動く）,
    "previous": "前回値（文字列。不明ならnull）",
    "forecast": "予想値（文字列。不明ならnull）",
    "actual": null
  }
]
\`\`\`

rank基準:
- 3: 相場が大きく動く（FOMC・雇用統計・CPI・PCE・日銀会合・GDP・主要企業決算）
- 2: 中程度の影響（PMI・PPI・小売・貿易統計・G7・日銀短観）
- 1: 参考程度（住宅統計・マイナー指標）`
}

// ClaudeレスポンスからJSONを抽出
function extractJSON(text: string): MarketEvent[] {
  try {
    const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
    const parsed = JSON.parse(cleaned)
    if (!Array.isArray(parsed)) return []
    return parsed
  } catch {
    const match = text.match(/\[[\s\S]*\]/)
    if (!match) return []
    try { return JSON.parse(match[0]) } catch { return [] }
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const year = parseInt(searchParams.get('year') || String(new Date().getFullYear()))
  const month = parseInt(searchParams.get('month') || String(new Date().getMonth()))
  const refresh = searchParams.get('refresh') === '1'

  const mm = String(month + 1).padStart(2, '0')
  const from = `${year}-${mm}-01`
  const to = `${year}-${mm}-${new Date(year, month + 1, 0).getDate()}`

  // Supabaseキャッシュ確認（refresh=1 の場合はスキップ）
  if (!refresh) {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .gte('date', from)
      .lte('date', to)
      .order('date', { ascending: true })

    // キャッシュが十分にある場合のみ返す（10件未満は再生成）
    if (!error && data && data.length >= 10) {
      return NextResponse.json(data)
    }
  }

  try {
    // Step 1: 確定スケジュールを取得
    const officialEvents = await fetchAllOfficialDates(year)
    const monthlyOfficial = officialEvents.filter(e => e.date >= from && e.date <= to)

    // Step 2: Claude Haikuにイベント生成を依頼
    const prompt = buildPrompt(year, month, monthlyOfficial)

    const claudeRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY!,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 6000,
        messages: [{ role: 'user', content: prompt }],
      }),
    })

    if (!claudeRes.ok) {
      const errText = await claudeRes.text()
      throw new Error(`Claude API error: ${claudeRes.status} - ${errText}`)
    }

    const claudeData = await claudeRes.json()
    const rawText = claudeData.content?.[0]?.text || '[]'
    const generatedEvents = extractJSON(rawText)

    if (generatedEvents.length === 0) {
      // 生成失敗時は確定イベントだけでも返す
      const fallbackEvents: MarketEvent[] = monthlyOfficial.map(e => ({
        id: nanoid(), ...e, previous: null, forecast: null, actual: null, ai_comment: null,
      }))
      return NextResponse.json(fallbackEvents.sort((a, b) => a.date.localeCompare(b.date)))
    }

    // Step 3: IDを付与・重複排除・日付範囲フィルタ
    const officialByTitle = new Map(monthlyOfficial.map(e => [e.title, e]))

    const events: MarketEvent[] = generatedEvents
      .filter(e => e.date >= from && e.date <= to && e.title)
      .map(e => ({
        ...e,
        id: nanoid(),
        rank: Math.max(1, Math.min(3, e.rank || 1)) as 1 | 2 | 3,
        ai_comment: null,
        // 確定スケジュールのイベントは日付・時刻を公式データで上書き
        ...(officialByTitle.has(e.title) ? officialByTitle.get(e.title) : {}),
      }))

    // 確定スケジュールで生成に含まれなかったものを追加
    for (const official of monthlyOfficial) {
      const exists = events.some(e =>
        e.title === official.title || e.date === official.date && e.country === official.country
      )
      if (!exists) {
        events.push({
          id: nanoid(), ...official, previous: null, forecast: null, actual: null, ai_comment: null,
        })
      }
    }

    // Step 4: Supabaseに保存（既存データを先に削除してから upsert）
    if (events.length > 0) {
      // 当月の既存データを削除
      await supabase.from('events').delete().gte('date', from).lte('date', to)
      // 新しいデータを挿入
      await supabase.from('events').insert(events)
    }

    return NextResponse.json(events.sort((a, b) => a.date.localeCompare(b.date)))

  } catch (err) {
    console.error('Event generation error:', err)
    // エラー時もキャッシュがあれば返す
    const { data } = await supabase
      .from('events').select('*').gte('date', from).lte('date', to)
    if (data && data.length > 0) return NextResponse.json(data)
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
