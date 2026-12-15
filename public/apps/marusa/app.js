"use strict";
/* ============ 基本ユーティリティ ============ */
const state = { jp:false, color:true, bpm:80, vol:0, loop:false };   // vol: 音量(dB、0 が元の音量)  loop: リピート再生
const SET_KEY='marusa-settings-v1';
try{ Object.assign(state,JSON.parse(localStorage.getItem(SET_KEY)||'{}')); }catch(e){}
function saveSettings(){ try{localStorage.setItem(SET_KEY,JSON.stringify(state));}catch(e){} }
const PCN = {C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const SHARP = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const JP = {C:'ド',D:'レ',E:'ミ',F:'ファ',G:'ソ',A:'ラ',B:'シ'};
function parseN(s){
  const m=/^([A-G])([#b]?)(-?\d)$/.exec(s); if(!m) throw new Error('bad note '+s);
  const acc=m[2]; const o=+m[3];
  return {l:m[1],acc,o,midi:12*(o+1)+PCN[m[1]]+(acc==='#'?1:acc==='b'?-1:0),name:s};
}
function midiName(m){return SHARP[m%12]+(Math.floor(m/12)-1);}
function pcOf(s){ // 'E#' -> 5
  const m=/^([A-G])([#b]?)/.exec(s); return ((PCN[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0))%12+12)%12;
}
function lab(name){ // octave を落として表示名に(b は ♭ で表示)
  const m=/^([A-G])(#{1,2}|b{1,2})?/.exec(name), a=(m[2]||'').replace(/b/g,'♭');
  return state.jp ? JP[m[1]]+a : m[1]+a;
}
const COL = {root:'#1e40af', ct:'#2563eb', ten:'#ea580c', pass:'#9ca3af', lh:'#0f766e'};
function roleCls(r){ if(r==='R') return 'root'; if(r==='経') return 'pass'; if(/9|11|13/.test(r)) return 'ten'; return 'ct'; }

/* ============ コード定義 ============ */
const CH = {
  D7:{sym:'D△7',deg:'Ⅳ△7',bass:'D2',
    rh:['D4','F#4','A4','C#5'],rr:['R','3','5','7'],
    smooth:['D4','F#4','A4','C#5'],sr:['R','3','5','7'],
    guide:['F#3','C#4'],gr:['3','7'],
    lh:['D2','D3'],lr:['R','R'],
    ten:{sym:'D△9',rh:['C#4','E4','F#4','A4'],rr:['7','9','3','5'],note:'ド#・ミ・ファ#・ラ = <b>F#m7</b> と同じ音。D の上に F#m7 を重ねると D△9。'},
    scale:'Dリディアン(=Aメジャーを D から)'},
  C7:{sym:'C#7',deg:'Ⅲ7',bass:'C#2',
    rh:['C#4','E#4','G#4','B4'],rr:['R','3','5','♭7'],
    smooth:['C#4','E#4','G#4','B4'],sr:['R','3','5','♭7'],
    guide:['E#3','B3'],gr:['3','♭7'],
    lh:['C#2','C#3'],lr:['R','R'],
    ten:{sym:'C#7(♭9,♭13)',rh:['E#4','A4','B4','D5'],rr:['3','♭13','♭7','♭9'],note:'ファ(E#)・ラ・シ・レ = <b>Bm7♭5</b> と同じ音。C# の上に Bm7♭5 を重ねると C#7(♭9,♭13)。'},
    scale:'C#ミクソリディアン♭9♭13 = F#ハーモニックマイナーを C# から'},
  F7:{sym:'F#m7',deg:'Ⅵm7',bass:'F#2',
    rh:['F#3','A3','C#4','E4'],rr:['R','♭3','5','♭7'],
    smooth:['C#4','E4','F#4','A4'],sr:['5','♭7','R','♭3'],
    guide:['A3','E4'],gr:['♭3','♭7'],
    lh:['F#2','E3'],lr:['R','♭7'],
    ten:{sym:'F#m9',rh:['A3','C#4','E4','G#4'],rr:['♭3','5','♭7','9'],note:'ラ・ド#・ミ・ソ# = <b>A△7</b> と同じ音。F# の上に A△7 を重ねると F#m9。3小節目の上昇の元。'},
    scale:'F#ドリアン(F# G# A B C# D# E)= Eメジャーと同じ音を F# から'},
  A7:{sym:'A7',deg:'Ⅰ7',bass:'A2',
    rh:['A3','C#4','E4','G4'],rr:['R','3','5','♭7'],
    smooth:['C#4','E4','G4','A4'],sr:['3','5','♭7','R'],
    guide:['C#4','G4'],gr:['3','♭7'],
    lh:['A2','G3'],lr:['R','♭7'],
    ten:{sym:'A7sus4(9,13)',rh:['B3','D4','F#4','G4'],rr:['9','11','13','♭7'],note:'シ・レ・ファ#・ソ = <b>G△7</b> と同じ音。A の上に G△7 を重ねると A7sus4(9,13)。3rd(ド#)は弾かない。'},
    scale:'Aミクソリディアン(A B C# D E F# G)'},
  G7:{sym:'G#m7',deg:'Ⅶm7',bass:'G#2',
    rh:['G#3','B3','D#4','F#4'],rr:['R','♭3','5','♭7'],
    smooth:['G#3','B3','D#4','F#4'],sr:['R','♭3','5','♭7'],
    guide:['B3','F#4'],gr:['♭3','♭7'],
    lh:['G#2','F#3'],lr:['R','♭7'],
    ten:{sym:'G#m7(11)',rh:['B3','D#4','F#4','C#5'],rr:['♭3','5','♭7','11'],note:'シ・レ#・ファ#(+ド#) = <b>B</b> のトライアド(+9th)。G# の上に B を重ねると G#m7(11)。'},
    scale:'G#エオリアン = Bメジャーの音(G# A# B C# D# E F#)。E や C# は ♭13th・11th として出てくる'}
};
const CARDS_A = ['D7','C7','F7','A7'];



/* ============ イントロ全体のコード・タイムライン ============ */
/* コードごとの「役割ラベル」とスケール(鍵盤図用) */
const ROLE_D  ={'D':'R','F#':'3','A':'5','C#':'7','E':'9','B':'13','G#':'#11'};
const ROLE_C  ={'C#':'R','E#':'3','G#':'5','B':'♭7','D':'♭9','A':'♭13','E':'#9','F#':'11'};
const ROLE_F  ={'F#':'R','A':'♭3','C#':'5','E':'♭7','G#':'9','B':'11','D#':'13'};
const ROLE_A  ={'A':'R','C#':'3','E':'5','G':'♭7','B':'9','D':'11','F#':'13'};
const ROLE_G  ={'G#':'R','B':'♭3','D#':'5','F#':'♭7','C#':'11','E':'♭13','A#':'9'};
const SC_D={name:'Dリディアン(D E F# G# A B C#)',notes:['D','E','F#','G#','A','B','C#']};
const SC_C={name:'F#ハーモニックマイナーを C# から(C# D E# F# G# A B)',notes:['C#','D','E#','F#','G#','A','B']};
const SC_F={name:'F#ドリアン(F# G# A B C# D# E)',notes:['F#','G#','A','B','C#','D#','E']};
const SC_A={name:'Aミクソリディアン(A B C# D E F# G)',notes:['A','B','C#','D','E','F#','G']};
const SC_G={name:'G#エオリアン = Bメジャーの音(G# A# B C# D# E F#)',notes:['G#','A#','B','C#','D#','E','F#']};
const TL_DEF = {
  'D△7':   {sym:'D△7',deg:'Ⅳ△7', tones:['D','F#','A','C#'],tens:['E','B','G#'],roles:ROLE_D,scale:SC_D},
  'C#7(♭9,♭13)':{sym:'C#7(♭9,♭13)',deg:'Ⅲ7', tones:['C#','E#','G#','B'],tens:['D','A','E','F#'],roles:ROLE_C,scale:SC_C},
  'F#m9':  {sym:'F#m9',deg:'Ⅵm9',  tones:['F#','A','C#','E'],tens:['G#','B','D#'],roles:ROLE_F,scale:SC_F},
  'A13sus':{sym:'A13sus4',deg:'Ⅰ7', tones:['A','C#','E','G'],tens:['B','D','F#'],roles:ROLE_A,scale:SC_A},
  'D△9':   {sym:'D△9',deg:'Ⅳ△9',  tones:['D','F#','A','C#'],tens:['E','B','G#'],roles:ROLE_D,scale:SC_D},
  'G#m7':  {sym:'G#m7',deg:'Ⅶm7',  tones:['G#','B','D#','F#'],tens:['C#','E'],roles:ROLE_G,scale:SC_G},
  'C#7':   {sym:'C#7',deg:'Ⅲ7',    tones:['C#','E#','G#','B'],tens:['D','A','E','F#'],roles:ROLE_C,scale:SC_C},
  'F#m7':  {sym:'F#m7',deg:'Ⅵm7',  tones:['F#','A','C#','E'],tens:['G#','B','D#'],roles:ROLE_F,scale:SC_F},
  'A9sus4':{sym:'A9sus4',deg:'Ⅰ7', tones:['A','C#','E','G'],tens:['B','D','F#'],roles:ROLE_A,scale:SC_A},
  'A/F#':  {sym:'A/F#',deg:'',      tones:['A','C#','E','F#'],tens:[]},
  'G#/F':  {sym:'G#/F',deg:'',      tones:['G#','B#','D#','E#'],tens:[]},
  'G/E':   {sym:'G/E',deg:'',       tones:['G','B','D','E'],tens:[]}
};
const TL = [
  [0,'D△7'],[1.75,'C#7(♭9,♭13)'],[3.75,'F#m9'],[5.75,'A13sus'],
  [8,'D△9'],[9.75,'G#m7'],[11,'C#7'],[12,'F#m7'],[13.75,'A9sus4'],
  [16,'D△9'],[17.75,'C#7(♭9,♭13)'],[19.75,'F#m9'],[22,'A13sus'],
  [24,'D△9'],[25.75,'G#m7'],[27,'C#7'],[28,'A/F#'],[28.5,'G#/F'],[29,'G/E']
].map(([b,k])=>{
  const d=TL_DEF[k], rp={};
  Object.entries(d.roles||{}).forEach(([n,r])=>{rp[pcOf(n)]=r;});
  return {start:Math.round(b*96),key:k,...d,
    tp:d.tones.map(pcOf),np:d.tens.map(pcOf),rp,
    scaleSet:d.scale?new Set(d.scale.notes.map(pcOf)):null,
    scaleName:d.scale?d.scale.name:'(スケールではなく、コード全体を半音ずつ平行移動)'};
});

/* ============ 本編(小節10〜)のコード ============ */
/* 楽譜(きたかみさん版)のコード名をそのまま使い、構成音・テンション・役割・音のつづりはコード名から作る。
   1行 = 1小節:「小節番号 拍 コード名 | 拍 コード名 …」(拍は小節の頭=0) */
const SONG_TL_SRC=`
10 0 D△7 | 2 C#7(♭9) | 3.5 F#m7
11 2 G△7/A
12 0 D△7 | 2 C#7(♭9) | 3.5 F#m7
13 2 A/E
14 0 D△7 | 2 Bm7 | 2.75 B♭7 | 3.5 A△7
15 2 C#7
16 0 D△7 | 2 D/E | 3.5 A△7
17 2 C#7(♭9)
18 0 D△7 | 2 C#7(♭9)
19 0 F#m7 | 2 G△7/A | 3 A7(9,13)
20 0 D△7 | 2 C#7(♭9)
21 0 F#m7 | 2 G△7/A | 3 A7(9,13)
22 0 D△7 | 2 C#7(♭9)
23 0 F#m7 | 2 G△7/A | 3 A7(9,13)
24 0 D△7 | 2 C#7(♭9)
25 0 F#m7 | 2 G△7/A
26 0 D△7
27 0 C#7(♭9)
28 0 F#m7
29 0 G△7/A
30 0 D△7 | 2 D/E | 3.5 A△7
31 2 G#m7 | 3 C#7(♭9)
32 0 D△7 | 2 D/E | 2.75 E7(♭9) | 3.5 A△7
33 2 C#7(#9,♭13)
35 0 D△7 | 2 G#m7♭5 | 2.75 C#7(♭9) | 3.5 F#m7
36 2 G△7/A | 3 A7(9,13)
37 0 D△7 | 2 G#m7♭5 | 3 C#7(♭9)
38 0 F#m7 | 1 F7(9) | 2 Em7 | 2.75 A7(9,13)
39 0 D△7 | 2 C#7(♭9)
40 0 F#m7 | 2 G△7/A | 3 A7(9,13)
41 0 D△7 | 2 C#7(♭9) | 3 C#7(♭9)/E#
42 0 F#m7 | 1 F7(9) | 2 Em7 | 3.25 G△7/A
43 0 E♭△7 | 2 D7(♭9)
44 0 Gm7 | 2 A♭△7/B♭
45 0 E♭△7 | 2 D7(♭9)
46 0 Gm7 | 1 G♭m7 | 2 Fm7 | 3 B♭7(13)
47 0 E♭△7 | 2 D7(♭9)
48 0 Gm7 | 2 A♭△7/B♭
49 0 E♭△7 | 2 Am7♭5 | 3 D7(♭9)
50 0 Gm7 | 1 G♭7 | 2 Fm7 | 3 A♭△7/B♭
51 0 E♭△7 | 2 D7(♭9)
52 0 Gm7 | 2 A♭△7/B♭
53 0 E♭△7 | 2 Am7♭5 | 3 D7(♭9)
54 0 Gm7 | 1 G♭m7 | 2 Fm7 | 3 A♭△7/B♭
55 0 E♭△7 | 2 D7(♭9)
56 0 Gm7 | 2 A♭△7/B♭
57 0 E♭△7 | 2 D7(♭9)
58 0 Gm7 | 0.5 G♭m7 | 1 Fm7`;
/* 調: from=この小節から。vf=VexFlow の調号、tonic=主音、names=コードにない音のつづり */
const SONG_KEYS=[
  {from:10,vf:'A', tonic:9, names:['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']},
  {from:43,vf:'Bb',tonic:10,names:['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B']}
];
function songKey(n){ let k=SONG_KEYS[0]; SONG_KEYS.forEach(x=>{ if(n>=x.from) k=x; }); return k; }   // n=楽譜の小節番号
const LET7='CDEFGAB', NAT7=[0,2,4,5,7,9,11];
const ROMAN=['Ⅰ','♭Ⅱ','Ⅱ','♭Ⅲ','Ⅲ','Ⅳ','#Ⅳ','Ⅴ','♭Ⅵ','Ⅵ','♭Ⅶ','Ⅶ'];
function noteLP(s){ const m=/^([A-G])([#♭b]?)/.exec(s), li=LET7.indexOf(m[1]); return {li,pc:(NAT7[li]+(m[2]==='#'?1:m[2]?-1:0)+12)%12,len:m[0].length}; }
/* 根音 r から semi 半音・文字で step 個上の音のつづり(E#, Bbb など) */
function spellUp(r,semi,step){ const li=(r.li+step)%7, pc=(r.pc+semi)%12; let a=((pc-NAT7[li])%12+12)%12; if(a>6)a-=12; return LET7[li]+(a>0?'#'.repeat(a):'b'.repeat(-a)); }
/* 和音の種類 → [半音, 文字のずれ, 役割] のコードトーンとテンション。#9 は ♭3 と同じ文字でつづる */
const QUAL={
  '':    {ct:[[0,0,'R'],[4,2,'3'],[7,4,'5']],               ten:[[2,1,'9'],[6,3,'#11'],[9,5,'13']]},
  '△7':  {ct:[[0,0,'R'],[4,2,'3'],[7,4,'5'],[11,6,'7']],    ten:[[2,1,'9'],[6,3,'#11'],[9,5,'13']]},
  'm':   {ct:[[0,0,'R'],[3,2,'♭3'],[7,4,'5']],              ten:[[2,1,'9'],[5,3,'11'],[9,5,'13']]},
  'm7':  {ct:[[0,0,'R'],[3,2,'♭3'],[7,4,'5'],[10,6,'♭7']],  ten:[[2,1,'9'],[5,3,'11'],[9,5,'13']]},
  '7':   {ct:[[0,0,'R'],[4,2,'3'],[7,4,'5'],[10,6,'♭7']],   ten:[[1,1,'♭9'],[2,1,'9'],[3,2,'#9'],[6,3,'#11'],[8,5,'♭13'],[9,5,'13']]},
  'm7♭5':{ct:[[0,0,'R'],[3,2,'♭3'],[6,4,'♭5'],[10,6,'♭7']], ten:[[2,1,'9'],[5,3,'11'],[8,5,'♭13']]}
};
/* 分数コードでベースがコードの音でないとき(G△7/A・D/E など)は、ベースを根音にした sus4 の形として見る */
const SUS={ct:[[0,0,'R'],[7,4,'5'],[10,6,'♭7']],ten:[[1,1,'♭9'],[2,1,'9'],[5,3,'11'],[9,5,'13']]};
function songChordDef(sym,key){
  const [main,slash]=sym.split('/'), r=noteLP(main), q=/^(m7♭5|△7|m7|m|7)?/.exec(main.slice(r.len))[1]||'';
  let root=r, Q=QUAL[q], deg=ROMAN[(r.pc-key.tonic+12)%12]+q;
  if(slash){
    const b=noteLP(slash);
    if(!Q.ct.some(([x])=>(r.pc+x)%12===b.pc)){ root=b; Q=SUS; deg+='/'+ROMAN[(b.pc-key.tonic+12)%12]; }   // 転回形(A/E など)は度数に書かない
  }
  const tp=[],np=[],rp={},spell={};
  Q.ct.forEach(([x,st,role])=>{ const pc=(root.pc+x)%12; tp.push(pc); rp[pc]=role; spell[pc]=spellUp(root,x,st); });
  Q.ten.forEach(([x,st,role])=>{ const pc=(root.pc+x)%12; if(tp.includes(pc)||np.includes(pc)) return; np.push(pc); rp[pc]=role; spell[pc]=spellUp(root,x,st); });
  return {sym,deg,tp,np,rp,spell,song:true};
}
SONG_TL_SRC.trim().split('\n').forEach(line=>{
  const n=parseInt(line), key=songKey(n);
  line.replace(/^\d+\s*/,'').split('|').forEach(part=>{
    const [beat,sym]=part.trim().split(/\s+/);
    TL.push({start:(n-2)*384+Math.round(parseFloat(beat)*96),...songChordDef(sym,key)});
  });
});
TL.sort((a,b)=>a.start-b.start);
/* 本編の音の名前(オクターブつき)。コードトーンはコードに合わせたつづり(E#・F♭ など)、それ以外は調のつづり
   (テンションまでコード名でつづると、楽譜のコード名と実際の音が合わない所で楽譜とちがうつづりになるため) */
function songName(p,tick){
  const c=chordAt(tick), pc=p%12, nm=(c.song&&c.tp.includes(pc)&&c.spell[pc])||songKey(Math.floor(tick/384)+2).names[pc];
  const a=(nm.match(/#/g)||[]).length-(nm.slice(1).match(/b/g)||[]).length;
  return nm+(Math.floor((p-a)/12)-1);
}
function chordAt(tick){let c=TL[0];for(const e of TL){if(e.start<=tick)c=e;else break;}return c;}
function roleOf(p,tick){
  const c=chordAt(tick),pc=p%12;
  if(c.tp.includes(pc))return 'ct'; if(c.np.includes(pc))return 'ten'; return 'pass';
}

/* スケール練習カード用(右手=8分音符で上行、左手=ルート) */
function scaleCard(sym,deg,bass,name,notes,roleMap,note){
  return {sym,deg,bass,sn:notes,sr:notes.map(n=>roleMap[n.replace(/\d/,'')]||''),snote:note+'('+name+')'};
}
const SCALE_CARDS = [
  scaleCard('Dリディアン','D△7 のとき','D2','D E F# G# A B C#',['D4','E4','F#4','G#4','A4','B4','C#5','D5'],ROLE_D,'Aメジャーと同じ7音を D から。'),
  scaleCard('C# ミクソ♭9♭13','C#7 のとき','C#2','C# D E# F# G# A B',['C#4','D4','E#4','F#4','G#4','A4','B4','C#5'],ROLE_C,'F#ハーモニックマイナーを C# から。ミがファ(E#)になるのが特徴。'),
  scaleCard('F#ドリアン','F#m7 のとき','F#2','F# G# A B C# D# E',['F#3','G#3','A3','B3','C#4','D#4','E4','F#4'],ROLE_F,'Eメジャーと同じ7音を F# から。レ#(13th)が特徴。'),
  scaleCard('Aミクソリディアン','A7 のとき','A2','A B C# D E F# G',['A3','B3','C#4','D4','E4','F#4','G4','A4'],ROLE_A,'Dメジャーと同じ7音を A から。ソ(♭7)が特徴。'),
  scaleCard('G#エオリアン','G#m7 のとき','G#2','G# A# B C# D# E F#',['G#3','A#3','B3','C#4','D#4','E4','F#4','G#4'],ROLE_G,'Bメジャーと同じ7音を G# から。')
];

/* ============ 転回形 ============ */
// 4和音(ルート・3rd・5th・7th)の並べ替え。一番下の音=lo(MIDI56)以上で最も近い音、残りはその上に積む
const INV_LABELS=[
  {l:'基本形',n:'ルートが一番下。いちばん安定した形。まずここから。'},
  {l:'第1転回',n:'3rd が一番下。基本形のルートを1オクターブ上に移した形。'},
  {l:'第2転回',n:'5th が一番下。基本形のルートと 3rd を1オクターブ上に移した形。'},
  {l:'第3転回',n:'7th が一番下。7th とルートが隣り合うので、半音・全音のぶつかりが近くで聞こえる。'}
];
function buildInversions(key){
  const C=CH[key]; const names=C.rh.map(n=>n.replace(/\d/,'')); const lo=56;
  return INV_LABELS.map((iv,k)=>{
    const nm=[...names.slice(k),...names.slice(0,k)], rr=[...C.rr.slice(k),...C.rr.slice(0,k)];
    let prev=null; const rh=nm.map(n=>{ const m=prev===null?pitchAt(n,{min:lo}):pitchAt(n,{above:prev}); prev=m; return nameOfMidi(n,m); });
    return {sym:C.sym,deg:C.deg,bass:C.bass,rh,rr,ilabel:iv.l,inote:iv.n};
  });
}
function invGroup(key){
  const C=CH[key]; const names=C.rh.map(n=>n.replace(/\d/,'')).join('・');
  return {kind:'inv',title:`${C.sym}(${C.deg})の転回形`,desc:`構成音: ${names}(ルート・3rd・5th・7th)`,list:buildInversions(key)};
}
function pitchAt(name,cond){
  const pc=pcOf(name); let m;
  if(cond.below!==undefined){ m=cond.below-1; while(((m%12)+12)%12!==pc) m--; }
  else { m=cond.min!==undefined?cond.min:cond.above+1; while(m%12!==pc) m++; }
  return m;
}
function nameOfMidi(name,midi){
  const m=/^([A-G])([#b]?)/.exec(name); const adj=m[2]==='#'?1:m[2]==='b'?-1:0;
  return m[1]+m[2]+(Math.floor((midi-PCN[m[1]]-adj)/12)-1);
}

/* ============ 音 ============ */
let AC=null, OUT=null, POST=null, PLAY_END=0, LOOP=null;
const VOL_MIN=-18, VOL_MAX=18;   // 0dB が元の音量。+18dB でピークが上限の 1.0 近くまで届く。これより上げても歪みが増えるだけで、ほとんど大きくならない
function volDb(){ return Math.max(VOL_MIN,Math.min(VOL_MAX,+state.vol||0)); }
function volGain(){ return Math.pow(10,volDb()/20); }
function volPost(){ return .88+.12*Math.max(0,volDb())/VOL_MAX; }   // リミッターの後の倍率。0dB 以下は .88、最大で 1
function audio(){
  if(!AC){
    AC=new (window.AudioContext||window.webkitAudioContext)();
    // 全体音量 → リミッター → 補正。音量を上げて和音が重なっても割れないように、-6dB を超えたところだけ強く圧縮する。
    // コンプレッサーが自動で約 +1dB 持ち上げるので、×0.88 で戻して既定(0dB)の音量を元のままにする
    const lim=AC.createDynamicsCompressor();
    lim.threshold.value=-6; lim.knee.value=3; lim.ratio.value=20; lim.attack.value=.001; lim.release.value=.25;
    POST=AC.createGain(); POST.gain.value=volPost();
    OUT=AC.createGain(); OUT.gain.value=volGain();
    OUT.connect(lim); lim.connect(POST); POST.connect(AC.destination);
  }
  if(AC.state==='suspended') AC.resume(); return AC;
}
function stopAll(){ clearInterval(LOOP); LOOP=null; if(AC){try{AC.close();}catch(e){} AC=null; OUT=null; POST=null; PLAY_END=0; } }
function setVolume(db){
  state.vol=db; saveSettings();
  if(AC&&OUT){ OUT.gain.setTargetAtTime(volGain(),AC.currentTime,.03); POST.gain.setTargetAtTime(volPost(),AC.currentTime,.03); }
}
function tone(m,t,d,v){
  const a=audio(), o=a.createOscillator(), o2=a.createOscillator(), g=a.createGain();
  const f=440*Math.pow(2,(m-69)/12);
  o.type='triangle'; o2.type='sine'; o.frequency.value=f; o2.frequency.value=f*2;
  const g2=a.createGain(); g2.gain.value=.25; o2.connect(g2); g2.connect(g);
  o.connect(g); g.connect(OUT);
  const vol=(v||.16);
  g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+.01);
  g.gain.exponentialRampToValueAtTime(vol*.3,t+Math.max(d,.15));
  g.gain.linearRampToValueAtTime(0,t+Math.max(d,.15)+.15);
  o.start(t); o2.start(t); o.stop(t+Math.max(d,.15)+.2); o2.stop(t+Math.max(d,.15)+.2);
}
/* items: {m, at(拍), d(拍), v(音量の倍率・省略可)}
   opt.base=基本音量  opt.len=1回分の長さ(拍。省略時は音の終わりを拍に切り上げ)  opt.once=リピートの対象にしない */
const LOOP_REST=1;   // リピートの間に置く休み(拍)
function playItems(items,opt){
  stopAll(); opt=opt||{};
  if(!items.length) return;
  const a=audio(), v=opt.base||Math.min(.2,.9/Math.sqrt(items.length)*.5);
  const end=Math.max(...items.map(it=>it.at+it.d)), len=opt.len||Math.ceil(end-1e-6);
  // 1回分を予約して、次の回の頭の時刻を返す。テンポは毎回読むので、途中で変えると次の回から効く
  const run=t0=>{
    const spb=60/state.bpm, cut=state.loop&&!opt.once;   // リピート中は、次の小節へ続く音を終わりで切って、間をちゃんと空ける
    items.forEach(it=>tone(it.m,t0+it.at*spb,(cut?Math.min(it.d,len-it.at):it.d)*spb,v*(it.v===undefined?1:it.v)));
    PLAY_END=t0+end*spb+.4;
    return t0+(len+LOOP_REST)*spb;
  };
  let next=run(a.currentTime+.06);
  if(opt.once) return;
  // 次の回の少し前に続きを予約する。チェックを外すと今の回で終わる(画面が裏にあるときはタイマーが遅れるので早めに予約)
  LOOP=setInterval(()=>{
    if(a.currentTime<next-(document.hidden?2.5:.3)) return;
    if(!state.loop){ clearInterval(LOOP); LOOP=null; return; }
    next=run(Math.max(next,a.currentTime+.03));
  },60);
}
function playBars(b0,b1){
  const t0=b0*384,t1=(b1+1)*384;
  playItems(INTRO_NOTES.filter(n=>n.on>=t0&&n.on<t1).map(n=>({m:n.p,at:(n.on-t0)/96,d:n.du/96})),{len:(t1-t0)/96});
}

/* ============ 鍵盤SVG ============ */
function normRange(minM,maxM){ // C 始まり〜B 終わりに揃え、最低2オクターブにする
  let lo=minM-minM%12, hi=maxM-maxM%12+11;
  while(hi-lo<23) hi+=12;
  return [lo,hi];
}
/* hl: {midi:{cls,txt}}  opt: {range:[lo,hi], scale:Set(pc), played:Set(midi)} */
function keyboard(hl,opt){
  opt=opt||{};
  const ms=Object.keys(hl).map(Number).concat(opt.range||[]);
  const [lo,hi]=normRange(Math.min(...ms),Math.max(...ms));
  const sc=opt.scale, pl=opt.played;
  const W=17,H=64,BH=40,BW=10;
  const white=[]; for(let m=lo;m<=hi;m++) if([0,2,4,5,7,9,11].includes(m%12)) white.push(m);
  const wx=m=>white.indexOf(m)*W;
  let s=`<svg viewBox="0 0 ${white.length*W} ${H+2}" style="max-width:${Math.round(white.length*W*1.15)}px" xmlns="http://www.w3.org/2000/svg" role="img">`;
  white.forEach(m=>{
    const h=hl[m]; const x=wx(m); const inSc=sc&&sc.has(m%12);
    s+=`<rect x="${x}" y="1" width="${W}" height="${H}" fill="${h?COL[h.cls]:(inSc?'#dbe7ff':'#fff')}" stroke="#9aa3af" stroke-width=".8"/>`;
    if(h&&h.txt) s+=`<text x="${x+W/2}" y="${H-6}" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">${h.txt}</text>`;
    else if(!h&&m%12===0) s+=`<text x="${x+W/2}" y="${H-5}" text-anchor="middle" font-size="7.5" fill="#9aa3af">C${Math.floor(m/12)-1}</text>`;
  });
  for(let m=lo;m<=hi;m++){
    if(![1,3,6,8,10].includes(m%12)) continue;
    const x=wx(m-1)+W-BW/2; const h=hl[m]; const inSc=sc&&sc.has(m%12);
    s+=`<rect x="${x}" y="1" width="${BW}" height="${BH}" rx="1.5" fill="${h?COL[h.cls]:(inSc?'#6f86bd':'#222')}" stroke="#111" stroke-width=".6"/>`;
    if(h&&h.txt) s+=`<text x="${x+BW/2}" y="${BH-5}" text-anchor="middle" font-size="7.5" font-weight="700" fill="#fff">${h.txt}</text>`;
  }
  if(pl){ // 実際に弾く音=白丸
    pl.forEach(m=>{
      if(m<lo||m>hi) return;
      const black=[1,3,6,8,10].includes(m%12);
      const cx=black?wx(m-1)+W:wx(m)+W/2, cy=black?BH-17:H-21, r=black?3.4:4.2;
      s+=`<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="#111" stroke-width="1.4"/>`;
    });
  }
  return s+'</svg>';
}

/* ============ VexFlow ============ */
const VF = (window.Vex&&Vex.Flow)||null;
function vfKeyOf(name){const p=parseN(name);return p.l.toLowerCase()+'/'+p.o;} // アクシデンタルは別付け

/* コード1つ分のグランドスタッフ(小節1つ) */
function renderChordStaff(el,spec){
  if(!VF){el.innerHTML='<span class="err">VexFlow を読み込めませんでした</span>';return;}
  const {Renderer,Stave,StaveNote,Voice,Formatter,Accidental,Beam,StaveConnector}=VF;
  const W=330,Ht=250;
  const r=new Renderer(el,Renderer.Backends.SVG); r.resize(W,Ht); const ctx=r.getContext();
  const top=new Stave(34,24,W-44); top.addClef('treble'); top.setContext(ctx).draw();
  const bot=new Stave(34,124,W-44); bot.addClef('bass'); bot.setContext(ctx).draw();
  new StaveConnector(top,bot).setType(StaveConnector.type.BRACE).setContext(ctx).draw();
  new StaveConnector(top,bot).setType(StaveConnector.type.SINGLE_LEFT).setContext(ctx).draw();
  new StaveConnector(top,bot).setType(StaveConnector.type.SINGLE_RIGHT).setContext(ctx).draw();

  const accState={};
  function mk(items,clef,dur,restKey){ // items: [{n,role}]
    if(!items.length) return new StaveNote({clef,keys:[restKey],duration:dur+'r',align_center:dur==='w'});
    const sorted=items.map(i=>({...i,p:parseN(i.n)})).sort((a,b)=>a.p.midi-b.p.midi);
    const sn=new StaveNote({clef,keys:sorted.map(i=>vfKeyOf(i.n)),duration:dur});
    sorted.forEach((i,idx)=>{
      const k=i.p.l+i.p.o; const cur=accState[k]||'';
      if(i.p.acc!==cur){ sn.addModifier(new Accidental(i.p.acc===''?'n':i.p.acc),idx); accState[k]=i.p.acc; }
      const c=COL[i.cls]; sn.setKeyStyle(idx,{fillStyle:c,strokeStyle:c});
    });
    return sn;
  }
  let rhNotes=[],lhNotes=[];
  if(spec.pattern==='scale'){
    rhNotes=spec.rh.map(i=>mk([i],'treble','8','b/4'));
    while(rhNotes.length<8) rhNotes.push(new StaveNote({clef:'treble',keys:['b/4'],duration:'8r'}));
  } else if(spec.pattern==='arp'){
    const seq=spec.rh; const n=seq.length; let order=[];
    for(let i=0;i<n;i++)order.push(i); for(let i=n-2;i>=(n===4?0:1);i--)order.push(i);
    order=order.slice(0,8);
    order.forEach(i=>rhNotes.push(mk([seq[i]],'treble','8','b/4')));
    while(rhNotes.length<8) rhNotes.push(new StaveNote({clef:'treble',keys:['b/4'],duration:'8r'}));
  } else if(spec.rh.length){
    rhNotes=[mk(spec.rh,'treble','w','b/4')];
  } else rhNotes=[new StaveNote({clef:'treble',keys:['b/4'],duration:'wr',align_center:true})];
  lhNotes=spec.lh.length?[mk(spec.lh,'bass','w','d/3')]:[new StaveNote({clef:'bass',keys:['d/3'],duration:'wr',align_center:true})];

  const vR=new Voice({num_beats:4,beat_value:4}).setMode(Voice.Mode.SOFT).addTickables(rhNotes);
  const vL=new Voice({num_beats:4,beat_value:4}).setMode(Voice.Mode.SOFT).addTickables(lhNotes);
  let beams=[];
  if(spec.pattern==='arp'||spec.pattern==='scale'){ try{beams=Beam.generateBeams(rhNotes);}catch(e){} } // 音符を描く前に作る(フラッグを消すため)
  const fm=new Formatter(); fm.joinVoices([vR]); fm.joinVoices([vL]);
  fm.format([vR,vL],top.getNoteEndX()-top.getNoteStartX()-24);
  vR.draw(ctx,top); vL.draw(ctx,bot);
  beams.forEach(b=>b.setContext(ctx).draw());
}

/* コードカード */
function makeCard(ch,kind){
  const spec={pattern:kind==='arp'?'arp':kind==='scale'?'scale':'block',lh:[],rh:[]};
  let title=ch.sym,note='';
  const L=(names,roles)=>names.map((n,i)=>({n,role:roles[i],cls:'lh'}));
  const R=(names,roles)=>names.map((n,i)=>({n,role:roles[i],cls:roleCls(roles[i])}));
  const bass=[{n:ch.bass,role:'R',cls:'lh'}];
  switch(kind){
    case 'root': spec.lh=bass; spec.pattern='block'; break;
    case 'block': spec.lh=bass; spec.rh=R(ch.rh,ch.rr); break;
    case 'arp': spec.lh=bass; spec.rh=R(ch.rh,ch.rr); break;
    case 'smooth': spec.lh=bass; spec.rh=R(ch.smooth,ch.sr); break;
    case 'guide': spec.lh=bass; spec.rh=R(ch.guide,ch.gr); break;
    case 'lh': spec.lh=L(ch.lh,ch.lr); break;
    case 'scale': spec.lh=bass; spec.rh=R(ch.sn,ch.sr); note=ch.snote; break;
    case 'inv': spec.lh=bass; spec.rh=R(ch.rh,ch.rr); title=ch.sym+' '+ch.ilabel; note=ch.inote; break;
    case 'tension': spec.lh=bass; spec.rh=R(ch.ten.rh,ch.ten.rr); title=ch.ten.sym; note=ch.ten.note; break;
  }
  const card=document.createElement('div'); card.className='card';
  const hl={}; [...spec.lh,...spec.rh].forEach(i=>{hl[parseN(i.n).midi]={cls:i.cls,txt:i.role};});
  const names=(arr)=>arr.map(i=>lab(i.n)+(i.role?`<small>(${i.role})</small>`:'')).join(' ');
  card.innerHTML=`<div class="h"><b>${title}</b><span class="deg">${ch.deg}</span><button class="btn">▶ 鳴らす</button></div>
    <div class="staff"></div><div class="kb">${keyboard(hl)}</div>
    <div class="names">${spec.rh.length?'右手: '+names(spec.rh)+'　':''}左手: ${names(spec.lh)}</div>
    ${note?`<div class="note">${note}</div>`:''}`;
  try{renderChordStaff(card.querySelector('.staff'),spec);}catch(e){card.querySelector('.staff').innerHTML='<span class="err">譜面の描画に失敗: '+e.message+'</span>';console.error(e);}
  card.querySelector('button').onclick=()=>{
    const items=[]; spec.lh.forEach(i=>items.push({m:parseN(i.n).midi,at:0,d:kind==='arp'?4:kind==='scale'?8:2}));
    if(kind==='scale'){
      const seq=spec.rh.map(i=>parseN(i.n).midi); const ord=[...seq,...seq.slice(0,-1).reverse()];
      ord.forEach((m,k)=>items.push({m,at:k*.5,d:.5}));
    } else if(kind==='arp'){
      const seq=spec.rh.map(i=>parseN(i.n).midi); const n=seq.length; let ord=[];
      for(let i=0;i<n;i++)ord.push(i); for(let i=n-2;i>=(n===4?0:1);i--)ord.push(i);
      ord.slice(0,8).forEach((ix,k)=>items.push({m:seq[ix],at:k*.5,d:.5}));
    } else spec.rh.forEach(i=>items.push({m:parseN(i.n).midi,at:0,d:2}));
    playItems(items);
  };
  return card;
}

/* ============ イントロ実譜(小節単位) ============ */
const DURS=[[384,'w',0],[288,'h',1],[192,'h',0],[144,'q',1],[96,'q',0],[72,'8',1],[48,'8',0],[36,'16',1],[24,'16',0],[12,'32',0]];
function pickDur(pos,rem,align){
  for(const d of DURS){ const v=d[0]; if(v>rem) continue;
    if(align){const base=d[2]?v*2/3:v; if(pos%base!==0) continue;}
    return d; }
  return null;
}
function pushRests(evs,from,to){
  while(from<to){ const d=pickDur(from,to-from,true); if(!d)break; evs.push({pos:from,dur:d[0],s:d[1],dot:d[2],notes:null}); from+=d[0]; }
}
/* 本編用の休符:拍の区切りをまたがない付点なしの休符。3連符(16tick)の中の休符は3連符の16分休符 */
function pushBeatRests(evs,from,to){
  while(from<to){
    const rem=to-from;
    if(rem%24!==0&&rem%16===0&&from%16===0){ evs.push({pos:from,dur:16,s:'16',dot:0,notes:null,trip:true}); from+=16; continue; }
    const d=[[384,'w'],[192,'h'],[96,'q'],[48,'8'],[24,'16'],[12,'32']].find(([v])=>v<=rem&&from%v===0);
    if(!d) break;
    evs.push({pos:from,dur:d[0],s:d[1],dot:0,notes:null}); from+=d[0];
  }
}
function barEvents(hand,bar,src,opt){
  opt=opt||{};
  const rests=opt.beatRests?pushBeatRests:pushRests;
  const t0=bar*384,t1=t0+384;
  const by=new Map();
  (src||INTRO_NOTES).forEach(n=>{ if(n.h===hand&&n.on>=t0&&n.on<t1){ if(!by.has(n.on))by.set(n.on,[]); by.get(n.on).push(n);} });
  const ons=[...by.keys()].sort((a,b)=>a-b); const evs=[]; let cur=0;
  // 前の小節から続いている音(タイでつなぐ側)。opt.carry のときだけ
  if(opt.carry){
    const cn=(src||INTRO_NOTES).filter(n=>n.h===hand&&n.on<t0&&n.on+n.du>t0);
    if(cn.length){
      const end=Math.max(...cn.map(n=>n.on+n.du)), lim=Math.min(end-t0,ons.length?ons[0]-t0:384,384);
      const d=lim===16?[16,'16',0]:pickDur(0,lim,false);
      if(d){ evs.push({pos:0,dur:d[0],s:d[1],dot:d[2],notes:cn.map(n=>({...n,on:t0})),tick:t0,tieIn:cn.map(n=>n.p)}); cur=d[0]; }
    }
  }
  ons.forEach((on,i)=>{
    const pos=on-t0; if(pos>cur) rests(evs,cur,pos);
    const g=by.get(on); const maxd=Math.max(...g.map(n=>n.du));
    const next=i+1<ons.length?ons[i+1]-t0:384;
    const lim=Math.min(maxd,next-pos,384-pos);
    let d,trip=false;
    if(lim===16){d=[16,'16',0];trip=true;} else d=pickDur(pos,lim,false);
    const ev={pos,dur:d[0],s:d[1],dot:d[2],notes:g,trip,tick:on};
    // 最後の音が小節線をまたいで伸びているなら、またぐ音を記録(次の小節の先頭とタイでつなぐ)
    if(opt.tieOut&&i===ons.length-1&&pos+d[0]===384){ const o=g.filter(n=>n.on+n.du>t1).map(n=>n.p); if(o.length) ev.tieOut=o; }
    evs.push(ev);
    cur=pos+d[0];
  });
  if(cur<384) rests(evs,cur,384);
  return evs;
}
function buildHand(evs,hand,o){   // o.key=調号(既定 A)、o.spell=本編のつづり(songName)を使う
  o=o||{};
  const {StaveNote,Voice,Accidental,Tuplet,Dot}=VF;
  const clef=hand==='R'?'treble':'bass';
  const notes=[],tups=[]; let tgrp=[];
  evs.forEach(ev=>{
    if(ev.barline){ notes.push(new VF.BarNote()); return; }
    const dur=ev.s+(ev.dot?'d':'');
    let sn;
    if(!ev.notes){ sn=new StaveNote({clef,keys:[hand==='R'?'b/4':'d/3'],duration:dur+'r'}); }
    else{
      const ps=[...new Set(ev.notes.map(n=>n.p))].sort((a,b)=>a-b);
      const keys=ps.map(p=>{
        if(o.spell){ const m=/^([A-G])(#{1,2}|b{1,2})?(-?\d+)$/.exec(songName(p,ev.tick)); return m[1].toLowerCase()+(m[2]||'')+'/'+m[3]; }
        const nm=midiName(p);return nm[0].toLowerCase()+(nm[1]==='#'?'#':'')+'/'+(Math.floor(p/12)-1);});
      sn=new StaveNote({clef,keys,duration:dur});
      ps.forEach((p,i)=>{ const c=state.color?COL[roleOf(p,ev.tick)]:'#000'; sn.setKeyStyle(i,{fillStyle:c,strokeStyle:c}); });
    }
    if(ev.dot) Dot.buildAndAttach([sn],{all:true});
    ev.sn=sn; notes.push(sn);
    if(ev.trip){ tgrp.push(sn); if(tgrp.length===3){tups.push(new Tuplet(tgrp));tgrp=[];} } else tgrp=[];
  });
  const v=new Voice({num_beats:4,beat_value:4}).setMode(Voice.Mode.SOFT).addTickables(notes);
  Accidental.applyAccidentals([v],o.key||'A');
  return {notes,v,tups};
}
function renderBar(el,bar,opt){
  const {Renderer,Stave,StaveNote,Voice,Formatter,Accidental,Beam,Tuplet,Dot,StaveConnector}=VF;
  const src=opt.src||INTRO_NOTES, bo={carry:!!opt.ties,tieOut:!!opt.ties,beatRests:!!opt.beatRests};   // ties: 小節線をまたぐ音をタイで描く
  const key=opt.key||'A', ho={key,spell:!!opt.spell};   // key=調号、spell=本編のつづり
  const evR=barEvents('R',bar,src,bo), evL=barEvents('L',bar,src,bo);
  const nEv=Math.max(evR.filter(e=>e.notes).length,evL.filter(e=>e.notes).length,6);
  const W=Math.min(980,Math.max(480,170+nEv*34)), Ht=270;
  const r=new Renderer(el,Renderer.Backends.SVG); r.resize(W,Ht); const ctx=r.getContext();
  const top=new Stave(8,40,W-18); top.addClef('treble').addKeySignature(key); if(bar===opt.first)top.addTimeSignature('4/4');
  const bot=new Stave(8,140,W-18); bot.addClef('bass').addKeySignature(key); if(bar===opt.first)bot.addTimeSignature('4/4');
  top.setContext(ctx).draw(); bot.setContext(ctx).draw();
  new StaveConnector(top,bot).setType(StaveConnector.type.BRACE).setContext(ctx).draw();
  new StaveConnector(top,bot).setType(StaveConnector.type.SINGLE_LEFT).setContext(ctx).draw();
  new StaveConnector(top,bot).setType(StaveConnector.type.SINGLE_RIGHT).setContext(ctx).draw();

  const R=buildHand(evR,'R',ho), L=buildHand(evL,'L',ho);
  [R,L].forEach(X=>{ X.beams=[]; try{X.beams=Beam.generateBeams(X.notes);}catch(e){} }); // 音符を描く前に作る(フラッグを消すため)
  const fm=new Formatter(); fm.joinVoices([R.v]); fm.joinVoices([L.v]);
  fm.format([R.v,L.v],top.getNoteEndX()-top.getNoteStartX()-26);
  R.v.draw(ctx,top); L.v.draw(ctx,bot);
  [R,L].forEach(X=>{ X.beams.forEach(b=>b.setContext(ctx).draw()); X.tups.forEach(t=>t.setContext(ctx).draw()); });
  // 前の小節から続く音・次の小節へ続く音は、片側だけのタイ
  if(opt.ties) [evR,evL].forEach(evs=>evs.forEach(ev=>{
    if(!ev.sn||!ev.notes) return;
    const ps=[...new Set(ev.notes.map(n=>n.p))].sort((a,b)=>a-b);
    if(ev.tieIn){ const ix=ev.tieIn.map(p=>ps.indexOf(p)); new VF.StaveTie({first_note:null,last_note:ev.sn,first_indices:ix,last_indices:ix}).setContext(ctx).draw(); }
    if(ev.tieOut){ const ix=ev.tieOut.map(p=>ps.indexOf(p)); new VF.StaveTie({first_note:ev.sn,last_note:null,first_indices:ix,last_indices:ix}).setContext(ctx).draw(); }
  }));

  // コード名ラベル
  const t0=bar*384; let lastX=-99,flip=0;
  ctx.setFont('sans-serif',12,'bold');
  if(!TL.some(e=>e.start===t0)){ // 前の小節から続いているコードを薄く表示
    const f0=[...evR,...evL].filter(ev=>ev.notes).sort((a,b)=>a.pos-b.pos)[0];
    if(f0){ lastX=f0.sn.getAbsoluteX()-4; ctx.setFillStyle('#9ca3af'); ctx.fillText(chordAt(t0).sym,lastX,28); }
  }
  TL.filter(e=>e.start>=t0&&e.start<t0+384).forEach(e=>{
    const pos=e.start-t0;
    const cand=[...evR,...evL].filter(ev=>ev.notes&&ev.pos>=pos).sort((a,b)=>a.pos-b.pos)[0];
    if(!cand) return;
    const x=cand.sn.getAbsoluteX()-4;
    flip=(x-lastX<48)?(flip?0:1):0; lastX=x;
    ctx.setFillStyle('#111'); ctx.fillText(e.sym,x,28-flip*13);
  });
  fitHeight(r,W,Ht,[...evR,...evL]);   // 本編は C#1 まで下がるので、加線の多い低音が切れないように
}
/* 一番下の符頭(♯ を含む)・符幹・タイに合わせて SVG の高さを広げる(はみ出さなければ Ht のまま)。最終的な高さを返す */
function fitHeight(r,W,Ht,evs){
  let lowY=0;
  evs.forEach(ev=>{
    const sn=ev.sn; if(!sn) return;
    let ys=[]; try{ ys=sn.getYs(); }catch(e){}
    if(!ys.length) return;
    let y=Math.max(...ys);
    try{
      const s=sn.getStemExtents(); y=Math.max(y,s.topY,s.baseY);
      if((ev.tieIn||ev.tieOut)&&sn.getStemDirection()===VF.Stem.UP) y=Math.max(y,Math.max(...ys)+6);   // 符幹が上の音のタイは符頭の下に弧を描く
    }catch(e){}
    lowY=Math.max(lowY,y);
  });
  const H=Math.max(Ht,Math.ceil(lowY+15));   // ♯ は符頭の中心から約14px 下まで伸びる
  if(H>Ht) r.resize(W,H);
  return H;
}
/* コード e の上で notes ns を弾くときの鍵盤(コードトーン・テンション・スケール・実際に弾く音) */
function segKeyboard(e,ns){
  const [lo,hi]=normRange(Math.min(...ns.map(n=>n.p)),Math.max(...ns.map(n=>n.p)));
  const hl={};
  for(let m=lo;m<=hi;m++){
    const pc=m%12;
    if(e.tp.includes(pc)||e.np.includes(pc)){
      const r=e.rp[pc]; hl[m]={cls:r?roleCls(r):'ct',txt:r||''};
    }
  }
  return keyboard(hl,{range:[lo,hi],scale:e.scaleSet,played:new Set(ns.map(n=>n.p))});
}
/* 小節内のコード区間ごとに「鍵盤+弾く順」パネルを作る */
function segPanels(b){
  const t0=b*384,t1=t0+384; const wrap=document.createElement('div'); wrap.className='segs';
  TL.forEach((e,i)=>{
    const s=Math.max(e.start,t0), end=Math.min(i+1<TL.length?TL[i+1].start:1e9,t1);
    if(s>=end) return;
    const ns=INTRO_NOTES.filter(n=>n.on>=s&&n.on<end);
    if(!ns.length) return;
    const seq=(hand)=>{
      const by=new Map(); ns.filter(n=>n.h===hand).sort((a,c)=>a.on-c.on||a.p-c.p).forEach(n=>{ if(!by.has(n.on))by.set(n.on,[]); by.get(n.on).push(n); });
      return [...by.values()].map(g=>{
        const one=n=>`<span style="color:${COL[roleOf(n.p,n.on)]};font-weight:700">${lab(midiName(n.p))}</span>`;
        return g.length>1?'('+g.map(one).join(' ')+')':one(g[0]);
      }).join(' → ');
    };
    const p=document.createElement('div'); p.className='seg';
    p.innerHTML=`<div class="sh"><b>${e.sym}</b><span class="deg">${e.deg}</span><button class="btn">▶</button></div>
      <div class="sc">スケール: ${e.scaleName}</div>
      <div class="kb">${segKeyboard(e,ns)}</div>
      <div class="sq"><div><span class="tag">右手</span>${seq('R')||'—'}</div><div><span class="tag">左手</span>${seq('L')||'—'}</div></div>`;
    p.querySelector('button').onclick=()=>playItems(ns.map(n=>({m:n.p,at:(n.on-s)/96,d:n.du/96})));
    wrap.appendChild(p);
  });
  return wrap;
}
function kbLegend(){
  const lg=document.createElement('div'); lg.className='kblegend';
  lg.innerHTML=`<b>鍵盤の見方</b>:
    <span><span class="dot" style="background:var(--ct)"></span>コードトーン(R=ルート/3/5/7)</span>
    <span><span class="dot" style="background:var(--ten)"></span>テンション(9・11・13 など)</span>
    <span><span class="dot" style="background:#dbe7ff;border:1px solid #9aa3af"></span>スケール上の音</span>
    <span><span class="dot" style="background:#fff;border:2px solid #111"></span>この区間で実際に弾く音(色なし白鍵の丸=スケール外の経過音)</span>`;
  return lg;
}
function makeBarsView(b0,b1,opt){
  opt=opt||{};
  const box=document.createElement('div'); box.className='bars';
  if(opt.kb){
    box.appendChild(kbLegend());
  }
  for(let b=b0;b<=b1;b++){
    const d=document.createElement('div'); d.className='sbar';
    const chs=TL.filter(e=>e.start>=b*384&&e.start<(b+1)*384).map(e=>e.sym).join(' → ');
    d.innerHTML=`<div class="h"><b>小節${b+2}</b><button class="btn">▶</button><span>${chs}</span></div><div class="sv"></div>`;
    d.querySelector('button').onclick=()=>playBars(b,b);
    d.querySelector('.h').appendChild(ptButton('bar-'+(b+1),()=>barsSong(b,b),'🎹 練習','piano-trainer でこの小節を練習(左右の手の切り替えも可)'));
    try{ renderBar(d.querySelector('.sv'),b,{first:b0}); }catch(e){ d.querySelector('.sv').innerHTML='<span class="err">譜面の描画に失敗: '+e.message+'</span>'; console.error(e); }
    if(opt.kb) d.appendChild(segPanels(b));
    box.appendChild(d);
  }
  return box;
}

/* ============ 本編(小節10〜):実譜を1小節ずつ、右手・左手に分けて ============ */
/* 音は song-data.js の SONG_NOTES(ms.json から生成)。小節番号は楽譜の番号(小節2 = bar index 0) */
const barIx=n=>n-2;
/* [t0,t1) で鳴っている音(前の小節から続く音も含む)。hand で手をしぼる */
function songNotesIn(t0,t1,hand){ return SONG_NOTES.filter(n=>n.on<t1&&n.on+n.du>t0&&(!hand||n.h===hand)); }
/* 小節 n0〜n1 を鳴らす。前の小節から続く音は頭から鳴らす */
function playSong(n0,n1,hand){
  const t0=barIx(n0)*384,t1=barIx(n1+1)*384;
  playItems(songNotesIn(t0,t1,hand).map(n=>{ const on=Math.max(n.on,t0); return {m:n.p,at:(on-t0)/96,d:(n.on+n.du-on)/96}; }),{len:(t1-t0)/96});
}
function songSong(n0,n1){
  const t0=barIx(n0)*384,t1=barIx(n1+1)*384, toB=t=>(t-t0)/96;
  return {title:`丸サ 小節${n0}${n1>n0?'-'+n1:''}`,bpm:PT_BPM,
    notes:songNotesIn(t0,t1).map(n=>{ const on=Math.max(n.on,t0); return sNote(n.p,toB(on),(n.on+n.du-on)/96,n.h==='L'?'left':'right'); }),
    memos:chordMemos(t0,t1,toB).sort((a,b)=>a.timing.beat-b.timing.beat)};
}
/* 片手の音の並び。( )=同時に弾く和音、タイ= 前の小節から続く(弾き直さない)、〜= 次の小節へ続く */
function songSeq(t0,t1,hand){
  const by=new Map();
  songNotesIn(t0,t1,hand).sort((a,b)=>a.on-b.on||a.p-b.p).forEach(n=>{ const on=Math.max(n.on,t0); if(!by.has(on))by.set(on,[]); by.get(on).push(n); });
  return [...by.values()].map(g=>{
    const one=n=>{ const r=roleTxt(n.p,n.on); return `<span style="color:${COL[roleOf(n.p,n.on)]}">${lab(songName(n.p,n.on))}${r?`<small>(${r})</small>`:''}</span>`; };
    const s=g.length>1?'<span class="chd">('+g.map(one).join(' ')+')</span>':one(g[0]);
    return (g[0].on<t0?'<small class="tie">タイ</small>':'')+s+(g.some(n=>n.on+n.du>t1)?'〜':'');
  }).join(' → ')||'—';
}
/* 小節内のコード区間ごとに、押さえる音(右手=役割の色、左手=緑)を鍵盤で */
function songShapes(t0,t1){
  const wrap=document.createElement('div'); wrap.className='shapes';
  TL.forEach((e,i)=>{
    const s=Math.max(e.start,t0), end=Math.min(i+1<TL.length?TL[i+1].start:1e9,t1);
    if(s>=end) return;
    const ns=songNotesIn(s,end); if(!ns.length) return;
    const hl={}; ns.forEach(n=>{ const r=roleTxt(n.p,Math.max(n.on,s)); hl[n.p]={cls:n.h==='L'?'lh':roleCls(r),txt:r}; });
    const d=document.createElement('div'); d.className='shape';
    d.innerHTML=`<div class="sh"><b>${e.sym}</b><span class="deg">${e.deg||''}</span></div><div class="kb">${keyboard(hl)}</div>`;
    wrap.appendChild(d);
  });
  return wrap;
}
/* 前の小節に、片手が同じ(ちがう音が0)/ほぼ同じ(ちがう音が4つまで)ものがあれば [小節, ちがう音の数] */
function songBarSet(n,hand){ const t0=barIx(n)*384; return new Set(SONG_NOTES.filter(x=>x.h===hand&&x.on>=t0&&x.on<t0+384).map(x=>(x.on-t0)+':'+x.p+':'+x.du)); }
function songLike(n,hand){
  const cur=songBarSet(n,hand); if(!cur.size) return null; let best=null;
  SONG_BARS.filter(m=>m<n).forEach(m=>{ const o=songBarSet(m,hand); const d=[...cur].filter(x=>!o.has(x)).length+[...o].filter(x=>!cur.has(x)).length; if(!best||d<best[1]) best=[m,d]; });
  return best&&best[1]<=4?best:null;
}
function songLikeHtml(n){
  const R=songLike(n,'R'), L=songLike(n,'L'), w=x=>`小節${x[0]}と${x[1]?'ほぼ同じ':'同じ'}`;
  if(R&&L&&R[0]===L[0]&&R[1]===L[1]) return `両手とも${w(R)}`;
  return [R&&'右手は'+w(R),L&&'左手は'+w(L)].filter(Boolean).join('、');
}
function makeSongCard(sg){
  const [n0,n1]=sg.bars, t0=barIx(n0)*384, t1=barIx(n1+1)*384, one=n0===n1, like=one?songLikeHtml(n0):'';
  const card=document.createElement('div'); card.className='card song';
  card.innerHTML=`<div class="h"><span class="plays"><button class="btn" data-h="R">▶ 右手</button><button class="btn" data-h="L">▶ 左手</button><button class="btn" data-h="">▶ 両手</button></span>${like?`<span class="like">${like}</span>`:''}</div>
    <div class="staves"></div>
    ${one?`<div class="sq"><div><span class="tag">右手</span>${songSeq(t0,t1,'R')}</div><div><span class="tag">左手</span>${songSeq(t0,t1,'L')}</div></div>`:''}
    ${sg.pt?`<div class="pt">${sg.pt}</div>`:''}`;
  const sv=card.querySelector('.staves');
  for(let n=n0;n<=n1;n++){
    const d=document.createElement('div'); d.className='staff'; sv.appendChild(d);
    try{ renderBar(d,barIx(n),{src:SONG_NOTES,ties:true,first:-1,key:songKey(n).vf,spell:true,beatRests:true}); }catch(e){ d.innerHTML='<span class="err">譜面の描画に失敗: '+e.message+'</span>'; console.error(e); }
  }
  if(one) card.querySelector('.sq').after(songShapes(t0,t1));
  card.querySelectorAll('.plays button[data-h]').forEach(b=>{ b.onclick=()=>playSong(n0,n1,b.dataset.h||null); });
  card.querySelector('.plays').appendChild(ptButton(`song-${n0}${one?'':'-'+n1}`,()=>songSong(n0,n1),'🎹 練習','piano-trainer で練習(右手だけ・左手だけの切り替えも可)'));
  return card;
}

/* ============ 実譜の断片(短いフレーズ)カード ============ */
/* コード e の上で音 p(on で鳴る)が何の役割か。コードトーン/テンションなら度数、どちらでもなければ「経」 */
function roleTxt(p,on){
  const e=chordAt(on), pc=p%12;
  if(e.tp.includes(pc)||e.np.includes(pc)) return e.rp[pc]||'';
  return '経';
}
function renderFragStaff(el,rh,bar,hl){
  // フレーズが小節をまたぐときは、各小節のイベントを小節線(barline)でつなぐ
  const b0=Math.floor(Math.min(...rh.map(n=>n.on))/384), b1=Math.floor(Math.max(...rh.map(n=>n.on))/384);
  const evs=[];
  for(let b=b0;b<=b1;b++){ if(b>b0) evs.push({barline:true}); evs.push(...barEvents('R',b,rh,{carry:b>b0,tieOut:b<b1})); }
  while(evs.length&&!evs[0].notes) evs.shift();
  while(evs.length&&!evs[evs.length-1].notes) evs.pop();
  drawEvStaff(el,evs,Math.min(...rh.map(n=>n.p)),Math.max(...rh.map(n=>n.p)),true,hl);
}
/* 段階練習用:音の並び(8分音符・上行)だけの譜面。色はコード tick の上での役割 */
function renderSeqStaff(el,pitches,tick){
  drawEvStaff(el,pitches.map(p=>({s:'8',dot:0,notes:[{p}],tick})),Math.min(...pitches),Math.max(...pitches),false);
}
function drawEvStaff(el,evs,lowP,hiP,labels,hl){
  const {Renderer,Stave,Formatter,Beam}=VF;
  const nEv=evs.filter(e=>e.notes).length;
  const topY=hiP>=81?52:42, W=Math.min(760,Math.max(300,110+nEv*46+(evs.some(e=>e.barline)?50:0))), Ht=topY+(lowP<55?135:lowP<60?110:90)+(hiP>=72?40:0);
  const r=new Renderer(el,Renderer.Backends.SVG); r.resize(W+40,Ht); const ctx=r.getContext();   // 右に余白(コード名ラベルが切れないように)
  const st=new Stave(2,topY,W-8); st.addClef('treble').addKeySignature('A'); st.setContext(ctx).draw();
  const X=buildHand(evs,'R');
  let beams=[]; try{beams=Beam.generateBeams(X.notes);}catch(e){} // 音符を描く前に作る(フラッグを消すため)
  const fm=new Formatter(); fm.joinVoices([X.v]);
  fm.format([X.v],st.getNoteEndX()-st.getNoteStartX()-22);
  X.v.draw(ctx,st);
  beams.forEach(b=>b.setContext(ctx).draw()); X.tups.forEach(t=>t.setContext(ctx).draw());
  // 小節をまたぐ音をタイで結ぶ
  evs.forEach((ev,i)=>{
    if(!ev.tieOut) return;
    const nx=evs.slice(i+1).find(e=>e.notes); if(!nx||!nx.tieIn) return;
    const pa=[...new Set(ev.notes.map(n=>n.p))].sort((a,b)=>a-b), pb=[...new Set(nx.notes.map(n=>n.p))].sort((a,b)=>a-b);
    const ps=ev.tieOut.filter(p=>pb.includes(p));
    if(!ps.length) return;
    new VF.StaveTie({first_note:ev.sn,last_note:nx.sn,first_indices:ps.map(p=>pa.indexOf(p)),last_indices:ps.map(p=>pb.indexOf(p))}).setContext(ctx).draw();
  });
  const H=fitHeight(r,W+40,Ht,evs);   // 低い符頭やタイの弧が下で切れないように
  // 対応部分の背景色(hl: 音の開始tick → 色)。音符より後ろに敷くため SVG の先頭に挿入
  if(hl&&hl.size){
    const svg=el.querySelector('svg'), xs=evs.filter(e=>e.sn).map(e=>({e,x:e.sn.getAbsoluteX()}));
    for(let i=0;i<xs.length;i++){
      const col=xs[i].e.notes&&hl.get(xs[i].e.tick); if(!col) continue;
      const x=xs[i].x, l=i>0?(xs[i-1].x+x)/2:x-16, rr=i+1<xs.length?(x+xs[i+1].x)/2:x+24;
      const rc=document.createElementNS('http://www.w3.org/2000/svg','rect');
      rc.setAttribute('x',l); rc.setAttribute('y',topY-6); rc.setAttribute('width',Math.max(10,rr-l)); rc.setAttribute('height',H-topY+2);
      rc.setAttribute('rx',4); rc.setAttribute('fill',col); svg.insertBefore(rc,svg.firstChild);
    }
  }
  // コード名ラベル(最初の音の上 + 途中でコードが変わる位置)
  const first=evs.find(e=>e.notes); if(!first||!labels) return;
  ctx.setFont('sans-serif',12,'bold'); ctx.setFillStyle('#111');
  const marks=[{tick:first.tick,sym:chordAt(first.tick).sym}];
  TL.forEach(e=>{ if(e.start>first.tick){ const c=evs.find(v=>v.notes&&v.tick>=e.start); if(c&&!marks.some(m=>m.tick===c.tick)) marks.push({tick:c.tick,sym:e.sym}); } });
  marks.forEach(m=>{ const ev=evs.find(v=>v.notes&&v.tick===m.tick); ctx.fillText(m.sym,ev.sn.getAbsoluteX()-4,topY-14); });
}
/* ============ piano-trainer 連携 ============ */
/* 曲データ(JSON)は json/ に置いてあり、piano-trainer へは ?song=<JSONのURL> で渡す。
   JSON は各ページの 🎹 ボタンが持つ build() から書き出したもの(exportSongs() 参照)。 */
const PT_URL='https://takahashishuuhei.github.io/apps/piano-practice/';
const JSON_BASE='https://takahashishuuhei.github.io/apps/marusa/json/';
const PT_BPM=80;   // JSON に入れる BPM(piano-trainer 側で変更できる)
const r3=x=>Math.round(x*1000)/1000;
function ptButton(name,build,label,title){
  const b=document.createElement('button'); b.className='btn pt'; b.textContent=label||'🎹 piano-trainer で練習';
  if(title) b.title=title;
  b._name=name; b._build=build;
  b.onclick=()=>{ window.open(PT_URL+'?song='+encodeURIComponent(JSON_BASE+name+'.json'),'_blank','noopener'); };
  return b;
}
/* 開いているページにあるボタンの曲データを {ファイル名:曲} で返す(json/ への書き出し用) */
function exportSongs(){
  const out={}; document.querySelectorAll('.btn.pt').forEach(b=>{ if(b._name) out[b._name]=b._build(); }); return out;
}
const sNote=(p,beat,dur,hand)=>({pitch:p,timing:{beat:r3(beat),duration:Math.max(.05,r3(dur))},velocity:80,hand});
const memoOf=(beat,text,color,align)=>({timing:{beat:r3(beat)},text,align:align||'center',color:color||'default'});
function memoColor(ns){ const rs=ns.map(n=>roleOf(n.p,n.on)); return rs.includes('ten')?'orange':rs.includes('ct')?'blue':'default'; }
function memoText(ns){
  const g=ns.map(n=>{ const r=roleTxt(n.p,n.on); return lab(midiName(n.p))+(r?`(${r})`:''); });
  return g.length>1?'('+g.join(' ')+')':g[0];
}
/* 窓 [w0,w1) に入るコードの開始位置にコード名メモ(紫) */
function chordMemos(w0,w1,toBeat){
  const out=[{tick:w0,e:chordAt(w0)}];
  TL.forEach(e=>{ if(e.start>w0&&e.start<w1) out.push({tick:e.start,e}); });
  return out.map(x=>memoOf(toBeat(x.tick),x.e.sym+(x.e.deg?' '+x.e.deg:''),'purple','left'));
}
/* 小節 b0〜b1(0始まり)をそのまま */
function barsSong(b0,b1){
  const t0=b0*384,t1=(b1+1)*384, toB=t=>(t-t0)/96;
  const ns=INTRO_NOTES.filter(n=>n.on>=t0&&n.on<t1);
  return {title:`丸サ イントロ 小節${b0+2}${b1>b0?'-'+(b1+2):''}`,bpm:PT_BPM,
    notes:ns.map(n=>sNote(n.p,toB(n.on),n.du/96,n.h==='L'?'left':'right')),
    memos:chordMemos(t0,t1,toB).sort((a,b)=>a.timing.beat-b.timing.beat)};
}
/* フレーズ断片: ①コードトーン → ②スケール → ③フレーズ → ④前後つき実譜 をつなげた1曲 */
function buildFragSong(f,d){
  const {t0,t1,rh,lh,segs,stages}=d, LEAD=2, GAP=2, notes=[], memos=[]; let c=0;
  const head=(txt)=>memos.push(memoOf(c,txt,'green','left'));
  stages.forEach(g=>{
    const e=segs[0].e; head(`${g.no} ${g.name}(${e.sym})`);
    const s=c+LEAD, rootPc=e.tp[0], roots=lh.filter(n=>n.p%12===rootPc).map(n=>n.p);
    g.ms.forEach((m,k)=>{ notes.push(sNote(m,s+k,1,'right')); const ns=[{p:m,on:g.tick}]; memos.push(memoOf(s+k,memoText(ns),memoColor(ns))); });
    if(roots.length) notes.push(sNote(Math.min(...roots),s,g.ms.length,'left'));
    c=s+g.ms.length+GAP;
  });
  const no=(k)=>stages.length?['①','②','③','④'][k]+' ':'';
  // フレーズだけ
  head(`${no(2)}フレーズ(実譜)`); let s=c+LEAD;
  const groups=new Map(); rh.slice().sort((a,b)=>a.on-b.on).forEach(n=>{ if(!groups.has(n.on))groups.set(n.on,[]); groups.get(n.on).push(n); });
  rh.forEach(n=>notes.push(sNote(n.p,s+(n.on-t0)/96,n.du/96,'right')));
  lh.forEach(n=>{ const on=Math.max(n.on,t0), off=Math.min(n.on+n.du,t1+48); notes.push(sNote(n.p,s+(on-t0)/96,(off-on)/96,'left')); });
  groups.forEach((g,on)=>memos.push(memoOf(s+(on-t0)/96,memoText(g),memoColor(g))));
  c=s+(t1-t0)/96+GAP;
  // 前後つき(2拍前〜1拍後・両手)
  const w0=Math.max(0,t0-192), w1=Math.min(3072,t1+96);
  head(`${no(3)}前後つき(実譜・両手)`); s=c+LEAD; const toB=t=>s+(t-w0)/96;
  INTRO_NOTES.filter(n=>n.on<w1&&n.on+n.du>w0).forEach(n=>{
    const on=Math.max(n.on,w0), off=Math.min(n.on+n.du,w1+24);
    notes.push(sNote(n.p,toB(on),(off-on)/96,n.h==='L'?'left':'right'));
  });
  memos.push(...chordMemos(w0,w1,toB));
  groups.forEach((g,on)=>memos.push(memoOf(toB(on),memoText(g),memoColor(g))));
  memos.sort((a,b)=>a.timing.beat-b.timing.beat);   // 時間順(安定ソート)
  return {title:'丸サ '+f.title,bpm:PT_BPM,notes,memos};
}
/* 他のフレーズ(fid)との対応表 + 中身(折りたたみ)。対比の説明用 */
function phraseBar(f){ return Math.floor((f.a+f.b)/2/4)+2; }
function phraseRH(f){ const t0=Math.round(f.a*96), t1=Math.round(f.b*96); return INTRO_NOTES.filter(n=>n.h==='R'&&n.on>=t0&&n.on<t1); }
/* 右手を「同時に鳴る音のかたまり(スロット)」の列にする */
function slotsOf(f){
  const by=new Map(); phraseRH(f).sort((x,y)=>x.on-y.on||x.p-y.p).forEach(n=>{ if(!by.has(n.on))by.set(n.on,[]); by.get(n.on).push(n); });
  return [...by.values()].map(g=>({on:g[0].on,notes:g.map(n=>({p:n.p,pc:n.p%12}))}));
}
/* 音の並びを位置合わせ(Needleman-Wunsch)。同じ音=+3、一部共通=+1、別の音への置きかわり=-1、片方にだけある=-1.5 */
function alignSlots(A,B){
  const sc=(x,y)=>{ const sa=new Set(x.notes.map(n=>n.pc)), sb=new Set(y.notes.map(n=>n.pc)); const i=[...sa].filter(v=>sb.has(v)).length;
    return i===sa.size&&i===sb.size?3:i>0?(sa.size>1&&sb.size>1?2.5:1):-1; };   // 和音どうしは優先してそろえる
  const n=A.length,m=B.length, G=-1.5, D=Array.from({length:n+1},()=>Array(m+1).fill(0));
  for(let i=1;i<=n;i++) D[i][0]=i*G; for(let j=1;j<=m;j++) D[0][j]=j*G;
  for(let i=1;i<=n;i++) for(let j=1;j<=m;j++) D[i][j]=Math.max(D[i-1][j-1]+sc(A[i-1],B[j-1]),D[i-1][j]+G,D[i][j-1]+G);
  const out=[]; let i=n,j=m;
  while(i>0||j>0){
    if(i>0&&j>0&&D[i][j]===D[i-1][j-1]+sc(A[i-1],B[j-1])){ out.push([A[i-1],B[j-1]]); i--; j--; }
    else if(i>0&&D[i][j]===D[i-1][j]+G){ out.push([A[i-1],null]); i--; }
    else { out.push([null,B[j-1]]); j--; }
  }
  return out.reverse();
}
/* 対応する音の背景色。{mine: このフレーズ用, other: 比べる先用} それぞれ 音の開始tick → 色 */
const HL_SAME='rgba(74,222,128,.30)', HL_DIFF='rgba(250,204,21,.38)';
const HL_GROUPS=['rgba(74,222,128,.32)','rgba(96,165,250,.32)','rgba(244,114,182,.30)','rgba(251,146,60,.32)','rgba(167,139,250,.32)'];
function cmpMarks(f,rf,spec){
  const A=slotsOf(f), B=slotsOf(rf), mine=new Map(), other=new Map();
  if(spec.groups){
    // 対応を手で指定(並びが逆向きなど、位置合わせでは出ない場合)。同じ色どうしが対応
    spec.groups.forEach((g,k)=>{ const col=HL_GROUPS[k%HL_GROUPS.length];
      g.a.forEach(b=>mine.set(Math.round(b*96),col)); g.b.forEach(b=>other.set(Math.round(b*96),col)); });
  }else{
    alignSlots(A,B).forEach(([a,b])=>{
      if(!a||!b) return;
      const same=a.notes.length===b.notes.length&&a.notes.every(n=>b.notes.some(o=>o.pc===n.pc));
      mine.set(a.on,same?HL_SAME:HL_DIFF); other.set(b.on,same?HL_SAME:HL_DIFF);
    });
  }
  return {mine,other};
}
/* 実譜(右手)で、このコード(TL の sym のリスト)の区間に使われている音を鍵盤で見せる */
function makeUsageBlock(syms){
  const e=TL.find(x=>x.sym===syms[0]);
  const ns=INTRO_NOTES.filter(n=>n.h==='R'&&syms.includes(chordAt(n.on).sym));
  const outs=new Map(); ns.forEach(n=>{ if(!e.scaleSet.has(n.p%12)) outs.set(n.p%12,(outs.get(n.p%12)||0)+1); });
  const NM=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  const outTxt=[...outs.entries()].map(([pc,c])=>`<b>${lab(NM[pc])}</b>×${c}`).join('・');
  const div=document.createElement('div'); div.className='card usage';
  div.innerHTML=`<div class="h"><b>実譜で使われている音</b><span class="deg">${syms.join('・')}</span></div>
    <div class="kb">${segKeyboard(e,ns)}</div>
    <div class="names">右手 ${ns.length} 音のうち、スケール外は <b>${[...outs.values()].reduce((a,b)=>a+b,0)}</b> 音${outs.size?`(${outTxt})`:'(ぜんぶスケール内)'}</div>`;
  return div;
}
/* 1フレーズ分の「見出し + 譜面(背景色つき) + 音の並び」 */
function makePhraseView(f,hl,title){
  const t0=Math.round(f.a*96), rh=phraseRH(f);
  const by=new Map(); rh.slice().sort((x,y)=>x.on-y.on||x.p-y.p).forEach(n=>{ if(!by.has(n.on))by.set(n.on,[]); by.get(n.on).push(n); });
  const one=n=>{ const r=roleTxt(n.p,n.on); return `<span style="color:${COL[roleOf(n.p,n.on)]}">${lab(midiName(n.p))}${r?`<small>(${r})</small>`:''}</span>`; };
  const seq=[...by.values()].map(g=>g.length>1?'<span class="chd">('+g.map(one).join(' ')+')</span>':one(g[0])).join(' → ');
  const box=document.createElement('div'); box.className='pview';
  box.innerHTML=`<div class="pvt">${title}</div><div class="staff"></div><div class="fseq">${seq}</div>`;
  const el=box.querySelector('.staff');
  try{ renderFragStaff(el,rh,Math.floor(t0/384),hl); }catch(e){ el.innerHTML='<span class="err">譜面の描画に失敗: '+e.message+'</span>'; console.error(e); }
  return box;
}
/* 他のフレーズとの比較(トグル)。このフレーズと比べる先の両方の譜面に、対応する音の背景色を付ける */
function makeRefDetails(f,rf,cm,spec){
  const t0=Math.round(rf.a*96), t1=Math.round(rf.b*96);
  const rh=phraseRH(rf), lh=INTRO_NOTES.filter(n=>n.h==='L'&&n.on<t1&&n.on+n.du>t0);
  const d=document.createElement('details'); d.className='ref';
  const sid='ph'+String(rf.fid).padStart(2,'0');
  d.innerHTML=`<summary>他のフレーズと比べる:小節${phraseBar(rf)}「${rf.title.split(':')[0]}」</summary>
    <div class="refbody"><div class="hlg">${spec.groups?`<span class="sw" style="background:${HL_GROUPS[0]}"></span><span class="sw" style="background:${HL_GROUPS[1]}"></span><span class="sw" style="background:${HL_GROUPS[2]}"></span><span class="sw" style="background:${HL_GROUPS[3]}"></span>同じ色どうしが対応(同じ高さの音を逆の順にたどっている)`:'<span class="sw same"></span>同じ音 <span class="sw diff"></span>ちがう音(置きかわり)<small>対応する音の背景に色が付きます</small>'}</div>
    <div class="pvs"></div>
    <div class="refpt">${rf.pt}</div>
    <div class="refbtn"><button class="btn sm">▶ 比べる先を聴く</button> <a href="#${sid}" class="reflink">比べる先のステップへ</a></div></div>`;
  const pvs=d.querySelector('.pvs');
  pvs.appendChild(makePhraseView(f,cm.mine,`このフレーズ(小節${phraseBar(f)})`));
  pvs.appendChild(makePhraseView(rf,cm.other,`比べる先(小節${phraseBar(rf)})`));
  d.querySelector('button').onclick=()=>playItems([...rh,...lh].map(n=>{
    const on=Math.max(n.on,t0), off=n.h==='R'?n.on+n.du:Math.min(n.on+n.du,t1+48);
    return {m:n.p,at:(on-t0)/96,d:Math.max(.1,(off-on)/96)};
  }));
  return d;
}
function makeFragCard(f,opt){
  opt=opt||{};
  const t0=Math.round(f.a*96), t1=Math.round(f.b*96), bar=Math.floor(t0/384);
  const rh=INTRO_NOTES.filter(n=>n.h==='R'&&n.on>=t0&&n.on<t1);
  const lh=INTRO_NOTES.filter(n=>n.h==='L'&&n.on<t1&&n.on+n.du>t0).sort((a,b)=>a.on-b.on);
  const by=new Map(); rh.slice().sort((x,y)=>x.on-y.on||x.p-y.p).forEach(n=>{ if(!by.has(n.on))by.set(n.on,[]); by.get(n.on).push(n); });
  const one=n=>{ const r=roleTxt(n.p,n.on); return `<span style="color:${COL[roleOf(n.p,n.on)]}">${lab(midiName(n.p))}${r?`<small>(${r})</small>`:''}</span>`; };
  const seq=[...by.values()].map(g=>g.length>1?'<span class="chd">('+g.map(one).join(' ')+')</span>':one(g[0])).join(' → ');
  const segs=[];
  TL.forEach((e,i)=>{
    const s=Math.max(e.start,t0), end=Math.min(i+1<TL.length?TL[i+1].start:1e9,t1);
    if(s>=end) return;
    const sn=rh.filter(n=>n.on>=s&&n.on<end);
    if(sn.length) segs.push({e,sn});
  });
  // 段階練習: ① コードトーン(+このフレーズで使うテンション) → ② スケール → ③ フレーズ。音域はフレーズの最低音〜最高音
  const stages=[];
  const tail=segs.slice(1).reduce((a,x)=>a+x.sn.length,0);   // 次のコードに入ってしまった音(着地の1音など)
  if(segs[0].e.scaleSet&&tail<=1){
    const e=segs[0].e, ps=segs[0].sn.map(n=>n.p), lo=Math.min(...ps), hi=Math.max(...ps), tick=segs[0].sn[0].on;
    const used=new Set(ps.map(p=>p%12)), ct=[], sc=[];
    for(let m=lo;m<=hi;m++){
      const pc=m%12;
      if(e.tp.includes(pc)||(e.np.includes(pc)&&used.has(pc))) ct.push(m);
      if(e.scaleSet.has(pc)) sc.push(m);
    }
    const names=a=>a.map(m=>one({p:m,on:tick})).join(' ');
    stages.push({no:'①',name:'コードトーン',sub:'この音域のコードトーン(+このフレーズで使うテンション)',ms:ct,html:names(ct),tick});
    stages.push({no:'②',name:'スケール',sub:`この音域の ${e.scaleName.replace(/\(.*$/,'')}`,ms:sc,html:names(sc),tick});
  }
  const stageHtml=stages.map((g,i)=>`<div class="stg"><div class="stl"><span class="fno">${g.no}</span><b>${g.name}</b><small>${g.sub}</small><button class="btn sm" data-i="${i}">▶</button></div><div class="staff st${i}"></div><div class="fseq">${g.html}</div></div>`).join('');
  const card=document.createElement('div'); card.className='card frag';
  card.innerHTML=`<div class="h">${opt.step?'':`<b>${f.title}</b>`}<span class="plays"><button class="btn main-play" title="前後の和音つき(練習する音だけ大きく)→ 休符 → 練習する部分だけ">▶ 前後つき→単独</button><button class="btn solo-play">▶ 単独だけ</button></span></div>
    <div class="fsub">小節${Math.floor((t0+t1)/2/384)+2}(拍${f.a}〜${f.b})・${segs.map(x=>x.e.sym+' '+x.e.deg).join(' → ')}</div>
    ${stageHtml}
    ${stages.length?'<div class="stl" style="margin-top:8px"><span class="fno">③</span><b>フレーズ(実譜)</b></div>':''}
    <div class="staff"></div>
    <div class="fseq">${seq}</div>
    ${segs.map(x=>`<div class="fp"><div class="sc">${x.e.sym} のスケール: ${x.e.scaleName}</div><div class="kb">${segKeyboard(x.e,x.sn)}</div></div>`).join('')}
    <div class="lhline">左手(実譜・音名のみ): ${[...new Set(lh.map(n=>lab(midiName(n.p))))].join(' → ')||'—'}</div>
    <div class="pt">${f.pt}</div><div class="refs"></div>`;
  const staffEls=card.querySelectorAll('.staff');
  const refSpec=(f.refs||[])[0], refPh=refSpec&&PHRASES.find(p=>p.fid===refSpec.id), cm=refPh?cmpMarks(f,refPh,refSpec):null;
  try{ renderFragStaff(staffEls[staffEls.length-1],rh,bar); }catch(e){ staffEls[staffEls.length-1].innerHTML='<span class="err">譜面の描画に失敗: '+e.message+'</span>'; console.error(e); }
  stages.forEach((g,i)=>{
    try{ renderSeqStaff(card.querySelector('.st'+i),g.ms,g.tick); }catch(e){ card.querySelector('.st'+i).innerHTML='<span class="err">譜面の描画に失敗: '+e.message+'</span>'; console.error(e); }
    card.querySelector(`.stg button[data-i="${i}"]`).onclick=()=>playItems(g.ms.map((m,k)=>({m,at:k*.5,d:.5})));
  });
  const soloItems=()=>[...rh,...lh].map(n=>{
    const on=Math.max(n.on,t0), off=n.h==='R'?n.on+n.du:Math.min(n.on+n.du,t1+48);
    return {m:n.p,at:(on-t0)/96,d:Math.max(.1,(off-on)/96)};
  });
  card.querySelector('.solo-play').onclick=()=>playItems(soloItems());
  card.querySelector('.plays').appendChild(ptButton('frag-'+String(f.fid).padStart(2,'0'),()=>buildFragSong(f,{t0,t1,rh,lh,segs,stages}),'🎹 練習','piano-trainer で ①コードトーン→②スケール→③フレーズ→④前後つき を続けて練習(MIDI鍵盤対応)'));
  // 前後(2拍前〜1拍後)を両手で鳴らす(練習する右手の音だけ大きく)→ 2拍の休符 → 練習する部分だけ
  card.querySelector('.main-play').onclick=()=>{
    const w0=Math.max(0,t0-192), w1=Math.min(3072,t1+96);
    const ctxItems=INTRO_NOTES.filter(n=>n.on<w1&&n.on+n.du>w0).map(n=>{
      const on=Math.max(n.on,w0), off=Math.min(n.on+n.du,w1+24), target=n.h==='R'&&n.on>=t0&&n.on<t1;
      return {m:n.p,at:(on-w0)/96,d:Math.max(.1,(off-on)/96),v:target?1:.4};
    });
    const gap=(w1-w0)/96+2;
    playItems([...ctxItems,...soloItems().map(i=>({...i,at:i.at+gap}))],{base:.14});
  };
  if(refPh) card.querySelector('.refs').appendChild(makeRefDetails(f,refPh,cm,refSpec));
  return card;
}
/* イントロ全体(右手)を、コードの区間ごとに 1拍〜1小節ほどのフレーズに切ったもの(曲の進行順)。
   a,b=拍(0始まり)。title=フレーズの形、pt=成り立ちの解説。 */
const PHRASES = [
 {a:0,b:1.75,title:'3rd を半音下で飾る:(経・3・5・7)→ 3 → 経 → 3 → 5 → 9',
  pt:'頭に D△7 の和音(ファ#・ラ・ド#=3・5・7 に、半音下のファ(灰色)を足した4和音)。そのあと 3rd のファ#を、半音下のファ(灰色)でかすめて、ラ(5th)→ミ(9th)と上がる。'},
 {a:1.75,b:3.75,title:'C#7(♭9,♭13):和音 → R → ♭7 → 経 → ♭7 → ♭13',
  pt:'ファ・ラ・シ・レ(3・♭13・♭7・♭9)の和音を先取りで入れてから、ド#(R)→シ(♭7)。シをド(灰色)で上から飾って(シ→ド→シ)、ラ(♭13)へ。'},
 {a:3.75,b:5.75,title:'F#m9:9+11 の和音 → 駆け上がり 9 → ♭3 → 5 → ♭7 → 9 → 11',
  pt:'ソ#+シ(9+11)の和音のあと、ソ#から ラ・ド#・ミ(♭3・5・♭7)と上がり、ソ#(9th)・シ(11th)で止まる。F#m9 のアルペジオに、頭のソ#(9th)を足した形。最初の4音は32分音符。'},
 {a:5.75,b:8,title:'A13sus:13 → ♭7 → R(+経)→ R → ♭7 → 11 → 5',
  pt:'シ・レ・ファ#・ソ(9・11・13・♭7)の和音から、ファ#(13th)・ソ(♭7)・ラ(R)と上がり、ラの隣のラ#(灰色)をぶつけてから、ラ→ソへ戻る。最後のレ・ミ(11・5)が次の D△9 への橋渡し。3rd(ド#)は弾かない。'},
 {a:8,b:9.75,refs:[{id:1}],title:'半音下から入る:(7・9・3)→ 経 → 3 → 5 → 7 → 9',
  pt:'ド#・ミ・ファ#(7・9・3)の和音のあと、ファ(灰色)から ファ#・ラ・ド#・ミ(3・5・7・9)と上がる。小節2の「ファ#を半音下で飾る」の続きの形。ファ・ファ#・ラは三連符。'},
 {a:9.75,b:11,title:'G#m7:上3音の和音から降りる',
  pt:'シ・レ#・ファ#(♭3・5・♭7)の和音から、ミ(♭13)→ド#(11)→シ(♭3)と降りる。'},
 {a:11,b:12,title:'C#7:和音 → ♭7 → ♭13 → 11',
  pt:'ド(灰色)+ミ(#9)の和音のあと、シ(♭7)・ラ(♭13)・ファ#(11th)と降りる。ドだけスケール外。'},
 {a:12,b:13.75,title:'F#m7:和音と単音のかけ合い',
  pt:'ミ+ソ#(♭7+9th)の和音 → ラ → ラ+レ#(♭3+13th)の和音 → ミ → ド#。レ#(13th)は F#ドリアンの特徴音。'},
 {a:13.75,b:16,title:'A9sus4:和音 → 13 → 5 → (♭7+経)→ 9 → R → 13',
  pt:'ソ・シ・レ・ミ(♭7・9・11・5)の和音のあと、ファ#(13)→ミ(5)→ソ+ド(♭7+灰色)の和音→シ(9)→ラ(R)→ファ#(13)。3rdのド#は弾かない。'},
 {a:16,b:17.75,refs:[{id:5}],title:'テンションで始まりテンションで終わる:(9・3・5・7)→ 9 → 3 → 5 → 7 → 9',
  pt:'ミ・ファ#・ラ・ド#の和音のあと、ミ(9th)から 3rd・5th・7th と上がって、ミ(9th)で終わる。小節4の「半音下から入る」のファを、ミ(9th)に替えた形。'},
 {a:17.75,b:19.75,title:'C#7(♭9,♭13):ファ・ラ・シ を保って上の音だけ動かす',
  pt:'ファ・ラ・シ(3・♭13・♭7)は同じ指のまま、一番上だけレ(♭9)→ド#(R)に動く。そのあと ファ+ラ#(灰色)→シ→ラ。'},
 {a:19.75,b:22,refs:[{id:3,groups:[
   {a:[21.5],b:[4.5]},            // ソ#(低): 小節7では最後、小節3では最初
   {a:[21.25],b:[4.625]},         // ラ(♭3)
   {a:[20.75],b:[4.75]},          // ド#(5th)
   {a:[20.5],b:[4.875,5]}         // ミ+ソ#(♭7+9): 小節7は和音、小節3は ミ→ソ# と順に
 ]}],title:'F#m9:和音 → 降りてくる (♭7+9) → 5 → 11 → ♭3 → 9 → ♭3',
  pt:'ラ・ド#・シ(♭3・5・11)の和音のあと、ミ+ソ#(♭7+9)から ド#・シ・ラ・ソ#と降りて、ソ#(9th)から、もう一度ラ(♭3)へ。小節3の駆け上がりの逆向き。'},
 {a:22,b:24,title:'A13sus4:13 → ♭7 → 9 → 11 →(♭7+9+13)の和音 → 5 → 11 → 5',
  pt:'ファ#(13)→ソ(♭7)→シ(9)→レ(11)を16分音符で切れ目なくつなぎ、ソ・シ・ファ#(♭7・9・13)の和音をはさんで、ミ・レ・ミ(5・11・5)。3rdのド#は弾かず、テンションとミクソリディアンの音だけで作る。次の小節の D△9 につなぐ。'},
 {a:24,b:25.75,title:'コードトーンだけ:7 → R → 3 → 5 → 7 →(R+3+9)',
  pt:'ぜんぶコードトーン。ド#(7th)から、ルート・3rd・5th・7th と1音ずつ上がり、最後に レ+ファ#+ミ(R+3+9)の和音を先取りで入れる。'},
 {a:25.75,b:27,refs:[{id:6}],title:'G#m7:上3音の和音 → ♭13 → ♭7 → 経',
  pt:'小節4と似た形。頭の和音はシ・レ・ファ#で、小節4の シ・レ#・ファ# の レ#(5th)が半音下のレ(灰色)に替わっている。そこから ミ(♭13)→ファ#(♭7)→ラ(灰色)と、今度は上へ向かう。'},
 {a:27,b:28,title:'C#7:3rd+♭13 の和音 → #9 → ♭9 → 11',
  pt:'ファ(3rd)+ラ(♭13)の和音から、ミ(#9)・レ(♭9)と半音ずつ降りて、低いファ#(11th)へ。'},
 {a:28,b:30,title:'平行下降:A/F# → G#/F → G/E',
  pt:'スケールもコードトーンの番号も関係なく、<b>同じ形の和音を半音ずつ平行移動</b>しているだけ。ミ・ラ・ド#→レ#・ソ#・ド→レ・ソ・シ。左手も F#→F→E。'}
];
PHRASES.forEach((f,k)=>{ f.fid=k+1; });   // JSON のファイル名用の通し番号

/* ============ 練習ステップ定義 ============ */
const STEPS = [
 {id:'s1',title:'左手でルートだけ',goal:'「今のコード」を左手の1音で言えるようにする',
  think:['D=Ⅳ、C#=Ⅲ、F#=Ⅵ、A=Ⅰ(A major基準)。曲の「家」は F#m。','動き:D→C#(半音下)→F#(4度上)→A(短3度上)。'],
  cards:{kind:'root',list:CARDS_A}},
 {id:'s2',title:'4和音を全音符で(ブロックコード)',goal:'4音を押さえて、コードの種類を区別する',
  think:['7th は D△7=C#(ルートの半音下)、A7=G(全音下)。','D△7=明るい / C#7=不安定 / F#m7=切ない / A7=次へ行きたい。耳で比べる。','G#m7(3拍目に出てくる)もここで押さえる。'],
  cards:{kind:'block',list:[...CARDS_A,'G7']}},
 {id:'inv1',title:'転回形を弾く(各コード×4つの形)',goal:'同じコードを4通りの形で押さえる',
  think:['転回形=同じ4音の並べ替え。コード名は変わらない。','手の形と「ルート・3rd・5th・7th の位置」を結びつける。次の「近い形でつなぐ」で使う。'],
  note:'青=コードトーン、濃い青=ルート、緑=左手のルート。',
  groups:['D7','C7','F7','A7','G7'].map(invGroup)},
 {id:'s3',title:'単純なアルペジオ',goal:'コードトーンを順に鳴らす=アルペジオ',
  think:['速そうなフレーズの多くは、コードトーンを順に弾いているだけ。','3小節目の上昇(ソ#・ラ・ド#・ミ・ソ#・シ)は F#m9 のアルペジオ。'],
  cards:{kind:'arp',list:[...CARDS_A,'G7']}},
 {id:'s4',title:'近い形でつなぐ(ボイスリーディング)',goal:'動く音だけ動かす',
  think:['C#7→F#m7:C# は動かず、E#→E、G#→F#、B→A。','F#m7→A7:F#→G の1音だけ。','A7→D△7:G(♭7)→F#(3rd)。「7thが3rdに解決する」が一番大事。'],
  cards:{kind:'smooth',list:CARDS_A}},
 {id:'s5',title:'ガイドトーン(3rdと7th)だけ',goal:'コードの「顔」の2音を意識する',
  think:['3rd=長調か短調か、7th=7thの種類。この2音で性格が決まる。'],
  cards:{kind:'guide',list:CARDS_A}},
 {id:'s6',title:'左手の形(実際の弾き方)',goal:'実際の左手を「ルート+7th」として理解する',
  think:['F#m7 の F#2+E3、A7 の A2+G3 は「ルート+♭7th」。','左手がルート+7th、右手が3rd(とテンション)を足してコードが完成。'],
  cards:{kind:'lh',list:['D7','C7','F7','A7','G7']}},
 {id:'s7',title:'テンションを1つずつ足す',goal:'テンション=おしゃれな響きの正体',
  think:['<b>右手は「ルートの上に重ねた別のコード」</b>と見ると覚えやすい:D=F#m7、C#=Bm7♭5、F#=A△7、A=G△7、G#=B。どれも 3rd か ♭7th から3度ずつ積んだ形で、9・11・13 が自然に入る。','右手の <b>F#m7 → Bm7♭5 → A△7 → G△7</b> が、左手のルート D → C# → F# → A の上で、それぞれ D△9 → C#7(♭9,♭13) → F#m9 → A7sus4(9,13) になる。','テンション=9th(ルートの2音上)・11th(4音上)・13th(6音上)。','C#7(♭9,♭13) は、ドミナントが F#m に解決する前の「ひねり」。','A7sus4(9,13) は 3rd(ド#)を弾かないので宙に浮く。'],
  cards:{kind:'tension',list:['D7','C7','F7','A7','G7']}},
 {id:'s10',title:'全体を組み立てる(2〜9小節)',goal:'コード名・度数・役割を意識して通して弾く',
  do:['左手だけ→右手だけ(2小節ごと)→両手。最後は「今のコード名」を心の中で言いながら(♩=60から)。'],
  think:['A ブロック(2-3, 6-7)=丸サ進行そのもの。B ブロック(4-5, 8-9)=間に G#m7 を挟んだ変形。6〜8小節は2〜4小節の繰り返し+メロが1オクターブ上。','9小節目は A/F#→G#/F→G/E と、コード全体が半音ずつ下がる平行移動(ベースも F#→F→E)。'],
  bars:[0,7]},
];

/* フレーズごとに1ステップ(小節の若い順)。s10(全体)の直前に差し込む */
{
  const phSteps=PHRASES.map(f=>{
    const t0=Math.round(f.a*96), t1=Math.round(f.b*96);
    const chs=TL.filter((e,i)=>e.start<t1&&(i+1<TL.length?TL[i+1].start:1e9)>t0).map(e=>e.sym).join(' → ');
    return {id:'ph'+String(f.fid).padStart(2,'0'),title:`小節${Math.floor((t0+t1)/2/384)+2}・${chs}`,goal:f.title,phrase:f};
  });
  STEPS.splice(STEPS.findIndex(s=>s.id==='s10'),0,...phSteps);
}

/* ============ スケール編 ============ */
/* ---- スケール定義(ルートからの半音数)。表はここから計算する ---- */
const SCALE_DEFS=[
 {n:'イオニアン',semi:[0,2,4,5,7,9,11],hl:[],pt:'メジャースケールそのもの'},
 {n:'ドリアン',semi:[0,2,3,5,7,9,10],hl:[5],pt:'m3 のマイナー。M6 が特徴'},
 {n:'フリジアン',semi:[0,1,3,5,7,8,10],hl:[1],pt:'m3 のマイナー。m2 が特徴'},
 {n:'リディアン',semi:[0,2,4,6,7,9,11],hl:[3],pt:'M3 のメジャー。#4 が特徴'},
 {n:'ミクソリディアン',semi:[0,2,4,5,7,9,10],hl:[6],pt:'M3 のドミナント。m7 が特徴'},
 {n:'エオリアン',semi:[0,2,3,5,7,8,10],hl:[5],pt:'ナチュラルマイナー。m6 が特徴'},
 {n:'ロクリアン',semi:[0,1,3,5,6,8,10],hl:[1,4],pt:'m3 で 5th が ♭5。m2・♭5'},
 {n:'ミクソ♭9♭13',semi:[0,1,4,5,7,8,10],hl:[1,5],pt:'M3 のドミナントに m2・m6 をつけた形(短調へ解決するドミナント用)',extra:true}
];
const IVN=(deg,semi)=>deg===0?'R':({1:{1:'m2',2:'M2'},2:{3:'m3',4:'M3'},3:{5:'P4',6:'#4'},4:{6:'♭5',7:'P5'},5:{8:'m6',9:'M6'},6:{10:'m7',11:'M7'}})[deg][semi];
const SEMI_NAME={0:'R',1:'m2',2:'M2',3:'m3',4:'M3',5:'P4',6:'♭5',7:'P5',8:'m6',9:'M6',10:'m7',11:'M7'};
const CHORD_TYPES=[
 {name:'△7',ex:'C△7',req:[4,7,11]},
 {name:'7',ex:'C7',req:[4,7,10]},
 {name:'m7',ex:'Cm7',req:[3,7,10]},
 {name:'m7♭5',ex:'Cm7♭5',req:[3,6,10]},
 {name:'7sus4',ex:'C7sus4',req:[5,7,10]}
];
const ivTxt=a=>a.map(x=>SEMI_NAME[x]).join('・');
const cands=req=>SCALE_DEFS.filter(sc=>req.every(r=>sc.semi.includes(r)));
const scName=sc=>sc.n;
function scaleChartHtml(){
  const head=['R','9th','3rd','11th','5th','13th','7th'], ct=[0,2,4,6];
  const rows=SCALE_DEFS.map(sc=>`<tr class="${sc.extra?'ref':''}"><th>${scName(sc)}</th>${sc.semi.map((x,i)=>`<td class="${ct.includes(i)?'ctc':''}${sc.hl.includes(i)?' key':''}">${IVN(i,x)}</td>`).join('')}<td class="pt">${CHORD_TYPES.filter(t=>t.req.every(r=>sc.semi.includes(r))).map(t=>`<b>${t.name}</b>(${ivTxt(t.req)})`).join('<br>')}</td></tr>`).join('');
  return `<div style="overflow-x:auto"><table class="rule scl"><tr><th>スケール</th><th>1度</th><th>2度</th><th>3度</th><th>4度</th><th>5度</th><th>6度</th><th>7度</th><th>このスケールを候補にするコード<br><small>(コードが必ず含む音)</small></th></tr>
  <tr class="sub"><th>コード上の呼び方</th>${head.map((h,i)=>`<th class="${ct.includes(i)?'ctc':''}">${h}</th>`).join('')}<th></th></tr>${rows}</table></div>
  <p class="small">M=長(メジャー)、m=短(マイナー)、P=完全、♭=半音下、#=半音上。<span class="ctcs">青い列</span>はコードトーン(R・3rd・5th・7th)、<span class="keys">橙の音</span>はそのスケールの特徴音。</p>`;
}
function chordCandHtml(){
  const rows=CHORD_TYPES.map(t=>`<tr><td><b>${t.name}</b>(${t.ex})</td><td>${ivTxt(t.req)}</td><td>${cands(t.req).map(scName).join('、')}</td></tr>`).join('');
  return `<div style="overflow-x:auto"><table class="rule"><tr><th>コードの種類</th><th>必ず含む音(ルートから)</th><th>候補になるスケール</th></tr>${rows}</table></div>`;
}
/* コード名にテンションが付いているとき、候補がどう絞られるか */
const SONG_CHORDS=[
 {c:'D△9',t:'△7',extra:[2],ex:'9th = M2'},
 {c:'F#m9',t:'m7',extra:[2],ex:'9th = M2'},
 {c:'A13sus4',t:'7sus4',extra:[2,9],ex:'9th = M2、13th = M6'},
 {c:'C#7(♭9・♭13)',t:'7',extra:[1,8],ex:'♭9 = m2、♭13 = m6'},
 {c:'G#m7',t:'m7',extra:[],ex:'(なし)'}
];
function narrowHtml(){
  const rows=SONG_CHORDS.map(x=>{ const ty=CHORD_TYPES.find(t=>t.name===x.t), c0=cands(ty.req), c1=c0.filter(sc=>x.extra.every(e=>sc.semi.includes(e))), gone=c0.filter(sc=>!c1.includes(sc));
    return `<tr><td><b>${x.c}</b></td><td>${x.t}:${ivTxt(ty.req)}</td><td>${c0.map(sc=>sc.n).join('・')}</td><td>${x.ex}${gone.length?`<br><small>→ ${gone.map(sc=>sc.n).join('・')} は ${x.extra.map(e=>SEMI_NAME[e]).join('・')} を含まないので消える</small>`:''}</td><td><b>${c1.map(scName).join('、')}</b></td></tr>`; }).join('');
  return `<div style="overflow-x:auto"><table class="rule"><tr><th>この曲のコード</th><th>種類から出る候補</th><th>候補</th><th>コード名のテンション</th><th>残る候補</th></tr>${rows}</table></div>`;
}
/* 避ける音: コードトーンの半音上にあるスケールの音(ドミナントの ♭9・♭13 は例外) */
function avoidHtml(){
  const rows=[];
  ['△7','m7','7','7sus4'].forEach(tn=>{ const ty=CHORD_TYPES.find(t=>t.name===tn), ct=[0,...ty.req];
    cands(ty.req).forEach((sc,i,arr)=>{
      const av=sc.semi.filter(x=>!ct.includes(x)&&ct.includes(x-1)&&!(tn==='7'&&sc.extra&&(x===1||x===8)));
      rows.push(`<tr>${i===0?`<td rowspan="${arr.length}"><b>${tn}</b></td>`:''}<td>${scName(sc)}</td><td>${av.length?av.map(x=>`<b>${SEMI_NAME[x]}</b>(${SEMI_NAME[x-1]}の半音上)`).join('、'):'なし'}</td></tr>`); }); });
  return `<div style="overflow-x:auto"><table class="rule"><tr><th>コード</th><th>候補スケール</th><th>避ける音</th></tr>${rows.join('')}</table></div>`;
}
/* 各コードのスケール比較図: コードごとの鍵盤を縦に並べ、どの音が入れ替わるかを見る */
const CMP_ROWS=[
 {syms:['D△7','D△9'],label:'D△7・D△9',scale:'D リディアン'},
 {syms:['C#7(♭9,♭13)','C#7'],label:'C#7',scale:'C# ミクソ♭9♭13'},
 {syms:['F#m9','F#m7'],label:'F#m7・F#m9',scale:'F# ドリアン'},
 {syms:['A13sus4','A9sus4'],label:'A13sus4・A9sus4',scale:'A ミクソリディアン'},
 {syms:['G#m7'],label:'G#m7',scale:'G# エオリアン'}
];
function compareChartHtml(){
  const LO=60, HI=83, KEY=new Set([9,11,1,2,4,6,8]);   // C4〜B5 / A メジャー(A B C# D E F# G#)
  const rowHtml=(label,sub,svg)=>`<div class="cmprow"><div class="cmplabel"><b>${label}</b>${sub?`<br><small>${sub}</small>`:''}</div><div class="kb">${svg}</div></div>`;
  const rows=CMP_ROWS.map(r=>{
    const e=TL.find(x=>x.sym===r.syms[0]);
    const pcs=new Set(INTRO_NOTES.filter(n=>n.h==='R'&&r.syms.includes(chordAt(n.on).sym)).map(n=>n.p%12));
    const hl={}, played=new Set();
    for(let m=LO;m<=HI;m++){ const pc=m%12;
      if(e.tp.includes(pc)||e.np.includes(pc)){ const t=e.rp[pc]; hl[m]={cls:t?roleCls(t):'ct',txt:t||''}; }
      if(pcs.has(pc)) played.add(m); }
    return rowHtml(r.label,r.scale,keyboard(hl,{range:[LO,HI],scale:e.scaleSet,played}));
  }).join('');
  return `<div class="expl">${rowHtml('A メジャーの音','(キー)',keyboard({},{range:[LO,HI],scale:KEY}))}${rows}
    <div class="cmpleg"><span class="sw c-ct"></span>コードトーン <span class="sw c-ten"></span>テンション <span class="sw c-sc"></span>スケール上の音(キーの行では A メジャーの音) <span class="pl"></span>実譜で使っている音(色なしの白鍵に丸=スケール外の音)</div></div>`;
}
const SCALE_STEPS=[
 {id:'sx0',title:'スケールとコードの関係',goal:'スケール = コードトーン4音 + テンション3音',
  html:`<div class="expl">
  <p>スケールは<b>7音</b>で、コードのルートから数えて 1・2・3・4・5・6・7度の音が並びます。そのうち 1・3・5・7度がコードトーン、残りの 2・4・6度がテンションです。</p>
  <div style="overflow-x:auto"><table class="rule"><tr><th>スケール上の度数</th><td>1度</td><td>2度</td><td>3度</td><td>4度</td><td>5度</td><td>6度</td><td>7度</td></tr>
  <tr><th>コード上の呼び方</th><td>R(ルート)</td><td><b>9th</b></td><td>3rd</td><td><b>11th</b></td><td>5th</td><td><b>13th</b></td><td>7th</td></tr>
  <tr><th>種類</th><td>コードトーン</td><td>テンション</td><td>コードトーン</td><td>テンション</td><td>コードトーン</td><td>テンション</td><td>コードトーン</td></tr></table></div>
  <p>2度・4度・6度を 9th・11th・13th と呼ぶのは、コードトーン(1・3・5・7)の上にもう1オクターブ積んで数えるためです(2+7=9、4+7=11、6+7=13)。半音上下した形もあります(♭9・#9・#11・♭13)。</p>
  <ul><li>コードが決まれば、1・3・5・7度の4音は決まっています。<b>スケールを選ぶ = 残り3音(9th・11th・13th)をどんな音にするかを選ぶ</b>ことです。</li>
  <li>「このコードで使えるスケール」とは、<b>そのコードの4音を含み、残り3音がそのコードに合っている7音</b>のことです。</li></ul></div>`},
 {id:'sx0a',title:'各スケールの構成音(ルートからの音程)',goal:'各スケールの違いを、ルートからの音程で見る',
  html:`<div class="expl"><p>各スケールが、ルートからどんな音程の音でできているかの一覧です(どのルートでも同じ)。</p>${scaleChartHtml()}</div>`},
 {id:'sx0b',title:'コードの音から候補を絞る',goal:'コードが含む音を、すべて含むスケールが候補',
  html:`<div class="expl">
  <p><b>コードトーンをすべて含むスケールだけが候補</b>です。たとえば <b>Cm7</b> は ルート・m3・P5・m7 の4音でできているので、前ステップの一覧で m3 と m7 を両方含むスケールを探すと、<b>ドリアン・フリジアン・エオリアン</b>の3つが残ります(イオニアンやミクソリディアンは M3 なので除外、ロクリアンは ♭5 なので除外)。</p>
  ${chordCandHtml()}
  <h4>コード名にテンションが付いているとき</h4>
  <p>コード名の 9・11・13(♭9・♭13 など)も、スケールに含まれていなければなりません。種類で出た候補を、さらに絞れます。</p>
  ${narrowHtml()}
  <p>候補が1つに絞れたコードはそれで決まり。複数残ったコードは、次のステップの「決め手」で選びます。</p></div>`},
 {id:'sx0c',title:'候補が複数残ったときの決め手',goal:'避ける音・キーの音・次のコード',
  html:`<div class="expl">
  <h4>① 避ける音(アヴォイドノート)が少ないほうを選ぶ</h4>
  <p>コードトーンの<b>半音上</b>にあるスケールの音は、そのコードトーンと半音でぶつかるので、長く伸ばすと濁ります(短い経過音なら使えます)。コードの種類ごとに、候補スケールの避ける音を計算すると次のとおりです。</p>
  ${avoidHtml()}
  <p>ドミナント7の ♭9(m2)・♭13(m6)は、避ける音ではなく緊張を作る定番のテンションとして使います。</p>
  <h4>② キーの音だけでできているほうを選ぶ</h4>
  <p>曲のキー(A メジャー)の7音は <b>A B C# D E F# G#</b>。この音だけでできている候補は、キーから外れない自然な選択です。</p>
  <h4>③ ドミナント7は、次のコード(解決先)のキーの音で選ぶ</h4>
  <ul><li><b>長調へ解決</b>(A7 → D△7):解決先 D メジャーの音 D E F# G A B C# を A から並べる → A B C# D E F# G = ミクソリディアン。</li>
  <li><b>短調へ解決</b>(C#7 → F#m7):解決先 F# マイナーの音(F# G# A B C# D E#)を C# から並べる → C# D E# F# G# A B = ミクソ♭9♭13。</li></ul>
  <h4>④ 実譜で実際に使っている音を確かめる</h4>
  <p>候補のうち、実譜の音がより多く入っているほうが、そのスケールの可能性が高くなります。</p></div>`},
 {id:'sx1',title:'D△7・D△9(Ⅳ)→ Dリディアン',goal:'キーの音をそのまま D から並べる',
  think:['<b>候補</b>:△7(M3・P5・M7)を含むスケールは イオニアン・リディアン。D△9 の 9th(M2)はどちらにもある。','<b>イオニアンだと…</b>:P4(ソ)が M3(ファ#)の半音上で、避ける音になる。リディアンなら #4(ソ#)なので避ける音がない。キーの音(A メジャー)とも一致 → <b>リディアン</b>。','<b>実譜の外れ音</b>:ファ(F)だけ(小節2・4)。3rd(ファ#)の半音下から入る接近音。'],
  cards:{kind:'scale',list:[SCALE_CARDS[0]]},usage:['D△7','D△9']},
 {id:'sx2',title:'C#7(Ⅲ7)→ C# ミクソ♭9♭13',goal:'解決先が短調のドミナントは、♭9・♭13 でひねる',
  think:['<b>候補</b>:7(M3・P5・m7)を含むのは ミクソリディアン・ミクソ♭9♭13。','<b>ミクソリディアンだと…</b>:コード名の ♭9(レ)・♭13(ラ)が入っていない(M2・M6 になる)ので消える。→ <b>ミクソ♭9♭13</b>。解決先が F#m7(短調)で、F# の音から並べた形とも一致。','<b>実譜の外れ音</b>:ミ(E=#9)・ド(C)・ラ#(A#)。ミはドミナントの定番の飾り(#9)、ドとラ#は接近音。'],
  cards:{kind:'scale',list:[SCALE_CARDS[1]]},usage:['C#7(♭9,♭13)','C#7']},
 {id:'sx3',title:'F#m7・F#m9(Ⅵm)→ F#ドリアン',goal:'レ#(13th)を使うのがこの曲の色',
  think:['<b>候補</b>:m7(m3・P5・m7)を含むのは ドリアン・フリジアン・エオリアン。F#m9 の 9th(M2)で、m2 のフリジアンが消える。','<b>エオリアンだと…</b>:m6(レ)が P5(ド#)の半音上で、避ける音になる。実譜はレ#(M6)を使っている → <b>ドリアン</b>。','<b>実譜の外れ音</b>:なし。スケール内の音だけでできている。'],
  cards:{kind:'scale',list:[SCALE_CARDS[2]]},usage:['F#m9','F#m7']},
 {id:'sx4',title:'A13sus4・A9sus4(Ⅰ7)→ Aミクソリディアン',goal:'3rd を弾かないと、11th が使える',
  think:['<b>候補</b>:7sus4(P4・P5・m7)+ 9th(M2)・13th(M6)を含むのは ドリアン・ミクソリディアン。','<b>違いは 3rd だけ</b>(ドリアン=m3、ミクソリディアン=M3)。sus4 は 3rd を弾かないので、コードからは決まらない。','<b>決め手</b>:A は D△7 へ向かうドミナント。D メジャーの音を A から並べた形 → <b>ミクソリディアン</b>(ドリアンだと m3=ドが入ってしまう)。実譜の右手もド#を弾いていない。','<b>実譜の外れ音</b>:ラ#(A#)とド(C)。ラの隣と、ソ(♭7)と一緒に鳴る接近音。'],
  cards:{kind:'scale',list:[SCALE_CARDS[3]]},usage:['A13sus4','A9sus4']},
 {id:'sx5',title:'G#m7(Ⅶm7)→ G#エオリアン',goal:'短調への ii–V は、♭13(ミ)を含むスケール',
  think:['<b>候補</b>:m7(m3・P5・m7)を含むのは ドリアン・フリジアン・エオリアン。','<b>ドリアンだと…</b>:6度が M6(ミ#)。実譜はミ(m6)を使っているので合わない。<b>フリジアンだと…</b>:m2(ラ)がルートの半音上で避ける音が増える。→ <b>エオリアン</b>(B メジャーの音)。','<b>実譜の外れ音</b>:レ(♭5)とラ(♭9)。ロクリアン寄りの音が一瞬混じる。エオリアンの m6(ミ)は避ける音だが、短く通る。'],
  cards:{kind:'scale',list:[SCALE_CARDS[4]]},usage:['G#m7']},
 {id:'sx6',title:'各コードのスケールの比較',goal:'コードが変わると、どの音が入れ替わるか',
  html:compareChartHtml()}
];
STEPS.splice(STEPS.findIndex(s=>s.id==='s7')+1,0,...SCALE_STEPS);

/* ============ 本編(小節10〜) ============ */
/* 小節ごとのポイント(特徴のある小節だけ)。goal=見出しの下の一言、pt=ポイント */
const SONG_PT={
 10:{goal:'右手は和音の刻み、左手はオクターブ → 3rd へ上がる',
  pt:'右手は同じ和音を「付点8分+16分休符」で2回。C#7(♭9) は シ・レ・ミ#(=ファ)。4拍目ウラで F#m7 を先取りして、次の小節へタイ。左手は C# → ミ# → 上のミ# と上がり、F#+ミ を先取り。'},
 11:{goal:'タイでのばしたあと、G△7/A の和音を2回',
  pt:'頭は前の小節からのタイ(弾き直さない)。右手は2拍目の16分休符のあとに ラ・ド#。3拍目から G△7(ソ・シ・レ・ファ#)を A の上で2回。左手は F#・ミ を行き来して、低いミ → A へ。'},
 13:{goal:'ベースが E に下りて A/E',
  pt:'頭は前の小節からのタイ。右手は2拍目の16分休符のあとに ラ・ド#、3拍目から A の和音(ラ・ド#・ミ)を2回。左手は F#・ミ・ド# と動いて、3拍目から E のオクターブ。最後の D# で、次の小節の D へ半音でつなぐ。'},
 14:{goal:'後半は E の上の和音から A△7 を先取り',
  pt:'3拍目からは右手 ラ・レ・ファ#、左手は E のオクターブ(楽譜のコード名は Bm7 → B♭7)。4拍目ウラで A△7(ソ#・シ・ド#・ミ)を先取りして、次の小節へタイ。'},
 15:{goal:'C#7 は上の音だけ半音下がる',
  pt:'3拍目の C#7 は、右手 シ・レ・ファ# → シ・レ・ミ#(=ファ)と、いちばん上の音だけが半音下がる。'},
 19:{goal:'G△7/A → A7(9,13) は1音だけ動く',
  pt:'3拍目の G△7/A から4拍目の A7(9,13) へは、右手の レ → ド# の1音だけが動く(ソ・シ・レ・ファ# → ソ・シ・ド#・ファ#)。'},
 26:{goal:'左手のベースラインの形をつかむ',
  pt:'1小節まるごと D△7。左手は ルート → 上のルート → 5th(ラ)… と同じ形を回すベースライン。27〜29小節も左手は同じリズムで、ルートだけ C# → F# → A と変わる。右手は16分のシンコペーションで和音を刻む。'},
 31:{goal:'G#m7 → C#7(♭9) は上の2音が半音下がる',
  pt:'前半は前の小節からの A△7 をのばすだけ。3拍目の G#m7(シ・レ#・ファ#)から4拍目の C#7(♭9)(シ・レ・ミ#)へ、上の2音が半音ずつ下がる。'},
 32:{goal:'D△7 を2拍のばしてから、16分で動く',
  pt:'D△7 は2分音符でのばす。3拍目からの D/E → E7(♭9) は、右手の真ん中の音が レ → ド# と動くだけ。4拍目ウラで A△7 を先取り(左手は A+ソ#)。'},
 33:{goal:'左手が高い音まで受け持つ',
  pt:'左手が高め:ソ# と シ も左手(ヘ音記号の上のほう)。3拍目の C#7(#9,♭13) は右手 レ・ミ#・ラ の2分音符、左手 ド#+シ。'},
 34:{goal:'右手だけの3連符のフレーズ',
  pt:'右手だけのフレーズ(16分音符の3連符)。ミ・ミ#・ラ・シ と上がって、ミ・レ・ド#・レ・ド#・シ… とまわりながら降りてくる。左手は C# のオクターブを1拍目と4拍目に置くだけ。まずはテンポ50で、3連符のかたまりごとに。'},
 35:{goal:'後半は付点8分ずつ和音が動く',
  pt:'2拍目は休み。3拍目から G#m7♭5 → C#7(♭9) → F#m7 と、和音が付点8分ずつ動く。左手は ソ#+ファ# → ド#+ド# → ファ#+ミ。'},
 36:{goal:'G△7/A → A7(9,13) を16分2つずつ',
  pt:'後半は G△7/A → A7(9,13) を16分2つずつ。小節19と同じく、右手は レ → ド# の1音だけが動く。'},
 38:{goal:'ベースも右手も半音ずつ下がる',
  pt:'ベースが F# → F → E と半音ずつ下がる(F#m7 → F7(9) → Em7)。右手も ラ・ド#・ミ・ソ# → ラ・ド・ミ♭・ソ → ソ・シ・レ・ファ# と、ほとんどの音が半音ずつ下がる(和音は16分ウラから)。'},
 41:{goal:'4拍目はベースが ミ#(=ファ)に',
  pt:'4拍目は C#7(♭9)/E#:左手が ミ#(=ファ)のオクターブに下がり、右手は上に ソ# を足す。'},
 42:{goal:'半音ずつ下がって転調へ',
  pt:'小節38と同じく F#m7 → F7(9) → Em7 と半音ずつ下がり、最後は G△7/A。次の小節から B♭ の調(♭2つ)に転調する。'},
 43:{goal:'転調:ここから B♭ の調(♭2つ)',
  pt:'これまでの D△7 → C#7 → F#m7 が、半音上の E♭△7 → D7 → Gm7 になる。右手の E♭△7 は ソ・シ♭・レ・ファ、D7(♭9) は ラ・ド・ミ♭・ファ#。'},
 44:{goal:'A♭△7/B♭ = G△7/A の半音上',
  pt:'後半の A♭△7/B♭ は、これまでの G△7/A を半音上げた形(ラ♭・ド・ミ♭・ソ を B♭ の上で)。'},
 46:{goal:'ベースが G → G♭ → F と下がる',
  pt:'ベースが G → G♭ → F と半音ずつ下がる(小節38の F#m7 → F7 → Em7 と同じ考え方)。右手の G♭m7 は シ♭♭・レ♭・ファ♭(=ラ・ド#・ミ)。'},
 49:{goal:'Am7♭5 → D7(♭9) は外側の音が動く',
  pt:'3拍目の Am7♭5 は左手 A、右手 ソ・ド・ミ♭・ソ。4拍目の D7(♭9) で、右手の下のソ → ラ、上のソ → ファ# と外側の音が動く。'},
 50:{goal:'小節46と同じくベースが半音ずつ下がる',
  pt:'小節46と同じくベースが G → G♭ → F と下がる。今度は G♭7(シ♭・レ♭・ファ♭)。'},
 58:{goal:'最後は両手そろって半音ずつ下がる',
  pt:'最後は Gm7 → G♭m7 → Fm7 と、両手そろって半音ずつ下がって終わる。'}
};
/* 2小節ずつ組にして「1小節目 → 2小節目 → 2小節を通す」。小節34(右手だけの3連符)は1小節だけ */
const SONG_GROUPS=[];
for(let n=10;n<=33;n+=2) SONG_GROUPS.push([n,n+1]);
SONG_GROUPS.push([34,34]);
for(let n=35;n<=57;n+=2) SONG_GROUPS.push([n,n+1]);
const songId=(n0,n1)=>'m'+n0+(n1>n0?'-'+n1:'');
const SONG_UNITS=[];
SONG_GROUPS.forEach(([a,b])=>{
  SONG_UNITS.push({bars:[a,a],...(SONG_PT[a]||{})});
  if(b>a) SONG_UNITS.push({bars:[b,b],...(SONG_PT[b]||{})},{bars:[a,b],goal:'右手だけ → 左手だけ → 両手 で通す'});
});
STEPS.push(...SONG_UNITS.map(u=>{
  const [n0,n1]=u.bars, t0=barIx(n0)*384, t1=barIx(n1+1)*384;
  const chs=TL.filter((e,i)=>e.start<t1&&(i+1<TL.length?TL[i+1].start:1e9)>t0).map(e=>e.sym).join(' → ');
  return {id:songId(n0,n1),title:n0===n1?`小節${n0}・${chs}`:`小節${n0}〜${n1}を通す`,goal:u.goal||'',song:u};
}));
/* 本編のページ(8小節前後ずつ) */
const SONG_PAGES=[[10,17],[18,25],[26,34],[35,42],[43,50],[51,58]].map(([a,b],i)=>({
  file:`p${4+i}-song.html`,title:`${5+i}. 本編(小節${a}〜${b})`,
  desc:a===43?'B♭ の調に転調。1小節ずつ右手・左手・両手 → 2小節を通す。':'1小節ずつ右手・左手・両手 → 2小節を通す。',
  ids:SONG_UNITS.filter(u=>u.bars[0]>=a&&u.bars[0]<=b).map(u=>songId(...u.bars))}));


/* ============ ページ構成 ============ */
const PAGES = [
  {file:'index.html',   title:'はじめに',          desc:'コード進行の地図と、全体の進め方。',ids:[]},
  {file:'p1-chords.html',title:'1. コード編',      desc:'ルート → 4和音 → 転回形 → アルペジオ → つなぎ方 → ガイドトーン → 左手 → テンション。',ids:['s1','s2','inv1','s3','s4','s5','s6','s7']},
  {file:'p1b-scale.html',title:'2. スケール編',desc:'コードの種類から使えるスケールを選ぶ原則と、この曲のコードごとのスケール。',ids:['sx0','sx0a','sx0b','sx0c','sx1','sx2','sx3','sx4','sx5','sx6']},
  {file:'p2-phrase.html',title:'3. フレーズ編(小節2〜5)',desc:'イントロを1〜2拍〜1小節のフレーズに切って、1つずつ「コードトーン → スケール → 実譜」で練習する。',ids:['ph01','ph02','ph03','ph04','ph05','ph06','ph07','ph08','ph09']},
  {file:'p3-score.html', title:'4. フレーズ編(小節6〜9)',desc:'続きのフレーズ(小節6〜9)と、最後に2〜9小節を通す。',ids:['ph10','ph11','ph12','ph13','ph14','ph15','ph16','ph17','s10']},
  ...SONG_PAGES,
  {file:'read.html',title:'読譜ドリル',desc:'五線の音 → 加線 → 調号 → 和音 → 本編のフレーズ を、画面の鍵盤をタップして読む練習(スマホ向け)。',ids:[],drill:true}
];
const PAGE = PAGES.find(p=>p.file===(document.body.dataset.page||'index.html'))||PAGES[0];
function renderTabs(){
  const el=document.getElementById('tabs'); if(!el) return;
  el.innerHTML=PAGES.map(p=>`<a class="tab${p===PAGE?' cur':''}" href="${p.file}">${p.title}</a>`).join('');
}
function renderPager(){
  const el=document.getElementById('pager'); if(!el) return;
  const i=PAGES.indexOf(PAGE), prev=PAGES[i-1], next=PAGES[i+1];
  el.innerHTML=(prev?`<a class="pg" href="${prev.file}">← ${prev.title}</a>`:'<span></span>')+(next?`<a class="pg" href="${next.file}">${next.title} →</a>`:'<span></span>');
}
function renderToc(){
  const el=document.getElementById('toc'); if(!el) return;
  const prog=loadProg();
  el.innerHTML=PAGES.filter(p=>p.ids.length||p.drill).map(p=>`<section class="panel toc"><h2><a href="${p.file}">${p.title}</a></h2><p class="small" style="margin:0">${p.desc}</p>${p.ids.length?`<ol>${
    p.ids.map(id=>{ const k=STEPS.findIndex(s=>s.id===id); return `<li value="${k+1}"><a href="${p.file}#${id}">${STEPS[k].title}</a>${prog[id]?' <span class="okmark">✓</span>':''}</li>`; }).join('')}</ol>`:''}</section>`).join('');
}

/* ============ 描画 ============ */
const LS_KEY='marusa-progress-v1';
function loadProg(){try{return JSON.parse(localStorage.getItem(LS_KEY)||'{}');}catch(e){return {};}}
function saveProg(p){try{localStorage.setItem(LS_KEY,JSON.stringify(p));}catch(e){}}
function renderStrip(){
  const B=[
    [['D△7','Ⅳ△7',2],['C#7(♭9,♭13)','Ⅲ7',2]],
    [['F#m9','Ⅵm9',2],['A13sus4','Ⅰ7',2]],
    [['D△9','Ⅳ△9',2],['G#m7','Ⅶm7',1],['C#7','Ⅲ7',1]],
    [['F#m7','Ⅵm7',2],['A9sus4','Ⅰ7',2]]
  ];
  const last=[['A/F#','',0.5],['G#/F','',0.5],['G/E','',1],['(休)','',2]];
  const all=[...B,B[0],B[1],B[2],last];
  document.getElementById('strip').innerHTML=all.map((ch,i)=>`<div class="bar ${i>=4&&i<7?'rep':''}"><div class="no">小節${i+2}${i===7?'(平行下降)':''}</div><div class="chs">${ch.map(c=>`<div class="c" style="--w:${c[2]}"><b>${c[0]}</b><i>${c[1]}</i></div>`).join('')}</div></div>`).join('');
}
function renderSteps(){
  const prog=loadProg(); const host=document.getElementById('steps'); if(!host){updateProg();return;} host.innerHTML='';
  if(PAGE.intro){ const c=document.createElement('div'); c.className='callout'; c.style.marginBottom='12px'; c.innerHTML=PAGE.intro; host.appendChild(c); }
  if(PAGE.ids.some(id=>/^(ph|sx[1-5])/.test(id))) host.appendChild(kbLegend());
  STEPS.forEach((s,i)=>{
    if(!PAGE.ids.includes(s.id)) return;
    const sec=document.createElement('section'); sec.className='step'+(prog[s.id]?' done':'')+(prog['_c_'+s.id]?' closed':''); sec.id=s.id;
    const cols=(s.do||s.think)?`<div class="cols"${s.do&&s.think?'':' style="grid-template-columns:1fr"'}>
        ${s.do?`<div><h3><span class="tag">弾く</span></h3><ul>${s.do.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:''}
        ${s.think?`<div>${s.do?'<h3><span class="tag th">考える</span></h3>':''}<ul>${s.think.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:''}
      </div>`:'';
    sec.innerHTML=`<header><div class="num">${i+1}</div><div><h2>${s.title}</h2><div class="goal">${s.goal}</div></div>
      <label class="chk" onclick="event.stopPropagation()"><input type="checkbox" ${prog[s.id]?'checked':''}> できた</label></header>
      <div class="body">${cols}<div class="vis"></div></div>`;
    const vis=sec.querySelector('.vis');
    if(s.note){ const c=document.createElement('div'); c.className='callout'; c.innerHTML=s.note; vis.appendChild(c); }
    if(s.html){ const h=document.createElement('div'); h.innerHTML=s.html; vis.appendChild(h); }
    if(s.cards){ const g=document.createElement('div'); g.className='cards'; s.cards.list.forEach(k=>g.appendChild(makeCard(typeof k==='string'?CH[k]:k,s.cards.kind))); vis.appendChild(g); }
    if(s.groups){ s.groups.forEach(g=>{
      const dt=document.createElement('details'); dt.className='grp'; dt.open=true;
      dt.innerHTML=`<summary>${g.title}</summary><p class="small" style="margin:4px 0 0">${g.desc}</p>`;
      const cg=document.createElement('div'); cg.className='cards'; g.list.forEach(o=>cg.appendChild(makeCard(o,g.kind))); dt.appendChild(cg); vis.appendChild(dt);
    }); }
    if(s.usage){ vis.appendChild(makeUsageBlock(s.usage)); }
    if(s.phrase){ vis.appendChild(makeFragCard(s.phrase,{step:true})); }
    if(s.bars){ vis.appendChild(makeBarsView(s.bars[0],s.bars[1],{kb:s.kb})); }
    if(s.song){ vis.appendChild(makeSongCard(s.song)); }
    sec.querySelector('header').onclick=()=>{ sec.classList.toggle('closed'); const p=loadProg(); p['_c_'+s.id]=sec.classList.contains('closed'); saveProg(p); };
    sec.querySelector('input').onchange=(e)=>{ const p=loadProg(); p[s.id]=e.target.checked; saveProg(p); sec.classList.toggle('done',e.target.checked); updateProg(); };
    host.appendChild(sec);
  });
  updateProg();
}
function updateProg(){
  const p=loadProg(); const n=STEPS.filter(s=>p[s.id]).length;
  document.getElementById('prog').textContent=`進捗 ${n} / ${STEPS.length}`;
  renderToc();
}

/* ============ 起動 ============ */
const $=id=>document.getElementById(id);
$('tg-jp').checked=state.jp; $('tg-col').checked=state.color; $('tg-bpm').value=String(state.bpm);
$('tg-jp').onchange=e=>{state.jp=e.target.checked;saveSettings();renderSteps();};
$('tg-col').onchange=e=>{state.color=e.target.checked;saveSettings();renderSteps();};
$('tg-bpm').onchange=e=>{state.bpm=+e.target.value;saveSettings();};
$('btn-stop').onclick=stopAll;
if($('tg-loop')){ $('tg-loop').checked=state.loop; $('tg-loop').onchange=e=>{state.loop=e.target.checked;saveSettings();}; }
if($('tg-vol')){
  const tv=$('tg-vol'); tv.min=VOL_MIN; tv.max=VOL_MAX; tv.value=String(state.vol||0);
  tv.oninput=e=>setVolume(+e.target.value);
  // 指を離したら、何も鳴っていなければ確認用にドミソを短く鳴らす
  tv.onchange=()=>{ const a=audio(); if(a.currentTime>=PLAY_END&&!(LOOP&&state.loop)) playItems([60,64,67].map(m=>({m,at:0,d:.6})),{once:true}); };
}
if($('btn-all')){ $('btn-all').onclick=()=>playBars(0,7);
  const pb=ptButton('intro-all',()=>barsSong(0,7),'🎹 piano-trainer で全体を練習','イントロ2〜9小節を piano-trainer に読み込む'); pb.style.marginLeft='8px'; $('btn-all').after(pb); }
if($('strip')) renderStrip();
renderTabs(); renderPager();
renderSteps();
