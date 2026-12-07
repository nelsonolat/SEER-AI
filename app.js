// SEER-AI - Updated: No hard-coded key. Safe for GitHub.
// User pastes their own key in the website. Saved in localStorage only.

// ===== API KEY SYSTEM =====
function getApiKey(){
  return localStorage.getItem('seer_gemini_key') || "";
}
function openKeyModal(){
  document.getElementById('keyModal').classList.remove('hidden');
  const saved = getApiKey();
  if(saved) document.getElementById('keyInput').value = saved;
  document.getElementById('keyStatus').innerText = saved ? "✅ Key saved - you're unlocked!" : "No key yet - pay or paste your own free key";
}
function closeKeyModal(){ document.getElementById('keyModal').classList.add('hidden'); }
function saveUserKey(){
  const k = document.getElementById('keyInput').value.trim();
  if(!k || k.length < 20){
    document.getElementById('keyStatus').innerText = "⚠️ Paste a full key - starts with AQ.";
    return;
  }
  localStorage.setItem('seer_gemini_key', k);
  document.getElementById('keyStatus').innerText = "✅ Saved! Now try generating!";
  setTimeout(()=>{
    closeKeyModal();
    addMsg("🔑 API Key saved! You are unlocked. Now describe your website!", false);
  }, 800);
}

// ===== TABS =====
function showTab(tab){
  document.getElementById('view-builder').classList.toggle('hidden', tab !== 'builder');
  document.getElementById('view-payment').classList.toggle('hidden', tab !== 'payment');
  document.getElementById('tab-builder').className = tab==='builder' ? "bg-white text-black px-4 py-2 rounded-full text-xs font-bold" : "bg-zinc-800 px-4 py-2 rounded-full text-xs font-bold";
  document.getElementById('tab-payment').className = tab==='payment' ? "bg-white text-black px-4 py-2 rounded-full text-xs font-bold" : "bg-zinc-800 px-4 py-2 rounded-full text-xs font-bold";
  window.scrollTo(0,0);
}

// ===== CHAT =====
function addMsg(text, isUser){
  const box = document.getElementById('chatBox');
  const div = document.createElement('div');
  div.className = isUser ? "bg-violet-600 rounded-2xl p-3 ml-8" : "bg-zinc-800 rounded-2xl p-3 mr-8";
  div.innerText = text;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}
function quickPrompt(t){
  document.getElementById('promptInput').value = t;
  generate();
}

// ===== GEMINI CALL =====
async function callGemini(prompt){
  const GEMINI_API_KEY = getApiKey();
  if(!GEMINI_API_KEY) throw new Error("NO_API_KEY");

  const url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": GEMINI_API_KEY
    },
    body: JSON.stringify({
      contents: [{
        parts: [{
          text: `You are SEER-AI, an expert web developer. Build a complete single-file HTML website for: ${prompt}. Return ONLY full HTML code, no markdown, no explanation. Use Tailwind CDN, modern design, working JavaScript.`
        }]
      }]
    })
  });
  const data = await res.json();
  if(!res.ok){
    if(res.status === 400 || res.status === 401) throw new Error("API key not valid. Please pass a valid API key. - Check your key or paste a new one.");
    if(res.status === 429) throw new Error("Quota exceeded - free limit reached. Try again later or use a new key.");
    throw new Error(data.error?.message || "Gemini error");
  }
  let code = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
  code = code.replace(/```html/g,"").replace(/```/g,"").trim();
  return code;
}

let lastCode = "";

// ===== GENERATE =====
async function generate(){
  const input = document.getElementById('promptInput');
  const prompt = input.value.trim();
  if(!prompt) return;

  if(!getApiKey()){
    addMsg("🔑 Please add your API Key first - click 🔑 API Key button above, or pay to get one from us.", false);
    openKeyModal();
    return;
  }

  addMsg(prompt, true);
  input.value = "";
  const btn = document.getElementById('genBtn');
  btn.innerText = "Building...";
  btn.disabled = true;
  addMsg("✨ Building your website... please wait...", false);

  try{
    const code = await callGemini(prompt);
    lastCode = code;
    document.getElementById('previewFrame').srcdoc = code;
    addMsg("✅ Done! See Live Preview below. Click Download to save it.", false);
  } catch(e){
    console.error(e);
    if(e.message.includes("NO_API_KEY")){
      addMsg("🔑 No API Key found. Please paste your key.", false);
      openKeyModal();
    } else {
      addMsg("❌ " + e.message, false);
    }
  }
  btn.innerText = "Send →";
  btn.disabled = false;
}

// ===== DOWNLOAD =====
function downloadSite(){
  if(!lastCode){ alert("Build something first!"); return; }
  const blob = new Blob([lastCode], {type: "text/html"});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = "seer-ai-website.html";
  a.click();
}

// ===== START =====
window.onload = ()=>{
  addMsg("👋 Welcome to SEER-AI! Describe what you want to build. First, click 🔑 API Key to unlock.", false);
  if(!getApiKey()){
    setTimeout(openKeyModal, 800);
  }
};
