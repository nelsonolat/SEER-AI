// SEER-AI - app.js v4 - Interactive Chat + Edit Mode
// ✅ No hard-coded key - Safe for GitHub
// ✅ Auto-fallback if model busy
// ✅ Remembers last build, so you can reply to edit it

function getApiKey(){ return localStorage.getItem('seer_gemini_key') || ""; }
function openKeyModal(){
  document.getElementById('keyModal').classList.remove('hidden');
  const saved = getApiKey();
  if(saved) document.getElementById('keyInput').value = saved;
  document.getElementById('keyStatus').innerText = saved ? "✅ Key saved - you're unlocked!" : "No key yet - pay or paste your own free key";
}
function closeKeyModal(){ document.getElementById('keyModal').classList.add('hidden'); }
function saveUserKey(){
  const k = document.getElementById('keyInput').value.trim();
  if(!k || k.length < 20){ document.getElementById('keyStatus').innerText = "⚠️ Paste a full key - starts with AQ."; return; }
  localStorage.setItem('seer_gemini_key', k);
  document.getElementById('keyStatus').innerText = "✅ Saved! Now try generating!";
  setTimeout(()=>{ closeKeyModal(); addMsg("🔑 API Key saved! You are unlocked. Now describe your website!", false); }, 800);
}
function removeKey(){
  localStorage.removeItem('seer_gemini_key');
  document.getElementById('keyInput').value = "";
  document.getElementById('keyStatus').innerText = "Key removed.";
}

function showTab(tab){
  document.getElementById('view-builder').classList.toggle('hidden', tab !== 'builder');
  document.getElementById('view-payment').classList.toggle('hidden', tab !== 'payment');
  document.getElementById('tab-builder').className = tab==='builder' ? "bg-white text-black px-4 py-2 rounded-full text-xs font-bold" : "bg-zinc-800 px-4 py-2 rounded-full text-xs font-bold";
  document.getElementById('tab-payment').className = tab==='payment' ? "bg-white text-black px-4 py-2 rounded-full text-xs font-bold" : "bg-zinc-800 px-4 py-2 rounded-full text-xs font-bold";
  window.scrollTo(0,0);
}

// ===== CHAT STATE =====
let lastCode = "";
let chatHistory = []; // keeps conversation so AI can edit
let typingId = null;

function addMsg(text, isUser){
  const box = document.getElementById('chatBox');
  const div = document.createElement('div');
  div.className = isUser ? "bg-violet-600 rounded-2xl p-3 ml-8" : "bg-zinc-800 rounded-2xl p-3 mr-8";
  div.innerText = text;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
  return div;
}
function showTyping(){
  const box = document.getElementById('chatBox');
  const div = document.createElement('div');
  div.id = "typingBubble";
  div.className = "bg-zinc-800 rounded-2xl p-3 mr-8 typing";
  div.innerHTML = `<span class="flex gap-1"><span>●</span><span>●</span><span>●</span></span> <span class="text-xs text-zinc-400">SEER is thinking...</span>`;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}
function hideTyping(){
  const t = document.getElementById('typingBubble');
  if(t) t.remove();
}

function quickPrompt(t){
  document.getElementById('promptInput').value = t;
  generate();
}
function newProject(){
  lastCode = "";
  chatHistory = [];
  document.getElementById('previewFrame').srcdoc = "";
  addMsg("🆕 New project started! What do you want to build now?", false);
}

// ===== BUILDING STEPS ANIMATION =====
function showBuildStatus(){
  document.getElementById('buildStatus').classList.remove('hidden');
  const steps = ['step1','step2','step3','step4'];
  const texts = [
    "Understanding your idea...",
    "Designing layout...",
    "Writing code...",
    "Creating preview..."
  ];
  steps.forEach((id,i)=>{
    document.getElementById(id).innerText = "⏳ " + texts[i];
    document.getElementById(id).className = "";
  });
  // Animate step by step
  steps.forEach((id,i)=>{
    setTimeout(()=>{
      document.getElementById(id).innerText = "✅ " + texts[i];
      document.getElementById(id).className = "step-done";
    }, (i+1)*900);
  });
}
function hideBuildStatus(){
  setTimeout(()=>{ document.getElementById('buildStatus').classList.add('hidden'); }, 800);
}

