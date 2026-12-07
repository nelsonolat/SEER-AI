// SEER-AI v7 - WhatsApp Chat + Reply + Demo + Key File + Preview Fix
// NO llama-3.3 model here - Groq uses gpt-oss models only

function getApiKey(){ return localStorage.getItem('seer_gemini_key') || ""; }
function getGroqKey(){ return localStorage.getItem('seer_groq_key') || ""; }
function hasAnyKey(){ return !!(getApiKey() || getGroqKey()); }
function demoUsed(){ return localStorage.getItem('seer_demo_used') === '1'; }
function updateDemoBadge(){
  const b = document.getElementById('demoBadge');
  if(!b) return;
  if(hasAnyKey()){ b.innerText = "✅ Pro"; b.className = "bg-violet-600 text-white text-[11px] px-2 py-1 rounded-full font-bold"; }
  else if(demoUsed()){ b.innerText = "🔒 Demo Used"; b.className = "bg-red-500/20 text-red-300 text-[11px] px-2 py-1 rounded-full font-bold"; }
  else { b.innerText = "🎁 1 FREE Demo"; b.className = "bg-green-500/20 text-green-300 text-[11px] px-2 py-1 rounded-full font-bold"; }
}
function openKeyModal(){ document.getElementById('keyModal').classList.remove('hidden'); document.getElementById('keyInput').value = getApiKey(); document.getElementById('groqInput').value = getGroqKey(); }
function closeKeyModal(){ document.getElementById('keyModal').classList.add('hidden'); }
function saveUserKey(){
  const g = document.getElementById('keyInput').value.trim();
  const q = document.getElementById('groqInput').value.trim();
  if(!g && !q){ document.getElementById('keyStatus').innerText = "⚠️ Paste at least one key or upload file."; return; }
  if(g) localStorage.setItem('seer_gemini_key', g);
  if(q) localStorage.setItem('seer_groq_key', q);
  document.getElementById('keyStatus').innerText = "✅ Saved! Unlocked!";
  updateDemoBadge(); updateEngineStatus();
  setTimeout(()=>{ closeKeyModal(); addMsg("🔑 Keys saved! Unlimited building unlocked!", false); }, 800);
}
function handleKeyFile(event){
  const file = event.target.files[0]; if(!file) return;
  const reader = new FileReader();
  reader.onload = function(e){
    const text = e.target.result; let gemini="", groq="";
    try{ const j=JSON.parse(text); gemini=j.gemini||j.gemini_key||""; groq=j.groq||j.groq_key||""; }catch(_){}
    if(!gemini){ const m=text.match(/AQ\.[A-Za-z0-9_\-]{20,}/)||text.match(/AIza[A-Za-z0-9_\-]{20,}/); if(m) gemini=m[0]; }
    if(!groq){ const m2=text.match(/gsk_[A-Za-z0-9_\-]{20,}/); if(m2) groq=m2[0]; }
    if(!gemini){ const m=text.match(/gemini\s*[:=]\s*([A-Za-z0-9_\-\.]+)/i); if(m) gemini=m[1]; }
    if(!groq){ const m=text.match(/groq\s*[:=]\s*([A-Za-z0-9_\-]+)/i); if(m) groq=m[1]; }
    if(!gemini && !groq){ document.getElementById('fileStatus').innerText="❌ No keys found in file."; return; }
    if(gemini){ document.getElementById('keyInput').value=gemini; localStorage.setItem('seer_gemini_key',gemini); }
    if(groq){ document.getElementById('groqInput').value=groq; localStorage.setItem('seer_groq_key',groq); }
    document.getElementById('fileStatus').innerText=`✅ File read! ${gemini?'Gemini ✅':''} ${groq?'Groq ✅':''} - Click Unlock`;
    updateDemoBadge(); updateEngineStatus();
  };
  reader.readAsText(file);
}
function updateEngineStatus(){
  const el=document.getElementById('engineStatus'); if(!el) return;
  const g=!!getApiKey(), q=!!getGroqKey();
  el.innerText=g&&q?"Engine: Dual ON — Gemini + Groq + Pollinations Images 🖼️":g?"Engine: Gemini only — Add Groq for backup":q?"Engine: Groq only":demoUsed()?"Engine: Locked — Add keys to continue":"Engine: Demo Mode — 1 Free Build";
}
function showTab(tab){
  document.getElementById('view-builder').classList.toggle('hidden', tab!=='builder');
  document.getElementById('view-payment').classList.toggle('hidden', tab!=='payment');
  document.getElementById('tab-builder').className=tab==='builder'?"bg-white text-black px-4 py-2 rounded-full text-xs font-bold":"bg-zinc-800 px-4 py-2 rounded-full text-xs font-bold";
  document.getElementById('tab-payment').className=tab==='payment'?"bg-white text-black px-4 py-2 rounded-full text-xs font-bold":"bg-zinc-800 px-4 py-2 rounded-full text-xs font-bold";
  window.scrollTo(0,0);
}

