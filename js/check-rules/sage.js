'use strict';
(()=>{
 const h=RotationCheckHealer,b=h.build(SageData,{sync:e=>h.timePool(e,'gall',0,'アダーガル')});
 function normal(name,modified,options={}){b.spell(name,{...options,before:e=>{if(h.timed(e,'エウクラシア').active)h.replaced(e,modified);}});}
 normal('ドシスIII','エウクラシア・ドシスIII',{mp:400,cast:1.5,attack:true});
 normal('ディスクラシアII','エウクラシア・ディスクラシア',{mp:400,attack:true});
 normal('ディアグノシス','エウクラシア・ディアグノシス',{mp:400,cast:1.5,heal:true});
 normal('プログノシス','エウクラシア・プログノシスII',{mp:700,cast:2,heal:true});
 b.spell('エウクラシア',{gcd:1},e=>{if(h.timed(e,'エウクラシア').active)e.warn('effect.already-active','エウクラシアは既に付与されています。追加の実行可は蓄積しません。');e.setBuff('エウクラシア',Infinity);});
 for(const [name,cost,shield]of [['エウクラシア・ドシスIII',400,false],['エウクラシア・ディスクラシア',400,false],['エウクラシア・ディアグノシス',800,true],['エウクラシア・プログノシスII',800,true]])b.spell(name,{mp:cost,gcd:1.5,attack:!shield,heal:shield,before:e=>e.requireBuff('エウクラシア')},e=>{
  h.consume(e,'エウクラシア');if(shield)e.state.uncertain.sting='バリア対象と被弾・完全吸収による消滅は未検証';
 });
 b.spell('エゲイロー',{mp:2400,cast:8,heal:true});
 b.spell('フレグマIII',{mp:400,recast:40,charges:2,attack:true});
 b.spell('プネウマ',{mp:700,cast:1.5,recast:120,attack:true});
 b.spell('トキシコンII',{attack:true},e=>h.spend(e,'sting',1,'アダースティング'));
 for(const [name,recast]of [['ドルオコレ',1],['ケーラコレ',30],['イックソコレ',30],['タウロコレ',45]])b.add(name,{recast,heal:true},e=>{h.spend(e,'gall',1,'アダーガル');h.recoverMP(e,700);});
 b.add('リゾーマタ',{recast:90},e=>h.gain(e,'gall',1,3,'アダーガル'));
 b.add('カルディア',{recast:5},e=>{e.state.kardia=true;});
 b.add('ソーテリア',{recast:60},e=>{if(!e.state.kardia)e.warn('effect.no-kardia','検査条件内でカルディアがありません。回復効果は未検証で、使用自体のErrorではありません。');});
 b.add('ペプシス',{recast:30,heal:true},e=>e.warn('target.unchecked','対象のバリア・被弾による消滅・解除と回復の効果は未検証です。'));
 b.add('イカロス',{recast:45,lock:.8},e=>e.warn('target.unchecked','移動先・対象・距離・バインドは未検証です。'));
 for(const [name,recast]of [['ピュシスII',60],['ハイマ',120],['ホーリズム',120],['パンハイマ',120],['クラーシス',60]])b.add(name,{recast,heal:true});
 for(const [name,recast]of [['ゾーエ',90],['フィロソフィア',180]])b.add(name,{recast});
 b.add('プシュケー',{recast:60,attack:true});h.roles(b);
 for(const [old,name]of Object.entries({'ドシス':'ドシスIII','ドシスII':'ドシスIII','フレグマ':'フレグマIII','フレグマII':'フレグマIII','エウクラシア・ドシス':'エウクラシア・ドシスIII','エウクラシア・ドシスII':'エウクラシア・ドシスIII','ディスクラシア':'ディスクラシアII','トキシコン':'トキシコンII','ピュシス':'ピュシスII','エウクラシア・プログノシス':'エウクラシア・プログノシスII'}))b.alias(old,name);
 RotationCheckJobs.register('sage',{
  source:'https://jp.finalfantasyxiv.com/jobguide/sage/',sourcePatch:'7.5',checked:'2026-12-29',ruleRevision:'sage-1',coverage:['エウクラシアの付与／置換／1回消費と固定GCD','アダーガルの近似時間蓄積・リゾーマタと消費／MP回復','アダースティングの被弾依存を分離・詠唱／共有チャージ'],
  premise:' 賢者：Patch 7.5／Lv100、開始MP10000・アダーガル／アダースティング0・非戦闘・エウクラシアなし・チャージ満タン。攻撃命中を仮定。開始前のガル蓄積は補わず、不足はWarning。ガルは近似時計の20秒周期・上限3、上限後の再開位相は未検証。通常GCDは回しのSpS、詠唱はGCD比の近似。エウクラシアは固定1秒、置換魔法は1.5秒、フレグマ40秒とプネウマ120秒は速度非依存のCD。バリアの完全吸収と対象が不明なためスティングを推測せず、依存する不足はWarning。MPは既知消費とガル消費時の7%回復の下限、自然／継続回復は未検証。対象・回復／バリア／支援／被弾・威力は評価しない。硬直0.6秒／移動0.8秒／詠唱後0.1秒も近似。',
  check:context=>RotationCheckEngine.run(context,{actions:b.actions,initial:()=>({...h.initial(),gall:0,sting:0,kardia:false,uncertain:{gall:'開始前蓄積と近似時計の20秒位相は未検証'}})})
 });
})();
