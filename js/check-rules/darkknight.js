'use strict';
(()=>{
 const h=RotationCheckTank,sequence=['レッドデリリアム','カマパンス','トアクリーバー'];
 function mpRecovery(e){h.unknownGain(e,'mp','MP回復量・自然回復は未検証');}
 function postGcd(e,name){if(e.state.deliriumStep&&!sequence.includes(name))e.state.deliriumUnknown=true;const bw=e.buff('ブラッドウェポン');if(!bw.known){h.unknownGain(e,'blood','ブラッドウェポンの有効時間が未検証');return;}if(bw.active){h.consume(e,'ブラッドウェポン');h.gain(e,'blood',10,100,'ブラックブラッド');mpRecovery(e);}}
 const b=h.build(DarkKnightData,postGcd);
 b.add('ハードスラッシュ',{attack:true,combo:true},e=>h.combo(e,'ハードスラッシュ',null,'ハードスラッシュ'));
 b.add('サイフォンストライク',{attack:true,combo:true},e=>h.combo(e,'サイフォンストライク','ハードスラッシュ','サイフォンストライク',()=>mpRecovery(e)));
 b.add('ソウルイーター',{attack:true,combo:true},e=>h.combo(e,'ソウルイーター','サイフォンストライク',null,()=>h.gain(e,'blood',20,100,'ブラックブラッド')));
 b.add('アンリーシュ',{attack:true,combo:true,gcd:2.5},e=>h.combo(e,'アンリーシュ',null,'アンリーシュ'));
 b.add('ストルワートソウル',{attack:true,combo:true,gcd:2.5},e=>h.combo(e,'ストルワートソウル','アンリーシュ',null,()=>{h.gain(e,'blood',20,100,'ブラックブラッド');mpRecovery(e);}));
 b.add('アンメンド',{attack:true,gcd:2.5},e=>e.reduceCooldown('shadowstride',5));
 for(const name of ['漆黒の剣','漆黒の波動'])b.add(name,{attack:true,recast:1,cooldownKey:'edge'},e=>{h.spendMP(e,3000);const old=e.state.buffs['暗黒'];e.setBuff('暗黒',Math.min(60,Math.max(0,(old?.until||e.time)-e.time)+30));});
 b.add('ブラックナイト',{recast:15},e=>{h.spendMP(e,3000);e.state.darkArtsUnknown=true;e.warn('state.unknown','被弾によるバリア消失・ダークアーツ獲得は未検証です。MP消費は獲得を当てにしない下限で扱います。');});
 b.add('ブラッドデリリアム',{recast:60},e=>{e.setBuff('ブラッドデリリアム',15,3);e.setBuff('ブラッドウェポン',15,3);e.state.deliriumStep=0;e.state.deliriumStyle=null;e.state.deliriumUnknown=false;});
 for(const name of ['ブラッドスピラー','クワイタス'])b.add(name,{attack:true},e=>{if(h.timed(e,'ブラッドデリリアム').active)e.stop('action.replaced','検査条件内では「'+(name==='ブラッドスピラー'?sequence[e.state.deliriumStep]:'インペイルメント')+'」に置換される状態です。');h.spend(e,'blood',50,'ブラックブラッド');});
 for(const [step,name]of sequence.entries())b.add(name,{attack:true},e=>{e.requireBuff('ブラッドデリリアム');if(e.state.deliriumUnknown)e.stop('combo.unverified','別GCDを挟んだデリリアム派生の継続は未検証です。','Warning');if(e.state.deliriumStyle==='aoe')e.stop('combo.unverified','デリリアムの範囲技と単体派生を混ぜた後の継続は未検証です。','Warning');if(e.state.deliriumStep!==step)e.stop('action.replaced','検査条件内で使える派生は「'+sequence[e.state.deliriumStep]+'」です。');h.consume(e,'ブラッドデリリアム');e.state.deliriumStep=(step+1)%3;e.state.deliriumStyle='single';mpRecovery(e);});
 b.add('インペイルメント',{attack:true},e=>{e.requireBuff('ブラッドデリリアム');if(e.state.deliriumStyle==='single')e.stop('combo.unverified','デリリアムの単体派生と範囲技を混ぜた後の継続は未検証です。','Warning');h.consume(e,'ブラッドデリリアム');e.state.deliriumStyle='aoe';mpRecovery(e);});
 for(const name of ['カーヴ・アンド・スピット','アビサルドレイン'])b.add(name,{attack:true,recast:60,cooldownKey:'carve'},mpRecovery);
 b.add('影身具現',{recast:120},e=>{e.setBuff('ディセスティーム実行可',30);e.warn('pet.unchecked','影身の攻撃時刻・命中・攻撃回数は未検証です。');});
 b.add('ディセスティーム',{attack:true},e=>{e.requireBuff('ディセスティーム実行可');e.clearBuff('ディセスティーム実行可');});
 b.add('シャドウブリンガー',{attack:true,recast:60,charges:2},e=>e.requireBuff('暗黒'));
 b.add('ソルトアース',{recast:90},e=>{e.setBuff('ソルトアース',15);e.warn('target.unchecked','設置範囲・継続ダメージの命中は未検証です。');});
 b.add('ソルト・アンド・ダーク',{attack:true,recast:20},e=>e.requireBuff('ソルトアース'));
 b.add('シャドウストライド',{recast:30,charges:2,cooldownKey:'shadowstride',lock:.8},e=>e.warn('target.unchecked','移動先・距離・バインドは未検証です。'));
 for(const [name,recast]of [['ダークマインド',60],['リビングデッド',300],['ダークミッショナリー',90],['シャドウヴィジル',120]])b.add(name,{recast});
 b.add('オブレーション',{recast:60,charges:2});b.add('グリットスタンス',{recast:2});b.add('グリットスタンス解除',{recast:1});h.roles(b);
 for(const [old,name]of Object.entries({'暗黒の波動':'漆黒の波動','暗黒の剣':'漆黒の剣','ブラッドウェポン':'ブラッドデリリアム','シャドウウォール':'シャドウヴィジル'}))b.alias(old,name);
 RotationCheckJobs.register('darkknight',{
  source:'https://jp.finalfantasyxiv.com/jobguide/darkknight/',sourcePatch:'7.5',checked:'2026-12-29',ruleRevision:'darkknight-1',coverage:['ブラックブラッド・コンボ・デリリアム派生','暗黒・実行可・共有CD／チャージ','MPは確実な残量の下限で判定'],
  premise:' 暗黒騎士：Patch 7.5／Lv100、開始MP10000・ブラッド0・実行可なし・チャージ満タン、攻撃命中を仮定。MP回復量・自然回復・ダークアーツ獲得は数値を推測せず、不足を断定できない場合はWarning停止。物理GCDは回しのSkS、魔法GCDはSpS420相当の2.5秒を仮定。コンボ30秒・硬直0.6秒／移動0.8秒は近似。被弾・防御／回復・影身の攻撃・非コンボGCD後のコンボ継続は未検証。旧技はLv100置換先で解釈。',
  check:context=>RotationCheckEngine.run(context,{actions:b.actions,initial:()=>({...h.initial(),mp:10000,blood:0,darkArtsUnknown:false,deliriumStep:0,deliriumStyle:null,deliriumUnknown:false})})
 });
})();
