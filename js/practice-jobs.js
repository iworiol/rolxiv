'use strict';
// 本ツール内の練習ジョブ差し替え口。登録は起動時だけ、セッションや保存を所有しない。
window.RotationPracticeJobs=(()=>{const jobs=new Map();return {
 register(key,adapter){if(jobs.has(key))throw Error('練習ジョブの二重登録：'+key);for(const method of ['timing','create','bindingNames','acceptsResolved','mountHud','renderHud','slotView'])if(typeof adapter[method]!=='function')throw Error('練習ジョブに必要な処理がありません：'+method);if(!Array.isArray(adapter.actions))throw Error('練習ジョブのアクション一覧が不正です');jobs.set(key,Object.freeze({...adapter}));},
 get:key=>jobs.get(key),get defaultJob(){return jobs.keys().next().value;},
 timing(profile){const job=jobs.get(profile.job);return job?job.timing(profile.parameters):{error:'選択中のジョブは操作練習に未対応です。'};},
 create(profile,hooks={}){const job=jobs.get(profile.job),info=this.timing(profile);if(info.error)throw Error(info.error);return job.create(profile,hooks);},
 identity(profile){return jobs.get(profile.job)?.identity?.(profile)??JSON.stringify([profile.id,profile.job,profile.sets,profile.parameters]);}
};})();
