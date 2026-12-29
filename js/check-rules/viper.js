'use strict';
(()=>{
 const h=RotationCheckMelee;
 const generations=['壱','弐','参','肆'],ancestral=new Set(['祖霊降ろし','祖霊の大蛇牙',...generations.map(n=>'祖霊の牙【'+n+'】')]);
 const b=h.build(ViperData,(e,name,type,o)=>{
  if(type==='gcd'){
   if(h.timed(e,'霊力').active&&!ancestral.has(name))e.stop('mode.unverified','霊力中の通常技への置換・継続は未検証です。','Warning');
   if(e.state.tail)e.state.tail.interrupted=true;
   if(!o.normal&&e.state.normalStage)e.state.normalUnknown=true;
   if(!o.dread&&e.state.dreadStage)e.state.dreadUnknown=true;
  }
 });
 // 固有WSは公式表示値の近似。通常WSだけ疾速15%を既存の速度式へ渡す。
 const tempo=e=>RotationSamuraiPractice.gcdForSpeed(e.speed,h.timed(e,'疾速').active?15:0);
 function ws(name,options={},effect=()=>{}){b.add(name,{attack:true,gcd:tempo,...options},effect);}
 function chain(e,key){const s=e.state;if(s[key+'Unknown']||s[key+'Stage']&&s[key+'Until']<=e.time)e.stop('chain.unverified','派生の継続・期限は未検証のため、この位置以降は未検査です。','Warning');}
 function setChain(e,key,stage,family,last=null){Object.assign(e.state,{[key+'Stage']:stage,[key+'Family']:family,[key+'Last']:last,[key+'Until']:e.time+30,[key+'Unknown']:false});}
 function tail(e,names){e.state.tail={names,used:[],until:e.time+30,interrupted:false};}
 function gainGauge(e,n){h.gain(e,'gauge',n,100,'霊力ゲージ');}
 for(const family of ['牙','大牙']){
  for(const suffix of ['咬創','穿裂'])ws('壱の'+family+'【'+suffix+'】',{normal:true},e=>{
   chain(e,'normal');if(e.state.normalStage){if(e.state.normalFamily!==family)e.stop('chain.unverified','単体／範囲の途中切替による置換状態は未検証です。','Warning');h.replaced(e,'弐または参の'+family);}
   setChain(e,'normal',1,family);
  });
  for(const suffix of ['猛襲','疾速'])ws('弐の'+family+'【'+suffix+'】',{normal:true},e=>{
   chain(e,'normal');if(e.state.normalStage!==1||e.state.normalFamily!==family)e.stop('condition.missing','検査条件内で壱の'+family+'の命中がありません。');
   e.setBuff(suffix,40);setChain(e,'normal',2,family,suffix);
  });
 }
 for(const [name,previous]of [['参の牙【側撃】','猛襲'],['参の牙【側裂】','猛襲'],['参の牙【背撃】','疾速'],['参の牙【背裂】','疾速'],['参の大牙【乱撃】',null],['参の大牙【乱裂】',null]])ws(name,{normal:true},e=>{
  chain(e,'normal');const family=name.includes('大牙')?'大牙':'牙';if(e.state.normalStage!==2||e.state.normalFamily!==family||previous&&e.state.normalLast!==previous)e.stop('condition.missing','検査条件内で対応する弐の'+family+'の命中がありません。');
  setChain(e,'normal',0,null);gainGauge(e,10);tail(e,[family==='牙'?'蛇尾撃':'蛇尾閃']);
 });
 ws('飛蛇の牙');
 for(const family of ['蛇','大蛇']){
  ws('壱の'+family+'【強砕】',{recast:40,charges:2,cooldownKey:'dread',dread:true},e=>{
   chain(e,'dread');if(e.state.dreadStage)h.replaced(e,'弐の'+family);
   h.gain(e,'rattling',1,3,'飛蛇の魂');setChain(e,'dread',1,family);
  });
  for(const suffix of ['猛襲','疾速'])ws('弐の'+family+'【'+suffix+'】',{gcd:3,dread:true},e=>{
   chain(e,'dread');if(!e.state.dreadStage||e.state.dreadFamily!==family||e.state.dreadLast===suffix)e.stop('condition.missing','検査条件内で対応する壱の'+family+'、または反対の弐の'+family+'の実行がありません。');
   const stage=e.state.dreadStage===1?2:0;e.setBuff(suffix,40);gainGauge(e,5);setChain(e,'dread',stage,stage?family:null,suffix);
   tail(e,family==='蛇'?['双牙連撃','双牙乱撃']:['双牙連閃','双牙乱閃']);
  });
 }
 ws('飛蛇の尾',{gcd:3.5},e=>{h.spend(e,'rattling',1,'飛蛇の魂');tail(e,['飛蛇連尾撃','飛蛇乱尾撃']);});
 b.add('蛇の霊気',{recast:120},e=>{if(!e.state.combat)e.stop('condition.combat','検査条件内では未戦闘です。蛇の霊気は戦闘状態が必要です。');h.gain(e,'rattling',1,3,'飛蛇の魂');e.setBuff('祖霊降ろし実行可',30);});
 ws('祖霊降ろし',{gcd:2.2},e=>{
  if(h.timed(e,'霊力').active)h.replaced(e,'祖霊の大蛇牙');
  if(h.timed(e,'祖霊降ろし実行可').active)e.stop('resource.free-unverified','祖霊降ろし実行可による霊力ゲージ消費変更は未検証です。','Warning');
  h.spend(e,'gauge',50,'霊力ゲージ');e.setBuff('霊力',30,5);
 });
 for(const n of generations)ws('祖霊の牙【'+n+'】',{gcd:2},e=>{h.consume(e,'霊力');tail(e,['祖霊の蛇【'+n+'】']);});
 ws('祖霊の大蛇牙',{gcd:3},e=>{e.requireBuff('霊力');e.clearBuff('霊力');});
 function follow(e,name){
  const t=e.state.tail;
  if(t&&(t.interrupted||t.until<=e.time))e.stop('followup.unverified','追撃の直前条件・継続時間は未検証です。','Warning');
  if(!t||!t.names.includes(name)||t.used.includes(name))e.stop('condition.missing','検査条件内で「'+name+'」の追撃実行可がありません（未付与または消費済み）。');
  t.used.push(name);if(t.used.length===t.names.length)e.state.tail=null;
 }
 const follows=['蛇尾撃','蛇尾閃','双牙連撃','双牙乱撃','双牙連閃','双牙乱閃','飛蛇連尾撃','飛蛇乱尾撃',...generations.map(n=>'祖霊の蛇【'+n+'】')];
 for(const name of follows)b.add(name,{attack:true,recast:1,cooldownKey:'follow:'+(['蛇尾撃','蛇尾閃'].includes(name)||name.startsWith('祖霊')?'tail':name.startsWith('双牙連')||name==='飛蛇連尾撃'?'left':'right')},e=>follow(e,name));
 for(const [name,side]of [['蛇尾術','tail'],['双牙連術','left'],['双牙乱術','right']])b.add(name,{},e=>{
  const t=e.state.tail;if(t&&(t.interrupted||t.until<=e.time))e.stop('followup.unverified','置換先の追撃継続は未検証です。','Warning');
  const actual=t?.names.find(n=>!t.used.includes(n)&&(side==='tail'?n==='蛇尾撃'||n==='蛇尾閃'||n.startsWith('祖霊'):side==='left'?n.startsWith('双牙連')||n==='飛蛇連尾撃':n.startsWith('双牙乱')||n==='飛蛇乱尾撃'));
  if(actual)h.replaced(e,actual);e.stop('condition.missing','検査条件内で対応する追撃の実行可がありません。');
 });
 b.add('蛇行',{recast:30,charges:3,lock:.8},e=>e.warn('target.unchecked','移動先・対象・距離・バインドは未検証です。'));h.roles(b);
 RotationCheckJobs.register('viper',{
  source:'https://jp.finalfantasyxiv.com/jobguide/viper/',sourcePatch:'7.5',checked:'2026-12-29',ruleRevision:'viper-1',coverage:['通常／範囲・強砕の段階と置換','霊力ゲージ／飛蛇の魂・祖霊降ろし・追撃の付与と消費','疾速の通常GCD・共有CD／チャージ'],
  premise:' ヴァイパー：Patch 7.5／Lv100、開始ゲージ／飛蛇の魂0・非戦闘・実行可なし・チャージ満タン、攻撃命中を仮定。通常WSは回しのSkSと疾速15%を付与前の状態で計算。固有WSの2／2.2／3／3.5秒と強砕CD40秒は表示値近似で、速度による詳細な短縮は未対応。派生／追撃の継続30秒・硬直0.6秒／移動0.8秒も近似。別WS後の継続、単体／範囲の途中切替、祖霊降ろし実行可による消費変更はWarning停止。祖霊の牙の順序は威力条件であり実行不能Errorにしない。方向指定・威力／強化威力・対象／移動／支援／回復は未検証。',
  check:context=>RotationCheckEngine.run(context,{actions:b.actions,initial:()=>({...h.initial(),gauge:0,rattling:0,normalStage:0,normalFamily:null,normalLast:null,normalUnknown:false,normalUntil:0,dreadStage:0,dreadFamily:null,dreadLast:null,dreadUnknown:false,dreadUntil:0,tail:null})})
 });
})();
