'use strict';
// 練習の利用設定。編集履歴や練習セッションを持たず、appのユーザーデータ保存を使う。
window.RotationTrainingSettings=(()=>{
 const defaults=()=>({selectedRotation:'free',soundEnabled:false,volume:30,hideFuture:false,workspaceMode:'rotation',simulatorTab:'layout'});let value=defaults(),save=()=>{},context;
 function decode(data,ids){if(data===undefined)return defaults();if(!data||typeof data!=='object'||Array.isArray(data)||typeof data.soundEnabled!=='boolean'||!Number.isFinite(data.volume)||data.volume<0||data.volume>100||!(data.selectedRotation==='free'||Number.isSafeInteger(data.selectedRotation)&&data.selectedRotation>0))throw Error('練習設定が不正です');if(data.hideFuture!==undefined&&typeof data.hideFuture!=='boolean')throw Error('練習表示設定が不正です');if(data.workspaceMode!==undefined&&!['rotation','xhb'].includes(data.workspaceMode)||data.simulatorTab!==undefined&&!['layout','parameters','rhythm'].includes(data.simulatorTab))throw Error('画面設定が不正です');return {workspaceMode:data.workspaceMode??'rotation',simulatorTab:data.simulatorTab??'layout',hideFuture:data.hideFuture??false,selectedRotation:data.selectedRotation==='free'||ids.has(data.selectedRotation)?data.selectedRotation:'free',soundEnabled:data.soundEnabled,volume:data.volume};}
 const get=()=>({...value});
 function update(patch){const next={...value,...patch};if(JSON.stringify(next)===JSON.stringify(value))return;value=next;save();}
 function unlock(){if(!value.soundEnabled)return;try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;context??=new Audio();if(context.state==='suspended')context.resume().catch(()=>{});}catch{}}
 function play(){if(!value.soundEnabled||value.volume===0||!context||context.state!=='running')return;try{const now=context.currentTime,osc=context.createOscillator(),gain=context.createGain();osc.type='triangle';osc.frequency.value=700;gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(value.volume/100*.15,now+.004);gain.gain.exponentialRampToValueAtTime(.0001,now+.055);osc.connect(gain);gain.connect(context.destination);osc.onended=()=>{osc.disconnect();gain.disconnect();};osc.start(now);osc.stop(now+.06);}catch{}}
 document.addEventListener('pointerdown',unlock);document.addEventListener('keydown',unlock);
 return {get,update,decode,restore(data){value=data||defaults();},connect(callback){save=callback;},unlock,play};
})();
