'use strict';
(()=>{
 const h=RotationCheckHealer,b=h.build(AstrologianData,{casting:(e,n)=>h.timed(e,'ライトスピード').active?Math.max(0,n-2.5):n});
 const horoscope=e=>h.timed(e,'ホロスコープ').active||h.timed(e,'ホロスコープ・ヘリオス').active;
 function upgrade(e){if(h.timed(e,'ホロスコープ').active){e.clearBuff('ホロスコープ');e.setBuff('ホロスコープ・ヘリオス',30);}}
 for(const [name,cost,cast]of [['フォールマレフィク',400,1.5],['コンバガ',400,0],['グラビラ',400,1.5]])b.spell(name,{mp:cost,cast,attack:true});
 for(const [name,cost,cast]of [['ベネフィク',400,1.5],['ベネフィラ',700,1.5],['アセンド',2400,8],['アスペクト・ベネフィク',400,0]])b.spell(name,{mp:cost,cast,heal:true});
 for(const [name,cost]of [['ヘリオス',700],['コンジャンクション・ヘリオス',800]])b.spell(name,{mp:cost,cast:1.5,heal:true},upgrade);
 b.add('ライトスピード',{recast:60,charges:2},e=>e.setBuff('ライトスピード',15));
 const hands=[['アーゼマの均衡','オシュオンの矢','ビエルゴの塔','クラウンロード'],['ハルオーネの槍','世界樹の幹','サリャクの水瓶','クラウンレディ']];
 for(const [name,index]of [['アストラルドロー',0],['アンブラルドロー',1]])b.add(name,{recast:55,cooldownKey:'draw'},e=>{
  if(e.state.draw!==index)h.replaced(e,e.state.draw?'アンブラルドロー':'アストラルドロー');
  if(e.state.cards.some(Boolean))e.warn('card.overwrite','残っている手札を新しく引いたカードで上書きします。');
  e.state.cards=[...hands[index]];e.state.draw=1-index;h.recoverMP(e,2000);
 });
 for(const hand of hands)hand.forEach((name,slot)=>b.add(name,{recast:1,cooldownKey:'play'+slot,attack:name==='クラウンロード',heal:name!=='クラウンロード'},e=>{
  const held=e.state.cards[slot];if(!held)e.stop('condition.card','検査条件内で「'+name+'」の手札がありません（未ドローまたは使用済み）。');if(held!==name)h.replaced(e,held);e.state.cards[slot]=null;
 }));
 for(const [name,slot]of [['プレイI',0],['プレイII',1],['プレイIII',2],['マイナーアルカナ',3]])b.add(name,{recast:1,cooldownKey:'play'+slot},e=>{const held=e.state.cards[slot];if(held)h.replaced(e,held);e.stop('condition.card','検査条件内で対応する手札がありません。');});
 b.add('ディヴィネーション',{recast:120},e=>e.setBuff('オラクル実行可',30));
 b.add('オラクル',{recast:1,attack:true},e=>h.consume(e,'オラクル実行可'));
 b.add('ニュートラルセクト',{recast:120},e=>e.setBuff('サンサイン実行可',30));
 b.add('サンサイン',{recast:1},e=>h.consume(e,'サンサイン実行可'));
 b.spell('マクロコスモス',{mp:600,recast:180,attack:true},e=>e.setBuff('マクロコスモス',15));
 b.add('ミクロコスモス',{recast:1,heal:true},e=>h.consume(e,'マクロコスモス'));
 b.add('アーサリースター',{recast:60,cooldownKey:e=>h.timed(e,'アーサリースター').active?'star-follow':'star'},e=>{if(h.timed(e,'アーサリースター').active)h.replaced(e,'ステラデトネーション');e.setBuff('アーサリースター',20);h.healing(e);});
 b.add('ステラデトネーション',{recast:3,attack:true},e=>h.consume(e,'アーサリースター'));
 b.add('ホロスコープ',{recast:60,cooldownKey:e=>horoscope(e)?'horoscope-follow':'horoscope'},e=>{if(horoscope(e))h.replaced(e,'ホロスコープ（発動側のID）');e.setBuff('ホロスコープ',10);});
 b.add('ホロスコープ',{recast:1,heal:true},e=>{if(!horoscope(e))e.stop('condition.missing','検査条件内でホロスコープまたはホロスコープ・ヘリオスがありません。');e.clearBuff('ホロスコープ');e.clearBuff('ホロスコープ・ヘリオス');},1);
 b.add('運命の輪',{recast:60},e=>e.stop('channel.unverified','運命の輪の継続・中断時刻と範囲内への付与は未検証です。','Warning'));
 for(const [name,recast,charges]of [['ディグニティ',40,3],['星天交差',30,2],['シナストリー',120,1],['星天対抗',60,1],['エクザルテーション',60,1]])b.add(name,{recast,charges,heal:true});
 h.roles(b);
 for(const [old,name]of Object.entries({'マレフィク':'フォールマレフィク','マレフィラ':'フォールマレフィク','マレフィガ':'フォールマレフィク','マレフィジャ':'フォールマレフィク','コンバス':'コンバガ','コンバラ':'コンバガ','グラビデ':'グラビラ','アスペクト・ヘリオス':'コンジャンクション・ヘリオス'}))b.alias(old,name);
 RotationCheckJobs.register('astrologian',{
  source:'https://jp.finalfantasyxiv.com/jobguide/astrologian/',sourcePatch:'7.5',checked:'2026-12-29',ruleRevision:'astrologian-1',coverage:['ドロー交互・手札4枠と消費・プレイの置換','オラクル／サンサイン／マクロ・スター／ホロスコープの派生','ライトスピード／迅速魔・MP下限・共有CD／チャージ'],
  premise:' 占星術師：Patch 7.5／Lv100、開始MP10000・非戦闘・手札／実行可なし・次はアストラルドロー・チャージ満タン。攻撃命中を仮定。回しのSpSで通常GCD、詠唱はGCD比による近似、ライトスピードは詠唱だけ2.5秒減。ドローは交互・4枠、対象ジョブによる有効性は評価しない。ホロスコープ付与／発動の同名IDは区別し、ヘリオス系は自分への命中を仮定。MPは既知消費とドロー20%回復の下限、自然／継続回復は未検証。運命の輪と期限外はWarning停止。星の2段階・蓄積ダメージ・回復量／被弾／支援と対象は未検証。硬直0.6秒／詠唱後0.1秒も近似。',
  check:context=>RotationCheckEngine.run(context,{actions:b.actions,initial:()=>({...h.initial(),draw:0,cards:[null,null,null,null]})})
 });
})();