let lastCode=""; let chatHistory=[]; let replyTo=null;

function getTime(){ const d=new Date(); let h=d.getHours(), m=d.getMinutes().toString().padStart(2,'0'); let ap=h>=12?'PM':'AM'; h=h%12||12; return `${h}:${m} ${ap}`; }

function addMsg(text, isUser, quoted=null){
  const box=document.getElementById('chatBox');
  const wrap=document.createElement('div');
  wrap.className=isUser?"flex justify-end":"flex justify-start";
  const bubble=document.createElement('div');
  bubble.className=(isUser?"msg-user":"msg-ai")+" max-w-[85%] px-3 py-2 text-[14px] leading-snug shadow";
  let html="";
  if(quoted){ html+=`<div class="reply-quote"><b>${quoted.from}</b><br>${quoted.text.slice(0,120)}</div>`; }
  html+=`<span>${text}</span><span class="msg-time">${getTime()} ${isUser?'✓✓':''}</span>`;
  bubble.innerHTML=html;
  const replyBtn=document.createElement('button');
  replyBtn.innerText="↩️ Reply";
  replyBtn.className="text-[11px] opacity-60 mt-1 block "+(isUser?"ml-auto":"");
  replyBtn.onclick=()=>{ setReply(isUser?"You":"SEER-AI", text); };
  const col=document.createElement('div'); col.className="flex flex-col "+(isUser?"items-end":"items-start");
  col.appendChild(bubble); col.appendChild(replyBtn);
  wrap.appendChild(col);
  box.appendChild(wrap); box.scrollTop=box.scrollHeight;
  return bubble;
}
function setReply(from, text){
  replyTo={from, text};
  document.getElementById('replyBar').classList.remove('hidden');
  document.getElementById('replyBarName').innerText="Replying to "+from;
  document.getElementById('replyBarText').innerText=text.slice(0,100);
  document.getElementById('promptInput').focus();
  document.getElementById('promptInput').placeholder="Replying... e.g. Change the color to blue";
}
function cancelReply(){
  replyTo=null; document.getElementById('replyBar').classList.add('hidden');
  document.getElementById('promptInput').placeholder="Type what you want to build...";
}
function showTyping(){
  const box=document.getElementById('chatBox');
  const div=document.createElement('div'); div.id="typingBubble"; div.className="flex justify-start";
  div.innerHTML=`<div class="msg-ai px-3 py-2 typing"><span class="flex gap-1"><span>●</span><span>●</span><span>●</span></span></div>`;
  box.appendChild(div); box.scrollTop=box.scrollHeight;
  document.getElementById('onlineStatus').innerText="typing...";
}
function hideTyping(){ const t=document.getElementById('typingBubble'); if(t) t.remove(); document.getElementById('onlineStatus').innerText="online"; }

