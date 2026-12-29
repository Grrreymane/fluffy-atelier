/* ===== crates.js — the delivery: every evening the van brings three crates, and there is room for one =====
   A crate: day (of DAYS) its clothes hang for, rail / shelf as in guests.js, and for each of that day's customers what
   they say to its pieces (say) and a named look that needs it (looks).
     by, m   how the driver sells it, and the mood he is in while he does: his tail is as honest as everybody's */
const COURIER = {
  id: 'juzi', species: 'fox', pal: 0, body: 'boy', eyes: 'boy',
  wear: { top: { id: 'flannel' }, bottom: { id: 'overalls' }, shoes: { id: 'mocboot' }, hat: { id: 'railroad' }, neck: { id: 'neckerchief' } },
  hello: [
    { t: '老板好！我叫橘子，送货的。三箱挑一箱，剩下的我还得拉去别家。' },
    { t: '又是我。今天堵了两小时，箱子底下那件可能压皱了，你别翻到底。' },
    { t: '最后一趟了啊，明天我歇班。这三箱都有来头，来头我编了一路。' },
  ],
  bye: [
    { t: '成，给你搬进去了。哎哟我这腰，你家门槛该修修了。' },
    { t: '好嘞，这箱归你。收条回头给你补上，我每次都这么说。' },
    { t: '这箱好，我本来想自己留着的。真的，你看我尾巴。' },
  ],
};
const CRATES = [
  /* ---------- for day 2: a singer, a librarian, a kindergarten teacher ---------- */
  { id: 'gala', day: 1, name: '剧团散伙', m: 'like', by: '城南剧团散伙了，东西全在这儿。亮片掉我一车，我现在打喷嚏都是金的。',
    rail: '', shelf: 'back:cape hat:halo face:glitter hat:witch',
    say: {
      tuanzi: {
        cape: { m: 'like', k: 'soft', t: '能把自己整个裹起来，就露个话筒。我可以裹着唱吗？' },
        halo: { m: 'waver', k: 'shine', t: '头顶个圈，灯一照，全场就我头上亮着，这不等于点名吗？', then: '点名就点名吧，至少我妈找得着我。' },
        glitter: { m: 'waver', k: 'shine', t: '这个粉老往嘴里掉，我一唱歌就吃进去了。', then: '没味道的。那留着吧，灯下头挺好看。' },
        witch: { m: 'bad', k: 'hide', t: '这帽子比我还高，后排的人得找我退票。' },
      },
      xiaoli: {
        cape: { m: 'love', k: 'quiet', t: '飘起来了！一点声音都没有！我能飞着还书！' },
        halo: { m: 'like', t: '正好卡在两个角中间！量过的吧！谁给我量的！' },
        glitter: { m: 'bad', k: 'book', t: '亮闪闪的！掉书里了！没事！现在每本都亮了！' },
        witch: { m: 'bad', k: 'horn', t: '好！有一个角戳出来了！正好透气！' },
      },
      dafu: {
        cape: { m: 'love', k: 'cute', t: '披上这个他们准得要骑我。噗。行吧，排队啊，一人一圈。' },
        halo: { m: 'love', k: 'cute', t: '我顶个光圈？噗。园长要是问，就说是孩子给我封的。' },
        glitter: { m: 'like', k: 'cute', t: '他们就喜欢亮的，见着亮的就上手抠，抠着抠着就不怕了。' },
        witch: { m: 'bad', k: 'scary', t: '巫婆啊？他们刚听完白雪公主，这会儿正恨巫婆呢。' },
      },
    },
    looks: {
      tuanzi: { name: '后排小天使', ok: w => worn(w, 'hat:halo') > 0 && worn(w, 'dress:teadress', 'bottom:maxipleat') > 0 && worn(w, 'shoes:ballet') > 0 },
      xiaoli: { name: '图书馆幽灵', ok: w => worn(w, 'back:cape') > 0 && worn(w, 'shoes:canvas') > 0 && worn(w, 'glasses:round') > 0 },
      dafu: { name: '大王巡山', ok: w => worn(w, 'back:cape') > 0 && worn(w, 'bottom:overalls', 'bottom:cargo') > 0 && worn(w, 'acc:pins', 'hat:halo', 'hat:bigbow') > 0 },
    } },
  { id: 'prof', day: 1, name: '教授搬家', m: 'bad', by: '老教授搬家腾书房，兜里还有粉笔头。我没掏啊，我可一根都没拿。',
    rail: 'outer:duffle', shelf: 'glasses:browline neck:bowtie held:briefcase',
    say: {
      tuanzi: {
        duffle: { m: 'love', k: 'soft', t: '好大！手缩进去，脸也能缩进去，那我可以不出来了。' },
        browline: { m: 'meh', t: '戴上好像很会唱的样子，那我一开口不就露馅了吗？' },
        bowtie: { m: 'meh', t: '有点像报幕的，他们会不会真让我先报个幕啊？' },
        briefcase: { m: 'like', t: '歌词能放里头，再放片吐司。我一紧张就得吃吐司。' },
      },
      xiaoli: {
        duffle: { m: 'meh', t: '暖和！就是他们老问我，同学你几年级！' },
        browline: { m: 'love', k: 'book', t: '我现在看着像读过博士！别问我什么专业！' },
        bowtie: { m: 'like', k: 'book', t: '正式！馆长要是也戴了，我俩就是一对！' },
        briefcase: { m: 'like', k: 'book', t: '提上！里面就一个苹果！你别跟别人说！' },
      },
      dafu: {
        duffle: { m: 'like', t: '这扣子是木头角的，他们肯定要啃。啃吧，反正结实。' },
        browline: { m: 'like', k: 'scary', t: '戴上斯文点了吧？我妈说我戴眼镜像个会计。' },
        bowtie: { m: 'love', k: 'cute', t: '噗，我脖子上打个蝴蝶结？再正一点，往左，噗。' },
        briefcase: { m: 'bad', k: 'scary', t: '提着这个像来收房租的，园长该往外掏钱了。' },
      },
    },
    looks: {
      tuanzi: { name: '躲进大衣里', ok: w => worn(w, 'outer:duffle') > 0 && worn(w, 'bottom:maxipleat', 'dress:teadress') > 0 && worn(w, 'hat:beret') > 0 },
      xiaoli: { name: '老馆长', ok: w => worn(w, 'glasses:browline') > 0 && worn(w, 'held:briefcase') > 0 && worn(w, 'outer:tweed', 'outer:vest') > 0 },
      dafu: { name: '斯文老虎', ok: w => worn(w, 'glasses:browline') > 0 && worn(w, 'neck:bowtie') > 0 && worn(w, 'outer:cardigan') > 0 },
    } },
  { id: 'gym', day: 1, name: '体育室清仓', m: 'bad', by: '小学体育室清仓，全是没人领的。洗过了，我亲自洗的，两遍，真的。',
    rail: 'top:raglan outer:coach', shelf: 'hat:cap held:racket',
    say: {
      tuanzi: {
        raglan: { m: 'like', k: 'soft', t: '洗得好软，领口还缝着名字，叫小强。那我替小强唱吧。' },
        coach: { m: 'bad', k: 'soft', t: '一动就哗啦哗啦的，我喘口气它都响。' },
        cap: { m: 'like', k: 'hide', t: '帽檐一压，我看不见他们，他们就看不见我，对吧？' },
        racket: { m: 'wow', t: '我是去唱歌的！还是说唱砸了，拿这个挡东西？' },
      },
      xiaoli: {
        raglan: { m: 'meh', t: '跑得快！下午的书我上午就还完了！' },
        coach: { m: 'bad', k: 'quiet', t: '哗啦哗啦的！我一抬手，全馆都回头！好！热闹！' },
        cap: { m: 'bad', k: 'horn', t: '帽子挂角上了！歪的！可以挡半边太阳！' },
        racket: { m: 'like', t: '打蚊子！图书馆蚊子可多了！专咬看书的！' },
      },
      dafu: {
        raglan: { m: 'like', t: '这个好，出汗也不怕，带他们跑两圈，中午全睡着。' },
        coach: { m: 'meh', t: '下摆收口的，钻滑梯不会卡住。我卡过一回，消防员来的。' },
        cap: { m: 'like', k: 'cute', t: '反着戴？噗。反着戴，他们得以为我是大班的。' },
        racket: { m: 'like', t: '拿它给他们够树上的毽子。其实我不拿也够得着。' },
      },
    },
    looks: {
      tuanzi: { name: '替小强唱', ok: w => worn(w, 'top:raglan') > 0 && worn(w, 'hat:cap') > 0 && worn(w, 'bottom:maxipleat') > 0 },
      xiaoli: { name: '驱蚊专员', ok: w => worn(w, 'held:racket') > 0 && worn(w, 'shoes:canvas') > 0 && worn(w, 'outer:cardigan', 'outer:vest') > 0 },
      dafu: { name: '体育老师', ok: w => worn(w, 'top:raglan') > 0 && worn(w, 'hat:cap') > 0 && worn(w, 'shoes:sneaker') > 0 },
    } },

  /* ---------- for day 3: fishing with her father, the office party, the band ---------- */
  { id: 'lake', day: 2, name: '渔具店转行', m: 'bad', by: '渔具店改卖奶茶了，剩下的都在这儿。有点腥，晾晾就好，晾仨月吧。',
    rail: 'outer:puffer', shelf: 'hat:sunhat held:umbrella shoes:boat',
    say: {
      ahui2: {
        puffer: { m: 'love', k: 'warm', t: '这个暖和！我缩里头睡一觉，她爸还以为我在想事儿。' },
        sunhat: { m: 'like', k: 'dad', t: '帽檐这么大，我俩能一块儿挡太阳，就是得挨着坐。' },
        umbrella: { m: 'like', t: '下雨了我给她爸打着，分不就来了嘛。' },
        boat: { m: 'meh', t: '船鞋是吧？我们没船啊，我们坐小马扎。' },
      },
      buding2: {
        puffer: { m: 'bad', k: 'prize', t: '羽绒服我天天穿，工位就在空调底下，年会还要穿它？' },
        sunhat: { m: 'like', k: 'prize', t: '这么大的帽檐，坐我旁边的人得往后挪半米。挺好。' },
        umbrella: { m: 'meh', t: '室内打伞？我妈说长不高的，虽然我也不长了。' },
        boat: { m: 'meh', t: '平底的，抢虾倒是跑得快。' },
      },
      tuanzi2: {
        puffer: { m: 'love', k: 'hide', t: '鼓鼓的，我脑袋能缩进去，海报上就是一个球加两只耳朵。' },
        sunhat: { m: 'like', k: 'hide', t: '帽檐底下谁也看不见我，就是耳朵从中间钻出来了。' },
        umbrella: { m: 'waver', t: '拿着伞拍？人家会不会以为我是来卖伞的？', then: '吉他手说像专辑封面，那我听他的。' },
        boat: { m: 'meh', t: '贝斯手晕船，看见这双鞋他都晕。' },
      },
    },
    looks: {
      ahui2: { name: '河边打盹', ok: w => worn(w, 'outer:puffer') > 0 && worn(w, 'hat:sunhat') > 0 && worn(w, 'back:rucksack', 'bottom:cargo') > 0 },
      buding2: { name: '吃虾的贵客', ok: w => worn(w, 'hat:sunhat') > 0 && worn(w, 'neck:pearls') > 0 && worn(w, 'held:handbag') > 0 },
      tuanzi2: { name: '羽绒服主唱', ok: w => worn(w, 'outer:puffer') > 0 && worn(w, 'back:guitar') > 0 && worn(w, 'shoes:canvas', 'shoes:mocboot') > 0 },
    } },
  { id: 'wed', day: 2, name: '婚庆清仓', m: 'like', by: '婚庆公司清仓，老板自己还单身，说天天看着闹心，全让我拉走。',
    rail: 'outer:waistcoat', shelf: 'hat:flowercrown back:backbow neck:pendant',
    say: {
      ahui2: {
        waistcoat: { m: 'bad', k: 'dad', t: '马甲一穿，她爸穿着拖鞋，路过的得以为我是他司机。' },
        flowercrown: { m: 'wow', t: '我戴这个去钓鱼？鱼都得上来看热闹。' },
        backbow: { m: 'wow', t: '这么大个结，从后头看我就是份礼。她爸不收礼的啊。' },
        pendant: { m: 'bad', k: 'dad', t: '它反光，她爸说鱼怕光。她爸什么都懂。' },
      },
      buding2: {
        waistcoat: { m: 'bad', k: 'prize', t: '这不服务员吗？去年真有人找我加水，我还给加了。' },
        flowercrown: { m: 'love', k: 'prize', t: '结婚才戴这个吧？我不结婚，我就戴戴，碍着谁了。' },
        backbow: { m: 'love', k: 'prize', t: '这么大个结在后头，我自己又看不见，便宜后头那桌了。' },
        pendant: { m: 'like', k: 'prize', t: '亮得跟灯泡似的，正好，去年我们那桌灯是坏的。' },
      },
      tuanzi2: {
        waistcoat: { m: 'like', k: 'band', t: '马甲四个小兜，正好放我们四个人的润喉糖，一人一兜。' },
        flowercrown: { m: 'waver', k: 'me', t: '他们都穿黑的，就我头上开花，会不会很怪？', then: '鼓手说他也想要一个，那我先戴着。' },
        backbow: { m: 'meh', t: '背后一个大蝴蝶结，我一转身把吉他手扫倒了。他没事。' },
        pendant: { m: 'like', t: '这个上回都没敢多戴，这回可以了吧，反正拍照不出声。' },
      },
    },
    looks: {
      ahui2: { name: '河神', ok: w => worn(w, 'hat:flowercrown') > 0 && worn(w, 'outer:waxed', 'outer:peacoat') > 0 && worn(w, 'shoes:sneaker', 'shoes:mocboot') > 0 },
      buding2: { name: '我就戴戴', ok: w => worn(w, 'hat:flowercrown') > 0 && worn(w, 'back:backbow') > 0 && worn(w, 'bottom:tutu', 'dress:qipao') > 0 },
      tuanzi2: { name: '民谣小队', ok: w => worn(w, 'hat:flowercrown') > 0 && worn(w, 'back:guitar') > 0 && worn(w, 'outer:waistcoat', 'outer:denimjk') > 0 },
    } },
  { id: 'vinyl', day: 2, name: '唱片店关门', m: 'love', by: '唱片店关门了，老板哭着搬的。我也哭了，因为是真沉。',
    rail: 'top:flannel', shelf: 'glasses:heart hat:beret acc:crossbody',
    say: {
      ahui2: {
        flannel: { m: 'like', k: 'dad', t: '这件她爸有，一模一样的！那我俩不成双胞胎了？也行啊。' },
        heart: { m: 'wow', t: '怎么又是它！老板你是不是特别想把它卖出去？' },
        beret: { m: 'meh', t: '我戴这个，鱼还以为我要给它画像。' },
        crossbody: { m: 'love', k: 'pocket', t: '斜挎的好，手一伸就能掏，掏咸鸭蛋还是火腿肠，看她爸心情。' },
      },
      buding2: {
        flannel: { m: 'bad', k: 'prize', t: '格子衫？我们技术部一人三件，我穿过去得有人找我修电脑。' },
        heart: { m: 'love', k: 'prize', t: '戴上这个，谁还看得出我在翻白眼。挺实用的。' },
        beret: { m: 'like', t: '还行，压着点耳朵，显得我脾气好。' },
        crossbody: { m: 'meh', t: '帆布的，装虾漏汤。' },
      },
      tuanzi2: {
        flannel: { m: 'love', k: 'band', t: '袖子比手长，还旧旧的，吉他手说这叫有味道。是樟脑丸的味道。' },
        heart: { m: 'waver', k: 'band', t: '爱心的，他们会不会觉得我不严肃？', then: '鼓手笑了，他从来不笑的，就这个吧。' },
        beret: { m: 'like', t: '上台那回我就喜欢这个，耳朵能掏出来，不闷。' },
        crossbody: { m: 'meh', t: '能放歌词本，我们现在一共有一首半。' },
      },
    },
    looks: {
      ahui2: { name: '翁婿撞衫', ok: w => worn(w, 'top:flannel') > 0 && worn(w, 'outer:waxed', 'outer:peacoat') > 0 && worn(w, 'acc:crossbody', 'back:rucksack') > 0 },
      buding2: { name: '翻白眼专用', ok: w => worn(w, 'glasses:heart') > 0 && worn(w, 'dress:qipao', 'bottom:tutu') > 0 && worn(w, 'face:glitter', 'neck:pearls') > 0 },
      tuanzi2: { name: '一首半乐队', ok: w => worn(w, 'top:flannel') > 0 && worn(w, 'back:guitar') > 0 && worn(w, 'bottom:cargo') > 0 },
    } },

  /* ---------- for day 4: the wolf in grandmother's clothes, the market stall, the parents ---------- */
  { id: 'farm', day: 3, name: '农场收摊', m: 'like', by: '农场主进城享福去了，靴子上的泥我给你留着，这可是正宗的泥。',
    rail: 'outer:chore bottom:jeans', shelf: 'hat:sunhat shoes:mocboot',
    say: {
      xiaoli2: {
        chore: { m: 'meh', t: '兜大！能藏小红帽的饼干！我先吃一块！' },
        jeans: { m: 'meh', t: '狼穿牛仔裤吗！穿吧！就说是捡的！' },
        sunhat: { m: 'like', k: 'granny', t: '外婆的草帽！从两个角中间按下去了！按得可紧了！' },
        mocboot: { m: 'love', k: 'loud', t: '咚！咚！咚！这就是大灰狼！我把自己都走激动了！' },
      },
      keke2: {
        chore: { m: 'love', k: 'stall', t: '跟我爸那件一个样！就是太新了，得穿十年才顺眼。' },
        jeans: { m: 'like', k: 'see', t: '结实，洗多了更好看。多少钱？你再念一遍，我没听清，也没看清。' },
        sunhat: { m: 'like', k: 'stall', t: '挡太阳行，就是风一大，我得追帽子，板凳没人管了。' },
        mocboot: { m: 'like', k: 'carry', t: '这个才叫鞋，板凳掉脚上都没事，我试过，不是故意试的。' },
      },
      dafu2: {
        chore: { m: 'meh', t: '家长以为我是来修滑梯的，还挺客气，给我倒了杯水。' },
        jeans: { m: 'like', k: 'tug', t: '拽不坏，上礼拜有四个孩子一起挂我腿上，我照样走了一圈。' },
        sunhat: { m: 'love', t: '帽檐这一圈，下雨能躲六个，我数过，瘦的能躲七个。噗。' },
        mocboot: { m: 'bad', k: 'big', t: '这一脚下去地都颤，豆豆说是恐龙来了，跑得比谁都快。' },
      },
    },
    looks: {
      xiaoli2: { name: '乡下狼外婆', ok: w => worn(w, 'hat:sunhat') > 0 && worn(w, 'shoes:mocboot') > 0 && worn(w, 'dress:shirtdress', 'dress:sweaterdress') > 0 },
      keke2: { name: '老把式', ok: w => worn(w, 'hat:sunhat') > 0 && worn(w, 'shoes:mocboot') > 0 && worn(w, 'bottom:overalls') > 0 },
      dafu2: { name: '能躲六个', ok: w => worn(w, 'hat:sunhat') > 0 && worn(w, 'bottom:jeans', 'bottom:chinos') > 0 && worn(w, 'top:polo', 'top:cricket') > 0 },
    } },
  { id: 'dance', day: 3, name: '广场舞换装', m: 'love', by: '广场舞队换队服，旧的都给我了。阿姨们太热情，我还学了两段。',
    rail: 'outer:tang', shelf: 'shoes:embroidered held:fan neck:scarf',
    say: {
      xiaoli2: {
        tang: { m: 'love', k: 'granny', t: '盘扣的！我外婆过年就穿这个！我扣错了一个！好看！' },
        embroidered: { m: 'bad', k: 'loud', t: '软底的！没声音！上回好！这回，这回也好！' },
        fan: { m: 'like', k: 'granny', t: '扇子！挡住嘴！说到把你吃掉的时候再拿开！' },
        scarf: { m: 'like', k: 'granny', t: '围上！把我脖子上的白毛挡住！狼没有这个！' },
      },
      keke2: {
        tang: { m: 'like', k: 'see', t: '这扣子手工盘的，一个得二十分钟。卖多少？标签我看不清。' },
        embroidered: { m: 'bad', k: 'carry', t: '绣得真细，踩木屑里可惜了，我这脚一天能踩烂一双。' },
        fan: { m: 'love', k: 'stall', t: '这个好，没客人我自己扇，有客人我给客人扇。' },
        scarf: { m: 'meh', t: '搬两趟就一脖子汗，给我闺女吧。' },
      },
      dafu2: {
        tang: { m: 'love', k: 'trust', t: '有个奶奶准得说，这孩子穿得真喜庆。噗。我三十一了。' },
        embroidered: { m: 'like', t: '鞋面上有花，他们肯定要摸，摸吧，我坐着别动就行。' },
        fan: { m: 'like', t: '一边扇一边讲故事，扇着扇着全睡了，包括我。' },
        scarf: { m: 'bad', k: 'tug', t: '长的不行，他们拿它跟我拔河，十五个拔我一个。' },
      },
    },
    looks: {
      xiaoli2: { name: '广场舞狼外婆', ok: w => worn(w, 'outer:tang') > 0 && worn(w, 'held:fan') > 0 && worn(w, 'shoes:heels') > 0 },
      keke2: { name: '树底下的大爷', ok: w => worn(w, 'outer:tang') > 0 && worn(w, 'held:fan') > 0 && worn(w, 'glasses:round', 'glasses:browline') > 0 },
      dafu2: { name: '全班的爷爷', ok: w => worn(w, 'outer:tang') > 0 && worn(w, 'shoes:embroidered') > 0 && worn(w, 'glasses:round', 'glasses:browline') > 0 },
    } },
  { id: 'lost', day: 3, name: '没人领的箱子', m: 'bad', by: '机场没人领的行李，锁是我撬的。有手续的啊，你别这么看我。',
    rail: 'top:aloha', shelf: 'hat:boater held:camera glasses:star',
    say: {
      xiaoli2: {
        aloha: { m: 'meh', t: '大灰狼度假回来了！故事里没有这段！我加上！' },
        boater: { m: 'meh', t: '又见面了！还是卡住了！这回卡得比上回正！' },
        camera: { m: 'like', t: '咔嚓！大灰狼先跟小红帽合个影！再说别的！' },
        star: { m: 'love', t: '外婆的老花镜是星星的！外婆好时髦！' },
      },
      keke2: {
        aloha: { m: 'love', t: '花的！我老婆肯定不让，那我先穿着，她下午才来。' },
        boater: { m: 'like', k: 'stall', t: '草编的，手艺还行。太阳底下站一天，得有这个。' },
        camera: { m: 'like', t: '给板凳拍照？闺女说要发网上，我说板凳又不会笑。' },
        star: { m: 'wow', t: '这戴的还是玩的？上头那俩尖儿差点扎着我。' },
      },
      dafu2: {
        aloha: { m: 'meh', t: '我本来就花，花上加花，他们该找不着我脸了。' },
        boater: { m: 'like', t: '搁我头上跟个瓶盖似的。家长看了能笑一下吧？' },
        camera: { m: 'love', k: 'trust', t: '噗，我给他们一人拍了一张，家长来了就有得聊了。' },
        star: { m: 'bad', k: 'trust', t: '孩子喜欢，家长看了得问我昨晚几点睡的。' },
      },
    },
    looks: {
      xiaoli2: { name: '时髦狼外婆', ok: w => worn(w, 'glasses:star') > 0 && worn(w, 'neck:pearls') > 0 && worn(w, 'dress:shirtdress', 'dress:sweaterdress') > 0 },
      keke2: { name: '夏威夷板凳', ok: w => worn(w, 'top:aloha') > 0 && worn(w, 'hat:boater') > 0 && worn(w, 'glasses:round', 'glasses:browline') > 0 },
      dafu2: { name: '班级摄影师', ok: w => worn(w, 'held:camera') > 0 && worn(w, 'top:polo', 'top:cricket') > 0 && worn(w, 'outer:vest', 'glasses:browline', 'glasses:round') > 0 },
    } },
];
/* a customer as they come through the door on one particular day: their own pieces, the crate's, and (a regular) what
   you dressed them in last time. shot: the photo of the first visit */
