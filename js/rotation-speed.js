'use strict';
// ローテーションの速度値。旧GCD秒数を入力元へ戻さない。
window.RotationSpeed=(()=>{
 const casters=new Set(['whitemage','scholar','astrologian','sage','blackmage','summoner','redmage','pictomancer']);
 const valid=value=>Number.isSafeInteger(value)&&value>=420&&value<=10000;
 const read=rotation=>rotation.speed===undefined?420:rotation.speed;
 function gcd(speed){return RotationSamuraiPractice.gcdForSpeed(speed);}
 function schedule(items,job,speed){
  const base=gcd(speed),model=job==='samurai'?RotationSamuraiPractice.create({skillSpeed:speed}):null;
  const events=[];let clock=0,previousStart=0,interval=base,pending=[],hasSkill=false;
  function flush(){pending.forEach((event,index)=>{event.start=hasSkill?previousStart+interval*(index+1)/(pending.length+1):0;event.end=event.start;model?.timingStep(event.actionId,event.start);});pending=[];}
  for(const entry of items){
   if(entry.type==='break'){events.push({...entry,start:clock,end:clock});continue;}
   if(entry.type==='gcd'||entry.type==='wait'){
    flush();const event={...entry,start:clock};
    const timing=entry.type==='gcd'?model?.timingStep(entry.actionId,clock):null;
    interval=entry.type==='wait'?2.5:(timing?.gcd??base);previousStart=clock;clock=Math.round((clock+interval)*1e6)/1e6;hasSkill=true;
    events.push({...event,end:clock,gcdSeconds:interval,timingEstimated:Boolean(timing?.error)});
   }else{const event={...entry,start:clock,end:clock};events.push(event);pending.push(event);}
  }
  flush();return events;
 }
 return {valid,read,gcd,schedule,label:job=>casters.has(job)?'スペルスピード':'スキルスピード'};
})();