function quickPrompt(t){ document.getElementById('promptInput').value=t; generate(); }
function newProject(){ lastCode=""; chatHistory=[]; replyTo=null; cancelReply(); document.getElementById('previewFrame').srcdoc=""; addMsg("🆕 New project started! What do you want to build?", false); }
function showBuildStatus(){
  document.getElementById('buildStatus').classList.remove('hidden');
  const steps=['step1','step2','step3','step4'];
  const texts=["Understanding your idea...","Designing layout + images...","Writing code...","Creating preview..."];
  steps.forEach((id,i)=>{ document.getElementById(id).innerText="⏳ "+texts[i]; document.getElementById(id).className=""; });
  steps.forEach((id,i)=>{ setTimeout(()=>{ document.getElementById(id).innerText="✅ "+texts[i]; document.getElementById(id).className="step-done"; }, (i+1)*900); });
}
function hideBuildStatus(){ setTimeout(()=>{ document.getElementById('buildStatus').classList.add('hidden'); }, 800); }

function getDemoCode(prompt){
  const lower=prompt.toLowerCase();
  if(lower.includes('todo')){ return `<!DOCTYPE html><html><head><script src="https://cdn.tailwindcss.com"><\/script></head><body class="bg-zinc-950 text-white min-h-screen p-6"><div class="max-w-md mx-auto"><h1 class="text-3xl font-bold text-center">✅ My Todo App</h1><p class="text-center text-zinc-400 text-sm">Demo Build by SEER-AI</p><div class="flex gap-2 mt-6"><input id="inp" placeholder="Add task..." class="flex-1 bg-zinc-900 rounded-xl px-3 py-3"><button onclick="add()" class="bg-violet-600 px-4 rounded-xl font-bold">Add</button></div><ul id="list" class="mt-4 space-y-2"></ul></div><script>function add(){let v=document.getElementById('inp').value;if(!v)return;let li=document.createElement('li');li.className='bg-zinc-900 p-3 rounded-xl flex justify-between';li.innerHTML='<span>'+v+'</span><button onclick="this.parentElement.remove()" class="text-red-400">Delete</button>';document.getElementById('list').appendChild(li);document.getElementById('inp').value='';}<\/script></body></html>`; }
  if(lower.includes('coffee')||lower.includes('shop')||lower.includes('restaurant')){ return `<!DOCTYPE html><html><head><script src="https://cdn.tailwindcss.com"><\/script></head><body class="bg-amber-50 text-zinc-900"><div class="max-w-3xl mx-auto p-6 text-center"><h1 class="text-4xl font-bold">☕ SEER Coffee Shop</h1><p class="text-zinc-500 mt-2">Demo Build - Unlock to edit</p><img src="https://image.pollinations.ai/prompt/cozy-coffee-shop-interior?width=800&height=400&nologo=true" class="w-full h-64 object-cover rounded-3xl mt-4"><div class="grid grid-cols-3 gap-3 mt-4"><div class="bg-white p-4 rounded-2xl shadow"><p class="font-bold">Espresso</p><p>$3.50</p></div><div class="bg-white p-4 rounded-2xl shadow"><p class="font-bold">Latte</p><p>$4.50</p></div><div class="bg-white p-4 rounded-2xl shadow"><p class="font-bold">Cappuccino</p><p>$4.00</p></div></div><button class="bg-black text-white px-6 py-3 rounded-full mt-6 font-bold">Order Now</button></div></body></html>`; }
  return `<!DOCTYPE html><html><head><script src="https://cdn.tailwindcss.com"><\/script></head><body class="bg-violet-600 text-white min-h-screen flex items-center justify-center p-6"><div class="bg-white text-black rounded-3xl p-8 max-w-md w-full text-center"><h1 class="text-3xl font-bold">✨ Your Website</h1><p class="text-zinc-500 mt-2">Demo Build for: ${prompt}</p><img src="https://image.pollinations.ai/prompt/modern-website-design-colorful?width=800&height=400&nologo=true" class="w-full h-48 object-cover rounded-2xl mt-4"><p class="mt-4 text-sm">This is your FREE demo. Unlock SEER-AI for unlimited builds.</p><button class="bg-violet-600 text-white px-6 py-3 rounded-full mt-4 font-bold">Get Started</button></div></body></html>`;
}
function tryDemo(){ if(hasAnyKey()){ addMsg("✅ You are already unlocked - just type what you want!", false); return; } if(demoUsed()){ addMsg("🔒 Demo already used. Please unlock with your key file.", false); openKeyModal(); return; } document.getElementById('promptInput').value="Create a todo app"; generate(); }

