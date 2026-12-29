'use strict';
(()=>{
 const h=RotationCheckMelee,b=h.build(DragoonData,()=>{},(e,name,type,o)=>{if(type==='gcd'&&!o.combo&&e.state.combo)e.state.comboUnknown=true;});
 function ws(name,options={},effect=()=>{}){b.add(name,{attack:true,...options},e=>{
  if(name==='トゥルースラスト'||name==='ドゥームスパイク'){if(h.timed(e,'竜眼').active)h.replaced(e,name==='トゥルースラスト'?'竜眼雷電':'竜眼蒼穹');}
  if(name!=='ピアシングタロン'&&!options.eye)e.clearBuff('竜眼');
  effect(e);
 });}
 const combo=(e,previous,next,effect)=>h.combo(e,previous,next,effect);
 ws('トゥルースラスト',{combo:true},e=>combo(e,null,'start'));
 ws('ドゥームスパイク',{combo:true},e=>combo(e,null,'aoe'));
 ws('スラストラッシュ',{combo:true},e=>combo(e,['start'],'vorpal'));
 ws('スパイラルブロウ',{combo:true},e=>combo(e,['start'],'disembowel'));
 ws('ヘヴンスラスト',{combo:true},e=>combo(e,['vorpal'],'heaven'));
 ws('桜華繚乱',{combo:true},e=>combo(e,['disembowel'],'chaos'));
 for(const [name,previous,next]of [['竜牙竜爪','heaven','fang'],['竜尾大車輪','chaos','wheel']])ws(name,{combo:true},e=>{
  if(['fang','wheel'].includes(e.state.combo)&&!e.state.comboUnknown){if(e.state.comboUntil<=e.time)e.stop('combo.unverified','雲蒸竜変への置換継続は近似時刻では未検証です。','Warning');h.replaced(e,'雲蒸竜変');}
  combo(e,[previous],next);
 });
 ws('雲蒸竜変',{combo:true,eye:true},e=>{
  if(e.state.comboUnknown||e.state.combo&&e.state.comboUntil<=e.time)e.stop('combo.unverified','雲蒸竜変のコンボ継続・期限は未検証です。','Warning');
  if(!['fang','wheel'].includes(e.state.combo))e.stop('condition.missing','検査条件内で竜牙竜爪または竜尾大車輪のコンボ成功がありません。');
  combo(e,['fang','wheel'],null,()=>e.setBuff('竜眼',30));
 });
 ws('ソニックスラスト',{combo:true},e=>combo(e,['aoe'],'sonic'));
 ws('クルザントーメント',{combo:true,eye:true},e=>combo(e,['sonic'],null,()=>e.setBuff('竜眼',30)));
 for(const [name,next]of [['竜眼雷電','start'],['竜眼蒼穹','aoe']])ws(name,{combo:true,eye:true},e=>{h.consume(e,'竜眼');h.gain(e,'focus',1,2,'天竜眼');combo(e,null,next);});
 ws('ピアシングタロン');
 b.add('天竜点睛',{attack:true,recast:10},e=>h.spend(e,'focus',2,'天竜眼'));
 b.add('ゲイルスコグル',{attack:true,recast:60},e=>{e.setBuff('紅の竜血',20);e.setBuff('ナーストレンド実行可',20);});
 b.add('ナーストレンド',{attack:true,recast:2},e=>h.consume(e,'ナーストレンド実行可'));
 b.add('ハイジャンプ',{attack:true,recast:30},e=>e.setBuff('ミラージュダイブ実行可',15));
 b.add('ミラージュダイブ',{attack:true,recast:1},e=>h.consume(e,'ミラージュダイブ実行可'));
 b.add('ドラゴンダイブ',{attack:true,recast:120,lock:.8},e=>{e.setBuff('ドラゴンライズ実行可',30);e.warn('target.unchecked','移動先・距離・バインドは未検証です。');});
 b.add('ドラゴンライズ',{attack:true,recast:1},e=>h.consume(e,'ドラゴンライズ実行可'));
 b.add('スターダイバー',{attack:true,recast:30,lock:.8},e=>{e.requireBuff('紅の竜血');e.setBuff('スタークロッサー実行可',20);e.warn('target.unchecked','移動先・距離・バインドは未検証です。');});
 b.add('スタークロッサー',{attack:true,recast:1},e=>{e.requireBuff('紅の竜血');h.consume(e,'スタークロッサー実行可');});
 b.add('ライフサージ',{recast:40,charges:2});b.add('ランスチャージ',{recast:60});b.add('バトルリタニー',{recast:120});
 for(const [name,recast,charges]of [['イルーシブジャンプ',30,1],['ウィンググライド',60,2]])b.add(name,{recast,charges,lock:.8},e=>e.warn('target.unchecked','移動先・距離・バインドは未検証です。'));
 h.roles(b);
 for(const [old,name]of Object.entries({'ボーパルスラスト':'スラストラッシュ','ディセムボウル':'スパイラルブロウ','フルスラスト':'ヘヴンスラスト','桜華狂咲':'桜華繚乱','ジャンプ':'ハイジャンプ'}))b.alias(old,name);
 RotationCheckJobs.register('dragoon',{
  source:'https://jp.finalfantasyxiv.com/jobguide/dragoon/',sourcePatch:'7.5',checked:'2026-12-29',ruleRevision:'dragoon-1',coverage:['通常／範囲コンボ・雲蒸竜変・竜眼と置換','天竜眼・紅の竜血と派生の実行可','チャージ・旧技のLv100解釈'],
  premise:' 竜騎士：Patch 7.5／Lv100、開始天竜眼0・竜眼／実行可なし・チャージ満タン、攻撃命中を仮定。コンボ／資源／置換と派生条件を検査。通常GCDは回しのSkS、コンボ30秒・硬直0.6秒／移動0.8秒は近似で、期限外と別WS後のコンボ継続はWarning停止。竜眼は近接WSで解除。方向指定・対象／移動・DoT／支援／回復・威力とライフサージの効果は未検証。旧技はLv100置換先で解釈。',
  check:context=>RotationCheckEngine.run(context,{actions:b.actions,initial:()=>({...h.initial(),focus:0})})
 });
})();
