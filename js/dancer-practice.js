'use strict';
// Lv100踊り子。時計・実行状態だけを所有し、DOM／保存／ダメージ式を持たない。
window.RotationDancerPractice=(()=>{
 const actions=new Map(DancerData.actions.map(a=>[a.name,a]));
 const byId=new Map(DancerData.actions.map(a=>[a.id,a.name]));
 const steps=Object.freeze(['薔薇のアンボワテ','小鳥のアントルシャ','緑葉のジュテ','金冠のピルエッテ']);
 const stepSlots=Object.freeze({'カスケード':0,'ウィンドミル':0,'ファウンテン':1,'ブレードシャワー':1,'リバースカスケード':2,'ライジングウィンドミル':2,'ファウンテンフォール':3,'ブラッドシャワー':3});
 const procWeapons=Object.freeze({'リバースカスケード':'対称投擲','ライジングウィンドミル':'対称投擲','ファウンテンフォール':'非対称投擲','ブラッドシャワー':'非対称投擲'});
 const required=Object.freeze({'扇の舞い【急】':'扇の舞い【急】実行可','扇の舞い【終】':'扇の舞い【終】実行可','流星の舞い':'流星の舞い実行可','ラストダンス':'ラストダンス実行可','フィニシングムーブ':'フィニシングムーブ実行可','ティラナ':'ティラナ実行可','暁の舞い':'暁の舞い実行可'});
 const officialRules=Object.freeze({
  source:'https://jp.finalfantasyxiv.com/jobguide/dancer/',patch:'7.5',checked:'2026-12-26',
  seconds:Object.freeze({'対称投擲':30,'非対称投擲':30,'対称投擲：フラリッシュ':30,'非対称投擲：フラリッシュ':30,'扇の舞い【急】実行可':30,'扇の舞い【終】実行可':30,'フィニシングムーブ実行可':30,'流星の舞い実行可':20,'ラストダンス実行可':30,'ティラナ実行可':30,'暁の舞い実行可':30,'攻めのタンゴ':20,'守りのサンバ':15,'アームズレングス':6,'プロトン':30,'スタンダードステップ':15,'テクニカルステップ':15,'インプロビゼーション':15,'インプロビゼーション：継続回復':15,'インプロビゼーション・フィニッシュ':30}),
  combo:Object.freeze({'ファウンテン':'カスケード','ブレードシャワー':'ウィンドミル'}),
  targetSeconds:Object.freeze({'レッググレイズ':10,'フットグレイズ':10}),
  procChance:.5,feathersMax:4,espritCost:50,espritBaseGain:5,espritProcGain:10,tillanaGain:50,
  enAvantCharges:3,improvTick:3,improvMax:4,
  standardBonuses:Object.freeze([0,2,5]),technicalBonuses:Object.freeze([0,1,2,3,5]),barrierBonuses:Object.freeze([5,6,7,8,10])
 });
 const userRules=Object.freeze({source:'利用者指定：未記載の実行可／強化効果は対応技の成功時に消費'});
 // ステップ順、固定乱数列、SkS式、硬直等は公式に確認した内部仕様ではない。
 const practiceAssumptions=Object.freeze({comboSeconds:30,queueWindow:.5,animationLock:.6,movementLock:.8,danceStartGcd:1.5,finishingMoveGcd:1.5,espritMax:100,seed:0xDACE,speedBase:420,speedCoefficient:130,speedDivisor:2780,procPriority:'通常投擲を先に1つ消費し、フラリッシュ由来を残す'});
 const numeric=text=>Number.parseFloat(text)||0;
 function gcdForSpeed(speed){const r=Math.floor(practiceAssumptions.speedCoefficient*(speed-practiceAssumptions.speedBase)/practiceAssumptions.speedDivisor);return Math.max(0,Math.floor(Math.floor(2500*(1000-r)/1000)/10)/100);}
 function timing(parameters={}){if(parameters.level!==100)return {error:'踊り子の操作練習は現在Lv100のみ対応しています。'};const assumed=parameters.skillSpeed===null||parameters.skillSpeed===undefined,speed=assumed?420:parameters.skillSpeed;if(!Number.isSafeInteger(speed)||speed<420||gcdForSpeed(speed)<=0)return {error:'スキルスピードを420以上の計算可能な範囲で入力してください。'};return {speed,assumed,normalGcd:gcdForSpeed(speed)};}
 function create({skillSpeed=420,queueWindow=practiceAssumptions.queueWindow,lock=practiceAssumptions.animationLock,random=null,danceSeed=Math.floor(Math.random()*4294967296),onStart=null,onComplete=null,onDamage=null}={}){
  if(timing({level:100,skillSpeed}).error)throw Error('スキルスピードが不正です。');
  if(!Number.isSafeInteger(danceSeed)||danceSeed<0||danceSeed>0xffffffff)throw Error('ダンス乱数の初期値が不正です。');
  let s,seed,danceRandomState;
  function reset(){seed=practiceAssumptions.seed;danceRandomState=danceSeed;s={time:0,gcdUntil:0,lockUntil:0,cast:null,queued:null,buffs:{},targetEffects:{},cooldowns:{},combo:null,comboUntil:0,combat:false,feathers:0,esprit:0,partner:false,dance:null,improv:null,standardBonus:0,technicalBonus:0,barrierBonus:0,last:null,log:[],message:''};}reset();
  const has=key=>(s.buffs[key]||0)>s.time+1e-8;
  const buff=(key,seconds=officialRules.seconds[key])=>{if(seconds===undefined)throw Error('未定義の踊り子効果：'+key);s.buffs[key]=s.time+seconds;};
  const proc=()=>{if(random)return random()<officialRules.procChance;seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296<officialRules.procChance;};
  // 攻略解説で確認した重複なしのランダム順。Procの乱数とは独立させる。
  function danceOrder(count){const order=[...steps];for(let i=order.length-1;i>0;i--){danceRandomState=(Math.imul(danceRandomState,1664525)+1013904223)>>>0;const j=Math.floor(danceRandomState/4294967296*(i+1));[order[i],order[j]]=[order[j],order[i]];}return order.slice(0,count);}
  const dance=()=>s.dance&&has(s.dance.name)?s.dance:null;
  const improvising=()=>s.improv&&has('インプロビゼーション')?s.improv:null;
  const gainEsprit=n=>{s.esprit=Math.min(practiceAssumptions.espritMax,s.esprit+n);};
  const raw=value=>byId.get(value)||value;
  function resolve(value){const name=raw(value),d=dance();if(d&&Object.hasOwn(stepSlots,name))return steps[stepSlots[name]];
   if(name==='スタンダードステップ'){if(d?.name===name)return 'スタンダードフィニッシュ';if(has('フィニシングムーブ実行可'))return 'フィニシングムーブ';}
   if(name==='テクニカルステップ'){if(d?.name===name)return 'テクニカルフィニッシュ';if(!d&&has('ティラナ実行可'))return 'ティラナ';}
   if(name==='テクニカルフィニッシュ'&&!d&&has('ティラナ実行可'))return 'ティラナ';
   if(name==='剣の舞い'&&has('暁の舞い実行可')&&s.esprit>=officialRules.espritCost)return '暁の舞い';
   if(name==='インプロビゼーション'&&improvising())return 'インプロビゼーション・フィニッシュ';
   if(name==='クローズドポジション'&&s.partner)return 'クローズドポジション解除';return name;}
  const cdKey=name=>name==='フィニシングムーブ'?'スタンダードステップ':name;
  const maxCharges=name=>name==='アン・アヴァン'?officialRules.enAvantCharges:1;
  const timers=name=>(s.cooldowns[cdKey(name)]||[]).filter(t=>t>s.time+1e-8);
  const charges=name=>maxCharges(name)-timers(name).length;
  const remaining=name=>charges(name)>0?0:Math.max(0,Math.min(...timers(name))-s.time);
  function requireState(name){const a=actions.get(name),d=dance();if(!a)return 'このアクションは操作練習に未対応です。';
   if(d&&!steps.includes(name)&&name!==(d.name==='スタンダードステップ'?'スタンダードフィニッシュ':'テクニカルフィニッシュ')&&!['アン・アヴァン','癒やしのワルツ','守りのサンバ'].includes(name)&&a.group!=='ロールアクション')return 'ダンスモード中は実行できません。';
   if(steps.includes(name)&&!d)return 'ダンスモードではありません。';
   if(name==='スタンダードフィニッシュ'&&d?.name!=='スタンダードステップ'||name==='テクニカルフィニッシュ'&&d?.name!=='テクニカルステップ')return '対応するダンスモードではありません。';
   const permission=required[name];if(permission&&!has(permission))return permission+'がありません。';
   const p=procWeapons[name];if(p&&!has(p)&&!has(p+'：フラリッシュ'))return p+'がありません。';
   if(['扇の舞い【序】','扇の舞い【破】'].includes(name)&&s.feathers<1)return '幻扇が必要です。';
   if(['剣の舞い','暁の舞い'].includes(name)&&s.esprit<officialRules.espritCost)return 'エスプリが50必要です。';
   if(name==='フラリッシュ'&&!s.combat)return '戦闘状態で使用してください。';
   if(name==='インプロビゼーション・フィニッシュ'&&!improvising())return 'インプロビゼーション実行中ではありません。';
   if(name==='クローズドポジション解除'&&!s.partner)return 'クローズドポジションがありません。';return '';}
  const delay=name=>Math.max(0,s.lockUntil-s.time,actions.get(name)?.type==='gcd'?s.gcdUntil-s.time:0,remaining(name));
  function stopImprov(){s.improv=null;delete s.buffs['インプロビゼーション'];}
  function apply(name){const a=actions.get(name),d=dance(),im=improvising(),combo=officialRules.combo[name]===s.combo&&s.comboUntil>s.time;
   if(onDamage)onDamage({name,time:s.time,state:snapshot()});
   if(im)stopImprov();
   const attacking=a.effect.includes('威力：')&&!steps.includes(name);if(attacking){s.combat=true;delete s.buffs['プロトン'];}
   if(Object.hasOwn(stepSlots,name)&&(has('エスプリ：スタンダード')||has('エスプリ：テクニカル')))gainEsprit(procWeapons[name]?officialRules.espritProcGain:officialRules.espritBaseGain);
   if(name==='カスケード'||name==='ウィンドミル'){s.combo=name;s.comboUntil=s.time+practiceAssumptions.comboSeconds;if(proc())buff('対称投擲');}
   if(Object.hasOwn(officialRules.combo,name)){s.combo=null;s.comboUntil=0;if(combo&&proc())buff('非対称投擲');}
   const permission=required[name];if(permission)delete s.buffs[permission];
   const p=procWeapons[name];if(p){delete s.buffs[has(p)?p:p+'：フラリッシュ'];if(proc())s.feathers=Math.min(officialRules.feathersMax,s.feathers+1);}
   if(['扇の舞い【序】','扇の舞い【破】'].includes(name)){s.feathers--;if(proc())buff('扇の舞い【急】実行可');}
   if(['剣の舞い','暁の舞い'].includes(name))s.esprit-=officialRules.espritCost;
   if(name==='ティラナ')gainEsprit(officialRules.tillanaGain);
   if(name==='攻めのタンゴ'){buff(name);buff('流星の舞い実行可');}
   if(name==='フラリッシュ')for(const key of ['対称投擲：フラリッシュ','非対称投擲：フラリッシュ','扇の舞い【急】実行可','扇の舞い【終】実行可','フィニシングムーブ実行可'])buff(key);
   if(['スタンダードステップ','テクニカルステップ'].includes(name)){buff(name);s.dance={name,order:danceOrder(name==='スタンダードステップ'?2:4),count:0};}
   if(steps.includes(name)&&d&&d.order[d.count]===name)d.count++;
   if(['スタンダードフィニッシュ','テクニカルフィニッシュ'].includes(name)){
    if(d.count>0){const standard=name==='スタンダードフィニッシュ',duration=standard?60:20;buff(name,duration);buff('エスプリ'+(standard?'：スタンダード':'：テクニカル'),duration);if(standard)s.standardBonus=officialRules.standardBonuses[d.count];else s.technicalBonus=officialRules.technicalBonuses[d.count];}
    if(name==='スタンダードフィニッシュ')buff('ラストダンス実行可');else{buff('ティラナ実行可');buff('暁の舞い実行可');}
    delete s.buffs[d.name];s.dance=null;
   }
   if(name==='フィニシングムーブ'){buff('スタンダードフィニッシュ',60);buff('エスプリ：スタンダード',60);buff('ラストダンス実行可');s.standardBonus=5;}
   if(name==='インプロビゼーション'){buff(name);buff('インプロビゼーション：継続回復');s.improv={stacks:0,next:s.time+officialRules.improvTick,end:s.time+15};}
   if(name==='インプロビゼーション・フィニッシュ'){s.barrierBonus=officialRules.barrierBonuses[im.stacks];buff(name);}
   if(['守りのサンバ','アームズレングス'].includes(name))buff(name);
   if(name==='プロトン'&&!s.combat)buff(name);
   if(name==='クローズドポジション')s.partner=true;if(name==='クローズドポジション解除')s.partner=false;
   if(officialRules.targetSeconds[name])s.targetEffects[name]=s.time+officialRules.targetSeconds[name];
   s.last={name,time:s.time,note:steps.includes(name)?(d.count+' / '+d.order.length):Object.hasOwn(officialRules.combo,name)&&!combo?'コンボ不成立':''};s.log.push({...s.last});if(s.log.length>40)s.log.shift();s.message=name+'を実行しました。';
  }
  function start(root){const name=resolve(root),error=requireState(name);if(error){s.message=error;return {ok:false,message:error};}const a=actions.get(name),gcdReadyAt=s.gcdUntil,cd=numeric(a.recast);
   if(a.type==='ability'||['スタンダードステップ','テクニカルステップ','フィニシングムーブ'].includes(name)){const key=cdKey(name),times=timers(name);times.push(Math.max(s.time,times.at(-1)||0)+cd);s.cooldowns[key]=times;}
   if(a.type==='gcd'){const fixed=steps.includes(name)?1:['スタンダードフィニッシュ','テクニカルフィニッシュ'].includes(name)?1.5:['スタンダードステップ','テクニカルステップ'].includes(name)?practiceAssumptions.danceStartGcd:name==='フィニシングムーブ'?practiceAssumptions.finishingMoveGcd:null;s.gcdUntil=s.time+(fixed??gcdForSpeed(skillSpeed));}
   apply(name);s.lockUntil=s.time+(name==='アン・アヴァン'?practiceAssumptions.movementLock:lock);
   onStart?.({name,time:s.time,type:a.type,gcdReadyAt,completeAt:s.time,source:actions.get(root)?.id||root});return {ok:true,name,casting:false};
  }
  function advance(to){if(!Number.isFinite(to)||to<s.time)return;let guard=0;while(guard++<1000){const next=Math.min(s.queued?.at??Infinity,s.improv?.next??Infinity);if(next>to+1e-8)break;s.time=Math.max(s.time,next);
    if(s.improv&&s.improv.next<=s.time+1e-8){if(s.time<s.improv.end-1e-8)s.improv.stacks=Math.min(officialRules.improvMax,s.improv.stacks+1);s.improv.next+=officialRules.improvTick;if(s.improv.next>s.improv.end)stopImprov();}
    if(s.queued&&s.queued.at<=s.time+1e-8){const q=s.queued;s.queued=null;const wait=delay(resolve(q.root));if(wait>.00001){if(s.time+wait<=q.expires+1e-8)s.queued={...q,at:s.time+wait};else s.message='先行入力の受付時間が切れました。';}else start(q.root);}
   }s.time=to;}
  function input(value,to=s.time){advance(to);const root=raw(value),name=resolve(root),wait=delay(name);if(wait>.00001){if(wait<=queueWindow+1e-8){s.queued={root,at:s.time+wait,expires:s.time+queueWindow};return {ok:true,queued:true,name};}s.message=remaining(name)>0?'リキャスト待ちです。':'GCD／硬直中です。';return {ok:false,message:s.message};}s.queued=null;return start(root);}
  function snapshot(){const buffs=Object.fromEntries(Object.entries(s.buffs).filter(([,t])=>t>s.time).map(([k,t])=>[k,t-s.time]));if(has('エスプリ：スタンダード')||has('エスプリ：テクニカル'))buffs.エスプリ=Math.max(buffs['エスプリ：スタンダード']||0,buffs['エスプリ：テクニカル']||0);delete buffs['エスプリ：スタンダード'];delete buffs['エスプリ：テクニカル'];return structuredClone({...s,gcd:gcdForSpeed(skillSpeed),combo:s.comboUntil>s.time?s.combo:null,dance:dance(),improv:improvising(),standardBonus:has('スタンダードフィニッシュ')?s.standardBonus:0,technicalBonus:has('テクニカルフィニッシュ')?s.technicalBonus:0,barrierBonus:has('インプロビゼーション・フィニッシュ')?s.barrierBonus:0,buffs,targetEffects:Object.fromEntries(Object.entries(s.targetEffects).filter(([,t])=>t>s.time).map(([k,t])=>[k,t-s.time])),charges:{'アン・アヴァン':charges('アン・アヴァン')}});}
  function view(value){const name=resolve(value),d=dance(),a=actions.get(name);return {name,id:a?.id||value,reason:requireState(name),wait:delay(name),cooldown:remaining(name),recharge:Math.max(0,(timers(name)[0]||0)-s.time),charges:charges(name),combo:!!(d&&d.order[d.count]===name||officialRules.combo[name]===s.combo&&s.comboUntil>s.time)};}
  function trainingFailure(name){const key=required[name],p=procWeapons[name],expired=k=>s.buffs[k]!==undefined&&s.buffs[k]<=s.time+1e-8;if(key&&expired(key))return '「'+key+'」が切れたため「'+name+'」を実行できません。';if(p&&!has(p)&&!has(p+'：フラリッシュ')&&(expired(p)||expired(p+'：フラリッシュ')))return '「'+p+'」が切れたため「'+name+'」を実行できません。';if((steps.includes(name)||name==='スタンダードフィニッシュ'||name==='テクニカルフィニッシュ')&&!dance())return 'ダンスモードが終了しました。';return '';}
  return {advance,input,resolve,view,snapshot,trainingFailure,reset,replayOptions:()=>({danceSeed}),planInput(value){const name=raw(value),d=dance(),next=d?.order[d.count];return actions.get(name)?.group==='ステップアクション'&&next?actions.get(next).id:value;},recast(value){const name=raw(value);return Math.max(actions.get(name)?.type==='gcd'?Math.max(0,s.gcdUntil-s.time):0,remaining(name));},move(){stopImprov();s.queued=null;},cancelCast(){s.queued=null;}};
 }
 return {create,timing,gcdForSpeed,officialRules,userRules,practiceAssumptions,steps};
})();