function buildSystemPrompt(prompt, isEdit){
  const imageRule=`IMAGES: Use Pollinations AI: https://image.pollinations.ai/prompt/{description}?width=800&height=500&nologo=true . Use 3-6 images. NEVER grey boxes.`;
  const replyContext = replyTo ? `USER IS REPLYING TO THIS MESSAGE: "${replyTo.text}" - Focus your edit on that message. ` : "";
  if(isEdit && lastCode) return `You are SEER-AI. MODIFY this website. ${replyContext} PREVIOUS CODE: ${lastCode.slice(0,15000)} USER WANTS: "${prompt}" HISTORY: ${chatHistory.slice(-6).join("\n")} ${imageRule} Return ONLY FULL updated HTML, no markdown.`;
  return `You are SEER-AI. Build complete single-file HTML for: ${prompt}. ${replyContext} ${imageRule} Return ONLY full HTML, no markdown. Tailwind CDN, modern, vibrant, working JS.`;
}
async function callGemini(prompt, isEdit){
  const KEY=getApiKey(); if(!KEY) throw new Error("NO_GEMINI_KEY");
  const MODELS=["gemini-3.5-flash-lite","gemini-2.5-flash-lite","gemini-2.5-flash"];
  const systemText=buildSystemPrompt(prompt,isEdit);
  for(const model of MODELS){
    try{
      const res=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":KEY},body:JSON.stringify({contents:[{parts:[{text:systemText}]}]})});
      const data=await res.json();
      if(res.ok){ let code=data.candidates?.[0]?.content?.parts?.[0]?.text||""; return code.replace(/```html/g,"").replace(/```/g,"").trim(); }
      if(res.status===401) throw new Error("GEMINI_KEY_INVALID");
      if(res.status===503||res.status===429) continue;
      throw new Error(data.error?.message||"Gemini error");
    }catch(e){ if(e.message==="GEMINI_KEY_INVALID") throw e; }
  }
  throw new Error("GEMINI_BUSY");
}
async function callGroq(prompt, isEdit){
  const KEY=getGroqKey(); if(!KEY) throw new Error("NO_GROQ_KEY");
  const MODELS=["openai/gpt-oss-120b","openai/gpt-oss-20b","llama-3.1-8b-instant"];
  const systemText=buildSystemPrompt(prompt,isEdit);
  for(const model of MODELS){
    try{
      const res=await fetch("https://api.groq.com/openai/v1/chat/completions",{method:"POST",headers:{"Content-Type":"application/json","Authorization":`Bearer ${KEY}`},body:JSON.stringify({model:model,messages:[{role:"user",content:systemText}],temperature:0.7,max_tokens:8000})});
      const data=await res.json();
      if(res.ok){ let code=data.choices?.[0]?.message?.content||""; return code.replace(/```html/g,"").replace(/```/g,"").trim(); }
      if(res.status===401) throw new Error("GROQ_KEY_INVALID");
      continue;
    }catch(e){ if(e.message==="GROQ_KEY_INVALID") throw e; continue; }
  }
  throw new Error("All Groq models failed - try again");
}

function setPreview(code){
  const frame=document.getElementById('previewFrame');
  frame.srcdoc="";
  setTimeout(()=>{ frame.srcdoc=code; }, 150);
}
function refreshPreview(){
  if(!lastCode){ alert("Build something first!"); return; }
  setPreview(lastCode);
  addMsg("🔄 Preview refreshed!", false);
}
function openPreviewNewTab(){
  if(!lastCode){ alert("Build something first!"); return; }
  const blob=new Blob([lastCode],{type:"text/html"});
  const url=URL.createObjectURL(blob);
  window.open(url,'_blank');
}

