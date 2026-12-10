// Ibadah — frontend (vanilla). SWR: tampil dari cache lokal seketika, segarkan di latar.
const $=s=>document.querySelector(s),LS=localStorage,J=k=>{try{return JSON.parse(LS.getItem(k))}catch(e){return null}};
let S={tab:'home',d:J('boot'),tok:LS.getItem('tok'),cid:LS.getItem('cid'),mode:'login',msg:''};
const inflight={};
async function api(action,data){const k=action+JSON.stringify(data||{});if(/^boot/.test(action)&&inflight[k])return inflight[k];
  const p=fetch(GAS_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({action,token:S.tok},data))}).then(r=>r.json())
    .catch(()=>({success:false,message:'Tidak ada koneksi. Coba lagi.'}));
  if(action==='boot'){inflight[k]=p;p.finally(()=>delete inflight[k])}return p}
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const P5=[['subuh','Subuh','🌙'],['dzuhur','Dzuhur','☀️'],['ashar','Ashar','🌤'],['maghrib','Maghrib','🌇'],['isya','Isya','🌌']];
const mins=t=>{const[a,b]=String(t).split(':');return +a*60+ +b};
function nowMin(){const tz=S.d?.user?.tz||'Asia/Jakarta',p=new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(new Date()).split(':');return+p[0]*3600+ +p[1]*60+ +p[2]}
function nextPrayer(){const j=S.d?.jadwal;if(!j)return null;const n=nowMin();
  for(const[k,l]of P5)if(mins(j[k])*60>n)return{k,l,t:j[k],s:mins(j[k])*60-n};
  return{k:'subuh',l:'Subuh',t:j.subuh,s:86400-n+mins(j.subuh)*60,besok:1}}
const BH=['Muharram','Safar','Rabiul Awal','Rabiul Akhir','Jumadil Awal','Jumadil Akhir','Rajab','Syakban','Ramadhan','Syawal','Zulkaidah','Zulhijah'];
function hijri(t){const[y,m,d]=String(t).split('-').map(Number);return BH[m-1]?d+' '+BH[m-1]+' '+y+' H':t}
const hms=s=>[s/3600|0,(s/60|0)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':');
function save(d){S.d=d;LS.setItem('boot',JSON.stringify(d))}
async function refresh(){const r=await api('boot');
  if(r.code==='SESI'){logout();S.msg=r.message;return render()}
  if(r.success){save(r);render()}}
function logout(){LS.removeItem('tok');LS.removeItem('boot');S.tok=null;S.d=null}
function render(){const a=$('#app'),nv=$('#nav');
  if(!S.tok){nv.innerHTML='';return a.innerHTML=loginView()}
  if(!S.d){a.innerHTML='<p class="tgl">Memuat…</p>';nv.innerHTML='';return}
  a.innerHTML=S.tab==='home'?homeView():ibadahView();
  nv.innerHTML=`<div class="nav">${[['home','🏠','Beranda'],['ibadah','🕌','Ibadah'],['out','🚪','Keluar']].map(([k,i,l])=>`<a href="#${k}" class="${S.tab===k?'on':''}"><b>${i}</b>${l}</a>`).join('')}</div>`;tick()}
function loginView(){const d=S.mode==='daftar';return`<div class="lg"><h1>Ibadah</h1><p>Pengingat waktu mustajab &amp; pencatatan ibadah</p>
  ${d?'<input id="nm" placeholder="Nama lengkap" autocomplete="name">':''}<div id="gbtn" style="display:flex;justify-content:center"></div>
  <div class="msg">${esc(S.msg)}</div><button class="lk" onclick="S.mode='${d?'login':'daftar'}';S.msg='';render();gsi()">${d?'Sudah terdaftar? Masuk':'Belum terdaftar? Daftar di sini'}</button></div>`}
function homeView(){const d=S.d,j=d.jadwal,u=d.user,np=nextPrayer(),n=nowMin()/60|0,done=d.ibadah.filter(i=>i.selesai).length;
  const row=j?P5.map(([k,l,i])=>{const m=mins(j[k]),on=np&&np.k===k&&!np.besok;return`<div class="${on?'on':''} ${m*60<nowMin()?'pst':''}">${i}<b>${l}</b>${j[k]}</div>`}).join(''):'';
  return`<div class="hd"><div class="av">${esc(u.nama[0]||'?').toUpperCase()}</div><div><b>${esc(u.nama)}</b><small>📍 ${esc(u.kota)}</small></div></div>
  <div class="tgl"><b>${esc(d.hari)}, ${esc(d.tanggal)}</b>${j?` · ${esc(hijri(j.tanggal_hijriyah))}`:''}</div>
  ${np?`<div class="nx"><div class="n">Salat berikutnya · ${np.l}</div><div class="t">${np.t}</div><div class="c" id="cd">${np.l} dalam ${hms(np.s)}</div></div>`:'<div class="card">Jadwal belum tersedia. Admin perlu menjalankan sinkronisasi.</div>'}
  <div class="pl">${row}</div>${j?`<div class="tgl">Imsak <b>${j.imsak}</b> · Terbit <b>${j.terbit}</b></div>`:''}
  ${(d.hb||[]).length?'<div class="tgl" style="margin-top:14px"><b>Hari besar mendatang</b></div>'+d.hb.map((h,x)=>`<div class="card" style="cursor:pointer" onclick="hbInfo(${x})"><div class="i"><b>${esc(h.nama)}</b><br><small>${esc(h.label)} · ${esc(h.tgl)}${h.est?' (perkiraan)':''} · ketuk untuk detail</small></div><span class="bd">${h.hari===0?'Hari ini':h.hari+' hari lagi'}</span></div>`).join(''):''}
  <div class="card"><div class="i"><b>Ibadah hari ini</b><br><small>${done} dari ${d.ibadah.length} selesai</small></div><button class="lk" onclick="go('ibadah')">Buka ›</button></div>`}
