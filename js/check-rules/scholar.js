'use strict';
(()=>{
 const h=RotationCheckHealer,b=h.build(ScholarData);
 function pet(e,seraph=true){
  if(h.timed(e,'転化').active)e.stop('condition.pet','検査条件内では転化によりフェアリーが帰還しています。');
  const s=h.timed(e,'セラフィム');if(s.active){if(!seraph)e.stop('condition.pet','検査条件内ではフェアリーに代わりセラフィムが存在します。');return;}
  if(!e.state.fairy)e.stop('condition.pet','検査条件内でフェアリーまたはセラフィムが存在しません。先に召喚してください。');
 }
 function free(e){return h.timed(e,'秘策').active;}
 function flow(e,eligible){
  if(eligible&&free(e)){h.consume(e,'秘策');return;}
  h.spend(e,'flow',1,'エーテルフロー');
  if(e.state.combat===true){const d=h.timed(e,'転化');if(!d.active&&(e.state.fairy||h.timed(e,'セラフィム').active))h.gain(e,'fey',10,100,'フェイエーテル');}
 }
 for(const [name,cost,cast]of [['極炎法',400,1.5],['蠱毒法',400,0],['ルインラ',400,0],['裂陣法',400,0]])b.spell(name,{mp:cost,cast,attack:true});
 for(const [name,cost,cast]of [['フィジク',400,1.5],['リザレク',2400,8]])b.spell(name,{mp:cost,cast,heal:true});
 b.spell('サモン・エオス',{mp:200,cast:1.5,before:e=>{if(h.timed(e,'転化').active)e.stop('condition.blocked','転化の効果中はサモン・エオスを実行できません。');if(h.timed(e,'セラフィム').active)e.stop('pet.unverified','セラフィム中の再召喚・帰還の処理は未検証です。','Warning');}},e=>{e.state.fairy=true;});
 for(const [name,morph]of [['鼓舞激励の策','マニフェステーション'],['意気軒昂の策','アクセッション']])b.spell(name,{mp:900,cast:2,heal:true,before:e=>{if(h.timed(e,'セラフィズム').active)h.replaced(e,morph);},costFor:e=>free(e)?0:900},e=>{if(free(e))h.consume(e,'秘策');});
 for(const name of ['マニフェステーション','アクセッション'])b.spell(name,{mp:900,heal:true,before:e=>{e.requireBuff('セラフィズム');if(free(e))e.stop('cost.overlap-unverified','秘策とセラフィズムの置換魔法が重なる場合の消費は未検証です。','Warning');}});
 b.add('エーテルフロー',{recast:60},e=>{h.combat(e);if(e.state.flow)e.warn('resource.overwrite','残っているエーテルフローを3スタックに置き換えます。');e.state.flow=3;h.recoverMP(e,2000);});
 for(const [name,recast]of [['エナジードレイン',1],['生命活性法',1],['野戦治療の陣',30],['不撓不屈の策',30],['深謀遠慮の策',45]])b.add(name,{recast,attack:name==='エナジードレイン',heal:name!=='エナジードレイン'},e=>flow(e,['不撓不屈の策','深謀遠慮の策'].includes(name)));
 b.add('秘策',{recast:60},e=>e.setBuff('秘策',15));
 b.add('転化',{recast:180},e=>{h.combat(e);pet(e,false);if(h.timed(e,'セラフィズム').active)e.stop('condition.blocked','セラフィズムと転化は同時に付与されません。');e.state.fairy=false;e.state.flow=3;e.setBuff('転化',30);});
 for(const [name,recast,allow]of [['光の囁き',60,true],['フェイイルミネーション',120,true],['フェイブレッシング',60,false]])b.add(name,{recast,heal:true},e=>pet(e,allow));
 b.add('サモン・セラフィム',{recast:120},e=>{pet(e,false);e.state.fairy=false;e.setBuff('セラフィム',22);});
 b.add('コンソレイション',{recast:30,charges:2,heal:true},e=>e.requireBuff('セラフィム'));
 b.add('セラフィズム',{recast:180},e=>{h.combat(e);pet(e);e.setBuff('セラフィズム',20);e.reduceCooldown('emergency',3600);});
 b.add('応急戦術',{cooldownKey:'emergency',recast:e=>h.timed(e,'セラフィズム').active?1:15});
 b.add('エーテルパクト',{recast:3},e=>{pet(e,false);h.spend(e,'fey',10,'フェイエーテル');e.stop('channel.unverified','フェイユニオンの継続消費・距離・ペットの行動制限は未検証です。','Warning');});
 b.add('フェイユニオン解除',{recast:1},e=>e.warn('channel.unverified','フェイユニオンの継続状態・解除の効果は未検証です。'));
 b.add('連環計',{recast:120},e=>e.setBuff('埋伏の毒実行可',30));
 b.add('埋伏の毒',{recast:1,attack:true},e=>h.consume(e,'埋伏の毒実行可'));
 b.add('展開戦術',{recast:90},e=>e.warn('target.unchecked','対象の鼓舞・被弾による消滅・展開範囲は未検証です。使用自体のErrorにはしません。'));
 b.add('生命回生法',{recast:60,heal:true});b.add('疾風怒濤の計',{recast:120});h.roles(b);
 for(const [old,name]of Object.entries({'ルイン':'極炎法','気炎法':'極炎法','魔炎法':'極炎法','死炎法':'極炎法','バイオ':'蠱毒法','バイオラ':'蠱毒法','破陣法':'裂陣法','士気高揚の策':'意気軒昂の策'}))b.alias(old,name);
 // 同名でも指示側のIDとペット実行側のIDを区別する。
 for(const a of ScholarData.actions.filter(a=>a.group==='ペットアクション'))b.addId(a.id,{},e=>e.stop('pet.automatic','ペットが実行する技の直接配置は検査対象外です。プレイヤー側の指示とは区別します。','Warning'));
 RotationCheckJobs.register('scholar',{
  source:'https://jp.finalfantasyxiv.com/jobguide/scholar/',sourcePatch:'7.5',checked:'2026-12-29',ruleRevision:'scholar-1',coverage:['エーテルフロー・秘策の消費免除・フェイエーテル','フェアリー／セラフィム・転化・セラフィズムと置換','指示とペットIDの分離・MP下限／詠唱・CD／チャージ'],
  premise:' 学者：Patch 7.5／Lv100、開始MP10000・フロー／フェイエーテル0・非戦闘・ペット未召喚・実行可なし・チャージ満タン。攻撃命中、召喚後のペットが外部要因で消滅しないことを仮定。回しのSpSで通常GCD、詠唱はGCD比による近似。自然／継続MP回復は加算せず下限不足はWarning。転化／セラフィム後の自動復帰時刻・ユニオン継続・ペットの直接配置はWarning停止。対象・被弾／バリア消滅・回復／支援／威力は未検証。硬直0.6秒／詠唱後0.1秒と効果期限も近似。旧技はLv100置換先で解釈。',
  check:context=>RotationCheckEngine.run(context,{actions:b.actions,initial:()=>({...h.initial(),flow:0,fey:0,fairy:false})})
 });
})();
