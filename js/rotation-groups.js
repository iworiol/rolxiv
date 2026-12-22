'use strict';
// Group membership and root order only. Rotation contents and persistence belong to app.
window.RotationGroups=(()=>{
 const rotationKey=id=>'r:'+id,groupKey=id=>'g:'+id;
 const initial=rotations=>({groups:[],order:rotations.map(r=>rotationKey(r.id)),selectedGroup:null});
 function owner(state,id){return state.groups.find(g=>g.rotationIds.includes(id))||null;}
 function orderedIds(state){return state.order.flatMap(key=>key.startsWith('g:')?state.groups.find(g=>groupKey(g.id)===key)?.rotationIds||[]:[Number(key.slice(2))]);}
 function sync(state,rotations){
  const valid=new Set(rotations.map(r=>r.id)),seen=new Set();
  for(const g of state.groups)g.rotationIds=g.rotationIds.filter(id=>valid.has(id)&&!seen.has(id)&&seen.add(id));
  const keys=new Set(state.groups.map(g=>groupKey(g.id)));
  for(const id of valid)if(!seen.has(id))keys.add(rotationKey(id));
  state.order=state.order.filter(key=>keys.delete(key));state.order.push(...keys);
  if(!state.groups.some(g=>g.id===state.selectedGroup))state.selectedGroup=null;
  const map=new Map(rotations.map(r=>[r.id,r]));rotations.splice(0,rotations.length,...orderedIds(state).map(id=>map.get(id)));
  return state;
 }
 function decode(raw,rotations){
  if(raw===undefined)return initial(rotations);
  if(!raw||!Array.isArray(raw.groups)||!Array.isArray(raw.order)||raw.groups.length>2000)throw Error('グループの保存内容が不正です');
  const ids=new Set(rotations.map(r=>r.id)),groupIds=new Set(),members=new Set();
  const groups=raw.groups.map(g=>{
   if(!g||typeof g.id!=='string'||!g.id||g.id.length>100||groupIds.has(g.id)||typeof g.name!=='string'||!g.name.trim()||g.name.length>120||typeof g.note!=='string'||g.note.length>20000||typeof g.collapsed!=='boolean'||!Array.isArray(g.rotationIds))throw Error('グループの保存内容が不正です');
   groupIds.add(g.id);
   for(const id of g.rotationIds){if(!ids.has(id)||members.has(id))throw Error('グループの所属が不正です');members.add(id);}
   return {id:g.id,name:g.name,note:g.note,collapsed:g.collapsed,rotationIds:g.rotationIds.slice()};
  });
  const keys=new Set([...groups.map(g=>groupKey(g.id)),...rotations.filter(r=>!members.has(r.id)).map(r=>rotationKey(r.id))]);
  if(raw.order.length!==keys.size||raw.order.some(key=>typeof key!=='string'||!keys.delete(key))||keys.size)throw Error('グループの並び順が不正です');
  if(raw.selectedGroup!==null&&!groupIds.has(raw.selectedGroup))throw Error('選択中のグループが不正です');
  return {groups,order:raw.order.slice(),selectedGroup:raw.selectedGroup};
 }
 function add(state,id){const g={id,name:'新規グループ',note:'',collapsed:false,rotationIds:[]};state.groups.push(g);state.order.push(groupKey(id));return g;}
 function ungroup(state,id){const g=state.groups.find(g=>g.id===id);if(!g)return false;const at=state.order.indexOf(groupKey(id));state.order.splice(at,1,...g.rotationIds.map(rotationKey));state.groups.splice(state.groups.indexOf(g),1);if(state.selectedGroup===id)state.selectedGroup=null;return true;}
 function move(state,key,targetKey,after=false,zone='row'){
  if(key===targetKey)return false;
  const before=JSON.stringify([state.groups,state.order]);
  const isGroup=key.startsWith('g:'),g=isGroup?state.groups.find(g=>groupKey(g.id)===key):null;
  const id=isGroup?null:Number(key.slice(2)),source=isGroup?null:owner(state,id);
  if(isGroup&&!g||!isGroup&&!state.order.includes(key)&&!source)return false;
  const targetGroup=targetKey?.startsWith('g:')?state.groups.find(g=>groupKey(g.id)===targetKey):targetKey?owner(state,Number(targetKey.slice(2))):null;
  // Groups are root units; they cannot be inserted between another group's members.
  if(isGroup&&targetKey?.startsWith('r:')&&targetGroup)return false;
  const targetRoot=targetGroup?groupKey(targetGroup.id):targetKey;
  if(isGroup){state.order.splice(state.order.indexOf(key),1);const at=targetRoot?state.order.indexOf(targetRoot)+(after?1:0):state.order.length;state.order.splice(Math.max(0,at),0,key);}
  else{
   if(source)source.rotationIds.splice(source.rotationIds.indexOf(id),1);else state.order.splice(state.order.indexOf(key),1);
   if(targetGroup&&zone!=='before-group'&&zone!=='root-end'){
    const at=targetKey.startsWith('g:')?targetGroup.rotationIds.length:targetGroup.rotationIds.indexOf(Number(targetKey.slice(2)))+(after?1:0);
    targetGroup.rotationIds.splice(Math.max(0,at),0,id);targetGroup.collapsed=false;
   }else{const at=targetRoot?state.order.indexOf(targetRoot)+(after?1:0):state.order.length;state.order.splice(Math.max(0,at),0,key);}
  }
  return JSON.stringify([state.groups,state.order])!==before;
 }
 function assign(state,id,groupId){const target=groupId?groupKey(groupId):null;return move(state,rotationKey(id),target,true,groupId?'inside':'root-end');}
 function append(state,incoming,remap,newId){
  const groupMap=new Map(incoming.groups.map(g=>[g.id,newId()]));
  state.groups.push(...incoming.groups.map(g=>({...g,id:groupMap.get(g.id),rotationIds:g.rotationIds.map(id=>remap.get(id))})));
  state.order.push(...incoming.order.map(key=>key.startsWith('g:')?groupKey(groupMap.get(key.slice(2))):rotationKey(remap.get(Number(key.slice(2))))));
  return incoming.selectedGroup?groupMap.get(incoming.selectedGroup):null;
 }
 return {initial,decode,sync,owner,orderedIds,add,ungroup,move,assign,append,rotationKey,groupKey};
})();
