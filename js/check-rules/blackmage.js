'use strict';
(()=>{
 const h=RotationCheckCaster;
 function sync(e){const s=e.state;if(!s.element||s.polyAt===null)return;const n=Math.floor((e.time-s.polyAt)/30);if(n>0){s.poly=Math.min(3,s.poly+n);s.polyAt+=n*30;if(!s.polyWarned){e.warn('time.assumed','ポリグロットは属性継続中の近似30秒周期です。上限後の再開位相は未検証です。');s.polyWarned=true;}s.uncertain.poly='近似時計による蓄積と上限後の位相は未検証';}}
 function mode(e,kind,stacks){const s=e.state,old=s.element;if(kind&&kind!==old){e.setBuff('サンダーヘッド',Infinity);if((old==='fire'&&s.level===3)||(old==='ice'&&s.level===3&&s.hearts===3))e.setBuff('パラドックス',Infinity);}if(!kind){s.soul=0;s.polyAt=null;e.clearBuff('パラドックス');}else if(!old)s.polyAt=e.time;if(kind!=='fire')s.soul=0;s.element=kind;s.level=stacks;}
 function requireMode(e,kind){if(!e.state.element||(kind&&e.state.element!==kind))e.stop('condition.missing','検査条件内で'+(kind==='fire'?'アストラルファイア':kind==='ice'?'アンブラルブリザード':'属性状態')+'がありません。');}
 const b=h.build(BlackMageData,{sync,instant:(e,name)=>{if(name==='ファイガ'){if(h.timed(e,'ファイア効果アップ').active)return 'ファイア効果アップ';if(e.state.uncertain.firestarter)e.stop('proc.unverified','ファイアによるランダムProcの有無で詠唱・MP消費が変わるため、後続は未検査です。','Warning');}return h.timed(e,'三連魔').active?'三連魔':null;}});
 function elemental(name,kind,cast,cost,effect,options={}){b.spell(name,{attack:true,cast:e=>cast/(e.state.element&&e.state.element!==kind&&e.state.level===3?2:1),mp:e=>{if(name==='ファイガ'&&h.timed(e,'ファイア効果アップ').active)return 0;if(e.state.element&&e.state.element!==kind)return 0;if(kind==='ice'&&e.state.element==='ice')return 0;return cost*(kind==='fire'&&e.state.element==='fire'&&!e.state.hearts?2:1);},...options},(e,plan)=>{const ice=e.state.element==='ice'?e.state.level:0;if(kind==='fire'&&e.state.element==='fire'&&cost&&e.state.hearts&&plan?.key!=='ファイア効果アップ')e.state.hearts--;effect(e);if(kind==='ice'&&ice)h.recoverMP(e,[0,2500,5000,10000][ice]);});}
 for(const [name,kind,cost]of [['ファイア','fire',800],['ブリザド','ice',400]])elemental(name,kind,2,cost,e=>{if(e.state.element&&e.state.element!==kind)mode(e,null,0);else mode(e,kind,Math.min(3,e.state.level+1));if(kind==='fire')e.state.uncertain.firestarter=true;},{before:e=>{if(h.timed(e,'パラドックス').active)h.replaced(e,'パラドックス');}});
 elemental('ファイガ','fire',3.5,2000,e=>{mode(e,'fire',3);e.state.uncertain.firestarter=false;});elemental('ブリザガ','ice',3.5,800,e=>mode(e,'ice',3));
 elemental('ハイファイラ','fire',3,1500,e=>mode(e,'fire',3));elemental('ハイブリザラ','ice',3,800,e=>mode(e,'ice',3));
 for(const [name,cast,cost]of [['ブリザジャ',2,800],['フリーズ',2,1000]])elemental(name,'ice',cast,cost,e=>{e.state.hearts=3;},{before:e=>requireMode(e,'ice')});
 elemental('ファイジャ','fire',2,800,e=>h.gain(e,'soul',1,6,'アストラルソウル'),{before:e=>requireMode(e,'fire')});
 b.spell('フレア',{cast:2,attack:true,before:e=>requireMode(e,'fire')},e=>{h.mp(e,1);e.state.mp=e.state.hearts?Math.floor((e.state.mp+1)/3):0;e.state.hearts=0;mode(e,'fire',3);h.gain(e,'soul',3,6,'アストラルソウル');});
 b.spell('デスペア',{attack:true,before:e=>requireMode(e,'fire')},e=>{h.mp(e,1);e.state.mp=0;mode(e,'fire',3);});
 b.spell('フレアスター',{cast:2,attack:true},e=>{requireMode(e,'fire');h.spend(e,'soul',6,'アストラルソウル');});
 b.spell('パラドックス',{attack:true,mp:e=>e.state.element==='ice'?0:1600,before:e=>{e.requireBuff('パラドックス');requireMode(e);}},e=>{h.consume(e,'パラドックス');if(e.state.element==='fire'){mode(e,'fire',Math.min(3,e.state.level+1));e.setBuff('ファイア効果アップ',Infinity);e.state.uncertain.firestarter=false;}else mode(e,'ice',Math.min(3,e.state.level+1));});
 for(const name of ['ハイサンダー','ハイサンダラ'])b.spell(name,{attack:true},e=>h.consume(e,'サンダーヘッド'));
 b.spell('コラプス',{mp:800,attack:true});
 for(const name of ['ファウル','ゼノグロシー'])b.spell(name,{attack:true},e=>h.spend(e,'poly',1,'ポリグロット'));
 b.add('トランス',{recast:5},e=>{if(!e.state.element){e.warn('effect.no-element','属性状態がないためトランスによる切替はありません。');return;}mode(e,e.state.element==='fire'?'ice':'fire',1);});
 b.spell('アンブラルソウル',{},e=>{requireMode(e,'ice');if(e.state.combat===null)e.stop('combat.unverified','戦闘状態によるアンブラルソウルの回復量は未検証です。','Warning');mode(e,'ice',e.state.combat?Math.min(3,e.state.level+1):3);e.state.hearts=e.state.combat?Math.min(3,e.state.hearts+1):3;h.recoverMP(e,[0,2500,5000,10000][e.state.level]);});
 b.add('マナフォント',{recast:100},e=>{requireMode(e,'fire');mode(e,'fire',3);e.state.mp=10000;e.state.hearts=3;e.setBuff('パラドックス',Infinity);e.setBuff('サンダーヘッド',Infinity);});
 b.add('アンプリファイア',{recast:120},e=>{requireMode(e);h.gain(e,'poly',1,3,'ポリグロット');});
 b.add('三連魔',{recast:60,charges:2},e=>e.setBuff('三連魔',15,3));b.add('マバリア',{recast:120});
 b.add('黒魔紋',{recast:120,charges:2},e=>{if(e.state.buffs['黒魔紋'])e.stop('area.unverified','既存の黒魔紋の内外・残存は未検証です。再設置条件を確認できません。','Warning');e.setBuff('黒魔紋',20);e.warn('area.unverified','黒魔紋の内外は盤面では不明です。ヘイストを加算せず、領域外の詠唱・GCDで近似します。');});
 for(const [name,recast]of [['ラインズステップ',3],['魔紋再設置',40]])b.add(name,{recast,lock:.8},e=>{e.requireBuff('黒魔紋');e.warn('target.unchecked','黒魔紋の位置・移動条件は未検証です。');});
 b.add('エーテリアルステップ',{recast:10,lock:.8},e=>e.warn('target.unchecked','移動先・対象・距離は未検証です。'));h.roles(b);
 for(const [old,name]of Object.entries({'ファイラ':'ハイファイラ','ブリザラ':'ハイブリザラ','サンダー':'ハイサンダー','サンダガ':'ハイサンダー','サンダラ':'ハイサンダラ','サンダジャ':'ハイサンダラ'}))b.alias(old,name);
 RotationCheckJobs.register('blackmage',{source:'https://jp.finalfantasyxiv.com/jobguide/blackmage/',sourcePatch:'7.5',checked:'2026-12-29',ruleRevision:'blackmage-1',coverage:['属性切替・ハート・MP下限・サンダーヘッド／パラドックス','アストラルソウルとポリグロット','三連魔・迅速魔・属性による詠唱短縮・共有チャージ'],premise:' 黒魔道士：Patch 7.5／Lv100、MP10000・属性／ハート／ソウル／ポリグロット0・非戦闘・チャージ満タン。属性・サンダーヘッドは現行の永続効果。命中を仮定。ポリグロット30秒周期、詠唱とGCDは回しのSpS比の近似。黒魔紋は領域外としてヘイストを加算しない。MPは既知消費と、実行前に氷属性が確定した氷魔法の回復だけを加えた下限。自然／継続回復は加算しない。フレアのハート消費時は残MPの1/3切捨て、全MP技の最低必要MPは未検証のため下限0時はWarning。ランダムProc・外部効果・対象・威力は未検証。硬直0.6秒／移動0.8秒／詠唱後0.1秒も近似。',check:context=>RotationCheckEngine.run(context,{actions:b.actions,initial:()=>({...h.initial(),element:null,level:0,hearts:0,soul:0,poly:0,polyAt:null,polyWarned:false})})});
})();
