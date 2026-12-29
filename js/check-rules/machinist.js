'use strict';
(()=>{
 const h=RotationCheckRanged;
 const b=h.build(MachinistData,(e,name,type,options)=>{
  if(type==='gcd'&&!options.combo&&e.state.combo)e.state.comboUnknown=true;
 });
 const attack={attack:true};
 function ws(name,options={},effect=()=>{}){b.add(name,{...attack,...options},e=>{
  if(!options.overheat&&h.timed(e,'オーバーヒート').active)e.stop('overheat.unverified','オーバーヒート中に別のWSを挟んだ場合のスタック消費は未検証です。','Warning');
  effect(e);
 });}
 function combo(e,previous,next,heat,battery=0){
  const s=e.state;
  if(previous){
   if(s.comboUnknown||s.combo&&s.comboUntil<=e.time)e.stop('combo.unverified','コンボ継続・期限は未検証です。後続の資源獲得を推測しません。','Warning');
   if(s.combo!==previous){e.warn('combo.not-matched','コンボ条件を満たさないため、コンボボーナスを付与しません。使用自体のErrorではありません。');s.combo=null;s.comboUnknown=true;return;}
  }
  h.gain(e,'heat',heat,'ヒート');if(battery)h.gain(e,'battery',battery,'バッテリー');s.combo=next;s.comboUntil=e.time+30;s.comboUnknown=false;
 }
 ws('ヒートスプリットショット',{combo:true},e=>combo(e,null,1,5));
 ws('ヒートスラッグショット',{combo:true},e=>combo(e,1,2,5));
 ws('ヒートクリーンショット',{combo:true},e=>combo(e,2,null,5,10));
 ws('スキャッターガン',{},e=>h.gain(e,'heat',10,'ヒート'));
 ws('エアアンカー',{recast:40,cooldownKey:'anchor'},e=>h.gain(e,'battery',20,'バッテリー'));
 for(const name of ['ドリル','バイオブラスト'])ws(name,{recast:20,charges:2,cooldownKey:'drill'});
 ws('回転のこぎり',{recast:60},e=>{if(h.timed(e,'エクスカベーター実行可').active)e.stop('action.replaced','検査条件内では「エクスカベーター」を使う状態です。');h.gain(e,'battery',20,'バッテリー');e.setBuff('エクスカベーター実行可',30);});
 ws('エクスカベーター',{},e=>{h.consume(e,'エクスカベーター実行可');h.gain(e,'battery',20,'バッテリー');});
 b.add('バレルヒーター',{recast:120},e=>{if(!e.state.combat)e.stop('condition.combat','検査条件内では未戦闘です。バレルヒーターは戦闘状態が必要です。');e.setBuff('ハイパーチャージ実行可',30);e.setBuff('フルメタルバースト実行可',30);});
 ws('フルメタルバースト',{},e=>h.consume(e,'フルメタルバースト実行可'));
 b.add('ハイパーチャージ',{recast:10},e=>{
  if(h.timed(e,'ハイパーチャージ実行可').active)e.stop('resource.hypercharged-unverified','ハイパーチャージ実行可によるヒート消費の扱いは公式記載だけでは未確認のため、この位置以降は未検査です。','Warning');
  h.spend(e,'heat',50,'ヒート');e.setBuff('オーバーヒート',10,5);
 });
 for(const name of ['ブレイズショット','オートボウガン'])ws(name,{gcd:1.5,overheat:true},e=>{h.consume(e,'オーバーヒート');if(name==='ブレイズショット'){e.reduceCooldown('double',15);e.reduceCooldown('checkmate',15);}});
 b.add('ダブルチェック',{...attack,recast:30,charges:3,cooldownKey:'double'});b.add('チェックメイト',{...attack,recast:30,charges:3,cooldownKey:'checkmate'});
 b.add('整備',{recast:55,charges:2});
 b.add('ワイルドファイア',{...attack,recast:120},e=>{if(h.timed(e,'ワイルドファイア').active)e.stop('action.replaced','検査条件内では「デトネーター」を使う状態です。');e.setBuff('ワイルドファイア',10);});
 b.add('デトネーター',{recast:1},e=>h.consume(e,'ワイルドファイア'));
 b.add('オートマトン・クイーン',{recast:6,cooldownKey:'queen'},e=>{h.spend(e,'battery',50,'バッテリー');e.state.battery=0;e.setBuff('オートマトン・クイーン',12);});
 // 起動との共有CDで先に15秒待たせると存在判定を誤るため、手動帰還は未検証で止める。
 b.add('オーバードライブ・クイーン',{},e=>{e.requireBuff('オートマトン・クイーン');e.stop('pet.timing-unverified','クイーンの自動攻撃・帰還と共有リキャストの詳細は未検証です。','Warning');});
 for(const name of ['オーバーロード・ルーク','クイーン・アームパンチ','クイーン・ローラーダッシュ','クイーン・パイルバンカー','クイーン・コレダー'])b.add(name,{},e=>e.stop('pet.automatic','自動実行されるペット技の手動配置は検査対象外です。','Warning'));
 b.add('フレイムスロアー',{},e=>e.stop('channel.unverified','フレイムスロアーのGCD連動・継続時間と中断位置は未検証です。','Warning'));
 b.add('タクティシャン',{recast:90});b.add('ウェポンブレイク',{recast:120});h.roles(b);
 for(const [old,name]of Object.entries({'スプリットショット':'ヒートスプリットショット','スラッグショット':'ヒートスラッグショット','クリーンショット':'ヒートクリーンショット','ホットショット':'エアアンカー','ヒートブラスト':'ブレイズショット','スプレッドショット':'スキャッターガン','ガウスラウンド':'ダブルチェック','リコシェット':'チェックメイト','オートタレット・ルーク':'オートマトン・クイーン','オーバードライブ・ルーク':'オーバードライブ・クイーン'}))b.alias(old,name);
 RotationCheckJobs.register('machinist',{
  source:'https://jp.finalfantasyxiv.com/jobguide/machinist/',sourcePatch:'7.5',checked:'2026-12-29',ruleRevision:'machinist-1',coverage:['ヒート／バッテリー・コンボ・オーバーヒート5回','派生の実行可・共有CD・チャージ・短縮','ペット自動技・継続攻撃・実行可による消費変更は未検証'],
  premise:' 機工士：Patch 7.5／Lv100、開始ヒート／バッテリー0・非戦闘・実行可なし・チャージ満タン。攻撃命中を仮定。通常GCDは回しのSkS、ブレイズ／オートボウガンは固定1.5秒。固有WSのCDは表示20／40／60秒の近似（SkS短縮未対応）、コンボ30秒・硬直0.6秒も近似。バレルヒーターのハイパーチャージ実行可による消費変更、OH中の他WS、ペット自動攻撃／帰還、フレイムスロアーの継続は依存位置でWarning停止。対象・防御／回復・威力／整備の効果は対象外。旧技はLv100置換先で解釈。',
  check:context=>RotationCheckEngine.run(context,{actions:b.actions,initial:()=>({combat:false,heat:0,battery:0,combo:null,comboUntil:0,comboUnknown:false,buffs:{}})})
 });
})();
