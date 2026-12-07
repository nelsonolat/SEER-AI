// SEER-AI v11 - REAL Gemini Image Generator + DEBUG (no more blank)
function getApiKey(){ return localStorage.getItem('seer_gemini_key') || ""; }
function getGroqKey(){ return localStorage.getItem('seer_groq_key') || ""; }
function hasAnyKey(){ return !!(getApiKey() || getGroqKey()); }
function demoUsed(){ return localStorage.getItem('seer_demo_used') === '1'; }
function updateDemoBadge(){
  const b = document.getElementById('demoBadge'); if(!b) return;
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
  setTimeout(()=>{ closeKeyModal(); addMsg("🔑 Keys saved! Unlimited building + Gemini Images unlocked!", false); }, 800);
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
  el.innerText=g&&q?"Engine: Gemini Images 🎨 + Gemini/Groq Code ⚡":g?"Engine: Gemini only (Images + Code)":q?"Engine: Groq only (No Images - Add Gemini for Images)":demoUsed()?"Engine: Locked — Add keys":"Engine: Demo Mode — 1 Free Build";
}
function showTab(tab){
  document.getElementById('view-builder').classList.toggle('hidden', tab!=='builder');
  document.getElementById('view-images').classList.toggle('hidden', tab!=='images');
  document.getElementById('view-payment').classList.toggle('hidden', tab!=='payment');
  document.getElementById('tab-builder').className=tab==='builder'?"bg-white text-black px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap":"bg-zinc-800 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap";
  document.getElementById('tab-images').className=tab==='images'?"bg-white text-black px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap":"bg-zinc-800 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap";
  document.getElementById('tab-payment').className=tab==='payment'?"bg-white text-black px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap":"bg-zinc-800 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap";
  window.scrollTo(0,0);
}
let lastCode=""; let chatHistory=[]; let replyTo=null; let lastImagePrompt=""; let currentGeneratedImage=""; let lastSitePrompt="";
let imageStyle = "photorealistic, high quality, professional photography";
function getTime(){ const d=new Date(); let h=d.getHours(), m=d.getMinutes().toString().padStart(2,'0'); let ap=h>=12?'PM':'AM'; h=h%12||12; return `${h}:${m} ${ap}`; }
function addMsg(text, isUser, quoted=null){
  const box=document.getElementById('chatBox');
  const wrap=document.createElement('div'); wrap.className=isUser?"flex justify-end":"flex justify-start";
  const bubble=document.createElement('div'); bubble.className=(isUser?"msg-user":"msg-ai")+" max-w-[85%] px-3 py-2 text-[14px] leading-snug shadow";
  let html=""; if(quoted){ html+=`<div class="reply-quote"><b>${quoted.from}</b><br>${quoted.text.slice(0,120)}</div>`; }
  html+=`<span>${text}</span><span class="msg-time">${getTime()} ${isUser?'✓✓':''}</span>`; bubble.innerHTML=html;
  const replyBtn=document.createElement('button'); replyBtn.innerText="↩️ Reply"; replyBtn.className="text-[11px] opacity-60 mt-1 block "+(isUser?"ml-auto":"");
  replyBtn.onclick=()=>{ setReply(isUser?"You":"SEER-AI", text); };
  const col=document.createElement('div'); col.className="flex flex-col "+(isUser?"items-end":"items-start");
  col.appendChild(bubble); col.appendChild(replyBtn); wrap.appendChild(col); box.appendChild(wrap); box.scrollTop=box.scrollHeight; return bubble;
}
function setReply(from, text){
  replyTo={from, text};
  document.getElementById('replyBar').classList.remove('hidden');
  document.getElementById('replyBarName').innerText="Replying to "+from;
  document.getElementById('replyBarText').innerText=text.slice(0,100);
  document.getElementById('promptInput').focus();
  document.getElementById('promptInput').placeholder="Replying... e.g. Change the color to blue";
}
function cancelReply(){ replyTo=null; document.getElementById('replyBar').classList.add('hidden'); document.getElementById('promptInput').placeholder="Type what you want to build..."; }
function showTyping(){
  const box=document.getElementById('chatBox'); const div=document.createElement('div'); div.id="typingBubble"; div.className="flex justify-start";
  div.innerHTML=`<div class="msg-ai px-3 py-2 typing"><span class="flex gap-1"><span>●</span><span>●</span><span>●</span></span></div>`;
  box.appendChild(div); box.scrollTop=box.scrollHeight; document.getElementById('onlineStatus').innerText="typing...";
}
function hideTyping(){ const t=document.getElementById('typingBubble'); if(t) t.remove(); document.getElementById('onlineStatus').innerText="online"; }
function quickPrompt(t){ document.getElementById('promptInput').value=t; generate(); }
function newProject(){ lastCode=""; chatHistory=[]; replyTo=null; cancelReply(); document.getElementById('previewFrame').srcdoc=""; addMsg("🆕 New project started! What do you want to build?", false); }
function showBuildStatus(){
  document.getElementById('buildStatus').classList.remove('hidden');
  const steps=['step1','step2','step3','step4'];
  const texts=["Understanding your idea...","Generating AI hero image with Gemini...","Writing code...","Creating preview..."];
  steps.forEach((id,i)=>{ document.getElementById(id).innerText="⏳ "+texts[i]; document.getElementById(id).className=""; });
  steps.forEach((id,i)=>{ setTimeout(()=>{ document.getElementById(id).innerText="✅ "+texts[i]; document.getElementById(id).className="step-done"; }, (i+1)*1200); });
}
function hideBuildStatus(){ setTimeout(()=>{ document.getElementById('buildStatus').classList.add('hidden'); }, 800); }