async function generate(){
  const input=document.getElementById('promptInput');
  const prompt=input.value.trim(); if(!prompt) return;
  const currentReply = replyTo;
  if(!hasAnyKey() && !demoUsed()){
    addMsg(prompt,true,currentReply); input.value=""; cancelReply();
    const btn=document.getElementById('genBtn'); btn.innerText="..."; btn.disabled=true;
    showTyping(); showBuildStatus();
    const msg=addMsg("🎁 FREE Demo - Building your preview...",false);
    setTimeout(()=>{
      const code=getDemoCode(prompt); lastCode=code; setPreview(code);
      localStorage.setItem('seer_demo_used','1'); hideTyping(); hideBuildStatus(); updateDemoBadge(); updateEngineStatus();
      msg.innerText="✅ Demo Done! That was your 1 FREE demo. Upload your key file to unlock unlimited."; addMsg("🔒 Demo used. Upload your key file in 🔑 API Keys to continue.",false);
      btn.innerText="➤"; btn.disabled=false;
    },2800); return;
  }
  if(!hasAnyKey() && demoUsed()){ addMsg("🔒 Demo already used. Please upload your key file.",false); openKeyModal(); return; }
  const isEdit=lastCode!=="";
  addMsg(prompt,true,currentReply); chatHistory.push("User: "+prompt + (currentReply?` [Replying to: ${currentReply.text}]`:"")); input.value=""; cancelReply();
  const btn=document.getElementById('genBtn'); btn.innerText="..."; btn.disabled=true;
  showTyping(); showBuildStatus();
  const statusMsg=addMsg(isEdit?"✏️ Editing your site...":"✨ Building...",false);
  try{
    let code="", usedEngine="";
    try{ code=await callGemini(prompt,isEdit); usedEngine="Gemini ⚡"; }
    catch(gemErr){
      statusMsg.innerText="⚡ Gemini busy, switching to Groq backup...";
      if(getGroqKey()){ code=await callGroq(prompt,isEdit); usedEngine="Groq ⚡ (Backup)"; }
      else{ if(gemErr.message==="GEMINI_KEY_INVALID") throw new Error("Gemini key not valid. Upload your key file again."); throw new Error("Gemini busy and no Groq key. Add Groq key for backup."); }
    }
    if(!code || code.length < 100){
      hideTyping(); hideBuildStatus();
      addMsg("⚠️ AI returned empty code. Tap 🔄 Refresh or try again - Groq was busy.", false);
      btn.innerText="➤"; btn.disabled=false; return;
    }
    lastCode=code; chatHistory.push("AI: Built with "+usedEngine);
    setPreview(code); hideTyping(); hideBuildStatus();
    statusMsg.innerText=`✅ Done with ${usedEngine}! Check preview below - tap ↩️ Reply on any message to edit it, or ↗ Open Full Screen.`;
  }catch(e){ hideTyping(); hideBuildStatus(); addMsg("❌ "+e.message,false); if(e.message.includes("not valid")) openKeyModal(); }
  btn.innerText="➤"; btn.disabled=false;
}
function downloadSite(){
  if(!lastCode){ alert("Build something first!"); return; }
  if(!hasAnyKey() && demoUsed()){ alert("Demo build - Unlock Pro to download."); showTab('payment'); return; }
  const blob=new Blob([lastCode],{type:"text/html"}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download="seer-ai-website.html"; a.click();
}
window.onload=()=>{
  updateDemoBadge(); updateEngineStatus();
  addMsg("👋 Hi! I'm SEER-AI. Chat with me like WhatsApp — tell me what to build. Tap ↩️ Reply on any message to reply to it and edit that part.",false);
  document.getElementById('promptInput').addEventListener('keydown',(e)=>{ if(e.key==='Enter') generate(); });
};
