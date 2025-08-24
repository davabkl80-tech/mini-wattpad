const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));

const Data = {
  key: 'mini-wattpad:v1',
  load(){
    const raw = localStorage.getItem(this.key);
    if(!raw){
      const demo = this._seed();
      localStorage.setItem(this.key, JSON.stringify(demo));
      return demo;
    }
    try{ return JSON.parse(raw); }catch{ return this._seed(); }
  },
  save(db){ localStorage.setItem(this.key, JSON.stringify(db)); UI.toast('Tersimpan'); },
  _seed(){ return { me:{id:crypto.randomUUID(),name:'Penulis Baru',theme:'light',font:18}, novels:{}, likes:{} }; },
  exportJSON(){ 
    const blob = new Blob([JSON.stringify(DB,null,2)],{type:'application/json'});
    const a = document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='mini-wattpad.json'; a.click();
  }
};

let DB = Data.load();

const UI = {
  hello(){ $('#helloUser').textContent = DB.me.name||'Tamu'; },

  mount(){ this.hello(); this.showHome(); this.applyTheme(DB.me.theme); this.applyFont(DB.me.font); },

  showHome(){
    const el = $('#home');
    const list = Object.values(DB.novels);
    if(list.length===0){ el.innerHTML=`<div class="empty">Belum ada novel. Klik <b>Tulis Novel</b> untuk mulai!</div>`; return; }
    const cards = list.sort((a,b)=>b.updated-a.updated).map(n=>this.novelCard(n)).join('');
    el.innerHTML=`<section class="row" style="justify-content:space-between;align-items:center;margin-bottom:12px">
        <h2 style="margin:0">Koleksi Novel</h2>
        <div class="row">
          <button class="btn" onclick="UI.editProfile()">Profil</button>
          <button class="btn brand" onclick="UI.openCreate()">+ Novel</button>
        </div>
      </section>
      <div class="grid">${cards}</div>`;
  },

  novelCard(n){
    const tags = (n.tags||[]).map(t=>`<span class="chip">#${t}</span>`).join(' ');
    const by = n.author||DB.me.name||'Anon';
    const like = DB.likes[n.id] ? '❤️' : '🤍';
    return `<article class="card">
      <img class="cover" src="${n.cover||'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=600&auto=format&fit=crop'}" alt="cover">
      <div class="pad">
        <h3 style="margin:0 0 6px">${n.title}</h3>
        <p>${n.desc||''}</p>
        <div class="row">${tags}</div>
        <div class="space"></div>
        <div class="row" style="justify-content:space-between">
          <span class="muted">oleh ${by}</span>
          <span class="row">
            <button class="btn" onclick='UI.read("${n.id}")'>Baca</button>
            <button class="btn" onclick='UI.manage("${n.id}")'>Kelola</button>
            <button class="btn" onclick='UI.toggleLike("${n.id}")'>${like}</button>
          </span>
        </div>
      </div>
    </article>`;
  },

  toggleLike(id){ DB.likes[id]=!DB.likes[id]; Data.save(DB); this.showHome(); },

  openCreate(editId){
    const dlg = $('#novelDlg');
    $('#novelFormTitle').textContent = editId?'Edit Novel':'Buat Novel';
    dlg.returnValue=''; dlg.showModal();
    const n = editId? DB.novels[editId] : {title:'',desc:'',cover:'',tags:[]};
    $('#fTitle').value=n.title; $('#fDesc').value=n.desc; $('#fCover').value=n.cover; $('#fTags').value=(n.tags||[]).join(',');

    $('#saveNovelBtn').onclick=()=>{
      const title=$('#fTitle').value.trim(); if(!title) return;
      const obj={ id: editId||crypto.randomUUID(), title, desc:$('#fDesc').value.trim(), cover:$('#fCover').value.trim(), tags:$('#fTags').value.split(',').map(s=>s.trim()).filter(Boolean), author:DB.me.name||'Anon', chapters:editId?DB.novels[editId].chapters:[], comments:editId?DB.novels[editId].comments:[], created:editId?DB.novels[editId].created:Date.now(), updated:Date.now() };
      DB.novels[obj.id]=obj; Data.save(DB); dlg.close(); this.showHome();
    };
  },

  manage(id){
    const n = DB.novels[id];
    const el = $('#home');
    const chList = n.chapters.map((c,i)=>`<li class="row" style="justify-content:space-between;align-items:center;border-bottom:1px solid var(--line);padding:8px 0">
      <div>
        <b>${i+1}. ${c.title}</b>
        <div class="muted" style="font-size:13px">${new Date(c.date).toLocaleString()}</div>
      </div>
      <span class="row">
        <button class="btn" onclick='UI.read("${id}", ${i})'>Baca</button>
        <button class="btn" onclick='UI.editChapter("${id}", ${i})'>Edit</button>
        <button class="btn" onclick='UI.deleteChapter("${id}", ${i})'>Hapus</button>
      </span>
    </li>`).join('');
    el.innerHTML=`<section class="row" style="justify-content:space-between;align-items:center;margin-bottom:12px">
      <span class="row"><button class="btn" onclick="UI.showHome()">← Kembali</button><h2 style="margin:0">Kelola: ${n.title}</h2></span>
      <div class="row">
        <button class="btn" onclick='UI.openCreate("${id}")'>Edit Info</button>
        <button class="btn brand" onclick='UI.editChapter("${id}")'>+ Bab</button>
        <button class="btn" onclick='UI.deleteNovel("${id}")'>Hapus Novel</button>
      </div>
    </section>
    <ul style="list-style:none;padding:0;margin:0">${chList||'<div class="empty">Belum ada bab.</div>'}</ul>`;
  },

  editChapter(novelId, idx){
    const dlg=$('#chapterDlg'); const isEdit=Number.isInteger(idx);
    $('#chFormTitle').textContent=isEdit?'Edit Bab':'Tambah Bab';
    const c=isEdit? DB.novels[novelId].chapters[idx]:{title:'',body:''};
    $('#cTitle').value=c.title; $('#cBody').value=c.body; dlg.showModal();

    let timer;
    const draftKey=`draft:${novelId}:${idx ?? 'new'}`;
    $('#cBody').oninput=()=>{ clearTimeout(timer); timer=setTimeout(()=>{ localStorage.setItem(draftKey,JSON.stringify({title:$('#cTitle').value,body:$('#cBody').value})); $('#autoSaveMsg').textContent='Draft otomatis disimpan'; },500); };
    const draft=localStorage.getItem(draftKey);
    if(draft&&!isEdit){ try{ const d=JSON.parse(draft); $('#cTitle').value=d.title; $('#cBody').value=d.body; $('#autoSaveMsg').textContent='Draft dipulihkan'; }catch{} }

    $('#saveChapterBtn').onclick=()=>{
      const t=$('#cTitle').value.trim(); const b=$('#cBody').value.trim(); if(!t||!b) return;
      const ch={title:t, body:b, date:Date.now()};
      if(isEdit){ DB.novels[novelId].chapters[idx]={...DB.novels[novelId].chapters[idx], ...ch}; }
      else{ DB.novels[novelId].chapters.push(ch); }
      DB.novels[novelId].updated=Date.now(); Data.save(DB); localStorage.removeItem(draftKey); dlg.close(); UI.manage(novelId);
    };
  },

  deleteChapter(novelId, idx){ if(confirm('Hapus bab ini?')){ DB.novels[novelId].chapters.splice(idx,1); Data.save(DB); this.manage(novelId); } },
  deleteNovel(id){ if(confirm('Hapus novel ini?')){ delete DB.novels[id]; Data.save(DB); this.showHome(); } },

  read(id,chIdx=0){
    const n=DB.novels[id]; if(!n) return;
    const ch=n.chapters[chIdx];
    const shell=$('#home');
    const opts=`<div class="controls">
      <div class="seg">
        <button class="btn" onclick="UI.showHome()">← Beranda</button>
        <button class="btn" onclick="UI.manage('${id}')">Kelola</button>
      </div>
      <div class="seg">
        <button class="btn" onclick="UI.applyTheme('light')">Light</button>
        <button class="btn" onclick="UI.applyTheme('sepia')">Sepia</button>
        <button class="btn" onclick="UI.applyTheme('dark')">Dark</button>
        <button class="btn" onclick="UI.applyFont(DB.me.font-1)">A-</button>
        <button class="btn" onclick="UI.applyFont(DB.me.font+1)">A+</button>
      </div>
    </div>`;
    const list=n.chapters.map((c,i)=>`<option value="${i}" ${i===chIdx?'selected':''}>${i+1}. ${c.title}</option>`).join('');
    shell.innerHTML=`<div class="reader">
      <h2 class="title">${n.title}</h2>
      <p class="by">oleh ${n.author||'Anon'} · ${n.tags.map(t=>'#'+t).join(' ')}</p>
      ${opts}
      <div class="row" style="justify-content:space-between;margin:8px 0">
        <button class="btn" ${chIdx<=0?'disabled':''} onclick='UI.read("${id}", ${chIdx-1})'>⟵ Sebelumnya</button>
        <select class="btn" onchange='UI.read("${id}", Number(this.value))'>${list}</select>
        <button class="btn" ${chIdx>=n.chapters.length-1?'disabled':''} onclick='UI.read("${id}", ${chIdx+1})'>Berikutnya ⟶</button>
      </div>
      <article class="content" style="font-size:${DB.me.font}px">
        <h3 style="margin-top:0">${ch?ch.title:'Belum ada bab'}</h3>
        <div style="white-space:pre-wrap">${ch?escapeHtml(ch.body):'—'}</div>
      </article>
      <section style="margin-top:18px">
        <h4>Komentar</h4>
        <p class="muted">Fitur komentar belum aktif</p>
      </section>
    </div>`;
  },

  editProfile(){
    const name=prompt('Nama Penulis', DB.me.name); if(name){ DB.me.name=name; Data.save(DB); this.hello(); this.showHome(); }
  },

  openSearch(){
    const dlg=$('#searchDlg'); dlg.showModal(); const box=$('#q'); box.value=''; $('#searchResults').innerHTML=''; box.focus();
    box.oninput=()=>{ 
      const q=box.value.toLowerCase().trim();
      const list=Object.values(DB.novels).filter(n=>n.title.toLowerCase().includes(q)||n.desc.toLowerCase().includes(q)||(n.tags||[]).some(t=>t.includes(q))||(n.author||'').toLowerCase().includes(q));
      $('#searchResults').innerHTML=list.map(n=>this.novelCard(n)).join('') || '<div class="empty">Tidak ditemukan</div>';
    };
  },

  openImport(){ 
    const dlg=$('#importDlg'); dlg.showModal(); 
    $('#doImportBtn').onclick=()=>{
      try{ const data=JSON.parse($('#importBox').value); DB=data; Data.save(DB); dlg.close(); this.showHome(); }catch(e){ alert('JSON tidak valid'); }
    };
  },

  applyTheme(theme){ document.body.dataset.theme=theme; DB.me.theme=theme; Data.save(DB); },
  applyFont(size){ if(size<12)size=12;if(size>36)size=36; DB.me.font=size; Data.save(DB); document.documentElement.style.setProperty('--font-size',size+'px'); }
};

function escapeHtml(text){ const p=document.createElement('p'); p.textContent=text; return p.innerHTML; }

window.onload=()=>UI.mount();



