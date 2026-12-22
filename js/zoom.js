'use strict';
// 倍率は画面内だけの表示状態。回しの内容・履歴・保存形式には含めない。
window.RotationZoom=(()=>{
 let percent=100,enabled=true,redraw=()=>{};
 function set(value){const next=Math.max(50,Math.min(150,value));if(next===percent)return;percent=next;sync();RotationDrag.cancel();redraw();}
 function sync(){document.getElementById('rotationZoomNumber').textContent=String(percent);document.getElementById('rotationZoomOut').disabled=!enabled||percent===50;document.getElementById('rotationZoomIn').disabled=!enabled||percent===150;document.getElementById('rotationZoomReset').disabled=!enabled;}
 function connect(render){redraw=render;document.getElementById('rotationZoomOut').onclick=()=>set(percent-5);document.getElementById('rotationZoomIn').onclick=()=>set(percent+5);document.getElementById('rotationZoomReset').onclick=()=>set(100);sync();}
 return {connect,enable(value){enabled=Boolean(value);sync();},get scale(){return percent/100;}};
})();
