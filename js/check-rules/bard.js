'use strict';
(()=>{
 const h=RotationCheckRanged,b=h.build(BardData),attack={attack:true};
 function unknown(e,message){e.stop('proc.unverified',message+' 後続は未検査です。','Warning');}
 function song(e){if(!e.state.song)return null;const active=h.timed(e,e.state.song);return active.active?e.state.song:null;}
 function ws(name,effect=()=>{}){b.add(name,attack,e=>{if(e.state.hasteUnknown)unknown(e,'軍神のパイオン／加護の詩心依存のGCD短縮は未検証です。');effect(e);});}
 const proc=e=>{e.state.hawkUnknown=true;};
 for(const name of ['バーストショット','ラドンバイト'])ws(name,proc);
 for(const name of ['コースティックバイト','ストームバイト'])ws(name,e=>{e.setBuff(name,45);proc(e);});
 ws('アイアンジョー',e=>{
  for(const key of ['コースティックバイト','ストームバイト']){const active=h.timed(e,key);if(active.active)e.setBuff(key,45);else e.warn('dot.absent','検査条件内で「'+key+'」がないため、そのDoTは更新されません。');}
  e.warn('target.unchecked','アイアンジョーのDoTは同じ対象への命中を仮定しています。対象切替は未検証です。');proc(e);
 });
 b.add('乱れ撃ち',{recast:120},e=>{e.setBuff('乱れ撃ち',10);e.setBuff('レゾナンスアロー実行可',30);});
 for(const name of ['リフルジェントアロー','シャドウバイト'])ws(name,e=>{
  const barrage=h.timed(e,'乱れ撃ち');if(barrage.active){h.consume(e,'乱れ撃ち');return;}
  if(e.state.hawkUnknown)unknown(e,'ホークアイのProc発生を仮定しないため、実行条件を確認できません。');
  e.stop('condition.missing','検査条件内でホークアイまたは乱れ撃ちがありません。');
 });
 ws('レゾナンスアロー',e=>h.consume(e,'レゾナンスアロー実行可'));
 for(const name of ['賢人のバラード','軍神のパイオン','旅神のメヌエット'])b.add(name,{recast:120},e=>{
  if(!e.state.combat)e.stop('condition.combat','検査条件内では未戦闘です。歌には戦闘状態が必要です。');
  if(e.state.song)e.clearBuff(e.state.song);e.state.song=name;e.setBuff(name,45);e.state.coda.add(name);e.state.pitch=0;e.state.voiceUnknown=true;
  if(name==='軍神のパイオン')e.state.hasteUnknown=true;
  if(name==='賢人のバラード')e.state.heartUnknown=true;
  if(!e.state.songNotice){e.warn('song.proc-unverified','歌のランダムな詩心／ソウルボイス獲得・バラードのCD短縮・パイオンと加護の速度変化は未検証です。確実なエンピリアルアロー分だけ加算します。');e.state.songNotice=true;}
 });
 b.add('エンピリアルアロー',{...attack,recast:15},e=>{
  const active=song(e);if(!active)return;
  h.gain(e,'voice',5,'ソウルボイス');
  if(active==='旅神のメヌエット')e.state.pitch=Math.min(3,e.state.pitch+1);
  if(active==='賢人のバラード')e.reduceCooldown('heart',7.5);
 });
 b.add('ピッチパーフェクト',{...attack,recast:1},e=>{
  if(song(e)!=='旅神のメヌエット')e.stop('condition.song','検査条件内で旅神のメヌエットがありません。');
  if(e.state.pitch<1)unknown(e,'詩心のランダム発生を仮定しないため、1以上の条件を確認できません。');
  e.state.pitch=0; // 全消費。確実に1以上でも、ランダム分の威力は評価しない。
 });
 ws('エイペックスアロー',e=>{
  const blast=h.timed(e,'ブラストアロー実行可');if(blast.active)e.stop('action.replaced','検査条件内では「ブラストアロー」を使う状態です。');
  if(!blast.known)unknown(e,'ブラストアロー実行可の有無が未検証です。');
  if(e.state.voice<20){if(e.state.voiceUnknown)unknown(e,'ソウルボイスのランダム獲得を仮定しないため、20以上の条件を確認できません。');e.stop('resource.insufficient','検査条件内でソウルボイスが20必要です（現在0）。');}
  if(e.state.voice>=80)e.setBuff('ブラストアロー実行可',10);
  else if(e.state.voiceUnknown){e.state.buffs['ブラストアロー実行可']={unknown:true};e.warn('proc.unverified','ソウルボイス80以上の消費だったか不明なため、ブラストアロー実行可の付与は未検証です。');}
  e.state.voice=0; // ランダムな将来獲得は引き続き未知。
 });
 ws('ブラストアロー',e=>h.consume(e,'ブラストアロー実行可'));
 b.add('光神のフィナーレ',{recast:110},e=>{if(!e.state.coda.size)e.stop('resource.insufficient','検査条件内でコーダシンボルが1つ以上必要です。');e.state.coda.clear();e.setBuff('光神のアンコール実行可',30);});
 ws('光神のアンコール',e=>h.consume(e,'光神のアンコール実行可'));
 for(const name of ['ハートブレイクショット','レイン・オブ・デス'])b.add(name,{...attack,recast:15,charges:3,cooldownKey:'heart'},e=>{
  // バラード以降はランダム短縮でCD列が不明。残りを決め打ちして判定しない。
  if(e.state.heartUnknown)unknown(e,'バラードのランダムなCD短縮が関係するため、共有チャージの残数・待ちを確認できません。');
 });
 for(const [name,recast]of [['猛者の撃',120],['バトルボイス',120],['サイドワインダー',60],['トルバドゥール',90],['地神のミンネ',120],['時神のピーアン',45]])b.add(name,{recast,attack:name==='サイドワインダー'});
 b.add('リペリングショット',{recast:30,lock:.8},e=>e.warn('target.unchecked','対象・後方への移動先・距離・バインドは未検証です。'));h.roles(b);
 for(const [old,name]of Object.entries({'ヘヴィショット':'バーストショット','ストレートショット':'リフルジェントアロー','クイックノック':'ラドンバイト','ワイドボレー':'シャドウバイト','ベノムバイト':'コースティックバイト','ウィンドバイト':'ストームバイト','ブラッドレッター':'ハートブレイクショット'}))b.alias(old,name);
 RotationCheckJobs.register('bard',{
  source:'https://jp.finalfantasyxiv.com/jobguide/bard/',sourcePatch:'7.5',checked:'2026-12-29',ruleRevision:'bard-1',coverage:['戦闘条件・歌／コーダ・フィナーレ／アンコール','乱れ撃ち／レゾナンス・共有チャージ・DoT更新','確実なエンピリアル分の詩心／ソウルボイス、ランダム依存はWarning'],
  premise:' 吟遊詩人：Patch 7.5／Lv100、開始ソウルボイス／詩心／コーダ0・非戦闘・実行可なし・チャージ満タン。攻撃命中を仮定。GCDは回しのSkS、効果時間と硬直0.6秒／移動0.8秒は近似。ホークアイ・歌のランダム詩心／ソウルボイスを発生したと仮定せず、エンピリアル分だけを下限として加算。Proc依存、バラード後の共有チャージ、パイオン以降のGCDは依存位置でWarning停止。DoTは同一対象、対象切替・威力・支援／防御／回復効果は未検証。旧技はLv100置換先で解釈。',
  check:context=>RotationCheckEngine.run(context,{actions:b.actions,initial:()=>({combat:false,buffs:{},hawkUnknown:false,song:null,songNotice:false,coda:new Set(),pitch:0,voice:0,voiceUnknown:false,heartUnknown:false,hasteUnknown:false})})
 });
})();
