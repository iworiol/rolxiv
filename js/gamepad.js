'use strict';
// 入力確認だけを所有。ローテーション・保存データ・ゲームへの入力送信には触れない。
(()=>{
 const dialog=document.getElementById('padCheckDialog'),device=document.getElementById('padDevice'),status=document.getElementById('padStatus'),mapping=document.getElementById('padMapping'),buttons=document.getElementById('padButtons'),axes=document.getElementById('padAxes'),combo=document.getElementById('padCombination');
 const names=['×','○','□','△','L1','R1','L2','R2','クリエイト','OPTIONS','L3','R3','↑','↓','←','→','PS','タッチパッド'];
 let frame=0,selected=null,signature='',shape='',buttonViews=[],axisViews=[];
 const setText=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
 function reset(){for(const view of buttonViews){view.root.dataset.pressed='false';view.bar.value=0;view.value.textContent='0%';}for(const view of axisViews){view.value.textContent='0.00';view.bar.value=0;}setText(combo,'—');}
 function build(pad){const standard=pad.mapping==='standard',key=pad.index+':'+standard+':'+pad.buttons.length+':'+pad.axes.length;if(shape===key)return;shape=key;buttons.replaceChildren();axes.replaceChildren();buttonViews=pad.buttons.map((_,i)=>{const root=document.createElement('div');root.className='pad-button';root.dataset.button=String(i);const label=document.createElement('strong');label.textContent=standard?(names[i]||'ボタン '+i):'ボタン '+i;const value=document.createElement('span');value.textContent='0%';const bar=document.createElement('progress');bar.max=1;bar.value=0;bar.setAttribute('aria-label',label.textContent+'の押し込み');root.append(label,value,bar);buttons.append(root);return {root,value,bar,label:label.textContent};});axisViews=pad.axes.map((_,i)=>{const root=document.createElement('label');root.className='pad-axis';root.textContent=standard&&i<4?['左スティック 横','左スティック 縦','右スティック 横','右スティック 縦'][i]:'軸 '+i;const value=document.createElement('output'),bar=document.createElement('meter');bar.min=-1;bar.max=1;bar.value=0;root.append(value,bar);axes.append(root);return {value,bar};});}
 function tick(){frame=0;if(!dialog.open)return;
  try{
   if(typeof navigator.getGamepads!=='function')throw Error('このブラウザーではパッド入力を読み取れません。PCのEdgeまたはChromeで開いてください。');
   const pads=Array.from(navigator.getGamepads()).filter(p=>p&&p.connected),key=JSON.stringify(pads.map(p=>[p.index,p.id]));
   if(key!==signature){signature=key;device.replaceChildren();for(const p of pads){const option=document.createElement('option');option.value=String(p.index);option.textContent=p.id;device.append(option);}if(!pads.some(p=>p.index===selected))selected=(pads.find(p=>/dualsense|054c|wireless controller/i.test(p.id))||pads[0])?.index??null;device.value=String(selected);device.disabled=!pads.length;}
   const pad=pads.find(p=>p.index===selected);
   if(!pad){reset();setText(status,'未接続です。USB接続後、パッドのボタンを押してください。');setText(mapping,'認識されない場合は、この画面をクリックしてから再度ボタンを押してください。');}
   else{build(pad);setText(mapping,pad.mapping==='standard'?'DualSenseのボタン表記で表示しています。実際に押したボタンと一致するか確認してください。':'標準配列として認識されていないため、ボタン番号で表示しています。');
    if(document.hidden||!document.hasFocus()){reset();setText(status,'入力確認を一時停止中。この画面をクリックすると再開します。');}
    else{setText(status,'接続済み — ボタンを押して反応を確認してください。');const pressed=[];pad.buttons.forEach((b,i)=>{const value=Math.max(0,Math.min(1,Number(b.value)||0)),active=b.pressed||value>.5,view=buttonViews[i];view.root.dataset.pressed=String(active);view.bar.value=value;setText(view.value,Math.round(value*100)+'%');if(active)pressed.push(view.label);});pad.axes.forEach((v,i)=>{const value=Math.max(-1,Math.min(1,Number(v)||0));axisViews[i].bar.value=value;setText(axisViews[i].value,value.toFixed(2));});const triggers=pressed.filter(n=>n==='L2'||n==='R2'),others=pressed.filter(n=>n!=='L2'&&n!=='R2');setText(combo,[...triggers,...others].join(' ＋ ')||'—');}
   }
  }catch(error){reset();setText(status,error.name==='SecurityError'?'パッドへのアクセスが許可されていません。PCのEdge／Chromeでローカルファイル、localhostまたはHTTPSのページを開いてください。':error.message);device.disabled=true;setText(mapping,'');}
  frame=requestAnimationFrame(tick);
 }
 document.getElementById('openPadCheck').onclick=()=>{signature='';dialog.showModal();tick();};
 document.getElementById('closePadCheck').onclick=()=>dialog.close();
 device.onchange=()=>{selected=Number(device.value);shape='';reset();};
 dialog.addEventListener('close',()=>{cancelAnimationFrame(frame);frame=0;reset();document.getElementById('openPadCheck').focus();});
 window.addEventListener('blur',()=>{if(dialog.open)reset();});
})();
