'use strict';
// 編集専用の独立したモデルで、既存の練習計画処理を参考情報へ変換する。
window.RotationCheck=(()=>{
 const guidance='使用順と実行条件の参考チェックです。Errorは条件の不一致、Warningは待ち時間や未確認の条件です。回し全体の成立・最適性は保証しません。';
 function run(rotation,library){
  const diagnostics=[];
  if(!rotation||rotation.job==='none')return {state:'not-run',status:'未検査：ジョブを選択してください',diagnostics,premise:guidance};
  const adapter=RotationCheckJobs.get(rotation.job);if(!adapter)return {state:'not-run',status:'未検査：このジョブはチェック未対応です',diagnostics,premise:guidance};
  const speed=RotationSpeed.read(rotation),premise=guidance+' 順序チェック：'+RotationSpeed.label(rotation.job)+' '+speed+'・モデル初期状態から開始し、リキャスト待ちを許容。盤面の時刻・外部バフ・コンボの最適性は検証しません。'+(adapter.premise||'');
  const copy=structuredClone(library),r=copy.find(item=>item.id===rotation.id);
  if(!r)return {state:'failed',status:'チェックを完了できませんでした（未検査）',diagnostics,premise};
  let current=null,phase='references';const locations=new Map(),resolved=[];let count=0;
  try{
   for(const [sectionIndex,section]of RotationSections.models(r.entries,r).entries()){
    const sectionTitle=section.owner.sectionTitle||'区間'+(sectionIndex+1);
    current={sectionKey:section.key,sectionTitle};
    const actions=RotationSections.resolve(section,r,copy);
    actions.forEach((entry,index)=>{const id=section.owner.sectionRef?'section-copy-'+section.key+'-'+entry.id:entry.id;locations.set(String(id),{entryId:id,sectionKey:section.key,sectionTitle,position:index+1,name:entry.name,reference:section.owner.sectionRef?{...section.owner.sectionRef}:null});resolved.push({entry:{...entry,id},location:locations.get(String(id))});count++;});
   }
   if(!count)return {state:'not-run',status:'未検査：チェックするアクションがありません',diagnostics,premise};
   phase='compile';current=null;
   return {...RotationCheckJobs.run(r.job,{rotation:r,library:copy,locations,entries:resolved,speed,level:100}),premise};
  }catch(error){
   const diagnostic=phase==='references'&&/参照|区間|別ジョブ/.test(error.message)?{severity:'Error',message:'区間参照の不整合を確認しました。'+error.message}:null;
   if(!diagnostic)return {state:'failed',status:'チェック処理を完了できませんでした（未検査の範囲あり）',diagnostics,premise};
   diagnostics.push({...current,...diagnostic});
   return {state:'stopped',status:(r.job==='dancer'&&phase==='compile'?'固定条件での試行を中断しました':'検査を中断しました')+'（未検査の範囲あり）',diagnostics,premise};
  }
 }
 return {guidance,run(rotation,library){const result=run(rotation,library);const errors=result.diagnostics.filter(d=>d.severity==='Error').length,warnings=result.diagnostics.filter(d=>d.severity==='Warning').length;return {...result,errors,warnings,status:'Error '+errors+'件 / Warning '+warnings+'件 — '+result.status};}};
})();
