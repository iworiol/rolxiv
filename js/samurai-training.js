'use strict';
// 侍のルール・置換先・HUD・ダメージを共通練習へ接続する。モデル本体はDOMを持たない。
(()=>{
 const actions=new Map(SamuraiData.actions.map(a=>[a.id,a]));
 const names=new Map(SamuraiData.actions.map(a=>[a.name,a]));
 const dynamic=new Set(['居合術','燕返し','奥義波切','意気衝天','刃風','風雅','心眼']);
 const iai=['居合術','彼岸花','天下五剣','乱れ雪月花','天道五剣','天道雪月花'];
 const kaeshi=['燕返し','返し五剣','返し雪月花','天道返し五剣','天道返し雪月花'];
 function bindingNames(id){const name=actions.get(id)?.name;if(id==='item')return ['＊＊の＊薬Gx'];if(iai.includes(name))return iai;if(kaeshi.includes(name))return kaeshi;if(['奥義波切','返し波切'].includes(name))return ['奥義波切','返し波切'];if(name==='意気衝天')return ['意気衝天','残心'];return [({'刃風':'暁風','風雅':'風光','心眼':'天眼通'})[name]||name];}

 const hud="<div id=\"samGauge\" class=\"sam-gauge\" aria-hidden=\"true\"><div class=\"sam-gauge-sen\"><span data-sen=\"雪\" class=\"sam-sen-symbol snow\" title=\"雪の閃\">○</span><span data-sen=\"月\" class=\"sam-sen-symbol moon\" title=\"月の閃\">○</span><span data-sen=\"花\" class=\"sam-sen-symbol flower\" title=\"花の閃\">○</span></div><div class=\"sam-kenki-track\"><div id=\"samKenkiFill\"></div></div><div class=\"sam-gauge-bottom\"><div class=\"sam-pressure\"><span></span><span></span><span></span></div><span id=\"samKenkiValue\">0</span></div></div><span id=\"samSen\" class=\"sam-resource-text\"></span><span id=\"samKenki\" class=\"sam-resource-text\"></span><span id=\"samMeditation\" class=\"sam-resource-text\"></span>";
 const text=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
 RotationPracticeJobs.register('samurai',{
 actions:SamuraiData.actions,
 timing:parameters=>RotationSamuraiPractice.timing(parameters),
 identity:profile=>JSON.stringify([profile.id,profile.job,profile.sets,profile.parameters?.level,profile.parameters?.skillSpeed]),
 create:(profile,hooks)=>RotationSamuraiPractice.create({skillSpeed:RotationSamuraiPractice.timing(profile.parameters).speed,...hooks}),
 bindingNames,acceptsResolved:(source,resolved)=>dynamic.has(source.name)||resolved===source.name,
 mountHud(host){host.innerHTML=hud;},
 renderHud(state,host){const $=id=>host.querySelector('#'+id);text($('samSen'),'閃：'+['雪','月','花'].map(k=>state.sen[k]?k:'‐').join(' '));text($('samKenki'),'剣気 '+state.kenki+'/100');text($('samMeditation'),'剣圧 '+state.meditation+'/3');for(const mark of $('samGauge').querySelectorAll('[data-sen]'))mark.dataset.active=String(state.sen[mark.dataset.sen]);$('samKenkiFill').style.width=state.kenki+'%';text($('samKenkiValue'),String(state.kenki));$('samGauge').title='閃：'+['雪','月','花'].filter(k=>state.sen[k]).join('・')+' ／ 剣気 '+state.kenki+' ／ 剣圧 '+state.meditation;for(const [i,mark]of [...$('samGauge').querySelectorAll('.sam-pressure span')].entries())mark.dataset.active=String(i<state.meditation);},
 disposeHud(host){host.replaceChildren();},
 slotView:(engine,id)=>{const view=engine.view(id);return {...view,showCharges:['明鏡止水','トゥルーノース'].includes(view.name)};},
 damage:(profile,event,random)=>RotationDamage.directAction(profile,event.name,event.state,random)
 });
})();
