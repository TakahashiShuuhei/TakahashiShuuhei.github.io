"use strict";
/* ============ 読譜ドリル(read.html)============
   五線の音 → 加線 → 調号・臨時記号 → 和音 → 本編のフレーズ を、スマホの画面の鍵盤をタップして答える。
   app.js(VexFlow・SONG_NOTES・songName・barEvents など)のあとに読み込む。 */
const RD_KEY='marusa-read-v1';
const RD=(()=>{ const d={best:{},items:{},sound:false}; try{ Object.assign(d,JSON.parse(localStorage.getItem(RD_KEY)||'{}')); }catch(e){} return d; })();
function rdSave(){ try{ localStorage.setItem(RD_KEY,JSON.stringify(RD)); }catch(e){} }

/* ---------- 音の名前と五線の位置 ---------- */
const RD_WHITE=[0,2,4,5,7,9,11];
const RD_KEYSIG={C:{},A:{F:'#',C:'#',G:'#'},Bb:{B:'b',E:'b'}};
const RD_CLEF={treble:'ト音記号',bass:'ヘ音記号'};
/* 'F#2' → 文字・変化記号・オクターブ(文字の高さ)・MIDI・VexFlow のキー */
function rdN(name){
  const m=/^([A-G])(#{1,2}|b{1,2})?(-?\d+)$/.exec(name), acc=m[2]||'', o=+m[3];
  const a=(acc.match(/#/g)||[]).length-(acc.match(/b/g)||[]).length;
  return {L:m[1],acc,o,midi:12*(o+1)+NAT7[LET7.indexOf(m[1])]+a,vf:m[1].toLowerCase()+acc+'/'+o};
}
const rdAcc=a=>a.replace(/b/g,'♭');
const rdJp=name=>{ const n=rdN(name); return JP[n.L]+rdAcc(n.acc); };
const rdFull=name=>{ const n=rdN(name); return `${rdJp(name)}<small>(${n.L}${rdAcc(n.acc)}${n.o})</small>`; };
const rdSpellJp=s=>JP[s[0]]+rdAcc(s.slice(1));   // 'C#' → ド#
/* 五線の上の位置。第1線=いちばん下の線、下第1間=第1線のすぐ下の間 */
function rdPos(clef,name){
  const n=rdN(name), s=LET7.indexOf(n.L)+7*n.o-(clef==='treble'?30:18);
  if(s>=0&&s<=8) return s%2?`第${(s+1)/2}間`:`第${s/2+1}線`;
  const k=s<0?-s:s-8, w=s<0?'下':'上';
  return k%2?`${w}第${(k+1)/2}間`:`${w}第${k/2}線`;
}
/* まちがえたときの説明:位置 → 調号・臨時記号 → どの鍵盤か */
function rdExplain(it,name){
  const n=rdN(name), ks=RD_KEYSIG[it.key][n.L]||'', pc=n.midi%12;
  const out=[`${RD_CLEF[it.clef]}の${rdPos(it.clef,name)}は ${JP[n.L]}`];
  if(ks&&n.acc===ks) out.push(`調号で ${JP[n.L]}${rdAcc(ks)}`);
  else if(n.acc!==ks) out.push(n.acc?`臨時記号で ${JP[n.L]}${rdAcc(n.acc)}`:`♮ で調号の${rdAcc(ks)}を消して ${JP[n.L]}`);
  if(n.acc) out.push(RD_WHITE.includes(pc)?`${JP[LET7[RD_WHITE.indexOf(pc)]]}の白鍵`:`${JP[n.L]}の${n.acc[0]==='#'?'右':'左'}の黒鍵`);
  return out.join(' → ');
}

/* ---------- 問題(item)を作る ---------- */
/* lo〜hi の幹音(白鍵の文字)を、調号どおりのつづりで1音ずつ。調号で変わる音は w=2(多めに出す) */
function rdNat(clef,key,lo,hi){
  const out=[];
  for(let m=rdN(lo).midi;m<=rdN(hi).midi;m++){
    const i=RD_WHITE.indexOf(m%12); if(i<0) continue;
    const L=LET7[i], a=RD_KEYSIG[key][L]||'';
    out.push({clef,key,names:[L+a+(Math.floor(m/12)-1)],w:a?2:1});
  }
  return out;
}
const rdBarOf=on=>Math.floor(on/384)+2;
/* 本編で、調号とちがう変化記号がつく音(♮・#・♭・E#・B♭♭ など) */
function rdSongAcc(){
  const seen=new Map();
  SONG_NOTES.forEach(n=>{
    const key=songKey(rdBarOf(n.on)).vf, name=songName(n.p,n.on), x=rdN(name), clef=n.h==='R'?'treble':'bass';
    if(x.acc===(RD_KEYSIG[key][x.L]||'')) return;
    const k=clef+key+name; if(!seen.has(k)) seen.set(k,{clef,key,names:[name]});
  });
  return [...seen.values()];
}
/* 1つ飛ばし(3度)に積んだ3和音・4和音(調号なし) */
function rdStacks(){
  const out=[];
  [['treble',4,0,5],['bass',2,2,6]].forEach(([clef,o,a,b])=>{
    for(let li=a;li<=b;li++) [3,4].forEach(sz=>{
      const names=[]; for(let j=0;j<sz;j++){ const d=li+2*j; names.push(LET7[d%7]+(o+Math.floor(d/7))); }
      out.push({clef,key:'C',names});
    });
  });
  return out;
}
/* 本編の片手の和音(同時に弾き始める音が min 種類以上)。同じ形は1つに */
function rdSongChords(hand,from,to,min){
  const by=new Map(), seen=new Map();
  SONG_NOTES.forEach(n=>{ const b=rdBarOf(n.on); if(n.h!==hand||b<from||b>to) return; if(!by.has(n.on)) by.set(n.on,[]); by.get(n.on).push(n); });
  by.forEach((g,on)=>{
    const ps=[...new Set(g.map(n=>n.p))].sort((a,b)=>a-b);
    if(new Set(ps.map(p=>p%12)).size<min) return;
    const names=ps.map(p=>songName(p,on)), k=names.join(' ');
    if(!seen.has(k)) seen.set(k,{clef:hand==='R'?'treble':'bass',key:songKey(rdBarOf(on)).vf,names,bar:rdBarOf(on)});
  });
  return [...seen.values()];
}
/* コード名の4択:コードが変わる瞬間に、右手が3種類以上の音を弾き始め、左手が鳴っているところ */
const rdBase=s=>s.split('/')[0].replace(/\(.*\)/,'');
function rdSongNames(){
  const seen=new Map();
  TL.forEach(e=>{
    if(!e.song) return; const bar=rdBarOf(e.start);
    if(bar===14&&/^B/.test(e.sym)) return;   // 小節14の Bm7・B♭7 は楽譜のコード名と実際の音が合わない
    const R=SONG_NOTES.filter(n=>n.h==='R'&&n.on===e.start), Lh=SONG_NOTES.filter(n=>n.h==='L'&&n.on<=e.start&&n.on+n.du>e.start);
    if(new Set(R.map(n=>n.p%12)).size<3||!Lh.length) return;
    const nm=ns=>[...new Map(ns.map(n=>[n.p,n])).values()].sort((a,b)=>a.p-b.p).map(n=>songName(n.p,n.on));   // 前から続く左手の音は、弾き始めたときのつづり
    const it={key:songKey(bar).vf,sym:e.sym,bar,rh:nm(R),lh:nm(Lh)};
    const [main,slash]=e.sym.split('/'), d=songChordDef(main,songKey(bar));
    it.tones=`${e.sym} = ${d.tp.map(pc=>rdSpellJp(d.spell[pc])).join('・')}${slash?`(ベースは ${rdSpellJp(slash)})`:''}`;
    const k=it.sym+it.rh.join()+it.lh.join(); if(!seen.has(k)) seen.set(k,it);
  });
  return [...seen.values()];
}
/* 本編の片手を半小節(2拍)ずつ。弾き始める音(和音)が2つ以上あるところ。同じ形は1つに */
function rdSongPhrases(hand){
  const seen=new Map();
  SONG_BARS.forEach(bar=>{
    const all=barEvents(hand,barIx(bar),SONG_NOTES,{carry:true,beatRests:true}), key=songKey(bar).vf;
    [0,192].forEach(h0=>{
      const evs=all.filter(ev=>ev.pos>=h0&&ev.pos<h0+192);
      const tg=evs.filter(ev=>ev.notes&&!ev.tieIn).map(ev=>{
        const ms=[...new Set(ev.notes.map(n=>n.p))].sort((a,b)=>a-b);
        return {ev,ms,pcs:new Set(ms.map(p=>p%12)),names:ms.map(p=>songName(p,ev.tick))};
      });
      if(tg.length<2) return;
      const k=hand+key+evs.map(ev=>ev.pos+':'+(ev.notes?ev.notes.map(n=>n.p).join('.'):'r')+ev.s).join(',');
      if(!seen.has(k)) seen.set(k,{clef:hand==='R'?'treble':'bass',key,bar,h0,hand,evs,tg});
    });
  });
  return [...seen.values()];
}

/* ---------- カリキュラム ---------- */
const RD_STAGES=['1. 五線の音','2. 加線(五線の外の音)','3. 調号と臨時記号','4. 和音','5. 本編のフレーズ'];
const RD_LESSONS=[
  {id:'n1',stage:0,type:'note',T:3,title:'目印の音',desc:'ド・ソ・ファの目印を覚える',
   items:()=>['C4','G4','C5','C6'].map(x=>({clef:'treble',key:'C',names:[x]})).concat(['C2','C3','F3','C4'].map(x=>({clef:'bass',key:'C',names:[x]}))),
   tip:`<li>ト音記号:渦の中心の<b>第2線がソ</b>(ト音記号 = G の記号)。<b>下第1線・第3間・上第2線がド</b>。</li>
<li>ヘ音記号:2つの点ではさむ<b>第4線がファ</b>(ヘ音記号 = F の記号)。<b>下第2線・第2間・上第1線がド</b>。</li>
<li>ト音記号の下第1線と、ヘ音記号の上第1線は、どちらも<b>真ん中のド</b>(同じ鍵盤)。</li>
<li>ほかの音は、近くの目印から「線→間→線」と1つずつ数える。</li>`},
  {id:'n2',stage:0,type:'note',T:3,title:'ト音記号',desc:'ド(下第1線)〜ラ(上第1線)',items:()=>rdNat('treble','C','C4','A5'),
   tip:`<li>線の音は下から <b>ミ・ソ・シ・レ・ファ</b>、間の音は <b>ファ・ラ・ド・ミ</b>。</li>
<li>線どうし・間どうしは1つ飛ばし(3度)。間の音は、上下の線の音の「あいだ」。</li>
<li>迷ったら目印(第2線ソ・第3間ド)から数える。</li>`},
  {id:'n3',stage:0,type:'note',T:3,title:'ヘ音記号',desc:'ミ(下第1線)〜ド(上第1線)',items:()=>rdNat('bass','C','E2','C4'),
   tip:`<li>線の音は下から <b>ソ・シ・レ・ファ・ラ</b>、間の音は <b>ラ・ド・ミ・ソ</b>。</li>
<li>同じ位置のト音記号の音より<b>2つ上</b>(ト音記号の第1線ミ → ヘ音記号の第1線ソ)。</li>
<li>迷ったら目印(第4線ファ・第2間ド)から数える。</li>`},
  {id:'n4',stage:1,type:'note',T:4,title:'真ん中のド付近',desc:'ト音記号の下・ヘ音記号の上の加線',items:()=>rdNat('treble','C','G3','D4').concat(rdNat('bass','C','B3','E4')),
   tip:`<li>ト音記号の<b>下第1線</b>とヘ音記号の<b>上第1線</b>は、どちらも真ん中の<b>ド</b>。</li>
<li>ト音記号の下へ:下第1間レ → 下第1線ド → 下第2間シ → 下第2線ラ → 下第3間ソ。</li>
<li>ヘ音記号の上へ:上第1間シ → 上第1線ド → 上第2間レ → 上第2線ミ。</li>
<li>本編の右手はソ3まで下がり、左手はシ3まで上がる。</li>`},
  {id:'n5',stage:1,type:'note',T:4,title:'ヘ音記号の下(加線1〜3本)',desc:'ラ1〜ファ2:左手の低い音',items:()=>rdNat('bass','C','A1','F2'),
   tip:`<li>加線の<b>線の上</b>の音は、下へ3度ずつ:<b>下第1線ミ・下第2線ド・下第3線ラ</b>。</li>
<li>間の音はそのあいだ:下第1間ファ・下第2間レ・下第3間シ。</li>
<li>加線の本数を数えるより、「<b>下第2線 = ド</b>」を目印にすると速い。</li>`},
  {id:'n6',stage:1,type:'note',T:4,title:'ヘ音記号の下(加線4〜5本)',desc:'ド1〜ラ1:本編のいちばん低い音',items:()=>rdNat('bass','C','C1','A1'),
   tip:`<li>さらに下へ:<b>下第4線ファ・下第5線レ</b>。加線の線の上は「ミ・ド・ラ・ファ・レ」と3度ずつ下がる。</li>
<li>間の音:下第3間シ・下第4間ソ・下第5間ミ・下第6間ド。</li>
<li>本編のいちばん低い音は、小節17・34 の <b>ド#1</b>(下第6間に #)。</li>`},
  {id:'n7',stage:1,type:'note',T:3.5,title:'まとめ:この曲の音域ぜんぶ',desc:'1〜6 をまぜて(調号なし)',items:()=>rdNat('treble','C','G3','A5').concat(rdNat('bass','C','C1','E4')),
   tip:`<li>まず「ト音記号かヘ音記号か」を見る。</li>
<li>五線の中は線・間の並び、外は目印のド(ト音記号の下第1線、ヘ音記号の上第1線・下第2線)から数える。</li>`},
  {id:'k1',stage:2,type:'note',T:4,title:'A の調号(ファ・ド・ソに #)',desc:'本編の小節10〜42',items:()=>rdNat('treble','A','C4','A5').concat(rdNat('bass','A','E2','C4')),
   tip:`<li>調号の # が3つ = <b>ファ・ド・ソ に #</b>(A の調)。</li>
<li># は必ず「ファ・ド・ソ・レ・ラ・ミ・シ」の順につく。3つなら最初の3つ。</li>
<li>調号は高さに関係なく、<b>どのオクターブのファ・ド・ソにも</b>かかる → 黒鍵をタップ。</li>
<li>ファ# = ファの右の黒鍵、ド# = ドの右、ソ# = ソの右。</li>`},
  {id:'k2',stage:2,type:'note',T:4,title:'A の調号+低い音',desc:'加線の低い音にも #',items:()=>rdNat('bass','A','C1','F2').concat(rdNat('treble','A','G3','D4')),
   tip:`<li>加線の外の音にも調号はかかる:下第4線ファ → ファ#、下第2線ド → ド#、下第4間ソ → ソ#。</li>
<li>位置を読む → 「ファ・ド・ソなら #」の順で考える。</li>`},
  {id:'k3',stage:2,type:'note',T:4,title:'B♭ の調号(シ・ミに ♭)',desc:'本編の小節43〜(転調後)',items:()=>rdNat('treble','Bb','C4','A5').concat(rdNat('bass','Bb','C1','C4')),
   tip:`<li>調号の ♭ が2つ = <b>シ・ミ に ♭</b>(B♭ の調)。本編は小節43から。</li>
<li>♭ は「シ・ミ・ラ・レ・ソ・ド・ファ」の順につく。2つなら最初の2つ。</li>
<li>シ♭ = シの左の黒鍵、ミ♭ = ミの左の黒鍵。</li>`},
  {id:'k4',stage:2,type:'note',T:4,title:'臨時記号(本編に出てくる音)',desc:'♮・#・♭ と、ミ#・シ♭♭ など',items:rdSongAcc,
   tip:`<li>臨時記号は、その小節の終わりまで同じ高さの音にかかる。</li>
<li><b>♮</b> は調号を取り消す(A の調でソ♮ = 白鍵のソ)。</li>
<li>ミ# = ファの白鍵、ファ♭ = ミの白鍵、シ♭♭ = ラの白鍵。コードの音として書くので、白鍵になる書き方もある。</li>`},
  {id:'c1',stage:3,type:'chord',n:10,T:6,title:'1つ飛ばしの和音',desc:'3和音・4和音(調号なし)',items:rdStacks,
   tip:`<li>線・線・線(または間・間・間)と並んだ和音は、<b>1つ飛ばし(3度)の積み重ね</b>。</li>
<li>いちばん下の音だけ読んで、あとは1つ飛ばしで数える:ド→ミ→ソ→シ、レ→ファ→ラ→ド。</li>
<li>高さは問わない。音の名前の鍵盤を全部タップして「決定」。</li>`},
  {id:'c2',stage:3,type:'chord',n:10,T:8,title:'本編の右手の和音(A の調)',desc:'小節10〜42',items:()=>rdSongChords('R',10,42,3),
   tip:`<li>下から読む → 調号の #(ファ・ド・ソ)をつけ忘れない。</li>
<li>となり同士(2度)の音は、符頭が左右にずれて書かれる。</li>
<li>本編の右手はほとんど4音。D△7 なら レ・ファ#・ラ・ド# の並べかえ。</li>`},
  {id:'c3',stage:3,type:'chord',n:10,T:8,title:'本編の右手の和音(B♭ の調)',desc:'小節43〜58',items:()=>rdSongChords('R',43,58,3),
   tip:`<li>調号はシ・ミに ♭。臨時記号(ファ♭・シ♭♭・ラ♭ など)に注意。</li>
<li>E♭△7 なら ミ♭・ソ・シ♭・レ の並べかえ。</li>`},
  {id:'c4',stage:3,type:'name',n:10,T:8,title:'コード名(4択)',desc:'両手の和音からコード名を選ぶ',items:rdSongNames,
   tip:`<li>左手(ヘ音記号)のいちばん低い音が、たいていコードのルート(分数コードは / の右がベース)。</li>
<li>ルートから長3度(4半音)上があれば △7 か 7、短3度(3半音)なら m。</li>
<li>選択肢は本編に出てくるコード名から。</li>`},
  {id:'p1',stage:4,type:'seq',n:5,T:3,title:'本編の左手(半小節ずつ)',desc:'低い加線の音を順にタップ',items:()=>rdSongPhrases('L'),
   tip:`<li><b style="color:#2563eb">青い音</b>を順にタップ。同時に鳴る音は全部。</li>
<li>灰色の音は前の小節からタイで続いている音(弾かない)。</li>
<li>低い音は目印(下第2線ド・下第4線ファ)から数える。</li>`},
  {id:'p2',stage:4,type:'seq',n:5,T:6,title:'本編の右手(半小節ずつ)',desc:'和音を順にタップ',items:()=>rdSongPhrases('R'),
   tip:`<li><b style="color:#2563eb">青い和音</b>の音を全部タップすると次へ進む(順番は自由)。</li>
<li>前の和音と同じ音が多い。変わった音だけを見る。</li>`}
];
RD_LESSONS.forEach(L=>{ L.n=L.n||20; });
const rdStars=id=>(RD.best[id]||{}).stars||0;

/* ---------- VexFlow で問題の譜面を描く ---------- */
const RD_GREY='#b6bcc6', RD_BLUE='#2563eb', RD_GREEN='#16a34a';
function rdVoice(notes){ return new VF.Voice({num_beats:4,beat_value:4}).setMode(VF.Voice.Mode.SOFT).addTickables(notes); }
function rdStave(ctx,clef,key,y,w){
  const st=new VF.Stave(10,y,400); st.addClef(clef); if(key!=='C') st.addKeySignature(key);
  st.setWidth(st.getNoteStartX()-10+w); st.setContext(ctx).draw(); return st;
}
function rdChordNote(clef,names){
  return new VF.StaveNote({clef,keys:names.map(x=>rdN(x).vf),duration:'w'});
}
/* 1音または和音(全音符) */
function rdDrawChord(el,it){
  const r=new VF.Renderer(el,VF.Renderer.Backends.SVG); r.resize(300,300); const ctx=r.getContext();
  const st=rdStave(ctx,it.clef,it.key,80,90), sn=rdChordNote(it.clef,it.names), v=rdVoice([sn]);
  VF.Accidental.applyAccidentals([v],it.key);
  new VF.Formatter().joinVoices([v]).format([v],50); v.draw(ctx,st);
}
/* 大譜表(コード名の問題) */
function rdDrawGrand(el,it){
  const r=new VF.Renderer(el,VF.Renderer.Backends.SVG); r.resize(300,400); const ctx=r.getContext();
  const top=rdStave(ctx,'treble',it.key,60,100), bot=rdStave(ctx,'bass',it.key,160,100);
  ['BRACE','SINGLE_LEFT','SINGLE_RIGHT'].forEach(t=>new VF.StaveConnector(top,bot).setType(VF.StaveConnector.type[t]).setContext(ctx).draw());
  const vR=rdVoice([rdChordNote('treble',it.rh)]), vL=rdVoice([rdChordNote('bass',it.lh)]);
  VF.Accidental.applyAccidentals([vR],it.key); VF.Accidental.applyAccidentals([vL],it.key);
  const f=new VF.Formatter(); f.joinVoices([vR]); f.joinVoices([vL]); f.format([vR,vL],60);
  vR.draw(ctx,top); vL.draw(ctx,bot);
}
/* 半小節のフレーズ。cur=いま弾く音(和音)の番号。弾いた音は緑、いまの音は青、タイで続く音は灰色 */
function rdDrawPhrase(el,it,cur){
  const r=new VF.Renderer(el,VF.Renderer.Backends.SVG); r.resize(800,400); const ctx=r.getContext();
  const notes=[],tups=[]; let grp=[];
  it.evs.forEach(ev=>{
    const dur=ev.s+(ev.dot?'d':''); let sn;
    if(!ev.notes) sn=new VF.StaveNote({clef:it.clef,keys:[it.clef==='treble'?'b/4':'d/3'],duration:dur+'r'});
    else{
      const ps=[...new Set(ev.notes.map(n=>n.p))].sort((a,b)=>a-b);
      sn=new VF.StaveNote({clef:it.clef,keys:ps.map(p=>rdN(songName(p,ev.tick)).vf),duration:dur});
      const ti=it.tg.findIndex(t=>t.ev===ev), c=ti<0?RD_GREY:ti<cur?RD_GREEN:ti===cur?RD_BLUE:'#111';
      ps.forEach((p,i)=>sn.setKeyStyle(i,{fillStyle:c,strokeStyle:c}));
      if(sn.setStemStyle) sn.setStemStyle({fillStyle:c,strokeStyle:c});
    }
    if(ev.dot) VF.Dot.buildAndAttach([sn],{all:true});
    notes.push(sn);
    if(ev.trip){ grp.push(sn); if(grp.length===3){ tups.push(new VF.Tuplet(grp)); grp=[]; } } else grp=[];
  });
  const v=rdVoice(notes); VF.Accidental.applyAccidentals([v],it.key);
  let beams=[]; try{ beams=VF.Beam.generateBeams(notes); }catch(e){}
  const w=Math.max(90,notes.length*34), st=rdStave(ctx,it.clef,it.key,80,w+16);
  new VF.Formatter().joinVoices([v]).format([v],w);
  v.draw(ctx,st); beams.forEach(b=>b.setContext(ctx).draw()); tups.forEach(t=>t.setContext(ctx).draw());
}
/* 描いた範囲に合わせて切り取り、画面の幅に合わせて拡大。高さはレッスン中は広がるだけ(五線が上下に動かないように) */
function rdFit(el,vb,maxS,minS){
  const svg=el.querySelector('svg'); if(!svg) return;
  const b=svg.getBBox(), pad=8;
  let y0=b.y-pad, y1=b.y+b.height+pad;
  if(vb){ vb.y0=Math.min(vb.y0??y0,y0); vb.y1=Math.max(vb.y1??y1,y1); y0=vb.y0; y1=vb.y1; }
  const x=b.x-pad, w=b.width+2*pad, h=y1-y0, s=Math.max(minS||0,Math.min(maxS||1.8,((el.clientWidth||320)-24)/w));
  svg.setAttribute('viewBox',`${x} ${y0} ${w} ${h}`);
  svg.style.width=Math.round(w*s)+'px'; svg.style.height=Math.round(h*s)+'px';
}
/* 早見表:レッスンの音を低い順に、名前つきで */
function rdChart(el,items){
  el.innerHTML='';
  ['treble','bass'].forEach(clef=>{
    const ns=[...new Map(items.filter(it=>it.clef===clef&&it.names.length===1).map(it=>[it.names[0],{name:it.names[0],key:it.key}])).values()]
      .sort((a,b)=>rdN(a.name).midi-rdN(b.name).midi);
    if(!ns.length) return;
    const d=document.createElement('div'); d.className='dr-chartrow'; el.appendChild(d);
    const r=new VF.Renderer(d,VF.Renderer.Backends.SVG); r.resize(60+ns.length*40,320); const ctx=r.getContext();
    const key=ns[0].key, notes=ns.map(x=>{
      const sn=new VF.StaveNote({clef,keys:[rdN(x.name).vf],duration:'w'});
      const a=new VF.Annotation(rdJp(x.name)).setFont('sans-serif',11).setVerticalJustification(VF.AnnotationVerticalJustify.BOTTOM);
      sn.addModifier(a,0); return sn;
    });
    const v=rdVoice(notes); VF.Accidental.applyAccidentals([v],key);
    const st=rdStave(ctx,clef,key,90,ns.length*38+10);
    new VF.Formatter().joinVoices([v]).format([v],ns.length*38); v.draw(ctx,st);
    rdFit(d,null,1.15,.95);   // 音が多い早見表は縮めすぎず、横にスクロール
  });
}

/* ---------- 画面の鍵盤(1オクターブ、タップで答える) ---------- */
function rdKbHtml(){
  let s='<div class="akb">';
  LET7.split('').forEach((L,i)=>{ s+=`<button class="w" data-pc="${RD_WHITE[i]}"><b>${JP[L]}</b><small>${L}</small></button>`; });
  [[1,1],[3,2],[6,4],[8,5],[10,6]].forEach(([pc,i])=>{ s+=`<button class="b" data-pc="${pc}" style="left:calc(${i}*100%/7 - 100%/7*.31)"></button>`; });
  return s+'</div>';
}
const rdKey=pc=>document.querySelector(`.akb [data-pc="${pc}"]`);
function rdClearKeys(){ document.querySelectorAll('.akb button').forEach(b=>b.classList.remove('sel','good','bad','hint')); }
function rdFlash(b,cls){ b.classList.add(cls); setTimeout(()=>b.classList.remove(cls),260); }
function rdSound(ms){ if(RD.sound&&ms.length) playItems(ms.map(m=>({m,at:0,d:1.6})),{base:.14,once:true}); }
/* どの高さの音かを、ピアノ全体の鍵盤で */
function rdShowLoc(ms){
  const hl={}; ms.forEach(m=>{ hl[m]={cls:'ct',txt:''}; });
  $('dr-loc').innerHTML=`<div class="small">ピアノ全体のどこ?(C1〜B6)</div>${keyboard(hl,{range:[24,95]})}`;
}

/* ---------- ドリルの進行 ---------- */
const DR={L:null,items:[],i:0,res:[],cur:null,prev:[],lock:false,sel:new Set(),vb:{},t0:0,k:0,found:new Set(),evMiss:0};
const rdSec=ms=>(ms/1000).toFixed(1)+'秒';
function rdItemKey(it){ return it.k||(it.k=it.sym?it.sym+'@'+it.bar:it.evs?it.hand+it.bar+':'+it.h0:it.clef+':'+it.key+':'+it.names.join(',')); }
/* まちがえた音・遅い音、まだ出ていない音を多めに。直前に出た音は少なめ */
function rdPick(){
  const st=RD.items[DR.L.id]||{}, T=DR.L.T*1000;
  const w=DR.items.map(it=>{
    const k=rdItemKey(it), s=st[k]; let x=it.w||1;
    x*=s?1+3*s.miss/(s.n+1)+(s.t>T?1:0):1.5;
    if(DR.prev.includes(k)) x*=DR.items.length>4?0:.2;
    return x;
  });
  let r=Math.random()*w.reduce((a,b)=>a+b,0);
  for(let i=0;i<w.length;i++){ r-=w[i]; if(r<=0) return DR.items[i]; }
  return DR.items[DR.items.length-1];
}
function rdRecord(ok,ms,label){
  DR.res.push({ok,ms,label});
  const st=RD.items[DR.L.id]=RD.items[DR.L.id]||{}, k=rdItemKey(DR.cur), s=st[k]=st[k]||{n:0,miss:0,t:0};
  s.n++; if(!ok) s.miss++; s.t=s.n===1?Math.round(ms):Math.round(s.t*.7+ms*.3);
  if(s.n>=12){ s.n=6; s.miss=Math.round(s.miss/2); }   // 古い結果ほど効かなくする
  rdSave();
}
function rdFb(html,next){
  const fb=$('dr-fb'); fb.innerHTML=`<div>${html}</div>`;
  if(next){ const b=document.createElement('button'); b.className='btn main dr-next'; b.textContent='次へ →'; b.onclick=rdNext; fb.appendChild(b); }
}

function rdStart(L){
  DR.L=L; DR.items=L.items(); DR.i=0; DR.res=[]; DR.prev=[]; DR.vb={};
  const host=$('drill'), b=RD.best[L.id];
  host.innerHTML=`<div class="dr">
    <div class="dr-top"><a class="btn" href="#">← 一覧</a><span class="ttl">${RD_LESSONS.indexOf(L)+1}. ${L.title}</span><span class="cnt" id="dr-cnt"></span></div>
    <div class="dr-bar"><i id="dr-bar"></i></div>
    <div class="dr-q" id="dr-q"></div>
    <div class="dr-staff" id="dr-staff"></div>
    <div class="dr-fb" id="dr-fb"></div>
    <div id="dr-ans"></div>
    <div class="dr-loc" id="dr-loc"></div>
    <details class="dr-tip"${b?'':' open'}><summary>コツ${L.type==='note'?'・早見表':''}</summary><ul>${L.tip}</ul><div class="dr-chart"></div></details>
  </div>`;
  const tip=host.querySelector('.dr-tip'), chart=host.querySelector('.dr-chart');
  const drawChart=()=>{ if(L.type==='note'&&tip.open&&!chart.dataset.done){ chart.dataset.done=1; try{ rdChart(chart,DR.items); }catch(e){ console.error(e); } } };
  tip.addEventListener('toggle',drawChart); drawChart();
  const ans=$('dr-ans');
  if(L.type==='name') ans.innerHTML='<div class="dr-opts"></div>';
  else{
    ans.innerHTML=rdKbHtml()+(L.type==='chord'?'<div class="dr-ctl"><button class="btn" id="dr-clr">クリア</button><button class="btn main" id="dr-ok">決定</button></div>':'');
    ans.querySelectorAll('.akb button').forEach(b=>b.addEventListener('pointerdown',e=>{ e.preventDefault(); rdOnKey(+b.dataset.pc,b); }));
    if(L.type==='chord'){ $('dr-clr').onclick=()=>{ if(DR.lock) return; DR.sel.clear(); rdClearKeys(); }; $('dr-ok').onclick=rdSubmitChord; }
  }
  $('dr-q').textContent={note:'この音は? 鍵盤をタップ',chord:'和音の音を全部タップして「決定」(高さは問わない)',name:'このコードの名前は?',seq:'青い音(和音)を順にタップ'}[L.type];
  rdNext();
}
function rdNext(){
  const L=DR.L;
  if(DR.i>=L.n) return rdResult();
  DR.i++; DR.cur=rdPick(); DR.prev=[rdItemKey(DR.cur),...DR.prev].slice(0,3);
  DR.lock=false; DR.sel=new Set(); DR.k=0; DR.found=new Set(); DR.evMiss=0;
  $('dr-cnt').textContent=`${DR.i} / ${L.n}`; $('dr-bar').style.width=(DR.i-1)/L.n*100+'%';
  $('dr-fb').innerHTML=''; $('dr-loc').innerHTML=''; rdClearKeys();
  if(L.type==='name') rdOpts();
  rdDraw();
  DR.t0=performance.now();
}
function rdDraw(){
  const el=$('dr-staff'), it=DR.cur; el.innerHTML='';
  try{
    if(DR.L.type==='name') rdDrawGrand(el,it);
    else if(DR.L.type==='seq') rdDrawPhrase(el,it,DR.k);
    else rdDrawChord(el,it);
    rdFit(el,DR.vb,DR.L.type==='name'?1.15:1.8);   // 大譜表は縦に長いので控えめに
  }catch(e){ el.innerHTML='<span class="err">譜面の描画に失敗: '+e.message+'</span>'; console.error(e); }
}
function rdOnKey(pc,btn){
  if(DR.lock) return;
  const L=DR.L, it=DR.cur;
  if(L.type==='chord'){ if(DR.sel.has(pc)) DR.sel.delete(pc); else DR.sel.add(pc); btn.classList.toggle('sel'); return; }
  if(L.type==='seq') return rdSeqKey(pc,btn);
  const ms=performance.now()-DR.t0, m=rdN(it.names[0]).midi, ok=pc===m%12;
  rdRecord(ok,ms,`${rdFull(it.names[0])}(${RD_CLEF[it.clef]} ${rdPos(it.clef,it.names[0])})`);
  DR.lock=true; rdSound([m]);
  if(ok){ btn.classList.add('good'); rdFb(`<span class="ok">◯</span> ${rdFull(it.names[0])} <span class="tm">${rdSec(ms)}</span>`); setTimeout(rdNext,600); }
  else{
    btn.classList.add('bad'); rdKey(m%12).classList.add('good');
    rdFb(`<span class="ng">✕</span> 正解は ${rdFull(it.names[0])}<div class="ex">${rdExplain(it,it.names[0])}</div>`,true);
    rdShowLoc([m]);
  }
}
function rdSubmitChord(){
  if(DR.lock) return;
  const it=DR.cur, ms=performance.now()-DR.t0, mids=it.names.map(x=>rdN(x).midi), want=new Set(mids.map(m=>m%12));
  const ok=want.size===DR.sel.size&&[...want].every(p=>DR.sel.has(p)), txt=it.names.map(rdJp).join('・');
  rdRecord(ok,ms,txt); DR.lock=true; rdSound(mids);
  rdClearKeys();
  want.forEach(p=>rdKey(p).classList.add(DR.sel.has(p)?'good':'hint'));
  DR.sel.forEach(p=>{ if(!want.has(p)) rdKey(p).classList.add('bad'); });
  if(ok){ rdFb(`<span class="ok">◯</span> ${txt} <span class="tm">${rdSec(ms)}</span>`); setTimeout(rdNext,900); }
  else{
    const ex=it.names.map(x=>`${rdJp(x)}(${rdPos(it.clef,x)})`).join('、');
    rdFb(`<span class="ng">✕</span> 正解は ${txt}<div class="ex">下から ${ex}。緑=合っていた音、黄=足りない音、赤=ちがう音</div>`,true);
    rdShowLoc(mids);
  }
}
function rdSeqKey(pc,btn){
  const it=DR.cur, t=it.tg[DR.k]; if(!t) return;
  if(t.pcs.has(pc)){
    if(DR.found.has(pc)) return;
    DR.found.add(pc); btn.classList.add('good');
    if(DR.found.size<t.pcs.size) return;
    const now=performance.now();
    rdRecord(DR.evMiss===0,now-DR.t0,`小節${it.bar}:${t.names.map(rdJp).join('・')}`);
    rdSound(t.ms); DR.k++; DR.found=new Set(); DR.evMiss=0; DR.t0=now; DR.lock=true;
    setTimeout(()=>{
      DR.lock=false; rdClearKeys(); rdDraw();
      if(DR.k>=it.tg.length){ DR.lock=true; rdFb(`<span class="ok">◯</span> 小節${it.bar} の${it.h0?'後半':'前半'}をクリア`); setTimeout(rdNext,700); }
      else $('dr-fb').innerHTML='';
    },200);
  }else{
    DR.evMiss++; rdFlash(btn,'bad');
    if(DR.evMiss>=2){
      t.pcs.forEach(p=>{ if(!DR.found.has(p)) rdKey(p).classList.add('hint'); });
      rdFb(`<span class="ng">✕</span> 正解は ${t.names.map(rdFull).join(' ')}<div class="ex">${t.names.map(x=>rdExplain(it,x)).join('<br>')}</div>`);
    }else rdFb('<span class="ng">✕</span> もう一度');
  }
}
/* コード名の4択。同じルート・同じ種類(テンションだけちがう)のコードは選択肢に入れない */
function rdOpts(){
  const it=DR.cur, pool=[...new Set(DR.items.filter(x=>x.key===it.key&&rdBase(x.sym)!==rdBase(it.sym)).map(x=>x.sym))];
  const pick=[]; while(pick.length<3&&pool.length) pick.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
  const opts=[it.sym,...pick].sort(()=>Math.random()-.5), box=document.querySelector('.dr-opts');
  box.innerHTML=opts.map(s=>`<button class="btn" data-s="${s}">${s}</button>`).join('');
  box.querySelectorAll('button').forEach(b=>b.onclick=()=>{
    if(DR.lock) return; DR.lock=true;
    const ms=performance.now()-DR.t0, ok=b.dataset.s===it.sym;
    rdRecord(ok,ms,it.sym+'(小節'+it.bar+')'); rdSound([...it.lh,...it.rh].map(x=>rdN(x).midi));
    box.querySelector(`[data-s="${CSS.escape(it.sym)}"]`).classList.add('good');
    if(ok){ rdFb(`<span class="ok">◯</span> ${it.tones} <span class="tm">${rdSec(ms)}</span>`); setTimeout(rdNext,1100); }
    else{ b.classList.add('bad'); rdFb(`<span class="ng">✕</span> 正解は ${it.sym}<div class="ex">${it.tones}。左手のいちばん下は ${rdJp(it.lh[0])}</div>`,true); }
  });
}
function rdResult(){
  const L=DR.L, n=DR.res.length, ok=DR.res.filter(r=>r.ok).length, acc=n?ok/n:0;
  const avg=n?DR.res.reduce((a,r)=>a+r.ms,0)/n/1000:0, stars=acc>=.9?(avg<=L.T?2:1):0;
  const b=RD.best[L.id], better=!b||stars>b.stars||(stars===b.stars&&(acc>b.acc||(acc===b.acc&&avg<b.avg)));
  if(better){ RD.best[L.id]={stars,acc,avg:Math.round(avg*10)/10}; rdSave(); }
  const miss=[...new Set(DR.res.filter(r=>!r.ok).map(r=>r.label))], unit=L.type==='seq'?'1音(和音)あたり':'平均';
  const next=RD_LESSONS[RD_LESSONS.indexOf(L)+1];
  $('drill').innerHTML=`<div class="dr"><div class="panel dr-res">
    <div class="st">${'★'.repeat(stars)}${'☆'.repeat(2-stars)}</div>
    <div class="big">正答率 ${Math.round(acc*100)}%(${ok}/${n})・${unit} ${avg.toFixed(1)}秒</div>
    <div class="small">正答率90%で ★、さらに${unit} ${L.T}秒以内で ★★。${better&&b?'ベスト更新!':''}</div>
    ${miss.length?`<div class="miss"><b>まちがえた音</b>(次から多めに出ます)<ul>${miss.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:'<div class="miss">全問正解!</div>'}
    <div class="dr-ctl"><button class="btn" id="dr-again">もう一度</button>${next?`<a class="btn main" href="#${next.id}">次:${next.title} →</a>`:''}<a class="btn" href="#">一覧へ</a></div>
  </div></div>`;
  $('dr-again').onclick=()=>rdStart(L);
  rdStarCount();
}

/* ---------- 一覧 ---------- */
function rdMenu(){
  DR.L=null;
  const rec=(RD_LESSONS.find(l=>rdStars(l.id)<1)||RD_LESSONS.find(l=>rdStars(l.id)<2)||{}).id;
  $('drill').innerHTML=`<section class="panel small rd-intro">
      上から順に。1レッスン20問(和音・コード名は10問、フレーズは5つ)。答えは画面の鍵盤をタップ(高さは問わない)。
      <b>正答率90%で ★</b>、さらに<b>速さの目標もクリアで ★★</b>。まちがえた音は次から多めに出ます。
      <label class="rd-snd"><input type="checkbox" id="rd-sound"${RD.sound?' checked':''}> 答えたあとに音を鳴らす</label>
    </section>`+RD_STAGES.map((sg,si)=>`<section class="panel"><h2>${sg}</h2><div class="rd-ls">${
      RD_LESSONS.filter(l=>l.stage===si).map(l=>{ const b=RD.best[l.id], s=rdStars(l.id);
        return `<a class="rd-l${l.id===rec?' rec':''}" href="#${l.id}"><span class="no">${RD_LESSONS.indexOf(l)+1}</span>
          <span class="tx"><span class="t">${l.title}</span><span class="d">${l.desc}・目標 ${l.T}秒</span>${b?`<span class="d">ベスト ${Math.round(b.acc*100)}%・${b.avg}秒</span>`:''}</span>
          <span class="st">${l.id===rec?'<span class="rcm">次はここ</span>':''}${'★'.repeat(s)}${'☆'.repeat(2-s)}</span></a>`; }).join('')}</div></section>`).join('');
  $('rd-sound').onchange=e=>{ RD.sound=e.target.checked; rdSave(); };
}
function rdStarCount(){ const n=RD_LESSONS.reduce((a,l)=>a+rdStars(l.id),0); $('prog').textContent=`★ ${n} / ${RD_LESSONS.length*2}`; }
function rdRoute(){
  const L=RD_LESSONS.find(l=>l.id===location.hash.slice(1));
  stopAll(); document.body.classList.toggle('rd-on',!!L);   // レッスン中は見出しとタブを隠して、譜面と鍵盤を1画面に
  if(L) rdStart(L); else rdMenu();
  rdStarCount(); window.scrollTo(0,0);
}
window.addEventListener('hashchange',rdRoute);
rdRoute();
