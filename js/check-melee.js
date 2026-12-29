'use strict';
// 追加近接3ジョブの小さい状態操作。ゲーム規則は各ジョブが所有する。
window.RotationCheckMelee=(()=>{
 function build(data,pre=()=>{},post=()=>{}){
  const catalog=new Map(data.actions.map(a=>[a.name,a])),actions=new Map();
  return {actions,add(name,options={},effect=()=>{}){const a=catalog.get(name);if(!a)throw Error('チェック用アクションがありません：'+name);actions.set(a.id,{type:a.type,...options,execute(e){pre(e,name,a.type,options);effect(e);if(options.attack)e.state.combat=true;post(e,name,a.type,options);}});},
   alias(old,name){const a=catalog.get(old),base=catalog.get(name),rule=base&&actions.get(base.id);if(!a||!rule)throw Error('チェック旧技対応が不正です：'+old);actions.set(a.id,{...rule,cooldownKey:rule.cooldownKey||base.id});}};
 }
 function timed(e,key){const b=e.buff(key);if(!b.known)e.stop('time.assumed','「'+key+'」の期限・継続は近似時刻では確認できません。後続は未検査です。','Warning');return b;}
 function consume(e,key){const b=e.requireBuff(key);if(b.stacks===1)e.clearBuff(key);else e.state.buffs[key].stacks--;}
 function gain(e,key,n,max,label){if(e.state[key]+n>max)e.warn('resource.overcap',label+'が上限'+max+'を超えるため、超過分は蓄積されません。');e.state[key]=Math.min(max,e.state[key]+n);}
 function spend(e,key,n,label){if(e.state[key]<n){if(e.state.uncertain[key])e.stop('state.unknown',label+'の残量は未検証です（'+e.state.uncertain[key]+'）。後続は未検査です。','Warning');e.stop('resource.insufficient','検査条件内で'+label+'が'+n+'必要です（現在'+e.state[key]+'）。');}e.state[key]-=n;}
 function combo(e,previous,next,effect=()=>{}){
  const s=e.state;
  if(previous){if(s.comboUnknown||s.combo&&s.comboUntil<=e.time)e.stop('combo.unverified','コンボの継続・期限が未検証のため、後続の獲得を推測しません。','Warning');if(!previous.includes(s.combo)){e.warn('combo.not-matched','コンボ条件を満たさないため、コンボボーナスを付与しません。使用自体のErrorではありません。');s.combo=null;s.comboUnknown=true;return false;}}
  effect();s.combo=next;s.comboUntil=e.time+30;s.comboUnknown=false;return true;
 }
 function replaced(e,name){e.stop('action.replaced','検査条件内では置換先の「'+name+'」を使う状態です。');}
 function roles(b){for(const [name,recast]of [['内丹',120],['ブラッドバス',90],['牽制',90],['アームズレングス',120]])b.add(name,{recast});b.add('レッグスウィープ',{recast:40},e=>e.warn('target.unchecked','対象・スタン耐性は未検証です。'));b.add('トゥルーノース',{recast:45,charges:2});}
 const initial=()=>({combat:false,buffs:{},uncertain:{},combo:null,comboUntil:0,comboUnknown:false});
 return Object.freeze({build,timed,consume,gain,spend,combo,replaced,roles,initial});
})();
