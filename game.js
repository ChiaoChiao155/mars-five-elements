(function () {
  "use strict";

  const ELEMENTS = ["wood", "fire", "earth", "metal", "water"];
  // X generates Y (順時針相生: 木→火→土→金→水→木)
  const GENERATES = {
    wood: "fire",
    fire: "earth",
    earth: "metal",
    metal: "water",
    water: "wood",
  };
  // X counters Y (五角星相剋: 木剋土, 土剋水, 水剋火, 火剋金, 金剋木)
  const COUNTERS = {
    wood: "earth",
    earth: "water",
    water: "fire",
    fire: "metal",
    metal: "wood",
  };
  // Reverse lookup: which element counters P?
  const COUNTERED_BY = {
    earth: "wood",
    water: "earth",
    fire: "water",
    metal: "fire",
    wood: "metal",
  };

  const ELEMENT_META = {
    metal: { emoji: "⚙️", color: "var(--el-metal)", bg: "var(--el-metal-bg)" },
    wood:  { emoji: "🌱", color: "var(--el-wood)",  bg: "var(--el-wood-bg)" },
    water: { emoji: "💧", color: "var(--el-water)", bg: "var(--el-water-bg)" },
    fire:  { emoji: "🔥", color: "var(--el-fire)",  bg: "var(--el-fire-bg)" },
    earth: { emoji: "🪨", color: "var(--el-earth)", bg: "var(--el-earth-bg)" },
  };

  const CREW_ORDER = ["metal", "wood", "water", "fire", "earth"];
  // Stage 1 curated pacing:
  // 1: c1 (fire)  -> Tutorial 1: Counter (💧 water)
  // 2: c5 (wood)  -> Tutorial 2: Generate Perfect (🔥 fire)
  // 3: c2 (metal) -> Tutorial 3: Intentional Gag Backfire (🌱 wood)
  // 4: c4 (earth) -> 2-card phase begins + 1-time Duo Combo tutorial (🪨 earth + ⚙️ metal)
  // 5..8: c3 (water), c6 (fire), c7 (metal), c8 (water) -> free play (max 2 cards)
  const STAGE_ORDER = ["c1", "c5", "c2", "c4", "c3", "c6", "c7", "c8"];
  const COOLDOWN_SEC = 3.0;
  const GRUMBLE_1_SEC = 20;
  const GRUMBLE_2_SEC = 35;
  const TARGET_PARTS = 20; // internal room tier threshold (not shown as raw score)
  const STORAGE_KEY_GAGS = "mars_wuxing_gags_v1";

  const I18N = {
    zh: {
      pageTitle: "火星塞車中：五行贖船大作戰",
      roomShort: "泡麵廚房艙",
      roomFull: "零重力泡麵廚房艙",
      tierCounter: (tier) => `家具 ${tier}/4`,
      gagBtnLabel: "吐槽",
      introTitle: "火星塞車中：五行贖船大作戰",
      introSub: "地球氣候異常，好不容易飛到火星，結果停機坪早就人滿為患。",
      introDesc: "母船被扣留準備拆零件！五名穿金木水火土太空衣的隊員，將一步步學會用五行幫鄰居解圍，把第一間房贖回來。",
      introMotto: "「前 3 題帶你輕鬆上手，不用背表、看圓盤就能玩！」",
      startBtn: "開始第一關",
      dialCounterPill: (cEmoji, cName, pEmoji) => `${cEmoji}${cName} 剋 ${pEmoji}（普通）`,
      dialGenPill: (pEmoji, gEmoji, gName) => `${pEmoji} 生 ${gEmoji}${gName}（完美）`,
      dialIdleHint: "點選一張卡片，圓盤會標出誰剋它、誰完美轉化它",
      dialCounterTag: "剋",
      dialGenTag: "生",
      wxGuideTitle: "五行圓盤怎麼看？",
      wxGuideSub: "完全不用背表！只要點選卡片，左上角圓盤就會直接標出來：",
      wxGuideGenLabel: "🟢 實線「生」（卡片生隊員）→ 完美解決",
      wxGuideCntLabel: "🔵 虛線「剋」（隊員剋卡片）→ 普通解決",
      wxGuideGagLabel: "😂 派錯屬性也不會輸，還會解鎖隊員翻車吐槽！",
      wxGuideDuoLabel: "⚡ 進階玩法：第 4 題後可選 2 名相生隊友連攜（不強迫）",
      wxGuideClose: "懂了，繼續玩",
      radioReadyTitle: "調度頻道就緒",
      radioReadyText: "點卡片 → 點隊員 → 按「出發」即可派人！",
      tut1Tag: "教學 1/3 · 相剋（普通解決）",
      tut1Text: "隔壁烤香腸冒濃煙！看圓盤：💧水剋🔥火。點發光的 💧阿水，再按「出發」！",
      tut1CardHint: "💡 點下方發光的 💧阿水，再按「出發」滅火",
      tut2Tag: "教學 2/3 · 相生（完美解決）",
      tut2Text: "厲害！這次試試「相生」：圓盤標出 🌱木生🔥火。派發光的 🔥老火 完美轉化它！",
      tut2CardHint: "💡 點下方發光的 🔥老火，把綠藻完美轉化成海苔",
      tut3Tag: "教學 3/3 · 體驗翻車吐槽",
      tut3Text: "派錯不會輸！故意點發光的 🌱小木 按「出發」，看看搞笑吐槽並收錄圖鑑！",
      tut3CardHint: "💡 故意派發光的 🌱小木 試試翻車笑料（不會扣命）",
      tutDuoTag: "進階教學（僅此一次）· 雙人連攜",
      tutDuoText: "現在同時出現 2 張卡！可點 2 位發光隊友（🪨大土＋⚙️阿金）連攜，或單派 1 人。",
      tutDuoCardHint: "⚡ 可選體驗：點 🪨大土 ＋ ⚙️阿金 觸發雙人連攜（之後不強迫）",
      tutBadge: "教學",
      advBadge: "進階體驗",
      kindComedy: "日常荒謬",
      kindCrisis: "科幻危機",
      selectedBadge: "✓ 目前選中",
      tapToSelect: "點此選擇",
      emptyWaiting: "下一位火星鄰居正在敲門…",
      tutGlowTag: "點我",
      synergyBadge: "相生",
      dispatchBtnIdle: "🚀 出發",
      dispatchBtnOne: (c) => `🚀 派${c}出發`,
      dispatchBtnDuo: "⚡ 雙人出發",
      statusNoCard: "先點選一張問題卡",
      statusPickCrewSolo: "點下方 1 名隊員，再按「出發」（拖放＝直接單出）",
      statusPickCrewFree: "點 1 名隊員按「出發」（進階：可點 2 人連攜）",
      statusReadySolo: (c) => `準備派出 ${c} — 按右側「出發」確認`,
      statusReadyDuoGood: (a, b) => `⚡ 進階雙人連攜：${a} ＋ ${b} — 按「出發」`,
      statusReadyDuoClash: (a, b) => `💥 隊友互剋：${a} × ${b}（會翻車收錄吐槽）`,
      elements: { metal: "金", wood: "木", water: "水", fire: "火", earth: "土" },
      crew: {
        metal: { name: "阿金", role: "潔癖技師" },
        wood:  { name: "小木", role: "佛系農夫" },
        water: { name: "阿水", role: "毒舌管線員" },
        fire:  { name: "老火", role: "噴槍狂人" },
        earth: { name: "大土", role: "吃貨工兵" },
      },
      outcomes: {
        perfect_solo:  { label: "🌟 完美解決", parts: 3, cls: "is-perfect" },
        counter_solo:  { label: "✅ 普通解決", parts: 2, cls: "is-counter" },
        super_combo:   { label: "⚡ 完美解決（雙人連攜）", parts: 4, cls: "is-perfect" },
        harmony_combo: { label: "🤝 普通解決（雙人協力）", parts: 3, cls: "is-counter" },
        same_gag:      { label: "😂 翻車", parts: 1, cls: "is-gag" },
        backfire_gag:  { label: "😂 翻車", parts: 1, cls: "is-gag" },
        clash_gag:     { label: "💥 翻車（隊友互剋）", parts: 1, cls: "is-gag" },
      },
      gagTitle: "翻車吐槽圖鑑",
      gagSub: (n, total) => `已收集 ${n} / ${total} 則隊員黑歷史（重玩會保留收集）`,
      gagLockedTitle: "尚未解鎖",
      gagLockedHint: "試著派錯屬性，或讓互剋隊友同組出任務！",
      gagNewBadge: "新吐槽收錄！",
      settleTitle: "第一間房贖回完成！",
      settleSub: (tier, pct) => `家具解鎖 ${tier}/4｜房間完整度 ${pct}%`,
      settleStatsPerfect: "完美解決",
      settleStatsNormal: "普通解決",
      settleStatsGags: "解鎖吐槽",
      tierNames: ["艙壁與折疊餐桌", "熱水機與泡麵櫃", "烤地瓜爐與吊燈", "圓舷窗與五人乾杯"],
      settleQuotes: [
        "「至少有桌子能蹲著泡麵了…明天再繼續贖吧！」",
        "「泡麵櫃補滿啦！終於不用跟隔壁借熱水！」",
        "「大土偷偷開烤地瓜爐，整座停機坪都香爆！」",
        "「觀星窗亮了！五人乾杯，這才像我們的家！」",
      ],
      fakeAdBtn: "📺 看 10 秒火星房仲廣告 → 免費補滿全套家具",
      fakeAdDone: "✅ 已補滿全套家具，泡麵廚房 100% 完工！",
      fakeAdTitle: "贊助插播：火星黑心房仲",
      fakeAdSub: "原型測試用假廣告（未接任何 SDK）",
      fakeAdHeadline: "火星帝寶膠囊艙 0 元交屋！",
      fakeAdCopy: "買馬桶送氧氣管，贈送鄰居半夜重金屬搖滾體驗券！只要 3 秒就能把房間家具補滿！",
      fakeAdWait: (s) => `廣告播放中… ${s}s`,
      fakeAdClaim: "領取全套家具！",
      viewGagsBtn: "查看吐槽圖鑑",
      copyShareBtn: "複製戰績分享",
      copiedToast: "已複製戰績文字，貼到 Threads 就能炫耀！",
      replayBtn: "再玩一局（保留圖鑑收集）",
      shareTemplate: (pct, gags, totalGags, perfects, normals, adUsed) =>
        `我在《火星塞車中：五行贖船大作戰》第1關贖回了「零重力泡麵廚房艙」！\n房間完整度：${pct}%${adUsed ? "（含房仲贊助補滿）" : ""}｜完美解決 ${perfects} 次｜普通解決 ${normals} 次｜翻車吐槽收集：${gags}/${totalGags} 則。\n看圓盤派人超輕鬆，故意派錯看吐槽更好笑 😂`,
      clashTemplates: {
        g_clash_1: {
          title: "經典內鬨：現場互嗆大會",
          line: (a, b) => `${a} 和 ${b} 一見面就互剋開吵，火星鄰居只好自己默默收拾並塞給他們一點同情材料。`,
        },
        g_clash_2: {
          title: "雙人翻車：隊內拆台實錄",
          line: (a, b) => `「隊長你故意的吧！」${a} 把 ${b} 的工具反過來用，現場直接翻車但笑料滿分。`,
        },
      },
      cards: [
        {
          id: "c1", element: "fire", kind: "comedy",
          title: "隔壁艙烤火星香腸冒濃煙",
          desc: "老住戶拿噴射引擎烤香腸，整層煙霧警報器狂叫。",
          grumbles: ["鄰居碎念：「再不來我的焦香起司腸要碳化啦！」", "鄰居大喊：「煙都飄到管理室了，還想保母船嗎？」"],
          lines: {
            perfect: "大土用紅土爐把多餘熱能收走順便烤出黃金地瓜，鄰居超滿意！",
            counter: "阿水一管冷氣水柱直接澆熄噴射爐，香腸泡湯但濃煙散了。",
            super: "雙人連攜引導廢熱，烤香腸攤直接升級火星夜市名店！",
            harmony: "兩位隊員聯手搭出臨時排煙道，總算能呼吸了。",
            gag: "小木抱盆栽來煽風點火：「隊長，派一棵樹去救火你是認真的嗎？」",
          },
          gagTitle: "烤肉派樹精",
        },
        {
          id: "c2", element: "metal", kind: "comedy",
          title: "扣留場販賣機吞錢暴走",
          desc: "吞了三枚火星幣還瘋狂朝路人吐鐵片。",
          grumbles: ["路人碎念：「我只想買罐冰可樂，不要鐵片啦！」", "路人崩潰：「販賣機剛剛還對我比中指！」"],
          lines: {
            perfect: "阿水接通水冷卸掉過載靜電，販賣機乖乖吐出飲料加零件！",
            counter: "老火用噴槍精準焊住卡住的彈簧，機器安靜了。",
            super: "雙人配合疏導電流，販賣機還附贈一排火星奶茶！",
            harmony: "兩人一搭一唱把機器哄好，順手救出卡在裡面的零錢。",
            gag: "小木嘗試用盆栽感化自動販賣機，結果鐵片把葉子剪成平頭。",
          },
          gagTitle: "跟機器講道理",
        },
        {
          id: "c3", element: "water", kind: "crisis",
          title: "公共氧氣管冷凝結冰漏水",
          desc: "火星寒流凍裂循環管，走廊瞬間變滑冰場。",
          grumbles: ["管理員碎念：「再不修，整棟樓要穿羽絨衣滑倒了！」", "管理員發抖：「咖啡杯裡飄出一片冰塊啦！」"],
          lines: {
            perfect: "小木把滲水導去溫室自動灌溉，連管線旁的雜草都開花！",
            counter: "大土搬來乾燥紅土沙包快速吸水築堤，走廊止滑完成。",
            super: "雙人相生接力把漏水變成自動水耕系統，獲得居民鼓掌！",
            harmony: "隊員輪流疏導冷氣並補丁，成功保住走廊乾爽。",
            gag: "老火一噴槍下去，整條走廊蒸氣爆開變成火星桑拿房。",
          },
          gagTitle: "免費走廊三溫暖",
        },
        {
          id: "c4", element: "earth", kind: "comedy",
          title: "違建沙雕擋住停機坪",
          desc: "青少年堆了三公尺紅土打卡牆，直接封住母船出口。",
          grumbles: ["少年碎念：「別亂撞喔，這座網美牆我雕了兩小時！」", "警衛碎念：「你們母船明天再不移出去就要貼罰單啦！」"],
          lines: {
            perfect: "阿金掃描沙雕成分煉出高純度金屬支架，剛好拿來修船！",
            counter: "小木種下速生藤蔓穩固邊坡並移開通道，打卡牆沒倒。",
            super: "大土與阿金相生連攜，把土牆塑造成超穩防風拱門，還上了火星熱搜！",
            harmony: "兩人邊拍影片邊搬土，和平清空停機坪通道。",
            gag: "阿水拿水管想沖平沙雕，結果泥巴噴滿自己頭盔變成泥人。",
          },
          gagTitle: "紅土敷臉SPA",
        },
        {
          id: "c5", element: "wood", kind: "comedy",
          title: "變種綠藻塞爆通風口",
          desc: "阿伯種的超級海帶一路爬進管理員辦公室搶咖啡。",
          grumbles: ["管理員碎念：「海帶剛剛把我的拿鐵吸乾一半！」", "阿伯碎念：「別拔光啊，那是我今晚要煮味噌湯的！」"],
          lines: {
            perfect: "老火低溫烘乾海帶做成酥脆火星海苔，全層樓搶著分！",
            counter: "阿金啟動精密修剪鋸俐落清出風口，還留了阿伯的湯料。",
            super: "雙人合作把過剩綠藻烘成環保燃料包，連辦公室都香噴噴！",
            harmony: "兩位隊員協力理順藤蔓，咖啡機終於得救了。",
            gag: "阿水順手幫通風口澆水，海帶瞬間暴長三公尺拍門抗議。",
          },
          gagTitle: "海帶暴風成長",
        },
        {
          id: "c6", element: "fire", kind: "crisis",
          title: "太陽風暴害配電箱冒火花",
          desc: "太陽閃焰引發總配電箱紅溫，全區快斷網了！",
          grumbles: ["住戶碎念：「我的追劇緩衝條卡在 99% 半小時了！」", "住戶哀嚎：「救命，Wi-Fi 斷掉比缺氧還可怕！」"],
          lines: {
            perfect: "大土搬來隔熱陶瓷土板穩穩吸熱導流，配電箱平安降溫！",
            counter: "阿水噴射冷卻霧氣瞬間撲滅火花，Wi-Fi 閃燈恢復綠燈。",
            super: "雙人相生建立散熱迴路，順便替全區升速成滿格訊號！",
            harmony: "兩人用臨時跳線分散負荷，總算保住大家的追劇之夜。",
            gag: "老火想「以火攻火」重啟總閘，結果電箱順便烤熟了兩片吐司。",
          },
          gagTitle: "以火攻火烤吐司",
        },
        {
          id: "c7", element: "metal", kind: "comedy",
          title: "重金屬樂團半夜狂練團",
          desc: "隔壁貨櫃屋敲得震天響，剛哄睡雙胞胎的家長快崩潰。",
          grumbles: ["爸媽碎念：「拜託，寶寶眼睛剛剛才閉上五秒…」", "爸媽崩潰：「再敲大鼓我就要把音箱扔到衛星軌道！」"],
          lines: {
            perfect: "阿水架起水幕隔音簾把音波吸收掉，雙胞胎一覺到天亮！",
            counter: "老火熱融軟化過緊的鼓架鎖扣，吉他音箱瞬間降噪。",
            super: "雙人相生把震動轉成微弱發電，樂團還開心改練輕爵士！",
            harmony: "兩人用緩衝墊與好聲相勸，總算讓雙方握手言和。",
            gag: "阿金跑進去說「我懂金屬！」結果搶過吉他飆了段超響 solo。",
          },
          gagTitle: "技師亂入飆Solo",
        },
        {
          id: "c8", element: "water", kind: "comedy",
          title: "火星珍奶店珍珠桶爆管",
          desc: "全火星唯一手搖飲店炸開，走廊淹起黑糖珍珠海嘯。",
          grumbles: ["店員碎念：「我的黑糖波霸！這可是地球空運原料！」", "排隊客碎念：「鞋子黏在地上了，快派人來清啦！」"],
          lines: {
            perfect: "小木把黑糖水與珍珠回收做成溫室肥料，店員奉上五杯大杯！",
            counter: "大土秒速架起紅土圍堰止住珍珠洪流，鞋子保住了。",
            super: "雙人神技把珍珠過濾分類，現場辦起火星珍珠免費續杯！",
            harmony: "兩位隊員聯手舀完黑糖海嘯，雖然黏呼呼但超有成就感。",
            gag: "阿金拿扳手敲了兩下珍珠桶，噴出的黑糖直接把頭盔塗成焦糖色。",
          },
          gagTitle: "焦糖風味頭盔",
        },
      ],
    },
    en: {
      pageTitle: "Mars Jam: Five-Element Ship Redemption",
      roomShort: "Ramen Galley",
      roomFull: "Zero-G Ramen Galley",
      tierCounter: (tier) => `Gear ${tier}/4`,
      gagBtnLabel: "Gags",
      introTitle: "Mars Jam: Five-Element Ship Redemption",
      introSub: "Earth went haywire—you reached Mars, only to find every landing pad packed.",
      introDesc: "Your mothership is clamped for scrap! Five crewmates in Five-Element suits will learn step-by-step to help Mars neighbors and win back their first cabin.",
      introMotto: "\"The first 3 cards walk you through it—no chart memorizing needed!\"",
      startBtn: "Start Stage 1",
      dialCounterPill: (cEmoji, cName, pEmoji) => `${cEmoji}${cName} counters ${pEmoji} (OK)`,
      dialGenPill: (pEmoji, gEmoji, gName) => `${pEmoji} → ${gEmoji}${gName} (Perfect)`,
      dialIdleHint: "Tap any card—the dial shows who counters or transforms it.",
      dialCounterTag: "CNT",
      dialGenTag: "GEN",
      wxGuideTitle: "How to Read the Dial",
      wxGuideSub: "No memorizing! Tap any problem card and the corner dial marks both answers:",
      wxGuideGenLabel: "🟢 Solid Generate (Card → Crew) → Perfect!",
      wxGuideCntLabel: "🔵 Dashed Counter (Crew → Card) → Solved",
      wxGuideGagLabel: "😂 Wrong picks never fail—they unlock funny crew bloopers!",
      wxGuideDuoLabel: "⚡ Advanced: After card 4 you may pair 2 generating crew (optional)",
      wxGuideClose: "Got it!",
      radioReadyTitle: "Crew Radio Ready",
      radioReadyText: "Tap card → tap crew → press Launch!",
      tut1Tag: "Tutorial 1/3 · Counter (Solved)",
      tut1Text: "Sausage smoke! Check the dial: 💧Water counters 🔥Fire. Tap glowing 💧Aqua, then press Launch!",
      tut1CardHint: "💡 Tap glowing 💧Aqua below, then press Launch",
      tut2Tag: "Tutorial 2/3 · Generate (Perfect!)",
      tut2Text: "Nice! Now try Generate: 🌱Wood feeds 🔥Fire. Tap glowing 🔥Blaze to turn kelp into snacks!",
      tut2CardHint: "💡 Tap glowing 🔥Blaze below for a Perfect transform",
      tut3Tag: "Tutorial 3/3 · Try a Backfire Gag",
      tut3Text: "Wrong picks never lose! Tap glowing 🌱Woody and Launch to unlock your first blooper entry!",
      tut3CardHint: "💡 Send glowing 🌱Woody on purpose to see a funny backfire",
      tutDuoTag: "One-Time Tip · Duo Combo (Optional)",
      tutDuoText: "2 cards now appear at once! Try tapping both glowing crew (🪨Terra + ⚙️Jin) and Launch—or send 1 anytime.",
      tutDuoCardHint: "⚡ Optional tip: tap 🪨Terra + ⚙️Jin for a Duo Combo (never forced)",
      tutBadge: "Guide",
      advBadge: "Optional Tip",
      kindComedy: "Mars Comedy",
      kindCrisis: "Sci-Fi Crisis",
      selectedBadge: "✓ Selected",
      tapToSelect: "Tap to select",
      emptyWaiting: "Next Mars neighbor is knocking…",
      tutGlowTag: "Tap",
      synergyBadge: "Combo",
      dispatchBtnIdle: "🚀 Launch",
      dispatchBtnOne: (c) => `🚀 Send ${c}`,
      dispatchBtnDuo: "⚡ Launch Duo",
      statusNoCard: "Tap a problem card first",
      statusPickCrewSolo: "Tap 1 crew below, then Launch (drag = instant solo)",
      statusPickCrewFree: "Tap 1 crew & Launch (Advanced: 2 for combo)",
      statusReadySolo: (c) => `${c} ready — tap Launch to confirm`,
      statusReadyDuoGood: (a, b) => `⚡ Advanced Duo: ${a} + ${b} — tap Launch`,
      statusReadyDuoClash: (a, b) => `💥 Clashing pair: ${a} × ${b} (will backfire!)`,
      elements: { metal: "Metal", wood: "Wood", water: "Water", fire: "Fire", earth: "Earth" },
      crew: {
        metal: { name: "Jin", role: "Neat Tech" },
        wood:  { name: "Woody", role: "Zen Botanist" },
        water: { name: "Aqua", role: "Dry Plumber" },
        fire:  { name: "Blaze", role: "Torch Maniac" },
        earth: { name: "Terra", role: "Snack Sapper" },
      },
      outcomes: {
        perfect_solo:  { label: "🌟 Perfect!", parts: 3, cls: "is-perfect" },
        counter_solo:  { label: "✅ Solved", parts: 2, cls: "is-counter" },
        super_combo:   { label: "⚡ Perfect! (Duo)", parts: 4, cls: "is-perfect" },
        harmony_combo: { label: "🤝 Solved (Duo)", parts: 3, cls: "is-counter" },
        same_gag:      { label: "😂 Backfired!", parts: 1, cls: "is-gag" },
        backfire_gag:  { label: "😂 Backfired!", parts: 1, cls: "is-gag" },
        clash_gag:     { label: "💥 Backfired! (Clash)", parts: 1, cls: "is-gag" },
      },
      gagTitle: "Crew Bloopers Dex",
      gagSub: (n, total) => `Collected ${n} / ${total} bloopers (kept across replays)`,
      gagLockedTitle: "Undiscovered",
      gagLockedHint: "Try sending a mismatched element or clashing pair!",
      gagNewBadge: "New Blooper Saved!",
      settleTitle: "First Cabin Reclaimed!",
      settleSub: (tier, pct) => `Gear ${tier}/4 · Room ${pct}% complete`,
      settleStatsPerfect: "Perfect",
      settleStatsNormal: "Solved",
      settleStatsGags: "Bloopers",
      tierNames: ["Hull & Folding Table", "Boiler & Ramen Wall", "Potato Oven & Lamp", "Porthole & Crew Toast"],
      settleQuotes: [
        "\"Hey, at least we have a table for noodles tonight!\"",
        "\"Ramen shelf stocked! No more begging neighbors for hot water.\"",
        "\"Terra fired up the sweet-potato oven—the whole lot smells amazing!\"",
        "\"The porthole glows! Cheers to all five of us—this feels like home!\"",
      ],
      fakeAdBtn: "📺 Watch 10s Shady Mars Realtor Ad → Unlock Full Cabin",
      fakeAdDone: "✅ Full cabin unlocked! Ramen Galley is 100% finished!",
      fakeAdTitle: "Mock Sponsor: Shady Mars Realty",
      fakeAdSub: "Prototype fake ad only (no SDK connected)",
      fakeAdHeadline: "Zero-Down Mars Capsule Mansion!",
      fakeAdCopy: "Buy a toilet, get an oxygen pipe free—plus noisy rock neighbor tickets! Wait 3s to finish your cabin!",
      fakeAdWait: (s) => `Playing ad… ${s}s`,
      fakeAdClaim: "Unlock Full Cabin!",
      viewGagsBtn: "Open Bloopers",
      copyShareBtn: "Copy Score",
      copiedToast: "Copied! Ready to paste and share.",
      replayBtn: "Play Again (Keep Bloopers)",
      shareTemplate: (pct, gags, totalGags, perfects, normals, adUsed) =>
        `I reclaimed the Zero-G Ramen Galley in Mars Jam Stage 1!\nRoom: ${pct}%${adUsed ? " (sponsor max upgrade)" : ""} | Perfect: ${perfects} | Solved: ${normals} | Bloopers: ${gags}/${totalGags}.\nSuper chill with the corner Five-Element dial 😂`,
      clashTemplates: {
        g_clash_1: {
          title: "Classic Clash: Bickering Match",
          line: (a, b) => `${a} and ${b} countered each other mid-job. The Mars neighbor fixed it solo and tossed them a pity part.`,
        },
        g_clash_2: {
          title: "Duo Sabotage: Friendly Fire",
          line: (a, b) => `"Did you pair us on purpose?!" ${a} reversed ${b}'s gear. Total backfire, peak comedy.`,
        },
      },
      cards: [
        {
          id: "c1", element: "fire", kind: "comedy",
          title: "Engine-Grilled Mars Sausages",
          desc: "Next-bay neighbor used a thruster to grill; smoke alarms are screaming.",
          grumbles: ["Neighbor: \"My cheese sausages are turning to charcoal!\"", "Neighbor: \"Smoke hit the warden's desk—bye mothership!\""],
          lines: {
            perfect: "Terra soaked the excess heat to bake golden potatoes—huge hit!",
            counter: "Aqua blasted the thruster cool. Soggy sausage, clear air.",
            super: "Duo heat-recycling turned it into a hit Mars night-market stall!",
            harmony: "Crew rigged a hasty vent hood so everyone can breathe again.",
            gag: "Woody fanned it with a fern: \"Cap, you really sent a plant to fight fire?\"",
          },
          gagTitle: "Plant vs. Fire",
        },
        {
          id: "c2", element: "metal", kind: "comedy",
          title: "Rogue Vending Machine Spitting Scrap",
          desc: "It ate three Mars coins and pelts passersby with washers.",
          grumbles: ["Passerby: \"I wanted cold soda, not rusty bolts!\"", "Passerby: \"That machine just flipped me off!\""],
          lines: {
            perfect: "Aqua drained the static load—free drinks and spare parts popped out!",
            counter: "Blaze spot-welded the jammed coil. Quiet at last.",
            super: "Generating duo turned the surge into bonus Mars milk tea!",
            harmony: "Two heads calmed the panel and rescued the stuck coins.",
            gag: "Woody tried reasoning with it using a bonsai. Instant haircut.",
          },
          gagTitle: "Bonsai Diplomacy",
        },
        {
          id: "c3", element: "water", kind: "crisis",
          title: "Frozen O2 Pipe Bursting Water",
          desc: "A cold snap cracked the loop; the hall is now an ice rink.",
          grumbles: ["Warden: \"Move it or we're skating in parkas!\"", "Warden: \"There's an ice floe inside my coffee mug!\""],
          lines: {
            perfect: "Woody piped the leak straight into the greenhouse—instant bloom!",
            counter: "Terra stacked dry regolith sandbags to halt the flood.",
            super: "Duo built a slick hydroponic loop and won loud applause!",
            harmony: "Teammates diverted the chill and patched the seam dry.",
            gag: "Blaze hit it with a torch—congrats, the hall is now a steam sauna.",
          },
          gagTitle: "Corridor Sauna",
        },
        {
          id: "c4", element: "earth", kind: "comedy",
          title: "Illegal Sand-Castle Blocking Pad",
          desc: "Teens built a 3m selfie wall right in front of your ship hatch.",
          grumbles: ["Teen: \"Don't bump it! That took two hours!\"", "Guard: \"Clear the ramp or expect a towing fine!\""],
          lines: {
            perfect: "Jin refined ore straight from the red wall for shiny ship struts!",
            counter: "Woody wove quick vines to brace it sideways—still selfie-ready.",
            super: "Terra & Jin teamed up to sculpt a viral Mars windbreak arch!",
            harmony: "Crew moved the dirt peacefully between quick group photos.",
            gag: "Aqua tried hosing it down and got a full-helmet mud mask.",
          },
          gagTitle: "Red-Dust Facial",
        },
        {
          id: "c5", element: "wood", kind: "comedy",
          title: "Mutant Kelp Clogging Air Vents",
          desc: "Uncle's super algae crept into the office stealing iced coffee.",
          grumbles: ["Warden: \"It drank half my latte already!\"", "Uncle: \"Leave some—that's tonight's miso soup!\""],
          lines: {
            perfect: "Blaze crisped it into savory Mars seaweed snacks for everyone!",
            counter: "Jin trimmed the vent spotless and boxed Uncle's soup supply.",
            super: "Duo roasted excess kelp into biofuel packs—smells delicious!",
            harmony: "Team untangled the vines and rescued the coffee maker.",
            gag: "Aqua watered the vent by habit—the kelp doubled in size!",
          },
          gagTitle: "Kelp Turbo-Growth",
        },
        {
          id: "c6", element: "fire", kind: "crisis",
          title: "Solar Flare Overheating Breaker",
          desc: "Panels are glowing red and the whole district may lose Wi-Fi!",
          grumbles: ["Tenant: \"My stream buffered at 99% for 30 minutes!\"", "Tenant: \"No Wi-Fi is way worse than low oxygen!\""],
          lines: {
            perfect: "Terra strapped on ceramic heat-sink clay—cool and steady!",
            counter: "Aqua fogged the sparks away; the green Wi-Fi light returned.",
            super: "Duo wired a cooling loop that even boosted everyone's ping!",
            harmony: "Temporary jumpers spread the surge and saved movie night.",
            gag: "Blaze fought fire with fire and toasted two slices on the box.",
          },
          gagTitle: "Breaker Toast",
        },
        {
          id: "c7", element: "metal", kind: "comedy",
          title: "Midnight Heavy-Metal Jam Next Door",
          desc: "Containers rattle loudly while tired parents rock newborn twins.",
          grumbles: ["Parent: \"Their eyes just closed five seconds ago…\"", "Parent: \"One more drum solo and that amp enters orbit!\""],
          lines: {
            perfect: "Aqua hung a sound-damping water curtain—twins slept like rocks!",
            counter: "Blaze loosened the roaring rack bolts and calmed the volume.",
            super: "Duo converted the bass rumble into power and inspired soft jazz!",
            harmony: "Pads and polite chats finally struck a peaceful truce.",
            gag: "Jin yelled \"I know metal!\" and ripped an even louder guitar solo.",
          },
          gagTitle: "Uninvited Solo",
        },
        {
          id: "c8", element: "water", kind: "comedy",
          title: "Boba Shop Pearl-Vat Blowout",
          desc: "Mars's only milk-tea shop burst into a brown-sugar tapioca tide.",
          grumbles: ["Barista: \"My Earth-imported pearls are escaping!\"", "Queue: \"My boots are glued to the floor!\""],
          lines: {
            perfect: "Woody composted the syrup spill for greenhouse beds—five free cups!",
            counter: "Terra built a quick red-soil dike and saved everyone's boots.",
            super: "Duo sorted the pearls cleanly and sparked free Mars refills!",
            harmony: "Team scooped the sticky flood—messy hands, happy crowd.",
            gag: "Jin whacked the valve and glazed his helmet in caramel boba.",
          },
          gagTitle: "Caramel Helmet",
        },
      ],
    },
  };

  // --- Geometry for Circular Wuxing Dial (viewBox 0 0 118 118) ---
  const PENT_CX = 59;
  const PENT_CY = 59;
  const PENT_R = 38;
  const PENT_POS = {};
  ELEMENTS.forEach((el, idx) => {
    const angle = (-Math.PI / 2) + (idx * 2 * Math.PI) / 5;
    PENT_POS[el] = {
      x: +(PENT_CX + PENT_R * Math.cos(angle)).toFixed(1),
      y: +(PENT_CY + PENT_R * Math.sin(angle)).toFixed(1),
    };
  });

  // --- Audio (Web Audio API synth) ---
  let audioCtx = null;
  function ensureAudio() {
    if (!state.soundOn) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function playTone(freq, dur, type = "sine", vol = 0.06, delay = 0) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playSfx(kind) {
    if (!state.soundOn) return;
    if (kind === "tap") {
      playTone(520, 0.06, "triangle", 0.045);
    } else if (kind === "perfect" || kind === "super") {
      playTone(523.25, 0.12, "triangle", 0.06, 0);
      playTone(659.25, 0.12, "triangle", 0.06, 0.07);
      playTone(783.99, 0.2, "triangle", 0.065, 0.14);
      if (kind === "super") playTone(1046.5, 0.26, "sine", 0.065, 0.21);
    } else if (kind === "counter" || kind === "harmony") {
      playTone(440, 0.1, "triangle", 0.055, 0);
      playTone(587.33, 0.16, "triangle", 0.055, 0.08);
    } else if (kind === "gag") {
      playTone(300, 0.12, "sawtooth", 0.035, 0);
      playTone(215, 0.18, "sawtooth", 0.03, 0.09);
    } else if (kind === "settle") {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone(f, 0.24, "triangle", 0.055, i * 0.09));
    } else if (kind === "spawn") {
      playTone(360, 0.06, "sine", 0.03);
    }
  }

  function loadSavedGags() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_GAGS);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveGags(map) {
    try {
      localStorage.setItem(STORAGE_KEY_GAGS, JSON.stringify(map));
    } catch {
      // Safe no-op
    }
  }

  // --- State ---
  const state = {
    lang: "zh",
    soundOn: true,
    phase: "intro", // intro | playing | settled
    modalOpen: null, // null | 'gags' | 'wuxing' | 'ad'
    parts: 0,
    adClaimed: false,
    resolvedCount: 0,
    perfectCount: 0,
    normalCount: 0,
    duoTutorialDone: false,
    spawnQueue: [],
    activeCards: [], // { cardId, age, grumbleStage, resolving }
    nextSpawnIn: 3.5,
    crewCooldowns: { metal: 0, wood: 0, water: 0, fire: 0, earth: 0 },
    selectedCardId: null,
    selectedIds: [], // 0..1 during cards 1-3, 0..2 from card 4 onward
    dialManualEl: null,
    radio: { tag: "", tagCls: "", text: "", isTutorial: false },
    unlockedGags: loadSavedGags(),
    adTimer: null,
    rafId: null,
    lastTs: 0,
    drag: null,
  };

  const GAG_KEYS = ["c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8", "g_clash_1", "g_clash_2"];

  const $ = (id) => document.getElementById(id);
  const el = {
    roomShort: $("room-short-label"),
    roomTierLabel: $("room-tier-label"),
    progressFill: $("progress-fill"),
    cardCounter: $("card-counter"),
    gagBtn: $("gag-btn"),
    gagCount: $("gag-count"),
    gagBtnText: $("gag-btn-text"),
    soundBtn: $("sound-btn"),
    langBtn: $("lang-btn"),
    wuxingSvgWrap: $("wuxing-svg-wrap"),
    wxLegendRow: $("wx-legend-row"),
    radioBubble: $("radio-bubble"),
    radioTag: $("radio-tag"),
    radioText: $("radio-text"),
    cardsZone: $("cards-zone"),
    dispatchStatus: $("dispatch-status"),
    dispatchBtn: $("dispatch-btn"),
    crewDock: $("crew-dock"),
    toastLayer: $("toast-layer"),
    introOverlay: $("intro-overlay"),
    introTitle: $("intro-title"),
    introSub: $("intro-sub"),
    introDesc: $("intro-desc"),
    introMotto: $("intro-motto"),
    startBtn: $("start-btn"),
    settleOverlay: $("settle-overlay"),
    settleTitle: $("settle-title"),
    settleSub: $("settle-sub"),
    roomSvgWrap: $("room-svg-wrap"),
    tierChips: $("tier-chips"),
    settleQuote: $("settle-quote"),
    statPerfectVal: $("stat-perfect-val"),
    statPerfectLbl: $("stat-perfect-lbl"),
    statNormalVal: $("stat-normal-val"),
    statNormalLbl: $("stat-normal-lbl"),
    statGagsVal: $("stat-gags-val"),
    statGagsLbl: $("stat-gags-lbl"),
    fakeAdBtn: $("fake-ad-btn"),
    settleGagsBtn: $("settle-gags-btn"),
    copyShareBtn: $("copy-share-btn"),
    replayBtn: $("replay-btn"),
    gagOverlay: $("gag-overlay"),
    gagModalTitle: $("gag-modal-title"),
    gagModalSub: $("gag-modal-sub"),
    gagCloseBtn: $("gag-close-btn"),
    gagList: $("gag-list"),
    wxOverlay: $("wx-overlay"),
    wxModalTitle: $("wx-modal-title"),
    wxModalSub: $("wx-modal-sub"),
    wxCloseBtn: $("wx-close-btn"),
    wxGuideList: $("wx-guide-list"),
    wxGuideDoneBtn: $("wx-guide-done-btn"),
    adOverlay: $("ad-overlay"),
    adTitle: $("ad-title"),
    adSub: $("ad-sub"),
    adHeadline: $("ad-headline"),
    adCopy: $("ad-copy"),
    adFill: $("ad-fill"),
    adActionBtn: $("ad-action-btn"),
  };

  function t() {
    return I18N[state.lang];
  }

  function crewDisplay(id) {
    return `${ELEMENT_META[id].emoji}${t().crew[id].name}`;
  }

  function isSoloTutorialPhase() {
    return state.resolvedCount < 3;
  }

  function maxSelectableCrew() {
    return isSoloTutorialPhase() ? 1 : 2;
  }

  function getTutorialGuideForCard(cardId) {
    if (state.resolvedCount === 0 && cardId === "c1") {
      return {
        badge: t().tutBadge,
        tag: t().tut1Tag,
        text: t().tut1Text,
        cardHint: t().tut1CardHint,
        glowCrew: ["water"],
      };
    }
    if (state.resolvedCount === 1 && cardId === "c5") {
      return {
        badge: t().tutBadge,
        tag: t().tut2Tag,
        text: t().tut2Text,
        cardHint: t().tut2CardHint,
        glowCrew: ["fire"],
      };
    }
    if (state.resolvedCount === 2 && cardId === "c2") {
      return {
        badge: t().tutBadge,
        tag: t().tut3Tag,
        text: t().tut3Text,
        cardHint: t().tut3CardHint,
        glowCrew: ["wood"],
      };
    }
    if (!state.duoTutorialDone && cardId === "c4") {
      return {
        badge: t().advBadge,
        tag: t().tutDuoTag,
        text: t().tutDuoText,
        cardHint: t().tutDuoCardHint,
        glowCrew: ["earth", "metal"],
      };
    }
    return null;
  }

  function getSelectedCardObj() {
    if (!state.selectedCardId) return null;
    const slot = state.activeCards.find((s) => s.cardId === state.selectedCardId && !s.resolving);
    if (!slot) return null;
    return t().cards.find((c) => c.id === slot.cardId) || null;
  }

  function ensureValidSelectedCard() {
    const valid = state.activeCards.filter((s) => !s.resolving);
    if (valid.length === 0) {
      state.selectedCardId = null;
      return;
    }
    if (!valid.some((s) => s.cardId === state.selectedCardId)) {
      state.selectedCardId = valid[0].cardId;
      state.dialManualEl = null;
    }
  }

  // --- Wuxing Engine ---
  function resolveDispatch(problemEl, crewIds) {
    if (crewIds.length === 1) {
      const a = crewIds[0];
      if (GENERATES[problemEl] === a) return { type: "perfect_solo" };
      if (COUNTERS[a] === problemEl) return { type: "counter_solo" };
      if (a === problemEl) return { type: "same_gag" };
      return { type: "backfire_gag" };
    }
    const [a1, a2] = crewIds;
    if (GENERATES[a1] === a2 || GENERATES[a2] === a1) {
      const boosted = GENERATES[a1] === a2 ? a2 : a1;
      if (GENERATES[problemEl] === boosted || COUNTERS[boosted] === problemEl) {
        return { type: "super_combo", boosted };
      }
      return { type: "harmony_combo", boosted };
    }
    return { type: "clash_gag" };
  }

  function getPairRelation(a1, a2) {
    return GENERATES[a1] === a2 || GENERATES[a2] === a1 ? "generate" : "clash";
  }

  function getRoomTier(parts) {
    if (state.adClaimed || parts >= 20) return 4;
    if (parts >= 15) return 3;
    if (parts >= 10) return 2;
    return 1;
  }

  // --- SVG Artwork ---
  function helmetSvg(elId) {
    const colors = {
      metal: { suit: "#d69e2e", trim: "#975a16", visor: "#2d3748", glass: "#f6e05e" },
      wood:  { suit: "#2f9e6b", trim: "#1c6b47", visor: "#1e322a", glass: "#9ee6c0" },
      water: { suit: "#2b8ac6", trim: "#185b86", visor: "#172d3d", glass: "#9fd6fa" },
      fire:  { suit: "#e05a2b", trim: "#a33513", visor: "#381c14", glass: "#fdb89a" },
      earth: { suit: "#b36b37", trim: "#75411c", visor: "#2f1e12", glass: "#f2c9a6" },
    }[elId];
    return `<svg class="crew-helmet" viewBox="0 0 48 48" aria-hidden="true">
      <rect x="11" y="34" width="26" height="11" rx="5" fill="${colors.suit}" stroke="${colors.trim}" stroke-width="2"/>
      <rect x="16" y="36" width="16" height="4" rx="2" fill="${colors.trim}" opacity="0.45"/>
      <circle cx="24" cy="21" r="15" fill="${colors.suit}" stroke="${colors.trim}" stroke-width="2.2"/>
      <circle cx="24" cy="21" r="11" fill="${colors.visor}"/>
      <path d="M16 17c1.5-3.5 5-5.5 8.5-5" stroke="${colors.glass}" stroke-width="2.6" stroke-linecap="round" fill="none" opacity="0.9"/>
      <circle cx="31" cy="24" r="1.8" fill="${colors.glass}" opacity="0.7"/>
      <circle cx="24" cy="5.5" r="2.2" fill="${colors.trim}"/>
    </svg>`;
  }

  function buildIntroSvg() {
    return `<svg viewBox="0 0 380 128" width="100%" height="128" role="img" aria-label="Clamped mothership on overcrowded Mars">
      <rect x="0" y="0" width="380" height="128" fill="#4f291c"/>
      <circle cx="48" cy="28" r="14" fill="#e9b27a" opacity="0.85"/>
      <circle cx="110" cy="20" r="2" fill="#f7e8d0"/>
      <circle cx="220" cy="18" r="2.4" fill="#f7e8d0"/>
      <circle cx="310" cy="28" r="2" fill="#f7e8d0"/>
      <path d="M0 94 Q95 78 190 92 T380 86 L380 128 L0 128 Z" fill="#9e4d2d"/>
      <path d="M0 108 Q120 98 240 109 T380 103 L380 128 L0 128 Z" fill="#7c381f"/>
      <rect x="24" y="64" width="44" height="30" rx="8" fill="#7c6352"/>
      <rect x="74" y="70" width="36" height="26" rx="7" fill="#635147"/>
      <rect x="278" y="66" width="42" height="28" rx="8" fill="#6e5a4d"/>
      <rect x="326" y="60" width="38" height="34" rx="8" fill="#7c6352"/>
      <g transform="translate(132,32)">
        <rect x="0" y="20" width="116" height="44" rx="18" fill="#f3e9dc" stroke="#3a2d23" stroke-width="2.5"/>
        <path d="M22 20 L40 6 L76 6 L94 20 Z" fill="#c94e26" stroke="#3a2d23" stroke-width="2"/>
        <circle cx="36" cy="42" r="7" fill="#56aee8" stroke="#3a2d23" stroke-width="2"/>
        <circle cx="62" cy="42" r="7" fill="#56aee8" stroke="#3a2d23" stroke-width="2"/>
        <circle cx="88" cy="42" r="7" fill="#56aee8" stroke="#3a2d23" stroke-width="2"/>
        <rect x="50" y="48" width="18" height="28" rx="4" fill="#e3a745" stroke="#3a2d23" stroke-width="2"/>
        <rect x="36" y="70" width="46" height="9" rx="3" fill="#b7791f" stroke="#3a2d23" stroke-width="2"/>
      </g>
      <circle cx="144" cy="106" r="8" fill="#d69e2e" stroke="#2a211b" stroke-width="1.5"/>
      <circle cx="168" cy="106" r="8" fill="#2f9e6b" stroke="#2a211b" stroke-width="1.5"/>
      <circle cx="192" cy="106" r="8" fill="#2b8ac6" stroke="#2a211b" stroke-width="1.5"/>
      <circle cx="216" cy="106" r="8" fill="#e05a2b" stroke="#2a211b" stroke-width="1.5"/>
      <circle cx="240" cy="106" r="8" fill="#b36b37" stroke="#2a211b" stroke-width="1.5"/>
      <text x="190" y="25" text-anchor="middle" fill="#fdebe5" font-size="15" font-weight="800">${state.lang === "zh" ? "火星扣留場 · 滿位!" : "MARS LOT FULL!"}</text>
    </svg>`;
  }

  // Corner Wuxing Dial: when a problem card P is selected, marks:
  // - Counterer (COUNTERED_BY[P] -> P) with blue arrow & "剋"
  // - Generator/Transformer (P -> GENERATES[P]) with green arrow & "生"
  function getDialTargetElement() {
    if (state.dialManualEl) return state.dialManualEl;
    const card = getSelectedCardObj();
    return card ? card.element : null;
  }

  function renderWuxingDial() {
    const targetEl = getDialTargetElement();
    const counterEl = targetEl ? COUNTERED_BY[targetEl] : null; // counterEl counters targetEl
    const genOutEl = targetEl ? GENERATES[targetEl] : null;     // targetEl generates genOutEl (perfect!)

    // Outer generating arrows (clockwise: from -> GENERATES[from])
    let genEdges = "";
    ELEMENTS.forEach((from) => {
      const to = GENERATES[from];
      const p1 = PENT_POS[from];
      const p2 = PENT_POS[to];
      const isHi = targetEl && from === targetEl && to === genOutEl;
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy);
      const sx = p1.x + (dx / len) * 15;
      const sy = p1.y + (dy / len) * 15;
      const ex = p2.x - (dx / len) * 17;
      const ey = p2.y - (dy / len) * 17;
      genEdges += `<line class="wx-edge" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${isHi ? "var(--success)" : "var(--border-strong)"}" stroke-width="${isHi ? "3.2" : "1.5"}" stroke-opacity="${!targetEl ? "0.65" : isHi ? "1" : "0.18"}" marker-end="${isHi ? "url(#arrow-gen-hi)" : "url(#arrow-gen)"}"/>`;
    });

    // Inner countering star lines (from -> COUNTERS[from])
    let cntEdges = "";
    ELEMENTS.forEach((from) => {
      const to = COUNTERS[from];
      const p1 = PENT_POS[from];
      const p2 = PENT_POS[to];
      const isHi = targetEl && from === counterEl && to === targetEl;
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy);
      const sx = p1.x + (dx / len) * 15;
      const sy = p1.y + (dy / len) * 15;
      const ex = p2.x - (dx / len) * 17;
      const ey = p2.y - (dy / len) * 17;
      cntEdges += `<line class="wx-edge" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${isHi ? "var(--info)" : "var(--border-strong)"}" stroke-width="${isHi ? "3" : "1.1"}" stroke-dasharray="${isHi ? "none" : "3 3"}" stroke-opacity="${!targetEl ? "0.4" : isHi ? "1" : "0.12"}" ${isHi ? "marker-end=\"url(#arrow-cnt-hi)\"" : ""}/>`;
    });

    let nodes = "";
    ELEMENTS.forEach((elId) => {
      const p = PENT_POS[elId];
      const meta = ELEMENT_META[elId];
      const isTarget = targetEl === elId;
      const isCounter = counterEl === elId;
      const isGenOut = genOutEl === elId;
      const isRelated = !targetEl || isTarget || isCounter || isGenOut;
      const strokeCol = isTarget
        ? "var(--primary)"
        : isGenOut
        ? "var(--success)"
        : isCounter
        ? "var(--info)"
        : "var(--border-strong)";
      const sw = isTarget || isGenOut || isCounter ? "2.8" : "1.4";

      // Small visual tag on counter/gen nodes inside dial (font-size 14 on 118 viewBox stays >= 12.3px on 104px dial)
      let tagBadge = "";
      if (isCounter) {
        tagBadge = `<circle cx="${p.x + 11}" cy="${p.y - 10}" r="10.5" fill="var(--info)"/>
          <text x="${p.x + 11}" y="${p.y - 5.5}" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="900">${t().dialCounterTag.slice(0, 1)}</text>`;
      } else if (isGenOut) {
        tagBadge = `<circle cx="${p.x + 11}" cy="${p.y - 10}" r="10.5" fill="var(--success)"/>
          <text x="${p.x + 11}" y="${p.y - 5.5}" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="900">${t().dialGenTag.slice(0, 1)}</text>`;
      }

      nodes += `<g class="wx-node ${isTarget ? "is-active" : ""} ${!isRelated ? "is-dim" : ""}" data-wx-node="${elId}">
        <circle cx="${p.x}" cy="${p.y}" r="13.5" fill="${meta.bg}" stroke="${strokeCol}" stroke-width="${sw}"/>
        <text x="${p.x}" y="${p.y + 5.5}" text-anchor="middle" font-size="16" dominant-baseline="auto">${meta.emoji}</text>
        ${tagBadge}
      </g>`;
    });

    el.wuxingSvgWrap.innerHTML = `<svg class="wuxing-svg" viewBox="0 0 118 118" role="img" aria-label="Corner Five-Element dial">
      <defs>
        <marker id="arrow-gen" markerWidth="6" markerHeight="6" refX="4.5" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="var(--border-strong)"/>
        </marker>
        <marker id="arrow-gen-hi" markerWidth="6" markerHeight="6" refX="4.5" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="var(--success)"/>
        </marker>
        <marker id="arrow-cnt-hi" markerWidth="6" markerHeight="6" refX="4.5" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="var(--info)"/>
        </marker>
      </defs>
      ${cntEdges}
      ${genEdges}
      ${nodes}
    </svg>`;

    el.wuxingSvgWrap.querySelectorAll("[data-wx-node]").forEach((node) => {
      node.addEventListener("click", () => {
        const clicked = node.getAttribute("data-wx-node");
        playSfx("tap");
        state.dialManualEl = state.dialManualEl === clicked ? null : clicked;
        renderWuxingDial();
        renderWxLegend();
      });
    });
  }

  function renderWxLegend() {
    const targetEl = getDialTargetElement();
    if (!targetEl) {
      el.wxLegendRow.innerHTML = `<span class="wx-pill wx-pill-hint">${t().dialIdleHint}</span>`;
      return;
    }
    const cEl = COUNTERED_BY[targetEl];
    const gEl = GENERATES[targetEl];
    el.wxLegendRow.innerHTML = `
      <span class="wx-pill wx-pill-cnt">${t().dialCounterPill(ELEMENT_META[cEl].emoji, t().elements[cEl], ELEMENT_META[targetEl].emoji)}</span>
      <span class="wx-pill wx-pill-gen">${t().dialGenPill(ELEMENT_META[targetEl].emoji, ELEMENT_META[gEl].emoji, t().elements[gEl])}</span>
    `;
  }

  function buildRoomSvg(parts) {
    const tier = getRoomTier(parts);
    const t2 = tier >= 2;
    const t3 = tier >= 3;
    const t4 = tier >= 4;
    return `<svg viewBox="0 0 380 185" width="100%" height="185" role="img" aria-label="Zero-G Ramen Galley">
      <rect x="0" y="0" width="380" height="185" fill="#e8ddd0"/>
      <rect x="14" y="14" width="352" height="157" rx="22" fill="#f7efe5" stroke="#5b4638" stroke-width="4"/>
      <line x1="14" y1="138" x2="366" y2="138" stroke="#9e826c" stroke-width="3"/>
      <rect x="18" y="139" width="344" height="28" rx="4" fill="#d9c3ac"/>
      <rect x="128" y="114" width="124" height="10" rx="4" fill="#b36b37" stroke="#5b4638" stroke-width="2"/>
      <line x1="146" y1="124" x2="146" y2="148" stroke="#5b4638" stroke-width="4"/>
      <line x1="234" y1="124" x2="234" y2="148" stroke="#5b4638" stroke-width="4"/>
      <polygon points="178,100 202,100 198,114 182,114" fill="#e05a2b" stroke="#5b4638" stroke-width="1.5"/>
      <line x1="184" y1="92" x2="196" y2="103" stroke="#5b4638" stroke-width="2"/>
      <g opacity="${t2 ? "1" : "0.14"}">
        <rect x="34" y="54" width="76" height="82" rx="8" fill="#d7c2aa" stroke="#5b4638" stroke-width="2"/>
        <line x1="34" y1="80" x2="110" y2="80" stroke="#5b4638" stroke-width="2"/>
        <line x1="34" y1="106" x2="110" y2="106" stroke="#5b4638" stroke-width="2"/>
        <rect x="42" y="61" width="16" height="17" rx="2" fill="#e05a2b"/>
        <rect x="63" y="61" width="16" height="17" rx="2" fill="#d69e2e"/>
        <rect x="84" y="61" width="16" height="17" rx="2" fill="#2f9e6b"/>
        <rect x="42" y="87" width="16" height="17" rx="2" fill="#2b8ac6"/>
        <rect x="63" y="87" width="16" height="17" rx="2" fill="#e05a2b"/>
        <rect x="84" y="87" width="16" height="17" rx="2" fill="#d69e2e"/>
        <rect x="118" y="82" width="32" height="54" rx="6" fill="#edf2f7" stroke="#5b4638" stroke-width="2"/>
        <rect x="124" y="92" width="20" height="18" rx="3" fill="#56aee8"/>
        <circle cx="134" cy="122" r="4" fill="#e05a2b"/>
      </g>
      <g opacity="${t3 ? "1" : "0.14"}">
        <polygon points="150,24 230,24 270,136 110,136" fill="#f6c453" opacity="0.22"/>
        <line x1="190" y1="14" x2="190" y2="34" stroke="#5b4638" stroke-width="3"/>
        <path d="M168 42 Q190 24 212 42 Z" fill="#e3a745" stroke="#5b4638" stroke-width="2"/>
        <circle cx="190" cy="44" r="6" fill="#fff5cc"/>
        <rect x="278" y="88" width="66" height="48" rx="10" fill="#b36b37" stroke="#5b4638" stroke-width="2.2"/>
        <rect x="290" y="102" width="42" height="22" rx="4" fill="#3a2216"/>
        <ellipse cx="305" cy="116" rx="9" ry="5" fill="#e07a3d"/>
        <ellipse cx="320" cy="116" rx="8" ry="4.5" fill="#f09a4a"/>
      </g>
      <g opacity="${t4 ? "1" : "0.14"}">
        <circle cx="190" cy="78" r="24" fill="#3a1e16" stroke="#5b4638" stroke-width="4"/>
        <circle cx="182" cy="72" r="2" fill="#fff5cc"/>
        <circle cx="201" cy="68" r="1.8" fill="#fff5cc"/>
        <circle cx="194" cy="86" r="12" fill="#c94e26" opacity="0.85"/>
        <rect x="242" y="100" width="22" height="14" rx="3" fill="#c97240" stroke="#5b4638" stroke-width="1.5"/>
        <path d="M249 100 Q245 84 242 78 M253 100 Q253 82 256 76 M258 100 Q262 86 266 82" stroke="#2f9e6b" stroke-width="3" fill="none" stroke-linecap="round"/>
        <circle cx="140" cy="156" r="10" fill="#d69e2e" stroke="#2a211b" stroke-width="1.8"/>
        <circle cx="165" cy="156" r="10" fill="#2f9e6b" stroke="#2a211b" stroke-width="1.8"/>
        <circle cx="190" cy="156" r="10" fill="#2b8ac6" stroke="#2a211b" stroke-width="1.8"/>
        <circle cx="215" cy="156" r="10" fill="#e05a2b" stroke="#2a211b" stroke-width="1.8"/>
        <circle cx="240" cy="156" r="10" fill="#b36b37" stroke="#2a211b" stroke-width="1.8"/>
      </g>
      <rect x="82" y="18" width="216" height="26" rx="13" fill="#3a2d23" opacity="0.86"/>
      <text x="190" y="36" text-anchor="middle" fill="#fffaf3" font-size="15" font-weight="800">${t().roomFull} · ${tier}/4</text>
    </svg>`;
  }

  // --- Rendering ---
  function renderHeader() {
    const tier = getRoomTier(state.parts);
    const pct = state.adClaimed ? 100 : Math.min(100, Math.round((state.parts / TARGET_PARTS) * 100));
    el.roomShort.textContent = t().roomShort;
    el.roomTierLabel.textContent = t().tierCounter(tier);
    el.progressFill.style.width = `${pct}%`;
    el.cardCounter.textContent = `${state.resolvedCount}/${STAGE_ORDER.length}`;
    el.gagBtnText.textContent = t().gagBtnLabel;
    el.gagCount.textContent = `${Object.keys(state.unlockedGags).length}`;
    el.soundBtn.textContent = state.soundOn ? "🔊" : "🔇";
    el.langBtn.textContent = state.lang === "zh" ? "EN" : "中";
  }

  function renderRadio() {
    const selCard = getSelectedCardObj();
    const tut = selCard ? getTutorialGuideForCard(selCard.id) : null;

    // Show tutorial instruction cleanly when on tutorial cards & before next dispatch overrides
    if (tut && !state.radio.overrideUntilNextCard) {
      el.radioBubble.className = "radio-bubble is-tutorial";
      el.radioTag.textContent = tut.tag;
      el.radioTag.className = "radio-tag is-tutorial";
      el.radioText.textContent = tut.text;
      return;
    }

    el.radioBubble.className = "radio-bubble";
    if (!state.radio.text) {
      el.radioTag.textContent = t().radioReadyTitle;
      el.radioTag.className = "radio-tag";
      el.radioText.textContent = t().radioReadyText;
      return;
    }
    el.radioTag.textContent = state.radio.tag;
    el.radioTag.className = `radio-tag ${state.radio.tagCls}`;
    el.radioText.textContent = state.radio.text;
  }

  function renderDispatchBar() {
    const selCard = getSelectedCardObj();
    const canLaunch = Boolean(selCard && state.selectedIds.length > 0);
    el.dispatchBtn.disabled = !canLaunch;

    if (!selCard) {
      el.dispatchStatus.textContent = t().statusNoCard;
      el.dispatchStatus.className = "dispatch-status";
      el.dispatchBtn.textContent = t().dispatchBtnIdle;
      return;
    }

    if (state.selectedIds.length === 0) {
      el.dispatchStatus.textContent = isSoloTutorialPhase() ? t().statusPickCrewSolo : t().statusPickCrewFree;
      el.dispatchStatus.className = "dispatch-status";
      el.dispatchBtn.textContent = t().dispatchBtnIdle;
    } else if (state.selectedIds.length === 1) {
      const c = crewDisplay(state.selectedIds[0]);
      el.dispatchStatus.textContent = t().statusReadySolo(c);
      el.dispatchStatus.className = "dispatch-status is-good";
      el.dispatchBtn.textContent = t().dispatchBtnOne(t().crew[state.selectedIds[0]].name);
    } else {
      const [a, b] = state.selectedIds;
      if (getPairRelation(a, b) === "generate") {
        el.dispatchStatus.textContent = t().statusReadyDuoGood(crewDisplay(a), crewDisplay(b));
        el.dispatchStatus.className = "dispatch-status is-super";
      } else {
        el.dispatchStatus.textContent = t().statusReadyDuoClash(crewDisplay(a), crewDisplay(b));
        el.dispatchStatus.className = "dispatch-status is-clash";
      }
      el.dispatchBtn.textContent = t().dispatchBtnDuo;
    }
  }

  function renderCards() {
    const visible = state.activeCards;
    if (visible.length === 0) {
      el.cardsZone.innerHTML = `<div class="cards-empty"><span>${t().emptyWaiting}</span></div>`;
      return;
    }

    el.cardsZone.innerHTML = visible
      .map((slot) => {
        const card = t().cards.find((c) => c.id === slot.cardId);
        const meta = ELEMENT_META[card.element];
        const isSel = state.selectedCardId === card.id && !slot.resolving;
        const tut = getTutorialGuideForCard(card.id);

        const cls = [
          "problem-card",
          isSel ? "is-selected-card" : "",
          slot.resolving ? "is-resolving" : "",
        ]
          .filter(Boolean)
          .join(" ");

        const kindText = tut ? tut.badge : card.kind === "crisis" ? t().kindCrisis : t().kindComedy;
        const kindCls = tut ? "card-kind is-tut" : card.kind === "crisis" ? "card-kind is-crisis" : "card-kind";

        const grumbleHtml =
          slot.grumbleStage > 0
            ? `<div class="grumble-bubble ${slot.grumbleStage >= 2 ? "is-urgent" : ""}">${card.grumbles[slot.grumbleStage - 1]}</div>`
            : "";

        const tutHintHtml = tut ? `<div class="card-tut-hint">${tut.cardHint}</div>` : "";

        return `<article class="${cls}" data-card-id="${card.id}" data-el="${card.element}" role="button" tabindex="0" aria-pressed="${isSel}">
          <div class="card-el-col el-${card.element}-badge">
            <span class="card-el-emoji">${meta.emoji}</span>
            <span class="card-el-name">${t().elements[card.element]}</span>
          </div>
          <div class="card-body">
            <div class="card-meta-row">
              <span class="${kindCls}">${kindText}</span>
              ${isSel ? `<span class="card-selected-badge">${t().selectedBadge}</span>` : `<span class="card-unselected-hint">${t().tapToSelect}</span>`}
            </div>
            <div class="card-title">${card.title}</div>
            <div class="card-desc">${card.desc}</div>
            ${tutHintHtml}
            ${grumbleHtml}
          </div>
        </article>`;
      })
      .join("");

    el.cardsZone.querySelectorAll("[data-card-id]").forEach((node) => {
      node.addEventListener("click", () => onCardTap(node.getAttribute("data-card-id")));
    });
  }

  function renderCrewDock() {
    const selCard = getSelectedCardObj();
    const tut = selCard ? getTutorialGuideForCard(selCard.id) : null;
    const glowList = tut ? tut.glowCrew : [];
    const allowDuo = !isSoloTutorialPhase();
    const singleSel = allowDuo && state.selectedIds.length === 1 ? state.selectedIds[0] : null;

    el.crewDock.innerHTML = CREW_ORDER.map((id) => {
      const cd = state.crewCooldowns[id];
      const onCd = cd > 0;
      const isSelected = state.selectedIds.includes(id);
      const isTutGlow = !onCd && !isSelected && glowList.includes(id);
      const isSynergy =
        !onCd &&
        !isSelected &&
        !isTutGlow &&
        singleSel &&
        singleSel !== id &&
        getPairRelation(singleSel, id) === "generate";

      const cls = [
        "crew-btn",
        isSelected ? "is-selected" : "",
        isTutGlow ? "is-tut-glow" : "",
        isSynergy ? "is-synergy" : "",
        onCd ? "is-cooldown" : "",
      ]
        .filter(Boolean)
        .join(" ");

      const pct = onCd ? Math.min(100, (cd / COOLDOWN_SEC) * 100) : 0;

      const topBadge = isTutGlow
        ? `<span class="crew-badge-tag is-tut">${t().tutGlowTag}</span>`
        : isSynergy
        ? `<span class="crew-badge-tag">${t().synergyBadge}</span>`
        : "";

      return `<button type="button" class="${cls}" data-crew-id="${id}" data-el="${id}" aria-pressed="${isSelected}" ${onCd ? "aria-disabled=\"true\"" : ""}>
        ${topBadge}
        ${helmetSvg(id)}
        <span class="crew-name">${t().crew[id].name}</span>
        <span class="crew-el">${ELEMENT_META[id].emoji}${t().elements[id]}</span>
        ${onCd ? `<div class="cd-overlay"><div class="cd-fill" style="height:${pct.toFixed(1)}%"></div><span class="cd-text">${cd.toFixed(1)}s</span></div>` : ""}
      </button>`;
    }).join("");

    el.crewDock.querySelectorAll("[data-crew-id]").forEach((btn) => {
      btn.addEventListener("pointerdown", onCrewPointerDown);
    });
  }

  function updateCooldownDomOnly() {
    el.crewDock.querySelectorAll("[data-crew-id]").forEach((btn) => {
      const id = btn.getAttribute("data-crew-id");
      const cd = state.crewCooldowns[id];
      const textEl = btn.querySelector(".cd-text");
      const fillEl = btn.querySelector(".cd-fill");
      if (cd > 0 && textEl && fillEl) {
        textEl.textContent = `${cd.toFixed(1)}s`;
        fillEl.style.height = `${Math.min(100, (cd / COOLDOWN_SEC) * 100).toFixed(1)}%`;
      }
    });
  }

  function showToast(text, cls) {
    const div = document.createElement("div");
    div.className = `dispatch-toast ${cls || ""}`;
    div.textContent = text;
    el.toastLayer.appendChild(div);
    setTimeout(() => div.remove(), 1400);
  }

  // --- Unified Tap Interactions (Card -> Crew -> Confirm Launch) ---
  function onCardTap(cardId) {
    if (state.phase !== "playing" || state.modalOpen) return;
    const slot = state.activeCards.find((s) => s.cardId === cardId && !s.resolving);
    if (!slot) return;
    playSfx("tap");
    state.selectedCardId = cardId;
    state.dialManualEl = null;
    renderAllPlayUI();
  }

  function onCrewTap(id) {
    if (state.phase !== "playing" || state.modalOpen) return;
    if (state.crewCooldowns[id] > 0) {
      playSfx("tap");
      return;
    }
    ensureValidSelectedCard();
    playSfx("tap");
    state.dialManualEl = null;

    const maxSel = maxSelectableCrew();
    const idx = state.selectedIds.indexOf(id);
    if (idx >= 0) {
      state.selectedIds.splice(idx, 1);
    } else if (maxSel === 1) {
      state.selectedIds = [id];
    } else if (state.selectedIds.length >= 2) {
      state.selectedIds.shift();
      state.selectedIds.push(id);
    } else {
      state.selectedIds.push(id);
    }
    renderAllPlayUI();
  }

  function onConfirmDispatch() {
    if (state.phase !== "playing" || state.modalOpen) return;
    const selCard = getSelectedCardObj();
    if (!selCard || state.selectedIds.length === 0) return;
    const squad = state.selectedIds.slice();
    state.selectedIds = [];
    dispatchCrew(selCard.id, squad);
  }

  // --- Drag-and-Drop Shortcut = Immediate Solo Dispatch (no 1.5s staging!) ---
  function onCrewPointerDown(e) {
    if (state.phase !== "playing" || state.modalOpen) return;
    const crewId = e.currentTarget.getAttribute("data-crew-id");
    if (!crewId || state.crewCooldowns[crewId] > 0) return;

    ensureAudio();
    e.preventDefault();
    state.drag = {
      crewId,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      ghostEl: null,
      hoverCardId: null,
    };

    window.addEventListener("pointermove", onGlobalPointerMove, { passive: false });
    window.addEventListener("pointerup", onGlobalPointerUp);
    window.addEventListener("pointercancel", onGlobalPointerUp);
  }

  function hitTestCard(x, y) {
    for (const c of el.cardsZone.querySelectorAll("[data-card-id]")) {
      const r = c.getBoundingClientRect();
      if (x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom + 8) {
        return c.getAttribute("data-card-id");
      }
    }
    return null;
  }

  function onGlobalPointerMove(e) {
    if (!state.drag || e.pointerId !== state.drag.pointerId) return;
    const dist = Math.hypot(e.clientX - state.drag.startX, e.clientY - state.drag.startY);
    if (!state.drag.moved && dist >= 10) {
      state.drag.moved = true;
      const ghost = document.createElement("div");
      ghost.className = "drag-ghost";
      ghost.innerHTML = `${helmetSvg(state.drag.crewId)}<span class="crew-name">${t().crew[state.drag.crewId].name}</span>`;
      document.body.appendChild(ghost);
      state.drag.ghostEl = ghost;
    }
    if (state.drag.moved) {
      e.preventDefault();
      state.drag.ghostEl.style.left = `${e.clientX}px`;
      state.drag.ghostEl.style.top = `${e.clientY}px`;
      const overId = hitTestCard(e.clientX, e.clientY);
      if (overId !== state.drag.hoverCardId) {
        state.drag.hoverCardId = overId;
        el.cardsZone.querySelectorAll("[data-card-id]").forEach((node) => {
          node.classList.toggle("is-drop-hover", node.getAttribute("data-card-id") === overId);
        });
      }
    }
  }

  function onGlobalPointerUp(e) {
    if (!state.drag || e.pointerId !== state.drag.pointerId) return;
    const drag = state.drag;
    state.drag = null;

    window.removeEventListener("pointermove", onGlobalPointerMove);
    window.removeEventListener("pointerup", onGlobalPointerUp);
    window.removeEventListener("pointercancel", onGlobalPointerUp);

    if (drag.ghostEl) drag.ghostEl.remove();
    el.cardsZone.querySelectorAll(".is-drop-hover").forEach((n) => n.classList.remove("is-drop-hover"));

    if (!drag.moved) {
      onCrewTap(drag.crewId);
      return;
    }

    const dropCardId = hitTestCard(e.clientX, e.clientY);
    if (!dropCardId) return;
    const slot = state.activeCards.find((s) => s.cardId === dropCardId && !s.resolving);
    if (!slot) return;

    // Immediate solo dispatch on drag-and-drop!
    state.selectedIds = state.selectedIds.filter((cid) => cid !== drag.crewId);
    state.selectedCardId = dropCardId;
    dispatchCrew(dropCardId, [drag.crewId]);
  }

  function unlockGag(key, payload) {
    if (state.unlockedGags[key]) return false;
    state.unlockedGags[key] = payload;
    saveGags(state.unlockedGags);
    return true;
  }

  function dispatchCrew(cardId, crewIds) {
    const slot = state.activeCards.find((s) => s.cardId === cardId);
    if (!slot || slot.resolving) return;
    const card = t().cards.find((c) => c.id === cardId);
    const res = resolveDispatch(card.element, crewIds);
    const out = t().outcomes[res.type];

    state.parts += out.parts;
    if (res.type === "perfect_solo" || res.type === "super_combo") {
      state.perfectCount += 1;
    } else if (res.type === "counter_solo" || res.type === "harmony_combo") {
      state.normalCount += 1;
    }

    if (cardId === "c4" || crewIds.length === 2) {
      state.duoTutorialDone = true;
    }

    // Consistent gentle 3s cooldown
    crewIds.forEach((cid) => {
      state.crewCooldowns[cid] = COOLDOWN_SEC;
    });

    let radioLine = "";
    let newlyUnlocked = false;
    if (res.type === "perfect_solo") {
      radioLine = card.lines.perfect;
      playSfx("perfect");
    } else if (res.type === "counter_solo") {
      radioLine = card.lines.counter;
      playSfx("counter");
    } else if (res.type === "super_combo") {
      radioLine = card.lines.super;
      playSfx("super");
    } else if (res.type === "harmony_combo") {
      radioLine = card.lines.harmony;
      playSfx("harmony");
    } else if (res.type === "clash_gag") {
      const pairKey = !state.unlockedGags.g_clash_1 ? "g_clash_1" : "g_clash_2";
      radioLine = t().clashTemplates[pairKey].line(crewDisplay(crewIds[0]), crewDisplay(crewIds[1]));
      newlyUnlocked = unlockGag(pairKey, { a: crewIds[0], b: crewIds[1] });
      playSfx("gag");
    } else {
      radioLine = card.lines.gag;
      newlyUnlocked = unlockGag(card.id, { a: crewIds[0] });
      playSfx("gag");
    }

    state.radio = {
      tag: `${out.label}${newlyUnlocked ? ` · ${t().gagNewBadge}` : ""}`,
      tagCls: out.cls,
      text: radioLine,
      overrideUntilNextCard: true,
    };

    showToast(`${out.label}${newlyUnlocked ? " 📖" : ""}`, out.cls);

    slot.resolving = true;
    state.dialManualEl = null;
    renderAllPlayUI();

    setTimeout(() => {
      state.activeCards = state.activeCards.filter((s) => s.cardId !== cardId);
      state.resolvedCount += 1;

      if (state.resolvedCount >= STAGE_ORDER.length) {
        finishStage();
        return;
      }

      // Tutorial Cards 1 -> 2 -> 3 spawn strictly one-by-one right after previous card resolves
      if (state.resolvedCount < 3) {
        if (state.spawnQueue.length > 0 && state.activeCards.length === 0) {
          state.activeCards.push({ cardId: state.spawnQueue.shift(), age: 0, grumbleStage: 0, resolving: false });
          state.radio.overrideUntilNextCard = false;
          playSfx("spawn");
        }
      } else if (state.resolvedCount === 3) {
        // Card 4 begins the 2-card phase: spawn Card 4 & Card 5 together!
        while (state.activeCards.length < 2 && state.spawnQueue.length > 0) {
          state.activeCards.push({ cardId: state.spawnQueue.shift(), age: 0, grumbleStage: 0, resolving: false });
        }
        state.radio.overrideUntilNextCard = false;
        state.nextSpawnIn = 3.5;
        playSfx("spawn");
      } else {
        // Cards 4..8: max 2 active cards simultaneously
        if (state.activeCards.length === 0 && state.spawnQueue.length > 0) {
          state.nextSpawnIn = 0.5;
        }
      }

      ensureValidSelectedCard();
      renderAllPlayUI();
    }, 360);
  }

  function renderAllPlayUI() {
    renderHeader();
    renderWuxingDial();
    renderWxLegend();
    renderRadio();
    renderCards();
    renderDispatchBar();
    renderCrewDock();
  }

  // --- Lifecycle & Loop ---
  function startStage() {
    stopLoop();
    state.phase = "playing";
    state.modalOpen = null;
    state.parts = 0;
    state.adClaimed = false;
    state.resolvedCount = 0;
    state.perfectCount = 0;
    state.normalCount = 0;
    state.duoTutorialDone = false;
    state.selectedIds = [];
    state.dialManualEl = null;
    state.radio = { tag: "", tagCls: "", text: "", overrideUntilNextCard: false };
    state.crewCooldowns = { metal: 0, wood: 0, water: 0, fire: 0, earth: 0 };

    // Start with ONLY Card 1 (tutorial step 1)
    state.spawnQueue = STAGE_ORDER.slice(1);
    state.activeCards = [{ cardId: STAGE_ORDER[0], age: 0, grumbleStage: 0, resolving: false }];
    state.selectedCardId = STAGE_ORDER[0];
    state.nextSpawnIn = 3.5;

    el.introOverlay.classList.add("hidden");
    el.settleOverlay.classList.add("hidden");
    el.gagOverlay.classList.add("hidden");
    el.wxOverlay.classList.add("hidden");
    el.adOverlay.classList.add("hidden");

    renderAllPlayUI();
    state.lastTs = performance.now();
    state.rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (state.rafId !== null) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    if (state.adTimer !== null) {
      clearInterval(state.adTimer);
      state.adTimer = null;
    }
  }

  function tick(ts) {
    const dt = Math.min(0.1, Math.max(0, (ts - state.lastTs) / 1000));
    state.lastTs = ts;

    if (state.phase === "playing" && !state.modalOpen) {
      let needDockRender = false;
      let needCardsRender = false;

      // 1. Cooldowns (3.0s)
      CREW_ORDER.forEach((cid) => {
        if (state.crewCooldowns[cid] > 0) {
          state.crewCooldowns[cid] = Math.max(0, state.crewCooldowns[cid] - dt);
          if (state.crewCooldowns[cid] === 0) needDockRender = true;
        }
      });

      // 2. Resident grumbles only after 20s (and only from Card 4 onward so tutorial has zero rush)
      if (state.resolvedCount >= 3) {
        state.activeCards.forEach((slot) => {
          if (slot.resolving) return;
          slot.age += dt;
          const newStage = slot.age >= GRUMBLE_2_SEC ? 2 : slot.age >= GRUMBLE_1_SEC ? 1 : 0;
          if (newStage !== slot.grumbleStage) {
            slot.grumbleStage = newStage;
            needCardsRender = true;
          }
        });
      }

      // 3. Gradual card spawning (only after the 3 single-card tutorials, max 2 active)
      if (state.resolvedCount >= 3 && state.spawnQueue.length > 0 && state.activeCards.length < 2) {
        state.nextSpawnIn -= dt;
        if (state.nextSpawnIn <= 0) {
          state.activeCards.push({ cardId: state.spawnQueue.shift(), age: 0, grumbleStage: 0, resolving: false });
          state.nextSpawnIn = 3.5;
          ensureValidSelectedCard();
          playSfx("spawn");
          needCardsRender = true;
        }
      }

      if (needDockRender) renderCrewDock();
      else updateCooldownDomOnly();
      if (needCardsRender) {
        renderCards();
        renderWuxingDial();
        renderWxLegend();
        renderDispatchBar();
      }
    }

    state.rafId = requestAnimationFrame(tick);
  }

  function finishStage() {
    state.phase = "settled";
    el.toastLayer.innerHTML = "";
    renderHeader();
    renderSettlement();
    el.settleOverlay.classList.remove("hidden");
    playSfx("settle");
  }

  function renderSettlement() {
    const tier = getRoomTier(state.parts);
    const pct = state.adClaimed ? 100 : Math.min(100, Math.round((tier / 4) * 100));
    el.settleTitle.textContent = t().settleTitle;
    el.settleSub.textContent = t().settleSub(tier, pct);
    el.roomSvgWrap.innerHTML = buildRoomSvg(state.parts);

    el.tierChips.innerHTML = t()
      .tierNames.map((name, idx) => {
        const unlocked = idx < tier;
        return `<div class="tier-chip ${unlocked ? "is-unlocked" : ""}">${unlocked ? "✓" : "○"} ${name}</div>`;
      })
      .join("");

    el.settleQuote.textContent = t().settleQuotes[tier - 1];
    el.statPerfectVal.textContent = String(state.perfectCount);
    el.statPerfectLbl.textContent = t().settleStatsPerfect;
    el.statNormalVal.textContent = String(state.normalCount);
    el.statNormalLbl.textContent = t().settleStatsNormal;
    el.statGagsVal.textContent = `${Object.keys(state.unlockedGags).length}/${GAG_KEYS.length}`;
    el.statGagsLbl.textContent = t().settleStatsGags;

    el.fakeAdBtn.disabled = state.adClaimed;
    el.fakeAdBtn.textContent = state.adClaimed ? t().fakeAdDone : t().fakeAdBtn;
    el.settleGagsBtn.textContent = t().viewGagsBtn;
    el.copyShareBtn.textContent = t().copyShareBtn;
    el.replayBtn.textContent = t().replayBtn;
  }

  // --- Modals ---
  function openGags() {
    state.modalOpen = "gags";
    el.gagModalTitle.textContent = t().gagTitle;
    el.gagModalSub.textContent = t().gagSub(Object.keys(state.unlockedGags).length, GAG_KEYS.length);

    el.gagList.innerHTML = GAG_KEYS.map((key) => {
      const entry = state.unlockedGags[key];
      const card = t().cards.find((c) => c.id === key);
      if (!entry) {
        return `<div class="gag-item is-locked">
          <div class="gag-item-title">🔒 ${t().gagLockedTitle}</div>
          <div class="gag-item-body">${t().gagLockedHint}</div>
        </div>`;
      }
      if (card) {
        return `<div class="gag-item">
          <div class="gag-item-title">😂 ${card.gagTitle}（${card.title}）</div>
          <div class="gag-item-body">${card.lines.gag}</div>
        </div>`;
      }
      const tmpl = t().clashTemplates[key];
      return `<div class="gag-item">
        <div class="gag-item-title">💥 ${tmpl.title}</div>
        <div class="gag-item-body">${tmpl.line(crewDisplay(entry.a), crewDisplay(entry.b))}</div>
      </div>`;
    }).join("");

    el.gagOverlay.classList.remove("hidden");
  }

  function openWuxingGuide() {
    state.modalOpen = "wuxing";
    el.wxModalTitle.textContent = t().wxGuideTitle;
    el.wxModalSub.textContent = t().wxGuideSub;
    el.wxGuideDoneBtn.textContent = t().wxGuideClose;

    el.wxGuideList.innerHTML = `
      <div class="wx-guide-row" style="font-weight:800;color:var(--success)"><span>${t().wxGuideGenLabel}</span></div>
      <div class="wx-guide-row" style="font-weight:800;color:var(--info)"><span>${t().wxGuideCntLabel}</span></div>
      <div class="wx-guide-row"><span>${t().wxGuideGagLabel}</span></div>
      <div class="wx-guide-row"><span>${t().wxGuideDuoLabel}</span></div>
    `;
    el.wxOverlay.classList.remove("hidden");
  }

  function openFakeAd() {
    if (state.adClaimed) return;
    state.modalOpen = "ad";
    el.adTitle.textContent = t().fakeAdTitle;
    el.adSub.textContent = t().fakeAdSub;
    el.adHeadline.textContent = t().fakeAdHeadline;
    el.adCopy.textContent = t().fakeAdCopy;
    el.adFill.style.width = "0%";
    el.adActionBtn.disabled = true;

    let elapsed = 0;
    const total = 2600;
    el.adActionBtn.textContent = t().fakeAdWait(3);
    el.adOverlay.classList.remove("hidden");

    if (state.adTimer) clearInterval(state.adTimer);
    state.adTimer = setInterval(() => {
      elapsed += 100;
      el.adFill.style.width = `${Math.min(100, (elapsed / total) * 100).toFixed(0)}%`;
      if (elapsed >= total) {
        clearInterval(state.adTimer);
        state.adTimer = null;
        el.adActionBtn.disabled = false;
        el.adActionBtn.textContent = t().fakeAdClaim;
      } else {
        el.adActionBtn.textContent = t().fakeAdWait(Math.max(0, Math.ceil((total - elapsed) / 1000)));
      }
    }, 100);
  }

  function claimFakeAd() {
    if (state.adTimer) {
      clearInterval(state.adTimer);
      state.adTimer = null;
    }
    state.adClaimed = true;
    state.parts = Math.max(TARGET_PARTS, state.parts * 2);
    state.modalOpen = null;
    el.adOverlay.classList.add("hidden");
    renderHeader();
    renderSettlement();
    playSfx("super");
  }

  function copyShareText() {
    const tier = getRoomTier(state.parts);
    const pct = state.adClaimed ? 100 : Math.min(100, Math.round((tier / 4) * 100));
    const text = t().shareTemplate(
      pct,
      Object.keys(state.unlockedGags).length,
      GAG_KEYS.length,
      state.perfectCount,
      state.normalCount,
      state.adClaimed
    );
    const onDone = () => showToast(t().copiedToast, "is-perfect");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onDone).catch(() => fallbackCopy(text, onDone));
    } else {
      fallbackCopy(text, onDone);
    }
  }

  function fallbackCopy(text, cb) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
    } catch {
      // Ignore
    }
    ta.remove();
    cb();
  }

  function renderIntro() {
    document.title = t().pageTitle;
    el.introTitle.textContent = t().introTitle;
    el.introSub.textContent = t().introSub;
    el.introDesc.textContent = t().introDesc;
    el.introMotto.textContent = t().introMotto;
    el.startBtn.textContent = `🚀 ${t().startBtn}`;
    $("intro-art-wrap").innerHTML = buildIntroSvg();
  }

  function toggleLang() {
    state.lang = state.lang === "zh" ? "en" : "zh";
    playSfx("tap");
    renderIntro();
    renderAllPlayUI();
    if (state.phase === "settled") renderSettlement();
    if (state.modalOpen === "gags") openGags();
    if (state.modalOpen === "wuxing") openWuxingGuide();
  }

  // --- Wire Static Listeners ---
  el.startBtn.addEventListener("click", () => {
    ensureAudio();
    playSfx("tap");
    startStage();
  });
  el.dispatchBtn.addEventListener("click", onConfirmDispatch);
  el.gagBtn.addEventListener("click", () => {
    playSfx("tap");
    openGags();
  });
  el.soundBtn.addEventListener("click", () => {
    state.soundOn = !state.soundOn;
    if (state.soundOn) playSfx("tap");
    renderHeader();
  });
  el.langBtn.addEventListener("click", toggleLang);
  el.gagCloseBtn.addEventListener("click", () => {
    state.modalOpen = null;
    el.gagOverlay.classList.add("hidden");
  });
  el.wxCloseBtn.addEventListener("click", () => {
    state.modalOpen = null;
    el.wxOverlay.classList.add("hidden");
  });
  el.wxGuideDoneBtn.addEventListener("click", () => {
    state.modalOpen = null;
    el.wxOverlay.classList.add("hidden");
  });
  el.fakeAdBtn.addEventListener("click", openFakeAd);
  el.adActionBtn.addEventListener("click", claimFakeAd);
  el.settleGagsBtn.addEventListener("click", openGags);
  el.copyShareBtn.addEventListener("click", copyShareText);
  el.replayBtn.addEventListener("click", () => {
    playSfx("tap");
    startStage();
  });
  $("wx-guide-btn").addEventListener("click", () => {
    playSfx("tap");
    openWuxingGuide();
  });

  renderIntro();
  renderAllPlayUI();
})();
