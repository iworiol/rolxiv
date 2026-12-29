'use strict';
// ヒーラー4ジョブのチェック内だけで使用。効果文・MP回復力の実行時解析はしない。
window.RotationCheckHealer=(()=>{
 function timed(e,key){const b=e.buff(key);if(!b.known)e.stop('time.assumed','「'+key+'」の期限・継続は近似時刻では確認できません。後続は未検査です。','Warning');return b;}
 function consume(e,key){const b=e.requireBuff(key);if(b.stacks===1)e.clearBuff(key);else e.state.buffs[key].stacks--;}
 function gain(e,key,n,max,label){if(e.state[key]+n>max)e.warn('resource.overcap',label+'が上限'+max+'を超えるため、超過分は蓄積されません。');e.state[key]=Math.min(max,e.state[key]+n);}
 function spend(e,key,n,label){if(e.state[key]<n){if(e.state.uncertain[key])e.stop('state.unknown',label+'の残量・獲得は未検証です（'+e.state.uncertain[key]+'）。','Warning');e.stop('resource.insufficient','検査条件内で'+label+'が'+n+'必要です（現在'+e.state[key]+'）。');}e.state[key]-=n;}
 function mp(e,cost){if(e.state.mp<cost)e.stop('resource.mp-unverified','MP'+cost+'の消費条件を確認できません。自然回復・継続回復・外部供給や未検証の無料化は加算していません。','Warning');e.state.mp-=cost;}
 function recoverMP(e,n){e.state.mp=Math.min(10000,e.state.mp+n);}
 function combat(e){if(e.state.combat===null)e.stop('combat.unverified','回復等による戦闘開始が未検証のため、戦闘状態の条件を確認できません。','Warning');if(!e.state.combat)e.stop('condition.combat','検査条件内では未戦闘です。戦闘状態が必要です。');}
 function attack(e){if(e.state.combat!==true){e.state.combat=true;e.state.combatSince=e.time;}}
 function healing(e){if(e.state.combat===false)e.state.combat=null;}
 function replaced(e,name){e.stop('action.replaced','検査条件内では置換先の「'+name+'」を使う状態です。');}
 function timePool(e,key,since,label){
  if(since===null||e.state.poolStopped[key])return;
  let next=e.state.poolNext[key]??since+20,added=0;
  while(e.time+1e-8>=next&&e.state[key]<3){e.state[key]++;added++;next+=20;}
  e.state.poolNext[key]=next;
  if(added&&!e.state.poolNotice[key]){e.warn('time.resource-assumed',label+'は近似時計の20秒周期・開始時0で計算しています。実際の蓄積時刻は保証しません。');e.state.poolNotice[key]=true;}
  if(e.state[key]===3){e.state.poolStopped[key]=true;e.state.uncertain[key]='上限到達後の時間蓄積・再開位相は未検証';}
 }
 function build(data,{sync=()=>{},haste=()=>0,casting=(e,n)=>n}={}){
  const actions=new Map(),find=(name,index=0)=>{const list=data.actions.filter(a=>a.name===name),a=list[index];if(!a)throw Error('チェック用アクションがありません：'+name);return a;};
  const b={actions,
   addId(id,options={},effect=()=>{}){const a=data.actions.find(a=>a.id===id);if(!a)throw Error('チェック用IDがありません：'+id);actions.set(id,{type:a.type,...options,execute(e){sync(e);effect(e);if(options.attack)attack(e);if(options.heal)healing(e);}});},
   add(name,options={},effect=()=>{},index=0){b.addId(find(name,index).id,options,effect);},
   spell(name,{mp:cost=0,cast:base=0,before=()=>{},costFor=null,...options}={},effect=()=>{},index=0){
    const castBefore=e=>casting(e,base,name),actualCast=e=>{
     if(!base)return 0;const reduced=castBefore(e),swift=timed(e,'迅速魔');
     if(swift.active&&reduced===0)e.stop('cast.overlap-unverified','迅速魔と別の無詠唱効果が重なる場合の消費順は未検証です。','Warning');
     if(swift.active)return 0;
     return Math.round(reduced*RotationSamuraiPractice.gcdForSpeed(e.speed,haste(e))/2.5*100)/100;
    };
    b.add(name,{gcd:e=>RotationSamuraiPractice.gcdForSpeed(e.speed,haste(e)),...options,cast:actualCast},e=>{
     before(e);mp(e,costFor?costFor(e):cost);
     if(base&&castBefore(e)>0&&timed(e,'迅速魔').active)consume(e,'迅速魔');
     effect(e);
    },index);
   },
   alias(old,name){const a=find(old),base=find(name),rule=actions.get(base.id);if(!rule)throw Error('チェック旧技対応が不正です：'+old);actions.set(a.id,{...rule,cooldownKey:rule.cooldownKey||base.id});}
  };
  return b;
 }
 function roles(b){
  b.spell('リポーズ',{mp:600,cast:2.5},e=>{healing(e);e.warn('target.unchecked','対象・睡眠耐性と戦闘開始は未検証です。');});
  b.spell('エスナ',{mp:400,heal:true},e=>e.warn('target.unchecked','対象の解除可能な弱体効果は未検証です。'));
  b.add('ルーシッドドリーム',{recast:60});b.add('迅速魔',{recast:40},e=>e.setBuff('迅速魔',10));b.add('堅実魔',{recast:120});
  b.add('救出',{recast:120},e=>{combat(e);e.warn('target.unchecked','味方対象・状態・移動可否は未検証です。');});
 }
 const initial=()=>({mp:10000,combat:false,combatSince:null,buffs:{},uncertain:{},poolNext:{},poolStopped:{},poolNotice:{}});
 return Object.freeze({build,timed,consume,gain,spend,mp,recoverMP,combat,attack,healing,replaced,timePool,roles,initial});
})();
