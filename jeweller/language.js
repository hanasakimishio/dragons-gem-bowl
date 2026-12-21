// SPDX-License-Identifier: GPL-3.0-only
// Keys identify UI text. Saved colours, cut indices and user-chosen names never change.
export const languages = {
  zh: {
    lang:'zh-Hans', language:'切换语言', title:'恶龙的宝石碗', description:'拨一拨满碗白钻，听听钻石的声音，再调一碗自己的颜色。',
    help:'玩法与署名', close:'关闭', stir:'单指拨动钻石，双指缩放或平移', views:'观察角度',
    side:'侧看，10 度', top:'俯看，42 度', tilt:'俯视角度', degrees:n=>n+' 度',
    sound:'钻石碰撞声', soundSource:'小石子录音与混音', night:'切到夜晚', day:'切到白天', blend:'调配宝石',
    book:'调合手帖', closeTray:'收起手帖', vessel:'选择碗', next:name=>'换成'+name,
    current:(name,next)=>'当前是'+name+'。'+next, bowls:['龙翼','冰晶','冰川','冰裂纹','星菱'],
    undo:'撤销', random:'随机调配', colors:'配色', beam:'光线', journal:'配方本',
    palette:'钻石配色', resize:'原始大小', resetSize:'恢复到原始大小 100%', size:'大小',
    count:n=>n+' 颗钻石', parts:'颜色比例', edit:'选择颜色和切工', custom:'自选', paint:'自选颜色', cut:'切工',
    editSlot:(i,name)=>'第 '+i+' 色，'+name+'，选择颜色和切工', weight:(i,name)=>'第 '+i+' 色，'+name+'的比例',
    shades:['无色','樱粉','浅藤','冰蓝','月白','暮蓝','薄荷','青梨','蜜糖','杏橙','玫瑰','红藤'],
    cuts:['混合','圆形','阶梯'], sources:['窗光','阳光','聚光灯'], power:'亮度', angle:'方位', elevation:'仰角',
    sweep:'转动光源', stop:'停在这里', find:'寻找火彩', findHint:'找下一个能看见火彩的角度', reset:'重置',
    searching:'寻找中…', again:'下一束', keep:'用这个角度', moreLight:'调亮一点试试', windowOnly:'只有窗光',
    noGlint:'换个仰角，或轻轻拨一下钻石试试。', placeholder:'给这套配色起个名字', recipe:'配方名', save:'保存',
    presets:{white:'白钻',hoard:'恶龙私藏',moon:'樱花与月光',candy:'星屑糖'}, favorite:'心头好',
    empty:'调出喜欢的颜色，就把它记在这里吧。', remove:'删除配方', removed:'已删除，可以点撤销找回。', saved:'已记在这个浏览器的配方本里。',
    storageError:'浏览器没能保存，还可以继续调配。', loading:'正在往碗里装钻石…', restoring:'正在恢复画面…',
    fileError:'请按 README 的说明启动本地 HTTP 服务，再来玩吧。', loadError:'没能加载宝石碗，请检查网络后刷新。',
    webglError:'请用支持 WebGL 2 的浏览器重新打开。', source:'源代码', credits:'素材与许可', warranty:'不提供担保',
    intro:'单指或鼠标拨动钻石，听听快慢有什么不同。双指张开放大，捏合缩小，一起移动就能看别处。',
    guide:'拖动菱形滑块换角度，点两端的小碗回到全景。点下方的研钵，挑碗、调色、换切工，再去「光线」里找火彩。',
    remember:'把喜欢的配色存进「配方本」。配方只保存在当前浏览器，清除网站数据后会消失。'
  },
  ja: {
    lang:'ja', language:'言語を選ぶ', title:'竜のダイヤボウル', description:'ボウルいっぱいのダイヤを指でかき混ぜて、色も光も自分好みに。',
    help:'遊び方とクレジット', close:'閉じる', stir:'指1本でダイヤをかき混ぜ、2本で拡大・縮小や移動', views:'見る角度',
    side:'横から見る、10度', top:'上から見る、42度', tilt:'見下ろす角度', degrees:n=>n+' 度',
    sound:'ダイヤが触れ合う音', soundSource:'小石の録音とミックス', night:'夜にする', day:'昼にする', blend:'ダイヤを調合する',
    book:'調合の手帖', closeTray:'調合の手帖を閉じる', vessel:'器を選ぶ', next:name=>name+'に替える',
    current:(name,next)=>'今の器は'+name+'。'+next, bowls:['竜の翼','氷晶','氷河','氷裂紋','星菱'],
    undo:'ひとつ戻す', random:'おまかせで調合', colors:'配色', beam:'灯り', journal:'調合帳',
    palette:'ダイヤの配色', resize:'原寸に戻す', resetSize:'大きさを原寸の100%に戻す', size:'大きさ',
    count:n=>'ダイヤ '+n+' 粒', parts:'色の割合', edit:'色とカットを選ぶ', custom:'調色', paint:'色を作る', cut:'カット',
    editSlot:(i,name)=>i+'色目、'+name+'の色とカットを選ぶ', weight:(i,name)=>i+'色目、'+name+'の割合',
    shades:['無色','桜色','薄藤','氷色','月白','宵藍','薄荷','若梨','蜜色','杏色','薔薇','紅藤'],
    cuts:['ミックス','ラウンド','ステップ'], sources:['窓の光','直射光','スポット'], power:'明るさ', angle:'方位', elevation:'仰角',
    sweep:'光を回す', stop:'ここで止める', find:'輝きを探す', findHint:'次にダイヤがきらめく角度を探す', reset:'戻す',
    searching:'探し中…', again:'次の輝き', keep:'ここに決定', moreLight:'明るさを上げてね', windowOnly:'窓の光だけ',
    noGlint:'仰角を変えるか、ダイヤを少し動かしてみてね。', placeholder:'この配色に名前をつける', recipe:'調合の名前', save:'記す',
    presets:{white:'ホワイトダイヤ',hoard:'竜のとっておき',moon:'桜と月明かり',candy:'星屑糖'}, favorite:'お気に入り',
    empty:'好きな配色ができたら、ここに記しておこう。', remove:'調合帳から削除', removed:'削除しました。「ひとつ戻す」で元に戻せます。', saved:'このブラウザの調合帳に記しました。',
    storageError:'保存できませんでした。このまま調合は続けられます。', loading:'ダイヤを並べています…', restoring:'描画を再開しています…',
    fileError:'ローカルで遊ぶには、README に従って HTTP サーバーを起動してください。', loadError:'読み込みに失敗しました。接続を確認して、もう一度お試しください。',
    webglError:'WebGL 2 に対応したブラウザで、ページを再読み込みしてください。', source:'ソースコード', credits:'素材とライセンス', warranty:'無保証',
    intro:'指1本かマウスでダイヤをかき混ぜて、音の違いを楽しんでください。指2本を広げると拡大、つまむと縮小。2本一緒に動かすと見たい場所に移れます。',
    guide:'菱形のつまみで角度を変え、両端の器のどちらかを押すと全体が見えます。下の乳鉢で器や色、カットを選び、「灯り」で輝きを探してみましょう。',
    remember:'お気に入りの配色は「調合帳」に記せます。保存先はこのブラウザだけです。サイトデータを消すと記録も消えます。'
  },
  en: {
    lang:'en', language:'Choose language', title:'Dragon’s Gem Bowl', description:'Stir a bowl of diamonds, listen to them click and mix a palette of your own.',
    help:'How to play and credits', close:'Close', stir:'Drag to stir the diamonds. Use two fingers to zoom and pan.', views:'Viewing angle',
    side:'Side view, 10 degrees', top:'Overhead view, 42 degrees', tilt:'Camera tilt', degrees:n=>n+' degrees',
    sound:'Diamond sounds', soundSource:'Edited pebble recordings', night:'Switch to night', day:'Switch to day', blend:'Mix diamonds',
    book:'Workshop', closeTray:'Close the workshop', vessel:'Choose a bowl', next:name=>'Switch to '+name,
    current:(name,next)=>'Current bowl, '+name+'. '+next, bowls:['Wings','Crystal','Glacier','Crackle','Starlight'],
    undo:'Undo', random:'Surprise me', colors:'Colors', beam:'Light', journal:'Recipes',
    palette:'Diamond colors', resize:'Full size', resetSize:'Restore original size at 100%', size:'Size',
    count:n=>n+' diamonds', parts:'Color ratio', edit:'Choose a color and cut', custom:'Custom', paint:'Mix a color', cut:'Cut',
    editSlot:(i,name)=>'Color '+i+', '+name+'. Choose color and cut', weight:(i,name)=>'Color '+i+', '+name+' ratio',
    shades:['Clear','Blush','Lilac','Ice','Pearl','Dusk','Mint','Pear','Honey','Peach','Rose','Mauve'],
    cuts:['Mix','Round','Step'], sources:['Window','Sunlight','Spotlight'], power:'Intensity', angle:'Direction', elevation:'Elevation',
    sweep:'Rotate', stop:'Stop here', find:'Find fire', findHint:'Find an angle where a diamond flashes', reset:'Reset',
    searching:'Seeking…', again:'Next flash', keep:'Keep it', moreLight:'Add light', windowOnly:'Window only',
    noGlint:'Try a different elevation or stir the diamonds a little.', placeholder:'Name this mix', recipe:'Recipe name', save:'Save',
    presets:{white:'White Diamonds',hoard:'Dragon’s Hoard',moon:'Moonlit Petals',candy:'Star Candy'}, favorite:'Favorite',
    empty:'Save a mix you love and it will appear here.', remove:'Delete recipe', removed:'Deleted. Tap Undo to bring it back.', saved:'Saved in this browser.',
    storageError:'Couldn’t save in this browser. You can still mix diamonds.', loading:'Filling the bowl…', restoring:'Restoring the scene…',
    fileError:'Start a local HTTP server as described in the README.', loadError:'Couldn’t load the bowl. Check your connection and reload.',
    webglError:'Please reopen this page in a browser with WebGL 2 support.', source:'Source code', credits:'Credits and licenses', warranty:'No warranty',
    intro:'Stir with one finger or a mouse and listen to the clicks change as you speed up. Spread two fingers to zoom in, pinch to zoom out, or slide both fingers to pan.',
    guide:'Drag the diamond slider to change the angle. Tap either bowl beside it to see the whole bowl again. Tap the mortar to choose a bowl, colors and cuts. Open Light to find a flash of rainbow fire.',
    remember:'Save favorite mixes in Recipes. They stay in this browser and disappear if you clear this site’s data.'
  }
};

