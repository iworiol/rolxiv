'use strict';
// Presentation policy for the first public release, not an access-control boundary.
window.RotationEnvironment=(()=>{
 function isLocalURL(value){
  let url;try{url=new URL(value)}catch{return false}
  if(url.protocol==='file:')return true;
  if(!['http:','https:'].includes(url.protocol))return false;
  const host=url.hostname.toLowerCase().replace(/\.$/,'');
  if(host==='localhost'||host.endsWith('.localhost')||host==='[::1]')return true;
  if(/^\[(?:f[cd][0-9a-f]{2}|fe[89ab][0-9a-f]):/i.test(host))return true;
  const parts=host.split('.');if(parts.length!==4||parts.some(p=>!/^\d{1,3}$/.test(p)||Number(p)>255))return false;
  const [a,b]=parts.map(Number);
  return a===127||a===10||a===192&&b===168||a===172&&b>=16&&b<=31||a===169&&b===254;
 }
 // 操作練習を優先するため、全環境でダメージ表示を一時停止。計算APIと保存値は保持。
 const damageDisplayEnabled=false;
 document.documentElement.dataset.rotationDamage=damageDisplayEnabled?'on':'off';
 const local=isLocalURL(window.location.href);
 document.documentElement.dataset.rotationEnvironment=local?'local':'public';
 function toolsEntryURL(value=window.location.href){
  const url=new URL(value);
  if(['http:','https:'].includes(url.protocol)&&isLocalURL(url.href)&&/^\/tools\/ROTATION_OF_LIGHT_XIV\/tool\/(?:index\.html)?$/.test(url.pathname))return new URL('/tools/TOOLS_OF_LIGHT_XIV/tool/index.html',url).href;
  return 'https://iworiol.github.io/tolxiv/';
 }
 return Object.freeze({get simulatorEnabled(){return local},damageDisplayEnabled,isLocalURL,toolsEntryURL});
})();
