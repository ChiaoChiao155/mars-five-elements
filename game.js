(function () {
  "use strict";

  const ELEMENTS = ["wood", "fire", "earth", "metal", "water"];
  const GENERATES = { wood: "fire", fire: "earth", earth: "metal", metal: "water", water: "wood" };
  const COUNTERS = { wood: "earth", earth: "water", water: "fire", fire: "metal", metal: "wood" };
  const COUNTERED_BY = { earth: "wood", water: "earth", fire: "water", metal: "fire", wood: "metal" };

  const ELEMENT_META = {
    metal: { emoji: "⚙️", color: "var(--el-metal)", bg: "var(--el-metal-bg)" },
    wood:  { emoji: "🌱", color: "var(--el-wood)",  bg: "var(--el-wood-bg)" },
    water: { emoji: "💧", color: "var(--el-water)", bg: "var(--el-water-bg)" },
    fire:  { emoji: "🔥", color: "var(--el-fire)",  bg: "var(--el-fire-bg)" },
    earth: { emoji: "🪨", color: "var(--el-earth)", bg: "var(--el-earth-bg)" },
  };

  const CREW_ORDER = ["metal", "wood", "water", "fire", "earth"];
  const STAGE_CONFIG = {
    1: {
      order: ["c1", "c5", "c2", "c4", "c3", "c6", "c7", "c8"],
      targetParts: 20,
      tierThresholds: [0, 10, 15, 20],
      rushAt: [],
      usePatience: false,
    },
    2: {
      order: ["s2_c1", "s2_c2", "s2_c3", "s2_c4", "s2_c5", "s2_c6", "s2_c7", "s2_c8", "s2_c9"],
      targetParts: 24,
      tierThresholds: [0, 12, 18, 24],
      rushAt: [2, 5], // Occasionally 3 cards simultaneously during these rush windows
      usePatience: true,
    },
  };

  const COOLDOWN_SEC = 3.0;
  const RESULT_AUTO_MS = 4000;
  const RING_CIRCUMFERENCE = 94.25;
  const GRUMBLE_1_SEC = 20;
  const GRUMBLE_2_SEC = 35;
  const PATIENCE_MAX_SEC = 28;
  const FAKE_AD_MS = 3000;
  const STORAGE_KEY_GAGS = "mars_wuxing_gags_v1";
  const STORAGE_KEY_PROGRESS = "mars_wuxing_progress_v2";

  const I18N = {
    zh: {
      pageTitle: "火星塞車中：五行贖船大作戰",
      stageRooms: {
        1: {
          short: "1關·泡麵廚房",
          shortPlain: "泡麵廚房",
          full: "無重力泡麵廚房艙",
          settleTitle: "第一間房贖回完成！",
          tierNames: ["艙壁與摺疊桌", "熱水機與泡麵櫃", "烤地瓜爐與吊燈", "觀星窗與五人乾杯"],
          settleQuotes: [
            "「至少有桌子能蹲著泡麵了…明天再繼續贖吧！」",
            "「泡麵櫃補滿啦！終於不用跟隔壁借熱水！」",
            "「大土偷偷開烤地瓜爐，整座停機坪都香爆！」",
            "「觀星窗亮了！五人乾杯，這才像我們的家！」",
          ],
          fakeAdDone: "✅ 已補滿全套家具（100% 完工！）",
        },
        2: {
          short: "2關·熱水澡堂",
          shortPlain: "熱水澡堂",
          full: "火星景觀熱水澡堂艙",
          settleTitle: "第二間房贖回完成！",
          tierNames: ["防滑浴墊與淋浴間", "恆溫泡澡大木桶", "除霧魔鏡與毛巾架", "夕陽景觀窗與小鴨"],
          settleQuotes: [
            "「至少有熱水蓮蓬頭能沖掉一身紅土了！」",
            "「大木桶一泡下去，五個人差點直接睡著！」",
            "「熱呼呼毛巾包頭，火星冬天也沒在怕啦！」",
            "「看火星夕陽泡湯配小黃鴨，這根本五星級母船！」",
          ],
          fakeAdDone: "✅ 已補滿全套澡堂（100% 完工！）",
        },
      },
      tierCounter: (tier) => `家具 ${tier}/4`,
      gagBtnLabel: "吐槽",
      introTitle: "火星塞車中：五行贖船大作戰",
      introSub: "地球太冷逃來火星，結果停機坪早就人滿為患。",
      introDesc: "母船被扣留準備拆零件！幫火星鄰居處理鳥事，依序贖回「泡麵廚房」與「熱水澡堂」。",
      introMotto: "「第 1 關手把手輕鬆上手，第 2 關看放大五行盤自己推，兩關連玩約 5 分鐘！」",
      startBtn: "開始第一關（泡麵廚房）",
      startS2Btn: "⚡ 直接挑戰第二關（熱水澡堂）",
      helperTitle: "照這裡派人",
      helperTitleS2: "看圓盤自己推",
      dialCounterPill: (cEmoji, cName) => `${cEmoji}${cName} 剋它 → 普通`,
      dialGenPill: (gEmoji, gName) => `${gEmoji}${gName} 接它 → 完美`,
      dialGagPill: (emoji, name) => `😂 故意派 ${emoji}${name} → 看吐槽`,
      cardCounterShort: (cEmoji, cName) => `${cEmoji}${cName}剋·普通`,
      cardGenShort: (gEmoji, gName) => `${gEmoji}${gName}接·完美`,
      cardGagShort: (emoji, name) => `😂 派${emoji}${name}看翻車`,
      s2RuleGen: "🟢 綠箭頭順推 → 完美",
      s2RuleCnt: "🔵 藍箭頭指向 → 普通",
      s2ComboBanner: "⚡ 連攜：選 2 位綠箭頭隊員",
      dialIdleHint: "點一張卡片，這裡會顯示提示",
      dialCounterTag: "剋",
      dialGenTag: "生",
      wxGuideTitle: "五行怎麼看？（超白話版）",
      wxGuideSub: "不用背口訣，看圓盤箭頭方向就能推：",
      wxGuideGenLabel: "🟢 順著綠箭頭（它生誰）→ 🌟 完美解決",
      wxGuideCntLabel: "🔵 看藍箭頭指過來（誰剋它）→ ✅ 普通解決",
      wxGuideGagLabel: "😂 派錯也不會輸，反而解鎖爆笑翻車吐槽！",
      wxGuideDuoLabel: "⚡ 連攜機會：選 2 位綠箭頭相連隊員一起出發，拿更多家具！",
      wxGuideClose: "懂了，繼續玩",
      tut1Banner: "教學 1/3：點發光的 💧阿水 → 出發（相剋）",
      tut1CardHint: "💡 先學「相剋」：點下方發光的 💧阿水，再按「出發」",
      tut2Banner: "教學 2/3：點發光的 🔥老火 → 出發（相生完美）",
      tut2CardHint: "💡 再學「相生」：點下方發光的 🔥老火，看完美轉化！",
      tut3Banner: "教學 3/3：故意點 🌱小木 → 看翻車吐槽！",
      tut3CardHint: "💡 故意派發光的 🌱小木，解鎖第一則翻車笑料",
      tutDuoBanner: "雙人連攜體驗：可點 🪨大土＋⚙️阿金 一起出發",
      tutDuoCardHint: "⚡ 可點 🪨大土＋⚙️阿金 試試雙人連攜（單派 1 人也 OK）",
      tutBadge: "教學",
      comboBadge: "⚡ 連攜機會",
      kindComedy: "日常荒謬",
      kindCrisis: "科幻危機",
      selectedBadge: "✓ 已選中",
      tapToSelect: "點此選擇",
      patienceLabel: "耐心",
      patienceExpiredTag: "耐心耗盡",
      patiencePenaltyNote: "（居民等太久少給 1 件材料）",
      emptyWaiting: "下一位火星鄰居正在敲門…",
      tutGlowTag: "點我",
      synergyBadge: "連攜",
      dispatchBtnIdle: "🚀 出發",
      dispatchBtnOne: (c) => `🚀 派${c}`,
      dispatchBtnDuo: "⚡ 雙人出發",
      statusNoCard: "先點選一張問題卡",
      statusPickCrewSolo: "點 1 位隊員 → 按「出發」",
      statusPickCrewFree: "點 1 位隊員 → 出發（可選 2 人）",
      statusPickCrewS2Basic: "看上方圓盤選隊員 → 按「出發」",
      statusReadySolo: (c) => `已選 ${c}，按右側「出發」`,
      statusReadyDuoGood: (a, b) => `⚡ 雙人連攜：${a}＋${b}`,
      statusReadyDuoClash: (a, b) => `💥 互剋注意：${a}×${b}（會翻車）`,
      resultContinue: "點任意處立即繼續",
      resultFinish: "點任意處看新房間！",
      resultNewGag: "📖 新收錄進「翻車吐槽圖鑑」！",
      comboIntroTitle: "新機會：⚡ 連攜機會！",
      comboIntroBody: "看到標有「⚡ 連攜機會」的任務卡時：\n選 2 位「綠箭頭相連」的隊員一起出發，就能觸發雙人連攜，多拿一筆家具材料！\n（只派 1 人也完全可以，不會輸喔！）",
      comboIntroBtn: "👍 懂了，開工！",
      elements: { metal: "金", wood: "木", water: "水", fire: "火", earth: "土" },
      crew: {
        metal: { name: "阿金" },
        wood:  { name: "小木" },
        water: { name: "阿水" },
        fire:  { name: "老火" },
        earth: { name: "大土" },
      },
      outcomes: {
        perfect_solo:  { label: "🌟 完美解決", parts: 3, cls: "is-perfect" },
        counter_solo:  { label: "✅ 普通解決", parts: 2, cls: "is-counter" },
        super_combo:   { label: "⚡ 完美解決（雙人連攜）", parts: 4, cls: "is-perfect" },
        combo_jackpot: { label: "⚡ 連攜大成功！", parts: 5, cls: "is-perfect" },
        harmony_combo: { label: "🤝 普通解決（雙人協力）", parts: 3, cls: "is-counter" },
        same_gag:      { label: "😂 翻車", parts: 1, cls: "is-gag" },
        backfire_gag:  { label: "😂 翻車", parts: 1, cls: "is-gag" },
        clash_gag:     { label: "💥 翻車（隊友互剋）", parts: 1, cls: "is-gag" },
      },
      gagTitle: "翻車吐槽圖鑑",
      gagSub: (n, total) => `已收集 ${n} / ${total} 則隊員黑歷史（跨關與重玩皆保留）`,
      gagSec1: "第一關：泡麵廚房艙",
      gagSec2: "第二關：熱水澡堂艙",
      gagSecClash: "雙人互剋名場面",
      gagLockedTitle: "尚未解鎖",
      gagLockedHint: "試著派錯屬性，或讓互剋隊友同組出任務！",
      settleSub: (tier, pct) => `家具解鎖 ${tier}/4｜房間完整度 ${pct}%`,
      settleStatsPerfect: "完美解決",
      settleStatsNormal: "普通解決",
      settleStatsGags: "累積吐槽",
      shipRoomStatus: (name, unlocked, pct) => (unlocked ? `✓ ${name} ${pct}%` : `○ ${name} 未贖回`),
      fakeAdBtn: "📺 看 3 秒火星房仲廣告 → 免費補滿全套家具",
      fakeAdTitle: "贊助插播：火星黑心房仲",
      fakeAdSub: "原型測試用假廣告（未接任何 SDK）",
      fakeAdHeadline: "火星帝寶膠囊艙 0 元交屋！",
      fakeAdCopy: "買馬桶送氧氣管，再送鄰居半夜重金屬搖滾體驗券！看完 3 秒立刻補滿房間家具！",
      fakeAdWait: (s) => `廣告播放中… ${s}s`,
      fakeAdClaim: "領取全套家具！",
      nextStageBtn: "🚀 繼續第二關：贖回熱水澡堂！",
      viewGagsBtn: "查看吐槽圖鑑",
      copyShareBtn: "複製戰績分享",
      copiedToast: "已複製戰績文字，可直接貼上分享！",
      replayS1Btn: "重玩第一關",
      replayS2Btn: "再玩第二關",
      replayKeepBtn: "重玩第一關（保留圖鑑）",
      shareTemplate: (stage, roomFull, pct, gags, totalGags, perfects, normals, adUsed, r1Pct, r2Unlocked, r2Pct) => {
        const roomsSummary = r2Unlocked
          ? `已贖回艙室：泡麵廚房 ${r1Pct}% ＋ 熱水澡堂 ${r2Pct}%`
          : `第 ${stage} 關「${roomFull}」完整度：${pct}%`;
        return `我在《火星塞車中：五行贖船大作戰》完成第 ${stage} 關！\n${roomsSummary}${adUsed ? "（含房仲贊助補滿）" : ""}\n本關完美 ${perfects} 次｜普通 ${normals} 次｜吐槽圖鑑收集：${gags}/${totalGags} 則 😂`;
      },
      clashTemplates: {
        g_clash_1: {
          title: "經典內鬨：現場互嗆大會",
          line: (a, b) => `${a} 和 ${b} 一見面就互剋開吵！火星鄰居無奈自己收尾，還塞給他們一點同情材料。`,
        },
        g_clash_2: {
          title: "雙人翻車：隊友互相扯後腿",
          line: (a, b) => `「隊長你故意的吧！」${a} 把 ${b} 的工具反過來用，現場直接翻車但笑料滿分！`,
        },
      },
      cards: [
        // --- Stage 1 (8 cards) ---
        {
          id: "c1", stage: 1, element: "fire", kind: "comedy",
          line: "鄰居拿噴射引擎烤香腸，濃煙快燻死整層樓！",
          grumbles: ["鄰居喊：「我的起司香腸要烤成黑炭啦！」", "鄰居喊：「煙飄進管理室，母船不保啦！」"],
          lines: {
            perfect: "大土拿紅土爐收走廢熱順便烤出黃金地瓜，鄰居開心到加碼送家具！",
            counter: "阿水一管冷水柱直接澆熄引擎！香腸全泡湯了，但總算能呼吸了。",
            super: "雙人連攜引導廢熱，烤香腸攤直接升級火星夜市排隊名店！",
            harmony: "兩位隊員聯手搭出臨時排煙道，總算把濃煙排乾淨了。",
            gag: "小木抱盆栽來煽風點火：「隊長，派一棵樹去救火你是認真的嗎？」",
          },
          gagTitle: "烤肉派樹精",
        },
        {
          id: "c2", stage: 1, element: "metal", kind: "comedy",
          line: "販賣機吞錢暴走，對路人狂吐鐵片！",
          grumbles: ["路人喊：「我只想買冰可樂，不要鐵片！」", "路人崩潰：「販賣機剛剛還對我比中指！」"],
          lines: {
            perfect: "阿水接通水冷卸掉過載靜電，販賣機乖乖吐出飲料加零件！",
            counter: "老火用噴槍精準焊住卡住的彈簧，販賣機終於安靜下來。",
            super: "雙人配合疏導電流，販賣機還附贈一排火星奶茶！",
            harmony: "兩人一搭一唱把機器哄好，順手救出卡在裡面的零錢。",
            gag: "小木抱著盆栽想跟販賣機講道理，結果鐵片把葉子直接剪成平頭！",
          },
          gagTitle: "跟機器講道理",
        },
        {
          id: "c3", stage: 1, element: "water", kind: "crisis",
          line: "氧氣管凍裂狂漏水，走廊變滑冰場！",
          grumbles: ["管理員抖：「整棟樓要穿羽絨衣滑倒了！」", "管理員喊：「我咖啡裡飄出冰塊啦！」"],
          lines: {
            perfect: "小木把滲水導去溫室自動灌溉，連管線旁的雜草都開出花來！",
            counter: "大土搬來乾燥紅土沙包快速吸水築堤，走廊總算止滑了。",
            super: "雙人相生接力把漏水變成自動水耕系統，整層樓鄰居拍手叫好！",
            harmony: "隊員輪流疏導冷氣並把破洞補好，成功保住走廊乾爽。",
            gag: "老火一噴槍下去，整條走廊蒸氣爆開，直接變成免費火星三溫暖！",
          },
          gagTitle: "免費走廊三溫暖",
        },
        {
          id: "c4", stage: 1, element: "earth", kind: "comedy",
          line: "屁孩堆三公尺紅土沙雕，堵死母船出口！",
          grumbles: ["少年喊：「別亂撞！網美牆我雕兩小時！」", "警衛喊：「母船不移出去要開罰單啦！」"],
          lines: {
            perfect: "阿金掃描沙雕成分煉出高純度金屬支架，剛好拿來修母船！",
            counter: "小木種下速生藤蔓穩固邊坡並清出通道，網美牆也保住了。",
            super: "大土與阿金雙人連攜，把土牆改造成超穩防風拱門，還變成火星超夯打卡點！",
            harmony: "兩人邊拍影片邊搬土，和平清空停機坪通道。",
            gag: "阿水拿水管想沖平沙雕，結果紅泥巴噴滿頭盔，直接做完泥漿 SPA！",
          },
          gagTitle: "紅土敷臉SPA",
        },
        {
          id: "c5", stage: 1, element: "wood", kind: "comedy",
          line: "阿伯的變種海帶爬進辦公室偷喝咖啡！",
          grumbles: ["管理員喊：「海帶喝掉我半杯拿鐵啦！」", "阿伯喊：「別拔光，今晚要煮味噌湯！」"],
          lines: {
            perfect: "老火低溫烘乾海帶做成酥脆火星海苔，整層樓搶著分超滿足！",
            counter: "阿金啟動精密修剪鋸俐落清出風口，還貼心留了阿伯的湯料。",
            super: "雙人合作把過剩海帶烘成環保燃料包，連辦公室都香噴噴！",
            harmony: "兩位隊員協力理順藤蔓，咖啡機終於得救了。",
            gag: "阿水順手幫通風口澆水，海帶瞬間暴長三公尺，還會自己拍門抗議！",
          },
          gagTitle: "海帶一夜長爆",
        },
        {
          id: "c6", stage: 1, element: "fire", kind: "crisis",
          line: "太陽風暴燒紅配電箱，全區快斷 Wi-Fi！",
          grumbles: ["住戶哭：「追劇卡在 99% 半小時了！」", "住戶喊：「斷 Wi-Fi 比缺氧還可怕！」"],
          lines: {
            perfect: "大土貼上隔熱陶瓷土板穩穩吸熱導流，配電箱平安降溫！",
            counter: "阿水噴射冷卻霧氣瞬間滅掉火花，Wi-Fi 燈號恢復滿格綠燈。",
            super: "雙人相生建立散熱迴路，順便把全區訊號升到滿格！",
            harmony: "兩人用臨時跳線分散負荷，總算保住大家的追劇之夜。",
            gag: "老火想「以火攻火」重開總開關，結果電箱順便烤熟了兩片焦吐司！",
          },
          gagTitle: "以火攻火烤吐司",
        },
        {
          id: "c7", stage: 1, element: "metal", kind: "comedy",
          line: "隔壁重金屬樂團半夜狂敲，寶寶要醒了！",
          grumbles: ["爸媽哭：「寶寶眼睛才剛閉上五秒…」", "爸媽怒：「再敲大鼓就把喇叭丟進軌道！」"],
          lines: {
            perfect: "阿水架起水幕隔音簾把音波全吸光，雙胞胎一覺睡到天亮！",
            counter: "老火熱融軟化過緊的鼓架鎖扣，吉他擴大機瞬間安靜下來。",
            super: "雙人相生把震動轉成微弱發電，樂團還開心改練輕爵士！",
            harmony: "兩人用緩衝墊與好聲相勸，總算讓雙方握手言和。",
            gag: "阿金大喊「我最懂金屬！」衝進去搶過吉他，自己飆了一段超響 Solo！",
          },
          gagTitle: "技師亂入飆Solo",
        },
        {
          id: "c8", stage: 1, element: "water", kind: "comedy",
          line: "火星唯一珍奶店爆管，黑糖珍珠淹滿走廊！",
          grumbles: ["店員哭：「地球空運波霸全跑光啦！」", "客人喊：「我鞋子黏在地板上啦！」"],
          lines: {
            perfect: "小木把黑糖珍珠回收做成溫室肥料，店員感動奉上五杯大杯！",
            counter: "大土飛快堆起紅土小堤防擋住珍珠洪流，大家的鞋子保住了。",
            super: "雙人神技把珍珠過濾分類，現場辦起火星珍珠免費續杯！",
            harmony: "兩位隊員聯手舀完黑糖海嘯，雖然黏踢踢但超有成就感。",
            gag: "阿金拿扳手敲了兩下珍珠桶，噴出的黑糖直接把頭盔塗成焦糖布丁！",
          },
          gagTitle: "焦糖風味頭盔",
        },

        // --- Stage 2 (9 cards — Room #2: 火星景觀熱水澡堂艙) ---
        {
          id: "s2_c1", stage: 2, element: "water", kind: "comedy",
          line: "鄰居在走廊洗三台火星車，泡泡淹到膝蓋！",
          clue: "🧭 誰能接住這股水？",
          grumbles: ["車主喊：「泡沫快流進我鞋櫃啦！」", "鄰居氣：「再不來處理我只能少給零件了！」"],
          lines: {
            perfect: "小木把環保泡沫引進溫室洗葉子，順便幫整排火星車打蠟發亮！",
            counter: "大土堆起紅土吸水溝槽把泡泡引流排光，走廊終於不再打滑。",
            super: "雙人連攜把泡沫過濾成洗車循環水，鄰居直接送兩組沐浴管件！",
            harmony: "兩人一起拿刮水板把泡泡掃乾淨，車主連聲道謝。",
            gag: "老火想用噴燈把泡泡烘乾，結果吹出一顆兩層樓高的彩虹巨無霸泡泡！",
          },
          gagTitle: "兩層樓巨無霸泡泡",
        },
        {
          id: "s2_c2", stage: 2, element: "fire", kind: "comedy",
          line: "隔壁滷味攤爐火開太大，警報器響整條街！",
          clue: "🧭 誰能接住這團火？",
          grumbles: ["老闆喊：「我的鴨血豆腐快燒焦啦！」", "鄰居碎念：「耳鳴到快瘋了，材料先扣一點！」"],
          lines: {
            perfect: "大土架起紅土保溫窯把多餘熱氣鎖起來，滷汁瞬間香到鄰居排隊！",
            counter: "阿水拉起細水霧壓下火舌，警報器終於安靜下來。",
            super: "雙人連攜把爐火改成恆溫慢燉系統，老闆開心送上整桶秘製滷味！",
            harmony: "兩人合力把瓦斯調小順便排煙，總算保住這鍋宵夜。",
            gag: "小木丟了一把香菜想幫忙降溫，結果全焦成火星炭烤盆栽！",
          },
          gagTitle: "炭烤香菜滷味",
        },
        {
          id: "s2_c3", stage: 2, element: "earth", kind: "comedy", comboChance: true,
          line: "火星包裹山倒塌，整條通道被紅土箱埋住！",
          clue: "🧭 誰能把這堆土變好料？",
          grumbles: ["住戶哭：「我的免運泡腳機壓在最下面！」", "宅配員嘆：「等太久只好先少給一點材料囉！」"],
          lines: {
            perfect: "阿金掃描瓦礫回收成精準貨架，所有包裹三分鐘排得整整齊齊！",
            counter: "小木用藤蔓把歪斜紙箱牢牢綁住拉回原位，通道總算清出來了。",
            super: "雙人連攜直接把包裹山改造成全自動滑梯物流站，宅配員感動落淚！",
            harmony: "兩人接力把箱子分區擺好，總算救出大家的戰利品。",
            gag: "阿水拿高壓水柱想沖開紙箱，結果所有包裹變成一坨紅泥漿！",
          },
          gagTitle: "紅泥漿包裹派對",
        },
        {
          id: "s2_c4", stage: 2, element: "metal", kind: "crisis",
          line: "太空站自動門卡死，外送員被夾在門縫！",
          clue: "🧭 誰能接住這股金屬？",
          grumbles: ["外送員喊：「這碗牛肉麵快糊掉啦！」", "警衛碎念：「處理太慢，澡堂零件先打折喔！」"],
          lines: {
            perfect: "阿水注入水壓潤滑導軌，自動門滑順打開，外送員還加碼送小菜！",
            counter: "老火微調加熱膨脹卡榫，門縫一鬆，外送員順利脫困。",
            super: "雙人連攜順手把自動門改裝成靜音感應門，整層樓都超有面子！",
            harmony: "兩人一邊安撫外送員一邊撬開導軌，總算救人成功。",
            gag: "小木塞了根竹竿想撬開門，結果竹竿彈飛直接把開門按鈕按壞！",
          },
          gagTitle: "竹竿彈飛夾心門",
        },
        {
          id: "s2_c5", stage: 2, element: "wood", kind: "comedy",
          line: "溫室迷迭香長太狂，把大家門牌全遮住！",
          clue: "🧭 誰能把瘋長植物變寶？",
          grumbles: ["住戶哭：「我連自己家大門都找不到！」", "住戶碎念：「迷路半小時，零件少給一件啦！」"],
          lines: {
            perfect: "老火低溫烘焙出特級迷迭香茶包，整區晚上都在開品茶會！",
            counter: "阿金啟動雷射剪刀三秒修出整齊門牌，連字體都閃閃發亮。",
            super: "雙人連攜把香草提煉成澡堂精油，泡湯瞬間升級 SPA 會館！",
            harmony: "兩人聯手把藤枝綁成拱門，大家終於認得回家路了。",
            gag: "大土好心倒了一桶營養土，迷迭香立刻長成熱帶雨林吞掉走廊！",
          },
          gagTitle: "迷迭香熱帶雨林",
        },
        {
          id: "s2_c6", stage: 2, element: "fire", kind: "crisis", comboChance: true,
          line: "太陽閃焰烤燙外殼，澡堂熱水管快爆壓！",
          clue: "🧭 誰能接住這波高熱？",
          grumbles: ["管理員喊：「壓力表指針轉到破表啦！」", "管理員喊：「再拖下去熱水閥要少送一組了！」"],
          lines: {
            perfect: "大土鋪上火星紅陶散熱磚把熱能存進暖爐，澡堂省下一整個月電費！",
            counter: "阿水開啟冷卻噴霧穩住管壓，熱水管驚險過關。",
            super: "雙人連攜把太陽閃焰熱能存進恆溫水塔，全區免費泡湯一週！",
            harmony: "兩人輪流手動洩壓，總算撐過閃焰高峰。",
            gag: "阿金拿鐵鎚敲管子想洩壓，結果熱氣噴上天把頭盔吹成熱氣球！",
          },
          gagTitle: "頭盔熱氣球升空",
        },
        {
          id: "s2_c7", stage: 2, element: "water", kind: "comedy",
          line: "自動洗衣機暴衝，泡沫把晾衣間變雪地！",
          clue: "🧭 誰能接住這片水浪？",
          grumbles: ["住戶哭：「我心愛的太空襪漂走啦！」", "住戶碎念：「洗太久啦，酬勞先扣一點！」"],
          lines: {
            perfect: "小木把天然洗劑水引去澆灌芳香草，衣服跟走廊都香到爆！",
            counter: "大土圍起吸水紅土防線鎖住水窪，大家的襪子平安獲救。",
            super: "雙人連攜把洗衣機改裝成雙倍脫水機，衣服三分鐘蓬鬆如新！",
            harmony: "兩人忙著撈襪子兼拖地，總算恢復乾爽。",
            gag: "老火拿吹風機全速猛吹，泡泡全黏在天花板下起七彩泡泡雨！",
          },
          gagTitle: "七彩天花板泡泡雨",
        },
        {
          id: "s2_c8", stage: 2, element: "metal", kind: "comedy", comboChance: true,
          line: "隔壁掃地機器人造反，追著居民腳踝跑！",
          clue: "🧭 誰能接住這股暴衝？",
          grumbles: ["住戶跳腳：「它剛剛還想吸走我的拖鞋！」", "住戶氣喘：「跑太累了，材料先少給一件！」"],
          lines: {
            perfect: "阿水用靜電水霧幫機器人重設導航，它還乖乖幫大家把地板拖亮！",
            counter: "老火用熱風讓過熱晶片自動休眠，機器人原地打呼停機。",
            super: "雙人連攜幫機器人升級成火星迎賓小管家，邊掃地邊端熱茶！",
            harmony: "兩人前後包抄按下開關，終於結束客廳追逐戰。",
            gag: "阿金想跟它比誰工具比較帥，結果機器人把他的扳手吸進集塵盒！",
          },
          gagTitle: "扳手被吸走啦",
        },
        {
          id: "s2_c9", stage: 2, element: "earth", kind: "comedy",
          line: "火星沙塵暴吹進大廳，沙發變紅土沙漠！",
          clue: "🧭 誰能把滿廳紅土變寶？",
          grumbles: ["住戶咳：「我喝一口茶全是沙子！」", "主委碎念：「清太慢，澡堂獎金少一塊磚囉！」"],
          lines: {
            perfect: "阿金把紅沙提煉成閃亮微晶建材，大廳地板直接升級亮面磁磚！",
            counter: "小木鋪上吸附苔蘚墊迅速抓住浮塵，大廳終於能坐人了。",
            super: "雙人連攜直接打造防沙氣簾，以後開門再也不怕吃土！",
            harmony: "兩人分工拍沙發兼掃地，總算清出一片淨土。",
            gag: "阿水提水桶直接往沙發潑，全體住戶被迫體驗火星泥巴浴！",
          },
          gagTitle: "大廳沙發泥巴浴",
        },
      ],
    },

    en: {
      pageTitle: "Mars Jam: Five-Element Ship Redemption",
      stageRooms: {
        1: {
          short: "S1·Ramen Galley",
          shortPlain: "Ramen Galley",
          full: "Zero-G Ramen Galley",
          settleTitle: "Cabin #1 Reclaimed!",
          tierNames: ["Hull & Folding Table", "Boiler & Ramen Wall", "Potato Oven & Lamp", "Porthole & Crew Toast"],
          settleQuotes: [
            "\"Hey, at least we have a table for noodles tonight!\"",
            "\"Ramen shelf stocked! No more begging neighbors for hot water.\"",
            "\"Terra fired up the sweet-potato oven—the whole lot smells amazing!\"",
            "\"The porthole glows! Cheers to all five of us—this feels like home!\"",
          ],
          fakeAdDone: "✅ Full cabin unlocked! (100% finished!)",
        },
        2: {
          short: "S2·Mars Bathhouse",
          shortPlain: "Mars Bathhouse",
          full: "Mars View Hot Bathhouse",
          settleTitle: "Cabin #2 Reclaimed!",
          tierNames: ["Bath Mat & Shower", "Heated Cedar Tub", "Fog-Free Mirror", "Sunset Window & Ducks"],
          settleQuotes: [
            "\"At least we have hot showers to rinse off Mars dust!\"",
            "\"One dip in the cedar tub and all five of us nearly fell asleep!\"",
            "\"Warm towels after a Mars shift—winter can't touch us now!\"",
            "\"Mars sunset, hot soak, and rubber ducks—pure 5-star mothership!\"",
          ],
          fakeAdDone: "✅ Full bathhouse unlocked! (100% finished!)",
        },
      },
      tierCounter: (tier) => `Gear ${tier}/4`,
      gagBtnLabel: "Gags",
      introTitle: "Mars Jam: Five-Element Ship Redemption",
      introSub: "Earth went freezing—you reached Mars, only to find every pad packed.",
      introDesc: "Your mothership is clamped! Solve Mars neighbor chaos to win back your Ramen Galley & Hot Bathhouse.",
      introMotto: "\"Stage 1 teaches gently; Stage 2 lets you deduce with an enlarged Wuxing dial (~5 min total)!\"",
      startBtn: "Start Stage 1 (Ramen Galley)",
      startS2Btn: "⚡ Jump to Stage 2 (Mars Bathhouse)",
      helperTitle: "Quick Cheat Guide",
      helperTitleS2: "Read the Dial",
      dialCounterPill: (cEmoji, cName) => `${cEmoji}${cName} counters → OK`,
      dialGenPill: (gEmoji, gName) => `${gEmoji}${gName} absorbs → Perfect`,
      dialGagPill: (emoji, name) => `😂 Send ${emoji}${name} → Blooper!`,
      cardCounterShort: (cEmoji, cName) => `${cEmoji}${cName}·OK`,
      cardGenShort: (gEmoji, gName) => `${gEmoji}${gName}·Perfect`,
      cardGagShort: (emoji, name) => `😂 Try ${emoji}${name} gag`,
      s2RuleGen: "🟢 Green arrow out → Perfect",
      s2RuleCnt: "🔵 Blue arrow in → Solved",
      s2ComboBanner: "⚡ Combo Chance: Pair 2 green-linked crew!",
      dialIdleHint: "Tap any card for hints",
      dialCounterTag: "C",
      dialGenTag: "G",
      wxGuideTitle: "Super Simple Rules",
      wxGuideSub: "No chart memorizing! Just follow the arrows on the dial:",
      wxGuideGenLabel: "🟢 Follow Green Arrow (Generates) → 🌟 Perfect!",
      wxGuideCntLabel: "🔵 Incoming Blue Arrow (Counters) → ✅ Solved",
      wxGuideGagLabel: "😂 Wrong picks never lose—they unlock hilarious bloopers!",
      wxGuideDuoLabel: "⚡ Combo Chance: Pair 2 green-linked crew for extra cabin gear!",
      wxGuideClose: "Got it!",
      tut1Banner: "Guide 1/3: Tap glowing 💧Aqua → Launch (Counter)",
      tut1CardHint: "💡 Learn Counter: Tap glowing 💧Aqua below, then Launch",
      tut2Banner: "Guide 2/3: Tap glowing 🔥Blaze → Launch (Perfect)",
      tut2CardHint: "💡 Learn Generate: Tap glowing 🔥Blaze for a Perfect transform!",
      tut3Banner: "Guide 3/3: Send 🌱Woody on purpose for a gag!",
      tut3CardHint: "💡 Send glowing 🌱Woody to unlock your first blooper",
      tutDuoBanner: "Duo Combo Tip: Try 🪨Terra + ⚙️Jin together",
      tutDuoCardHint: "⚡ Try 🪨Terra + ⚙️Jin together (or send 1 solo)",
      tutBadge: "Guide",
      comboBadge: "⚡ Combo Chance",
      kindComedy: "Mars Comedy",
      kindCrisis: "Sci-Fi Crisis",
      selectedBadge: "✓ Selected",
      tapToSelect: "Tap to pick",
      patienceLabel: "Patience",
      patienceExpiredTag: "Out of Patience",
      patiencePenaltyNote: " (waited too long: -1 gear part)",
      emptyWaiting: "Next Mars neighbor is knocking…",
      tutGlowTag: "Tap",
      synergyBadge: "Combo",
      dispatchBtnIdle: "🚀 Launch",
      dispatchBtnOne: (c) => `🚀 ${c}`,
      dispatchBtnDuo: "⚡ Duo Go",
      statusNoCard: "Tap a problem card first",
      statusPickCrewSolo: "Tap 1 crew → Launch",
      statusPickCrewFree: "Tap 1 crew → Launch (2 = Duo)",
      statusPickCrewS2Basic: "Read the dial, pick crew → Launch",
      statusReadySolo: (c) => `${c} ready — tap Launch`,
      statusReadyDuoGood: (a, b) => `⚡ Duo: ${a} + ${b}`,
      statusReadyDuoClash: (a, b) => `💥 Clash: ${a} × ${b} (Backfire!)`,
      resultContinue: "Tap anywhere to continue",
      resultFinish: "Tap anywhere to see cabin!",
      resultNewGag: "📖 Saved to Bloopers Dex!",
      comboIntroTitle: "New: ⚡ Combo Chance!",
      comboIntroBody: "When a card shows \"⚡ Combo Chance\":\nPick 2 crew connected by a green arrow on the dial to trigger a Duo Combo for bonus cabin gear!\n(Sending 1 crew solo still works—you never lose!)",
      comboIntroBtn: "👍 Got it, let's roll!",
      elements: { metal: "Metal", wood: "Wood", water: "Water", fire: "Fire", earth: "Earth" },
      crew: {
        metal: { name: "Jin" },
        wood:  { name: "Woody" },
        water: { name: "Aqua" },
        fire:  { name: "Blaze" },
        earth: { name: "Terra" },
      },
      outcomes: {
        perfect_solo:  { label: "🌟 Perfect!", parts: 3, cls: "is-perfect" },
        counter_solo:  { label: "✅ Solved", parts: 2, cls: "is-counter" },
        super_combo:   { label: "⚡ Perfect! (Duo)", parts: 4, cls: "is-perfect" },
        combo_jackpot: { label: "⚡ Combo Jackpot!", parts: 5, cls: "is-perfect" },
        harmony_combo: { label: "🤝 Solved (Duo)", parts: 3, cls: "is-counter" },
        same_gag:      { label: "😂 Backfired!", parts: 1, cls: "is-gag" },
        backfire_gag:  { label: "😂 Backfired!", parts: 1, cls: "is-gag" },
        clash_gag:     { label: "💥 Team Clash!", parts: 1, cls: "is-gag" },
      },
      gagTitle: "Crew Bloopers Dex",
      gagSub: (n, total) => `Collected ${n} / ${total} bloopers (kept across stages)`,
      gagSec1: "Stage 1: Ramen Galley",
      gagSec2: "Stage 2: Mars Bathhouse",
      gagSecClash: "Duo Team Clashes",
      gagLockedTitle: "Undiscovered",
      gagLockedHint: "Try sending a mismatched element or clashing pair!",
      settleSub: (tier, pct) => `Gear ${tier}/4 · Room ${pct}% complete`,
      settleStatsPerfect: "Perfect",
      settleStatsNormal: "Solved",
      settleStatsGags: "Bloopers",
      shipRoomStatus: (name, unlocked, pct) => (unlocked ? `✓ ${name} ${pct}%` : `○ ${name} Locked`),
      fakeAdBtn: "📺 Watch 3s Shady Mars Realtor Ad → Full Cabin",
      fakeAdTitle: "Mock Sponsor: Shady Mars Realty",
      fakeAdSub: "Prototype fake ad only (no SDK connected)",
      fakeAdHeadline: "Zero-Down Mars Capsule Mansion!",
      fakeAdCopy: "Buy a toilet, get an oxygen pipe free—plus noisy rock neighbor tickets! Wait 3s to finish your cabin!",
      fakeAdWait: (s) => `Playing ad… ${s}s`,
      fakeAdClaim: "Unlock Full Cabin!",
      nextStageBtn: "🚀 Continue to Stage 2: Mars Bathhouse!",
      viewGagsBtn: "Open Bloopers",
      copyShareBtn: "Copy Score",
      copiedToast: "Copied! Ready to paste and share.",
      replayS1Btn: "Replay Stage 1",
      replayS2Btn: "Replay Stage 2",
      replayKeepBtn: "Replay Stage 1 (Keep Dex)",
      shareTemplate: (stage, roomFull, pct, gags, totalGags, perfects, normals, adUsed, r1Pct, r2Unlocked, r2Pct) => {
        const roomsSummary = r2Unlocked
          ? `Cabins: Ramen Galley ${r1Pct}% + Mars Bathhouse ${r2Pct}%`
          : `Stage ${stage} "${roomFull}": ${pct}%`;
        return `Cleared Stage ${stage} in Mars Jam!\n${roomsSummary}${adUsed ? " (sponsor upgrade)" : ""}\nPerfect: ${perfects} | Solved: ${normals} | Bloopers: ${gags}/${totalGags} 😂`;
      },
      clashTemplates: {
        g_clash_1: {
          title: "Classic Clash: Bickering Match",
          line: (a, b) => `${a} and ${b} countered each other mid-job! The neighbor fixed it solo and tossed them a pity part.`,
        },
        g_clash_2: {
          title: "Duo Sabotage: Friendly Fire",
          line: (a, b) => `"Did you pair us on purpose?!" ${a} reversed ${b}'s gear. Total backfire, peak comedy!`,
        },
      },
      cards: [
        // Stage 1 EN
        {
          id: "c1", stage: 1, element: "fire", kind: "comedy",
          line: "Neighbor's jet-engine BBQ is smoking out the whole deck!",
          grumbles: ["Neighbor: \"My sausages are turning to coal!\"", "Neighbor: \"Smoke hit the warden's desk!\""],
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
          id: "c2", stage: 1, element: "metal", kind: "comedy",
          line: "Rogue vending machine ate coins and spits bolts at people!",
          grumbles: ["Passerby: \"I wanted soda, not rusty bolts!\"", "Passerby: \"It just flipped me off!\""],
          lines: {
            perfect: "Aqua drained the static load—free drinks and spare parts popped out!",
            counter: "Blaze spot-welded the jammed coil. Quiet at last.",
            super: "Generating duo turned the surge into bonus Mars milk tea!",
            harmony: "Two heads calmed the panel and rescued the stuck coins.",
            gag: "Woody tried reasoning with it using a bonsai—instant leaf haircut!",
          },
          gagTitle: "Bonsai Diplomacy",
        },
        {
          id: "c3", stage: 1, element: "water", kind: "crisis",
          line: "Frozen O2 pipe burst—the hallway is now an ice rink!",
          grumbles: ["Warden: \"We're skating in parkas here!\"", "Warden: \"There's ice in my coffee mug!\""],
          lines: {
            perfect: "Woody piped the leak straight into the greenhouse—instant bloom!",
            counter: "Terra stacked dry regolith sandbags to halt the flood.",
            super: "Duo built a slick hydroponic loop and won loud applause!",
            harmony: "Teammates diverted the chill and patched the seam dry.",
            gag: "Blaze hit it with a torch—congrats, the hall is now a free Mars sauna!",
          },
          gagTitle: "Corridor Sauna",
        },
        {
          id: "c4", stage: 1, element: "earth", kind: "comedy",
          line: "Teens built a 3m mud selfie wall blocking our hatch!",
          grumbles: ["Teen: \"Don't bump it! Took two hours!\"", "Guard: \"Clear the ramp or get fined!\""],
          lines: {
            perfect: "Jin refined ore straight from the red wall for shiny ship struts!",
            counter: "Woody wove quick vines to brace it sideways—still selfie-ready.",
            super: "Terra & Jin teamed up to sculpt a viral Mars windbreak arch!",
            harmony: "Crew moved the dirt peacefully between quick group photos.",
            gag: "Aqua tried hosing it down and got a full-helmet mud-mask spa!",
          },
          gagTitle: "Red-Dust Facial",
        },
        {
          id: "c5", stage: 1, element: "wood", kind: "comedy",
          line: "Uncle's mutant kelp crept into the office to steal coffee!",
          grumbles: ["Warden: \"It drank half my latte!\"", "Uncle: \"Leave some for miso soup!\""],
          lines: {
            perfect: "Blaze crisped it into savory Mars seaweed snacks for everyone!",
            counter: "Jin trimmed the vent spotless and boxed Uncle's soup supply.",
            super: "Duo roasted excess kelp into biofuel packs—smells delicious!",
            harmony: "Team untangled the vines and rescued the coffee maker.",
            gag: "Aqua watered the vent by habit—the kelp doubled in size and knocked!",
          },
          gagTitle: "Kelp Turbo-Growth",
        },
        {
          id: "c6", stage: 1, element: "fire", kind: "crisis",
          line: "Solar flare overheated the breaker—Wi-Fi is dying!",
          grumbles: ["Tenant: \"Stream stuck at 99% forever!\"", "Tenant: \"No Wi-Fi is worse than no air!\""],
          lines: {
            perfect: "Terra strapped on ceramic heat-sink clay—cool and steady!",
            counter: "Aqua fogged the sparks away; the green Wi-Fi light returned.",
            super: "Duo wired a cooling loop that even boosted everyone's ping!",
            harmony: "Temporary jumpers spread the surge and saved movie night.",
            gag: "Blaze fought fire with fire and toasted two burnt slices on the breaker!",
          },
          gagTitle: "Breaker Toast",
        },
        {
          id: "c7", stage: 1, element: "metal", kind: "comedy",
          line: "Midnight heavy-metal jam is waking up sleeping twins!",
          grumbles: ["Parent: \"Their eyes just closed!\"", "Parent: \"That amp is going to orbit!\""],
          lines: {
            perfect: "Aqua hung a sound-damping water curtain—twins slept like rocks!",
            counter: "Blaze loosened the roaring rack bolts and calmed the volume.",
            super: "Duo converted the bass rumble into power and inspired soft jazz!",
            harmony: "Pads and polite chats finally struck a peaceful truce.",
            gag: "Jin yelled \"I know metal!\" and ripped an even louder guitar solo!",
          },
          gagTitle: "Uninvited Solo",
        },
        {
          id: "c8", stage: 1, element: "water", kind: "comedy",
          line: "Mars's only boba shop exploded into a tapioca flood!",
          grumbles: ["Barista: \"My Earth pearls are escaping!\"", "Queue: \"My boots are glued down!\""],
          lines: {
            perfect: "Woody composted the syrup spill for greenhouse beds—five free cups!",
            counter: "Terra built a quick red-soil dike and saved everyone's boots.",
            super: "Duo sorted the pearls cleanly and sparked free Mars refills!",
            harmony: "Team scooped the sticky flood—messy hands, happy crowd.",
            gag: "Jin whacked the valve and glazed his helmet in caramel boba pudding!",
          },
          gagTitle: "Caramel Helmet",
        },
        // Stage 2 EN
        {
          id: "s2_c1", stage: 2, element: "water", kind: "comedy",
          line: "Neighbor washed three rovers in the hall—knee-deep suds!",
          clue: "🧭 Who absorbs this water? (Or who blocks it?)",
          grumbles: ["Driver: \"Foam is flooding my shoe rack!\"", "Neighbor: \"Too slow—less spare parts for you!\""],
          lines: {
            perfect: "Woody piped the eco-suds to rinse greenhouse leaves and waxed the rovers!",
            counter: "Terra dug a dry soil trench to drain the suds cleanly.",
            super: "Duo built a car-wash recycle loop and scored bonus bath pipes!",
            harmony: "Team squeegeed the foam away to grateful cheers.",
            gag: "Blaze tried blow-drying the foam and blew a two-story rainbow bubble!",
          },
          gagTitle: "Giant Rainbow Bubble",
        },
        {
          id: "s2_c2", stage: 2, element: "fire", kind: "comedy",
          line: "Braised-snack stall cranked the stove—smoke alarms blaring!",
          clue: "🧭 Who absorbs this heat? (Or who douses it?)",
          grumbles: ["Chef: \"My tofu pot is scorching!\"", "Tenant: \"My ears hurt—trimming your reward!\""],
          lines: {
            perfect: "Terra built a clay heat-keeper kiln—the aroma drew a happy line!",
            counter: "Aqua misted the flare-up and silenced the roaring alarm.",
            super: "Duo rigged a slow-simmer circuit and scored free midnight snacks!",
            harmony: "Team dialed down the burner and cleared the hallway haze.",
            gag: "Woody tossed cilantro to cool it and made charred space salad!",
          },
          gagTitle: "Charred Cilantro Pot",
        },
        {
          id: "s2_c3", stage: 2, element: "earth", kind: "comedy", comboChance: true,
          line: "Mars parcel mountain collapsed, burying the whole corridor!",
          clue: "🧭 Who refines good metal from earth? (Great for Duo!)",
          grumbles: ["Tenant: \"My foot-spa box is crushed underneath!\"", "Courier: \"Waited too long—fewer bonus parts!\""],
          lines: {
            perfect: "Jin refined shelving struts from the dust—every box sorted in 3 minutes!",
            counter: "Woody lashed the leaning stack with vines and opened the path.",
            super: "Duo built an automated slide depot—the courier cried happy tears!",
            harmony: "Team sorted the packages neatly and freed the hallway.",
            gag: "Aqua hosed the pile and turned everyone's boxes into red mud soup!",
          },
          gagTitle: "Mud-Soup Parcels",
        },
        {
          id: "s2_c4", stage: 2, element: "metal", kind: "crisis",
          line: "Airlock sliding door jammed with a delivery rider stuck inside!",
          clue: "🧭 Who flows from metal to ease it? (Or melts the jam?)",
          grumbles: ["Rider: \"This beef noodle soup is getting soggy!\"", "Guard: \"Too slow—docking one bathhouse part!\""],
          lines: {
            perfect: "Aqua flushed water-lube into the rail—door glided open plus free sides!",
            counter: "Blaze warmed the stuck latch gently until the rider slipped free.",
            super: "Duo upgraded the hatch to a whisper-quiet sensor door!",
            harmony: "Crew calmed the rider and pried the track back in line.",
            gag: "Woody wedged a bamboo pole—it snapped and smashed the door button!",
          },
          gagTitle: "Bamboo Door Jam",
        },
        {
          id: "s2_c5", stage: 2, element: "wood", kind: "comedy",
          line: "Greenhouse rosemary grew wild and hid every door number!",
          clue: "🧭 Who turns wild wood into value? (Or trims it clean?)",
          grumbles: ["Tenant: \"I can't even find my own door!\"", "Tenant: \"Lost for ages—less parts for you!\""],
          lines: {
            perfect: "Blaze roasted artisan rosemary tea bags for a deck-wide tea party!",
            counter: "Jin laser-trimmed spotless door plaques in three seconds flat.",
            super: "Duo distilled rosemary bath oil—instant luxury Mars spa!",
            harmony: "Team braided the stems into a neat arch so folks got home.",
            gag: "Terra dumped rich compost and turned the corridor into a jungle!",
          },
          gagTitle: "Rosemary Jungle",
        },
        {
          id: "s2_c6", stage: 2, element: "fire", kind: "crisis", comboChance: true,
          line: "Solar flare superheated the hull—bathhouse hot pipe is spiking!",
          clue: "🧭 Who absorbs this heat wave? (Try a Duo Combo!)",
          grumbles: ["Warden: \"The pressure gauge is spinning wild!\"", "Warden: \"Too late—one less heater valve for you!\""],
          lines: {
            perfect: "Terra tiled ceramic heat-sinks to bank free heat for a whole month!",
            counter: "Aqua misted the hot manifold and stabilized the pressure.",
            super: "Duo stored solar flare heat in the water tower—free hot baths all week!",
            harmony: "Team vented the line carefully until the flare passed.",
            gag: "Jin tapped the pipe with a hammer—steam launched his helmet like a balloon!",
          },
          gagTitle: "Helmet Hot-Air Balloon",
        },
        {
          id: "s2_c7", stage: 2, element: "water", kind: "comedy",
          line: "Laundry bot went haywire—soap snow filled the drying room!",
          clue: "🧭 Who absorbs this splash? (Or walls it off?)",
          grumbles: ["Tenant: \"My lucky space socks are floating away!\"", "Tenant: \"Took forever—trimming your tip!\""],
          lines: {
            perfect: "Woody routed the mild suds to fragrant herbs—fresh socks and fresh air!",
            counter: "Terra packed absorbent red-clay dams and rescued every sock.",
            super: "Duo tuned it into a turbo spin-dryer—fluffy laundry in 3 minutes!",
            harmony: "Team fished out stray socks and mopped the floor dry.",
            gag: "Blaze blasted a hairdryer and triggered rainbow bubble rain from the ceiling!",
          },
          gagTitle: "Ceiling Bubble Rain",
        },
        {
          id: "s2_c8", stage: 2, element: "metal", kind: "comedy", comboChance: true,
          line: "Neighbor's robo-vac rebelled and is chasing ankles!",
          clue: "🧭 Who absorbs this metal rush? (Combo pays big!)",
          grumbles: ["Tenant: \"It just tried to eat my slippers!\"", "Tenant: \"Out of breath—minus one part!\""],
          lines: {
            perfect: "Aqua grounded its static with cool mist—it happily polished the hall!",
            counter: "Blaze warmed its thermal sensor so it snoozed right on the spot.",
            super: "Duo upgraded it into a polite Mars butler serving hot tea while sweeping!",
            harmony: "Team cornered the bot and flipped its power switch safely.",
            gag: "Jin challenged it to a tool duel—and lost his wrench to its dustbin!",
          },
          gagTitle: "Missing Wrench",
        },
        {
          id: "s2_c9", stage: 2, element: "earth", kind: "comedy",
          line: "Mars dust storm blew into the lobby—couches turned to dunes!",
          clue: "🧭 Who refines red sand into treasure? (Or holds it down?)",
          grumbles: ["Tenant: \"My tea is 50% Mars grit!\"", "Chair: \"Too slow—holding back one bath tile!\""],
          lines: {
            perfect: "Jin sintered the red dust into glossy micro-crystal lobby tiles!",
            counter: "Woody laid moss-grip mats to lock the dust down fast.",
            super: "Duo installed an anti-dust air curtain—no more gritty tea!",
            harmony: "Team dusted the sofas and swept the lounge livable again.",
            gag: "Aqua splashed a bucket onto the couch—surprise lobby mud bath for all!",
          },
          gagTitle: "Lobby Mud Bath",
        },
      ],
    },
  };

  // --- Geometry for Circular Wuxing Dial (viewBox 0 0 120 120) ---
  const PENT_CX = 60;
  const PENT_CY = 60;
  const PENT_R = 40;
  const PENT_POS = {};
  ELEMENTS.forEach((elId, idx) => {
    const angle = (-Math.PI / 2) + (idx * 2 * Math.PI) / 5;
    PENT_POS[elId] = {
      x: +(PENT_CX + PENT_R * Math.cos(angle)).toFixed(1),
      y: +(PENT_CY + PENT_R * Math.sin(angle)).toFixed(1),
    };
  });

  // --- Audio ---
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

  // --- Persistence (Gags + Multi-Room Progress) ---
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
    } catch {}
  }

  function defaultRoomsProgress() {
    return {
      1: { unlocked: false, tier: 1, pct: 0, adClaimed: false },
      2: { unlocked: false, tier: 1, pct: 0, adClaimed: false },
    };
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PROGRESS);
      if (!raw) return { rooms: defaultRoomsProgress() };
      const parsed = JSON.parse(raw);
      const rooms = defaultRoomsProgress();
      if (parsed && parsed.rooms) {
        [1, 2].forEach((st) => {
          if (parsed.rooms[st]) rooms[st] = { ...rooms[st], ...parsed.rooms[st] };
        });
      }
      return { rooms };
    } catch {
      return { rooms: defaultRoomsProgress() };
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY_PROGRESS, JSON.stringify({ rooms: state.rooms }));
    } catch {}
  }

  const GAG_KEYS_S1 = ["c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8"];
  const GAG_KEYS_S2 = ["s2_c1", "s2_c2", "s2_c3", "s2_c4", "s2_c5", "s2_c6", "s2_c7", "s2_c8", "s2_c9"];
  const GAG_KEYS_CLASH = ["g_clash_1", "g_clash_2"];
  const ALL_GAG_KEYS = [...GAG_KEYS_S1, ...GAG_KEYS_S2, ...GAG_KEYS_CLASH];

  // --- State ---
  const initialProgress = loadProgress();
  const state = {
    lang: "zh",
    soundOn: true,
    stage: 1, // 1 | 2
    phase: "intro", // intro | playing | settled
    modalOpen: null, // null | 'result' | 'combo_intro' | 'gags' | 'wuxing' | 'ad'
    parts: 0,
    adClaimed: false,
    resolvedCount: 0,
    perfectCount: 0,
    normalCount: 0,
    duoTutorialDone: false,
    s2ComboIntroShown: false,
    pendingComboIntro: false,
    spawnQueue: [],
    activeCards: [],
    nextSpawnIn: 3.5,
    crewCooldowns: { metal: 0, wood: 0, water: 0, fire: 0, earth: 0 },
    selectedCardId: null,
    selectedIds: [],
    dialManualEl: null,
    pendingResult: null,
    unlockedGags: loadSavedGags(),
    rooms: initialProgress.rooms,
    adTimer: null,
    rafId: null,
    lastTs: 0,
    drag: null,
  };

  const $ = (id) => document.getElementById(id);
  const el = {
    appShell: $("app-shell"),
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
    helperTitle: $("helper-title"),
    wxLegendRow: $("wx-legend-row"),
    tutBanner: $("tut-banner"),
    cardsZone: $("cards-zone"),
    dispatchStatus: $("dispatch-status"),
    dispatchBtn: $("dispatch-btn"),
    crewDock: $("crew-dock"),
    edgeFlashLayer: $("edge-flash-layer"),
    toastLayer: $("toast-layer"),
    // Big Result Overlay
    resultOverlay: $("result-overlay"),
    resultCard: $("result-card"),
    resultBadgeRow: $("result-badge-row"),
    resultTitle: $("result-title"),
    resultGagText: $("result-gag-text"),
    resultUnlockPill: $("result-unlock-pill"),
    resultContinueBtn: $("result-continue-btn"),
    resultRingFg: $("result-ring-fg"),
    resultRingNum: $("result-ring-num"),
    resultContinueLabel: $("result-continue-label"),
    // Stage 2 One-Time Combo Intro Overlay
    comboIntroOverlay: $("combo-intro-overlay"),
    comboIntroTitle: $("combo-intro-title"),
    comboIntroBody: $("combo-intro-body"),
    comboIntroBtn: $("combo-intro-btn"),
    // Intro & Settlement & Modals
    introOverlay: $("intro-overlay"),
    introTitle: $("intro-title"),
    introSub: $("intro-sub"),
    introDesc: $("intro-desc"),
    introMotto: $("intro-motto"),
    startBtn: $("start-btn"),
    startS2Btn: $("start-s2-btn"),
    settleOverlay: $("settle-overlay"),
    settleTitle: $("settle-title"),
    settleSub: $("settle-sub"),
    roomSvgWrap: $("room-svg-wrap"),
    tierChips: $("tier-chips"),
    shipRoomsStrip: $("ship-rooms-strip"),
    settleQuote: $("settle-quote"),
    statPerfectVal: $("stat-perfect-val"),
    statPerfectLbl: $("stat-perfect-lbl"),
    statNormalVal: $("stat-normal-val"),
    statNormalLbl: $("stat-normal-lbl"),
    statGagsVal: $("stat-gags-val"),
    statGagsLbl: $("stat-gags-lbl"),
    fakeAdBtn: $("fake-ad-btn"),
    nextStageBtn: $("next-stage-btn"),
    settleGagsBtn: $("settle-gags-btn"),
    copyShareBtn: $("copy-share-btn"),
    settleReplayRow: $("settle-replay-row"),
    replayBtn: $("replay-btn"),
    replayS1Btn: $("replay-s1-btn"),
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

  function stageCfg(st = state.stage) {
    return STAGE_CONFIG[st];
  }

  function roomText(st = state.stage) {
    return t().stageRooms[st];
  }

  function crewDisplay(id) {
    return `${ELEMENT_META[id].emoji}${t().crew[id].name}`;
  }

  function isSoloTutorialPhase() {
    return state.stage === 1 && state.resolvedCount < 3;
  }

  function canUseComboLabels() {
    if (state.stage === 1) return state.resolvedCount >= 3;
    return state.s2ComboIntroShown;
  }

  function maxSelectableCrew() {
    return isSoloTutorialPhase() ? 1 : 2;
  }

  function currentMaxActiveCards() {
    if (state.stage === 1) {
      return state.resolvedCount < 3 ? 1 : 2;
    }
    return stageCfg(2).rushAt.includes(state.resolvedCount) ? 3 : 2;
  }

  function getTutorialGuideForCard(cardId) {
    if (state.stage !== 1) return null;
    if (state.resolvedCount === 0 && cardId === "c1") {
      return { mode: "counter_only", badge: t().tutBadge, banner: t().tut1Banner, cardHint: t().tut1CardHint, glowCrew: ["water"] };
    }
    if (state.resolvedCount === 1 && cardId === "c5") {
      return { mode: "gen_only", badge: t().tutBadge, banner: t().tut2Banner, cardHint: t().tut2CardHint, glowCrew: ["fire"] };
    }
    if (state.resolvedCount === 2 && cardId === "c2") {
      return { mode: "gag_only", badge: t().tutBadge, banner: t().tut3Banner, cardHint: t().tut3CardHint, glowCrew: ["wood"] };
    }
    if (!state.duoTutorialDone && cardId === "c4") {
      return { mode: "full", badge: t().comboBadge, banner: t().tutDuoBanner, cardHint: t().tutDuoCardHint, glowCrew: ["earth", "metal"] };
    }
    return null;
  }

  function getSelectedCardObj() {
    if (!state.selectedCardId) return null;
    const slot = state.activeCards.find((s) => s.cardId === state.selectedCardId);
    if (!slot) return null;
    return t().cards.find((c) => c.id === slot.cardId) || null;
  }

  function ensureValidSelectedCard() {
    if (state.activeCards.length === 0) {
      state.selectedCardId = null;
      return;
    }
    if (!state.activeCards.some((s) => s.cardId === state.selectedCardId)) {
      state.selectedCardId = state.activeCards[0].cardId;
      state.dialManualEl = null;
    }
  }

  function resolveDispatch(card, crewIds) {
    const problemEl = card.element;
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
        return { type: card.comboChance ? "combo_jackpot" : "super_combo", boosted };
      }
      return { type: "harmony_combo", boosted };
    }
    return { type: "clash_gag" };
  }

  function getPairRelation(a1, a2) {
    return GENERATES[a1] === a2 || GENERATES[a2] === a1 ? "generate" : "clash";
  }

  function getRoomTier(parts, st = state.stage, adClaimed = state.adClaimed) {
    const th = stageCfg(st).tierThresholds;
    if (adClaimed || parts >= th[3]) return 4;
    if (parts >= th[2]) return 3;
    if (parts >= th[1]) return 2;
    return 1;
  }

  function getRoomPct(parts, st = state.stage, adClaimed = state.adClaimed) {
    if (adClaimed) return 100;
    const tier = getRoomTier(parts, st, false);
    return Math.min(100, Math.round((tier / 4) * 100));
  }

  // --- SVG Artwork ---
  function helmetSvg(elId) {
    const colors = {
      metal: { suit: "#d69e2e", trim: "#854d0e", visor: "#1e293b", glass: "#fef08a" },
      wood:  { suit: "#1f9d68", trim: "#115e3b", visor: "#132a20", glass: "#a7f3d0" },
      water: { suit: "#2180c2", trim: "#114b78", visor: "#102738", glass: "#bae6fd" },
      fire:  { suit: "#df4d22", trim: "#91290b", visor: "#33140b", glass: "#fed7aa" },
      earth: { suit: "#a65c29", trim: "#663413", visor: "#29180d", glass: "#fde68a" },
    }[elId];
    return `<svg class="crew-helmet" viewBox="0 0 48 48" aria-hidden="true">
      <rect x="11" y="34" width="26" height="11" rx="5" fill="${colors.suit}" stroke="${colors.trim}" stroke-width="2.2"/>
      <rect x="16" y="36" width="16" height="4" rx="2" fill="${colors.trim}" opacity="0.45"/>
      <circle cx="24" cy="21" r="15" fill="${colors.suit}" stroke="${colors.trim}" stroke-width="2.4"/>
      <circle cx="24" cy="21" r="11" fill="${colors.visor}"/>
      <path d="M16 17c1.5-3.5 5-5.5 8.5-5" stroke="${colors.glass}" stroke-width="2.8" stroke-linecap="round" fill="none" opacity="0.92"/>
      <circle cx="31" cy="24" r="1.9" fill="${colors.glass}" opacity="0.75"/>
      <circle cx="24" cy="5.5" r="2.4" fill="${colors.trim}"/>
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
      <text x="190" y="25" text-anchor="middle" fill="#fdebe5" font-size="16" font-weight="800">${state.lang === "zh" ? "火星扣留場 · 滿位!" : "MARS LOT FULL!"}</text>
    </svg>`;
  }

  function getDialTargetElement() {
    if (state.dialManualEl) return state.dialManualEl;
    const card = getSelectedCardObj();
    return card ? card.element : null;
  }

  function renderWuxingDial() {
    const targetEl = getDialTargetElement();
    const selCard = getSelectedCardObj();
    const tut = selCard && !state.dialManualEl ? getTutorialGuideForCard(selCard.id) : null;
    const isStage2 = state.stage === 2;

    // Stage 1: highlight answers per tutorial mode (zero contradiction on Q1/Q2/Q3!)
    // Stage 2: NO answer spoiling! Highlight ONLY the problem element node while keeping all 5 green Generate & 5 blue Counter arrows clearly visible so the player deduces!
    const allowGenHi = !isStage2 && (!tut || tut.mode === "full" || tut.mode === "gen_only");
    const allowCntHi = !isStage2 && (!tut || tut.mode === "full" || tut.mode === "counter_only");
    const counterEl = targetEl && allowCntHi ? COUNTERED_BY[targetEl] : null;
    const genOutEl = targetEl && allowGenHi ? GENERATES[targetEl] : null;

    let genEdges = "";
    ELEMENTS.forEach((from) => {
      const to = GENERATES[from];
      const p1 = PENT_POS[from], p2 = PENT_POS[to];
      const dx = p2.x - p1.x, dy = p2.y - p1.y, len = Math.hypot(dx, dy);
      const sx = p1.x + (dx / len) * 15, sy = p1.y + (dy / len) * 15;
      const ex = p2.x - (dx / len) * 17, ey = p2.y - (dy / len) * 17;
      if (isStage2) {
        // Full bright green outer cycle so player can follow green arrow from any node!
        genEdges += `<line class="wx-edge" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="var(--success)" stroke-width="2.6" stroke-opacity="0.92" marker-end="url(#arrow-gen-hi)"/>`;
      } else {
        const isHi = Boolean(genOutEl && from === targetEl && to === genOutEl);
        genEdges += `<line class="wx-edge" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${isHi ? "var(--success)" : "var(--border-strong)"}" stroke-width="${isHi ? "3.8" : "1.8"}" stroke-opacity="${!targetEl ? "0.7" : isHi ? "1" : "0.18"}" marker-end="${isHi ? "url(#arrow-gen-hi)" : "url(#arrow-gen)"}"/>`;
      }
    });

    let cntEdges = "";
    ELEMENTS.forEach((from) => {
      const to = COUNTERS[from];
      const p1 = PENT_POS[from], p2 = PENT_POS[to];
      const dx = p2.x - p1.x, dy = p2.y - p1.y, len = Math.hypot(dx, dy);
      const sx = p1.x + (dx / len) * 15, sy = p1.y + (dy / len) * 15;
      const ex = p2.x - (dx / len) * 17, ey = p2.y - (dy / len) * 17;
      if (isStage2) {
        // Full visible blue inner star so player can trace who counters any node!
        cntEdges += `<line class="wx-edge" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="var(--info)" stroke-width="1.9" stroke-dasharray="3.5 2.5" stroke-opacity="0.72" marker-end="url(#arrow-cnt-hi)"/>`;
      } else {
        const isHi = Boolean(counterEl && from === counterEl && to === targetEl);
        cntEdges += `<line class="wx-edge" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${isHi ? "var(--info)" : "var(--border-strong)"}" stroke-width="${isHi ? "3.6" : "1.3"}" stroke-dasharray="${isHi ? "none" : "3 3"}" stroke-opacity="${!targetEl ? "0.45" : isHi ? "1" : "0.12"}" ${isHi ? "marker-end=\"url(#arrow-cnt-hi)\"" : ""}/>`;
      }
    });

    let nodes = "";
    ELEMENTS.forEach((elId) => {
      const p = PENT_POS[elId], meta = ELEMENT_META[elId];
      const isTarget = targetEl === elId;
      const isCounter = counterEl === elId;
      const isGenOut = genOutEl === elId;
      const isRelated = isStage2 || !targetEl || isTarget || isCounter || isGenOut;
      const strokeCol = isTarget ? "var(--primary)" : isGenOut ? "var(--success)" : isCounter ? "var(--info)" : "var(--border-strong)";
      const sw = isTarget ? "3.8" : isGenOut || isCounter ? "3.2" : "1.9";

      let tagBadge = "";
      if (!isStage2) {
        if (isCounter) {
          tagBadge = `<circle cx="${p.x + 11.5}" cy="${p.y - 10.5}" r="10.5" fill="var(--info)"/>
            <text x="${p.x + 11.5}" y="${p.y - 6}" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="900">${t().dialCounterTag.slice(0, 1)}</text>`;
        } else if (isGenOut) {
          tagBadge = `<circle cx="${p.x + 11.5}" cy="${p.y - 10.5}" r="10.5" fill="var(--success)"/>
            <text x="${p.x + 11.5}" y="${p.y - 6}" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="900">${t().dialGenTag.slice(0, 1)}</text>`;
        }
      }

      nodes += `<g class="wx-node ${isTarget ? "is-active" : ""} ${!isRelated ? "is-dim" : ""}" data-wx-node="${elId}">
        <circle cx="${p.x}" cy="${p.y}" r="14.5" fill="${meta.bg}" stroke="${strokeCol}" stroke-width="${sw}"/>
        <text x="${p.x}" y="${p.y + 6}" text-anchor="middle" font-size="18" dominant-baseline="auto">${meta.emoji}</text>
        ${tagBadge}
      </g>`;
    });

    el.wuxingSvgWrap.innerHTML = `<svg class="wuxing-svg" viewBox="0 0 120 120" role="img" aria-label="Five-Element dial">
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
        renderHelperPanel();
      });
    });
  }

  function renderHelperPanel() {
    const selCard = getSelectedCardObj();
    if (state.stage === 2) {
      el.helperTitle.textContent = t().helperTitleS2;
      el.wxLegendRow.innerHTML = `
        <span class="wx-pill wx-pill-gen">${t().s2RuleGen}</span>
        <span class="wx-pill wx-pill-cnt">${t().s2RuleCnt}</span>
      `;
      if (selCard && selCard.comboChance) {
        el.tutBanner.textContent = t().s2ComboBanner;
        el.tutBanner.classList.remove("hidden");
      } else {
        el.tutBanner.classList.add("hidden");
      }
      return;
    }

    el.helperTitle.textContent = t().helperTitle;
    const targetEl = getDialTargetElement();
    const tut = selCard && !state.dialManualEl ? getTutorialGuideForCard(selCard.id) : null;

    if (!targetEl) {
      el.wxLegendRow.innerHTML = `<span class="wx-pill wx-pill-hint">${t().dialIdleHint}</span>`;
    } else if (tut && tut.mode === "counter_only") {
      const cEl = COUNTERED_BY[targetEl];
      el.wxLegendRow.innerHTML = `<span class="wx-pill wx-pill-cnt">${t().dialCounterPill(ELEMENT_META[cEl].emoji, t().elements[cEl])}</span>`;
    } else if (tut && tut.mode === "gen_only") {
      const gEl = GENERATES[targetEl];
      el.wxLegendRow.innerHTML = `<span class="wx-pill wx-pill-gen">${t().dialGenPill(ELEMENT_META[gEl].emoji, t().elements[gEl])}</span>`;
    } else if (tut && tut.mode === "gag_only") {
      el.wxLegendRow.innerHTML = `<span class="wx-pill wx-pill-gag">${t().dialGagPill(ELEMENT_META.wood.emoji, t().crew.wood.name)}</span>`;
    } else {
      const cEl = COUNTERED_BY[targetEl];
      const gEl = GENERATES[targetEl];
      el.wxLegendRow.innerHTML = `
        <span class="wx-pill wx-pill-cnt">${t().dialCounterPill(ELEMENT_META[cEl].emoji, t().elements[cEl])}</span>
        <span class="wx-pill wx-pill-gen">${t().dialGenPill(ELEMENT_META[gEl].emoji, t().elements[gEl])}</span>
      `;
    }

    if (tut) {
      el.tutBanner.textContent = tut.banner;
      el.tutBanner.classList.remove("hidden");
    } else {
      el.tutBanner.classList.add("hidden");
    }
  }

  function buildRoom1Svg(parts) {
    const tier = getRoomTier(parts, 1, state.adClaimed);
    const t2 = tier >= 2, t3 = tier >= 3, t4 = tier >= 4;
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
      <text x="190" y="36" text-anchor="middle" fill="#fffaf3" font-size="15" font-weight="800">${roomText(1).full} · ${tier}/4</text>
    </svg>`;
  }

  function buildRoom2Svg(parts) {
    const tier = getRoomTier(parts, 2, state.adClaimed);
    const t2 = tier >= 2, t3 = tier >= 3, t4 = tier >= 4;
    return `<svg viewBox="0 0 380 185" width="100%" height="185" role="img" aria-label="Mars View Hot Bathhouse">
      <rect x="0" y="0" width="380" height="185" fill="#dce6eb"/>
      <rect x="14" y="14" width="352" height="157" rx="22" fill="#f4f7f8" stroke="#475569" stroke-width="4"/>
      <!-- Warm tile floor & wooden bath mat (Tier 1) -->
      <rect x="18" y="138" width="344" height="29" rx="4" fill="#cbd5e1"/>
      <rect x="28" y="144" width="90" height="14" rx="4" fill="#c78b4e" stroke="#6b4226" stroke-width="1.8"/>
      <line x1="46" y1="144" x2="46" y2="158" stroke="#6b4226" stroke-width="1.5"/>
      <line x1="64" y1="144" x2="64" y2="158" stroke="#6b4226" stroke-width="1.5"/>
      <line x1="82" y1="144" x2="82" y2="158" stroke="#6b4226" stroke-width="1.5"/>
      <line x1="100" y1="144" x2="100" y2="158" stroke="#6b4226" stroke-width="1.5"/>
      <!-- Shower stall (Tier 1) -->
      <line x1="42" y1="58" x2="42" y2="138" stroke="#64748b" stroke-width="4"/>
      <path d="M42 64 Q58 58 64 70" fill="none" stroke="#64748b" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="66" cy="73" rx="10" ry="4" fill="#94a3b8" stroke="#475569" stroke-width="1.5"/>
      <line x1="60" y1="81" x2="57" y2="94" stroke="#38bdf8" stroke-width="2" stroke-dasharray="3 3"/>
      <line x1="66" y1="81" x2="66" y2="97" stroke="#38bdf8" stroke-width="2" stroke-dasharray="3 3"/>
      <line x1="72" y1="81" x2="75" y2="94" stroke="#38bdf8" stroke-width="2" stroke-dasharray="3 3"/>
      <!-- Tier 4: Panoramic Mars Sunset Window (behind tub) -->
      <g opacity="${t4 ? "1" : "0.14"}">
        <rect x="112" y="48" width="156" height="58" rx="14" fill="#f59e6c" stroke="#475569" stroke-width="3.5"/>
        <rect x="114" y="50" width="152" height="32" rx="12" fill="#4f291c" opacity="0.52"/>
        <circle cx="234" cy="68" r="11" fill="#fde68a"/>
        <path d="M114 96 Q156 76 198 90 T266 84 L266 104 L114 104 Z" fill="#b84c27"/>
      </g>
      <!-- Tier 2: Heated Cedar Soaking Tub & Steam -->
      <g opacity="${t2 ? "1" : "0.14"}">
        <path d="M148 92 Q144 82 150 72 M190 90 Q186 78 192 68 M230 92 Q226 82 232 72" stroke="#ffffff" stroke-width="3.5" fill="none" stroke-linecap="round" opacity="0.82"/>
        <ellipse cx="190" cy="110" rx="68" ry="13" fill="#56ccf2" stroke="#6b4226" stroke-width="2.5"/>
        <path d="M122 110 L130 148 Q190 158 250 148 L258 110 Z" fill="#c78b4e" stroke="#6b4226" stroke-width="2.5"/>
        <path d="M125 126 Q190 136 255 126" fill="none" stroke="#854d0e" stroke-width="3"/>
        <path d="M128 140 Q190 150 252 140" fill="none" stroke="#854d0e" stroke-width="3"/>
      </g>
      <!-- Tier 3: Fog-Free Glowing Mirror & Heated Towel Rack -->
      <g opacity="${t3 ? "1" : "0.14"}">
        <circle cx="316" cy="74" r="24" fill="#e0f2fe" stroke="#f59e0b" stroke-width="3.5"/>
        <path d="M304 66 L316 56 M306 78 L326 60" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.85"/>
        <rect x="284" y="108" width="64" height="5" rx="2.5" fill="#64748b"/>
        <rect x="288" y="111" width="11" height="24" rx="3" fill="#d69e2e" stroke="#475569" stroke-width="1.2"/>
        <rect x="301" y="111" width="11" height="24" rx="3" fill="#2f9e6b" stroke="#475569" stroke-width="1.2"/>
        <rect x="314" y="111" width="11" height="24" rx="3" fill="#2b8ac6" stroke="#475569" stroke-width="1.2"/>
        <rect x="327" y="111" width="11" height="24" rx="3" fill="#e05a2b" stroke="#475569" stroke-width="1.2"/>
      </g>
      <!-- Tier 4: Rubber Ducks & 5 Relaxing Crew -->
      <g opacity="${t4 ? "1" : "0.14"}">
        <ellipse cx="164" cy="109" rx="7" ry="4.5" fill="#facc15" stroke="#854d0e" stroke-width="1.2"/>
        <circle cx="169" cy="104" r="3.8" fill="#facc15" stroke="#854d0e" stroke-width="1.2"/>
        <polygon points="172,104 176,105 172,106.5" fill="#ea580c"/>
        <ellipse cx="216" cy="108" rx="6" ry="4" fill="#facc15" stroke="#854d0e" stroke-width="1.2"/>
        <circle cx="220" cy="103.5" r="3.4" fill="#facc15" stroke="#854d0e" stroke-width="1.2"/>
        <circle cx="144" cy="158" r="9.5" fill="#d69e2e" stroke="#2a211b" stroke-width="1.6"/>
        <circle cx="167" cy="158" r="9.5" fill="#2f9e6b" stroke="#2a211b" stroke-width="1.6"/>
        <circle cx="190" cy="158" r="9.5" fill="#2b8ac6" stroke="#2a211b" stroke-width="1.6"/>
        <circle cx="213" cy="158" r="9.5" fill="#e05a2b" stroke="#2a211b" stroke-width="1.6"/>
        <circle cx="236" cy="158" r="9.5" fill="#b36b37" stroke="#2a211b" stroke-width="1.6"/>
      </g>
      <rect x="74" y="18" width="232" height="26" rx="13" fill="#2a3441" opacity="0.88"/>
      <text x="190" y="36" text-anchor="middle" fill="#fffaf3" font-size="15" font-weight="800">${roomText(2).full} · ${tier}/4</text>
    </svg>`;
  }

  function buildRoomSvg(parts, st = state.stage) {
    return st === 2 ? buildRoom2Svg(parts) : buildRoom1Svg(parts);
  }

  // --- Rendering ---
  function renderHeader() {
    const cfg = stageCfg();
    const tier = getRoomTier(state.parts);
    const pct = state.adClaimed ? 100 : Math.min(100, Math.round((state.parts / cfg.targetParts) * 100));
    el.appShell.classList.toggle("is-stage-2", state.stage === 2);
    el.roomShort.textContent = roomText().short;
    el.roomTierLabel.textContent = t().tierCounter(tier);
    el.progressFill.style.width = `${pct}%`;
    el.cardCounter.textContent = `${state.resolvedCount}/${cfg.order.length}`;
    el.gagBtnText.textContent = t().gagBtnLabel;
    el.gagCount.textContent = `${Object.keys(state.unlockedGags).length}`;
    el.soundBtn.textContent = state.soundOn ? "🔊" : "🔇";
    el.langBtn.textContent = state.lang === "zh" ? "EN" : "中";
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
      if (isSoloTutorialPhase()) {
        el.dispatchStatus.textContent = t().statusPickCrewSolo;
      } else if (state.stage === 2 && !state.s2ComboIntroShown) {
        el.dispatchStatus.textContent = t().statusPickCrewS2Basic;
      } else {
        el.dispatchStatus.textContent = t().statusPickCrewFree;
      }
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
        const isSel = state.selectedCardId === card.id;
        const tut = getTutorialGuideForCard(card.id);
        const cEl = COUNTERED_BY[card.element];
        const gEl = GENERATES[card.element];

        let kindText = card.kind === "crisis" ? t().kindCrisis : t().kindComedy;
        let kindCls = card.kind === "crisis" ? "card-kind is-crisis" : "card-kind";
        if (tut) {
          kindText = tut.badge;
          kindCls = tut.badge === t().comboBadge ? "card-kind is-combo" : "card-kind is-tut";
        } else if (state.stage === 2 && card.comboChance) {
          kindText = t().comboBadge;
          kindCls = "card-kind is-combo";
        }

        // Stage 1: answer-sheet pills (tutorial-aware, zero contradiction on Q1/Q2/Q3)
        // Stage 2: directional relationship clue ONLY (no answer element named!)
        let hintBlockHtml = "";
        if (state.stage === 2) {
          hintBlockHtml = `<div class="card-clue-line">${card.clue}</div>`;
        } else if (tut && tut.mode === "counter_only") {
          hintBlockHtml = `<div class="card-cheat-row"><span class="card-cheat-pill is-cnt">${t().cardCounterShort(ELEMENT_META[cEl].emoji, t().elements[cEl])}</span></div>`;
        } else if (tut && tut.mode === "gen_only") {
          hintBlockHtml = `<div class="card-cheat-row"><span class="card-cheat-pill is-gen">${t().cardGenShort(ELEMENT_META[gEl].emoji, t().elements[gEl])}</span></div>`;
        } else if (tut && tut.mode === "gag_only") {
          hintBlockHtml = `<div class="card-cheat-row"><span class="card-cheat-pill is-gag">${t().cardGagShort(ELEMENT_META.wood.emoji, t().crew.wood.name)}</span></div>`;
        } else {
          hintBlockHtml = `<div class="card-cheat-row">
            <span class="card-cheat-pill is-cnt">${t().cardCounterShort(ELEMENT_META[cEl].emoji, t().elements[cEl])}</span>
            <span class="card-cheat-pill is-gen">${t().cardGenShort(ELEMENT_META[gEl].emoji, t().elements[gEl])}</span>
          </div>`;
        }

        // Stage 2 labeled patience bar ("耐心")
        let patienceHtml = "";
        if (stageCfg().usePatience) {
          const pct = Math.max(0, Math.min(100, ((PATIENCE_MAX_SEC - slot.age) / PATIENCE_MAX_SEC) * 100));
          const barCls = pct <= 22 ? "patience-fill is-low" : pct <= 52 ? "patience-fill is-warn" : "patience-fill";
          patienceHtml = `<div class="patience-row" data-patience-card="${card.id}">
            <span class="patience-label">${t().patienceLabel}</span>
            <div class="patience-track"><div class="${barCls}" style="width:${pct.toFixed(1)}%"></div></div>
            ${slot.patienceExpired ? `<span class="patience-expired-tag">${t().patienceExpiredTag}</span>` : ""}
          </div>`;
        }

        const tutHintHtml = tut ? `<div class="card-tut-hint">${tut.cardHint}</div>` : "";
        const grumbleHtml =
          slot.grumbleStage > 0
            ? `<div class="grumble-bubble ${slot.grumbleStage >= 2 ? "is-urgent" : ""}">${card.grumbles[slot.grumbleStage - 1]}</div>`
            : "";

        return `<article class="problem-card ${isSel ? "is-selected-card" : ""}" data-card-id="${card.id}" data-el="${card.element}" role="button" tabindex="0" aria-pressed="${isSel}">
          <div class="card-el-col el-${card.element}-badge">
            <span class="card-el-emoji">${meta.emoji}</span>
            <span class="card-el-name">${t().elements[card.element]}</span>
          </div>
          <div class="card-body">
            <div class="card-meta-row">
              <span class="${kindCls}">${kindText}</span>
              ${isSel ? `<span class="card-selected-badge">${t().selectedBadge}</span>` : `<span class="card-unselected-hint">${t().tapToSelect}</span>`}
            </div>
            <div class="card-line">${card.line}</div>
            ${hintBlockHtml}
            ${patienceHtml}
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

  function updatePatienceDomOnly() {
    if (!stageCfg().usePatience) return;
    state.activeCards.forEach((slot) => {
      const row = el.cardsZone.querySelector(`[data-patience-card="${slot.cardId}"]`);
      if (!row) return;
      const fill = row.querySelector(".patience-fill");
      if (!fill) return;
      const pct = Math.max(0, Math.min(100, ((PATIENCE_MAX_SEC - slot.age) / PATIENCE_MAX_SEC) * 100));
      fill.style.width = `${pct.toFixed(1)}%`;
      fill.className = pct <= 22 ? "patience-fill is-low" : pct <= 52 ? "patience-fill is-warn" : "patience-fill";
    });
  }

  function renderCrewDock() {
    const selCard = getSelectedCardObj();
    const tut = selCard ? getTutorialGuideForCard(selCard.id) : null;
    const glowList = state.stage === 1 && tut ? tut.glowCrew : [];
    const singleSel = canUseComboLabels() && state.selectedIds.length === 1 ? state.selectedIds[0] : null;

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
        <span class="crew-el is-${id}">${ELEMENT_META[id].emoji}${t().elements[id]}</span>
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

  function showCopyToast(text) {
    const div = document.createElement("div");
    div.className = "dispatch-toast";
    div.textContent = text;
    el.toastLayer.appendChild(div);
    setTimeout(() => div.remove(), 1550);
  }

  // --- Stage 2 One-Time Combo Intro ---
  function checkAndTriggerComboIntro() {
    if (state.stage !== 2 || state.s2ComboIntroShown) return false;
    const hasComboCard = state.activeCards.some((slot) => {
      const c = t().cards.find((x) => x.id === slot.cardId);
      return Boolean(c && c.comboChance);
    });
    if (!hasComboCard) return false;

    if (state.modalOpen === "result") {
      state.pendingComboIntro = true;
      return false;
    }
    if (state.modalOpen) return false;

    state.s2ComboIntroShown = true;
    state.pendingComboIntro = false;
    state.modalOpen = "combo_intro";
    el.comboIntroTitle.textContent = t().comboIntroTitle;
    el.comboIntroBody.textContent = t().comboIntroBody;
    el.comboIntroBtn.textContent = t().comboIntroBtn;
    el.comboIntroOverlay.classList.remove("hidden");
    return true;
  }

  function closeComboIntro() {
    if (state.modalOpen !== "combo_intro") return;
    state.modalOpen = null;
    el.comboIntroOverlay.classList.add("hidden");
    playSfx("tap");
    renderAllPlayUI();
  }

  // --- Interactions ---
  function onCardTap(cardId) {
    if (state.phase !== "playing" || state.modalOpen) return;
    if (!state.activeCards.some((s) => s.cardId === cardId)) return;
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
    if (idx >= 0) state.selectedIds.splice(idx, 1);
    else if (maxSel === 1) state.selectedIds = [id];
    else if (state.selectedIds.length >= 2) {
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

  // Instant solo drag-and-drop shortcut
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
    if (!state.activeCards.some((s) => s.cardId === dropCardId)) return;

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

  function showEdgeFlash(title, line) {
    el.edgeFlashLayer.innerHTML = "";
    const div = document.createElement("div");
    div.className = "edge-flash-banner";
    div.innerHTML = `<span class="edge-flash-title">${title}</span><span class="edge-flash-line">${line}</span>`;
    el.edgeFlashLayer.appendChild(div);
    setTimeout(() => {
      if (div.parentNode) div.remove();
    }, 1800);
  }

  function spawnOneQueuedCard() {
    if (state.spawnQueue.length === 0) return null;
    const nextId = state.spawnQueue.shift();
    state.activeCards.push({ cardId: nextId, age: 0, grumbleStage: 0, patienceExpired: false });
    playSfx("spawn");
    return nextId;
  }

  function advanceBoardAfterResolve(cardId) {
    const cfg = stageCfg();
    state.activeCards = state.activeCards.filter((s) => s.cardId !== cardId);
    state.resolvedCount += 1;

    if (state.resolvedCount < cfg.order.length) {
      if (state.stage === 1) {
        if (state.resolvedCount < 3) {
          if (state.activeCards.length === 0) spawnOneQueuedCard();
        } else if (state.resolvedCount === 3) {
          while (state.activeCards.length < 2 && state.spawnQueue.length > 0) {
            spawnOneQueuedCard();
          }
          state.nextSpawnIn = 3.5;
        } else if (state.activeCards.length === 0 && state.spawnQueue.length > 0) {
          spawnOneQueuedCard();
          state.nextSpawnIn = 2.8;
        } else {
          state.nextSpawnIn = Math.min(state.nextSpawnIn, 2.2);
        }
      } else {
        // Stage 2: Always keep at least 1 card immediately; next card slides in smoothly (even during result spotlight!)
        if (state.activeCards.length === 0 && state.spawnQueue.length > 0) {
          spawnOneQueuedCard();
        }
        const maxCap = currentMaxActiveCards();
        state.nextSpawnIn = maxCap >= 3 ? 1.8 : 2.1;
      }
    }

    ensureValidSelectedCard();
    renderAllPlayUI();
  }

  // --- Tiered Dispatch Results ---
  function dispatchCrew(cardId, crewIds) {
    const slot = state.activeCards.find((s) => s.cardId === cardId);
    if (!slot) return;
    const card = t().cards.find((c) => c.id === cardId);
    const res = resolveDispatch(card, crewIds);
    const out = t().outcomes[res.type];

    // Patience expiry only trims furniture parts by 1 (min 1) — never loses!
    const earnedParts = slot.patienceExpired ? Math.max(1, out.parts - 1) : out.parts;
    state.parts += earnedParts;

    if (res.type === "perfect_solo" || res.type === "super_combo" || res.type === "combo_jackpot") {
      state.perfectCount += 1;
    } else if (res.type === "counter_solo" || res.type === "harmony_combo") {
      state.normalCount += 1;
    }

    if (state.stage === 1 && (cardId === "c4" || crewIds.length === 2)) {
      state.duoTutorialDone = true;
    }

    crewIds.forEach((cid) => {
      state.crewCooldowns[cid] = COOLDOWN_SEC;
    });

    let punchline = "";
    let newlyUnlocked = false;
    if (res.type === "perfect_solo") {
      punchline = card.lines.perfect;
      playSfx("perfect");
    } else if (res.type === "counter_solo") {
      punchline = card.lines.counter;
      playSfx("counter");
    } else if (res.type === "super_combo" || res.type === "combo_jackpot") {
      punchline = card.lines.super;
      playSfx("super");
    } else if (res.type === "harmony_combo") {
      punchline = card.lines.harmony;
      playSfx("harmony");
    } else if (res.type === "clash_gag") {
      const pairKey = !state.unlockedGags.g_clash_1 ? "g_clash_1" : "g_clash_2";
      punchline = t().clashTemplates[pairKey].line(crewDisplay(crewIds[0]), crewDisplay(crewIds[1]));
      newlyUnlocked = unlockGag(pairKey, { a: crewIds[0], b: crewIds[1] });
      playSfx("gag");
    } else {
      punchline = card.lines.gag;
      newlyUnlocked = unlockGag(card.id, { a: crewIds[0] });
      playSfx("gag");
    }

    if (slot.patienceExpired) {
      punchline += t().patiencePenaltyNote;
    }

    // Advance board IMMEDIATELY so next customer is queued (and additional cards can still slide in behind spotlight!)
    advanceBoardAfterResolve(cardId);
    const isFinished = state.resolvedCount >= stageCfg().order.length;

    const isOrdinary = res.type === "counter_solo" || res.type === "harmony_combo";
    if (isOrdinary) {
      showEdgeFlash(out.label, punchline);
      if (isFinished) {
        finishStage();
      } else {
        checkAndTriggerComboIntro();
      }
      return;
    }

    // Perfect Solve or Backfire -> Big Center Spotlight with 4s ring & frozen patience behind
    el.edgeFlashLayer.innerHTML = "";
    state.modalOpen = "result";
    state.pendingResult = {
      cardId,
      crewIds,
      resType: res.type,
      punchline,
      newlyUnlocked,
      remainingMs: RESULT_AUTO_MS,
      pendingFinish: isFinished,
    };

    // If a combo card is already visible on board right now, queue the 1-time explanation for right after spotlight
    checkAndTriggerComboIntro();

    renderResultModal();
    updateResultRingDom();
    el.resultOverlay.classList.remove("hidden");
  }

  function renderResultModal() {
    if (!state.pendingResult) return;
    const { cardId, crewIds, resType, punchline, newlyUnlocked, pendingFinish } = state.pendingResult;
    const out = t().outcomes[resType];
    const card = t().cards.find((c) => c.id === cardId);

    el.resultCard.className = `result-card ${out.cls}`;
    const actorsHtml = crewIds
      .map((cid) => `<span class="result-actor-chip">${helmetSvg(cid)}<span>${t().crew[cid].name}</span></span>`)
      .join("");
    const targetChip = `<span class="result-actor-chip">${ELEMENT_META[card.element].emoji}<span>${t().elements[card.element]}</span></span>`;
    el.resultBadgeRow.innerHTML = `${actorsHtml}<span>→</span>${targetChip}`;

    el.resultTitle.textContent = out.label;
    el.resultGagText.textContent = punchline;

    if (newlyUnlocked) {
      el.resultUnlockPill.textContent = t().resultNewGag;
      el.resultUnlockPill.classList.remove("hidden");
    } else {
      el.resultUnlockPill.classList.add("hidden");
    }

    el.resultContinueLabel.textContent = pendingFinish ? t().resultFinish : t().resultContinue;
  }

  function updateResultRingDom() {
    if (!state.pendingResult) return;
    const ratio = Math.max(0, Math.min(1, state.pendingResult.remainingMs / RESULT_AUTO_MS));
    el.resultRingFg.style.strokeDashoffset = (RING_CIRCUMFERENCE * (1 - ratio)).toFixed(2);
    el.resultRingNum.textContent = String(Math.max(1, Math.ceil(state.pendingResult.remainingMs / 1000)));
  }

  function onResultContinue() {
    if (!state.pendingResult) return;
    const { pendingFinish } = state.pendingResult;
    state.pendingResult = null;
    state.modalOpen = null;
    el.resultOverlay.classList.add("hidden");
    playSfx("tap");

    if (pendingFinish) {
      finishStage();
    } else if (state.pendingComboIntro) {
      checkAndTriggerComboIntro();
    } else {
      renderAllPlayUI();
    }
  }

  function renderAllPlayUI() {
    renderHeader();
    renderWuxingDial();
    renderHelperPanel();
    renderCards();
    renderDispatchBar();
    renderCrewDock();
  }

  // --- Lifecycle & Loop ---
  function startStage(stageNum = 1) {
    stopLoop();
    state.stage = stageNum;
    const cfg = stageCfg(stageNum);

    state.phase = "playing";
    state.modalOpen = null;
    state.parts = 0;
    state.adClaimed = false;
    state.resolvedCount = 0;
    state.perfectCount = 0;
    state.normalCount = 0;
    state.duoTutorialDone = false;
    state.pendingComboIntro = false;
    state.selectedIds = [];
    state.dialManualEl = null;
    state.pendingResult = null;
    state.crewCooldowns = { metal: 0, wood: 0, water: 0, fire: 0, earth: 0 };

    if (stageNum === 1) {
      state.spawnQueue = cfg.order.slice(1);
      state.activeCards = [{ cardId: cfg.order[0], age: 0, grumbleStage: 0, patienceExpired: false }];
      state.selectedCardId = cfg.order[0];
      state.nextSpawnIn = 3.5;
    } else {
      // Stage 2 starts immediately with 2 cards!
      state.spawnQueue = cfg.order.slice(2);
      state.activeCards = [
        { cardId: cfg.order[0], age: 0, grumbleStage: 0, patienceExpired: false },
        { cardId: cfg.order[1], age: 0, grumbleStage: 0, patienceExpired: false },
      ];
      state.selectedCardId = cfg.order[0];
      state.nextSpawnIn = 2.6;
    }

    el.edgeFlashLayer.innerHTML = "";
    el.introOverlay.classList.add("hidden");
    el.resultOverlay.classList.add("hidden");
    el.comboIntroOverlay.classList.add("hidden");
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

  function maybeSpawnNextCard(dt) {
    const canSpawn =
      (state.stage === 2 || state.resolvedCount >= 3) &&
      state.spawnQueue.length > 0 &&
      state.activeCards.length < currentMaxActiveCards();
    if (!canSpawn) return false;

    state.nextSpawnIn -= dt;
    if (state.nextSpawnIn <= 0) {
      spawnOneQueuedCard();
      state.nextSpawnIn = state.stage === 2 ? (currentMaxActiveCards() >= 3 ? 2.2 : 2.8) : 3.5;
      ensureValidSelectedCard();
      return true;
    }
    return false;
  }

  function tick(ts) {
    const dt = Math.min(0.1, Math.max(0, (ts - state.lastTs) / 1000));
    state.lastTs = ts;

    if (state.phase === "playing") {
      if (state.modalOpen === "result" && state.pendingResult) {
        // Requirement 5: During Result Spotlight, background queue CAN still slide in new cards, while patience stays STRICTLY FROZEN!
        const spawned = maybeSpawnNextCard(dt);
        if (spawned) {
          renderCards();
          checkAndTriggerComboIntro(); // queues pendingComboIntro if first combo card slid in
        }
        state.pendingResult.remainingMs -= dt * 1000;
        if (state.pendingResult.remainingMs <= 0) {
          onResultContinue();
        } else {
          updateResultRingDom();
        }
      } else if (!state.modalOpen) {
        let needDockRender = false;
        let needCardsRender = false;

        CREW_ORDER.forEach((cid) => {
          if (state.crewCooldowns[cid] > 0) {
            state.crewCooldowns[cid] = Math.max(0, state.crewCooldowns[cid] - dt);
            if (state.crewCooldowns[cid] === 0) needDockRender = true;
          }
        });

        if (stageCfg().usePatience) {
          state.activeCards.forEach((slot) => {
            if (!slot.patienceExpired) {
              slot.age = Math.min(PATIENCE_MAX_SEC, slot.age + dt);
              if (slot.age >= PATIENCE_MAX_SEC) {
                slot.patienceExpired = true;
                slot.grumbleStage = 2;
                needCardsRender = true;
              } else if (slot.age >= PATIENCE_MAX_SEC * 0.5 && slot.grumbleStage < 1) {
                slot.grumbleStage = 1;
                needCardsRender = true;
              }
            }
          });
        } else if (state.resolvedCount >= 3) {
          state.activeCards.forEach((slot) => {
            slot.age += dt;
            const newStage = slot.age >= GRUMBLE_2_SEC ? 2 : slot.age >= GRUMBLE_1_SEC ? 1 : 0;
            if (newStage !== slot.grumbleStage) {
              slot.grumbleStage = newStage;
              needCardsRender = true;
            }
          });
        }

        if (maybeSpawnNextCard(dt)) {
          needCardsRender = true;
        }

        if (needDockRender) renderCrewDock();
        else updateCooldownDomOnly();

        if (needCardsRender) {
          renderCards();
          renderWuxingDial();
          renderHelperPanel();
          renderDispatchBar();
          checkAndTriggerComboIntro();
        } else {
          updatePatienceDomOnly();
        }
      }
    }

    state.rafId = requestAnimationFrame(tick);
  }

  function recordCurrentRoomProgress() {
    const tier = getRoomTier(state.parts, state.stage, state.adClaimed);
    const pct = getRoomPct(state.parts, state.stage, state.adClaimed);
    const prev = state.rooms[state.stage];
    state.rooms[state.stage] = {
      unlocked: true,
      tier: Math.max(prev.tier || 1, tier),
      pct: Math.max(prev.pct || 0, pct),
      adClaimed: Boolean(prev.adClaimed || state.adClaimed),
    };
    saveProgress();
  }

  function finishStage() {
    state.phase = "settled";
    el.edgeFlashLayer.innerHTML = "";
    recordCurrentRoomProgress();
    renderHeader();
    renderSettlement();
    el.settleOverlay.classList.remove("hidden");
    playSfx("settle");
  }

  function renderSettlement() {
    const st = state.stage;
    const rt = roomText(st);
    const tier = getRoomTier(state.parts, st, state.adClaimed);
    const pct = getRoomPct(state.parts, st, state.adClaimed);

    el.settleTitle.textContent = rt.settleTitle;
    el.settleSub.textContent = t().settleSub(tier, pct);
    el.roomSvgWrap.innerHTML = buildRoomSvg(state.parts, st);

    el.tierChips.innerHTML = rt.tierNames
      .map((name, idx) => `<div class="tier-chip ${idx < tier ? "is-unlocked" : ""}">${idx < tier ? "✓" : "○"} ${name}</div>`)
      .join("");

    // Show persistent multi-room strip whenever Stage 2 is reached or both rooms have progress
    if (st === 2 || state.rooms[2].unlocked) {
      const r1 = state.rooms[1];
      const r2 = state.rooms[2];
      el.shipRoomsStrip.innerHTML = `
        <div class="ship-room-badge ${r1.unlocked ? "is-done" : ""}">${t().shipRoomStatus(roomText(1).shortPlain, r1.unlocked, r1.pct)}</div>
        <div class="ship-room-badge ${r2.unlocked ? "is-done" : ""}">${t().shipRoomStatus(roomText(2).shortPlain, r2.unlocked, r2.pct)}</div>
      `;
      el.shipRoomsStrip.classList.remove("hidden");
    } else {
      el.shipRoomsStrip.classList.add("hidden");
    }

    el.settleQuote.textContent = rt.settleQuotes[tier - 1];
    el.statPerfectVal.textContent = String(state.perfectCount);
    el.statPerfectLbl.textContent = t().settleStatsPerfect;
    el.statNormalVal.textContent = String(state.normalCount);
    el.statNormalLbl.textContent = t().settleStatsNormal;
    el.statGagsVal.textContent = `${Object.keys(state.unlockedGags).length}/${ALL_GAG_KEYS.length}`;
    el.statGagsLbl.textContent = t().settleStatsGags;

    const isFull = state.adClaimed || tier >= 4;
    el.fakeAdBtn.disabled = isFull;
    el.fakeAdBtn.textContent = isFull ? rt.fakeAdDone : t().fakeAdBtn;

    if (st === 1) {
      el.nextStageBtn.textContent = t().nextStageBtn;
      el.nextStageBtn.classList.remove("hidden");
      el.replayBtn.textContent = t().replayKeepBtn;
      el.replayS1Btn.classList.add("hidden");
      el.settleReplayRow.classList.add("is-single");
    } else {
      el.nextStageBtn.classList.add("hidden");
      el.replayBtn.textContent = t().replayS2Btn;
      el.replayS1Btn.textContent = t().replayS1Btn;
      el.replayS1Btn.classList.remove("hidden");
      el.settleReplayRow.classList.remove("is-single");
    }

    el.settleGagsBtn.textContent = t().viewGagsBtn;
    el.copyShareBtn.textContent = t().copyShareBtn;
  }

  function renderGagItems(keys) {
    return keys
      .map((key) => {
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
            <div class="gag-item-title">😂 ${card.gagTitle}</div>
            <div class="gag-item-body">${card.lines.gag}</div>
          </div>`;
        }
        const tmpl = t().clashTemplates[key];
        return `<div class="gag-item">
          <div class="gag-item-title">💥 ${tmpl.title}</div>
          <div class="gag-item-body">${tmpl.line(crewDisplay(entry.a), crewDisplay(entry.b))}</div>
        </div>`;
      })
      .join("");
  }

  function openGags() {
    state.modalOpen = "gags";
    el.gagModalTitle.textContent = t().gagTitle;
    el.gagModalSub.textContent = t().gagSub(Object.keys(state.unlockedGags).length, ALL_GAG_KEYS.length);

    el.gagList.innerHTML = `
      <div class="gag-section-title">${t().gagSec1}</div>
      ${renderGagItems(GAG_KEYS_S1)}
      <div class="gag-section-title">${t().gagSec2}</div>
      ${renderGagItems(GAG_KEYS_S2)}
      <div class="gag-section-title">${t().gagSecClash}</div>
      ${renderGagItems(GAG_KEYS_CLASH)}
    `;

    el.gagOverlay.classList.remove("hidden");
  }

  function openWuxingGuide() {
    state.modalOpen = "wuxing";
    el.wxModalTitle.textContent = t().wxGuideTitle;
    el.wxModalSub.textContent = t().wxGuideSub;
    el.wxGuideDoneBtn.textContent = t().wxGuideClose;

    el.wxGuideList.innerHTML = `
      <div class="wx-guide-row" style="font-weight:900;color:var(--success)"><span>${t().wxGuideGenLabel}</span></div>
      <div class="wx-guide-row" style="font-weight:900;color:var(--info)"><span>${t().wxGuideCntLabel}</span></div>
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
    const total = FAKE_AD_MS;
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
        el.adActionBtn.textContent = t().fakeAdWait(Math.max(1, Math.ceil((total - elapsed) / 1000)));
      }
    }, 100);
  }

  function claimFakeAd() {
    if (state.adTimer) {
      clearInterval(state.adTimer);
      state.adTimer = null;
    }
    state.adClaimed = true;
    state.parts = Math.max(stageCfg().targetParts, state.parts * 2);
    state.modalOpen = null;
    el.adOverlay.classList.add("hidden");
    recordCurrentRoomProgress();
    renderHeader();
    renderSettlement();
    playSfx("super");
  }

  function copyShareText() {
    const pct = getRoomPct(state.parts, state.stage, state.adClaimed);
    const text = t().shareTemplate(
      state.stage,
      roomText().full,
      pct,
      Object.keys(state.unlockedGags).length,
      ALL_GAG_KEYS.length,
      state.perfectCount,
      state.normalCount,
      state.adClaimed,
      state.rooms[1].pct,
      state.rooms[2].unlocked,
      state.rooms[2].pct
    );
    const onDone = () => showCopyToast(t().copiedToast);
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
    try { document.execCommand("copy"); } catch {}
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
    el.startS2Btn.textContent = t().startS2Btn;
    $("intro-art-wrap").innerHTML = buildIntroSvg();
  }

  function toggleLang() {
    state.lang = state.lang === "zh" ? "en" : "zh";
    playSfx("tap");
    renderIntro();
    renderAllPlayUI();
    if (state.modalOpen === "result") renderResultModal();
    if (state.modalOpen === "combo_intro") {
      el.comboIntroTitle.textContent = t().comboIntroTitle;
      el.comboIntroBody.textContent = t().comboIntroBody;
      el.comboIntroBtn.textContent = t().comboIntroBtn;
    }
    if (state.phase === "settled") renderSettlement();
    if (state.modalOpen === "gags") openGags();
    if (state.modalOpen === "wuxing") openWuxingGuide();
  }

  el.startBtn.addEventListener("click", () => { ensureAudio(); playSfx("tap"); startStage(1); });
  el.startS2Btn.addEventListener("click", () => { ensureAudio(); playSfx("tap"); startStage(2); });
  el.dispatchBtn.addEventListener("click", onConfirmDispatch);
  el.resultOverlay.addEventListener("click", onResultContinue);
  el.comboIntroBtn.addEventListener("click", closeComboIntro);
  el.gagBtn.addEventListener("click", () => { playSfx("tap"); openGags(); });
  el.soundBtn.addEventListener("click", () => { state.soundOn = !state.soundOn; if (state.soundOn) playSfx("tap"); renderHeader(); });
  el.langBtn.addEventListener("click", toggleLang);
  el.gagCloseBtn.addEventListener("click", () => { state.modalOpen = null; el.gagOverlay.classList.add("hidden"); });
  el.wxCloseBtn.addEventListener("click", () => { state.modalOpen = null; el.wxOverlay.classList.add("hidden"); });
  el.wxGuideDoneBtn.addEventListener("click", () => { state.modalOpen = null; el.wxOverlay.classList.add("hidden"); });
  el.fakeAdBtn.addEventListener("click", openFakeAd);
  el.adActionBtn.addEventListener("click", claimFakeAd);
  el.nextStageBtn.addEventListener("click", () => { ensureAudio(); playSfx("tap"); startStage(2); });
  el.settleGagsBtn.addEventListener("click", openGags);
  el.copyShareBtn.addEventListener("click", copyShareText);
  el.replayBtn.addEventListener("click", () => { playSfx("tap"); startStage(state.stage); });
  el.replayS1Btn.addEventListener("click", () => { playSfx("tap"); startStage(1); });
  $("wx-guide-btn").addEventListener("click", () => { playSfx("tap"); openWuxingGuide(); });

  renderIntro();
  renderAllPlayUI();
})();
