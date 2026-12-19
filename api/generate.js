const sizes = new Set(['1536x864', '1344x1008', '1024x1024', '1008x1344', '864x1536'])

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST 요청만 사용할 수 있습니다.' })
  const { prompt, key, size } = req.body || {}
  if (!key || typeof key !== 'string' || key.length > 300 || !prompt || typeof prompt !== 'string' || prompt.length > 16000 || !sizes.has(size)) {
    return res.status(400).json({ error: 'API 키와 프롬프트, 화면 비율을 확인해 주세요.' })
  }
  try {
    const response = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'gpt-image-2', prompt, size, quality: 'medium', n: 1, output_format: 'png' })
    })
    const data = await response.json()
    if (!response.ok) return res.status(response.status).json({ error: response.status === 401 ? 'API 키가 유효하지 않습니다.' : response.status === 429 ? 'API 사용 한도와 결제 잔액을 확인해 주세요.' : '이미지 생성에 실패했습니다.' })
    if (!data.data?.[0]?.b64_json) return res.status(502).json({ error: '이미지 응답이 비어 있습니다.' })
    res.setHeader('Content-Type', 'image/png')
    return res.status(200).send(Buffer.from(data.data[0].b64_json, 'base64'))
  } catch {
    return res.status(502).json({ error: '이미지 생성 서버에 연결할 수 없습니다.' })
  }
}