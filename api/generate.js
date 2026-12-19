const sizes = new Set(['1536x864', '1344x1008', '1024x1024', '1008x1344', '864x1536'])
const ratios = new Set(['16:9', '4:3', '1:1', '3:4', '9:16'])
const geminiModels = new Set([
  'gemini-3.1-flash-lite-image',
  'gemini-nano-banana-3',
  'gemini-nano-banana-2.1',
  'gemini-3.1-flash-image',
  'gemini-3-pro-image'
])

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST 요청만 사용할 수 있습니다.' })
  const { provider = 'openai', key, model, prompt, size, ratio } = req.body || {}
  if (!key || typeof key !== 'string' || key.length > 300 || !prompt || typeof prompt !== 'string' || prompt.length > 16000) {
    return res.status(400).json({ error: 'API 키와 프롬프트를 확인해 주세요.' })
  }

  try {
    if (provider === 'gemini') {
      if (!geminiModels.has(model) || !ratios.has(ratio)) {
        return res.status(400).json({ error: 'Gemini 이미지 모델과 화면 비율을 확인해 주세요.' })
      }
      const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
        method: 'POST',
        headers: {
          'x-goog-api-key': key,
          'Api-Revision': '2026-05-20',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model,
          input: prompt,
          response_format: { type: 'image', aspect_ratio: ratio, mime_type: 'image/png', image_size: '1K' }
        })
      })
      const data = await response.json()
      if (!response.ok) {
        const status = response.status
        const message = status === 401 || status === 403
          ? 'Gemini API 키, 이미지 모델 접근 권한 또는 결제 설정을 확인해 주세요.'
          : status === 429
            ? 'Gemini 사용 한도에 도달했습니다. 현재 이미지 모델은 무료 등급에서 사용할 수 없으므로 유료 등급과 한도를 확인해 주세요.'
            : status === 404
              ? '선택한 Gemini 이미지 모델을 찾을 수 없습니다. 모델 목록을 새로 확인해 주세요.'
              : 'Gemini 이미지 생성에 실패했습니다. API 키와 모델 상태를 확인해 주세요.'
        return res.status(status >= 400 && status < 600 ? status : 502).json({ error: message })
      }
      const image = data.output_image?.data || data.steps
        ?.filter(step => step.type === 'model_output')
        .flatMap(step => step.content || [])
        .find(part => part.type === 'image' && part.data)?.data
      if (!image) return res.status(502).json({ error: 'Gemini 이미지 응답이 비어 있습니다.' })
      res.setHeader('Content-Type', data.output_image?.mime_type || 'image/png')
      return res.status(200).send(Buffer.from(image, 'base64'))
    }

    if (provider !== 'openai' || !sizes.has(size)) {
      return res.status(400).json({ error: '생성 서비스와 화면 비율을 확인해 주세요.' })
    }
    const response = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'gpt-image-2', prompt, size, quality: 'medium', n: 1, output_format: 'png' })
    })
    const data = await response.json()
    if (!response.ok) return res.status(response.status).json({ error: response.status === 401 ? 'OpenAI API 키가 유효하지 않습니다.' : response.status === 429 ? 'OpenAI API 사용 한도와 결제 잔액을 확인해 주세요.' : 'OpenAI 이미지 생성에 실패했습니다.' })
    if (!data.data?.[0]?.b64_json) return res.status(502).json({ error: '이미지 응답이 비어 있습니다.' })
    res.setHeader('Content-Type', 'image/png')
    return res.status(200).send(Buffer.from(data.data[0].b64_json, 'base64'))
  } catch {
    return res.status(502).json({ error: '이미지 생성 서버에 연결할 수 없습니다.' })
  }
}