const storageKey='dragons-gem-bowl.language';
export function readLanguage() {
  try {
    const saved=localStorage.getItem(storageKey);
    if(Object.hasOwn(languages,saved))return saved;
  } catch { /* Private windows can still switch languages. */ }
  return 'zh';
}

export let locale=readLanguage();
export let words=languages[locale];
const attributes={'data-label':'aria-label','data-tip':'title','data-placeholder':'placeholder'};
function lookup(key) {
  const [group,index]=key.split('.');
  return index===undefined?words[group]:words[group][index];
}

// Update text nodes only. Keep listeners, WebGL, the drag state and typed names intact.
export function translate(root) {
  for(const el of root.querySelectorAll('[data-text]'))el.textContent=lookup(el.dataset.text);
  for(const [attr,target] of Object.entries(attributes)){
    for(const el of root.querySelectorAll('['+attr+']'))el.setAttribute(target,lookup(el.getAttribute(attr)));
  }
}
export function say(node,key) {
  node.dataset.text=key;
  node.textContent=words[key];
}
export function languagePicker(onChange,initial) {
  const picker=document.getElementById('gemLanguage');
  if(Object.hasOwn(languages,initial)){locale=initial;words=languages[locale];}
  function render(){
    document.documentElement.lang=words.lang;
    picker.value=locale;
    translate(document);
    onChange();
  }
  picker.addEventListener('change',()=>{
    if(!Object.hasOwn(languages,picker.value))return;
    locale=picker.value;
    words=languages[locale];
    try {localStorage.setItem(storageKey,locale);}catch{}
    render();
  });
  render();
}
