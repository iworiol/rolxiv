'use strict';
// チェック専用の登録窓口。練習ジョブ・HUD・XHB・保存を所有しない。
window.RotationCheckJobs=(()=>{
 const jobs=new Map(),states=new Set(['complete','stopped','not-run','failed']);
 return Object.freeze({
  register(job,adapter){
   if(typeof job!=='string'||!job||jobs.has(job))throw Error('チェックジョブの識別情報が不正または重複しています。');
   if(!adapter||typeof adapter.check!=='function'||!adapter.sourcePatch||!adapter.ruleRevision||!Array.isArray(adapter.coverage)||!adapter.coverage.length||adapter.coverage.some(s=>typeof s!=='string'||!s))throw Error('チェックジョブに必要な情報がありません。');
   jobs.set(job,Object.freeze({...adapter,coverage:Object.freeze([...adapter.coverage])}));
  },
  get:job=>jobs.get(job),
  supported:()=>[...jobs.keys()],
  run(job,context){
   const adapter=jobs.get(job);if(!adapter)throw Error('チェック未対応のジョブです。');
   const result=adapter.check(context);
   if(!result||!states.has(result.state)||typeof result.status!=='string'||!Array.isArray(result.diagnostics)||result.diagnostics.some(d=>!d||!['Error','Warning'].includes(d.severity)||typeof d.message!=='string'||!d.message))throw Error('チェック判定器の戻り値が不正です。');
   return result;
  }
 });
})();
