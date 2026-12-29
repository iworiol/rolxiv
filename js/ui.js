'use strict';
// 見出しの入力判定と押下表示だけを共有し、開閉／切替状態は呼出し元が所有する。
window.RotationHeading=(()=>{
 function bind({surface,title,collapse,change=null,onToggle,onSwitch=()=>{}}){
  surface.classList.add('ui-disclosure-heading');title.classList.add('ui-disclosure-title');collapse.classList.add('ui-disclosure-toggle');title.role='button';title.tabIndex=0;
  surface.onclick=event=>{if(!event.target.closest('button,a,input,textarea,select,[contenteditable="true"]'))onToggle();};
  collapse.onclick=onToggle;title.onkeydown=event=>{if(!event.isComposing&&(event.key==='Enter'||event.key===' ')){event.preventDefault();onToggle();}};
  if(change){change.classList.add('ui-heading-switch');change.onclick=onSwitch;}
 }
 let pressed=null;
 function clear(){pressed?.node.classList.remove('ui-heading-pressed');pressed?.control?.classList.remove('ui-heading-control-pressed');pressed=null;}
 document.addEventListener('pointerdown',event=>{
  if(event.pointerType!=='touch')return;clear();const surface=event.target.closest('.ui-disclosure-heading,.ui-disclosure-summary,.ui-inline-disclosure');if(!surface)return;
  const control=event.target.closest('button,a,input,textarea,select,[contenteditable="true"]');if(control&&!control.matches('.ui-disclosure-toggle,.ui-heading-switch'))return;if(control?.disabled)return;
  const node=control?.matches('.ui-heading-switch')?control:surface;pressed={node,control:control?.matches('.ui-disclosure-toggle')?control:null,id:event.pointerId,x:event.clientX,y:event.clientY};node.classList.add('ui-heading-pressed');pressed.control?.classList.add('ui-heading-control-pressed');
 },true);
 document.addEventListener('pointermove',event=>{if(pressed&&event.pointerId===pressed.id&&Math.hypot(event.clientX-pressed.x,event.clientY-pressed.y)>10)clear();},true);
 for(const name of ['pointerup','pointercancel'])document.addEventListener(name,clear,true);window.addEventListener('blur',clear);matchMedia('(max-width:850px)').addEventListener('change',clear);
 for(const summary of document.querySelectorAll('details>summary'))summary.classList.add(summary.matches('.character-property-group>summary,#xhbSettings>summary')?'ui-disclosure-summary':'ui-inline-disclosure');
 return Object.freeze({bind});
})();
// 共通カードの見出しと一時的な開閉だけを所有。保存データやリスト内容には触れない。
(()=>{
 const media=matchMedia('(max-width:850px)'),cards=[];
 for(const [index,card]of [...document.querySelectorAll('.ui-panel')].entries()){
  const heading=card.querySelector(':scope>h3');if(!heading)continue;
  if(card.classList.contains('rotation-properties'))heading.classList.add('ui-properties-heading');
  const label=document.createElement('span');label.className='ui-panel-label';
  for(const node of [...heading.childNodes])if(node.nodeType===Node.TEXT_NODE||!(node instanceof Element)||!(node.matches('button')||node.querySelector('button')))label.append(node);
  const title=label.textContent.trim(),button=document.createElement('button');button.type='button';button.className='ui-panel-toggle';
  const disclosure=document.createElement('span');disclosure.className='ui-panel-disclosure';disclosure.setAttribute('aria-hidden','true');button.append(disclosure);heading.prepend(label);heading.append(button);
  const body=document.createElement('div');body.className='ui-panel-body';body.id='ui-panel-body-'+index;
  for(const node of [...card.childNodes])if(node!==heading)body.append(node);card.append(body);button.setAttribute('aria-controls',body.id);
  const state={card,button,body,disclosure,label,title,collapsed:false};cards.push(state);
  RotationHeading.bind({surface:heading,title:label,collapse:button,onToggle:()=>{state.collapsed=!state.collapsed;sync(state);}});label.setAttribute('aria-controls',body.id);sync(state);
 }
 function sync(state){const collapsed=state.collapsed&&!(media.matches&&state.card.closest('.action-sidebar'));state.card.classList.toggle('is-collapsed',collapsed);state.body.hidden=collapsed;for(const node of [state.label,state.button]){node.setAttribute('aria-expanded',String(!collapsed));node.setAttribute('aria-label',state.title+(collapsed?'を開く':'を閉じる'));}state.disclosure.textContent=collapsed?'＋':'−';state.card.dispatchEvent(new Event('rotation-panel-toggle',{bubbles:true}));}
 media.addEventListener('change',()=>cards.forEach(sync));
 const arrow=direction=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(direction==='left'?'M15 5l-7 7 7 7':'M9 5l7 7-7 7')+'"/></svg>';
 document.getElementById('xhbOpenLibrary').innerHTML=arrow('right');document.getElementById('toggleCharacters').innerHTML=arrow('left');document.getElementById('closeCharactersPhone').innerHTML=arrow('left');
})();

