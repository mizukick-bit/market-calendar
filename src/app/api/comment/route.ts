import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function POST(req: NextRequest) {
  const { event_id, title, previous, forecast, actual, country, category } = await req.json()

  if (!event_id || !title) {
    return NextResponse.json({ comment: null }, { status: 400 })
  }

  // Supabaseキャッシュ確認
  const { data: cached } = await supabase
    .from('ai_comments')
    .select('comment')
    .eq('event_id', event_id)
    .single()

  if (cached?.comment) {
    return NextResponse.json({ comment: cached.comment })
  }

  // データの状態に応じてコメントの内容を変える
  const hasActual = actual && actual !== 'null' && actual !== '—'
  const hasForecast = forecast && forecast !== 'null' && forecast !== '—'
  const hasPrevious = previous && previous !== 'null' && previous !== '—'

  let prompt: string
  if (hasActual) {
    prompt = `以下のマーケットイベントの結果を受けた相場への影響を1〜2文で簡潔に日本語で説明してください。投資家目線で、株価・為替・金利等の具体的な影響に言及し、前置きなしで直接説明してください。

イベント: ${title}
国: ${country === 'JP' ? '日本' : '米国'}
前回値: ${hasPrevious ? previous : '不明'}
予想値: ${hasForecast ? forecast : '不明'}
結果値: ${actual}

説明（1〜2文、前置きなし）:`
  } else {
    prompt = `以下のマーケットイベントが相場に与える影響を1〜2文で簡潔に日本語で説明してください。投資家目線で、株価・為替・金利等の具体的な影響に言及し、前置きなしで直接説明してください。

イベント: ${title}
国: ${country === 'JP' ? '日本' : '米国'}
カテゴリ: ${category === 'economic' ? '経済指標' : category === 'government' ? '政府発表' : '企業決算'}
前回値: ${hasPrevious ? previous : '不明'}
予想値: ${hasForecast ? forecast : '未発表'}

説明（1〜2文、前置きなし）:`
  }

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY!,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 200,
        messages: [{ role: 'user', content: prompt }],
      }),
    })

    if (!res.ok) {
      return NextResponse.json({ comment: null }, { status: 500 })
    }

    const data = await res.json()
    const comment = data.content?.[0]?.text?.trim() || null

    // キャッシュに保存
    if (comment) {
      await supabase
        .from('ai_comments')
        .upsert({ event_id, comment }, { onConflict: 'event_id' })
    }

    return NextResponse.json({ comment })
  } catch (err) {
    console.error('Comment generation error:', err)
    return NextResponse.json({ comment: null }, { status: 500 })
  }
}
