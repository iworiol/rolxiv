'use strict';
// 遠隔物理の参考チェック用。表示データの説明文を実行規則には使わない。
window.RotationCheckRanged=(()=>{
 function build(data,post=()=>{}){
  const catalog=new Map(data.actions.map(a=>[a.name,a])),actions=new Map();
  return {actions,add(name,options={},effect=()=>{}){const a=catalog.get(name);if(!a)throw Error('チェック用アクションがありません：'+name);actions.set(a.id,{type:a.type,...options,execute(e){effect(e);if(options.attack)e.state.combat=true;post(e,name,a.type,options);}});},
   alias(old,name){const a=catalog.get(old),base=catalog.get(name),rule=base&&actions.get(base.id);if(!a||!rule)throw Error('チェック旧技対応が不正です：'+old);actions.set(a.id,{...rule,cooldownKey:rule.cooldownKey||base.id});}};
 }
 function timed(e,key){const b=e.buff(key);if(!b.known)e.stop('time.assumed','「'+key+'」の期限・継続は近似時刻では確認できません。後続は未検査です。','Warning');return b;}
 function consume(e,key){const b=e.requireBuff(key);if(b.stacks===1)e.clearBuff(key);else e.state.buffs[key].stacks--;}
 function gain(e,key,n,label){if(e.state[key]+n>100)e.warn('resource.overcap',label+'が上限100を超えるため、超過分は蓄積されません。');e.state[key]=Math.min(100,e.state[key]+n);}
 function spend(e,key,n,label){if(e.state[key]<n)e.stop('resource.insufficient','検査条件内で'+label+'が'+n+'必要です（現在'+e.state[key]+'）。');e.state[key]-=n;}
 function roles(b){
  for(const [name,recast]of [['レッググレイズ',30],['フットグレイズ',30],['ヘッドグレイズ',30]])b.add(name,{recast},e=>e.warn('target.unchecked','対象・耐性・中断可能な詠唱は未検証です。'));
  b.add('内丹',{recast:120});b.add('アームズレングス',{recast:120});
  b.add('プロトン',{recast:5},e=>{if(e.state.combat)e.warn('effect.in-combat','戦闘中はプロトンの移動速度上昇効果がかかりません。使用自体のErrorではありません。');});
 }
 return Object.freeze({build,timed,consume,gain,spend,roles});
})();
