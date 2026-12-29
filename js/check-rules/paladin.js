'use strict';
(()=>{
 const h=RotationCheckTank,blades=['コンフィテオル','ブレード・オブ・フェイス','ブレード・オブ・トゥルース','ブレード・オブ・ヴァラー'],atonement=['ロイエ','ゲベート','グラブカッマー'];
 const b=h.build(PaladinData,(e,name)=>{if(e.state.confStep&&!blades.includes(name))e.state.confUnknown=true;});
 const mpRecovery=e=>h.unknownGain(e,'mp','MP回復量・自然回復は未検証');
 b.add('ファストブレード',{attack:true,combo:true},e=>h.combo(e,'ファストブレード',null,'ファストブレード'));
 b.add('ライオットソード',{attack:true,combo:true},e=>h.combo(e,'ライオットソード','ファストブレード','ライオットソード',()=>mpRecovery(e)));
 b.add('ロイヤルアソリティ',{attack:true,combo:true},e=>h.combo(e,'ロイヤルアソリティ','ライオットソード',null,()=>{e.setBuff('ロイエ実行可',30);e.setBuff('神聖魔法効果アップ',30);}));
 b.add('トータルエクリプス',{attack:true,combo:true},e=>h.combo(e,'トータルエクリプス',null,'トータルエクリプス'));
 b.add('プロミネンス',{attack:true,combo:true},e=>h.combo(e,'プロミネンス','トータルエクリプス',null,()=>{mpRecovery(e);e.setBuff('神聖魔法効果アップ',30);}));
 b.add('シールドロブ',{attack:true});b.add('シールドバッシュ',{attack:true},e=>e.warn('target.unchecked','対象のスタン耐性・効果は未検証です。'));
 b.add('ファイト・オア・フライト',{recast:60},e=>e.setBuff('ゴアブレード実行可',30));
 b.add('ゴアブレード',{attack:true},e=>{e.requireBuff('ゴアブレード実行可');e.clearBuff('ゴアブレード実行可');});
 for(const [index,name]of atonement.entries())b.add(name,{attack:true},e=>{
  const active=atonement.filter(n=>h.timed(e,n+'実行可').active);
  if(active.length>1)e.stop('state.unknown','複数のロイエ派生の実行可が重なる場合の置換先は未検証です。','Warning');
  if(active.length&&active[0]!==name)e.stop('action.replaced','検査条件内で使える派生は「'+active[0]+'」です。');
  e.requireBuff(name+'実行可');e.clearBuff(name+'実行可');if(index<2)e.setBuff(atonement[index+1]+'実行可',30);mpRecovery(e);
 });
 b.add('インペラトル',{attack:true,recast:60},e=>{if(h.timed(e,'ブレード・オブ・オナー実行可').active)e.stop('action.replaced','検査条件内では「ブレード・オブ・オナー」に置換される状態です。');e.setBuff('レクイエスカット',30,4);e.setBuff('コンフィテオル実行可',30);});
 function holyCast(e){return h.timed(e,'神聖魔法効果アップ').active||h.timed(e,'レクイエスカット').active?0:1.5;}
 function holyUse(e){h.spendMP(e,1000);if(h.timed(e,'神聖魔法効果アップ').active)e.clearBuff('神聖魔法効果アップ');else if(h.timed(e,'レクイエスカット').active)h.consume(e,'レクイエスカット');}
 for(const name of ['ホーリースピリット','ホーリーサークル'])b.add(name,{attack:true,gcd:2.5,cast:holyCast},holyUse);
 b.add('クレメンシー',{gcd:2.5,cast:e=>h.timed(e,'レクイエスカット').active?0:1.5},e=>{h.spendMP(e,2000);if(h.timed(e,'レクイエスカット').active){e.state.buffs['レクイエスカット'].unknown=true;e.warn('state.unknown','クレメンシー後のレクイエスカット残スタックは未検証として扱います。');}e.warn('target.unchecked','回復対象・回復の有効性は未検証です。');});
 function chain(e){if(e.state.confUnknown||e.state.confStep&&e.state.confUntil<=e.time+1e-8)e.stop('combo.unverified','コンフィテオル派生の継続・期限は未検証です。','Warning');}
 for(const [index,name]of blades.entries())b.add(name,{attack:true,gcd:2.5},e=>{
  chain(e);
  if(index===0){if(e.state.confStep)e.stop('action.replaced','検査条件内で使える派生は「'+blades[e.state.confStep]+'」です。');e.requireBuff('コンフィテオル実行可');}
  else if(e.state.confStep!==index)e.stop('condition.missing','検査条件内で「'+blades[index-1]+'」からの派生条件を満たしません。');
  h.spendMP(e,1000);if(h.timed(e,'レクイエスカット').active)h.consume(e,'レクイエスカット');
  if(index===0)e.clearBuff('コンフィテオル実行可');
  e.state.confStep=index===3?0:index+1;e.state.confUntil=e.time+30;e.state.confUnknown=false;
  if(index===3)e.setBuff('ブレード・オブ・オナー実行可',30);
 });
 b.add('ブレード・オブ・オナー',{attack:true,recast:1},e=>{e.requireBuff('ブレード・オブ・オナー実行可');e.clearBuff('ブレード・オブ・オナー実行可');});
 b.add('エクスピアシオン',{attack:true,recast:30},mpRecovery);
 b.add('サークル・オブ・ドゥーム',{attack:true,recast:30});
 b.add('インターヴィーン',{attack:true,recast:30,charges:2,lock:.8},e=>e.warn('target.unchecked','移動先・距離・バインドは未検証です。'));
 for(const [name,recast]of [['ホーリーシェルトロン',5],['かばう',120],['インターベンション',10]])b.add(name,{recast},e=>h.spend(e,'oath',50,'オウス'));
 for(const [name,recast]of [['インビンシブル',420],['ブルワーク',90],['ディヴァインヴェール',90],['パッセージ・オブ・アームズ',120],['エクストリームガード',120]])b.add(name,{recast});
 b.add('アイアンウィル',{recast:2});b.add('アイアンウィル解除',{recast:1});h.roles(b);
 for(const [old,name]of Object.entries({'レイジ・オブ・ハルオーネ':'ロイヤルアソリティ','スピリッツウィズイン':'エクスピアシオン','シェルトロン':'ホーリーシェルトロン','センチネル':'エクストリームガード','レクイエスカット':'インペラトル'}))b.alias(old,name);
 RotationCheckJobs.register('paladin',{
  source:'https://jp.finalfantasyxiv.com/jobguide/paladin/',sourcePatch:'7.5',checked:'2026-12-29',ruleRevision:'paladin-1',coverage:['物理コンボ・ロイエ派生・魔法の実行可／派生','詠唱・神聖魔法効果アップ優先・レクイエスカット','MPは確実な残量の下限で判定、オウスは未検証'],
  premise:' ナイト：Patch 7.5／Lv100、開始MP10000・実行可なし・チャージ満タン、攻撃命中を仮定。MP消費はLv100表示値を使用し、特性の半減を二重適用しません。MP回復量・自然回復・AAによるオウスは未検証で、必要な位置はWarning停止。物理GCDは回しのSkS、魔法はSpS420相当のGCD2.5秒・詠唱1.5秒を仮定。コンボ30秒・硬直0.6秒／移動0.8秒／詠唱後0.1秒は近似。被弾・対象・防御／回復効果・非コンボGCD後のコンボ継続は未検証。旧技はLv100置換先で解釈。',
  check:context=>RotationCheckEngine.run(context,{actions:b.actions,initial:()=>({...h.initial(),mp:10000,oath:0,uncertain:{oath:'AAによる蓄積は未検証'},confStep:0,confUntil:0,confUnknown:false})})
 });
})();
