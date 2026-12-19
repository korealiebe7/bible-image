const $=id=>document.getElementById(id)
const sizes={'16:9':'1536x864','4:3':'1344x1008','1:1':'1024x1024','3:4':'1008x1344','9:16':'864x1536'}
let style=styles[0], ratio='16:9', serverKey=false, busy=false, lastUrl=''
const geminiModels={
 'gemini-3.1-flash-lite-image':{name:'Gemini 3.1 Flash Lite Image',price:'약 $0.034/1K 이미지'},
 'gemini-nano-banana-3':{name:'Nano Banana 3',price:'약 $0.034/1K 이미지'},
 'gemini-nano-banana-2.1':{name:'Nano Banana 2.1',price:'약 $0.034/1K 이미지'},
 'gemini-3.1-flash-image':{name:'Gemini 3.1 Flash Image',price:'약 $0.067/1K 이미지'},
 'gemini-3-pro-image':{name:'Gemini 3 Pro Image',price:'약 $0.134/1K 이미지'}
}
const local=location.protocol==='http:'&&location.host==='127.0.0.1:48731'
if(local)fetch('/config').then(r=>r.text()).then(t=>serverKey=t==='yes').catch(()=>{})
function option(parent,label,choose){
 const el=document.createElement('button')
 el.append(label)
 el.onclick=()=>{if(!busy){choose();refresh()}}
 $(parent).append(el)
 return el
}
styles.forEach(s=>{
 const btn=option('gallery',s.title,()=>style=s)
 const img=new Image()
 img.src=s.file
 img.alt=''
 btn.prepend(img)
})
Object.keys(sizes).forEach(r=>{
 const btn=option('ratios',r,()=>ratio=r)
 const [w,h]=r.split(':').map(Number)
 const icon=document.createElement('span')
 icon.style.width=18*w/Math.max(w,h)+'px'
 icon.style.height=18*h/Math.max(w,h)+'px'
 btn.prepend(icon)
})
function compose(){
 const source=$('source').value.trim()
 const [w,h]=ratio.split(':').map(Number)
 const layout=w>h?'가로 구도에 인물의 위치와 배경을 배치한다.':w<h?'세로 구도에 주요 대상을 온전히 담는다.':'정사각형 안에 핵심 장면을 균형 있게 배치한다.'
 $('prompt').value=source?[
 '성경 수업용 삽화 한 장을 그려 주세요.',
 '주제 또는 본문\n'+source,
 '장면 구성\n입력에서 가장 중요한 한 순간을 골라 누가 무엇을 하는지 분명하게 보여 주세요. 여러 사건을 한 장에 섞지 마세요. 본문에 없는 인물이나 감정, 동기, 상징을 덧붙이지 마세요. 주제만 있다면 그 주제에 맞는 대표 장면을 구성하되 성경 구절을 지어내지 마세요.',
 '화면 비율 '+ratio+' · '+layout+' 화면 안에 글자나 설명, 워터마크를 넣지 않는다.',
 '그림 스타일 · '+style.title+'\n'+style.style
 ].join('\n\n'):''
 $('message').textContent=''
}
function refresh(){
 for(const id of ['gallery','ratios']){
  const current=id==='gallery'?styles.indexOf(style):Object.keys(sizes).indexOf(ratio)
  Array.from($(id).children).forEach((b,i)=>b.setAttribute('aria-pressed',i===current))
 }
 $('chosen').textContent=style.title
 if(lastUrl)$('save').textContent='직전 결과 저장 ↓'
 $('heading').textContent='스타일 미리보기'
 $('picture').src=style.file
 $('picture').alt=style.title+' 예시, 사마리아 사람이 상처를 돌보는 장면'
 $('caption').textContent=style.title
 $('info').textContent=style.desc+' · 예시는 누가복음 10장입니다.'
 compose()
}
refresh()
$('source').oninput=refresh
$('sample').onclick=()=>{
 $('source').value='누가복음 10:33–35 · 사마리아 사람이 다친 사람에게 가까이 다가가 상처를 싸매는 장면'
 refresh()
}
function focusPrompt(){
 if(!$('source').value.trim()){
  $('source').focus()
  $('source').setCustomValidity('주제나 성경 본문을 입력해 주세요.')
  $('source').reportValidity()
  $('source').setCustomValidity('')
  return false
 }
 if(!$('prompt').value.trim())compose()
 return true
}
$('compose').onclick=()=>{if(focusPrompt()){compose();$('prompt').focus();$('prompt').scrollIntoView({block:'center',behavior:'smooth'})}}
$('copy').onclick=async()=>{
 if(!focusPrompt())return
 try{await navigator.clipboard.writeText($('prompt').value);$('message').textContent='프롬프트를 복사했습니다.'}
 catch{$('prompt').select();$('message').textContent='Ctrl+C로 복사하세요.'}
}
$('zoom').onclick=$('art').onclick=()=>{
 $('full').src=$('picture').src
 $('full').alt=$('picture').alt
 $('large').showModal()
}
function syncProviderSettings(){
 const gemini=$('provider').value==='gemini'
 $('modelSettings').hidden=!gemini
 $('openaiKeyGroup').hidden=gemini
 $('geminiKeyGroup').hidden=!gemini
 const selected=geminiModels[$('model').value]
 $('modelNote').textContent=selected?selected.price+' · 1K 출력 이미지 기준 예상액, 입력 비용 별도 · 환율과 실제 요금은 Google 요금표를 확인하세요.':''
 $('keyNote').textContent=gemini?'Gemini API 키는 저장하지 않고 이 브라우저에서 이미지 생성 요청을 보낼 때만 사용합니다.':'OpenAI API 키는 저장하지 않고 이 브라우저에서 이미지 생성 요청을 보낼 때만 사용합니다.'
}
$('provider').onchange=syncProviderSettings
$('model').onchange=syncProviderSettings
$('settings').onclick=()=>{syncProviderSettings();$('options').showModal()}
$('apply').onclick=()=>{
 const key=$('provider').value==='gemini'?$('geminiToken').value.trim():$('token').value.trim()
 $('options').close()
 $('message').textContent=key?'이미지 생성 버튼을 눌러 주세요.':''
}
function lock(state){
 busy=state
 document.querySelectorAll('main button,textarea,#settings').forEach(el=>el.disabled=state)
 $('generate').textContent=state?'그림을 만드는 중…':'✦　이미지 한 장 생성하기'
}
$('generate').onclick=async()=>{
 if(!focusPrompt()||busy)return
 const provider=$('provider').value
 const key=provider==='gemini' ? $('geminiToken').value.trim() : $('token').value.trim()
 if(!key){ $('settings').click();return }
 lock(true)
 $('message').textContent='완성되면 위에 새 그림이 표시됩니다.'
 try{
  const res=await fetch('/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({provider,key,model:provider==='gemini'?$('model').value:'',prompt:$('prompt').value,size:sizes[ratio],ratio})})
  if(!res.ok){const error=await res.json().catch(()=>({}));throw Error(error.error||'이미지 생성에 실패했습니다.')}
  const url=URL.createObjectURL(await res.blob())
  if(lastUrl)URL.revokeObjectURL(lastUrl)
  lastUrl=url
  $('picture').src=url
  $('picture').alt=style.title+' 생성 결과'
  $('heading').textContent='생성한 이미지'
  $('caption').textContent=style.title+' · '+ratio
  $('save').href=url
  $('save').download='JoyP_'+style.title+'_'+Date.now()+'.png'
  $('save').hidden=false
  $('save').textContent='PNG 저장 ↓'
  $('info').textContent='본문과 비교해 인물과 행동, 그림에 추가된 요소를 살펴보세요.'
  $('message').textContent='새 그림이 완성됐습니다. 다음 생성 전에 저장해 주세요.'
  $('heading').scrollIntoView({block:'start',behavior:'smooth'})
 }catch(err){$('message').textContent=err instanceof TypeError?'JoyP.cmd가 실행 중인지 확인해 주세요.':err.message}
 finally{lock(false)}
}

