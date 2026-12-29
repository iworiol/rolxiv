'use strict';
(()=>{
 const h=RotationCheckCaster,cycle=['ソルバハムート','バハムート','ソルバハムート','フェニックス'];
 function sync(e){const s=e.state;if(s.demi&&e.time>=s.demiUntil){s.expiredDemi=s.demi;s.demi=null;s.carb=true;e.warn('time.assumed','デミ召喚の15秒終了・カーバンクル復帰は近似時計です。終了後のデミ専用技は確定判定しません。');}}
 function pet(e){if(e.state.elementPetUnknown)e.stop('pet.unverified','エギ召喚後のカーバンクル復帰時刻は未検証です。次の召喚・ペット条件に依存する後続は未検査です。','Warning');if(!e.state.carb)e.stop('condition.missing','検査条件内でカーバンクルが存在しません。');}
 function demi(e,kind){if(e.state.demi!==kind){if(e.state.expiredDemi===kind)e.stop('time.assumed','デミ召喚の終了は近似時刻のため、この専用技の条件を確認できません。','Warning');if(e.state.demi)h.replaced(e,e.state.demi+'の専用技');e.stop('condition.missing','検査条件内で'+kind+'が召喚されていません。');}}
 function regular(e){if(e.state.demi)h.replaced(e,e.state.demi==='フェニックス'?'霊泉の炎／煉獄の炎':e.state.demi==='バハムート'?'アストラルインパルス／アストラルフレア':'アンブラルインパルス／アンブラルフレア');}
 const b=h.build(SummonerData,{sync});
 b.spell('ルインガ',{cast:1.5,mp:300,attack:true,before:regular});b.spell('トライディザスター',{cast:1.5,mp:300,attack:true,before:regular});
 b.spell('フィジク',{cast:1.5,mp:400,heal:true});b.spell('リザレク',{cast:8,mp:2400,heal:true});
 b.spell('サモン・カーバンクル',{cast:1.5,mp:400},e=>{if(e.state.demi||e.state.elementPetUnknown)e.stop('pet.unverified','召喚中のカーバンクル再召喚・復帰条件は未検証です。','Warning');e.state.carb=true;});
 b.add('守りの光',{recast:60,charges:2},pet);
 for(const name of ['エナジードレイン','エナジーサイフォン'])b.add(name,{recast:60,cooldownKey:'energy',attack:true},e=>{h.gain(e,'flow',2,2,'エーテルフロー');e.setBuff('ルインジャ実行可',60);});
 for(const name of ['ミアズマノヴァ','ペインフレア'])b.add(name,{recast:1,attack:true},e=>h.spend(e,'flow',1,'エーテルフロー'));
 b.spell('ルインジャ',{mp:400,attack:true},e=>h.consume(e,'ルインジャ実行可'));
 b.add('シアリングライト',{recast:120},e=>e.setBuff('シアリングスパーク実行可',30));b.add('シアリングスパーク',{recast:1,attack:true},e=>h.consume(e,'シアリングスパーク実行可'));
 b.add('ルクス・ソラリス',{recast:60,heal:true},e=>h.consume(e,'ルクス・ソラリス実行可'));
 for(const kind of ['バハムート','フェニックス','ソルバハムート'])b.spell('サモン・'+kind,{recast:60,cooldownKey:'demi',attack:true},e=>{pet(e);if(cycle[e.state.cycle]!==kind)h.replaced(e,'サモン・'+cycle[e.state.cycle]);e.state.cycle=(e.state.cycle+1)%4;e.state.carb=false;e.state.demi=kind;e.state.expiredDemi=null;e.state.demiUntil=e.time+15;e.state.gems=new Set(['fire','earth','wind']);for(const key of ['火属性エーテル','土属性エーテル','風属性エーテル','クリムゾンサイクロン実行可','クリムゾンストライク実行可','マウンテンバスター実行可','スリップストリーム実行可'])e.clearBuff(key);if(kind==='ソルバハムート')e.setBuff('ルクス・ソラリス実行可',30);});
 for(const [kind,names,flow,enkindle]of [['バハムート',['アストラルインパルス','アストラルフレア'],'デスフレア','エンキンドル・バハムート'],['フェニックス',['霊泉の炎','煉獄の炎'],'再生の炎','エンキンドル・フェニックス'],['ソルバハムート',['アンブラルインパルス','アンブラルフレア'],'ソルフレア','エンキンドル・ソルバハムート']]){
  for(const name of names)b.spell(name,{mp:300,attack:true,before:e=>demi(e,kind)});
  b.add(flow,{recast:20,cooldownKey:'astralflow',attack:kind!=='フェニックス',heal:kind==='フェニックス'},e=>demi(e,kind));
  b.add(enkindle,{recast:20,cooldownKey:'enkindle',attack:true},e=>demi(e,kind));
 }
 const elements=[['fire','イフリート','ルビー','火',2,2.8,3,'クリムゾンサイクロン実行可'],['earth','タイタン','トパーズ','土',4,0,2.5,null],['wind','ガルーダ','エメラルド','風',4,0,1.5,'スリップストリーム実行可']];
 for(const [kind,petName,prefix,label,count,cast,gcd,ready]of elements){
  b.spell('サモン・'+petName+'II',{attack:true},e=>{pet(e);if(!e.state.gems.has(kind))e.stop('condition.missing','検査条件内で'+label+'属性の召喚実行可がありません。');e.state.gems.delete(kind);e.state.elementPetUnknown=true;for(const key of ['火属性エーテル','土属性エーテル','風属性エーテル','クリムゾンサイクロン実行可','クリムゾンストライク実行可','マウンテンバスター実行可','スリップストリーム実行可'])e.clearBuff(key);e.setBuff(label+'属性エーテル',30,count);if(ready)e.setBuff(ready,Infinity);});
  for(const suffix of ['リチュアル','カタストロフィ'])b.spell(prefix+'・'+suffix,{cast,gcd,mp:300,attack:true,before:e=>e.requireBuff(label+'属性エーテル')},e=>{h.consume(e,label+'属性エーテル');if(kind==='earth')e.setBuff('マウンテンバスター実行可',30);});
 }
 b.spell('クリムゾンサイクロン',{attack:true},e=>{h.consume(e,'クリムゾンサイクロン実行可');e.setBuff('クリムゾンストライク実行可',30);e.warn('target.unchecked','突進の対象・距離・バインドは未検証です。');});
 b.spell('クリムゾンストライク',{attack:true},e=>h.consume(e,'クリムゾンストライク実行可'));
 b.add('マウンテンバスター',{recast:1,attack:true},e=>h.consume(e,'マウンテンバスター実行可'));
 b.spell('スリップストリーム',{cast:3,gcd:3.5,attack:true},e=>h.consume(e,'スリップストリーム実行可'));
 for(const name of ['ジェムシャイン','ジェムブリリアンス','アストラルフロウ'])b.add(name,{},e=>h.replaced(e,name==='アストラルフロウ'?'現在の召喚に対応する派生技':'現在の属性エーテルに対応するリチュアル／カタストロフィ'));
 for(const name of ['ウィルムウェーブ','アク・モーン','不死鳥の翼','火焔','リヴァレーション','光芒','エクソダス'])b.add(name,{},e=>e.stop('pet.unchecked','ペットが実行する技の発生・時刻・手動配置は検査対象外です。','Warning'));
 for(const a of SummonerData.actions.filter(a=>a.group==='ペットアクション'))b.addId(a.id,{},e=>e.stop('pet.unchecked','ペット側の技です。プレイヤー側の「守りの光」を使用してください。','Warning'));
 h.roles(b);
 for(const [old,name]of Object.entries({'ルイン':'ルインガ','ルインラ':'ルインガ','アウトバースト':'トライディザスター','ミアズマバースト':'ミアズマノヴァ'}))b.alias(old,name);
 for(const [kind,petName,prefix]of elements){for(const old of ['サモン・'+({'fire':'ルビー','earth':'トパーズ','wind':'エメラルド'}[kind]),'サモン・'+petName])b.alias(old,'サモン・'+petName+'II');for(const suffix of ['ルイン','ルインラ','ルインガ'])b.alias(prefix+'・'+suffix,prefix+'・リチュアル');for(const suffix of ['アウトバースト','ディザスター'])b.alias(prefix+'・'+suffix,prefix+'・カタストロフィ');}
 for(const old of ['エーテルチャージ','トランス・バハムート'])b.add(old,{recast:60,cooldownKey:'demi',attack:true},e=>b.actions.get(SummonerData.actions.find(a=>a.name==='サモン・'+cycle[e.state.cycle]).id).execute(e));
 RotationCheckJobs.register('summoner',{source:'https://jp.finalfantasyxiv.com/jobguide/summoner/',sourcePatch:'7.5',checked:'2026-12-29',ruleRevision:'summoner-1',coverage:['エーテルフロー2回・ルインジャ／スパーク実行可','Lv100デミ召喚順・共有CDと召喚中の置換技','三属性の召喚権・エーテル回数・派生とペット技の分離'],premise:' 召喚士：Patch 7.5／Lv100、MP10000・カーバンクルなし・フロー／召喚権0・非戦闘・チャージ満タン。Lv100の開始召喚順はソル→バハ→ソル→フェニックス。命中を仮定。デミ召喚15秒と復帰は近似時計、期限後の専用技はWarning。エギ後のカーバンクル復帰時刻は未検証のため次のペット依存で中断。三属性エーテル30秒、回数と派生を消費。ペット自動技は手動技と分離しWarning。旧エーテルチャージ／トランスは現在の召喚枠、他旧技はLv100置換先で評価。GCD／詠唱はSpS比、デミ共有60秒CDは近似。MPは自然／継続回復なしの下限。対象・回復／支援・威力は未検証。硬直0.6秒／詠唱後0.1秒も近似。',check:context=>RotationCheckEngine.run(context,{actions:b.actions,initial:()=>({...h.initial(),flow:0,carb:false,demi:null,expiredDemi:null,demiUntil:0,cycle:0,gems:new Set(),elementPetUnknown:false})})});
})();
