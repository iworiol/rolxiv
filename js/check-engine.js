'use strict';
// 参考チェックの順送り時計・チャージ・構造化診断。DOM／実時間／保存は持たない。
window.RotationCheckEngine=(()=>{
 class Stop extends Error{constructor(code,message,severity){super(message);this.diagnostic={code,message,severity};}}
 function run(context,definition){
  const diagnostics=[],state=definition.initial(),cooldowns=new Map();let time=0,gcdUntil=0,lockUntil=0,current=null;
  const round=n=>Math.round(n*1e6)/1e6;
  const env={state,speed:context.speed,get time(){return time;},
   warn(code,message){diagnostics.push({...current,code,severity:'Warning',message});},
   stop(code,message,severity='Error'){throw new Stop(code,message,severity);},
   reduceCooldown(key,seconds){const timers=cooldowns.get(key);if(timers)cooldowns.set(key,timers.map(t=>Math.max(time,t-seconds)));},
   buff(key){const value=state.buffs[key];if(!value)return {known:true,active:false,stacks:0};if(value.unknown)return {known:false,active:false,stacks:0};if(value.until<=time+1e-8)return {known:false,active:false,stacks:0};return {known:true,active:true,stacks:value.stacks};},
   setBuff(key,seconds,stacks=1){state.buffs[key]={until:time+seconds,stacks};},
   clearBuff(key){delete state.buffs[key];},
   requireBuff(key){const b=this.buff(key);if(!b.known)this.stop('time.assumed','「'+key+'」の効果時間は近似時刻では確認できません。後続は未検査です。','Warning');if(!b.active)this.stop('condition.missing','検査条件内で「'+key+'」がありません。');return b;}
  };
  try{
   if(context.entries.length>3000)env.stop('check.limit','チェック対象は3000件までです。未検査の範囲があります。','Warning');
   for(const {entry,location}of context.entries){
    current=location;
    if(entry.type==='break')continue;
    if(entry.type==='wait'){time=round(Math.max(time,gcdUntil,lockUntil)+2.5);if(time>3600)env.stop('check.limit','チェック時間が60分を超えたため、後続は未検査です。','Warning');continue;}
    if(entry.type==='item'){definition.onItem?.(env);env.warn('item.unchecked','アイテムの効果・使用条件は検査対象外です。');continue;}
    const rule=definition.actions.get(entry.actionId);
    if(!rule||entry.type==='unknown')env.stop('action.unsupported','このアクションの効果・実行条件はチェック未対応です。後続は未検査です。','Warning');
    const ordinary=Math.max(time,lockUntil,rule.type==='gcd'?gcdUntil:0);time=round(ordinary);
    const key=(typeof rule.cooldownKey==='function'?rule.cooldownKey(env):rule.cooldownKey)||entry.actionId;
    const timers=(cooldowns.get(key)||[]).filter(t=>t>ordinary+1e-8),charges=rule.charges||1;
    const at=Math.max(ordinary,timers.length>=charges?timers[0]:0);
    if(at>ordinary+.01)env.warn('cooldown.wait','この技を使うには、リキャスト回復を約'+(at-ordinary).toFixed(2)+'秒待つ必要があります。');
    time=round(at);if(time>3600)env.stop('check.limit','チェック時間が60分を超えたため、後続は未検査です。','Warning');
    const cast=typeof rule.cast==='function'?rule.cast(env):(rule.cast||0),started=time;
    // 付与技自身は付与前の速度で開始する。既存の数値指定・標準GCDは維持。
    const gcd=rule.type==='gcd'?(typeof rule.gcd==='function'?rule.gcd(env):(rule.gcd??RotationSpeed.gcd(context.speed))):0;
    rule.execute(env);
    const recast=typeof rule.recast==='function'?rule.recast(env):rule.recast;
    if(recast){const pending=timers.filter(t=>t>time+1e-8);pending.push(round(Math.max(time,pending.at(-1)||time)+recast));cooldowns.set(key,pending);}
    if(rule.type==='gcd')gcdUntil=round(started+gcd);
    time=round(started+cast);if(time>3600)env.stop('check.limit','チェック時間が60分を超えたため、後続は未検査です。','Warning');lockUntil=round(time+(cast?(rule.completionLock??.1):(rule.lock??.6)));
   }
   return {state:'complete',status:diagnostics.length?'検査した範囲に指摘があります':'検査した範囲では指摘なし',diagnostics};
  }catch(error){
   if(!(error instanceof Stop))throw error;
   diagnostics.push({...current,...error.diagnostic});return {state:'stopped',status:'検査を中断しました（未検査の範囲あり）',diagnostics};
  }
 }
 return Object.freeze({run});
})();
