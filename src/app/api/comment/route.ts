import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function POST(req: NextRequest) {
  const { event_id, title, previous, forecast, actual, country, category } = await req.json()

  // Check cache
  const { data: cached } = await supabase
    .from('ai_comments')
    .select('comment')
    .eq('event_id', event_id)
    .single()

  if (cached?.comment) {
    return NextResponse.json({ comment: cached.comment })
  }

  // Generate with Claude Haiku
  const prompt = `以下のマーケットイベントが相場に与える影響を1〜2文で簡潔に日本語で説明してください。投資家目線で、具体的な影響（株価・為替・金利等）に言及してください。

イベント: ${title}
国: ${country === 'JP' ? '日本' : '米国'}
カテゴリ: ${category}
前回値: ${previous || 'なし'}
予想値: ${forecast || 'なし'}
結果値: ${actual || '未発表'}

説明（1〜2文のみ、前置きなし）:`

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY!,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 150,
      messages: [{ role: 'user', content: prompt }],
    }),
  })

  if (!res.ok) {
    return NextResponse.json({ comment: null }, { status: 500 })
  }

  const data = await res.json()
  const comment = data.content?.[0]?.text?.trim() || null

  // Save to cache
  if (comment) {
    await supabase.from('ai_comments').upsert({ event_id, comment }, { onConflict: 'event_id' })
  }

  return NextResponse.json({ comment })
}