// ===== GEMINI CALL - WITH MEMORY + FALLBACK =====
async function callGemini(prompt, isEdit){
  const GEMINI_API_KEY = getApiKey();
  if(!GEMINI_API_KEY) throw new Error("NO_API_KEY");

  const MODELS = ["gemini-3.5-flash-lite","gemini-2.5-flash-lite","gemini-2.5-flash"];

  let systemText = "";
  if(isEdit && lastCode){
    // EDIT MODE: AI edits the existing code
    systemText = `You are SEER-AI, expert web developer. The user already has a website. Your job is to MODIFY it based on their new request.

PREVIOUS WEBSITE CODE:
${lastCode.slice(0, 15000)}

USER WANTS TO CHANGE:
"${prompt}"

PREVIOUS CONVERSATION:
${chatHistory.slice(-6).join("\n")}

Rules:
- Return ONLY the FULL updated HTML code, no markdown, no explanation
- Keep everything that was working, only change what user asked
- If user says "make it dark mode", change colors to dark, keep all features
- If user says "add search", add it without breaking other features
- Use Tailwind CDN, modern design, working JavaScript`;
  } else {
    // NEW BUILD MODE
    systemText = `You are SEER-AI, expert web developer. Build a complete single-file HTML website for: ${prompt}. Return ONLY full HTML code, no markdown, no explanation. Use Tailwind CDN, modern design, working JavaScript.`;
  }

  let lastError = "";
  for(const model of MODELS){
    for(let attempt=0; attempt<2; attempt++){
      try{
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_API_KEY },
          body: JSON.stringify({ contents: [{ parts: [{ text: systemText }] }] })
        });
        const data = await res.json();
        if(res.ok){
          let code = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
          code = code.replace(/```html/g,"").replace(/```/g,"").trim();
          return code;
        }
        if(res.status === 503){ lastError = "Model busy"; break; }
        if(res.status === 400 || res.status === 401) throw new Error("API key not valid. Please pass a valid API key.");
        if(res.status === 429){ lastError = "Quota exceeded"; await new Promise(r=>setTimeout(r,2000)); continue; }
        throw new Error(data.error?.message || "Gemini error");
      } catch(e){
        lastError = e.message;
        if(e.message.includes("API key not valid")) throw e;
        await new Promise(r=>setTimeout(r,1500));
      }
    }
  }
  throw new Error("All models are busy right now (high demand). Please try again in 1-2 minutes.");
}

// ===== GENERATE - INTERACTIVE =====
async function generate(){
  const input = document.getElementById('promptInput');
  const prompt = input.value.trim();
  if(!prompt) return;

  if(!getApiKey()){
    addMsg("🔑 Please add your API Key first - click 🔑 API Key button above.", false);
    openKeyModal();
    return;
  }

  const isEdit = lastCode !== ""; // If we already built something, this is an edit

  addMsg(prompt, true);
  chatHistory.push("User: " + prompt);
  input.value = "";

  const btn = document.getElementById('genBtn');
  btn.innerText = "Building...";
  btn.disabled = true;

  // Show interactive building UI
  showTyping();
  showBuildStatus();
  const statusMsg = addMsg(isEdit ? "✏️ Got it! Editing your site: '" + prompt + "'..." : "✨ Got it! Building: '" + prompt + "'...", false);

  try{
    const code = await callGemini(prompt, isEdit);
    lastCode = code;
    chatHistory.push("AI: Built/edited website successfully");
    document.getElementById('previewFrame').srcdoc = code;
    hideTyping();
    hideBuildStatus();
    statusMsg.innerText = isEdit ? "✅ Updated! I changed your site. Check preview below — reply again to change more." : "✅ Done! Your website is ready below. Reply to change it — e.g. 'Make it dark mode' or 'Add search'";
  } catch(e){
    hideTyping();
    hideBuildStatus();
    console.error(e);
    if(e.message.includes("NO_API_KEY")){ addMsg("🔑 No API Key found.", false); openKeyModal(); }
    else addMsg("❌ " + e.message, false);
  }
  btn.innerText = "Send →";
  btn.disabled = false;
}

function downloadSite(){
  if(!lastCode){ alert("Build something first!"); return; }
  const blob = new Blob([lastCode], {type: "text/html"});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = "seer-ai-website.html";
  a.click();
}

window.onload = ()=>{
  addMsg("👋 Welcome to SEER-AI! What do you want to build? After I build it, just reply to edit it — like 'Make it dark mode' or 'Add a delete button'.", false);
  if(!getApiKey()) setTimeout(openKeyModal, 800);
  // Enter key to send
  document.getElementById('promptInput').addEventListener('keydown', (e)=>{ if(e.key==='Enter') generate(); });
};
