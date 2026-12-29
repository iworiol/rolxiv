'use strict';
(()=>{
 const h=RotationCheckTank,gnash=['ビートファング','サベッジクロウ','ウィケッドタロン'],heart=['ライズ・オブ・ハート','ルーラー・オブ・ハート','エンド・オブ・ハート'];
 const continuations=['ジャギュラーリップ','アブドメンテアー','アイガウジ','ハイパーヴェロシティ','フェイテッドブランド'];
 const b=h.build(GunbreakerData,(e,name)=>{if(e.state.gnashStep&&!gnash.includes(name))e.state.gnashUnknown=true;if(e.state.heartStep&&!heart.includes(name))e.state.heartUnknown=true;});
 function ws(name,options={},effect=()=>{}){b.add(name,{attack:true,...options},e=>{for(const n of continuations)e.clearBuff(n+'実行可');effect(e);});}
 function capacity(e){const buff=e.buff('ブラッドソイル');if(!buff.known){e.warn('time.assumed','ブラッドソイルの上限拡張の期限は近似です。以後のソイルは確実に残る下限で扱います。');e.state.cartridges=0;h.unknownGain(e,'cartridges','上限拡張の期限が未検証');e.clearBuff('ブラッドソイル');return 3;}return buff.active?6:3;}
 function gain(e,amount){h.gain(e,'cartridges',amount,capacity(e),'ソイル');}
 function spend(e,amount){capacity(e);h.spend(e,'cartridges',amount,'ソイル');}
 function checkChain(e,key){if(e.state[key+'Unknown']||e.state[key+'Step']&&e.state[key+'Until']<=e.time+1e-8)e.stop('combo.unverified','専用コンボの継続・期限を確認できません。後続の状態を推測しません。','Warning');}
 ws('キーンエッジ',{combo:true},e=>h.combo(e,'キーンエッジ',null,'キーンエッジ'));
 ws('ブルータルシェル',{combo:true},e=>h.combo(e,'ブルータルシェル','キーンエッジ','ブルータルシェル'));
 ws('ソリッドバレル',{combo:true},e=>h.combo(e,'ソリッドバレル','ブルータルシェル',null,()=>gain(e,1)));
 ws('デーモンスライス',{combo:true},e=>h.combo(e,'デーモンスライス',null,'デーモンスライス'));
 ws('デーモンスローター',{combo:true},e=>h.combo(e,'デーモンスローター','デーモンスライス',null,()=>gain(e,1)));
 ws('サンダーバレット');
 b.add('ノー・マーシー',{recast:60},e=>e.setBuff('ソニックブレイク実行可',30));
 ws('ソニックブレイク',{},e=>{e.requireBuff('ソニックブレイク実行可');e.clearBuff('ソニックブレイク実行可');});
 for(const [name,ready]of [['バーストストライク','ハイパーヴェロシティ'],['フェイテッドサークル','フェイテッドブランド']])ws(name,{},e=>{spend(e,1);e.setBuff(ready+'実行可',10);});
 b.add('ブラッドソイル',{recast:60},e=>{capacity(e);e.setBuff('ブラッドソイル',30);h.gain(e,'cartridges',3,6,'ソイル');if(e.state.cartridges===6)delete e.state.uncertain.cartridges;e.setBuff('ハートコンボ実行可',30);e.warn('target.unchecked','ブラッドソイルの敵対象・距離は未検証です。');});
 for(const [index,name]of gnash.entries())ws(name,index===0?{recast:30,charges:2}: {},e=>{
  checkChain(e,'gnash');
  if(index===0){if(e.state.gnashStep)e.stop('action.replaced','検査条件内で使える派生は「'+gnash[e.state.gnashStep]+'」です。');spend(e,1);}
  else if(e.state.gnashStep!==index)e.stop('condition.missing','検査条件内で「'+gnash[index-1]+'」からの派生条件を満たしません。');
  e.state.gnashStep=index===2?0:index+1;e.state.gnashUntil=e.time+30;e.state.gnashUnknown=false;e.setBuff(continuations[index]+'実行可',10);
 });
 for(const name of continuations)b.add(name,{attack:true,recast:1,cooldownKey:'continuation'},e=>{e.requireBuff(name+'実行可');e.clearBuff(name+'実行可');});
 b.add('コンティニュエーション',{recast:1,cooldownKey:'continuation'},e=>{const ready=continuations.find(n=>h.timed(e,n+'実行可').active);if(ready)e.stop('action.replaced','検査条件内では「'+ready+'」に置換される状態です。');e.stop('condition.missing','検査条件内でコンティニュエーションの派生実行可がありません。');});
 ws('ダブルダウン',{recast:60},e=>spend(e,2));
 for(const [index,name]of heart.entries())ws(name,{},e=>{
  checkChain(e,'heart');
  if(index===0){if(e.state.heartStep)e.stop('action.replaced','検査条件内で使える派生は「'+heart[e.state.heartStep]+'」です。');e.requireBuff('ハートコンボ実行可');e.clearBuff('ハートコンボ実行可');}
  else if(e.state.heartStep!==index)e.stop('condition.missing','検査条件内で「'+heart[index-1]+'」からの派生条件を満たしません。');
  e.state.heartStep=index===2?0:index+1;e.state.heartUntil=e.time+30;e.state.heartUnknown=false;
 });
 b.add('ブラスティングゾーン',{attack:true,recast:30});b.add('バウショック',{attack:true,recast:60});
 b.add('トラジェクトリー',{recast:30,charges:2,lock:.8},e=>e.warn('target.unchecked','移動先・距離・バインドは未検証です。'));
 b.add('オーロラ',{recast:60,charges:2});
 for(const [name,recast]of [['カモフラージュ',90],['ボーライド',360],['ハート・オブ・ライト',90],['ハート・オブ・コランダム',25],['グレートネビュラ',120]])b.add(name,{recast});
 b.add('ロイヤルガード',{recast:2});b.add('ロイヤルガード解除',{recast:1});h.roles(b);
 for(const [old,name]of Object.entries({'デンジャーゾーン':'ブラスティングゾーン','ネビュラ':'グレートネビュラ','ハート・オブ・ストーン':'ハート・オブ・コランダム'}))b.alias(old,name);
 RotationCheckJobs.register('gunbreaker',{
  source:'https://jp.finalfantasyxiv.com/jobguide/gunbreaker/',sourcePatch:'7.5',checked:'2026-12-29',ruleRevision:'gunbreaker-1',coverage:['ソイル獲得／消費・上限拡張','ビートファング／ハート派生・コンティニュエーションの解除条件','固有WSの表示リキャスト・チャージ'],
  premise:' ガンブレイカー：Patch 7.5／Lv100、開始ソイル0・実行可なし・チャージ満タン、攻撃命中を仮定。通常上限3、ブラッドソイルは30秒上限6にして3獲得、ダブルダウンは2消費、ビートファングは2チャージ。通常GCDは回しのSkS、固有WSの30／60秒は表示値による近似。コンボ30秒・硬直0.6秒／移動0.8秒は近似。上限拡張の期限外は残ソイルを下限で扱い、不足を断定できない場合はWarning停止。対象・被弾・防御／回復・別WSを挟んだ専用コンボ継続は未検証。旧技はLv100置換先で解釈。',
  check:context=>RotationCheckEngine.run(context,{actions:b.actions,initial:()=>({...h.initial(),cartridges:0,gnashStep:0,gnashUntil:0,gnashUnknown:false,heartStep:0,heartUntil:0,heartUnknown:false})})
 });
})();
