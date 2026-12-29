'use strict';
// Lv100侍の入力と状態のみ。DOM／保存／DPSから独立した秒単位の時計で進行する。
window.RotationSamuraiPractice=(()=>{
 const actions=new Map(SamuraiData.actions.map(a=>[a.name,a]));
 const byId=new Map(SamuraiData.actions.map(a=>[a.id,a.name]));
 const iai=['彼岸花','天下五剣','乱れ雪月花','天道五剣','天道雪月花'];
 const repeats={'天下五剣':'返し五剣','乱れ雪月花':'返し雪月花','天道五剣':'天道返し五剣','天道雪月花':'天道返し雪月花'};
 const base=name=>iai.includes(name)?'居合術':Object.values(repeats).includes(name)?'燕返し':name==='返し波切'?'奥義波切':name;
 const upgrade={'刃風':'暁風','風雅':'風光','心眼':'天眼通'};
 // 公式の資源・コンボと、公式で内部値を確認できない練習用近似を分ける。
 const officialActionRules=Object.freeze({
  source:'https://jp.finalfantasyxiv.com/jobguide/samurai/',patch:'7.5',checked:'2026-12-26',
  costs:Object.freeze({'必殺剣・震天':25,'必殺剣・九天':25,'必殺剣・暁天':10,'必殺剣・夜天':10,'必殺剣・紅蓮':25,'必殺剣・閃影':25,'残心':50}),
  combo:Object.freeze({'陣風':'暁風','士風':'暁風','月光':'陣風','花車':'士風','雪風':'暁風','満月':'風光','桜花':'風光'}),
  directKenki:Object.freeze({'暁風':5,'風光':10,'燕飛':10,'意気衝天':50}),
  comboKenki:Object.freeze({'陣風':5,'士風':5,'月光':10,'花車':10,'雪風':15,'満月':10,'桜花':10}),
  comboSen:Object.freeze({'月光':'月','満月':'月','花車':'花','桜花':'花','雪風':'雪'}),
  charges:Object.freeze({'明鏡止水':2,'トゥルーノース':2}),
  meditationMax:3,meditateDuration:15,hagakurePerSen:10,hitKenki:10
 });
 // 実測値／公式仕様の保証ではない。変更時は計画と実行の両方を同じモデルで検査する。
 const practiceAssumptions=Object.freeze({
  comboSeconds:30,queueWindow:.5,animationLock:.6,movementLock:.8,castCompletionLock:.1,
  meditateTickSeconds:3,meditateTickKenki:10,kenkiMax:100,
  speedBase:420,speedCoefficient:130,speedDivisor:2780
 });
 const costs=officialActionRules.costs,condition=officialActionRules.combo;

 // 付与条件・効果時間は公式侍ジョブガイドのLv100 / Patch 7.5表記で再定義。
 // 公式の付与／時間と利用者指定の消費ルールはdesign/SAMURAI_BUFFS.mdに分けて記録する。
 const officialBuffRules=Object.freeze({
  source:'https://jp.finalfantasyxiv.com/jobguide/samurai/',patch:'7.5',checked:'2026-12-26',
  seconds:Object.freeze({'風月':40,'風花':40,'明鏡止水':20,'天道':30,'燕返し実行可':30,'奥義波切実行可':30,'残心実行可':30,'燕飛効果アップ':15,'天眼通':4,'天眼通：生':9,'ブラッドバス':20,'アームズレングス':6,'トゥルーノース':10}),
  targetSeconds:Object.freeze({'彼岸花':60,'レッグスウィープ':3,'牽制':15}),
  direct:Object.freeze({'明鏡止水':Object.freeze(['明鏡止水','天道']),'意気衝天':Object.freeze(['奥義波切実行可','残心実行可']),'必殺剣・夜天':Object.freeze(['燕飛効果アップ']),'天眼通':Object.freeze(['天眼通']),'ブラッドバス':Object.freeze(['ブラッドバス']),'アームズレングス':Object.freeze(['アームズレングス']),'トゥルーノース':Object.freeze(['トゥルーノース'])})
 });
 // 公式に解除条件がない実行可／強化バフは、対応技の使用で消す（利用者指定）。
 const userBuffRules=Object.freeze({
  source:'利用者指定 2026-12-26：対応する技を使った時点で消費',
  consume:Object.freeze({'天道五剣':Object.freeze(['天道']),'天道雪月花':Object.freeze(['天道']),'返し五剣':Object.freeze(['燕返し実行可']),'返し雪月花':Object.freeze(['燕返し実行可']),'天道返し五剣':Object.freeze(['燕返し実行可']),'天道返し雪月花':Object.freeze(['燕返し実行可']),'奥義波切':Object.freeze(['奥義波切実行可']),'残心':Object.freeze(['残心実行可']),'燕飛':Object.freeze(['燕飛効果アップ'])})
 });
 const seconds=text=>Number.parseFloat(text)||0;
 // 既存のSkS計算式は今回の再構築対象外。風花の13%短縮は公式効果。
 // Lv100: SkSを整数の速度補正とミリ秒へ変換し、ヘイスト適用後に表示桁へ切り捨てる。
 function gcdForSpeed(speed,haste=0){const reduction=Math.floor(practiceAssumptions.speedCoefficient*(speed-practiceAssumptions.speedBase)/practiceAssumptions.speedDivisor),milliseconds=Math.floor(2500*(1000-reduction)/1000);return Math.max(0,Math.floor(milliseconds*(100-haste)/1000)/100);}
 function timing(parameters={}){if(parameters.level!==100)return {error:'操作練習は現在Lv100の侍のみ対応しています。'};const assumed=parameters.skillSpeed===null||parameters.skillSpeed===undefined,speed=assumed?420:parameters.skillSpeed;if(!Number.isSafeInteger(speed)||speed<420)return {error:'スキルスピードを420以上で入力してください。'};const normalGcd=gcdForSpeed(speed),gcdWithFuka=gcdForSpeed(speed,13);if(gcdWithFuka<=0)return {error:'スキルスピードが計算可能な範囲を超えています。'};return {speed,assumed,normalGcd,gcdWithFuka};}
 function create({skillSpeed=420,queueWindow=practiceAssumptions.queueWindow,lock=practiceAssumptions.animationLock,onStart=null,onComplete=null,onDamage=null}={}){if(!Number.isSafeInteger(skillSpeed)||skillSpeed<420||gcdForSpeed(skillSpeed,13)<=0)throw Error('スキルスピードが不正です。');
  let s;function reset(){s={time:0,sen:{雪:false,月:false,花:false},kenki:0,meditation:0,buffs:{},targetEffects:{},meikyo:0,combo:null,comboUntil:0,kaeshi:null,ogiReady:false,combat:false,gcdUntil:0,lockUntil:0,cooldowns:{},cast:null,queued:null,meditate:null,last:null,log:[],message:'パッドまたは配置枠を押して実行します。'};}reset();
  const has=b=>(s.buffs[b]||0)>s.time+1e-8;
  const countSen=()=>Object.values(s.sen).filter(Boolean).length;
  const stacks=()=>has('明鏡止水')?s.meikyo:0;
  const gain=n=>{s.kenki=Math.min(practiceAssumptions.kenkiMax,s.kenki+n);};
  const buff=name=>{const duration=officialBuffRules.seconds[name];if(duration===undefined)throw Error('未定義の公式バフ：'+name);s.buffs[name]=s.time+duration;};
  const targetEffect=name=>{s.targetEffects[name]=s.time+officialBuffRules.targetSeconds[name];};
  function applyOfficialBuffs(name,{success,meikyo,isIai}){for(const key of officialBuffRules.direct[name]||[])buff(key);if(success){if(['陣風','満月'].includes(name)||name==='月光'&&meikyo)buff('風月');if(['士風','桜花'].includes(name)||name==='花車'&&meikyo)buff('風花');}if(isIai&&name!=='彼岸花')buff('燕返し実行可');if(officialBuffRules.targetSeconds[name]!==undefined)targetEffect(name);}
  const gcdTime=()=>gcdForSpeed(skillSpeed,has('風花')?13:0);
  function resolve(value){let name=byId.get(value)||value;name=upgrade[name]||name;const root=base(name);if(root==='居合術'){const n=countSen();return n===1?'彼岸花':n===2?(has('天道')?'天道五剣':'天下五剣'):n===3?(has('天道')?'天道雪月花':'乱れ雪月花'):'居合術';}if(root==='燕返し')return has('燕返し実行可')&&s.kaeshi?s.kaeshi:'燕返し';if(root==='奥義波切')return s.ogiReady?'返し波切':'奥義波切';if(name==='意気衝天'&&has('残心実行可'))return '残心';return name;}
  function cdKey(name){return ['必殺剣・紅蓮','必殺剣・閃影'].includes(name)?'紅蓮／閃影':name;}
  function charges(name){const max=officialActionRules.charges[name]||1;return max-(s.cooldowns[cdKey(name)]||[]).filter(t=>t>s.time+1e-8).length;}
  function remaining(name){const times=(s.cooldowns[cdKey(name)]||[]).filter(t=>t>s.time+1e-8);return charges(name)>0?0:Math.max(0,Math.min(...times)-s.time);}
  function requireState(name){if(!actions.has(name))return 'このアクションは操作練習に未対応です。';if(name==='居合術')return '閃がありません。';if(name==='燕返し')return '燕返し実行可がありません。';if(name==='奥義波切'&&!has('奥義波切実行可'))return '奥義波切実行可がありません。';if(name==='残心'&&!has('残心実行可'))return '残心実行可がありません。';if(name==='意気衝天'&&!s.combat)return '戦闘状態で使用してください。';if(name==='照破'&&s.meditation<3)return '剣圧が3必要です。';if(name==='葉隠'&&!countSen())return '閃がありません。';if(costs[name]&&s.kenki<costs[name])return '剣気が'+costs[name]+'必要です。';return '';}
  function delay(name){const a=actions.get(name);return Math.max(0,s.lockUntil-s.time,s.cast?s.cast.end-s.time:0,a?.type==='gcd'||name==='黙想'?s.gcdUntil-s.time:0,remaining(name));}
  function record(name,note=''){s.last={name,time:s.time,note};s.log.push({...s.last});if(s.log.length>40)s.log.shift();s.message=name+(note?'：'+note:'を実行しました。');}
  // 成功した実行の完了時に消費する。詠唱中断では消費しない。
  function complete(name){if(onDamage)onDamage({name,time:s.time,state:snapshot()});const a=actions.get(name),isIai=iai.includes(name),isRepeat=Object.values(repeats).includes(name),special=isIai||isRepeat||['奥義波切','返し波切'].includes(name),meikyo=stacks()>0,combo=(s.comboUntil>s.time?s.combo:null),success=condition[name]&&(meikyo||condition[name]===combo);
   if(costs[name])s.kenki-=costs[name];
   if(a.type==='gcd')s.combat=true;
   if(officialActionRules.directKenki[name])gain(officialActionRules.directKenki[name]);
   if(!special&&a.type==='gcd'){
    if(name==='暁風'||name==='風光'){s.combo=name;}else if(name==='燕飛'){s.combo=null;}else{s.combo=success&&['陣風','士風'].includes(name)?name:null;}
    s.comboUntil=s.combo?s.time+practiceAssumptions.comboSeconds:0;
    if(success){gain(officialActionRules.comboKenki[name]);const sen=officialActionRules.comboSen[name];if(sen)s.sen[sen]=true;}
   }
   if(isIai){s.sen={雪:false,月:false,花:false};s.meditation=Math.min(officialActionRules.meditationMax,s.meditation+1);if(name!=='彼岸花')s.kaeshi=repeats[name];}
   if(isRepeat)s.kaeshi=null;
   if(name==='明鏡止水')s.meikyo=3;
   if(name==='奥義波切'){s.meditation=Math.min(officialActionRules.meditationMax,s.meditation+1);s.ogiReady=true;}
   if(name==='返し波切')s.ogiReady=false;
   if(name==='照破')s.meditation=0;
   if(name==='葉隠'){gain(officialActionRules.hagakurePerSen*countSen());s.sen={雪:false,月:false,花:false};}
   if(name==='黙想')s.meditate={next:s.time+practiceAssumptions.meditateTickSeconds,end:s.time+officialActionRules.meditateDuration};
   for(const key of userBuffRules.consume[name]||[])delete s.buffs[key];
   if(meikyo&&a.type==='gcd'&&!special){s.meikyo--;if(!s.meikyo)delete s.buffs['明鏡止水'];}
   applyOfficialBuffs(name,{success,meikyo,isIai});
   record(name,condition[name]&&!success?'コンボ不成立（閃の付与なし）':'');
  }
  function start(root){const name=resolve(root),error=requireState(name);if(error){s.message=error;return {ok:false,message:error};}const a=actions.get(name),gcdReadyAt=s.gcdUntil;s.meditate=null;const cd=seconds(a.recast);if(a.type==='ability'){const key=cdKey(name),times=(s.cooldowns[key]||[]).filter(t=>t>s.time+1e-8);times.push(Math.max(s.time,times.at(-1)||0)+cd);s.cooldowns[key]=times;}
   if(a.type==='gcd'||name==='黙想')s.gcdUntil=s.time+gcdTime();
   const cast=seconds(a.cast)*(has('風花')?.87:1);if(cast){s.cast={name,start:s.time,end:s.time+cast};s.message=name+'を詠唱中';}else{complete(name);s.lockUntil=s.time+(['必殺剣・暁天','必殺剣・夜天'].includes(name)?practiceAssumptions.movementLock:lock);}
   if(onStart)onStart({name,time:s.time,type:a.type,gcdReadyAt,completeAt:s.cast?.end??s.time,source:actions.get(root)?.id||root});return {ok:true,name,casting:Boolean(cast)};
  }
  function advance(to){if(!Number.isFinite(to)||to<s.time)return;let guard=0;while(guard++<1000){const next=Math.min(s.cast?.end??Infinity,s.queued?.at??Infinity,s.meditate?.next??Infinity);if(next>to+1e-8)break;s.time=Math.max(s.time,next);
    if(s.cast&&s.cast.end<=s.time+1e-8){const name=s.cast.name;s.cast=null;complete(name);s.lockUntil=s.time+practiceAssumptions.castCompletionLock;if(onComplete)onComplete({name,time:s.time,type:actions.get(name).type});}
    if(s.meditate&&s.meditate.next<=s.time+1e-8){if(s.combat){gain(practiceAssumptions.meditateTickKenki);s.meditation=Math.min(officialActionRules.meditationMax,s.meditation+1);}s.meditate.next+=practiceAssumptions.meditateTickSeconds;if(s.meditate.next>s.meditate.end)s.meditate=null;}
    if(s.queued&&s.queued.at<=s.time+1e-8){const q=s.queued;s.queued=null;const name=resolve(q.root),wait=delay(name);if(wait>.00001){if(s.time+wait<=q.expires+1e-8)s.queued={...q,at:s.time+wait};else s.message='先行入力の受付時間が切れました。';}else start(q.root);}
   }s.time=to;}
  function input(value,to=s.time){advance(to);const root=byId.get(value)||value,name=resolve(root),wait=delay(name);if(wait>.00001){if(wait<=queueWindow+1e-8){s.queued={root,at:s.time+wait,expires:s.time+queueWindow};s.message='先行入力：'+name;return {ok:true,queued:true,name};}s.message=remaining(name)>0?'リキャスト待ちです。':s.cast?'詠唱中です。':'GCD／硬直中です。';return {ok:false,message:s.message};}s.queued=null;return start(root);}
  function view(value){const name=resolve(value),a=actions.get(name);return {name,id:a?.id||value,reason:requireState(name),wait:delay(name),cooldown:remaining(name),recharge:(s.cooldowns[cdKey(name)]||[]).find(t=>t>s.time)!==undefined?(s.cooldowns[cdKey(name)].find(t=>t>s.time)-s.time):0,charges:charges(name),combo:Boolean(condition[name]&&(stacks()>0||s.comboUntil>s.time&&condition[name]===s.combo))};}
  function snapshot(){return structuredClone({...s,gcd:gcdTime(),meikyo:stacks(),combo:s.comboUntil>s.time?s.combo:null,buffs:Object.fromEntries(Object.entries(s.buffs).filter(([,t])=>t>s.time).map(([k,t])=>[k,t-s.time])),targetEffects:Object.fromEntries(Object.entries(s.targetEffects).filter(([,t])=>t>s.time).map(([k,t])=>[k,t-s.time])),charges:{明鏡止水:charges('明鏡止水'),トゥルーノース:charges('トゥルーノース')}});}
  function hit(){if(has('天眼通')){delete s.buffs['天眼通'];gain(officialActionRules.hitKenki);buff('天眼通：生');s.message='天眼通に成功しました。';}}
  function trainingFailure(name){const expired=key=>s.buffs[key]!==undefined&&s.buffs[key]<=s.time+1e-8;const required={'残心':'残心実行可','奥義波切':'奥義波切実行可','返し五剣':'燕返し実行可','返し雪月花':'燕返し実行可','天道返し五剣':'燕返し実行可','天道返し雪月花':'燕返し実行可','天道五剣':'天道','天道雪月花':'天道'};const key=required[name];if(key&&expired(key))return '「'+key+'」が切れたため、「'+name+'」を実行できません。';if(condition[name]&&expired('明鏡止水')&&!stacks()&&!(s.comboUntil>s.time&&s.combo===condition[name]))return '「明鏡止水」が切れ、コンボ条件も満たさないため、「'+name+'」を予定どおり実行できません。';return '';}
  // 編集盤面のテンポ推定用。硬直・CD待ちを挿入せず、条件が成立した技だけ状態を進める。
  function timingStep(value,to){advance(to);const name=resolve(value),gcd=gcdTime();const error=requireState(name);if(!error)complete(name);return {gcd,error};}
  return {advance,input,resolve,view,trainingFailure,timingStep,recast(value){const name=byId.get(value)||value;return actions.get(name)?.type==='gcd'?Math.max(0,s.gcdUntil-s.time):remaining(name);},snapshot,reset,hit,move(){if(s.cast||s.meditate){s.cast=null;s.meditate=null;s.queued=null;s.message='移動により詠唱／黙想を中断しました。';}},cancelCast(){s.queued=null;if(s.cast){s.cast=null;s.message='詠唱を中断しました。';}}};
 }
 return {create,timing,gcdForSpeed,officialBuffRules,userBuffRules,officialActionRules,practiceAssumptions};
})();