// 通知の表示・寿命・位置のみを所有。保存状態は見出しにも残す。
window.RotationNotice=(()=>{
 const toast=document.getElementById('editNotice');let timer;
 function position(){if(!toast.classList.contains('show'))return;const dialog=document.querySelector('dialog[open]');const viewport=dialog||document.querySelector('#xhbWorkspace.touch-training .sequence-board')||(!document.getElementById('xhbWorkspace').hidden?document.querySelector('.xhb-scroll'):document.querySelector('.rotation-scroll'));const r=viewport?.getBoundingClientRect();if(!r)return;const left=Math.max(0,r.left),right=Math.min(innerWidth,r.right),bottom=Math.min(innerHeight,r.bottom);toast.style.left=(left+right)/2+'px';toast.style.bottom=Math.max(12,innerHeight-bottom+12)+'px';toast.style.maxWidth=Math.max(100,right-left-24)+'px';}
 function show(message,{error=false}={}){clearTimeout(timer);toast.classList.remove('show');toast.textContent=String(message);if(!message)return;const dialog=document.querySelector('dialog[open]');(dialog||document.body).append(toast);toast.classList.add('show');position();timer=setTimeout(()=>toast.classList.remove('show'),error||/失敗|ません|停止|までです/.test(message)?15000:5000);}
 window.addEventListener('resize',position);document.addEventListener('scroll',position,true);document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('close',()=>{document.body.append(toast);position();}));
 return {show};
})();

