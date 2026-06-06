import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { nanoid } from 'nanoid'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const year = searchParams.get('year')
  const month = searchParams.get('month')

  if (!year || !month) return NextResponse.json([])

  const from = `${year}-${String(parseInt(month) + 1).padStart(2, '0')}-01`
  const to = `${year}-${String(parseInt(month) + 1).padStart(2, '0')}-${new Date(parseInt(year), parseInt(month) + 1, 0).getDate()}`

  const { data, error } = await supabase
    .from('manual_events')
    .select('*')
    .gte('date', from)
    .lte('date', to)

  if (error) return NextResponse.json([])
  return NextResponse.json(data || [])
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const event = {
    id: nanoid(),
    date: body.date,
    time: body.time || '未定',
    country: body.country || 'JP',
    category: 'manual' as const,
    title: body.title,
    rank: 3 as const,
    previous: null,
    forecast: null,
    actual: null,
    ai_comment: null,
  }

  const { data, error } = await supabase.from('manual_events').insert(event).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function DELETE(req: NextRequest) {
  const { id } = await req.json()
  const { error } = await supabase.from('manual_events').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