const OPTIONAL = ['hat', 'glasses', 'neck', 'held', 'face', 'acc', 'back', 'outer'];
function visitor(id, crateId, shot) {
  const g = GUESTS.find(q => q.id === id), c = CRATES.find(q => q.id === crateId && q.say[id]), clone = o => JSON.parse(JSON.stringify(o));
  const join = (...q) => q.filter(Boolean).join(' '), G = Object.assign({}, g, { crate: c || null, fresh: new Set(c ? join(c.rail, c.shelf).split(' ') : []) });
  G.rail = join(c && c.rail, g.rail); G.shelf = join(c && c.shelf, g.shelf);
  G.say = Object.assign({}, g.say, c ? c.say[id] : {});
  G.looks = [['base', g.look], ...(c && c.looks[id] ? [[c.id, c.looks[id]]] : [])];
  if (!g.of) { G.start = clone(g.wear); return G; }
  // their own everyday clothes are what is left if the last outfit comes off
  const base = GUESTS.find(q => q.id === g.of), last = clone(shot && shot.wear && Object.keys(shot.wear).length ? shot.wear : base.wear);
  G.wear = Object.assign(clone(base.wear), last); for (const s of OPTIONAL) if (!last[s]) delete G.wear[s];
  G.start = clone(G.wear); if (last.dress) { delete G.start.top; delete G.start.bottom; }
  // clothes they already have on are not for sale to them; whatever else can come off hangs on the rail with the rest, on an
  // empty hanger as long as it is worn
  const theirs = q => { const [s, i] = q.split(':'); return !OPTIONAL.includes(s) && G.start[s] && G.start[s].id === i; }, sift = str => str.split(' ').filter(q => !theirs(q)).join(' ');
  G.rail = sift(G.rail); G.shelf = sift(G.shelf);
  const all = ' ' + G.rail + ' ' + G.shelf + ' ', mine = OPTIONAL.filter(s => last[s] && !all.includes(` ${s}:${last[s].id} `)).map(s => s + ':' + last[s].id);
  G.rail = join(G.rail, ...mine.filter(q => q.startsWith('outer:'))); G.shelf = join(G.shelf, ...mine.filter(q => !q.startsWith('outer:')));
  G.brought = new Set(OPTIONAL.filter(s => last[s]).map(s => s + ':' + last[s].id));
  return G;
}