// Shared vertical split view. Only ratios are saved; cards keep their own collapse state.
window.RotationPaneSplits=(()=>{
 const phone=matchMedia('(max-width:850px)'),pairs=[];let values={},save=()=>{},mounted=false;
 const properties=['flex','min-height','max-height'];
 function decode(raw){const result={};if(raw&&typeof raw==='object'&&!Array.isArray(raw))for(const key of ['library','actions'])if(Number.isFinite(raw[key])&&raw[key]>=.1&&raw[key]<=.9)result[key]=raw[key];return result;}
 function setStyle(node,key,value){if(node.style.getPropertyValue(key)!==value){if(value)node.style.setProperty(key,value);else node.style.removeProperty(key)}}
 function release(pair){for(const [node,original]of pair.original)for(const key of properties)setStyle(node,key,original[key]);}
 function apply(pair){
  const {host,top,bottom,bar}=pair,active=host.clientHeight>0&&!top.classList.contains('is-collapsed')&&!bottom.classList.contains('is-collapsed')&&!(pair.key==='actions'&&phone.matches);
  bar.hidden=!active;bar.setAttribute('aria-disabled',String(!active));host.classList.toggle('pane-split-active',active);
  if(!active){release(pair);return;}
  const css=getComputedStyle(host),visible=[...host.children].filter(n=>getComputedStyle(n).display!=='none'),extra=visible.filter(n=>n!==top&&n!==bottom&&n!==bar).reduce((sum,n)=>sum+n.getBoundingClientRect().height,0),total=host.clientHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom)-(parseFloat(css.rowGap)||0)*(visible.length-1)-bar.getBoundingClientRect().height-extra;
  if(total<=0)return;
  const topMin=Math.min(pair.key==='library'&&phone.matches?72:100,total/2),bottomMin=Math.min(pair.key==='library'?(phone.matches?120:180):100,total/2);
  pair.total=total;pair.min=Math.max(.1,topMin/total);pair.max=Math.min(.9,1-bottomMin/total);
  pair.share=Math.max(pair.min,Math.min(pair.max,values[pair.key]??pair.share??top.getBoundingClientRect().height/total));
  setStyle(top,'flex','0 0 '+Math.round(total*pair.share)+'px');setStyle(top,'min-height',topMin+'px');setStyle(top,'max-height','none');
  setStyle(bottom,'flex','1 1 0px');setStyle(bottom,'min-height',bottomMin+'px');setStyle(bottom,'max-height','none');
  bar.setAttribute('aria-valuemin',String(Math.round(pair.min*100)));bar.setAttribute('aria-valuemax',String(Math.round(pair.max*100)));bar.setAttribute('aria-valuenow',String(Math.round(pair.share*100)));
 }
 function schedule(pair){if(pair.frame)return;pair.frame=requestAnimationFrame(()=>{pair.frame=0;apply(pair)})}
 function change(pair,share){values[pair.key]=Math.max(pair.min,Math.min(pair.max,share));pair.share=values[pair.key];schedule(pair);}
 function bind(key,top,bottom,label){
  const host=top.parentElement,bar=document.createElement('div');bar.id=key==='library'?'rotationPaneResize':'actionPaneResize';bar.className='pane-height-resize rotation-pane-resize';bar.tabIndex=0;bar.setAttribute('role','separator');bar.setAttribute('aria-orientation','horizontal');bar.setAttribute('aria-label',label);bar.setAttribute('aria-controls',top.querySelector('.ui-panel-body').id+' '+bottom.querySelector('.ui-panel-body').id);bottom.before(bar);
  const pair={key,host,top,bottom,bar,share:null,frame:0,gesture:null,original:[top,bottom].map(node=>[node,Object.fromEntries(properties.map(k=>[k,node.style.getPropertyValue(k)]))])};pairs.push(pair);
  bar.addEventListener('pointerdown',event=>{if(event.button!==0||bar.hidden)return;event.preventDefault();apply(pair);pair.gesture={id:event.pointerId,y:event.clientY,share:pair.share,total:pair.total};bar.setPointerCapture(event.pointerId);bar.classList.add('resizing');});
  bar.addEventListener('pointermove',event=>{const g=pair.gesture;if(g&&g.id===event.pointerId)change(pair,g.share+(event.clientY-g.y)/g.total);});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])bar.addEventListener(type,()=>{if(!pair.gesture)return;pair.gesture=null;bar.classList.remove('resizing');save();});
  bar.addEventListener('keydown',event=>{if(bar.hidden||!['ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();apply(pair);change(pair,pair.share+(event.key==='ArrowDown'?10:-10)/pair.total);save();});
  const resize=new ResizeObserver(()=>schedule(pair));resize.observe(host);host.addEventListener('rotation-panel-toggle',()=>apply(pair));schedule(pair);
 }
 phone.addEventListener('change',()=>pairs.forEach(pair=>schedule(pair)));
 return {decode,get:()=>({...values}),restore(raw){values=decode(raw);for(const pair of pairs){pair.share=null;schedule(pair)}},mount(callback){save=callback;if(mounted)return;mounted=true;bind('library',document.querySelector('#rotationWorkspace .rotation-list-panel'),document.querySelector('#rotationWorkspace .rotation-properties'),'ローテーションリストとプロパティの高さを調整');bind('actions',document.querySelector('.action-pane'),document.querySelector('.action-info-pane'),'アクションリストとインフォの高さを調整');}};
})();

// BOARDの初期表示を基準に、見出しの折返し・余白・初回フィット倍率も含めて寸法を揃える。
(()=>{
 const phone=matchMedia('(max-width:850px)'),root=document.getElementById('rotationWorkspace'),workspace=root.querySelector('.skill-workspace'),header=document.querySelector('header.top'),measure=document.createElement('canvas').getContext('2d');
 let referenceZoom=phone.matches?null:100;
 function referenceHeadingHeight(width){
  measure.font='14px '+getComputedStyle(document.body).fontFamily;
  const textWidth=measure.measureText('0').width*3+measure.measureText('%').width;
  // BOARDの初期ツールバー。各要素の外幅（区切り線の余白込み）と行高。
  const controls=[[28,28],[28,28],[17,18],[28,28],[17,18],[28,28],[83+textWidth,28],[17,18],[24,24]];
  const available=Math.max(0,width-16);let used=0,rowHeight=0,total=0;
  for(const [w,h]of controls){if(used&&used+4+w>available){total+=rowHeight+4;used=0;rowHeight=0;}used+=(used?4:0)+w;rowHeight=Math.max(rowHeight,h);}
  return 36+total+rowHeight;
 }
 function update(){
  if(!phone.matches){workspace.style.removeProperty('--phone-rotation-height');root.style.removeProperty('--phone-rotation-heading-height');return;}
  const width=document.body.clientWidth,headingHeight=referenceHeadingHeight(width);
  root.style.setProperty('--phone-rotation-heading-height',headingHeight+'px');
  const remaining=Math.max(0,document.body.clientHeight-header.getBoundingClientRect().height-headingHeight-12-8-230);
  if(referenceZoom===null){const initialHeight=Math.min(remaining,700);referenceZoom=Math.max(5,Math.min(200,Math.floor(Math.min(Math.max(0,width-12-40),Math.max(0,initialHeight-40))/640*100/5)*5));}
  const height=Math.min(remaining,640*referenceZoom/100+60)+'px';
  if(workspace.style.getPropertyValue('--phone-rotation-height')!==height)workspace.style.setProperty('--phone-rotation-height',height);
 }
 const observer=new ResizeObserver(update);observer.observe(document.body);observer.observe(header);phone.addEventListener('change',update);update();
})();
