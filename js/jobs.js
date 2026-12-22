'use strict';
// ジョブごとの表示データとサンプル。編集・保存・盤面の仕組みは共通に使う。
window.RotationJobs=(()=>{
 const jobs={samurai:{name:'侍',data:SamuraiData,sample:['暁風','陣風','月光','必殺剣・震天','暁風','士風','花車','暁風','雪風','乱れ雪月花'],repeats:3},dancer:{name:'踊り子',data:DancerData,sample:['クローズドポジション','スタンダードステップ','薔薇のアンボワテ','小鳥のアントルシャ','スタンダードフィニッシュ','ラストダンス','テクニカルステップ','薔薇のアンボワテ','小鳥のアントルシャ','緑葉のジュテ','金冠のピルエッテ','テクニカルフィニッシュ','攻めのタンゴ','フラリッシュ','流星の舞い','扇の舞い【終】','暁の舞い','ティラナ','カスケード','ファウンテン','リバースカスケード','扇の舞い【序】','ファウンテンフォール','剣の舞い'],repeats:1}};
 jobs.warrior={name:'戦士',data:WarriorData,sample:['トマホーク','ヘヴィスウィング','メイム','シュトルムブレハ','原初の解放','フェルクリーヴ','アップヒーバル','フェルクリーヴ','オンスロート','フェルクリーヴ','原初の激震','プライマルレンド','ルイネーター'],repeats:1};
 for(const [key,name,data]of [
  ['paladin','ナイト',PaladinData],['darkknight','暗黒騎士',DarkKnightData],['gunbreaker','ガンブレイカー',GunbreakerData],
  ['whitemage','白魔道士',WhiteMageData],['scholar','学者',ScholarData],['astrologian','占星術師',AstrologianData],['sage','賢者',SageData],
  ['monk','モンク',MonkData],['dragoon','竜騎士',DragoonData],['ninja','忍者',NinjaData],['reaper','リーパー',ReaperData],['viper','ヴァイパー',ViperData],
  ['bard','吟遊詩人',BardData],['machinist','機工士',MachinistData],
  ['blackmage','黒魔道士',BlackMageData],['summoner','召喚士',SummonerData],['redmage','赤魔道士',RedMageData],['pictomancer','ピクトマンサー',PictomancerData]
 ])jobs[key]={name,data,sample:data.actions.filter(a=>a.group==='専用アクション'&&a.type==='gcd').slice(0,3).map(a=>a.name),repeats:1};
 // No selected job is a valid empty rotation, separate from character/practice jobs.
 jobs.none={name:'選択なし',data:{job:'NONE',source:'',retrieved:'',sourcePatch:'',actions:[]},sample:[],repeats:1};
 // サンプルは表示確認用。ゲージ・Proc・使用条件を保証しない。
 return {all:jobs,get:key=>jobs[key],has:key=>Object.hasOwn(jobs,key)};
})();
