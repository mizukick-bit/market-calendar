import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { fetchAllOfficialDates, OfficialEvent } from '@/lib/officialSchedules'
import { MarketEvent } from '@/types'
import { nanoid } from 'nanoid'

// Claudeにイベント生成を依頼するプロンプト
function buildPrompt(year: number, month: number, officialEvents: OfficialEvent[]): string {
  const monthLabel = `${year}年${month + 1}月`
  const officialJson = JSON.stringify(officialEvents, null, 2)

  return `あなたはマーケットカレンダーのデータ生成AIです。

## タスク
${monthLabel}の日本・米国の主要マーケットイベントをJSONで返してください。

## 公式ソースから取得済みの確定イベント（必ず含めること）
${officialJson}

## 追加で含めるべきイベント
以下のカテゴリから重要なものを追加してください：
- 経済指標：GDP速報・改定値、小売売上高、ISM製造業・非製造業PMI、PPI、住宅着工件数、日本のCPI・GDP・貿易統計など
- 政府発表：G7/G20サミット（該当月のみ）、日銀展望レポート、財務省国債入札（10年債）、骨太の方針（6月のみ）
- 企業決算：NVIDIA・Apple・Microsoft・Amazon・Meta・Alphabet・Tesla・トヨタ・ソニー・ソフトバンクG（決算月のみ）

## 日付の精度について
- 上記の確定イベントはそのまま使用すること
- 追加イベントは過去の発表パターンを元に推定すること
- 推定が難しい場合はその月の第2〜3週を中心に設定すること
- 土日は避けること（企業決算を除く）

## 出力形式
JSON配列のみを返してください。前置きや説明文は不要です。

\`\`\`json
[
  {
    "date": "YYYY-MM-DD",
    "time": "HH:MM",
    "country": "JP" または "US",
    "category": "economic" または "government" または "corporate",
    "title": "イベント名（日本語）",
    "rank": 1〜3の整数（3が最重要）,
    "previous": "前回値（文字列、不明なら null）",
    "forecast": "予想値（文字列、不明なら null）",
    "actual": null
  }
]
\`\`\`

rank基準：
- 3: 相場が大きく動く可能性（FOMC・雇用統計・CPI・日銀会合・主要企業決算）
- 2: 中程度の影響（GDP・PPI・PMI・G7・国債入札）
- 1: 参考程度（住宅統計・マイナー指標）`
}

// ClaudeレスポンスからJSONを抽出
function extractJSON(text: string): MarketEvent[] {
  try {
    // コードブロックを除去
    const cleaned = text
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim()
    const parsed = JSON.parse(cleaned)
    if (!Array.isArray(parsed)) return []
    return parsed
  } catch {
    // JSON部分だけ抽出を試みる
    const match = text.match(/\[[\s\S]*\]/)
    if (!match) return []
    try {
      return JSON.parse(match[0])
    } catch {
      return []
    }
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

  // Supabaseキャッシュ確認
  if (!refresh) {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .gte('date', from)
      .lte('date', to)
      .order('date', { ascending: true })

    if (!error && data && data.length > 0) {
      return NextResponse.json(data)
    }
  }

  try {
    // Step 1: 公式ソースから確定日程を取得
    const officialEvents = await fetchAllOfficialDates(year)
    // 対象月のみに絞る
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
        max_tokens: 4000,
        messages: [{ role: 'user', content: prompt }],
      }),
    })

    if (!claudeRes.ok) {
      throw new Error(`Claude API error: ${claudeRes.status}`)
    }

    const claudeData = await claudeRes.json()
    const rawText = claudeData.content?.[0]?.text || '[]'
    const generatedEvents = extractJSON(rawText)

    // Step 3: IDを付与し、公式イベントで上書き（日付精度優先）
    const officialTitles = new Set(monthlyOfficial.map(e => e.title))

    const events: MarketEvent[] = generatedEvents
      .filter(e => e.date >= from && e.date <= to)
      .map(e => ({
        ...e,
        id: nanoid(),
        ai_comment: null,
        // 公式ソースと一致するイベントは公式日程で上書き
        ...(officialTitles.has(e.title)
          ? monthlyOfficial.find(o => o.title === e.title) || {}
          : {}),
      }))

    // 公式イベントで生成に含まれなかったものを追加
    for (const official of monthlyOfficial) {
      const exists = events.some(e => e.title === official.title)
      if (!exists) {
        events.push({
          id: nanoid(),
          ...official,
          previous: null,
          forecast: null,
          actual: null,
          ai_comment: null,
        })
      }
    }

    // Step 4: Supabaseに保存
    if (events.length > 0) {
      await supabase.from('events').upsert(events, { onConflict: 'id' })
    }

    return NextResponse.json(
      events.sort((a, b) => a.date.localeCompare(b.date))
    )

  } catch (err) {
    console.error('Event generation error:', err)
    return NextResponse.json({ error: 'データ取得に失敗しました' }, { status: 500 })
  }
}