// ===== REAL GEMINI IMAGE GENERATOR - DEBUG VERSION =====
function showDebug(text){
  const el=document.getElementById('imageDebug');
  if(el){ el.classList.remove('hidden'); el.innerText=text; }
}
async function generateGeminiImage(prompt, style="photorealistic, high quality, professional photography"){
  const KEY=getApiKey();
  if(!KEY) throw new Error("No Gemini key - add your key first");
  const fullPrompt = `Generate an image: ${prompt}. Style: ${style}. High quality, detailed, no text, no watermark, no logo.`;
  const MODELS=["gemini-2.0-flash-preview-image-generation","gemini-2.5-flash-image","gemini-2.5-flash-image-preview"];
  let lastError = "";
  for(const model of MODELS){
    try{
      console.log("Trying Gemini image model:", model);
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,{
        method:"POST", headers:{"Content-Type":"application/json","x-goog-api-key":KEY},
        body: JSON.stringify({ contents:[{ parts:[{ text: fullPrompt }] }], generationConfig:{ responseModalities:["TEXT","IMAGE"] } })
      });
      const data = await res.json();
      console.log("Gemini image response for", model, data);
      if(!res.ok){
        lastError = data.error?.message || ("HTTP " + res.status + " - " + JSON.stringify(data).slice(0,500));
        console.log("Failed:", model, lastError);
        if(res.status===400 || res.status===401 || res.status===403) throw new Error("Gemini says: " + lastError);
        continue;
      }
      const parts = data.candidates?.[0]?.content?.parts || [];
      for(const part of parts){
        if(part.inlineData && part.inlineData.data){
          console.log("✅ Got image! Size:", part.inlineData.data.length);
          return "data:" + (part.inlineData.mimeType||"image/png") + ";base64," + part.inlineData.data;
        }
        if(part.text) console.log("Gemini returned TEXT instead of image:", part.text);
      }
      lastError = "Gemini returned text only, no image. Parts: " + JSON.stringify(parts).slice(0,800);
    }catch(e){
      console.log("Error for", model, e.message);
      lastError = e.message;
      if(e.message.includes("Gemini says")) throw e;
    }
  }
  throw new Error("No image returned. Last error: " + lastError);
}
async function testGeminiImage(){
  if(!getApiKey()){ alert("Add Gemini key first"); openKeyModal(); return; }
  document.getElementById('imageStatus').innerText="🔍 Testing Gemini image connection...";
  showDebug("Testing... check console + this box for real error");
  try{
    const img = await generateGeminiImage("A simple red apple on white background", "photorealistic");
    document.getElementById('imageStatus').innerText="✅ SUCCESS! Your Gemini key CAN generate images!";
    showDebug("✅ SUCCESS! Image size: " + img.length + " chars. Your key works!");
    currentGeneratedImage = img;
    document.getElementById('generatedImage').src = img;
    document.getElementById('imageResult').classList.remove('hidden');
  }catch(e){
    document.getElementById('imageStatus').innerText="❌ Test failed - see red box below";
    showDebug("❌ FAILED:\n\n" + e.message + "\n\n---\nIf it says 'not available' or 'not found', your key does not have image access. Create a NEW key at aistudio.google.com");
    alert("Gemini Error:\n\n" + e.message);
  }
}
function setImageStyle(s){ imageStyle=s; }
async function generateSingleImage(){
  const input=document.getElementById('imagePromptInput');
  const prompt=input.value.trim(); if(!prompt){ document.getElementById('imageStatus').innerText="⚠️ Type what you want to draw first"; return; }
  if(!getApiKey()){ document.getElementById('imageStatus').innerText="🔒 Add your Gemini key first"; openKeyModal(); return; }
  const btn=document.getElementById('genImageBtn'); btn.innerText="🎨 Drawing with Gemini... (15-30 sec)"; btn.disabled=true;
  document.getElementById('imageStatus').innerText="🎨 Gemini is drawing... Please wait 15-30 seconds...";
  document.getElementById('imageDebug').classList.add('hidden');
  try{
    const imgData = await generateGeminiImage(prompt, imageStyle);
    currentGeneratedImage = imgData;
    document.getElementById('generatedImage').src = imgData;
    document.getElementById('imageResult').classList.remove('hidden');
    document.getElementById('imageStatus').innerText="✅ Done! Your AI image is ready.";
    const gal=document.getElementById('imageGallery');
    const im=document.createElement('img'); im.src=imgData; im.className="w-full h-32 object-cover rounded-xl cursor-pointer"; im.onclick=()=>{ currentGeneratedImage=imgData; document.getElementById('generatedImage').src=imgData; document.getElementById('imageResult').classList.remove('hidden'); };
    gal.prepend(im);
  }catch(e){ 
    document.getElementById('imageStatus').innerText="❌ "+e.message; 
    showDebug("❌ FAILED:\n\n" + e.message);
    alert("Gemini Error:\n\n" + e.message);
  }
  btn.innerText="🎨 Generate Image with Gemini"; btn.disabled=false;
}
function downloadGeneratedImage(){ if(!currentGeneratedImage) return; const a=document.createElement('a'); a.href=currentGeneratedImage; a.download="seer-ai-image.png"; a.click(); }
function useImageInSite(){
  if(!currentGeneratedImage){ alert("Generate an image first"); return; }
  if(!lastCode){ alert("Build a website first, then use this image"); showTab('builder'); return; }
  lastCode = lastCode.replace(/<img[^>]*>/, `<img src="${currentGeneratedImage}" class="w-full h-64 object-cover rounded-2xl" />`);
  setPreview(lastCode); showTab('builder'); addMsg("🎨 AI image inserted into your website!", false);
}
async function regenerateHeroImage(){
  if(!lastSitePrompt){ alert("Build a site first"); return; }
  if(!getApiKey()){ openKeyModal(); return; }
  addMsg("🎨 Regenerating hero image with Gemini...", false);
  try{
    const img = await generateGeminiImage("Hero image for: " + lastSitePrompt, imageStyle);
    if(lastCode.includes("<img")){ lastCode = lastCode.replace(/src="[^"]*"/, `src="${img}"`); setPreview(lastCode); addMsg("✅ New hero image generated!", false); }
  }catch(e){ addMsg("❌ "+e.message, false); alert("Gemini Error:\n\n"+e.message); }
}
function getDemoCode(prompt){
  const lower=prompt.toLowerCase();
  if(lower.includes('todo')){ return `<!DOCTYPE html><html><head><script src="https://cdn.tailwindcss.com"><\/script></head><body class="bg-zinc-950 text-white min-h-screen p-6"><div class="max-w-md mx-auto"><h1 class="text-3xl font-bold text-center">✅ My Todo App</h1><p class="text-center text-zinc-400 text-sm">Demo Build by SEER-AI</p><div class="flex gap-2 mt-6"><input id="inp" placeholder="Add task..." class="flex-1 bg-zinc-900 rounded-xl px-3 py-3"><button onclick="add()" class="bg-violet-600 px-4 rounded-xl font-bold">Add</button></div><ul id="list" class="mt-4 space-y-2"></ul></div><script>function add(){let v=document.getElementById('inp').value;if(!v)return;let li=document.createElement('li');li.className='bg-zinc-900 p-3 rounded-xl flex justify-between';li.innerHTML='<span>'+v+'</span><button onclick="this.parentElement.remove()" class="text-red-400">Delete</button>';document.getElementById('list').appendChild(li);document.getElementById('inp').value='';}<\/script></body></html>`; }
  return `<!DOCTYPE html><html><head><script src="https://cdn.tailwindcss.com"><\/script></head><body class="bg-violet-600 text-white min-h-screen flex items-center justify-center p-6"><div class="bg-white text-black rounded-3xl p-8 max-w-md w-full text-center"><h1 class="text-3xl font-bold">✨ Your Website</h1><p class="text-zinc-500 mt-2">Demo Build for: ${prompt}</p><img src="https://picsum.photos/seed/demo/800/400" class="w-full h-48 object-cover rounded-2xl mt-4"><p class="mt-4 text-sm">This is your FREE demo. Unlock SEER-AI for unlimited builds + Gemini AI Images.</p></div></body></html>`;
}
function tryDemo(){ if(hasAnyKey()){ addMsg("✅ You are already unlocked - just type what you want!", false); return; } if(demoUsed()){ addMsg("🔒 Demo already used. Please unlock with your key file.", false); openKeyModal(); return; } document.getElementById('promptInput').value="Create a todo app"; generate(); }
function buildSystemPrompt(prompt, isEdit){
  const imageRule=`IMAGES: Use this exact placeholder for the main hero image: <img src="GEMINI_HERO_IMAGE" class="w-full h-64 object-cover rounded-2xl" />. For other images, use https://picsum.photos/seed/{word}/800/500. NEVER use Pollinations. NEVER grey boxes.`;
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
function setPreview(code){ const frame=document.getElementById('previewFrame'); frame.srcdoc=""; setTimeout(()=>{ frame.srcdoc=code; }, 150); }
function refreshPreview(){ if(!lastCode){ alert("Build something first!"); return; } setPreview(lastCode); addMsg("🔄 Preview refreshed!", false); }
function openPreviewNewTab(){ if(!lastCode){ alert("Build something first!"); return; } const blob=new Blob([lastCode],{type:"text/html"}); const url=URL.createObjectURL(blob); window.open(url,'_blank'); }
async function generate(){
  const input=document.getElementById('promptInput');
  const prompt=input.value.trim(); if(!prompt) return;
  const currentReply = replyTo; lastSitePrompt = prompt;
  if(!hasAnyKey() && !demoUsed()){
    addMsg(prompt,true,currentReply); input.value=""; cancelReply();
    const btn=document.getElementById('genBtn'); btn.innerText="..."; btn.disabled=true;
    showTyping(); showBuildStatus();
    const msg=addMsg("🎁 FREE Demo - Building your preview...",false);
    setTimeout(()=>{
      const code=getDemoCode(prompt); lastCode=code; setPreview(code);
      localStorage.setItem('seer_demo_used','1'); hideTyping(); hideBuildStatus(); updateDemoBadge(); updateEngineStatus();
      msg.innerText="✅ Demo Done! Unlock to get Real Gemini AI Images."; addMsg("🔒 Demo used. Upload your key file for unlimited + AI Images.",false);
      btn.innerText="➤"; btn.disabled=false;
    },2800); return;
  }
  if(!hasAnyKey() && demoUsed()){ addMsg("🔒 Demo already used. Please upload your key file.",false); openKeyModal(); return; }
  const isEdit=lastCode!=="";
  addMsg(prompt,true,currentReply); chatHistory.push("User: "+prompt + (currentReply?` [Replying to: ${currentReply.text}]`:"")); input.value=""; cancelReply();
  const btn=document.getElementById('genBtn'); btn.innerText="..."; btn.disabled=true;
  showTyping(); showBuildStatus();
  const statusMsg=addMsg(isEdit?"✏️ Editing your site...":"✨ Building + Generating AI Image...",false);
  try{
    let code="", usedEngine="";
    try{ code=await callGemini(prompt,isEdit); usedEngine="Gemini ⚡"; }
    catch(gemErr){
      statusMsg.innerText="⚡ Gemini busy, switching to Groq backup...";
      if(getGroqKey()){ code=await callGroq(prompt,isEdit); usedEngine="Groq ⚡ (Backup)"; }
      else{ if(gemErr.message==="GEMINI_KEY_INVALID") throw new Error("Gemini key not valid. Upload your key file again."); throw new Error("Gemini busy and no Groq key. Add Groq key for backup."); }
    }
    if(!code || code.length < 100){ hideTyping(); hideBuildStatus(); addMsg("⚠️ AI returned empty code. Try again.", false); btn.innerText="➤"; btn.disabled=false; return; }
    if(code.includes("GEMINI_HERO_IMAGE") && getApiKey() && !isEdit){
      statusMsg.innerText="🎨 Generating your real AI hero image with Gemini... (15-30 sec)";
      try{
        const heroImg = await generateGeminiImage("Hero image for website about: " + prompt, "photorealistic, high quality, professional photography, beautiful lighting");
        code = code.replaceAll("GEMINI_HERO_IMAGE", heroImg);
        statusMsg.innerText=`✅ Done! Real Gemini AI Image + Code with ${usedEngine}!`;
      }catch(imgErr){
        console.log("Image failed, using fallback:", imgErr.message);
        code = code.replaceAll("GEMINI_HERO_IMAGE", "https://picsum.photos/seed/"+encodeURIComponent(prompt)+"/800/500");
        statusMsg.innerText=`✅ Done with ${usedEngine}! (AI image failed: ${imgErr.message.slice(0,120)} - tap 🎨 Regenerate)`;
      }
    } else {
      code = code.replaceAll("GEMINI_HERO_IMAGE", "https://picsum.photos/seed/"+encodeURIComponent(prompt)+"/800/500");
    }
    lastCode=code; chatHistory.push("AI: Built with "+usedEngine);
    setPreview(code); hideTyping(); hideBuildStatus();
    if(!statusMsg.innerText.includes("Done")) statusMsg.innerText=`✅ Done with ${usedEngine}! Check preview - tap ↩️ Reply to edit, or 🎨 Regenerate Hero Image.`;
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
  addMsg("👋 Hi! I'm SEER-AI. I can now draw REAL images with Gemini! Build a site and I'll generate a custom hero image, or go to 🎨 AI Images tab to draw anything.",false);
  document.getElementById('promptInput').addEventListener('keydown',(e)=>{ if(e.key==='Enter') generate(); });
  const imgInput=document.getElementById('imagePromptInput'); if(imgInput) imgInput.addEventListener('keydown',(e)=>{ if(e.key==='Enter') generateSingleImage(); });
};
