'use strict';
// Lv100侍の入力と状態のみ。DOM／保存／DPSから独立した秒単位の時計で進行する。
window.RotationSamuraiPractice=(()=>{
 const actions=new Map(SamuraiData.actions.map(a=>[a.name,a]));
 const byId=new Map(SamuraiData.actions.map(a=>[a.id,a.name]));
 const iai=['彼岸花','天下五剣','乱れ雪月花','天道五剣','天道雪月花'];
 const repeats={'天下五剣':'返し五剣','乱れ雪月花':'返し雪月花','天道五剣':'天道返し五剣','天道雪月花':'天道返し雪月花'};
 const base=name=>iai.includes(name)?'居合術':Object.values(repeats).includes(name)?'燕返し':name==='返し波切'?'奥義波切':name;
 const upgrade={'刃風':'暁風','風雅':'風光','心眼':'天眼通'};
 const costs={'必殺剣・震天':25,'必殺剣・九天':25,'必殺剣・暁天':10,'必殺剣・夜天':10,'必殺剣・紅蓮':25,'必殺剣・閃影':25,'残心':50};
 const condition={'陣風':'暁風','士風':'暁風','月光':'陣風','花車':'士風','雪風':'暁風','満月':'風光','桜花':'風光'};
 const seconds=text=>Number.parseFloat(text)||0;
 // Lv100: SkSを整数の速度補正とミリ秒へ変換し、ヘイスト適用後に表示桁へ切り捨てる。
 function gcdForSpeed(speed,haste=0){const reduction=Math.floor(130*(speed-420)/2780),milliseconds=Math.floor(2500*(1000-reduction)/1000);return Math.max(0,Math.floor(milliseconds*(100-haste)/1000)/100);}
 function timing(parameters={}){if(parameters.level!==100)return {error:'操作練習は現在Lv100の侍のみ対応しています。'};const assumed=parameters.skillSpeed===null||parameters.skillSpeed===undefined,speed=assumed?420:parameters.skillSpeed;if(!Number.isSafeInteger(speed)||speed<420)return {error:'スキルスピードを420以上で入力してください。'};const normalGcd=gcdForSpeed(speed),gcdWithFuka=gcdForSpeed(speed,13);if(gcdWithFuka<=0)return {error:'スキルスピードが計算可能な範囲を超えています。'};return {speed,assumed,normalGcd,gcdWithFuka};}
 function create({skillSpeed=420,queueWindow=.5,lock=.6,onStart=null,onComplete=null,onDamage=null}={}){if(!Number.isSafeInteger(skillSpeed)||skillSpeed<420||gcdForSpeed(skillSpeed,13)<=0)throw Error('スキルスピードが不正です。');
  let s;function reset(){s={time:0,sen:{雪:false,月:false,花:false},kenki:0,meditation:0,buffs:{},meikyo:0,combo:null,comboUntil:0,kaeshi:null,ogiUntil:0,combat:false,gcdUntil:0,lockUntil:0,cooldowns:{},cast:null,queued:null,meditate:null,last:null,log:[],message:'パッドまたは配置枠を押して実行します。'};}reset();
  const has=b=>(s.buffs[b]||0)>s.time+1e-8;
  const countSen=()=>Object.values(s.sen).filter(Boolean).length;
  const stacks=()=>has('明鏡止水')?s.meikyo:0;
  const gain=n=>{s.kenki=Math.min(100,s.kenki+n);};
  const buff=(name,duration)=>{s.buffs[name]=s.time+duration;};
  const gcdTime=()=>gcdForSpeed(skillSpeed,has('風花')?13:0);
  function resolve(value){let name=byId.get(value)||value;name=upgrade[name]||name;const root=base(name);if(root==='居合術'){const n=countSen();return n===1?'彼岸花':n===2?(has('天道')?'天道五剣':'天下五剣'):n===3?(has('天道')?'天道雪月花':'乱れ雪月花'):'居合術';}if(root==='燕返し')return has('燕返し実行可')&&s.kaeshi?s.kaeshi:'燕返し';if(root==='奥義波切')return s.ogiUntil>s.time?'返し波切':'奥義波切';if(name==='意気衝天'&&has('残心実行可'))return '残心';return name;}
  function cdKey(name){return ['必殺剣・紅蓮','必殺剣・閃影'].includes(name)?'紅蓮／閃影':name;}
  function charges(name){const max=['明鏡止水','トゥルーノース'].includes(name)?2:1;return max-(s.cooldowns[cdKey(name)]||[]).filter(t=>t>s.time+1e-8).length;}
  function remaining(name){const times=(s.cooldowns[cdKey(name)]||[]).filter(t=>t>s.time+1e-8);return charges(name)>0?0:Math.max(0,Math.min(...times)-s.time);}
  function requireState(name){if(!actions.has(name))return 'このアクションは操作練習に未対応です。';if(name==='居合術')return '閃がありません。';if(name==='燕返し')return '燕返し実行可がありません。';if(name==='奥義波切'&&!has('奥義波切実行可'))return '奥義波切実行可がありません。';if(name==='残心'&&!has('残心実行可'))return '残心実行可がありません。';if(name==='意気衝天'&&!s.combat)return '戦闘状態で使用してください。';if(name==='照破'&&s.meditation<3)return '剣圧が3必要です。';if(name==='葉隠'&&!countSen())return '閃がありません。';if(costs[name]&&s.kenki<costs[name])return '剣気が'+costs[name]+'必要です。';return '';}
  function delay(name){const a=actions.get(name);return Math.max(0,s.lockUntil-s.time,s.cast?s.cast.end-s.time:0,a?.type==='gcd'||name==='黙想'?s.gcdUntil-s.time:0,remaining(name));}
  function record(name,note=''){s.last={name,time:s.time,note};s.log.push({...s.last});if(s.log.length>40)s.log.shift();s.message=name+(note?'：'+note:'を実行しました。');}
  function complete(name){if(onDamage)onDamage({name,time:s.time,state:snapshot()});const a=actions.get(name),isIai=iai.includes(name),isRepeat=Object.values(repeats).includes(name),special=isIai||isRepeat||['奥義波切','返し波切'].includes(name),meikyo=stacks()>0,combo=(s.comboUntil>s.time?s.combo:null),success=condition[name]&&(meikyo||condition[name]===combo);
   if(costs[name])s.kenki-=costs[name];
   if(a.type==='gcd')s.combat=true;
   if(!special&&a.type==='gcd'){
    s.ogiUntil=0;
    if(name==='暁風'){gain(5);s.combo=name;}else if(name==='風光'){gain(10);s.combo=name;}else if(name==='燕飛'){gain(10);s.combo=null;delete s.buffs['燕飛効果アップ'];}else{s.combo=success&&['陣風','士風'].includes(name)?name:null;}
    s.comboUntil=s.combo?s.time+30:0;
    if(success){if(['陣風','士風'].includes(name))gain(5);else gain(name==='雪風'?15:10);if(['月光','満月'].includes(name))s.sen.月=true;if(['花車','桜花'].includes(name))s.sen.花=true;if(name==='雪風')s.sen.雪=true;if(['陣風','満月'].includes(name)||name==='月光'&&meikyo)buff('風月',40);if(['士風','桜花'].includes(name)||name==='花車'&&meikyo)buff('風花',40);}
    if(meikyo){s.meikyo--;if(!s.meikyo)delete s.buffs['明鏡止水'];}
   }
   if(isIai){s.sen={雪:false,月:false,花:false};s.meditation=Math.min(3,s.meditation+1);if(name==='彼岸花')buff('彼岸花',60);else{s.kaeshi=repeats[name];buff('燕返し実行可',30);delete s.buffs['天道'];}}
   if(isRepeat){s.kaeshi=null;delete s.buffs['燕返し実行可'];s.ogiUntil=0;}
   if(name==='明鏡止水'){s.meikyo=3;buff('明鏡止水',20);buff('天道',30);}
   if(name==='意気衝天'){gain(50);buff('奥義波切実行可',30);buff('残心実行可',30);}
   if(name==='残心')delete s.buffs['残心実行可'];
   if(name==='奥義波切'){delete s.buffs['奥義波切実行可'];s.meditation=Math.min(3,s.meditation+1);s.ogiUntil=s.time+30;}
   if(name==='返し波切')s.ogiUntil=0;
   if(name==='照破')s.meditation=0;
   if(name==='葉隠'){gain(10*countSen());s.sen={雪:false,月:false,花:false};}
   if(name==='必殺剣・夜天')buff('燕飛効果アップ',15);
   if(name==='天眼通')buff('天眼通',4);
   if(name==='黙想')s.meditate={next:s.time+3,end:s.time+15};
   if(a.id.startsWith('melee_')){const duration={内丹:0,レッグスウィープ:3,ブラッドバス:20,牽制:15,アームズレングス:6,トゥルーノース:10}[name];if(duration)buff(name,duration);}
   record(name,condition[name]&&!success?'コンボ不成立（閃の付与なし）':'');
  }
  function start(root){const name=resolve(root),error=requireState(name);if(error){s.message=error;return {ok:false,message:error};}const a=actions.get(name),gcdReadyAt=s.gcdUntil;s.meditate=null;const cd=seconds(a.recast);if(a.type==='ability'){const key=cdKey(name),times=(s.cooldowns[key]||[]).filter(t=>t>s.time+1e-8);times.push(Math.max(s.time,times.at(-1)||0)+cd);s.cooldowns[key]=times;}
   if(a.type==='gcd'||name==='黙想')s.gcdUntil=s.time+gcdTime();
   const cast=seconds(a.cast);if(cast){s.cast={name,start:s.time,end:s.time+cast};s.message=name+'を詠唱中';}else{complete(name);s.lockUntil=s.time+(['必殺剣・暁天','必殺剣・夜天'].includes(name)?.8:lock);}
   if(onStart)onStart({name,time:s.time,type:a.type,gcdReadyAt,completeAt:s.cast?.end??s.time,source:actions.get(root)?.id||root});return {ok:true,name,casting:Boolean(cast)};
  }
  function advance(to){if(!Number.isFinite(to)||to<s.time)return;let guard=0;while(guard++<1000){const next=Math.min(s.cast?.end??Infinity,s.queued?.at??Infinity,s.meditate?.next??Infinity);if(next>to+1e-8)break;s.time=Math.max(s.time,next);
    if(s.cast&&s.cast.end<=s.time+1e-8){const name=s.cast.name;s.cast=null;complete(name);s.lockUntil=s.time+.1;if(onComplete)onComplete({name,time:s.time,type:actions.get(name).type});}
    if(s.meditate&&s.meditate.next<=s.time+1e-8){if(s.combat){gain(10);s.meditation=Math.min(3,s.meditation+1);}s.meditate.next+=3;if(s.meditate.next>s.meditate.end)s.meditate=null;}
    if(s.queued&&s.queued.at<=s.time+1e-8){const q=s.queued;s.queued=null;const name=resolve(q.root),wait=delay(name);if(wait>.00001){if(s.time+wait<=q.expires+1e-8)s.queued={...q,at:s.time+wait};else s.message='先行入力の受付時間が切れました。';}else start(q.root);}
   }s.time=to;}
  function input(value,to=s.time){advance(to);const root=byId.get(value)||value,name=resolve(root),wait=delay(name);if(wait>.00001){if(wait<=queueWindow+1e-8){s.queued={root,at:s.time+wait,expires:s.time+queueWindow};s.message='先行入力：'+name;return {ok:true,queued:true,name};}s.message=remaining(name)>0?'リキャスト待ちです。':s.cast?'詠唱中です。':'GCD／硬直中です。';return {ok:false,message:s.message};}s.queued=null;return start(root);}
  function view(value){const name=resolve(value),a=actions.get(name);return {name,id:a?.id||value,reason:requireState(name),wait:delay(name),cooldown:remaining(name),recharge:(s.cooldowns[cdKey(name)]||[]).find(t=>t>s.time)!==undefined?(s.cooldowns[cdKey(name)].find(t=>t>s.time)-s.time):0,charges:charges(name),combo:Boolean(condition[name]&&(stacks()>0||s.comboUntil>s.time&&condition[name]===s.combo))};}
  function snapshot(){return structuredClone({...s,gcd:gcdTime(),meikyo:stacks(),combo:s.comboUntil>s.time?s.combo:null,buffs:Object.fromEntries(Object.entries(s.buffs).filter(([,t])=>t>s.time).map(([k,t])=>[k,t-s.time])),charges:{明鏡止水:charges('明鏡止水'),トゥルーノース:charges('トゥルーノース')}});}
  function hit(){if(has('天眼通')){delete s.buffs['天眼通'];gain(10);buff('天眼通：生',9);s.message='天眼通に成功しました。';}}
  function trainingFailure(name){const expired=key=>s.buffs[key]!==undefined&&s.buffs[key]<=s.time+1e-8;const required={'残心':'残心実行可','奥義波切':'奥義波切実行可','返し五剣':'燕返し実行可','返し雪月花':'燕返し実行可','天道返し五剣':'燕返し実行可','天道返し雪月花':'燕返し実行可','天道五剣':'天道','天道雪月花':'天道'};const key=required[name];if(key&&expired(key))return '「'+key+'」が切れたため、「'+name+'」を実行できません。';if(name==='返し波切'&&s.ogiUntil>0&&s.ogiUntil<=s.time)return '返し波切の実行可能時間が切れたため、続行できません。';if(condition[name]&&expired('明鏡止水')&&!stacks()&&!(s.comboUntil>s.time&&s.combo===condition[name]))return '「明鏡止水」が切れ、コンボ条件も満たさないため、「'+name+'」を予定どおり実行できません。';return '';}
  return {advance,input,resolve,view,trainingFailure,recast(value){const name=byId.get(value)||value;return actions.get(name)?.type==='gcd'?Math.max(0,s.gcdUntil-s.time):remaining(name);},snapshot,reset,hit,move(){if(s.cast||s.meditate){s.cast=null;s.meditate=null;s.queued=null;s.message='移動により詠唱／黙想を中断しました。';}},cancelCast(){s.queued=null;if(s.cast){s.cast=null;s.message='詠唱を中断しました。';}}};
 }
 return {create,timing,gcdForSpeed};
})();
