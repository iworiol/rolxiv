'use strict';
// 既存2ジョブだけを従来の独立モデルへ接続。練習側の登録・実装は変更しない。
(()=>{
 function compilationDiagnostic(error,job){
  const message=error.message;
  if(/未定義|未対応|確認できません|3000件|60分|練習するアクションがありません/.test(message))return {severity:'Warning',message:'検査対象外・未検証：'+message};
  if(/^「.*」の条件が合いません。|^「.*」を実行できません：/.test(message)){
   if(job==='dancer')return {severity:'Warning',message:'固定条件での試行では実行できませんでした。Proc・外部供給等の条件で結果が変わるため、成立不能とは断定しません。'+message};
   const confirmed=job==='samurai'&&(/^「.*」の条件が合いません。/.test(message)||/剣気が\d+必要|剣圧が\d+必要|閃がありません|実行可がありません|戦闘状態で使用/.test(message));
   return {severity:confirmed?'Error':'Warning',message:(confirmed?'検査条件内で実行条件の不足を確認しました。':'タイミング等の検査条件により実行を確認できませんでした。')+message};
  }
  return null;
 }
 for(const [job,data]of [['samurai',SamuraiData],['dancer',DancerData]])RotationCheckJobs.register(job,{
  sourcePatch:data.sourcePatch,ruleRevision:'legacy-1',coverage:['既存練習モデルの順序・実行条件・追加待ち'],
  premise:job==='dancer'?' 踊り子は固定乱数での試行です。ステップ欄は当回の出題に置換し、Proc依存の成功・失敗を一般化しません。':'',
  check({rotation:r,library:copy,locations,speed}){
   const diagnostics=[];let current=null;
   try{
    RotationRhythm.compile(r,copy,{job:r.job,parameters:{level:100,skillSpeed:speed},sets:[]},{skipBindings:true,modelOptions:{danceSeed:271828},onEntry(entry){if(entry.type!=='break')current=locations.get(String(entry.id))||null;if(entry.type==='item')diagnostics.push({...current,severity:'Warning',message:'アイテムの効果・使用条件は検査対象外です。'});},onWait(entry,seconds){diagnostics.push({...locations.get(String(entry.id)),severity:'Warning',message:'この技を使うには、リキャスト回復を約'+seconds.toFixed(2)+'秒待つ必要があります。'});}});
    return {state:'complete',status:(diagnostics.length?'検査した範囲に指摘があります':'検査した範囲では指摘なし')+(job==='dancer'?'（固定条件での試行）':''),diagnostics};
   }catch(error){
    const diagnostic=compilationDiagnostic(error,job);
    if(!diagnostic)return {state:'failed',status:'チェック処理を完了できませんでした（未検査の範囲あり）',diagnostics};
    diagnostics.push({...current,...diagnostic});
    return {state:'stopped',status:(job==='dancer'?'固定条件での試行を中断しました':'検査を中断しました')+'（未検査の範囲あり）',diagnostics};
   }
  }
 });
})();
