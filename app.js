(() => {
  'use strict';
  const STORAGE_KEY = 'blue-space-content-v1';
  const DB_NAME = 'blue-space-media-v1';
  const memoryFiles = new Map();
  const objectUrls = new Map();
  const defaultData = () => ({
    profile:{bio:'',school:'',photoId:''},
    education:[], competitions:[], projects:[], papers:[], life:[]
  });
  let data = loadData();
  let toastTimer;
  let selectedPaperUrl = '';
  let selectedLifeUrl = '';

  function loadData(){
    try {
      const parsed=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}'),base=defaultData();
      return {...base,...parsed,profile:{...base.profile,...(parsed.profile||{})},
        education:Array.isArray(parsed.education)?parsed.education:[],competitions:Array.isArray(parsed.competitions)?parsed.competitions:[],
        projects:Array.isArray(parsed.projects)?parsed.projects:[],papers:Array.isArray(parsed.papers)?parsed.papers:[],life:Array.isArray(parsed.life)?parsed.life:[]};
    } catch { return defaultData(); }
  }
  function saveData(){
    try { localStorage.setItem(STORAGE_KEY,JSON.stringify(data)); }
    catch { notify('浏览器暂时无法保存文字资料，请检查本机存储空间。'); }
  }
  function id(){ return window.crypto&&crypto.randomUUID?crypto.randomUUID():`blue-${Date.now()}-${Math.random().toString(16).slice(2)}`; }
  function esc(value=''){
    return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  function notify(message){
    const node=document.getElementById('toast');node.textContent=message;node.classList.add('show');
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.remove('show'),2600);
  }
  const dbPromise = new Promise((resolve,reject)=>{
    if(!('indexedDB' in window)){reject(new Error('IndexedDB is unavailable'));return;}
    const request=indexedDB.open(DB_NAME,1);
    request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains('media'))db.createObjectStore('media',{keyPath:'id'});};
    request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error||new Error('Could not open local media store'));
  });
  async function storeFile(file){
    const fileId=id();memoryFiles.set(fileId,file);
    try{
      const db=await dbPromise;
      await new Promise((resolve,reject)=>{const tx=db.transaction('media','readwrite');tx.objectStore('media').put({id:fileId,blob:file,name:file.name||'media',type:file.type||''});tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});
    }catch{notify('文件已载入；若要跨次保存，请用本机网页服务器打开页面。');}
    return fileId;
  }
  async function readFile(fileId){
    if(memoryFiles.has(fileId))return memoryFiles.get(fileId);
    try{
      const db=await dbPromise;
      return await new Promise((resolve,reject)=>{const tx=db.transaction('media','readonly');const req=tx.objectStore('media').get(fileId);req.onsuccess=()=>resolve(req.result&&req.result.blob);req.onerror=()=>reject(req.error);});
    }catch{return null;}
  }
  async function fileUrl(fileId){
    if(!fileId)return '';
    if(objectUrls.has(fileId))return objectUrls.get(fileId);
    const blob=await readFile(fileId);if(!blob)return '';
    const url=URL.createObjectURL(blob);objectUrls.set(fileId,url);return url;
  }
  function assetIcon(kind){
    return {
      bunny:`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M30 44 21 6q-2-10 8-7 7 2 12 40M60 41 70 5q2-10 11-5 7 4 1 13L72 49" fill="#8fddb7"/><ellipse cx="49" cy="58" rx="36" ry="31" fill="#8fddb7"/><ellipse cx="50" cy="69" rx="17" ry="13" fill="#b1ebcd"/><path d="M34 54q5-8 10 0m10 0q5-8 10 0" fill="none" stroke="#547c69" stroke-width="3" stroke-linecap="round"/><ellipse cx="50" cy="65" rx="5" ry="4" fill="#f28da9"/><path d="M50 69v5m0 0q-6 7-10 1m10-1q6 7 10 1" fill="none" stroke="#6c786d" stroke-width="2.4" stroke-linecap="round"/><circle cx="27" cy="67" r="5" fill="#f5a9bc"/><circle cx="73" cy="67" r="5" fill="#f5a9bc"/></svg>`,
      star:`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="m50 5 12 29 32 3-24 21 8 31-28-17-28 17 8-31L6 37l32-3z" fill="#ffd45f"/><path d="m50 13 8 24 25 2-19 16 6 24-20-13-21 13 6-24-19-16 25-2z" fill="#ffe596" opacity=".68"/></svg>`,
      monster:`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M15 32 8 18l21 8q20-12 42 0l20-8-6 19q7 26-1 44-32 19-67 0-7-20-2-49" fill="#f69db8"/><ellipse cx="37" cy="46" rx="8" ry="9" fill="#fff"/><ellipse cx="65" cy="45" rx="8" ry="9" fill="#fff"/><circle cx="39" cy="48" r="3.5" fill="#53617c"/><circle cx="67" cy="47" r="3.5" fill="#53617c"/><path d="M32 59q18-13 37 0v14q-18 12-37 0z" fill="#873c5d"/><path d="M39 60h9v8h-9m17-8h8v8h-8" fill="#fff"/><path d="M48 74q8-5 15 0" fill="none" stroke="#ff91ae" stroke-width="4" stroke-linecap="round"/></svg>`,
      cat:`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="m18 40 2-29 24 19q7-2 14 0l23-20 3 34" fill="#b5c8fb"/><ellipse cx="50" cy="56" rx="37" ry="34" fill="#cad8ff"/><path d="M22 33 23 20l15 12m25 0 15-13 1 19" fill="#e4eaff"/><path d="M33 52q5-8 10 0m14 0q5-8 10 0" fill="none" stroke="#667b9c" stroke-width="3" stroke-linecap="round"/><ellipse cx="50" cy="64" rx="6" ry="4" fill="#f18fae"/><path d="M50 68v4m0 0q-6 7-10 0m10 0q6 7 10 0" fill="none" stroke="#687d9e" stroke-width="2.3" stroke-linecap="round"/></svg>`,
      paper:`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M25 10h34l20 20v60H25z" fill="#fff" stroke="#d9cce9" stroke-width="4" stroke-linejoin="round"/><path d="M59 10v22h20" fill="#f6eefa" stroke="#d9cce9" stroke-width="4" stroke-linejoin="round"/><path d="M37 47h30M37 58h30M37 69h23" stroke="#89cde9" stroke-width="5" stroke-linecap="round"/><circle cx="70" cy="77" r="12" fill="#f4adc5"/><path d="m66 77 3 3 6-7" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
      bear:`<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="28" cy="30" r="17" fill="#e6bd98"/><circle cx="72" cy="30" r="17" fill="#e6bd98"/><circle cx="28" cy="30" r="7" fill="#f4ddc6"/><circle cx="72" cy="30" r="7" fill="#f4ddc6"/><ellipse cx="50" cy="59" rx="39" ry="34" fill="#e9c49d"/><ellipse cx="50" cy="69" rx="17" ry="13" fill="#f6dfc6"/><circle cx="37" cy="54" r="3.5" fill="#695e60"/><circle cx="63" cy="54" r="3.5" fill="#695e60"/><ellipse cx="50" cy="65" rx="5" ry="4" fill="#78636a"/><path d="M50 69v4m0 0q-6 6-10 0m10 0q6 6 10 0" fill="none" stroke="#836c67" stroke-width="2" stroke-linecap="round"/></svg>`,
      camera:`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M18 30h15l7-10h22l8 10h12q7 0 7 8v42q0 7-7 7H18q-7 0-7-7V38q0-8 7-8" fill="#a999ef"/><circle cx="52" cy="57" r="21" fill="#f3eefa"/><circle cx="52" cy="57" r="14" fill="#86cfea"/><circle cx="52" cy="57" r="8" fill="#d7f0fa"/><circle cx="75" cy="42" r="4" fill="#ffd76a"/></svg>`,
      heart:`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 83 18 54C-3 30 28 7 48 31 68 7 101 29 82 54z" fill="#f39db8"/><path d="M25 39q7-12 18-7" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/><path d="m73 15 3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#ffd76a"/></svg>`
    }[kind]||'';
  }
  function installStickers(){
    document.querySelectorAll('.sticker-field').forEach(field=>{
      const kinds=(field.dataset.stickers||'').split(',');
      field.innerHTML=kinds.map((kind,index)=>`<button type="button" class="drag-sticker sticker-${String.fromCharCode(97+index)}" data-draggable aria-label="拖动卡通贴纸">${assetIcon(kind)}</button>`).join('');
      field.addEventListener('pointerdown',e=>{
        const sticker=e.target.closest('[data-draggable]');if(!sticker)return;
        const host=field.getBoundingClientRect(),box=sticker.getBoundingClientRect();
        sticker.setPointerCapture(e.pointerId);sticker.classList.add('is-dragging');
        sticker.dataset.dx=String(e.clientX-box.left);sticker.dataset.dy=String(e.clientY-box.top);
        sticker.style.left=`${box.left-host.left}px`;sticker.style.top=`${box.top-host.top}px`;sticker.style.right='auto';
      });
      field.addEventListener('pointermove',e=>{
        const sticker=e.target.closest('[data-draggable]');if(!sticker||!sticker.hasPointerCapture(e.pointerId))return;
        const host=field.getBoundingClientRect(),w=sticker.offsetWidth,h=sticker.offsetHeight;
        const x=Math.max(0,Math.min(host.width-w,e.clientX-host.left-Number(sticker.dataset.dx||0)));
        const y=Math.max(0,Math.min(host.height-h,e.clientY-host.top-Number(sticker.dataset.dy||0)));
        sticker.style.left=`${x}px`;sticker.style.top=`${y}px`;
      });
      const release=e=>{const sticker=e.target.closest('[data-draggable]');if(sticker){sticker.classList.remove('is-dragging');if(sticker.hasPointerCapture(e.pointerId))sticker.releasePointerCapture(e.pointerId);}};
      field.addEventListener('pointerup',release);field.addEventListener('pointercancel',release);
    });
  }
  installStickers();

  const routeNames=['person','projects','papers','life'];
  function currentRoute(){const route=location.hash.slice(1);return routeNames.includes(route)?route:'person';}
  async function showRoute(){
    const route=currentRoute();
    document.title=({person:'BLUE · 小小宇宙',projects:'BLUE的大项目 · 小小宇宙',papers:'BLUE的小论文 · 小小宇宙',life:'BLUE的小生活 · 小小宇宙'})[route];
    document.querySelectorAll('[data-page]').forEach(page=>{const active=page.dataset.page===route;page.hidden=!active;page.classList.toggle('active',active);});
    document.querySelectorAll('[data-route-link]').forEach(link=>{if(link.dataset.routeLink===route)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});
    document.getElementById('main-nav').classList.remove('open');document.getElementById('menu-toggle').setAttribute('aria-expanded','false');
    if(route==='person')await renderPerson();
    if(route==='projects')renderProjects();
    if(route==='papers')await renderPapers();
    if(route==='life')await renderLife();
  }
  if(!location.hash)history.replaceState(null,'','#person');
  window.addEventListener('hashchange',showRoute);
  document.getElementById('menu-toggle').addEventListener('click',e=>{
    const menu=document.getElementById('main-nav'),open=menu.classList.toggle('open');e.currentTarget.setAttribute('aria-expanded',String(open));
  });
  document.querySelectorAll('[data-route-link]').forEach(link=>link.addEventListener('click',()=>document.getElementById('main-nav').classList.remove('open')));

  async function renderPerson(){
    document.getElementById('bio-input').value=data.profile.bio||'';
    document.getElementById('school-input').value=data.profile.school||'';
    const photo=document.getElementById('profile-photo'),placeholder=document.getElementById('photo-placeholder');
    const src=await fileUrl(data.profile.photoId);
    if(src){photo.src=src;photo.hidden=false;placeholder.hidden=true;}else{photo.hidden=true;placeholder.hidden=false;}
    renderTimeline('education','education-list','还没有添加学校经历');
    renderTimeline('competitions','competition-list','还没有添加竞赛经历');
  }
  function renderTimeline(key,nodeId,emptyText){
    const node=document.getElementById(nodeId),entries=data[key]||[];
    node.innerHTML=entries.length?entries.map(item=>`<div class="timeline-item"><span class="timeline-mark"></span><div><strong>${esc(item.title)}</strong>${item.detail?`<small>${esc(item.detail)}</small>`:''}</div><button class="delete-chip" type="button" data-remove="${key}" data-id="${esc(item.id)}" aria-label="删除经历">×</button></div>`).join(''):`<div class="empty-inline">${emptyText}，添加后会显示在这里。</div>`;
  }
  document.getElementById('profile-form').addEventListener('submit',e=>{
    e.preventDefault();data.profile.bio=document.getElementById('bio-input').value.trim();data.profile.school=document.getElementById('school-input').value.trim();saveData();notify('个人资料已保存');
  });
  document.getElementById('profile-photo-file').addEventListener('change',async e=>{
    const file=e.target.files&&e.target.files[0];if(!file)return;
    data.profile.photoId=await storeFile(file);saveData();await renderPerson();notify('照片已更新');e.target.value='';
  });
  document.querySelectorAll('[data-experience-form]').forEach(form=>form.addEventListener('submit',e=>{
    e.preventDefault();const fd=new FormData(form),key=form.dataset.experienceForm==='education'?'education':'competitions';
    data[key].push({id:id(),title:String(fd.get('title')||'').trim(),detail:String(fd.get('detail')||'').trim()});saveData();form.reset();renderTimeline(key,key==='education'?'education-list':'competition-list',key==='education'?'还没有添加学校经历':'还没有添加竞赛经历');notify('经历已加入');
  }));

  const projectForm=document.getElementById('project-form');
  document.getElementById('add-project-toggle').addEventListener('click',()=>{projectForm.hidden=!projectForm.hidden;if(!projectForm.hidden)projectForm.querySelector('input[name=title]').focus();});
  projectForm.addEventListener('submit',e=>{
    e.preventDefault();const fd=new FormData(projectForm);data.projects.unshift({id:id(),title:String(fd.get('title')).trim(),status:String(fd.get('status')),description:String(fd.get('description')).trim(),tags:String(fd.get('tags')||'').split(/[，,]/).map(s=>s.trim()).filter(Boolean),github:String(fd.get('github')||'').trim(),created:Date.now()});saveData();projectForm.reset();projectForm.hidden=true;renderProjects();notify('项目已保存');
  });
  function renderProjects(){
    const node=document.getElementById('projects-list');
    if(!data.projects.length){node.innerHTML=`<div class="empty-state"><div class="empty-illustration">✦</div><div><h3>项目故事从这里开始</h3><p>添加一个项目，再补上目标、你的贡献和 GitHub 入口。内容会保存在这个浏览器里。</p></div></div>`;return;}
    const colors=[['#eaf8ff','#4d9bc1'],['#f2efff','#8070c4'],['#fff2f7','#bd708f'],['#fff8e3','#ad882c']];
    node.innerHTML=data.projects.map((p,i)=>{const [tint,color]=colors[i%colors.length],tags=(p.tags||[]).map(tag=>`<span class="tag">${esc(tag)}</span>`).join('');return `<article class="project-card" style="--card-tint:${tint};--card-color:${color}"><div class="project-card-top"><span class="project-glyph">✧</span><button class="delete-chip card-delete" type="button" data-remove="projects" data-id="${esc(p.id)}" aria-label="删除项目">×</button></div><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p><div class="project-tags">${tags}</div><div class="project-card-footer"><span class="status-pill">${esc(p.status||'进行中')}</span>${p.github?`<a class="github-link" href="${esc(p.github)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>`:''}</div></article>`;}).join('');
  }

  const paperForm=document.getElementById('paper-form'),paperFile=document.getElementById('paper-file');
  document.getElementById('add-paper-toggle').addEventListener('click',()=>{paperForm.hidden=!paperForm.hidden;if(!paperForm.hidden)paperForm.querySelector('input[name=title]').focus();});
  paperFile.addEventListener('change',e=>{
    const file=e.target.files&&e.target.files[0],name=document.getElementById('paper-file-name'),preview=document.getElementById('pdf-mini-preview');
    if(!file){name.textContent='可上传单个 PDF 文件';preview.hidden=true;return;}
    if(file.type!=='application/pdf'&&!file.name.toLowerCase().endsWith('.pdf')){notify('请选择 PDF 文件');e.target.value='';return;}
    name.textContent=file.name;selectedPaperUrl=URL.createObjectURL(file);preview.innerHTML=`<iframe title="论文首页临时预览" src="${selectedPaperUrl}#page=1&toolbar=0&navpanes=0"></iframe>`;preview.hidden=false;
  });
  paperForm.addEventListener('submit',async e=>{
    e.preventDefault();const fd=new FormData(paperForm),file=paperFile.files&&paperFile.files[0];if(!file){notify('先选择论文 PDF');return;}
    const pdfId=await storeFile(file);data.papers.unshift({id:id(),title:String(fd.get('title')).trim(),meta:String(fd.get('meta')||'').trim(),summary:String(fd.get('summary')||'').trim(),pdfId,fileName:file.name,created:Date.now()});saveData();paperForm.reset();paperForm.hidden=true;document.getElementById('paper-file-name').textContent='可上传单个 PDF 文件';document.getElementById('pdf-mini-preview').hidden=true;selectedPaperUrl='';await renderPapers();notify('论文已加入');
  });
  async function renderPapers(){
    const node=document.getElementById('papers-list');if(!data.papers.length){node.innerHTML=`<div class="empty-state"><div class="empty-illustration" style="color:#d786a7;background:linear-gradient(140deg,#fff0f6,#f1efff)">▤</div><div><h3>把第一篇论文放进来</h3><p>上传 PDF、写下题目和主要内容，之后可以随时回来补充。</p></div></div>`;return;}
    const cards=await Promise.all(data.papers.map(async p=>{const url=await fileUrl(p.pdfId);const preview=url?`<iframe title="${esc(p.title)} 首页预览" loading="lazy" src="${url}#page=1&toolbar=0&navpanes=0"></iframe>`:`<div class="pdf-placeholder"><span>▤</span><b>PDF 首页</b><small>请重新选择文件</small></div>`;return `<article class="paper-card"><div class="pdf-thumb">${preview}</div><div class="paper-copy"><span class="paper-meta">${esc(p.meta||'PAPER NOTE')}</span><h3>${esc(p.title)}</h3><p>${esc(p.summary||'还没有添加摘要或阅读心得。')}</p><div class="paper-card-actions">${url?`<a class="text-link" href="${url}" target="_blank" rel="noopener noreferrer">打开 PDF ↗</a>`:''}<button class="delete-chip" type="button" data-remove="papers" data-id="${esc(p.id)}" aria-label="删除论文">×</button></div></div></article>`;}));node.innerHTML=cards.join('');
  }

  const lifeForm=document.getElementById('life-form'),lifeFile=document.getElementById('life-photo');
  document.getElementById('add-life-toggle').addEventListener('click',()=>{lifeForm.hidden=!lifeForm.hidden;if(!lifeForm.hidden)lifeForm.querySelector('input[name=title]').focus();});
  lifeFile.addEventListener('change',e=>{
    const file=e.target.files&&e.target.files[0],name=document.getElementById('life-file-name'),preview=document.getElementById('life-mini-preview');
    if(!file){name.textContent='支持 JPG、PNG、WebP 等图片';preview.hidden=true;return;}
    if(!file.type.startsWith('image/')){notify('请选择图片文件');e.target.value='';return;}
    name.textContent=file.name;selectedLifeUrl=URL.createObjectURL(file);preview.innerHTML=`<img src="${selectedLifeUrl}" alt="照片预览">`;preview.hidden=false;
  });
  lifeForm.addEventListener('submit',async e=>{
    e.preventDefault();const fd=new FormData(lifeForm),file=lifeFile.files&&lifeFile.files[0];if(!file){notify('先选择一张照片');return;}
    const photoId=await storeFile(file);data.life.unshift({id:id(),title:String(fd.get('title')||'').trim()||file.name,note:String(fd.get('note')||'').trim(),photoId,created:Date.now()});saveData();lifeForm.reset();lifeForm.hidden=true;document.getElementById('life-file-name').textContent='支持 JPG、PNG、WebP 等图片';document.getElementById('life-mini-preview').hidden=true;selectedLifeUrl='';await renderLife();notify('生活记录已保存');
  });
  async function renderLife(){
    const node=document.getElementById('life-list');if(!data.life.length){node.innerHTML=`<div class="empty-state" style="grid-column:1/-1"><div class="empty-illustration" style="color:#b79132;background:linear-gradient(140deg,#fff8df,#eefaef)">♡</div><div><h3>留一个位置给下一次开心</h3><p>选一张照片，写下当时的故事；生活记录会保存在本机浏览器。</p></div></div>`;return;}
    const cards=await Promise.all(data.life.map(async item=>{const src=await fileUrl(item.photoId);return `<article class="life-card"><div class="life-image-wrap">${src?`<img class="life-image" src="${src}" alt="${esc(item.title)}">`:`<div class="life-image-fallback">♡</div>`}</div><div class="life-copy"><h3>${esc(item.title)}</h3><p>${esc(item.note||'')}</p><div class="life-card-footer"><span>${new Date(item.created).toLocaleDateString('zh-CN')}</span><button class="delete-chip" type="button" data-remove="life" data-id="${esc(item.id)}" aria-label="删除生活记录">×</button></div></div></article>`;}));node.innerHTML=cards.join('');
  }

  document.getElementById('site-main').addEventListener('click',async e=>{
    const cancel=e.target.closest('[data-cancel-form]');if(cancel){const form=document.getElementById(cancel.dataset.cancelForm);form.hidden=true;form.reset();if(form.id==='paper-form'){document.getElementById('pdf-mini-preview').hidden=true;document.getElementById('paper-file-name').textContent='可上传单个 PDF 文件';}if(form.id==='life-form'){document.getElementById('life-mini-preview').hidden=true;document.getElementById('life-file-name').textContent='支持 JPG、PNG、WebP 等图片';}return;}
    const remove=e.target.closest('[data-remove]');if(!remove)return;
    const key=remove.dataset.remove,itemId=remove.dataset.id;
    if(!confirm('确定删除这条内容吗？'))return;
    data[key]=(data[key]||[]).filter(item=>item.id!==itemId);saveData();
    if(key==='education')renderTimeline(key,'education-list','还没有添加学校经历');
    else if(key==='competitions')renderTimeline(key,'competition-list','还没有添加竞赛经历');
    else if(key==='projects')renderProjects();else if(key==='papers')await renderPapers();else if(key==='life')await renderLife();
    notify('内容已删除');
  });
  showRoute();
})();
