'use strict';
// Lv100/Patch 7.5の参考チェック。効果文の実行時解析・ダメージ計算はしない。
(()=>{
 const source='https://jp.finalfantasyxiv.com/jobguide/warrior/',checked='2026-12-29';
 const catalog=new Map(WarriorData.actions.map(a=>[a.name,a])),actions=new Map();
 const comboNames=new Set(['ヘヴィスウィング','メイム','シュトルムヴィント','シュトルムブレハ','オーバーパワー','ミスリルテンペスト']);
 const aliases={'原初の魂':'フェルクリーヴ','スチールサイクロン':'デシメート','バーサク':'原初の解放','原初の直感':'原初の血気','ヴェンジェンス':'ダムネーション'};
 function add(name,options={},execute=()=>{}){
  const a=catalog.get(name);if(!a)throw Error('戦士のチェック用アクションが見つかりません：'+name);
  actions.set(a.id,{type:a.type,...options,execute(env){execute(env);if(options.attack){env.state.combat=true;if(a.type==='gcd'&&!comboNames.has(name)&&env.state.combo)env.state.comboUnknown=true;}}});
 }
 function gain(env,amount){const next=env.state.beast+amount;if(next>100)env.warn('resource.overcap','インナービーストが上限100を超えるため、超過分は蓄積されません。');env.state.beast=Math.min(100,next);}
 function timed(env,key){const b=env.buff(key);if(!b.known)env.stop('time.assumed','「'+key+'」の有効性が近似時刻に依存するため、後続は未検査です。','Warning');return b;}
 function missingReplacement(env,name){env.stop('action.replaced','検査条件内では置換先の「'+name+'」を使う状態です。');}
 function combo(env,name,previous,gauge){
  const s=env.state;
  if(previous){
   if(s.comboUnknown||s.combo&&s.comboUntil<=env.time+1e-8)env.stop('combo.unverified','コンボの継続・効果時間を確認できません。後続の資源獲得は推測しません。','Warning');
   if(s.combo!==previous){env.warn('combo.not-matched','コンボ条件を満たさないため、コンボボーナスの資源は獲得しません。使用自体のErrorではありません。');s.combo=null;s.comboUnknown=true;return;}
   gain(env,gauge);
  }
  s.combo=['ヘヴィスウィング','メイム','オーバーパワー'].includes(name)?name:null;s.comboUntil=env.time+30;s.comboUnknown=false;
 }
 add('ヘヴィスウィング',{attack:true},e=>combo(e,'ヘヴィスウィング'));
 add('メイム',{attack:true},e=>combo(e,'メイム','ヘヴィスウィング',10));
 add('シュトルムヴィント',{attack:true},e=>combo(e,'シュトルムヴィント','メイム',20));
 add('シュトルムブレハ',{attack:true},e=>combo(e,'シュトルムブレハ','メイム',10));
 add('オーバーパワー',{attack:true},e=>combo(e,'オーバーパワー'));
 add('ミスリルテンペスト',{attack:true},e=>combo(e,'ミスリルテンペスト','オーバーパワー',20));
 add('トマホーク',{attack:true});
 add('ウォークライ',{recast:60,charges:2,cooldownKey:'warcry'},e=>{
  if(e.state.combat===null)e.stop('state.unknown','戦闘開始条件が未検証のため、ウォークライの実行条件を確認できません。','Warning');
  if(!e.state.combat)e.stop('condition.combat','検査条件内では未戦闘です。ウォークライは戦闘状態が必要です。');
  gain(e,50);e.setBuff('原初の混沌',30);
 });
 add('原初の解放',{recast:60},e=>{
  if(timed(e,'原初の激震実行可').active)missingReplacement(e,'原初の激震');
  e.setBuff('原初の解放',15,3);e.setBuff('プライマルレンド実行可',30);e.clearBuff('原初の鼓動');
 });
 for(const name of ['フェルクリーヴ','デシメート'])add(name,{attack:true},e=>{
  const chaos=timed(e,'原初の混沌');if(chaos.active&&e.state.beast>=50)missingReplacement(e,name==='フェルクリーヴ'?'インナーカオス':'カオティックサイクロン');
  const ir=timed(e,'原初の解放');
  if(ir.active){
   if(ir.stacks===1)e.clearBuff('原初の解放');else e.state.buffs['原初の解放'].stacks--;
   const beat=timed(e,'原初の鼓動'),stacks=(beat.active?beat.stacks:0)+1;
   if(stacks===3){e.clearBuff('原初の鼓動');e.setBuff('原初の激震実行可',30);}else e.setBuff('原初の鼓動',30,stacks);
  }else{
   if(e.state.beast<50)e.stop('resource.insufficient','検査条件内でインナービーストが50必要です（現在'+e.state.beast+'）。');
   e.state.beast-=50;
  }
  e.reduceCooldown('warcry',5);
 });
 for(const name of ['インナーカオス','カオティックサイクロン'])add(name,{attack:true},e=>{
  e.requireBuff('原初の混沌');if(e.state.beast<50)e.stop('resource.insufficient','検査条件内でインナービーストが50必要です（現在'+e.state.beast+'）。');
  e.state.beast-=50;e.clearBuff('原初の混沌');e.reduceCooldown('warcry',5);
 });
 add('原初の激震',{recast:1,attack:true},e=>{e.requireBuff('原初の激震実行可');e.clearBuff('原初の激震実行可');});
 add('プライマルレンド',{attack:true,lock:.8},e=>{
  if(timed(e,'ルイネーター実行可').active)missingReplacement(e,'ルイネーター');
  e.requireBuff('プライマルレンド実行可');e.clearBuff('プライマルレンド実行可');e.setBuff('ルイネーター実行可',20);
  e.warn('target.unchecked','移動先・距離・バインド等による実行可否は未検証です。');
 });
 add('ルイネーター',{attack:true},e=>{e.requireBuff('ルイネーター実行可');e.clearBuff('ルイネーター実行可');});
 add('オンスロート',{recast:30,charges:3,attack:true,lock:.8},e=>e.warn('target.unchecked','移動先・距離・バインド等による実行可否は未検証です。'));
 for(const name of ['アップヒーバル','オロジェネシス'])add(name,{recast:30,cooldownKey:'upheaval',attack:true});
 for(const name of ['原初の血気','原初の猛り'])add(name,{recast:25,cooldownKey:'bloodwhetting'},e=>{if(name==='原初の猛り')e.warn('target.unchecked','味方対象・距離・被弾／回復の効果は未検証です。');});
 for(const [name,recast]of [['スリル・オブ・バトル',90],['ホルムギャング',240],['エクリブリウム',60],['シェイクオフ',90],['ダムネーション',120],['ランパート',90],['ロウブロウ',25],['リプライザル',60],['アームズレングス',120]])add(name,{recast});
 add('ディフェンダー',{recast:2},e=>{e.state.stance=true;});
 add('ディフェンダー解除',{recast:1},e=>{e.state.stance=false;});
 add('挑発',{recast:30},e=>{if(!e.state.combat)e.state.combat=null;e.warn('target.unchecked','挑発による戦闘開始・対象・敵視は未検証です。');});
 add('インタージェクト',{recast:30},e=>e.warn('target.unchecked','対象の詠唱・中断可能かは未検証です。'));
 add('シャーク',{recast:120},e=>e.warn('target.unchecked','味方対象・距離・移す敵視の量は未検証です。'));
 for(const [old,name]of Object.entries(aliases)){const a=catalog.get(old),base=actions.get(catalog.get(name).id);if(!a||!base)throw Error('戦士の置換対応が不正です。');actions.set(a.id,base);}
 RotationCheckJobs.register('warrior',{
  sourcePatch:'7.5',source,checked,ruleRevision:'warrior-1',
  coverage:['Lv100の資源・コンボ獲得・解放／混沌・派生条件','共有リキャスト・チャージ・短縮','旧技はLv100置換先として内部で解釈'],
  premise:' 戦士：Patch 7.5／Lv100、開始時インナービースト0・非戦闘・実行可なし・チャージ満タン。攻撃命中・短縮が有効な対象を仮定。資源／解放／混沌／派生と共有CDを検査。コンボ継続30秒・硬直0.6秒（移動0.8秒）は近似で、期限外はWarning停止。途中の非コンボWSによるコンボ継続は未検証。旧技はLv100置換先で解釈。対象・被弾・防御／回復効果・戦嵐の火力は対象外。',
  check:context=>RotationCheckEngine.run(context,{actions,initial:()=>({beast:0,combat:false,stance:false,combo:null,comboUntil:0,comboUnknown:false,buffs:{}})})
 });
})();
