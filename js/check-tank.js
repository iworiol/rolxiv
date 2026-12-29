'use strict';
// 追加タンク3ジョブが使う小さい状態操作。カタログの効果文は解析しない。
window.RotationCheckTank=(()=>{
 function build(data,postGcd=()=>{}){
  const catalog=new Map(data.actions.map(a=>[a.name,a])),actions=new Map();
  return {actions,
   add(name,options={},effect=()=>{}){
    const a=catalog.get(name);if(!a)throw Error('チェック用アクションがありません：'+name);
    actions.set(a.id,{type:a.type,...options,execute(env){effect(env);if(options.attack)env.state.combat=true;if(a.type==='gcd'){if(!options.combo&&env.state.combo)env.state.comboUnknown=true;postGcd(env,name);}}});
   },
   alias(old,name){const a=catalog.get(old),base=catalog.get(name),rule=base&&actions.get(base.id);if(!a||!rule)throw Error('チェック用の旧技対応がありません：'+old);actions.set(a.id,{...rule,cooldownKey:rule.cooldownKey||base.id});}
  };
 }
 function timed(env,key){const b=env.buff(key);if(!b.known)env.stop('time.assumed','「'+key+'」の継続・期限を近似時刻では確認できません。','Warning');return b;}
 function consume(env,key){const b=env.requireBuff(key);if(b.stacks===1)env.clearBuff(key);else env.state.buffs[key].stacks--;return b;}
 function gain(env,key,amount,max,label){if(env.state[key]+amount>max)env.warn('resource.overcap',label+'が上限を超えるため、超過分は蓄積されません。');env.state[key]=Math.min(max,env.state[key]+amount);}
 function unknownGain(env,key,reason){env.state.uncertain[key]=reason;}
 function spend(env,key,amount,label){if(env.state[key]<amount){if(env.state.uncertain[key])env.stop('state.unknown',label+'の残量を確認できません（'+env.state.uncertain[key]+'）。'+amount+'の消費条件は未検査です。','Warning');env.stop('resource.insufficient','検査条件内で'+label+'が'+amount+'必要です（現在'+env.state[key]+'）。');}env.state[key]-=amount;}
 function spendMP(env,cost){if(env.state.mp<cost)env.stop('resource.mp-unverified','MP'+cost+'の消費条件を確認できません。自然MP回復・回復量や軽減条件は未検証です。','Warning');env.state.mp-=cost;}
 function combo(env,name,previous,next,effect=()=>{}){
  const s=env.state;
  if(previous){
   if(s.comboUnknown||s.combo&&s.comboUntil<=env.time+1e-8)env.stop('combo.unverified','コンボの継続・期限が未検証のため、後続の獲得・派生を推測しません。','Warning');
   if(s.combo!==previous){env.warn('combo.not-matched','コンボ条件を満たさないため、コンボボーナスは付与しません。使用自体のErrorではありません。');s.combo=null;s.comboUnknown=true;return false;}
  }
  effect();s.combo=next;s.comboUntil=env.time+30;s.comboUnknown=false;return true;
 }
 function roles(b){
  for(const [name,recast]of [['ランパート',90],['ロウブロウ',25],['リプライザル',60],['アームズレングス',120]])b.add(name,{recast});
  b.add('挑発',{recast:30},e=>{if(!e.state.combat)e.state.combat=null;e.warn('target.unchecked','対象・敵視・挑発による戦闘開始は未検証です。');});
  b.add('インタージェクト',{recast:30},e=>e.warn('target.unchecked','対象の詠唱・中断可能かは未検証です。'));
  b.add('シャーク',{recast:120},e=>e.warn('target.unchecked','味方対象・距離・移す敵視は未検証です。'));
 }
 const initial=()=>({combat:false,combo:null,comboUntil:0,comboUnknown:false,buffs:{},uncertain:{}});
 return Object.freeze({build,timed,consume,gain,unknownGain,spend,spendMP,combo,roles,initial});
})();
