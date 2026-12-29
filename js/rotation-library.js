'use strict';
// One list, property view and menu. app owns rotations, groups, history and saving.
window.RotationLibraryView=(()=>{
 let api=null,menu=null,menuOpener=null,overview=null,properties=null,editing=null,hold=null,suppressClickUntil=0;
 const $=id=>document.getElementById(id),state=()=>api.state(),items=()=>api.rotations();
 const svg=paths=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7">'+paths+'</svg>';
 const folder=svg('<path d="M3 7V4h7l2 3h9v13H3V7Z"/><path d="M12 10v7M8.5 13.5h7"/>');
 const dots='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>';
 function button(label,className,action){const b=document.createElement('button');b.type='button';b.className=className;b.ariaLabel=b.title=label;b.onclick=e=>{e.stopPropagation();action(e);};return b;}
 function group(id){return state().groups.find(g=>g.id===id);}
 function selected(){return group(state().selectedGroup);}
 function selectGroup(id){api.store();state().selectedGroup=id;api.refresh();const panel=document.querySelector('.rotation-manager .rotation-properties');if(panel.classList.contains('is-collapsed'))panel.querySelector('.ui-panel-toggle').click();}
 function selectRotation(id){state().selectedGroup=null;api.select(id);}
 function reveal(row){if(!row)return;const pane=$('rotationList').closest('.rotation-list-scroll'),r=row.getBoundingClientRect(),p=pane.getBoundingClientRect();if(r.bottom>p.bottom)pane.scrollTop+=r.bottom-p.bottom;else if(r.top<p.top)pane.scrollTop+=r.top-p.top;}
 function ungroup(id){api.change(()=>RotationGroups.ungroup(state(),id),'グループ解除');RotationNotice.show('グループを解除しました。ローテーションは残しています。');}
 function move(key,target,after,zone){api.store();api.change(()=>RotationGroups.move(state(),key,target,after,zone),'リストの移動');}
 function moveAdjacent(key,direction){
  const g=key.startsWith('g:')?group(key.slice(2)):RotationGroups.owner(state(),Number(key.slice(2)));
  const keys=key.startsWith('g:')||!g?state().order:g.rotationIds.map(RotationGroups.rotationKey),at=keys.indexOf(key),next=keys[at+direction];
  if(next)move(key,next,direction>0,next.startsWith('g:')?'before-group':'row');
  else if(g&&!key.startsWith('g:'))move(key,RotationGroups.groupKey(g.id),direction>0,'before-group');
 }
 function closeMenu(restoreFocus=false){if(!menu)return;menu.hidden=true;document.querySelectorAll('[aria-controls="rotationLibraryMenu"]').forEach(b=>b.setAttribute('aria-expanded','false'));if(restoreFocus&&menuOpener?.isConnected)menuOpener.focus({preventScroll:true});menuOpener=null;}
 function openMenu(key,x,y,trigger){
  closeMenu();const isGroup=key.startsWith('g:'),g=isGroup?group(key.slice(2)):null,r=isGroup?null:items().find(r=>RotationGroups.rotationKey(r.id)===key);if(!g&&!r)return;
  menu.replaceChildren();menu.classList.add('ui-menu-touch-target');menu.classList.toggle('ui-menu-group',isGroup);menuOpener=trigger||$('rotationList').querySelector('[data-list-id="'+key+'"]');const actions=[['名前変更',()=>rename(key)],['前へ移動',()=>moveAdjacent(key,-1)],['後ろへ移動',()=>moveAdjacent(key,1)]];
  if(g)actions.push(['グループ解除',()=>ungroup(g.id)]);
  else {if(RotationGroups.owner(state(),r.id))actions.push(['グループから外す',()=>api.change(()=>RotationGroups.assign(state(),r.id,null),'グループから外す')]);actions.push(['複製',()=>{selectRotation(r.id);api.duplicate();}],['削除',()=>api.remove(r.id)]);}
  actions.forEach(([label,action],index)=>{if(index===1||index===actions.length-1){const line=document.createElement('div');line.className='ui-menu-separator';line.role='separator';menu.append(line);}const b=button(label,'rotation-menu-action',()=>{closeMenu();action();});b.textContent=label;b.role='menuitem';if(label==='削除'){b.disabled=items().length===1;b.classList.add('menu-delete');}menu.append(b);});
  const scope=g?state().order:RotationGroups.owner(state(),r.id)?.rotationIds.map(RotationGroups.rotationKey)||state().order,at=scope.indexOf(key);
  menu.querySelectorAll('.rotation-menu-action')[1].disabled=at===0&&(!r||!RotationGroups.owner(state(),r.id));
  menu.querySelectorAll('.rotation-menu-action')[2].disabled=at===scope.length-1&&(!r||!RotationGroups.owner(state(),r.id));
  if(matchMedia('(max-width:850px)').matches){const line=document.createElement('div');line.className='ui-menu-separator ui-menu-close-separator';line.role='separator';const b=button('閉じる','rotation-menu-action ui-menu-close',()=>closeMenu(true));b.role='menuitem';b.textContent='閉じる';menu.append(line,b);}
  menu.hidden=false;menu.style.left=Math.max(8,Math.min(x,innerWidth-menu.offsetWidth-8))+'px';menu.style.top=Math.max(8,Math.min(y,innerHeight-menu.offsetHeight-8))+'px';trigger?.setAttribute('aria-expanded','true');menu.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
 }
 function menuTrigger(key){const b=button('操作メニュー','rotation-group-menu',()=>{if(!menu.hidden&&menuOpener===b){closeMenu(true);return;}const r=b.getBoundingClientRect();openMenu(key,r.left,r.bottom,b);});b.innerHTML=dots;b.setAttribute('aria-haspopup','menu');b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls','rotationLibraryMenu');b.addEventListener('keydown',e=>{if(!['ArrowDown','ArrowUp'].includes(e.key))return;e.preventDefault();e.stopPropagation();const r=b.getBoundingClientRect();openMenu(key,r.left,r.bottom,b);if(e.key==='ArrowUp')[...menu.querySelectorAll('button:not(:disabled)')].at(-1)?.focus();});return b;}
 function editName(row,value,{isGroup=false,addition=false,onFinish}={}){
  row.draggable=false;row.classList.add('renaming');const input=document.createElement('textarea');input.rows=1;input.className='rotation-list-rename';input.value=value;input.maxLength=isGroup?120:100;input.ariaLabel=isGroup?'ローテーショングループ名':'ローテーション名';row.append(input);
  let done=false,frame=0;const viewport=window.visualViewport;
  const resize=()=>{input.style.height='auto';input.style.height=Math.max(isGroup?32:23,input.scrollHeight)+input.offsetHeight-input.clientHeight+'px';};
  const show=()=>{if(!input.isConnected)return;reveal(input);if(matchMedia('(max-width:850px)').matches){input.scrollIntoView({block:'nearest',inline:'nearest'});if(viewport){const r=input.getBoundingClientRect(),pane=$('rotationList').closest('.rotation-list-scroll'),bottom=viewport.offsetTop+viewport.height-8;if(r.bottom>bottom)pane.scrollTop+=r.bottom-bottom;else if(r.top<viewport.offsetTop+8)pane.scrollTop+=r.top-viewport.offsetTop-8;}}};
  const schedule=()=>{if(frame||done)return;frame=requestAnimationFrame(()=>{frame=0;show();});};
  const cleanup=()=>{viewport?.removeEventListener('resize',schedule);viewport?.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);observer.disconnect();if(frame)cancelAnimationFrame(frame);};
  const finish=commit=>{if(done)return;done=true;cleanup();editing=null;const name=input.value.replace(/[\r\n]+/g,' ').trim();input.remove();if(commit&&!name){RotationNotice.show('名前を入力してください。');commit=false;}onFinish(commit,name);};
  const observer=new MutationObserver(()=>{if(!input.isConnected){cleanup();if(!done){done=true;editing=null;}}});observer.observe($('rotationList'),{childList:true,subtree:true});editing={finish};
  input.onkeydown=e=>{e.stopPropagation();if(e.isComposing||e.keyCode===229)return;if(e.key==='Enter'){e.preventDefault();finish(true);}else if(e.key==='Escape'){e.preventDefault();finish(false);}};input.onblur=()=>finish(true);input.oninput=()=>{resize();show();};for(const type of ['pointerdown','click'])input.addEventListener(type,e=>e.stopPropagation());
  if(addition){const cancel=row.querySelector(isGroup?'.rotation-group-ungroup':'.rotation-delete');cancel.disabled=false;cancel.classList.add('rotation-add-cancel');cancel.textContent='↶';cancel.ariaLabel=cancel.title=(isGroup?'グループ':'ローテーション')+'追加を取り消す';const confirm=button('追加を確定','rotation-add-confirm',()=>finish(true));confirm.textContent='✓';row.insertBefore(confirm,cancel);for(const [b,commit]of [[confirm,true],[cancel,false]]){b.onpointerdown=e=>{e.preventDefault();e.stopPropagation();};b.onclick=e=>{e.stopPropagation();finish(commit);};}}
  input.focus({preventScroll:true});input.select();resize();show();schedule();
 }
 function rename(key,addition=false){
  editing?.finish(false);const g=key.startsWith('g:')?group(key.slice(2)):null,r=g?null:items().find(r=>RotationGroups.rotationKey(r.id)===key);
  const row=addition?createGroupRow({id:key.slice(2),name:'新規グループ',note:'',collapsed:false,rotationIds:[]},true):[...$('rotationList').querySelectorAll('[data-list-id]')].find(row=>row.dataset.listId===key);if(!row)return;if(addition){$('rotationList').append(row);row.querySelector('.rotation-group-toggle').disabled=true;}
  editName(row,g?.name||r?.title||'新規グループ',{isGroup:!r,addition,onFinish(commit,name){if(commit)api.change(()=>{if(addition){const added=RotationGroups.add(state(),key.slice(2));added.name=name;state().selectedGroup=added.id;}else if(g)g.name=name;else{r.title=name;if(r.id===api.active())$('title').value=name;}},addition?'グループの追加':'名前の変更');else api.refresh();}});
 }
 function addRotationDraft(create){
  editing?.finish(false);const row=createRotationRow({id:0,title:'新規ローテーション'},items().length,null);row.onclick=row.ondblclick=row.oncontextmenu=null;row.classList.add('rotation-add-draft');$('rotationList').append(row);
  editName(row,'新規ローテーション',{addition:true,onFinish(commit,name){if(!commit){api.refresh();return;}create();const r=items().find(r=>r.id===api.active());r.title=name;$('title').value=name;api.refresh();api.save();}});
 }
 function bindContext(row,key){
  row.oncontextmenu=e=>{if(e.target.closest('input,textarea'))return;e.preventDefault();openMenu(key,e.clientX,e.clientY);};
  row.addEventListener('keydown',e=>{if(e.target.closest('input,textarea'))return;if(e.key==='F2'){e.preventDefault();rename(key);}if(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10'){e.preventDefault();const r=row.getBoundingClientRect();openMenu(key,r.left,r.bottom);}});
 }
 function createGroupRow(g,provisional=false){
  const key=RotationGroups.groupKey(g.id),row=document.createElement('div');row.className='rotation-group-heading';row.dataset.groupId=g.id;RotationListReorder.bind(row,key);
  row.classList.toggle('active',state().selectedGroup===g.id);row.classList.toggle('contains-active-rotation',!state().selectedGroup&&g.rotationIds.includes(api.active()));
  row.classList.toggle('group-expanded',!g.collapsed&&g.rotationIds.length>0);
  const leading=document.createElement('span');leading.className='rotation-group-leading';
  const grip=button('グループ全体を並べ替え','rotation-group-grip',()=>{});grip.innerHTML='<svg viewBox="0 0 10 16" fill="currentColor"><circle cx="3" cy="4" r="1"/><circle cx="7" cy="4" r="1"/><circle cx="3" cy="8" r="1"/><circle cx="7" cy="8" r="1"/><circle cx="3" cy="12" r="1"/><circle cx="7" cy="12" r="1"/></svg>';grip.dataset.listGrip='true';grip.setAttribute('aria-label',g.name+'全体を並べ替え');
  const toggle=button(g.name+(g.collapsed?'を開く':'を閉じる'),'rotation-group-toggle',()=>{g.collapsed=!g.collapsed;api.refresh();});toggle.setAttribute('aria-expanded',String(!g.collapsed));toggle.innerHTML='<span class="rotation-group-disclosure-text" aria-hidden="true">'+(g.collapsed?'▸':'▾')+'</span><svg class="rotation-group-disclosure-arrow" viewBox="0 0 18 18" aria-hidden="true"><path d="'+(g.collapsed?'M6 3v12l7-6Z':'M3 6h12l-6 7Z')+'"/></svg>';leading.append(grip,toggle);
  const name=button(g.name,'rotation-group-name',()=>selectGroup(g.id)),title=document.createElement('span');name.dataset.listMouseGrip='true';title.className='rotation-group-title';title.textContent=g.name;name.append(title);
  if(!state().selectedGroup&&g.rotationIds.includes(api.active())){const current=document.createElement('span');current.className='rotation-group-current';current.textContent=String(items().findIndex(r=>r.id===api.active())+1).padStart(2,'0');name.append(current);}
  const remove=button('グループ解除（ローテーションは残します）','rotation-group-ungroup',()=>ungroup(g.id));remove.textContent='×';row.append(leading,name,menuTrigger(key),remove);if(!provisional)bindContext(row,key);
  row.onclick=e=>{if(!e.target.closest('button,input,textarea')&&performance.now()>suppressClickUntil)selectGroup(g.id);};
  name.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;clearTimeout(hold?.timer);hold={x:e.clientX,y:e.clientY,timer:setTimeout(()=>{suppressClickUntil=performance.now()+700;openMenu(key,e.clientX,e.clientY);},500)};});name.addEventListener('click',e=>{if(performance.now()<suppressClickUntil){e.preventDefault();e.stopImmediatePropagation();}},true);
  return row;
 }
 function createRotationRow(r,index,g){
  const row=document.createElement('div'),key=RotationGroups.rotationKey(r.id);row.className='rotation-row';row.classList.toggle('group-member',!!g);row.tabIndex=0;row.role='button';row.setAttribute('aria-current',String(!state().selectedGroup&&r.id===api.active()));row.title=r.title;
  const number=document.createElement('span');number.className='rotation-number';number.textContent=String(index+1).padStart(2,'0');const name=document.createElement('span');name.className='rotation-name';name.textContent=r.title||'名称未設定';
  const remove=button(r.title+'を削除','row-delete rotation-delete',()=>api.remove(r.id));remove.textContent='×';remove.disabled=items().length===1;number.innerHTML='<span class="rotation-list-grip" data-list-grip="true" aria-hidden="true"><svg viewBox="0 0 10 16" fill="currentColor"><circle cx="3" cy="4" r="1"/><circle cx="7" cy="4" r="1"/><circle cx="3" cy="8" r="1"/><circle cx="7" cy="8" r="1"/><circle cx="3" cy="12" r="1"/><circle cx="7" cy="12" r="1"/></svg></span><span>'+String(index+1).padStart(2,'0')+'</span>';row.append(number,name,menuTrigger(key),remove);RotationListReorder.bind(row,key);bindContext(row,key);
  row.onclick=()=>selectRotation(r.id);row.ondblclick=()=>rename(key);row.addEventListener('keydown',e=>{if(e.target===row&&['Enter',' '].includes(e.key)){e.preventDefault();selectRotation(r.id);}});
  return row;
 }
 function updateFrames(){if(!api)return;const list=$('rotationList'),sample=[...list.querySelectorAll('.rotation-row')].find(row=>!row.hidden)||list.querySelector('.rotation-row');if(sample){const number=sample.querySelector('.rotation-number'),rowStyle=getComputedStyle(sample);let width=number.getBoundingClientRect().width;if(!width){const probe=document.createElement('span');Object.assign(probe.style,{position:'absolute',visibility:'hidden',width:'4ch',font:getComputedStyle(number).font});list.append(probe);width=probe.getBoundingClientRect().width;probe.remove();}list.style.setProperty('--rotation-group-name-offset',(width+(parseFloat(rowStyle.columnGap)||0))+'px');}for(const row of $('rotationList').querySelectorAll('.rotation-group-heading.group-expanded')){const g=group(row.dataset.groupId),last=[...$('rotationList').querySelectorAll('.rotation-row')].find(r=>r.dataset.listId===RotationGroups.rotationKey(g.rotationIds.at(-1)));if(last)row.style.setProperty('--group-frame-height',(last.offsetTop+last.offsetHeight-row.offsetTop+1)+'px');}}
 function render(){
  if(!api)return;const host=$('rotationList'),scroll=host.closest('.rotation-list-scroll').scrollTop;RotationGroups.sync(state(),items());
  RotationListReorder.connect(host,move,{end:true,target:(row,point)=>row.dataset.groupId?{zone:point.y<row.getBoundingClientRect().top+row.offsetHeight/2?'before-group':'inside'}:{zone:'row'},accept:(key,target)=>!key.startsWith('g:')||!target?.startsWith('r:')||!RotationGroups.owner(state(),Number(target.slice(2)))});
  host.replaceChildren();const byId=new Map(items().map((r,i)=>[r.id,{r,i}]));for(const key of state().order){if(key.startsWith('g:')){const g=group(key.slice(2));host.append(createGroupRow(g));g.rotationIds.forEach(id=>{const {r,i}=byId.get(id),row=createRotationRow(r,i,g);row.hidden=g.collapsed;row.classList.toggle('group-last',id===g.rotationIds.at(-1));host.append(row);});}else{const {r,i}=byId.get(Number(key.slice(2)));host.append(createRotationRow(r,i));}}
  host.classList.toggle('has-groups',state().groups.length>0);host.closest('.rotation-list-scroll').scrollTop=scroll;sync();updateFrames();
 }
 function sync(){
  if(!api)return;const g=selected(),panel=document.querySelector('.rotation-manager .rotation-properties'),heading=panel.querySelector('.ui-panel-label'),normal=panel.querySelector('.rotation-properties-scroll'),workspace=document.querySelector('#rotationWorkspace>section>.skill-workspace');
  if(heading)heading.textContent=g?'グループプロパティ':'ローテーションプロパティ';normal.hidden=!!g;properties.hidden=!g;workspace.hidden=!!g;overview.hidden=!g;$('rotationWorkspace').classList.toggle('group-selected',!!g);$('duplicateRotation').disabled=!!g;RotationZoom.enable(!g);
  if(g){$('rotationTitle').textContent=g.name;$('rotationHeadingPrefix').textContent='グループ：';$('summary').textContent='';
   if(document.activeElement!==$('rotationGroupName'))$('rotationGroupName').value=g.name;if(document.activeElement!==$('rotationGroupNote'))$('rotationGroupNote').value=g.note;
   overview.querySelector('h3').textContent=g.name;overview.querySelector('p').textContent=g.note;const members=overview.querySelector('ul');members.replaceChildren(...g.rotationIds.map(id=>{const r=items().find(r=>r.id===id),li=document.createElement('li'),b=button(r.title,'',()=>selectRotation(id));b.textContent=r.title||'名称未設定';li.append(b);return li;}));overview.querySelector('.rotation-group-empty').hidden=!!g.rotationIds.length;
  }else{$('rotationHeadingPrefix').textContent='ローテーション：';}
  api.historyButtons();
 }
 function mount(callbacks){
  api=callbacks;const directAdd=$('addRotation').onclick,addMenu=document.createElement('div');addMenu.id='rotationAddMenu';addMenu.className='ui-popup-menu ui-context-menu rotation-library-menu';addMenu.role='menu';addMenu.hidden=true;document.body.append(addMenu);
  const closeAdd=()=>{addMenu.hidden=true;$('addRotation').setAttribute('aria-expanded','false');};
  const ensureOpen=()=>{const panel=document.querySelector('#rotationWorkspace .rotation-list-panel');if(panel.classList.contains('is-collapsed'))panel.querySelector('.ui-panel-toggle').click();};
  for(const [id,label,action]of [['addRotationItem','ローテーションを追加',()=>addRotationDraft(directAdd)],['addRotationGroup','グループを追加',()=>{editing?.finish(false);rename(RotationGroups.groupKey(api.newId()),true);}]]){const b=button(label,'rotation-menu-action',()=>{closeAdd();ensureOpen();action();});b.id=id;b.textContent=label;b.role='menuitem';addMenu.append(b);}
  const mobileClose=button('閉じる','rotation-menu-action',()=>{closeAdd();$('addRotation').focus();});mobileClose.textContent='閉じる';mobileClose.role='menuitem';mobileClose.classList.add('rotation-add-close','ui-menu-close');const closeSeparator=document.createElement('div');closeSeparator.className='ui-menu-separator ui-menu-close-separator';closeSeparator.role='separator';addMenu.append(closeSeparator,mobileClose);
  const trigger=$('addRotation');trigger.title=trigger.ariaLabel='ローテーションの追加';trigger.classList.add('rotation-add-menu-trigger');trigger.setAttribute('aria-haspopup','menu');trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-controls',addMenu.id);trigger.insertAdjacentHTML('beforeend','<span class="rotation-add-caret" aria-hidden="true">▾</span>');
  trigger.onclick=()=>{if(!addMenu.hidden){closeAdd();return;}closeMenu();const r=trigger.getBoundingClientRect();addMenu.hidden=false;addMenu.style.left=Math.max(8,Math.min(r.left,innerWidth-addMenu.offsetWidth-8))+'px';addMenu.style.top=Math.max(8,(r.bottom+4+addMenu.offsetHeight<=innerHeight?r.bottom+4:r.top-addMenu.offsetHeight-4))+'px';trigger.setAttribute('aria-expanded','true');addMenu.querySelector('button').focus({preventScroll:true});};
  trigger.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();if(addMenu.hidden)trigger.click();addMenu.querySelector('button').focus();}});
  addMenu.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeAdd();trigger.focus();}else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();const buttons=[...addMenu.querySelectorAll('button')].filter(b=>getComputedStyle(b).display!=='none'),at=buttons.indexOf(document.activeElement);buttons[e.key==='Home'?0:e.key==='End'?buttons.length-1:(at+(e.key==='ArrowDown'?1:buttons.length-1))%buttons.length].focus();}};
  document.addEventListener('pointerdown',e=>{if(!addMenu.contains(e.target)&&!trigger.contains(e.target))closeAdd();},true);window.addEventListener('resize',closeAdd);document.addEventListener('rotation-workspace-change',closeAdd);
  const scroll=$('rotationList').closest('.rotation-list-scroll');const clearance=()=>{const probe=document.createElement('div');probe.style.cssText='position:fixed;left:-10000px;width:100px;height:100px;overflow:scroll;visibility:hidden;border:0;padding:0;box-sizing:border-box';probe.style.scrollbarWidth=getComputedStyle(scroll).scrollbarWidth;document.body.append(probe);scroll.closest('.rotation-manager').style.setProperty('--rotation-scroll-clearance',probe.offsetWidth-probe.clientWidth>0?'8px':'16px');document.querySelector('.action-sidebar').style.setProperty('--action-scroll-clearance',probe.offsetWidth-probe.clientWidth>0?'8px':'16px');probe.remove();};window.addEventListener('resize',clearance);clearance();
  properties=document.createElement('div');properties.id='rotationGroupProperties';properties.className='rotation-group-properties';properties.hidden=true;properties.innerHTML='<label class="field">グループ名<input id="rotationGroupName" maxlength="120"></label><label class="field">グループ概要<textarea id="rotationGroupNote" maxlength="20000" rows="4" placeholder="グループ全体の方針・共通の注意点などを記入"></textarea></label>';document.querySelector('.rotation-manager .rotation-properties-scroll').after(properties);
  $('rotationGroupName').onchange=()=>{const g=selected(),value=$('rotationGroupName').value.trim();if(g)api.change(()=>{g.name=value||'新規グループ';},'グループ名の変更');};let noteEdit=0;$('rotationGroupNote').onfocus=()=>noteEdit++;$('rotationGroupNote').oninput=()=>{const g=selected();if(g)api.change(()=>{g.note=$('rotationGroupNote').value;},'グループ概要の変更','note:'+g.id+':'+noteEdit);};
  overview=document.createElement('section');overview.className='rotation-group-overview';overview.hidden=true;overview.setAttribute('aria-label','ローテーショングループの概要');overview.innerHTML='<h3></h3><p></p><ul></ul><span class="rotation-group-empty">ローテーションをドラッグしてグループに追加できます。</span>';document.querySelector('#rotationWorkspace>section').append(overview);
  menu=document.createElement('div');menu.id='rotationLibraryMenu';menu.className='ui-popup-menu ui-context-menu rotation-library-menu';menu.role='menu';menu.ariaLabel='ローテーションリストの操作';menu.hidden=true;document.body.append(menu);
  menu.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeMenu(true);return;}if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();const buttons=[...menu.querySelectorAll('button:not(:disabled)')],at=buttons.indexOf(document.activeElement);buttons[e.key==='Home'?0:e.key==='End'?buttons.length-1:(at+(e.key==='ArrowDown'?1:buttons.length-1))%buttons.length]?.focus();};
  document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target)&&!e.target.closest('[aria-controls="rotationLibraryMenu"]'))closeMenu();},true);document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});window.addEventListener('resize',()=>{closeMenu();updateFrames();});document.addEventListener('rotation-workspace-change',closeMenu);
  const frames=new ResizeObserver(updateFrames);frames.observe($('rotationList'));
  const clearHold=()=>{clearTimeout(hold?.timer);hold=null;};document.addEventListener('pointermove',e=>{if(hold&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>10)clearHold();});document.addEventListener('pointerup',clearHold);document.addEventListener('pointercancel',clearHold);
 }
 return {mount,render,sync,updateFrames,selected,selectRotation,selectGroup,closeMenu};
})();
