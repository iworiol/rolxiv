'use strict';
// 一覧と盤面で同じドラッグ状態・挿入判定・後始末を使う。
window.RotationDrag=(()=>{
 let host=null,commit=null,hold=null,selectionChange=null,state=null,target=null,marker=null,ghost=null,blank=null,frame=0,pending=null,suppressUntil=0;
 const point={x:0,y:0};
 const previewPoint=()=>({x:point.x,y:point.y-(state?.touch?96:0)});
 function clearPending(){if(pending){clearTimeout(pending.timer);pending.node.draggable=true;pending=null;}}
 function cleanup(){clearPending();cancelAnimationFrame(frame);frame=0;if(state?.node)state.node.draggable=true;const ended=Boolean(state);state=null;if(ended)selectionChange?.(null);target=null;marker?.remove();marker=null;ghost?.remove();ghost=null;blank?.remove();blank=null;document.body.classList.remove('rotation-dragging');}
 function visibleBoardAt(x,y){const pane=document.querySelector('.rotation-scroll'),element=document.elementFromPoint(x,y);return Boolean(pane&&element&&pane.contains(element));}
 function moveGhost(pane){if(!ghost||!state)return;const p=previewPoint(),inside=pane&&visibleBoardAt(p.x,p.y),size=inside?state.boardSize*(window.RotationZoom?.scale||1):state.sourceSize;Object.assign(ghost.style,{left:p.x+'px',top:p.y+'px',width:size+'px',height:size+'px'});}
 function resolve(x,y,payload){if(!host)return null;const element=document.elementFromPoint(x,y);if(!element||!host.contains(element)||!visibleBoardAt(x,y))return null;
 const line=element.closest('.line');if(!line||!host.contains(line))return null;const track=line.querySelector('.track');if(!track)return null;
 const block=track?.closest('.rotation-block');if(block?.dataset.reference==='true'){if(payload.kind==='add'&&payload.actionId==='linebreak'){const r=block.getBoundingClientRect(),pane=document.querySelector('.rotation-scroll').getBoundingClientRect();return {target:{afterSectionKey:block.dataset.sectionKey},marker:[r.left+1,Math.max(r.top+2,Math.min(r.bottom-2,pane.bottom-4)),3,Math.max(1,r.width-2)]};}return null;}
 const wrappers=track?[...track.querySelectorAll('.event-wrap')]:[];let nearest=null;
 for(const wrap of wrappers){const icon=wrap.querySelector('.icon'),r=icon.getBoundingClientRect();const distance=Math.hypot(x-(r.left+r.width/2),y-(r.top+r.height/2));if(!nearest||distance<nearest.distance)nearest={wrap,r,distance};}
 if(nearest){const {wrap,r}=nearest,after=x>=r.left+r.width/2;return {target:{entryId:Number(wrap.dataset.entryId),after},marker:[after?r.right+3:r.left-5,r.top-4,Math.max(40,r.height+8)]};}
 const r=(track||host).getBoundingClientRect();return {target:{entryId:null,after:true,sectionKey:block?.dataset.sectionKey},marker:[r.left+12,r.top+10,44]};
 }
 function locate(){if(!state)return;const p=previewPoint(),found=resolve(p.x,p.y,state.payload);target=found?.target||null;if(found){if(found.marker.length===3){const track=document.elementFromPoint(p.x,p.y)?.closest('.line')?.querySelector('.track'),lane=state.node.matches('.gcd,.wait')?'gcd':state.node.matches('.ability,.item')?'ability':null;if(track&&lane){const scale=track.getBoundingClientRect().height/track.offsetHeight;found.marker[1]=track.getBoundingClientRect().top+Number(track.dataset[lane+'GuideTop'])*scale;found.marker[2]=44*scale;}}draw(...found.marker);}else{marker?.remove();marker=null;}}
 function draw(x,y,height,width=3){if(!marker){marker=document.createElement('div');marker.className='rotation-drop-marker';document.body.append(marker);}Object.assign(marker.style,{left:x+'px',top:y+'px',height:height+'px',width:width+'px'});}
 function tick(){if(!state)return;const pane=document.querySelector('.rotation-scroll'),r=pane?.getBoundingClientRect(),p=previewPoint();if(r&&(!state.touch||state.moved)&&visibleBoardAt(p.x,p.y)){if(p.y>r.bottom-38&&p.y<r.bottom+10)pane.scrollTop+=9;else if(p.y<r.top+38&&p.y>r.top-10)pane.scrollTop-=9;}moveGhost(r);locate();frame=requestAnimationFrame(tick);}
 function begin(payload,touch,node,touchId=null){cleanup();const icon=node.querySelector('.icon'),small=['ability','item','break'].some(kind=>node.classList.contains(kind));state={payload,touch,touchId,node,start:{...point},boardSize:small?26:38,sourceSize:icon?.getBoundingClientRect().width||20};selectionChange?.(payload);if(touch)node.draggable=false;if(icon){ghost=document.createElement('div');ghost.className='rotation-drag-ghost';ghost.setAttribute('aria-hidden','true');const copy=icon.cloneNode(true);copy.querySelectorAll('.action-level').forEach(n=>n.remove());ghost.append(copy);document.body.append(ghost);moveGhost(document.querySelector('.rotation-scroll')?.getBoundingClientRect());}document.body.classList.add('rotation-dragging');frame=requestAnimationFrame(tick);}
 function finish(){const payload=state?.payload,drop=target;cleanup();suppressUntil=Math.max(suppressUntil,performance.now()+350);if(payload&&drop)commit?.(payload,drop);}
 function bind(node,payload){node.draggable=true;node.addEventListener('dragstart',event=>{if(pending||state?.touch){event.preventDefault();return;}point.x=event.clientX;point.y=event.clientY;begin(payload,false,node);blank=document.createElement('canvas');blank.width=blank.height=1;Object.assign(blank.style,{position:'fixed',left:'-10px',top:'-10px',pointerEvents:'none'});document.body.append(blank);event.dataTransfer.setDragImage(blank,0,0);event.dataTransfer.effectAllowed=payload.kind==='move'?'move':'copy';event.dataTransfer.setData('application/x-rotation-action','internal');});node.addEventListener('dragend',()=>{if(!state?.touch)cleanup();});
 node.addEventListener('touchstart',event=>{if(event.touches.length!==1){cleanup();return;}clearPending();const finger=event.changedTouches[0],start={x:finger.clientX,y:finger.clientY,id:finger.identifier,node,payload};node.draggable=false;start.timer=setTimeout(()=>{pending=null;point.x=start.x;point.y=start.y;begin(payload,true,node,start.id);},420);pending=start;},{passive:true});
 node.addEventListener('click',event=>{if(performance.now()<suppressUntil){event.preventDefault();event.stopImmediatePropagation();}},true);
 node.addEventListener('contextmenu',event=>{if(state?.touch||pending)event.preventDefault();});
 }
 // Touch events own the gesture through release; pointercancel can also mean browser gesture takeover.
 document.addEventListener('touchmove',event=>{
  const id=state?.touch?state.touchId:pending?.id,finger=[...event.changedTouches].find(t=>t.identifier===id);if(!finger)return;
  if(pending&&Math.hypot(finger.clientX-pending.x,finger.clientY-pending.y)>8)clearPending();
  if(state?.touch){if(event.cancelable)event.preventDefault();point.x=finger.clientX;point.y=finger.clientY;if(Math.hypot(point.x-state.start.x,point.y-state.start.y)>8)state.moved=true;locate();}
 },{passive:false});
 document.addEventListener('dragover',event=>{if(state&&!state.touch){point.x=event.clientX;point.y=event.clientY;}});
 document.addEventListener('touchend',event=>{
  if(pending&&[...event.changedTouches].some(t=>t.identifier===pending.id))clearPending();
  if(!state?.touch)return;const finger=[...event.changedTouches].find(t=>t.identifier===state.touchId);if(!finger)return;
  point.x=finger.clientX;point.y=finger.clientY;locate();suppressUntil=performance.now()+500;
  if(!state.moved&&Math.hypot(point.x-state.start.x,point.y-state.start.y)<=8){const payload=state.payload;cleanup();if(payload.kind==='move'&&hold)hold(payload,point.x,point.y);}else finish();
 });
 document.addEventListener('touchcancel',()=>{if(state?.touch||pending){suppressUntil=performance.now()+500;cleanup();}});
 window.addEventListener('blur',cleanup);window.addEventListener('pagehide',cleanup);document.addEventListener('keydown',event=>{if(event.key==='Escape'&&(state||pending)){cleanup();suppressUntil=performance.now()+300;}});
 function connect(element,onDrop,onHold,onSelectionChange){host=element;commit=onDrop;hold=onHold;selectionChange=onSelectionChange;host.addEventListener('dragover',event=>{if(!state)return;event.preventDefault();event.dataTransfer.dropEffect=state.payload.kind==='move'?'move':'copy';point.x=event.clientX;point.y=event.clientY;locate();});host.addEventListener('drop',event=>{if(!state)return;event.preventDefault();point.x=event.clientX;point.y=event.clientY;locate();finish();});}
 return {bind,connect,cancel:cleanup,targetAt:(x,y,payload)=>resolve(x,y,payload)?.target||null,active:()=>Boolean(state),suppressesClick:()=>performance.now()<suppressUntil};
})();
