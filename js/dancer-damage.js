'use strict';
// 公式の威力・効果と、許可された既存基礎計算の接続を分離する。
window.RotationDancerDamage=(()=>{
 const official=Object.freeze({source:'https://jp.finalfantasyxiv.com/jobguide/dancer/',patch:'7.5',checked:'2026-12-26',trait:1.2,tangoRateBonus:.2,standardPotencies:Object.freeze([360,540,850]),technicalPotencies:Object.freeze([350,540,720,900,1300])});
 const specs=Object.freeze({
  'カスケード':Object.freeze({p:220}),'ファウンテン':Object.freeze({p:120,combo:'カスケード',cp:280}),
  'ウィンドミル':Object.freeze({p:120}),'ブレードシャワー':Object.freeze({p:100,combo:'ウィンドミル',cp:160}),
  'リバースカスケード':Object.freeze({p:280}),'ライジングウィンドミル':Object.freeze({p:160}),
  'ファウンテンフォール':Object.freeze({p:340}),'ブラッドシャワー':Object.freeze({p:200}),
  '扇の舞い【序】':Object.freeze({p:180}),'扇の舞い【破】':Object.freeze({p:100}),
  '扇の舞い【急】':Object.freeze({p:220}),'扇の舞い【終】':Object.freeze({p:460}),
  '剣の舞い':Object.freeze({p:540}),'ティラナ':Object.freeze({p:600}),
  '流星の舞い':Object.freeze({p:600,critical:true,direct:true}),
  'ラストダンス':Object.freeze({p:540}),'フィニシングムーブ':Object.freeze({p:850}),
  '暁の舞い':Object.freeze({p:1000})
 });
 const known=new Set(DancerData.actions.map(a=>a.name));
 // 利用者が例外として許可した1項目のみ。公式値と混同しない。
 const coefficient=Object.freeze({dexterityModifier:115,source:'https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en/ClassJob.csv',row:'38,dancer / ModifierDexterity',checked:'2026-12-26'});
 const approximation=Object.freeze({forcedDirectHitStat:'既存DH期待倍率を確定DHの能力値補正にも使う近似。ゲーム内部式の確認済み再現ではない。'});
 function describe(name,state={}){
  if(!known.has(name))return {error:'計算未対応のアクション：'+name};
  const spec=specs[name],buffs=state.buffs||{},combo=Boolean(spec?.combo&&state.combo===spec.combo);
  let potency=spec?(combo?spec.cp:spec.p):0;
  if(name==='スタンダードフィニッシュ'||name==='テクニカルフィニッシュ'){
   const expected=name==='スタンダードフィニッシュ'?'スタンダードステップ':'テクニカルステップ',table=name==='スタンダードフィニッシュ'?official.standardPotencies:official.technicalPotencies;
   if(state.dance?.name!==expected||!Number.isInteger(state.dance.count)||state.dance.count<0||state.dance.count>=table.length)return {error:'フィニッシュのステップ成功回数を確認できません。'};
   potency=table[state.dance.count];
  }
  const standard=buffs.スタンダードフィニッシュ>0?state.standardBonus||0:0,technical=buffs.テクニカルフィニッシュ>0?state.technicalBonus||0:0;
  return {name,potency,combo,trait:official.trait,buff:(1+standard/100)*(1+technical/100),critical:Boolean(spec?.critical),direct:Boolean(spec?.direct),criticalRateBonus:buffs.攻めのタンゴ>0?official.tangoRateBonus:0,directHitRateBonus:buffs.攻めのタンゴ>0?official.tangoRateBonus:0};
 }
 function validate(character,{timeline=false}={}){if(character.job!=='dancer'||character.parameters?.level!==100)return 'Lv100の踊り子のみ対応しています。';const p=character.parameters,fields=[['DEX','dexterity',440],['クリティカル','critical',420],['ダイレクトヒット','directHit',420],['意思力','determination',440],['武器基本性能','weaponDamage',1]];if(timeline)fields.push(['スキルスピード','skillSpeed',420]);const missing=fields.filter(([,key,min])=>!Number.isFinite(p[key])||p[key]<min).map(([name])=>name);return missing.length?'パラメーター未設定または基準値未満：'+missing.join('・'):'';}
 const factors=p=>RotationDamage.factors(p,{mainStat:'dexterity',jobModifier:coefficient.dexterityModifier});
 const clamp=n=>Math.max(0,Math.min(1,n));
 function directAction(character,name,state,random=null){const error=validate(character);if(error)return {error};const d=describe(name,state);if(d.error)return d;if(!d.potency)return {...d,damage:0,actual:0};
  const f=factors(character.parameters),criticalRate=clamp(f.critRate+d.criticalRateBonus),directRate=clamp(f.dhRate+d.directHitRateBonus);
  // 発動率アップを与ダメージ+20%へ置換しない。未公開の内部式は既存期待倍率による近似。
  const guaranteedBonus=(d.critical?1+d.criticalRateBonus*(f.critDamage-1):1)*(d.direct?1+(f.dhRate+d.directHitRateBonus)*.25:1);
  const options={crit:d.critical,buff:d.trait*d.buff*guaranteedBonus},expectedFactors={...f,critRate:criticalRate,dhRate:d.direct?1:directRate};
  const result={...d,damage:RotationDamage.hit(d.potency,expectedFactors,options)};
  if(random){const critical=d.critical||random()<criticalRate,direct=d.direct||random()<directRate;result.actual=Math.round(RotationDamage.hit(d.potency,{...f,critRate:critical?1:0,dhRate:direct?1:0},options)*(.95+random()*.1));}
  return result;
 }
 function calculate(character,rotation){const error=validate(character,{timeline:true});if(error)return {error};if(rotation?.job!=='dancer')return {error:'同じジョブのローテーションを選択してください。'};
  try{const synthetic={...character,sets:[{L:DancerData.actions.map(a=>a.id),R:[]}]},plan=RotationRhythm.compile(rotation,undefined,synthetic),rows=[];let total=0,failure='';
   const model=RotationDancerPractice.create({...plan.modelOptions,skillSpeed:character.parameters.skillSpeed,onDamage:event=>{const result=directAction(character,event.name,event.state);if(result.error){failure=result.error;return;}if(result.potency){total+=result.damage;rows.push({name:event.name,time:event.time-(rotation.preGcdCount||0)*rotation.gcdSeconds,potency:result.potency,damage:result.damage,combo:result.combo,crit:result.critical,directHit:result.direct});}}});
   for(const note of plan.notes){model.advance(note.at);if(note.type==='wait'){model.advance(note.completeAt);continue;}if(note.type==='item')continue;const result=model.input(note.actionId);if(!result.ok||result.queued)return {error:'概算中に実行できないアクション：'+note.name};if(failure)return {error:failure};}
   const seconds=Math.max(plan.notes.at(-1).completeAt,model.snapshot().gcdUntil)-plan.notes[0].at;if(seconds<=0)return {error:'計測対象の時間がありません。スキルまたは待機を配置してください。'};
   const warnings=['踊り子は直接ダメージのみの概算です（AA・DoTなし）。','Proc・ステップ順・時間は練習モデルと同じ補完を使用します。','既存の非公式由来の基礎式と、利用者が確認を許可したDEXジョブ補正115を使用します。','確定DHの能力値補正は既存DH期待倍率による近似です。'];if(plan.notes.some(n=>n.type==='item'))warnings.push('薬・アイテムの効果は含みません。');
   return {dps:total/seconds,total,direct:total,dot:0,auto:0,seconds,rows,factors:factors(character.parameters),warnings};
  }catch(error){return {error:error.message};}
 }
 function information(parameters){const f=factors(Object.fromEntries(Object.entries(parameters).map(([k,v])=>[k,v===null?NaN:v]))),fmt=n=>Number.isFinite(n)?Number(n.toFixed(6)).toLocaleString('ja-JP',{maximumFractionDigits:6}):'未入力';return {groups:[{title:'踊り子の計算条件',rows:[['対象','踊り子・Lv100・単体・直接ダメージ'],['DEXジョブ補正',coefficient.dexterityModifier+'（利用者許可による非公式確認）'],['アクション特性倍率',official.trait+' 倍'],['基礎計算式','既存の非公式由来の式を利用者許可により流用'],['確定DHの能力値補正','既存DH期待倍率を使う近似'],['AA・DoT','計算対象外']]},{title:'入力値からの計算結果',rows:[['DEX攻撃力倍率',fmt(f.attack)],['意思力倍率',fmt(f.det)],['武器倍率',fmt(f.weapon)],['クリティカル発生率',fmt(f.critRate*100)+'％'],['クリティカル倍率',fmt(f.critDamage)],['DH発生率',fmt(f.dhRate*100)+'％']]}]};}
 return {official,coefficient,approximation,describe,directAction,calculate,information};
})();
