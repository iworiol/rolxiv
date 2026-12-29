'use strict';
(()=>{
 const h=RotationCheckCaster,magic=new Set(RedMageData.actions.filter(a=>a.type==='gcd'&&!/^(エン)?(リポスト|ツヴェルクハウ|ルドゥブルマン|ムーリネ|ルプリーズ)/.test(a.name)).map(a=>a.name));
 const accelNames=new Set(['ヴァルサンダガ','ヴァルエアロガ','インパクト']);
 function mana(e,black,white){const s=e.state,old=s.mana.map(v=>[...v]);for(let i=0;i<2;i++){const n=[black,white][i],own=old[i],other=old[1-i],full=own[0]>=other[1];s.mana[i]=[Math.min(100,own[0]+(full?n:0)),Math.min(100,own[1]+n)];}if(s.mana.some(v=>v[0]!==v[1])&&!s.manaWarned){e.warn('mana.imbalance-unverified','両マナの偏りによる少ない側の獲得量低下は、公式記載で閾値・倍率を確認できません。以後はマナ残量を範囲で保持します。');s.manaWarned=true;}}
 function available(e,cost){if(e.state.mana.some(v=>v[1]<cost))return false;if(e.state.mana.some(v=>v[0]<cost))e.stop('mana.unverified','マナ残量の範囲が消費条件をまたぐため、偏りによる獲得量を確定できません。','Warning');return true;}
 function pay(e,cost){if(!available(e,cost))e.stop('resource.insufficient','検査条件内でブラックマナ／ホワイトマナが各'+cost+'必要です。');e.state.mana=e.state.mana.map(([lo,hi])=>[lo-cost,hi-cost]);}
 function proc(e,key){if(!h.timed(e,key).active&&e.state.uncertain[key])e.stop('proc.unverified','「'+key+'」はランダムProcのため、発動を前提にできません。','Warning');h.consume(e,key);e.state.uncertain[key]=false;}
 function chain(e,expected){const s=e.state;if(s.chain!==expected)e.stop('condition.missing','検査条件内で「'+expected+'」からの派生がありません。');if(s.chainUnknown||e.time-s.chainAt>=30)e.stop('combo.unverified','コンボの継続・期限は近似時刻では確認できません。','Warning');}
 function setChain(e,name){e.state.chain=name;e.state.chainAt=e.time;e.state.chainUnknown=false;e.state.chainVersion++;}
 const b=h.build(RedMageData,{instant:(e,name)=>{const dual=h.timed(e,'連続魔').active,accel=accelNames.has(name)&&h.timed(e,'アクセラレーション').active;if(dual&&accel)e.stop('cast.overlap-unverified','連続魔とアクセラレーションの消費順は未検証です。','Warning');return dual?'連続魔':accel?'アクセラレーション':null;},pre:(e,name,type)=>{e.state.previousChainVersion=e.state.chainVersion;e.state.interruptChain=type==='gcd'&&e.state.chain&&name!==({'エンリポスト':'エンツヴェルクハウ','エンツヴェルクハウ':'エンルドゥブルマン','エンムーリネ・アン':'エンムーリネ・ドゥ','エンムーリネ・ドゥ':'エンムーリネ・トロワ','ヴァルフレア':'スコーチ','ヴァルホーリー':'スコーチ','スコーチ':'レゾリューション'}[e.state.chain]);},post:(e,name,type)=>{if(type!=='gcd')return;if(e.state.interruptChain&&e.state.chainVersion===e.state.previousChainVersion)e.state.chainUnknown=true;if(magic.has(name)){e.state.stacks=0;if(e.state.castPlan?.seconds>0)e.setBuff('連続魔',15);else e.clearBuff('連続魔');}else e.clearBuff('連続魔');}});
 function spell(name,options,effect=()=>{}){b.spell(name,{attack:true,...options},effect);}
 function root(e){if(h.timed(e,'ノーブルインパクト実行可').active)h.replaced(e,'ノーブルインパクト');if(['スコーチ','ヴァルフレア','ヴァルホーリー'].includes(e.state.chain)){chain(e,e.state.chain);h.replaced(e,e.state.chain==='スコーチ'?'レゾリューション':'スコーチ');}}
 spell('ジョルガ',{cast:2,mp:200,before:e=>root(e)},e=>mana(e,2,2));
 spell('インパクト',{cast:5,mp:400,before:e=>root(e)},e=>mana(e,3,3));
 for(const [name,side,key]of [['ヴァルサンダガ',0,'ヴァルファイア実行可'],['ヴァルエアロガ',1,'ヴァルストーン実行可']])spell(name,{cast:5,mp:300,before:e=>{if(e.state.stacks===3)h.replaced(e,side===0?'ヴァルフレア':'ヴァルホーリー');}},(e,plan)=>{mana(e,side===0?6:0,side===1?6:0);if(plan.key==='アクセラレーション'){e.setBuff(key,30);e.state.uncertain[key]=false;}else e.state.uncertain[key]=true;});
 for(const [name,side]of [['ヴァルサンダラ',0],['ヴァルエアロラ',1]])spell(name,{cast:2,mp:400,before:e=>{if(e.state.stacks===3)h.replaced(e,side===0?'ヴァルフレア':'ヴァルホーリー');}},e=>mana(e,side===0?7:0,side===1?7:0));
 for(const [name,side,key]of [['ヴァルファイア',0,'ヴァルファイア実行可'],['ヴァルストーン',1,'ヴァルストーン実行可']])spell(name,{cast:2,mp:200,before:e=>proc(e,key)},e=>mana(e,side===0?5:0,side===1?5:0));
 b.spell('ヴァルケアル',{cast:2,mp:500,heal:true});b.spell('ヴァルレイズ',{cast:10,mp:2400,heal:true});
 spell('ノーブルインパクト',{mp:400},e=>{h.consume(e,'ノーブルインパクト実行可');mana(e,3,3);});
 for(const [normal,enchanted,cost,gcd,next]of [['リポスト','エンリポスト',20,1.5,null],['ツヴェルクハウ','エンツヴェルクハウ',15,1.5,null],['ルドゥブルマン','エンルドゥブルマン',15,2.2,null],['ムーリネ','エンムーリネ・アン',20,1.5,null],['ルプリーズ','エンルプリーズ',5,null,null]]){
  b.add(normal,{attack:true},e=>{if((normal!=='ルプリーズ'&&h.timed(e,'魔法剣コンボ実行可').active)||available(e,cost))h.replaced(e,enchanted);});
  b.add(enchanted,{attack:true,...(gcd?{gcd}:{})},e=>{if(normal==='ムーリネ'&&['エンムーリネ・アン','エンムーリネ・ドゥ'].includes(e.state.chain)){chain(e,e.state.chain);h.replaced(e,e.state.chain==='エンムーリネ・アン'?'エンムーリネ・ドゥ':'エンムーリネ・トロワ');}const free=normal!=='ルプリーズ'&&h.timed(e,'魔法剣コンボ実行可').active;if(free)h.consume(e,'魔法剣コンボ実行可');else pay(e,cost);if(normal!=='ルプリーズ')e.state.stacks=Math.min(3,e.state.stacks+1);setChain(e,enchanted);});
 }
 for(const [name,previous]of [['エンムーリネ・ドゥ','エンムーリネ・アン'],['エンムーリネ・トロワ','エンムーリネ・ドゥ']])b.add(name,{attack:true,gcd:1.5},e=>{chain(e,previous);if(h.timed(e,'魔法剣コンボ実行可').active)h.consume(e,'魔法剣コンボ実行可');else pay(e,15);e.state.stacks=Math.min(3,e.state.stacks+1);setChain(e,name);});
 for(const [name,side,key]of [['ヴァルフレア',0,'ヴァルファイア実行可'],['ヴァルホーリー',1,'ヴァルストーン実行可']])spell(name,{mp:400,before:e=>{if(e.state.stacks!==3)e.stop('resource.insufficient','検査条件内でマナスタックが3必要です。');}},e=>{const guaranteed=e.state.mana[1-side][0]>e.state.mana[side][1];mana(e,side===0?11:0,side===1?11:0);if(guaranteed){e.setBuff(key,30);e.state.uncertain[key]=false;}else e.state.uncertain[key]=true;setChain(e,name);});
 spell('スコーチ',{mp:400,before:e=>{if(e.state.chain==='スコーチ'&&!e.state.chainUnknown)h.replaced(e,'レゾリューション');if(!['ヴァルフレア','ヴァルホーリー'].includes(e.state.chain))e.stop('condition.missing','検査条件内でヴァルフレア／ヴァルホーリーからの派生がありません。');chain(e,e.state.chain);}},e=>{mana(e,4,4);setChain(e,'スコーチ');});
 spell('レゾリューション',{mp:400,before:e=>chain(e,'スコーチ')},e=>{mana(e,4,4);setChain(e,null);});
 b.add('マナフィケーション',{recast:110},e=>{h.combat(e);if(h.timed(e,'プリフルジェンス実行可').active)h.replaced(e,'プリフルジェンス');e.setBuff('魔法剣コンボ実行可',30,3);e.setBuff('プリフルジェンス実行可',30);setChain(e,null);});
 b.add('プリフルジェンス',{recast:1,attack:true},e=>h.consume(e,'プリフルジェンス実行可'));
 b.add('エンボルデン',{recast:120},e=>e.setBuff('ブライヤー・クロゼ実行可',30));b.add('ブライヤー・クロゼ',{recast:1,attack:true},e=>h.consume(e,'ブライヤー・クロゼ実行可'));
 b.add('アクセラレーション',{recast:55,charges:2},e=>{e.setBuff('アクセラレーション',20);e.setBuff('ノーブルインパクト実行可',30);});
 for(const [name,recast,charges,key]of [['コル・ア・コル',35,2,'corps'],['デプラスマン',35,2,'displacement'],['アンガジェマン',35,2,'displacement'],['フレッシュ',25,1,'fleche'],['コントルシクスト',35,1,'contre']])b.add(name,{recast,charges,cooldownKey:key,attack:true});b.add('バマジク',{recast:120});h.roles(b);
 for(const [old,name]of Object.entries({'ジョルト':'ジョルガ','ジョルラ':'ジョルガ','ヴァルサンダー':'ヴァルサンダガ','ヴァルエアロ':'ヴァルエアロガ','スキャッター':'インパクト'}))b.alias(old,name);
 // ロール魔法も連続魔付与／消費の対象。
 magic.add('スリプル');
 RotationCheckJobs.register('redmage',{source:'https://jp.finalfantasyxiv.com/jobguide/redmage/',sourcePatch:'7.5',checked:'2026-12-29',ruleRevision:'redmage-1',coverage:['両マナの保守的な範囲・魔法剣消費とマナスタック','連続魔／アクセラレーション・確定とランダムProcの分離','魔法剣無料3回・フィニッシャー派生・共有チャージ'],premise:' 赤魔道士：Patch 7.5／Lv100、MP10000・両マナ0・スタック0・非戦闘・チャージ満タン。命中を仮定。マナ偏りの減少閾値・倍率は公式で未確認のため少ない側の獲得を0～通常量の範囲で保持し、条件をまたぐ場合はWarningで中断。ランダムProcは付与せず、アクセラレーションと比較が確定するフィニッシャーのみ確定付与。実詠唱で連続魔15秒、無詠唱魔法／WS／アイテムで解除、アビリティは維持。無詠唱効果の重複消費順は未検証。通常GCD／詠唱はSpS比、魔法剣1.5／2.2秒は固定、派生期限30秒と硬直は近似。MPは自然／継続回復を含まない下限。対象・回復／支援・威力は未検証。',check:context=>RotationCheckEngine.run(context,{actions:b.actions,initial:()=>({...h.initial(),mana:[[0,0],[0,0]],stacks:0,chain:null,chainAt:0,chainVersion:0,chainUnknown:false,manaWarned:false}),onItem:e=>e.clearBuff('連続魔')})});
})();
