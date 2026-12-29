'use strict';
(()=>{
 const h=RotationCheckMelee;
 const enSkills=new Set(['ヴォイドリーパー','クロスリーパー','グリムリーパー','コムニオ','サクリフィキウム','レムールスライス','レムールサイズ']);
 const b=h.build(ReaperData,(e,name,type,o)=>{
  const mode=h.timed(e,'レムール');
  if(mode.active&&!enSkills.has(name)&&!o.role){
   const replacement={'ジビトゥ':'ヴォイドリーパー','ギャロウズ':'クロスリーパー','ギロティン':'グリムリーパー','ストークスウェーズ':'レムールスライス','シーフスウェーズ':'レムールサイズ','グラトニー':'サクリフィキウム'}[name];
   if(replacement)h.replaced(e,replacement);
   if(type==='gcd'||name==='ジビトゥクロウ'||name==='ギャロウズクロウ'||name==='レムールシュラウド')e.stop('mode.unverified','レムール中にこの技を挟む場合の実行可否・継続は未検証です。','Warning');
  }
 },(e,name,type,o)=>{
  if(type==='gcd'){
   if(!o.reaver){e.clearBuff('妖異の鎌');e.clearBuff('処刑人');}
   if(!o.combo&&e.state.combo)e.state.comboUnknown=true;
  }
 });
 function ws(name,options={},effect=()=>{}){b.add(name,{attack:true,...options},effect);}
 const gainSoul=(e,n)=>h.gain(e,'soul',n,100,'ソウルゲージ');
 ws('スライス',{combo:true},e=>h.combo(e,null,'slice',()=>gainSoul(e,10)));
 ws('ワクシングスライス',{combo:true},e=>h.combo(e,['slice'],'wax',()=>gainSoul(e,10)));
 ws('インファナルスライス',{combo:true},e=>h.combo(e,['wax'],null,()=>gainSoul(e,10)));
 ws('スピニングサイズ',{combo:true},e=>h.combo(e,null,'spin',()=>gainSoul(e,10)));
 ws('ナイトメアサイズ',{combo:true},e=>h.combo(e,['spin'],null,()=>gainSoul(e,10)));
 for(const name of ['シャドウ・オブ・デス','ワーラル・オブ・デス'])ws(name,{},e=>{e.state.uncertain.soul='デスデザイン中の撃破による獲得は未検証';});
 for(const name of ['ソウルスライス','ソウルサイズ'])ws(name,{recast:30,charges:2,cooldownKey:'soul'},e=>gainSoul(e,50));
 function avatar(e,kind){h.spend(e,'soul',50,'ソウルゲージ');e.clearBuff(kind==='処刑人'?'妖異の鎌':'処刑人');e.setBuff(kind,30,kind==='処刑人'?2:1);}
 b.add('ストークスウェーズ',{attack:true,recast:1,cooldownKey:'avatar'},e=>{
  for(const [buff,name]of [['ジビトゥ効果アップ','ジビトゥクロウ'],['ギャロウズ効果アップ','ギャロウズクロウ']])if(h.timed(e,buff).active)h.replaced(e,name);
  avatar(e,'妖異の鎌');
 });
 b.add('シーフスウェーズ',{attack:true,recast:1,cooldownKey:'avatar'},e=>avatar(e,'妖異の鎌'));
 for(const [name,buff]of [['ジビトゥクロウ','ジビトゥ効果アップ'],['ギャロウズクロウ','ギャロウズ効果アップ']])b.add(name,{attack:true,recast:1,cooldownKey:'avatar'},e=>{e.requireBuff(buff);avatar(e,'妖異の鎌');});
 b.add('グラトニー',{attack:true,recast:60},e=>avatar(e,'処刑人'));
 for(const [name,kind,next]of [['ジビトゥ','妖異の鎌','ギャロウズ効果アップ'],['ギャロウズ','妖異の鎌','ジビトゥ効果アップ'],['ギロティン','妖異の鎌',null],['エクスジビトゥ','処刑人','ギャロウズ効果アップ'],['エクスギャロウズ','処刑人','ジビトゥ効果アップ'],['エクスギロティン','処刑人',null]])ws(name,{reaver:true},e=>{
  if(kind==='妖異の鎌'&&h.timed(e,'処刑人').active)h.replaced(e,{'ジビトゥ':'エクスジビトゥ','ギャロウズ':'エクスギャロウズ','ギロティン':'エクスギロティン'}[name]);
  h.consume(e,kind);h.gain(e,'shroud',10,100,'シュラウドゲージ');
  if(next){e.clearBuff(next==='ジビトゥ効果アップ'?'ギャロウズ効果アップ':'ジビトゥ効果アップ');e.setBuff(next,60);}
 });
 function endMode(e){e.clearBuff('レムール');e.clearBuff('サクリフィキウム実行可');e.state.lemure=0;e.state.voidSoul=0;}
 b.add('レムールシュラウド',{recast:5},e=>{
  if(h.timed(e,'レムールシュラウド実行可').active)e.stop('resource.free-unverified','レムールシュラウド実行可によるゲージ消費変更は未検証です。','Warning');
  h.spend(e,'shroud',50,'シュラウドゲージ');e.setBuff('レムール',30);e.setBuff('サクリフィキウム実行可',30);e.clearBuff('ペルフェクティオ実行可');e.state.lemure=5;e.state.voidSoul=0;
 });
 for(const name of ['ヴォイドリーパー','クロスリーパー','グリムリーパー'])ws(name,{gcd:1.5},e=>{
  e.requireBuff('レムール');h.spend(e,'lemure',1,'レムールソウル');h.gain(e,'voidSoul',1,5,'ヴォイドソウル');if(!e.state.lemure)endMode(e);
 });
 for(const name of ['レムールスライス','レムールサイズ'])b.add(name,{attack:true,recast:1,cooldownKey:'lemure'},e=>{e.requireBuff('レムール');h.spend(e,'voidSoul',2,'ヴォイドソウル');});
 b.add('サクリフィキウム',{attack:true,recast:1},e=>{e.requireBuff('レムール');h.consume(e,'サクリフィキウム実行可');});
 ws('コムニオ',{cast:1.3,gcd:2.5},e=>{
  if(h.timed(e,'ペルフェクティオ実行可').active)h.replaced(e,'ペルフェクティオ');
  e.requireBuff('レムール');h.spend(e,'lemure',1,'レムールソウル');const pending=h.timed(e,'ペルフェクティオ待機');if(pending.active){e.clearBuff('ペルフェクティオ待機');e.setBuff('ペルフェクティオ実行可',30);}endMode(e);
 });
 ws('ペルフェクティオ',{},e=>h.consume(e,'ペルフェクティオ実行可'));
 b.add('アルケインサークル',{recast:120},e=>{e.state.offeringUnknown=true;e.warn('external.unverified','死の供物の自己／パーティ供給・回数と死の供儀の解除時刻は未検証です。');});
 ws('プレンティフルハーベスト',{},e=>{
  if(e.state.offeringUnknown)e.stop('external.unverified','死の供物の供給と死の供儀の非効果中条件が未検証のため、後続の実行可を推測しません。','Warning');
  e.stop('condition.missing','検査条件内で死の供物がありません。');
 });
 ws('ハルパー',{gcd:2.5,cast:e=>h.timed(e,'ハルパー効果アップ').active?0:1.3},e=>{if(h.timed(e,'ハルパー効果アップ').active){e.clearBuff('ハルパー効果アップ');e.reduceCooldown('hell',5);}gainSoul(e,10);});
 // ソウルソウ自体は攻撃・戦闘開始を伴わない。
 b.add('ソウルソウ',{gcd:2.5,cast:e=>e.state.combat?5:0},e=>{if(h.timed(e,'ソウルソウ').active)h.replaced(e,'ハーベストムーン');e.setBuff('ソウルソウ',Infinity);});
 ws('ハーベストムーン',{gcd:2.5},e=>{h.consume(e,'ソウルソウ');gainSoul(e,10);});
 for(const name of ['ヘルズイングレス','ヘルズイーグレス'])b.add(name,{recast:20,cooldownKey:'hell',lock:.8},e=>{
  if(h.timed(e,'リターン実行可').active&&e.state.returnFrom!==name)h.replaced(e,'リターン');e.state.returnFrom=name;e.setBuff('リターン実行可',10);e.setBuff('ハルパー効果アップ',10);e.warn('target.unchecked','移動先・距離・バインドは未検証です。');
 });
 b.add('リターン',{recast:1,lock:.8},e=>{h.consume(e,'リターン実行可');e.warn('target.unchecked','ゲート位置・距離・バインドは未検証です。');});
 b.add('アルケインクレスト',{recast:30});
 // ロール技はモード中も個別の状態を推測せず、共通CDだけを扱う。
 const roleNames=new Set(['内丹','ブラッドバス','牽制','アームズレングス','レッグスウィープ','トゥルーノース']);h.roles({add:(name,o,e)=>b.add(name,{...o,role:roleNames.has(name)},e)});
 RotationCheckJobs.register('reaper',{
  source:'https://jp.finalfantasyxiv.com/jobguide/reaper/',sourcePatch:'7.5',checked:'2026-12-29',ruleRevision:'reaper-1',coverage:['ソウル／シュラウド・通常／範囲コンボ・妖異の鎌／処刑人','レムールソウル／ヴォイドソウル・置換と派生・固定GCD／詠唱','デスデザイン撃破と死の供物の未知状態を分離'],
  premise:' リーパー：Patch 7.5／Lv100、開始ゲージ／ソウル0・非戦闘・実行可なし・チャージ満タン、攻撃命中を仮定。通常GCDは回しのSkS、魔法はSpS420相当2.5秒、レムールWSは1.5秒。コンボ30秒・硬直0.6秒／移動0.8秒／詠唱後0.1秒は近似。デスデザインの撃破獲得は下限に加算せず不足をWarningにする。死の供物・供儀の解除、実行可による無料シュラウド、レムール中の別技・別WS後のコンボ継続は依存位置でWarning停止。方向指定・対象／移動・火力／支援／被弾／回復は未検証。',
  check:context=>RotationCheckEngine.run(context,{actions:b.actions,initial:()=>({...h.initial(),soul:0,shroud:0,lemure:0,voidSoul:0,offeringUnknown:false,returnFrom:null})})
 });
})();
