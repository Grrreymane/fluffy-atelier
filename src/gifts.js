/* ===== gifts.js — what the customers leave on the doorstep =====
   Meet every wish of a first visit and there is a parcel on the podium the next morning. Each of the six presents finds
   its place in the shop, answers a tap, and makes the work a little easier (what it does: shop.js; how it looks: gift_art.js).
     letter, does   the note in the parcel, and in plain words what the thing is good for */
const GIFTS = [
  { id: 'ahui', name: '毛线标签', letter: '我奶奶听说你给我挑了身好的，非要谢你，一晚上没睡，织了一大把小标签。挂衣架上，哪件试过一看就知道。她还问你冷不冷，要不要毛裤。',
    does: '试过的衣服会挂上毛线标签：红的喜欢，黄的没感觉，蓝的不行。' },
  { id: 'buding', name: '逗猫棒', letter: '收拾工位翻出来的，不是特地买的，你别多想。客人嘴硬的时候你就晃它，他眼睛往哪儿瞟，就是想要哪件。我试过，对我没用。',
    does: '每位客人能用一次：晃一晃，看他往哪件衣服上瞟。' },
  { id: 'keke', name: '榆木板凳', letter: '你那儿连个坐的都没有，上回站得我脚疼。榆木的，坐不坏。闺女非让我刻个爪子，刻歪了，你把那面冲着墙放。',
    does: '客人坐得住了，每位能多喝两口茶。' },
  { id: 'tuanzi', name: '一盘磁带', letter: '唱歌那天录下来了。A面是那首，B面是我在浴室唱的，有回音，好听一点。你要是不喜欢就翻面，两面都不喜欢就别告诉我了。',
    does: '点录音机就换一首歌。' },
  { id: 'xiaoli', name: '耳朵尾巴手册', letter: '上夜班没人借书！我就写了一本！每种动物的耳朵尾巴什么意思全在里头！画也是我画的！鹿那页我画了三遍！',
    does: '翻开就能查耳朵和尾巴的意思。' },
  { id: 'dafu', name: '蜡笔画', letter: '孩子们要画你店里的客人，来一个画一个，我负责递蜡笔。画得不像你别怪我，他们说人家就长那样。',
    does: '每接一位客人，画就换一张。' },
];
/* the handbook: who, and what to look at in which mood */
const BOOK = [
  { who: ['wolf', 'fox'], name: '狼和狐狸', notes: [{ m: 'like', t: '尾巴左右摇：高兴！摇得越快越高兴！' }, { m: 'bad', t: '尾巴夹住：不行！他说行也不行！' }] },
  { who: ['cat', 'tiger'], name: '猫和老虎', notes: [{ m: 'like', t: '尾巴竖直：喜欢！' }, { m: 'bad', t: '尾巴甩来甩去：烦了！跟狼是反的！我搞错过！' }, { m: 'love', of: 'tiger', t: '老虎鼻子喷气：特别喜欢！站远点，有风！' }] },
  { who: ['bunny'], name: '兔子', notes: [{ m: 'waver', t: '折下一只耳朵：没想好！别催！等一会儿！' }, { m: 'bad', t: '两只都塌了还跺脚：不行！' }, { m: 'love', t: '蹦起来扭一下：特别喜欢！' }] },
  { who: ['deer'], name: '鹿', notes: [{ m: 'like', t: '小尾巴一甩一甩：舒服！' }, { m: 'bad', t: '尾巴翘起来露出白的：吓着了！我说好你也别信！' }] },
  { who: ['bear'], name: '熊', notes: [{ m: 'like', t: '耳朵来回转：高兴！' }, { m: 'bad', t: '耳朵往下压：不行！尾巴？别找了！找不着！' }] },
];
/* the children draw the last customer, each in their own way (d: what goes wrong, gift_art.js) */
const KIDS = [
  { d: 'green', t: '蓝色用完了，所以裤子是绿的。', n: '豆豆' },
  { d: 'tail', t: '尾巴画不下了，我画到太阳旁边了。', n: '朵朵' },
  { d: 'grin', t: '他老不笑，我给他画笑了。', n: '小米' },
  { d: 'shoes', t: '鞋子我不会画，就没画。', n: '大壮' },
  { d: 'me', t: '旁边这个大的是我。', n: '乐乐' },
];
/* what the tape recorder plays, in the order of the tracks in music.js */
const SONGS = [{ name: '店里本来那首' }, { name: 'A面，周五唱的那首' }, { name: 'B面，浴室里那首' }];
