'use strict';
(()=>{
 const h=RotationCheckHealer,b=h.build(WhiteMageData,{haste:e=>h.timed(e,'神速魔').active?20:0,sync:e=>h.timePool(e,'lily',e.state.combatSince,'ヒーリングリリー')});
 function spell(name,options={},effect=()=>{}){const cost=options.mp||0;b.spell(name,{...options,before:e=>{if(!cost&&h.timed(e,'シンエアー').active)e.stop('cost.overlap-unverified','シンエアーと元からMP消費のない魔法の消費順は未検証です。','Warning');options.before?.(e);},costFor:e=>h.timed(e,'シンエアー').active?0:cost},e=>{if(h.timed(e,'シンエアー').active)h.consume(e,'シンエアー');effect(e);});}
 for(const [name,cost,cast]of [['グレアガ',400,1.5],['ホーリガ',400,1.5],['ディア',400,0]])spell(name,{mp:cost,cast,attack:true});
 for(const [name,cost,cast]of [['ケアル',400,1.5],['ケアルラ',1000,2],['ケアルガ',1500,2],['メディカ',900,2],['メディガ',1000,2],['リジェネ',400,0],['レイズ',2400,8]])spell(name,{mp:cost,cast,heal:true});
 for(const name of ['ハート・オブ・ソラス','ハート・オブ・ラプチャー'])spell(name,{heal:true},e=>{
  if(!e.state.lily&&e.state.combat!==false)e.state.uncertain.lily='戦闘開始と近似時計による20秒周期の蓄積は保証しない';
  h.spend(e,'lily',1,'ヒーリングリリー');h.gain(e,'blood',1,3,'ブラッドリリー');
 });
 spell('ハート・オブ・ミゼリ',{attack:true},e=>h.spend(e,'blood',3,'ブラッドリリー'));
 b.add('神速魔',{recast:120},e=>{e.setBuff('神速魔',15);e.setBuff('グレアジャ実行可',30,3);});
 spell('グレアジャ',{attack:true},e=>h.consume(e,'グレアジャ実行可'));
 b.add('シンエアー',{recast:60,charges:2},e=>e.setBuff('シンエアー',12));
 b.add('アサイズ',{attack:true,recast:40},e=>h.recoverMP(e,500));
 b.add('テンパランス',{recast:120},e=>e.setBuff('ディヴァインカレス実行可',30));
 b.add('ディヴァインカレス',{recast:1},e=>h.consume(e,'ディヴァインカレス実行可'));
 b.add('リタージー・オブ・ベル',{cooldownKey:e=>h.timed(e,'リタージー・オブ・ベル').active?'bell-end':'bell-start',recast:e=>e.buff('リタージー・オブ・ベル').active?180:1},e=>{if(h.timed(e,'リタージー・オブ・ベル').active)e.clearBuff('リタージー・オブ・ベル');else e.setBuff('リタージー・オブ・ベル',20);});
 for(const [name,recast,charges]of [['ベネディクション',180,1],['アサイラム',90,1],['テトラグラマトン',60,2],['ディヴァインベニゾン',30,2],['インドゥルゲンティア',60,1],['アクアヴェール',60,1]])b.add(name,{recast,charges,heal:true});
 b.add('エーテリアルシフト',{recast:60,lock:.8},e=>e.warn('target.unchecked','移動先・距離・バインドは未検証です。'));h.roles({...b,spell:(name,o,effect)=>spell(name,o,effect)});
 for(const [old,name]of Object.entries({'ストーン':'グレアガ','ストンラ':'グレアガ','ストンガ':'グレアガ','ストンジャ':'グレアガ','グレア':'グレアガ','エアロ':'ディア','エアロラ':'ディア','ホーリー':'ホーリガ','メディカラ':'メディガ'}))b.alias(old,name);
 RotationCheckJobs.register('whitemage',{
  source:'https://jp.finalfantasyxiv.com/jobguide/whitemage/',sourcePatch:'7.5',checked:'2026-12-29',ruleRevision:'whitemage-1',coverage:['リリーの近似20秒蓄積とブラッドリリーの消費','神速魔・グレアジャ3回・カレス・シンエアー','SpS／詠唱・迅速魔・MP下限・チャージ・ベル再使用'],
  premise:' 白魔道士：Patch 7.5／Lv100、開始MP10000・リリー／ブラッドリリー0・非戦闘・実行可なし・チャージ満タン。攻撃命中と攻撃開始からの戦闘継続を仮定。回しのSpS、神速魔20%を付与前の状態で計算し、詠唱は通常GCD比で短縮する近似。リリー20秒周期は近似時計、上限後の再開位相・不明な戦闘開始による不足はWarning。MPは既知消費／割合回復の下限で、自然／継続回復・ケアルProcは未検証。硬直0.6秒／移動0.8秒／詠唱後0.1秒も近似。対象・回復の必要性／量・バリア／被弾・ベル残数と継続回復・威力は対象外。',
  check:context=>RotationCheckEngine.run(context,{actions:b.actions,initial:()=>({...h.initial(),lily:0,blood:0})})
 });
})();
