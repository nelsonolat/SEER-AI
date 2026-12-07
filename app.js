// ============================================================
// 👉👉👉 PASTE YOUR NEW GEMINI API KEY HERE 👈👈👈
// Get it free from: https://aistudio.google.com/app/apikey
// New keys start with AQ. - that is CORRECT, keep it as-is
// ⚠️ NEVER share your key in chat or screenshot - delete old key if leaked!
// ============================================================
const GEMINI_API_KEY = "AQ.Ab8RN6Iiyfeuf25Dunm2Eg0kYPCHJOYPeQUskaMsfeSWbDmnrA";
//  ============================================================

// ✅ FIXED: Old gemini-2.5-flash is retired for new users
const GEMINI_MODEL = "gemini-3.5-flash-lite";

// ✅ FIXED: New AQ. keys DO NOT work with ?key= in URL
// Key is now sent as header in callGemini() below
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/" + GEMINI_MODEL + ":generateContent";
const SYSTEM_PROMPT = "You are SEER-AI, a world-class senior web developer. Return ONLY a complete single HTML file. No markdown, no explanation. Start with <!DOCTYPE html>. Use Tailwind via CDN or inline style. Make it beautiful, modern, mobile-responsive. ALL buttons must WORK with real JavaScript. If shop: include working Add to Cart, Cart counter, Total, Buy Now, Checkout. If app: make all features functional. IMPORTANT: Do NOT use external script files, put all JS inside one script tag at bottom of body.";
let demoUser = JSON.parse(localStorage.getItem('seer_user') || 'null');
let demoCredits = parseInt(localStorage.getItem('seer_credits') || '0');
let demoProjects = JSON.parse(localStorage.getItem('seer_projects') || '[]');
let currentHTML = ""; let currentTitle = "My Website"; let currentPrompt = ""; let chatVisible = true; let editMode = false; let isGenerating = false;
function setDevice(d){ const w=document.getElementById('previewWrap'); w.className=d==='desktop'?'w-full h-full flex flex-col':(d==='tablet'?'device-tablet h-full flex flex-col':'device-phone h-full flex flex-col'); ['desktop','tablet','phone'].forEach(k=>{ document.getElementById('dev-'+k).className=k===d?'px-3 py-1 rounded-full text-xs bg-white text-black font-bold':'px-3 py-1 rounded-full text-xs'; }); }
function toggleChat(){ chatVisible=!chatVisible; document.getElementById('chatPanel').style.display=chatVisible?'flex':'none'; document.getElementById('chatToggleBtn').innerText=chatVisible?'💬 Hide Chat':'💬 Show Chat'; }
function refreshPreview(){ if(!currentHTML){ alert("Generate something first!"); return; } document.getElementById('preview').srcdoc=currentHTML; if(editMode) setTimeout(enableEditInIframe,300); }
function previewCurrent(){ if(!currentHTML){ alert("No project yet! Generate one first."); return; } showTab('preview'); document.getElementById('preview').srcdoc=currentHTML; document.getElementById('urlBar').innerText='seer-ai.app/preview • '+currentTitle; if(window.innerWidth>768 && chatVisible) toggleChat(); }
function openPreviewNewTab(){ if(!currentHTML){ alert("Generate first!"); return; } const blob=new Blob([currentHTML],{type:'text/html'}); window.open(URL.createObjectURL(blob),'_blank'); }
function toggleFullscreen(){ const el=document.getElementById('previewContainer'); if(document.fullscreenElement) document.exitFullscreen(); else el.requestFullscreen(); }
function copyCode(){ if(!currentHTML){ alert("Generate first!"); return; } navigator.clipboard.writeText(currentHTML).then(()=> alert("Code copied!")); }
function toggleEditMode(){
  if(!currentHTML){ alert("Generate first!"); return; }
  if(isGenerating){ alert("Wait for SEER-AI to finish typing!"); return; }
  editMode=!editMode;
  document.getElementById('editBtn').innerText=editMode?'✅ Done Editing':'✏️ Click to Edit: OFF';
  document.getElementById('editBtn').className=editMode?'bg-green-500 text-black px-4 py-1.5 rounded-full text-xs font-bold':'bg-yellow-400 text-black px-4 py-1.5 rounded-full text-xs font-bold';
  document.getElementById('editHint').classList.toggle('hidden',!editMode);
  document.getElementById('editBadge').classList.toggle('hidden',!editMode);
  if(editMode) enableEditInIframe(); else disableEditInIframe();
}
function enableEditInIframe(){
  try{
    const doc=document.getElementById('preview').contentDocument; if(!doc) return;
    doc.querySelectorAll('h1,h2,h3,p,b,span,div.card,li').forEach(el=>{ el.style.cursor='text'; el.style.outline='1px dashed #22c55e'; el.setAttribute('contenteditable','true'); });
    const style=doc.createElement('style'); style.id='edit-style'; style.innerHTML='[contenteditable="true"]:hover{outline:2px solid #22c55e !important}';
    if(!doc.getElementById('edit-style')) doc.head.appendChild(style);
    doc.body.addEventListener('input',syncFromIframe);
  }catch(e){}
}
function disableEditInIframe(){ try{ syncFromIframe(); const doc=document.getElementById('preview').contentDocument; if(!doc) return; doc.querySelectorAll('[contenteditable]').forEach(el=>{ el.removeAttribute('contenteditable'); el.style.outline=''; el.style.cursor=''; }); const s=doc.getElementById('edit-style'); if(s) s.remove(); }catch(e){} }
function syncFromIframe(){ try{ const doc=document.getElementById('preview').contentDocument; if(!doc) return; currentHTML=doc.documentElement.outerHTML.replace(/ contenteditable="true"/g,''); document.getElementById('codeView').innerText=currentHTML; }catch(e){} }
function updateUI(){ document.getElementById('creditsBadge').innerText=demoUser?`🪙 ${demoCredits} credits`:`🪙 3 credits`; document.getElementById('loginBtn').innerText=demoUser?`👤 ${demoUser.email} • Logout`:'Login'; renderProjects(); }
function demoLogin(){
  if(demoUser){ demoUser=null; localStorage.removeItem('seer_user'); addMsg("Logged out.",false); updateUI(); return; }
  demoUser={email:'demo@gmail.com'}; localStorage.setItem('seer_user',JSON.stringify(demoUser));
  if(!localStorage.getItem('seer_credits')){ demoCredits=3; localStorage.setItem('seer_credits','3'); } else demoCredits=parseInt(localStorage.getItem('seer_credits'));
  addMsg(`Welcome to SEER-AI + Gemini! You have ${demoCredits} free credits.`,false); updateUI();
}
function demoBuy(n){ demoCredits+=n; localStorage.setItem('seer_credits',String(demoCredits)); updateUI(); closePaywall(); addMsg(`Payment success! +${n} credits.`,false); }
function closePaywall(){ document.getElementById('paywall').classList.add('hidden'); }
function quick(t){ document.getElementById('prompt').value=t; generate(); }
function addMsg(t,me){ const d=document.createElement('div'); d.className=me?'bg-white text-black p-3 rounded-xl text-sm ml-4':'bg-zinc-900 p-3 rounded-xl text-sm mr-2'; d.innerText=t; document.getElementById('chat').appendChild(d); document.getElementById('chat').scrollTop=9999; return d; }
function addTypingBubble(){ const d=document.createElement('div'); d.id='typingBubble'; d.className='bg-zinc-900 p-3 rounded-xl text-sm mr-2 flex gap-1 items-center'; d.innerHTML='<span>SEER-AI (Gemini) is typing</span><span class="typing-dot">•</span><span class="typing-dot">•</span><span class="typing-dot">•</span>'; document.getElementById('chat').appendChild(d); document.getElementById('chat').scrollTop=9999; return d; }
function removeTypingBubble(){ const b=document.getElementById('typingBubble'); if(b) b.remove(); }
function setProgress(pct, step){ document.getElementById('aiProgressWrap').classList.remove('hidden'); document.getElementById('progressBar').style.width=pct+'%'; document.getElementById('aiPercent').innerText=pct+'%'; document.getElementById('aiStep').innerText=step; }
function buildFallbackHTML(req){
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>SEER-AI Demo</title><style>body{font-family:system-ui;text-align:center;padding:40px;background:#f4f4f5} .box{max-width:600px;margin:0 auto;background:#fff;padding:30px;border-radius:20px}</style></head><body><div class="box"><h1>👁 SEER-AI Demo</h1><p>Your request: <b>${req}</b></p><p>Add your Gemini API key in app.js to get real AI!</p><button onclick="alert('Add your Gemini key first!')">Try Me - I Work!</button></div><script>console.log('SEER-AI fallback loaded');</script></body></html>`;
}
async function callGemini(userPrompt, isEdit){
  if(!GEMINI_API_KEY || GEMINI_API_KEY === "PASTE_YOUR_GEMINI_API_KEY_HERE" || GEMINI_API_KEY === "PASTE_YOUR_NEW_API_KEY_HERE"){ throw new Error("NO_API_KEY"); }
  let fullPrompt = SYSTEM_PROMPT + "\n\nUSER REQUEST: " + userPrompt;
  if(isEdit && currentHTML){ fullPrompt += "\n\nCURRENT WEBSITE CODE TO EDIT:\n" + currentHTML.slice(0, 12000); }
  const res = await fetch(GEMINI_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": GEMINI_API_KEY
    },
    body: JSON.stringify({ contents: [{ parts: [{ text: fullPrompt }] }], generationConfig: { temperature: 0.7, maxOutputTokens: 8192 } })
  });
  const data = await res.json();
  if(data.error) throw new Error(data.error.message);
  let html = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
  html = html.replace(/```html/g, "").replace(/```/g, "").trim();
  const idx = html.indexOf("<!DOCTYPE");
  if(idx > 0) html = html.slice(idx);
  if(!html.includes("<html")) throw new Error("Gemini returned invalid HTML");
  return html;
}
function typeCodeLive(fullHTML, onDone){
  isGenerating=true;
  document.getElementById('genBtn').innerText='...';
  document.getElementById('genBtn').disabled=true;
  showTab('code');
  const codeEl=document.getElementById('codeView');
  codeEl.classList.add('cursor');
  let i=0; const chunk=25;
  const interval=setInterval(()=>{
    i+=chunk; if(i>=fullHTML.length) i=fullHTML.length;
    codeEl.innerText=fullHTML.slice(0,i);
    codeEl.scrollTop=codeEl.scrollHeight;
    const pct=Math.floor((i/fullHTML.length)*100);
    document.getElementById('codeLines').innerText="• "+pct+"% typing...";
    if(i>=fullHTML.length){
      clearInterval(interval); codeEl.classList.remove('cursor');
      document.getElementById('codeLines').innerText="• "+fullHTML.split('\n').length+" lines";
      document.getElementById('genBtn').innerText='→'; document.getElementById('genBtn').disabled=false; isGenerating=false; onDone();
    }
  }, 12);
}
async function generate(){
  if(isGenerating){ alert("SEER-AI is still typing..."); return; }
  const input=document.getElementById('prompt'); const val=input.value.trim(); if(!val) return;
  if(!demoUser){ addMsg("Please login first!",false); demoLogin(); return; }
  const p=val.toLowerCase();
  const isEdit=p.includes('dark')||p.includes('light')||p.includes('add cart')||p.includes('add payment')||p.includes('add buy')||p.includes('add booking')||p.includes('testimonial')||p.includes('make it');
  if(!isEdit && demoCredits<=0){ document.getElementById('paywall').classList.remove('hidden'); return; }
  addMsg(val,true); input.value=""; currentPrompt=val;
  if(editMode) toggleEditMode();
  if(!GEMINI_API_KEY || GEMINI_API_KEY === "PASTE_YOUR_GEMINI_API_KEY_HERE" || GEMINI_API_KEY === "PASTE_YOUR_NEW_API_KEY_HERE"){
    addMsg("⚠️ No Gemini API key yet! Add it in app.js. Showing demo for now.", false);
    const demoHTML = buildFallbackHTML(val);
    document.getElementById('preview').srcdoc=demoHTML;
    document.getElementById('codeView').innerText=demoHTML;
    currentHTML=demoHTML; currentTitle="Demo Website";
    showTab('preview');
    return;
  }
  if(!isEdit){ demoCredits=Math.max(0,demoCredits-1); localStorage.setItem('seer_credits',String(demoCredits)); updateUI(); }
  addTypingBubble();
  setProgress(10,'🧠 Gemini is reading your idea...');
  setTimeout(()=> setProgress(30,'📋 Gemini is planning design...'), 600);
  setTimeout(()=> setProgress(50,'✍️ Gemini is typing code...'), 1200);
  try{
    const html = await callGemini(val, isEdit);
    removeTypingBubble();
    setProgress(70,'✍️ Streaming code to you...');
    addMsg("Got it! Gemini is building your site... Watch it type in Code tab 👇",false);
    const titleMatch = html.match(/<title>(.*?)<\/title>/i);
    if(titleMatch) currentTitle = titleMatch[1].replace(" - SEER-AI","").slice(0,40);
    else currentTitle = val.slice(0,30);
    typeCodeLive(html, ()=>{
      currentHTML=html;
      document.getElementById('preview').srcdoc=currentHTML;
      document.getElementById('urlBar').innerText='seer-ai.app/preview • '+currentTitle;
      setProgress(100,'✅ Done! Preview ready');
      setTimeout(()=> document.getElementById('aiProgressWrap').classList.add('hidden'), 1000);
      addMsg("Done! 🎉 "+(isEdit ? 'Edit applied - FREE!' : 'Used 1 credit - '+demoCredits+' left.')+" Click 👁 Preview, ✏️ Edit, or 💾 Save!",false);
      document.getElementById('followUps').classList.remove('hidden');
      showTab('preview');
      if(window.innerWidth>768 && chatVisible) toggleChat();
      if(demoCredits===0 && !isEdit) setTimeout(()=>{ document.getElementById('paywall').classList.remove('hidden'); }, 1200);
    });
  }catch(e){
    removeTypingBubble();
    document.getElementById('aiProgressWrap').classList.add('hidden');
    addMsg("Gemini error: "+e.message+" - Try again or check your API key.", false);
  }
}
function saveCurrentProject(){
  if(editMode) toggleEditMode();
  if(!currentHTML){ alert("Generate first!"); return; }
  if(!demoUser){ demoLogin(); return; }
  const proj={id:Date.now(), title:currentTitle, prompt:currentPrompt, html:currentHTML, date:new Date().toLocaleString()};
  demoProjects.unshift(proj); localStorage.setItem('seer_projects',JSON.stringify(demoProjects));
  addMsg(`Saved "${currentTitle}" to Previous Jobs!`,false); renderProjects(); showTab('projects');
}
function renderProjects(){
  const el=document.getElementById('projectsList'); const empty=document.getElementById('emptyProjects');
  if(!demoProjects.length){ el.innerHTML=''; empty.style.display='block'; return; }
  empty.style.display='none';
  el.innerHTML=demoProjects.map((pr,idx)=>`<div class="bg-black p-3 rounded-xl"><div class="flex justify-between items-start gap-2"><div><b>#${demoProjects.length-idx} • ${pr.title}</b><br><span class="text-xs text-zinc-400">Prompt: ${pr.prompt}</span><br><span class="text-xs text-zinc-500">${pr.date}</span></div><span class="bg-violet-600 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0">JOB ${demoProjects.length-idx}</span></div><div class="flex gap-2 mt-2 flex-wrap"><button onclick="previewProject(${pr.id})" class="bg-violet-600 px-3 py-1.5 rounded-full text-xs font-bold">👁 Preview</button><button onclick="openProject(${pr.id})" class="bg-white text-black px-3 py-1.5 rounded-full text-xs font-bold">Open / Edit</button><button onclick="downloadProject(${pr.id})" class="bg-zinc-800 px-3 py-1.5 rounded-full text-xs">⬇ Download</button><button onclick="deleteProject(${pr.id})" class="bg-zinc-800 px-2 py-1.5 rounded-full text-xs">🗑 Delete</button></div></div>`).join('');
}
function previewProject(id){ const pr=demoProjects.find(x=>x.id===id); if(!pr) return; currentHTML=pr.html; currentTitle=pr.title; currentPrompt=pr.prompt; document.getElementById('preview').srcdoc=currentHTML; document.getElementById('codeView').innerText=currentHTML; document.getElementById('urlBar').innerText='seer-ai.app/preview • '+pr.title; showTab('preview'); addMsg(`👁 Previewing: "${pr.title}"`,false); }
function openProject(id){ previewProject(id); }
function downloadProject(id){ const pr=demoProjects.find(x=>x.id===id); if(!pr) return; const zip=new JSZip(); zip.file("index.html",pr.html); zip.file("README.txt","Made with SEER-AI + Gemini"); zip.generateAsync({type:"blob"}).then(blob=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=pr.title.replace(/ /g,'-')+".zip"; a.click(); }); }
function deleteProject(id){ demoProjects=demoProjects.filter(x=>x.id!==id); localStorage.setItem('seer_projects',JSON.stringify(demoProjects)); renderProjects(); }
function clearAllProjects(){ if(!confirm("Delete all?")) return; demoProjects=[]; localStorage.setItem('seer_projects','[]'); renderProjects(); }
function showMyProjects(){ renderProjects(); showTab('projects'); }
function showTab(t){ document.getElementById('previewContainer').style.display=t==='preview'?'flex':'none'; document.getElementById('codeView').classList.toggle('hidden',t!=='code'); document.getElementById('projectsView').classList.toggle('hidden',t!=='projects'); document.getElementById('paymentView').classList.toggle('hidden',t!=='payment'); ['preview','code','projects','payment'].forEach(k=>{ document.getElementById('btn-'+k).className=t===k?'bg-white text-black px-3 py-1 rounded-full text-xs font-bold':'bg-zinc-800 px-3 py-1 rounded-full text-xs'; }); }
async function downloadZip(){ if(editMode) toggleEditMode(); if(!currentHTML){ alert("Generate first!"); return; } const zip=new JSZip(); zip.file("index.html",currentHTML); zip.file("README.txt","Made with SEER-AI + Gemini"); const blob=await zip.generateAsync({type:"blob"}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download="seer-ai-website.zip"; a.click(); }
updateUI();
