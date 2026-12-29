'use strict';
// キャスター4ジョブのチェック内だけで使う。表示用説明文は解析しない。
window.RotationCheckCaster=(()=>{
 function timed(e,key){const b=e.buff(key);if(!b.known)e.stop('time.assumed','「'+key+'」の期限・継続は近似時刻では確認できません。後続は未検査です。','Warning');return b;}
 function consume(e,key){const b=e.requireBuff(key);if(b.stacks===1)e.clearBuff(key);else e.state.buffs[key].stacks--;}
 function gain(e,key,n,max,label){if(e.state[key]+n>max)e.warn('resource.overcap',label+'が上限'+max+'を超えるため、超過分は蓄積されません。');e.state[key]=Math.min(max,e.state[key]+n);}
 function spend(e,key,n,label){if(e.state[key]<n){if(e.state.uncertain[key])e.stop('state.unknown',label+'の残量・獲得は未検証です（'+e.state.uncertain[key]+'）。','Warning');e.stop('resource.insufficient','検査条件内で'+label+'が'+n+'必要です（現在'+e.state[key]+'）。');}e.state[key]-=n;}
 function mp(e,n){if(e.state.mp<n)e.stop('resource.mp-unverified','MP'+n+'の消費条件を確認できません。自然／継続回復・外部供給や不明な無料化は加算していません。','Warning');e.state.mp-=n;}
 function recoverMP(e,n){e.state.mp=Math.min(10000,e.state.mp+n);}
 function combat(e){if(e.state.combat===null)e.stop('combat.unverified','戦闘開始が未検証のため、この実行条件を確認できません。','Warning');if(!e.state.combat)e.stop('condition.combat','検査条件内では未戦闘です。戦闘状態が必要です。');}
 function replaced(e,name){e.stop('action.replaced','検査条件内では置換先の「'+name+'」を使う状態です。');}
 function build(data,{sync=()=>{},pre=()=>{},post=()=>{},instant=()=>null}={}){
  const actions=new Map(),find=name=>{const a=data.actions.find(a=>a.name===name&&a.group!=='ペットアクション');if(!a)throw Error('チェック用アクションがありません：'+name);return a;};
  const b={actions,
   addId(id,options={},effect=()=>{}){const a=data.actions.find(a=>a.id===id);if(!a)throw Error('チェック用IDがありません：'+id);actions.set(id,{type:a.type,...options,execute(e){sync(e);pre(e,a.name,a.type,options);effect(e);if(options.attack)e.state.combat=true;else if(options.heal&&e.state.combat===false)e.state.combat=null;post(e,a.name,a.type,options);}});},
   add(name,options={},effect=()=>{}){b.addId(find(name).id,options,effect);},
   spell(name,{cast:base=0,mp:cost=0,gcd=2.5,fixed=false,before=()=>{},...options}={},effect=()=>{}){
    b.add(name,{gcd:e=>{const n=typeof gcd==='function'?gcd(e):gcd;return fixed?n:Math.round(n*RotationSpeed.gcd(e.speed)/2.5*100)/100;},...options,cast:e=>{
     const native=typeof base==='function'?base(e):base,key=native?instant(e,name,native):null,swift=native?timed(e,'迅速魔'):null;
     if(key&&swift.active)e.stop('cast.overlap-unverified','迅速魔と別の無詠唱効果が重なる場合の消費順は未検証です。','Warning');
     const used=key||(swift?.active?'迅速魔':null),seconds=used?0:Math.round(native*RotationSpeed.gcd(e.speed)/2.5*100)/100;
     e.state.castPlan={name,native,key:used,seconds};return seconds;
    }},e=>{before(e);const plan=e.state.castPlan;mp(e,typeof cost==='function'?cost(e):cost);if(plan?.key)consume(e,plan.key);effect(e,plan);});
   },
   alias(old,name){const a=find(old),base=find(name),rule=actions.get(base.id);if(!rule)throw Error('チェック旧技対応が不正です：'+old);actions.set(a.id,{...rule,cooldownKey:rule.cooldownKey||base.id});}
  };return b;
 }
 function roles(b){b.add('アドル',{recast:90});b.spell('スリプル',{mp:800,cast:2.5},e=>{if(e.state.combat===false)e.state.combat=null;e.warn('target.unchecked','対象・睡眠耐性と戦闘開始は未検証です。');});b.add('ルーシッドドリーム',{recast:60});b.add('迅速魔',{recast:40},e=>e.setBuff('迅速魔',10));b.add('堅実魔',{recast:120});}
 const initial=()=>({mp:10000,combat:false,buffs:{},uncertain:{},castPlan:null});
 return Object.freeze({build,timed,consume,gain,spend,mp,recoverMP,combat,replaced,roles,initial});
})();
