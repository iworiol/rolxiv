'use strict';
(()=>{
 const h=RotationCheckMelee,mudras=new Map([['天の印','天'],['地の印','地'],['人の印','人']]),arts=new Map([['風魔手裏剣',1],['火遁の術',2],['雷遁の術',2],['氷遁の術',2],['風遁の術',3],['土遁の術',3],['水遁の術',3],['劫火滅却の術',2],['氷晶乱流の術',2]]),tempo=e=>RotationSamuraiPractice.gcdForSpeed(e.speed,15);
 function combat(e){if(e.state.combat===null)e.stop('combat.unverified','設置エリアによる戦闘開始は未検証です。','Warning');if(!e.state.combat)e.stop('condition.combat','検査条件内では未戦闘です。');}
 function mode(e){return h.timed(e,'天地人').active?'tcj':e.state.mudras.length?'explicit':'short';}
 function input(e){if(e.state.mudras.length&&e.time>=e.state.mudraUntil)e.stop('mudra.time-unverified','印の6秒期限は近似時計では確認できません。','Warning');if(e.state.mudraInvalid)e.stop('mudra.failed','検査条件内で印の重複・過剰入力または別アクションによる中断があり、忍術を成立させられません。');}
 function resultFor(sequence){if(sequence.length===1)return '風魔手裏剣';return (sequence.length===2?{'天':'火遁の術','地':'雷遁の術','人':'氷遁の術'}:{'天':'風遁の術','地':'土遁の術','人':'水遁の術'})[sequence.at(-1)];}
 const b=h.build(NinjaData,(e,name,type,o)=>{
  const tcj=h.timed(e,'天地人');if(tcj.active&&!arts.has(name)){if(mudras.has(name))e.stop('mudra.tcj-unverified','天地人中の印ボタンは忍術に置換されます。実際の術名による配置を使ってください。','Warning');e.stop('mode.locked','検査条件内では天地人中のため、忍術以外を実行できません。');}
  e.state.wasHidden=!!e.state.buffs['かくれる'];if(name!=='かくれる')e.clearBuff('かくれる');
  if(e.state.mudras.length&&!mudras.has(name)&&!arts.has(name)&&name!=='忍術'){if(!e.state.mudraInvalid)e.warn('mudra.interrupted','印の途中で別アクションを実行したため、忍術は失敗する状態です。');e.state.mudraInvalid=true;}
  if(type==='gcd'&&!['月影雷獣爪','月影雷獣牙','投刃','残影鎌鼬'].includes(name))e.clearBuff('月影雷獣実行可');
 },(e,name,type,o)=>{if(type==='gcd'){if(!o.combo&&e.state.combo)e.state.comboUnknown=true;if(name!=='残影鎌鼬'&&h.timed(e,'分身の術').active){h.consume(e,'分身の術');h.gain(e,'ninki',5,100,'忍気');}}});
 function ws(name,options={},effect=()=>{}){b.add(name,{attack:true,gcd:tempo,...options},effect);}
 for(const [name,next]of [['双刃旋','start'],['血花五月雨','area']])ws(name,{combo:true},e=>{h.combo(e,null,next);h.gain(e,'ninki',5,100,'忍気');});
 ws('風断ち',{combo:true},e=>h.combo(e,['start'],'gust',()=>h.gain(e,'ninki',5,100,'忍気')));
 for(const name of ['旋風刃','強甲破点突'])ws(name,{combo:true},e=>h.combo(e,['gust'],null,()=>h.gain(e,'ninki',15,100,'忍気')));
 ws('八卦無刃殺',{combo:true},e=>h.combo(e,['area'],null,()=>h.gain(e,'ninki',5,100,'忍気')));
 ws('投刃',{},e=>h.gain(e,'ninki',5,100,'忍気'));
 for(const name of ['月影雷獣爪','月影雷獣牙'])ws(name,{},e=>{h.consume(e,'月影雷獣実行可');h.gain(e,'ninki',5,100,'忍気');if(name==='月影雷獣爪')e.warn('target.unchecked','突進先・距離・バインドは未検証です。');});
 ws('残影鎌鼬',{},e=>{h.consume(e,'残影鎌鼬実行可');h.gain(e,'ninki',10,100,'忍気');});
 for(const [name,sign]of mudras)b.add(name,{type:'gcd',gcd:.5,lock:.5,charges:2,cooldownKey:e=>e.state.mudras.length?'mudra-chain':h.timed(e,'活殺自在').active?'mudra-free':'mudra',recast:e=>e.state.lastMudraCharge?20:0},e=>{
  const first=!e.state.mudras.length;e.state.lastMudraCharge=first&&!h.timed(e,'活殺自在').active;
  if(first){e.state.mudraUntil=e.time+6;e.state.mudraInvalid=false;}else if(e.time>=e.state.mudraUntil)e.stop('mudra.time-unverified','印の6秒期限は近似時計では確認できません。','Warning');
  if(e.state.mudras.includes(sign)||e.state.mudras.length>=3)e.state.mudraInvalid=true;e.state.mudras.push(sign);
 });
 for(const [name,count]of arts)b.add(name,{type:'gcd',gcd:e=>mode(e)==='short'?count*.5+1.5:1.5,cast:e=>mode(e)==='short'?count*.5:0,completionLock:.6,charges:2,cooldownKey:e=>mode(e)==='short'&&!h.timed(e,'活殺自在').active?'mudra':'ninjutsu-free',recast:e=>e.state.artCharge?20:0,attack:name!=='土遁の術'},e=>{
  const kind=mode(e),kassatsu=h.timed(e,'活殺自在').active;e.state.artCharge=kind==='short'&&!kassatsu;
  if(kind==='tcj'){
   const step=e.state.tcjStep,candidates=e.state.tcjCandidates.filter(seq=>resultFor(seq.slice(0,step+1))===name);if(!candidates.length)e.stop('condition.ninjutsu-order','検査条件内で天地人の現在の段階から「'+name+'」に変化する印順がありません。');e.state.tcjCandidates=candidates;e.state.tcjStep++;h.consume(e,'天地人');
  }else{
   input(e);let expected=kind==='explicit'?resultFor(e.state.mudras):name;
   if(kassatsu){if(expected==='火遁の術')expected='劫火滅却の術';if(expected==='氷遁の術')expected='氷晶乱流の術';}
   if(['劫火滅却の術','氷晶乱流の術'].includes(name)&&!kassatsu)e.stop('condition.missing','検査条件内で活殺自在がありません。');if(expected!==name)h.replaced(e,expected);
   if(kassatsu)h.consume(e,'活殺自在');e.state.mudras=[];e.state.mudraInvalid=false;
  }
  if(name==='水遁の術'||name==='風遁の術')e.setBuff('忍隠',20);
  if(name==='雷遁の術'){const old=h.timed(e,'月影雷獣実行可');e.setBuff('月影雷獣実行可',30,Math.min(3,old.stacks+1));}
  if(['火遁の術','雷遁の術','氷遁の術','劫火滅却の術','氷晶乱流の術'].includes(name))e.state.shukuchiUnknown=true;
  if(name==='土遁の術'){e.setBuff('土遁の術',18);if(e.state.combat===false)e.state.combat=null;e.warn('area.unverified','土遁の範囲内・継続命中・幻影野槌・戦闘開始は未検証です。');}
 });
 b.add('忍術',{},e=>{input(e);if(!e.state.mudras.length)e.stop('condition.missing','印を指定するか、実際の忍術名を配置してください。');let actual=resultFor(e.state.mudras);if(h.timed(e,'活殺自在').active)actual=({'火遁の術':'劫火滅却の術','氷遁の術':'氷晶乱流の術'})[actual]||actual;h.replaced(e,actual);});
 b.add('活殺自在',{recast:60},e=>e.setBuff('活殺自在',15));
 b.add('天地人',{recast:120},e=>{if(h.timed(e,'天理人道実行可').active)h.replaced(e,'天理人道');if(h.timed(e,'活殺自在').active)e.stop('condition.conflict','活殺自在中は天地人を実行できません。');e.setBuff('天地人',6,3);e.setBuff('天理人道実行可',30);e.state.tcjStep=0;e.state.tcjCandidates=[['天','地','人'],['天','人','地'],['地','天','人'],['地','人','天'],['人','天','地'],['人','地','天']];});
 b.add('天理人道',{recast:1,attack:true},e=>h.consume(e,'天理人道実行可'));
 b.add('かくれる',{recast:20},e=>{if(e.state.combat===null)e.stop('combat.unverified','非戦闘状態か確認できません。','Warning');if(e.state.combat)e.stop('condition.combat','検査条件内では戦闘中のため、かくれるを実行できません。');if(e.state.wasHidden)e.clearBuff('かくれる');else e.setBuff('かくれる',Infinity);e.clearBuff('土遁の術');e.reduceCooldown('mudra',Infinity);});
 b.add('百雷銃',{recast:60,attack:true},e=>{if(h.timed(e,'忍隠').active)h.consume(e,'忍隠');else if(!e.state.wasHidden)e.stop('condition.missing','検査条件内でかくれる／忍隠がありません。');});
 b.add('命水',{recast:120},e=>{combat(e);h.consume(e,'忍隠');h.gain(e,'ninki',50,100,'忍気');e.setBuff('命水',30);});
 b.add('毒盛の術',{recast:120,attack:true},e=>{h.gain(e,'ninki',40,100,'忍気');e.setBuff('秘技実行可',30);});
 for(const [name,upgraded]of [['六道輪廻',false],['口寄せの術・大蝦蟇',false],['是生滅法',true],['口寄せの術・蝦蟇仙',true]])b.add(name,{recast:1,cooldownKey:'ninki',attack:true},e=>{if(upgraded)e.requireBuff('秘技実行可');else if(h.timed(e,'秘技実行可').active)h.replaced(e,name==='六道輪廻'?'是生滅法':'口寄せの術・蝦蟇仙');h.spend(e,'ninki',50,'忍気');if(upgraded)h.consume(e,'秘技実行可');if(['六道輪廻','是生滅法'].includes(name)&&h.timed(e,'命水').active)h.consume(e,'命水');});
 b.add('分身の術',{recast:90},e=>{h.spend(e,'ninki',50,'忍気');e.setBuff('分身の術',30,5);e.setBuff('残影鎌鼬実行可',45);});
 b.add('夢幻三段',{recast:60,attack:true});b.add('残影',{recast:120});
 b.add('縮地',{recast:60,charges:2,lock:.8},e=>{if(e.state.shukuchiUnknown)e.stop('target.unchecked','忍術による縮地のリキャストリセットは対象依存で未検証です。','Warning');e.warn('target.unchecked','移動先・距離・バインドは未検証です。');});
 b.add('幻影野槌',{},e=>e.stop('pet.unchecked','土遁内で自動発生する技です。手動配置・対象・命中は検査対象外です。','Warning'));h.roles(b);
 for(const [old,name]of Object.entries({'ぶんどる':'毒盛の術','だまし討ち':'百雷銃','終撃':'夢幻三段'}))b.alias(old,name);
 RotationCheckJobs.register('ninja',{source:'https://jp.finalfantasyxiv.com/jobguide/ninja/',sourcePatch:'7.5',checked:'2026-12-29',ruleRevision:'ninja-1',coverage:['忍気・コンボと分身5回・実行可の獲得消費','明示した印順と省略した術・共有2チャージ・活殺置換','天地人の3段と可能な印順・忍隠／秘技／雷獣'],premise:' 忍者：Patch 7.5／Lv100、忍気0・非戦闘・実行可なし・チャージ満タン、命中を仮定。WSはSkSと特性15%。印を省略した術は必要な1～3印を各0.5秒としてまとめ、術後1.5秒と共有2チャージ／20秒を検査内に計上。明示した印では重複・中断・結果の置換を検査。印は共有GCD0.5秒、天地人の術は1.5秒の近似。天地人は可能な印順を絞り3回消費し、位置移動は未検証。風遁は現行の忍隠付与で速度バフにしない。土遁の命中／継続・幻影野槌、縮地リセットの対象例外、支援・回復・威力／風纏・方向指定は未検証。期限・硬直も近似。',check:context=>RotationCheckEngine.run(context,{actions:b.actions,initial:()=>({...h.initial(),ninki:0,mudras:[],mudraUntil:0,mudraInvalid:false,lastMudraCharge:false,artCharge:false,wasHidden:false,tcjStep:0,tcjCandidates:[],shukuchiUnknown:false}),onItem:e=>{e.clearBuff('かくれる');if(e.state.mudras.length)e.state.mudraInvalid=true;if(e.state.buffs['天地人'])e.stop('mode.unverified','天地人中／期限付近のアイテム操作は未検証です。','Warning');}})});
})();
