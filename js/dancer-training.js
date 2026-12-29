'use strict';
// 共通練習画面へ接続。踊り子専用HUD／独自時計／ダメージ式は追加しない。
(()=>{
 const actions=new Map(DancerData.actions.map(a=>[a.id,a]));
 const stepGroups=[['カスケード','ウィンドミル','薔薇のアンボワテ'],['ファウンテン','ブレードシャワー','小鳥のアントルシャ'],['リバースカスケード','ライジングウィンドミル','緑葉のジュテ'],['ファウンテンフォール','ブラッドシャワー','金冠のピルエッテ']];
 const replacements=[['スタンダードステップ','スタンダードフィニッシュ','フィニシングムーブ'],['テクニカルステップ','テクニカルフィニッシュ','ティラナ'],['剣の舞い','暁の舞い'],['インプロビゼーション','インプロビゼーション・フィニッシュ'],['クローズドポジション','クローズドポジション解除']];
 function bindingNames(id){if(id==='item')return ['＊＊の＊薬Gx'];const name=actions.get(id)?.name;if(!name)return [];const group=replacements.find(g=>g.includes(name));if(group)return group;const step=stepGroups.find(g=>g.includes(name));return step?[name,step[2]]:[name];}
 RotationPracticeJobs.register('dancer',{
  actions:DancerData.actions,timing:parameters=>RotationDancerPractice.timing(parameters),
  identity:profile=>JSON.stringify([profile.id,profile.job,profile.sets,profile.parameters?.level,profile.parameters?.skillSpeed]),
  create:(profile,hooks)=>RotationDancerPractice.create({skillSpeed:RotationDancerPractice.timing(profile.parameters).speed,...hooks}),
  bindingNames,acceptsResolved:(source,name)=>source.name===name||['スタンダードステップ','テクニカルステップ','剣の舞い','インプロビゼーション','クローズドポジション'].includes(source.name)&&bindingNames(source.id).includes(name)||stepGroups.some(g=>g.slice(0,2).includes(source.name)&&g[2]===name),
  mountHud(){},renderHud(){},disposeHud:host=>host.replaceChildren(),
  slotView:(model,id)=>({...model.view(id),showCharges:actions.get(id)?.name==='アン・アヴァン'}),
  damage:(profile,event,random)=>RotationDancerDamage.directAction(profile,event.name,event.state,random)
 });
})();
