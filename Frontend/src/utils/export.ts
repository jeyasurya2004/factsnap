export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function exportJSON(results: any, filename = 'factsnap_results.json') {
  const blob = new Blob([JSON.stringify(results, null, 2)], { type: 'application/json;charset=utf-8' })
  downloadBlob(blob, filename)
}

function escapeCsv(v: any): string {
  if (v === undefined || v === null) return ''
  const s = String(v)
  if (s.includes('"') || s.includes(',') || s.includes('\n')) {
    return '"' + s.replace(/"/g, '""') + '"'
  }
  return s
}

export function exportCSV(results: any, filename = 'factsnap_detailed.csv') {
  const sentences: string[] = results?.transcript?.sentences || []
  const emotion: any[] = results?.emotion_analysis?.results || []
  const bias: any[] = results?.bias_analysis?.results || []
  const facts: any[] = results?.fact_verification?.results || []

  const headers = [
    'sentence_id','text','character_count','word_count',
    'emotion','emotion_confidence',
    'bias_level','bias_score','bias_confidence',
    'fact_status','fact_confidence','fact_claims_count','fact_summary'
  ]

  const rows = [headers.join(',')]

  for (let i = 0; i < sentences.length; i++) {
    const text = sentences[i] || ''
    const emo = i < emotion.length ? emotion[i] : undefined
    const bia = i < bias.length ? bias[i] : undefined
    const fac = i < facts.length ? facts[i] : undefined

    const record = [
      i + 1,
      escapeCsv(text),
      text.length,
      text.split(/\s+/).filter(Boolean).length,
      escapeCsv(emo?.emotion ?? 'unknown'),
      emo?.confidence ?? 0,
      escapeCsv(bia?.bias_level ?? 'Low'),
      bia?.bias_score ?? 0,
      bia?.confidence ?? 0,
      escapeCsv(fac?.overall_status ?? 'Not Checked'),
      fac?.confidence ?? 0,
      fac?.claims_count ?? 0,
      escapeCsv(fac?.summary ?? 'N/A')
    ]

    rows.push(record.join(','))
  }

  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' })
  downloadBlob(blob, filename)
}