function ibadahView(){return`<h2 style="margin:6px 0 14px">Ibadah Hari Ini</h2>`+S.d.ibadah.map((i,x)=>`<div class="card"><div class="i"><b>${esc(i.nama)}</b><br><span class="bd ${esc(i.kategori)}">${esc(i.kategori)}</span><br>
  <button class="lk" onclick="asbab(${x})">Lihat Asbab</button></div><button class="ck ${i.selesai?'on':''}" onclick="toggle(${x})" aria-label="Centang">✓</button></div>`).join('')}
function toggle(x){const i=S.d.ibadah[x];i.selesai=!i.selesai;save(S.d);render();            // optimistik
  api('toggle',{id:i.id,selesai:i.selesai}).then(r=>{if(!r.success){i.selesai=!i.selesai;save(S.d);render();alert(r.message)}})}
function asbab(x){const i=S.d.ibadah[x],h=document.createElement('div');h.className='sh';h.onclick=e=>e.target===h&&h.remove();
  h.innerHTML=`<div><h3>${esc(i.nama)}</h3><p class="ar">${esc(i.ayat||'')}</p><p>${esc(i.hadis||'')}</p><p class="tgl">Rujukan: ${esc(i.rujukan||'-')}</p></div>`;document.body.appendChild(h)}
const HK={wajib:'Wajib',sunah:'Sunah',puasa:'Puasa sunah'};
function hbInfo(x){const h=S.d.hb[x],e=document.createElement('div');e.className='sh';e.onclick=v=>v.target===e&&e.remove();
  e.innerHTML=`<div><h3>${esc(h.nama)}</h3><p class="tgl">${esc(h.label)} · ${esc(h.tgl)}</p><p>${esc(h.catatan)}</p>
  ${h.ibadah.length?'<b>Ibadah terkait</b>'+h.ibadah.map(i=>`<div style="margin:10px 0"><span class="bd ${esc(i.kat)}">${esc(HK[i.kat]||i.kat)}</span> <b>${esc(i.nama)}</b>${i.h?`<br><small>${esc(i.h)}</small>`:''}${i.r?`<br><small class="tgl">Rujukan: ${esc(i.r)}</small>`:''}</div>`).join(''):''}
  <p class="tgl">Ringkasan umum; hukum rinci dapat berbeda antarmazhab. Konsultasikan dengan ulama atau ustaz.</p></div>`;document.body.appendChild(e)}
function go(t){location.hash=t}
addEventListener('hashchange',()=>{const t=location.hash.slice(1)||'home';if(t==='out'){logout();S.tab='home';return render()}S.tab=t;render()});
function tick(){const el=$('#cd');if(!el)return;const np=nextPrayer();if(np)el.textContent=np.l+' dalam '+hms(np.s)}
setInterval(()=>document.visibilityState==='visible'&&tick(),1000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S.tok)refresh()});
// ---- Login Google ----
async function auth(resp){const r=await api(S.mode==='daftar'?'register':'login',{idToken:resp.credential,nama:($('#nm')||{}).value});
  if(!r.success){S.msg=r.message;if(r.code==='BELUM')S.mode='daftar';render();return gsi()}
  S.tok=r.token;LS.setItem('tok',r.token);S.msg='';render();refresh()}
function gsi(){if(!S.cid||!window.google||!$('#gbtn'))return setTimeout(gsi,200);
  google.accounts.id.initialize({client_id:S.cid,callback:auth});google.accounts.id.renderButton($('#gbtn'),{theme:'filled_green_pill',size:'large',text:S.mode==='daftar'?'signup_with':'signin_with'})}
(async()=>{render();
  if(!S.cid){const c=await fetch(GAS_URL+'?action=config').then(r=>r.json()).catch(()=>({}));S.cid=c.clientId;if(S.cid)LS.setItem('cid',S.cid)}
  S.tab=location.hash.slice(1)==='ibadah'?'ibadah':'home';
  if(S.tok){render();refresh()}else gsi()})();
if('serviceWorker'in navigator&&0)navigator.serviceWorker.register('sw.js');