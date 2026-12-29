'use strict';
// 順送り練習の理論計画と進行。DOM・実時間・保存を持たない。
window.RotationRhythm=(()=>{
 function bindingNames(id,job=RotationPracticeJobs.defaultJob){return RotationPracticeJobs.get(job)?.bindingNames(id)||[];}
 function compile(rotation,library,profile,options={}){
  if(!rotation)throw Error('ローテーションを選択してください。');if(rotation.job!==profile.job)throw Error('ローテーション練習は同じジョブを選択してください。');const adapter=RotationPracticeJobs.get(profile.job);if(!adapter)throw Error('選択中のジョブは操作練習に未対応です。');const actions=new Map(adapter.actions.map(a=>[a.id,a])),names=new Map(adapter.actions.map(a=>[a.name,a]));
  const timing=RotationPracticeJobs.timing(profile);if(timing.error)throw Error(timing.error);
  const raw=RotationSections.expand(rotation.entries,rotation,library);const unknown=raw.find(e=>e.type==='unknown');if(unknown){options.onEntry?.(unknown);throw Error('未定義アクションがあるため練習できません。配置を確認してください。');}if(raw.length>3000)throw Error('試作の練習対象は3000件までです。');
  const bound=new Set((profile.sets||[]).flatMap(set=>[...set.L,...set.R]).filter(Boolean).flatMap(id=>adapter.bindingNames(id)));
  const notes=[];let cursor=0,end=0,section=rotation.sectionTitle||'区間1',sectionNumber=1;
  const simulation=RotationPracticeJobs.create(profile,options.modelOptions||{});
  for(const entry of raw){
   options.onEntry?.(entry);
   if(entry.type==='break'){section=entry.sectionTitle||'区間'+(++sectionNumber);continue;}
   if(entry.type==='wait'){const at=Math.max(cursor,simulation.snapshot().gcdUntil,simulation.snapshot().cast?.end||0);cursor=at+2.5;simulation.advance(cursor);notes.push({index:notes.length,name:'待機',actionId:'wait',type:'wait',at,completeAt:cursor,seconds:2.5,section});end=cursor;continue;}
   if(entry.type==='item'){for(let step=0;step<4;step++){const state=simulation.snapshot();cursor=Math.max(cursor,state.lockUntil,state.cast?.end||0);simulation.advance(cursor);if(simulation.snapshot().lockUntil<=cursor+1e-8)break;}notes.push({index:notes.length,name:'＊＊の＊薬Gx',actionId:'item',type:'item',at:cursor,section,detail:entry.detail});notes.at(-1).completeAt=cursor;end=cursor;continue;}
   if(!actions.has(entry.actionId))throw Error('練習未対応のアクション：'+entry.name);
   // 詠唱完了で新しい硬直が発生し、置換先も変わるため、進めた後に待ち時間を再評価する。
   let plannedId=entry.actionId;
   if(options.onWait){const view=simulation.view(plannedId),state=simulation.snapshot();const ordinary=Math.max(0,actions.get(plannedId)?.type==='gcd'?state.gcdUntil-state.time:0,(state.cast?.end||0)-state.time,state.lockUntil-state.time);if(view.cooldown>ordinary+.01)options.onWait(entry,view.cooldown-ordinary);}
   for(let step=0;step<8;step++){plannedId=simulation.planInput?.(entry.actionId)??entry.actionId;const before=simulation.view(plannedId);cursor=Math.max(cursor,simulation.snapshot().time+before.wait);simulation.advance(cursor);if(simulation.view(plannedId).wait<=.00001)break;}
   plannedId=simulation.planInput?.(entry.actionId)??entry.actionId;
   const resolved=simulation.resolve(plannedId),source=actions.get(plannedId);if(!source)throw Error('計画中のアクションを確認できません。');
   if(!adapter.acceptsResolved(source,resolved))throw Error('「'+source.name+'」の条件が合いません。この位置で使える技は「'+resolved+'」です。');
   const result=simulation.input(plannedId);if(!result.ok||result.queued)throw Error('「'+source.name+'」を実行できません：'+(result.message||'タイミングを確認してください。'));
   const action=names.get(result.name),state=simulation.snapshot();notes.push({index:notes.length,name:result.name,actionId:action.id,type:action.type,at:cursor,section,detail:action});
   notes.at(-1).completeAt=state.cast?.end??cursor;end=notes.at(-1).completeAt;
   if(end>3600)throw Error('試作の練習時間は60分までです。リキャスト待ちも確認してください。');
  }
  if(!notes.length)throw Error('練習するアクションがありません。');
  const missing=[...new Set(notes.filter(n=>n.type!=='wait'&&!bound.has(n.name)).map(n=>n.name))];if(!options.skipBindings&&missing.length)throw Error('クロスホットバーへ登録してください：'+missing.join('・'));
  const modelOptions=simulation.replayOptions?.();return {job:profile.job,title:rotation.title,notes,duration:end-notes[0].at,speed:timing.speed,assumed:timing.assumed,...(modelOptions?{modelOptions:structuredClone(modelOptions)}:{})};
 }
 function session(plan){const job=plan.job||RotationPracticeJobs.defaultJob,adapter=RotationPracticeJobs.get(job);if(!adapter)throw Error('練習ジョブが未登録です。');const names=new Map(adapter.actions.map(a=>[a.name,a]));let index=0,wrong=0,startedAt=null,finishedAt=null,last='最初の技を実行すると計測を始めます。',lastSource=null,lastRejected='',cast=null,waitUntil=null;const results=plan.notes.map(()=>({status:'pending'})),recentSources=new Set(),previousSources=new Set();
  function reject(message){wrong++;last=message;}
  function rejectInput(name,message){const key=name+'：'+message;if(lastRejected!==key){lastRejected=key;reject(message);}}
  function acceptInput(name,time,source=name){if(finishedAt!==null)return false;const next=plan.notes[index];if(!next||next.type==='wait')return false;const matches=next.name===name||Boolean(cast&&bindingNames(names.get(source)?.id||source,job).includes(next.name));if(!matches&&(source===lastSource||recentSources.has(source)||previousSources.has(source)))return false;if(!matches){rejectInput(name,'今使う技は「'+next.name+'」です。');return false;}return true;}

  function judge(name,time,event={}){if(finishedAt!==null)return false;const note=plan.notes[index];if(!note||note.name!==name||note.type==='wait'){rejectInput(name,'今使う技は「'+(note?.name||'実行完了待ち')+'」です。');return false;}if(startedAt===null)startedAt=time;lastSource=event?.source||name;if(note.type==='gcd'){previousSources.clear();for(const used of recentSources)previousSources.add(used);recentSources.clear();}recentSources.add(lastSource);lastRejected='';const completeAt=event?.completeAt??time;results[index]={status:completeAt>time?'casting':'hit',time};if(completeAt>time)cast={index,name,completeAt};index++;last='実行：'+name;if(index===plan.notes.length&&!cast)finishedAt=time;return true;}
  function complete(event){if(!cast||cast.name!==event.name)return;results[cast.index]={...results[cast.index],status:'hit',completedAt:event.time};cast=null;if(index===plan.notes.length)finishedAt=event.time;}
  function advance(time,state={}){if(finishedAt!==null)return;
   if(cast&&!state.cast){index=cast.index;results[index]={status:'pending'};last='詠唱が中断されました。「'+cast.name+'」をもう一度実行してください。';cast=null;waitUntil=null;lastSource=null;recentSources.clear();previousSources.clear();lastRejected='';}
   let guard=0;while(plan.notes[index]?.type==='wait'&&guard++<3000){if(startedAt===null)startedAt=time;if(waitUntil===null)waitUntil=Math.max(results[index-1]?.completedAt??results[index-1]?.time??startedAt,state.gcdUntil||0,state.cast?.end||0)+(plan.notes[index].seconds||2.5);if(time<waitUntil-1e-8)break;results[index]={status:'hit',time:waitUntil};last='待機を完了しました。';index++;if(index===plan.notes.length)finishedAt=waitUntil;waitUntil=null;}
  }
  function snapshot(time=0){const elapsed=startedAt===null?0:Math.max(0,(finishedAt??time)-startedAt);return {index,wrong,startedAt,finishedAt,elapsed,theory:plan.duration,difference:elapsed-plan.duration,next:plan.notes[index]||null,results,last,cast,waitRemaining:waitUntil===null?null:Math.max(0,waitUntil-time)};}
  return {advance,judge,complete,rejectInput,acceptInput,snapshot};
 }

 return {compile,session,bindingNames};
})();
