'use strict';
(()=>{
 const h=RotationCheckMelee,b=h.build(MonkData),tempo=e=>RotationSamuraiPractice.gcdForSpeed(e.speed,20);
 function ws(name,options={},effect=()=>{}){b.add(name,{attack:true,gcd:tempo,...options},e=>{e.state.critKnown=false;effect(e);const brother=h.timed(e,'桃園結義：闘気').active,cap=brother?10:5;if(name!=='六合星導脚'&&!e.state.critKnown&&e.state.chakra<cap)e.state.uncertain.chakra='ランダムクリティカル・味方による闘気獲得は未検証';if(brother)charge(e,1,10);});}
 function charge(e,n,cap){e.state.chakra=Math.min(cap,e.state.chakra+n);if(e.state.chakra===cap)e.state.uncertain.chakra=false;}
 function forms(e,stage){const pb=h.timed(e,'踏鳴'),zero=h.timed(e,'零の型'),form=h.timed(e,'型');if(stage!==1&&!pb.active&&!zero.active&&(!form.active||form.stacks!==stage)){if(e.state.uncertain.formless)e.stop('form.unverified','踏鳴と零の型が重なった後の型条件は未検証です。','Warning');e.stop('condition.missing','検査条件内で「'+(stage===2?'弐':'参')+'の型」がありません。');}return {pb:pb.active,zero:zero.active,matched:form.active&&form.stacks===stage};}
 for(const [name,stage,critical]of [['猿舞連撃',1,true],['双竜脚',1,false],['壊神脚',1,true],['竜頷正拳撃',2,false],['双掌打',2,false],['四面脚',2,false],['虎襲崩拳',3,false],['破砕拳',3,false],['地烈斬',3,false]])ws(name,{},e=>{
  const f=forms(e,stage),cap=h.timed(e,'桃園結義：闘気').active?10:5;
  if(critical&&(f.matched||f.zero)&&!f.pb){charge(e,1,cap);e.state.critKnown=true;}else if(e.state.chakra<cap)e.state.uncertain.chakra='ランダムクリティカル／踏鳴中の確定クリティカルの詳細は未検証';
  if(f.zero){h.consume(e,'零の型');if(f.pb)e.state.uncertain.formless=true;}
  if(f.pb){h.consume(e,'踏鳴');e.state.beasts.push(stage);e.clearBuff('型');}else e.setBuff('型',30,stage%3+1);
 });
 b.add('踏鳴',{recast:40,charges:2},e=>{if(!e.state.combat)e.stop('condition.combat','検査条件内では未戦闘です。踏鳴は戦闘状態が必要です。');if(e.state.beasts.length)e.stop('condition.chakra-held','検査条件内でチャクラが残っています。先に必殺技で消費してください。');e.setBuff('踏鳴',20,3);e.clearBuff('型');});
 b.add('演武',{gcd:tempo},e=>e.setBuff('零の型',30));
 function blitz(e){if(e.state.beasts.length!==3)e.stop('resource.insufficient','検査条件内でチャクラが3つ必要です（現在'+e.state.beasts.length+'）。');return e.state.yin&&e.state.yang?'夢幻闘舞':new Set(e.state.beasts).size===1?'真空波':new Set(e.state.beasts).size===3?'鳳凰の舞':'天宙脚';}
 for(const name of ['真空波','鳳凰の舞','天宙脚','夢幻闘舞'])ws(name,{},e=>{const expected=blitz(e);if(name!==expected)h.replaced(e,expected);if(name==='夢幻闘舞'){e.state.yin=false;e.state.yang=false;}else if(name==='鳳凰の舞')e.state.yang=true;else if(name==='真空波'||!e.state.yin)e.state.yin=true;else e.state.yang=true;e.state.beasts=[];e.setBuff('零の型',30);e.state.uncertain.formless=false;});
 b.add('必殺技',{gcd:tempo},e=>h.replaced(e,blitz(e)));
 for(const name of ['陰陽闘気','万象闘気'])b.add(name,{type:'gcd',gcd:1,recast:1,cooldownKey:'meditation'},e=>{if(e.state.chakra>=5)h.replaced(e,name==='陰陽闘気'?'陰陽闘気斬':'万象闘気圏');if(e.state.uncertain.chakra)e.stop('chakra.unverified','闘気はクリティカルや味方から増えるため、5未満の瞑想条件を確定できません。','Warning');e.state.chakra=e.state.combat?e.state.chakra+1:5;});
 for(const name of ['陰陽闘気斬','万象闘気圏'])b.add(name,{attack:true,recast:1,cooldownKey:'chakra'},e=>{if(!e.state.combat)e.stop('condition.combat','検査条件内では未戦闘です。闘気消費技は戦闘状態が必要です。');h.timed(e,'桃園結義：闘気');h.spend(e,'chakra',5,'闘気');});
 ws('六合星導脚',{gcd:e=>tempo(e)*2},e=>{e.state.chakra=0;e.state.uncertain.chakra=false;});
 b.add('桃園結義',{recast:120},e=>{e.setBuff('桃園結義：闘気',20);e.state.uncertain.chakra='桃園結義中の味方による闘気獲得は未検証';});
 for(const [name,recast,key,seconds]of [['金剛の極意',120,'金剛周天実行可',30],['紅蓮の極意',60,'乾坤闘気弾実行可',20],['疾風の極意',90,'絶空拳実行可',15]])b.add(name,{recast},e=>e.setBuff(key,seconds));
 b.add('金剛周天',{recast:1},e=>h.consume(e,'金剛周天実行可'));
 ws('絶空拳',{},e=>h.consume(e,'絶空拳実行可'));ws('乾坤闘気弾',{},e=>{h.consume(e,'乾坤闘気弾実行可');e.setBuff('零の型',30);});
 b.add('マントラ',{recast:90});b.add('抜重歩法',{recast:30,charges:3,lock:.8},e=>e.warn('target.unchecked','移動先・対象・距離・バインドは未検証です。'));h.roles(b);
 for(const [old,name]of Object.entries({'連撃':'猿舞連撃','正拳突き':'竜頷正拳撃','崩拳':'虎襲崩拳','壊神衝':'壊神脚','鉄山闘気':'陰陽闘気','鉄山靠':'陰陽闘気斬','空鳴闘気':'万象闘気','空鳴拳':'万象闘気圏','蒼気砲':'真空波','爆裂脚':'鳳凰の舞','闘魂旋風脚':'夢幻闘舞'}))b.alias(old,name);
 RotationCheckJobs.register('monk',{source:'https://jp.finalfantasyxiv.com/jobguide/monk/',sourcePatch:'7.5',checked:'2026-12-29',ruleRevision:'monk-1',coverage:['型／零の型・踏鳴3回とチャクラ3種・必殺技の置換と陰陽','闘気の既知下限・非戦闘瞑想・桃園自身の獲得','疾風迅雷20%・六合の倍GCD・派生と共有チャージ'],premise:' モンク：Patch 7.5／Lv100、闘気／チャクラ／陰陽0・型なし・非戦闘・チャージ満タン。命中を仮定。通常WSはSkSと疾風迅雷20%、六合はその2倍の近似GCD、瞑想は共有GCD1秒の近似。功力・方向指定は威力だけなので使用条件にしない。闘気は既知分の下限、型／零の型による確定クリティカルと桃園中の自身の命中だけ加算。踏鳴中の確定クリティカル詳細・味方・乱数は推測せず依存する不足はWarning。踏鳴と零の型の重複後に不明な型条件もWarning。期限・硬直0.6秒／移動0.8秒は近似。対象・威力・支援／回復・被弾は未検証。',check:context=>RotationCheckEngine.run(context,{actions:b.actions,initial:()=>({...h.initial(),chakra:0,beasts:[],yin:false,yang:false})})});
})();
