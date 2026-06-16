const s={scan:null,keywords:[],article:null,analytics:null};
const $=id=>document.getElementById(id);
const fields={apiBase:$("apiBase"),apiKey:$("apiKey"),scanEp:$("scanEp"),keywordEp:$("keywordEp"),articleEp:$("articleEp"),analyticsEp:$("analyticsEp"),publishEp:$("publishEp")};

document.addEventListener("DOMContentLoaded",()=>{load();nav();actions();});

function nav(){document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>openPanel(b.dataset.panel));}
function openPanel(name){document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.panel===name));document.querySelectorAll(".panel").forEach(p=>p.classList.toggle("active",p.id===`panel-${name}`));}
function actions(){$("saveBtn").onclick=save;$("runBtn").onclick=run;$("articleBtn").onclick=manualArticle;$("publishBtn").onclick=publishArticle;}

function connections(){return{apiBase:fields.apiBase.value.trim().replace(/\/$/,""),apiKey:fields.apiKey.value.trim(),scanEp:path(fields.scanEp.value),keywordEp:path(fields.keywordEp.value),articleEp:path(fields.articleEp.value),analyticsEp:path(fields.analyticsEp.value),publishEp:path(fields.publishEp.value)}}
function path(v){v=(v||"").trim();return v.startsWith("/")?v:`/${v}`}

function save(){localStorage.setItem("openranker_connections",JSON.stringify(connections()));notice("Connections saved locally in this browser.","success")}
function load(){let raw=localStorage.getItem("openranker_connections");if(!raw){fields.apiBase.value="https://seo-api-platform.tupyup71.workers.dev";return}try{let c=JSON.parse(raw);Object.keys(fields).forEach(k=>{if(c[k])fields[k].value=c[k]})}catch{}}

async function run(){
  const url=$("targetUrl").value.trim();
  if(!url)return notice("Enter a website URL first.","error");
  try{
    notice("Running live workflow...","success");
    s.scan=await post("scanEp",{url}); renderScan(s.scan);
    s.keywords=await post("keywordEp",{url,text:s.scan.text||s.scan.summary||""}); renderKeywords(s.keywords);
    s.article=await post("articleEp",{url,keyword:firstKeyword()||"seo content strategy"}); renderArticle(s.article);
    try{s.analytics=await get("analyticsEp"); renderAnalytics(s.analytics)}catch(e){renderAnalytics(null)}
    notice("Live workflow completed.","success");
  }catch(e){notice(`${e.status||"Error"} — ${e.message}`,"error")}
}

async function manualArticle(){
  try{let keyword=$("manualKeyword").value.trim()||firstKeyword()||"seo content strategy";let a=await post("articleEp",{url:$("targetUrl").value.trim(),keyword});renderArticle(a);notice("Draft generated.","success")}catch(e){notice(`${e.status||"Error"} — ${e.message}`,"error")}
}

async function publishArticle(){
  try{
    let r=await post("publishEp",{platform:$("platform").value,title:$("pubTitle").value.trim(),content:$("pubContent").value.trim(),status:"draft"});
    $("publishResult").textContent=JSON.stringify(r,null,2);notice("Publish request completed.","success");
  }catch(e){$("publishResult").textContent=`${e.status||"Error"} — ${e.message}`;notice(`${e.status||"Error"} — ${e.message}`,"error")}
}

async function post(k,payload){return req(k,{method:"POST",body:JSON.stringify(payload)})}
async function get(k){return req(k,{method:"GET"})}
async function req(k,opt){
  const c=connections(); if(!c.apiBase)throw err("Missing API base URL.",400); if(!c.apiKey)throw err("Missing Bearer token / API key.",401);
  const res=await fetch(c.apiBase+c[k],{...opt,headers:{"Content-Type":"application/json","Authorization":`Bearer ${c.apiKey}`,...(opt.headers||{})}});
  let txt=await res.text(), data; try{data=txt?JSON.parse(txt):{}}catch{data={raw:txt}}
  if(!res.ok)throw err(data.error||data.message||JSON.stringify(data),res.status);
  return data;
}
function err(m,s){let e=new Error(m);e.status=s;return e}

function renderScan(d){
  let pages=d.pages||d.data?.pages||[], issues=d.issues||d.data?.issues||[];
  $("siteTitle").textContent=d.siteTitle||d.title||d.data?.title||"Live scan completed";
  $("pageCount").textContent=pages.length||1; $("issueCount").textContent=issues.length||0;
  $("summary").textContent=d.summary||d.data?.summary||d.description||"Real crawl returned successfully.";
  $("score").textContent=Math.max(0,Math.min(100,90-(issues.length*8)));
}
function renderKeywords(d){
  let list=Array.isArray(d)?d:(d.keywords||d.data?.keywords||[]);
  s.keywords=list;$("keywordCount").textContent=list.length;
  $("keywords").innerHTML=list.length?list.map(i=>`<div class="keywordRow"><strong>${esc(i.keyword||i.query||i)}</strong><span>${esc(i.intent||"Info")}</span><span>Vol: ${esc(i.volume??i.count??"—")}</span><button onclick="useKeyword('${attr(i.keyword||i.query||i)}')">Use</button></div>`).join(""):`<div class="empty">No keywords returned.</div>`;
}
function renderArticle(d){
  let a=d.article||d.data?.article||d, title=a.title||d.title||"Generated draft", content=a.content||a.article||d.content||"";
  $("draft").value=strip(content);$("pubTitle").value=title;$("pubContent").value=content;
  $("calendar").innerHTML=`<div class="keywordRow"><strong>${esc(title)}</strong><span>Draft</span><span>Ready</span><button onclick="openPanel('publish')">Publish</button></div>`;
}
function renderAnalytics(d){$("clicks").textContent=d?.clicks??0;$("impressions").textContent=d?.impressions??0;$("ctr").textContent=d?.ctr??0;$("position").textContent=d?.averagePosition??d?.average_position??0}
function useKeyword(k){$("manualKeyword").value=k;openPanel("editor")}
function firstKeyword(){let f=s.keywords[0];return f&&(f.keyword||f.query||String(f))}
function notice(m,t="success"){$("notice").textContent=m;$("notice").className=`notice show ${t}`}
function esc(v){return String(v).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;")}
function attr(v){return String(v).replaceAll("\\","\\\\").replaceAll("'","\\'").replaceAll('"',"&quot;")}
function strip(v){return String(v).replace(/<[^>]+>/g,"")}
