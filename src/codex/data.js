// Authentic Bilingual (EN + Burmese မြန်မာဘာသာ) Sittuyin Piece Codex & Famous Burmese Strategies Data

export const PIECE_CODEX = [
  {
    id: 'K',
    nameEn: 'King',
    nameMm: 'မင်းကြီး',
    shortMm: 'မင်း',
    roleEn: 'Royal Sovereign • Objective of Checkmate',
    roleMm: 'တပ်မတော်၏ အချုပ်အခြာ ဘုရင်',
    qty: '1 per side',
    height: '9.5 cm',
    value: '∞ (Royal)',
    descEn: 'The King (Min-gyi) commands the entire Sittuyin army. It steps exactly 1 square in any of the 8 orthogonal or diagonal directions. Unlike Western chess, Sittuyin has no castling—making your opening formation (such as Min-gyi-pone) vital for King safety.',
    descMm: 'မင်းကြီးသည် စစ်တုရင်တပ်တစ်ခုလုံး၏ အဓိကဘုရင်ဖြစ်သည်။ အရပ်ရှစ်မျက်နှာ (ရှေ့၊ နောက်၊ ဘေး၊ ထောင့်ဖြတ်) သို့ တစ်ကွက်စီ ရွှေ့လျားနိုင်သည်။ အနောက်တိုင်းစစ်တုရင်ကဲ့သို့ ရဲတိုက်လဲခြင်း (Castling) မရှိသောကြောင့် စစ်ခင်းကျင်းစဉ်ကတည်းက မင်းကြီးလုံခြုံရေးကို သေချာစီစဉ်ရသည်။',
    specialEn: 'Bare-King Countdown: When only the King remains, the opponent must deliver checkmate within 16 moves (with Chariot), 44 moves (with Elephant), or 64 moves.',
    specialMm: 'မင်းကြီးတစ်ပါးတည်းကျန်လျှင် ရန်သူက ရထားပါပါက (၁၆) ကွက်၊ ဆင်ပါပါက (၄၄) ကွက်၊ ကျန်အကောင်များဖြင့် (၆၄) ကွက်အတွင်း ချုပ်နိုင်ရမည်။',
    // 5x5 grid around origin (2,2): 'step' | 'capture' | 'ray' | 'origin'
    movePattern: {
      steps: [[1,1],[2,1],[3,1],[1,2],[3,2],[1,3],[2,3],[3,3]],
      captures: [],
      rays: [],
      showGoldDiag: false,
      summaryEn: '1 square in all 8 directions (move & capture). No castling.',
      summaryMm: 'အရပ် ၈ မျက်နှာသို့ တစ်ကွက်စီ ရွှေ့နိုင်/စားနိုင်သည်။'
    }
  },
  {
    id: 'G',
    nameEn: 'General',
    nameMm: 'စစ်ကဲ',
    shortMm: 'စစ်',
    roleEn: 'Supreme Field Commander • Diagonal Guard',
    roleMm: 'တပ်မှူးချုပ် • ထောင့်ဖြတ်အစောင့်အရှောက်',
    qty: '1 per side',
    height: '8.2 cm',
    value: '260 pts',
    descEn: 'The General (Sit-ke) is the King’s closest tactical commander. It moves and captures exactly 1 square diagonally in any of the 4 diagonal directions. Each player may have at most ONE General on the board at a time.',
    descMm: 'စစ်ကဲသည် မင်းကြီး၏ အနီးကပ်စစ်သူကြီးဖြစ်သည်။ ထောင့်ဖြတ်လေးမျက်နှာသို့ တစ်ကွက်စီ ရွှေ့လျားတိုက်ခိုက်နိုင်သည်။ ကစားသမားတစ်ဦးလျှင် စစ်ကဲတစ်ကောင်သာ အများဆုံးရှိနိုင်ပြီး စစ်ကဲကျဆုံးမှသာ နယ်ကို စစ်ကဲအဖြစ် ရာထူးတင်နိုင်သည်။',
    specialEn: 'Sit-ke Promotion Rule: Only after your General is captured can a Pawn standing on the gold X-diagonal promote into a new General.',
    specialMm: 'စစ်ကဲကျဆုံးသွားမှသာ ရွှေမျဉ်းကြောင်း (စစ်ကဲမျဉ်း) ပေါ်ရောက်နေသော နယ်သည် စစ်ကဲအဖြစ် ရာထူးတက်နိုင်သည်။',
    movePattern: {
      steps: [[1,1],[3,1],[1,3],[3,3]],
      captures: [],
      rays: [],
      showGoldDiag: true,
      summaryEn: '1 square diagonally in 4 directions. Max 1 General per player.',
      summaryMm: 'ထောင့်ဖြတ် ၄ မျက်နှာသို့ တစ်ကွက်စီ ရွှေ့နိုင်/စားနိုင်သည်။'
    }
  },
  {
    id: 'E',
    nameEn: 'Elephant',
    nameMm: 'ဆင်',
    shortMm: 'ဆင်',
    roleEn: 'Armored War Elephant • 5-Point Vanguard',
    roleMm: 'တိုက်ဆင်ကြီး • ရှေ့တည့်နှင့် ထောင့်ဖြတ်တိုက်စစ်',
    qty: '2 per side',
    height: '7.2 cm',
    value: '290 pts',
    descEn: 'The iconic Burmese War Elephant (Sin) moves 1 square diagonally (4 squares) OR 1 square straight forward—giving it 5 total attack directions. Because it cannot step straight backward, positioning Elephants ahead of the King creates a formidable shield.',
    descMm: 'မြန်မာ့စစ်တုရင်၏ ထူးခြားသော တိုက်ဆင်သည် ထောင့်ဖြတ်လေးမျက်နှာအပြင် ရှေ့တည့်တည့်သို့လည်း တစ်ကွက်တက်နိုင်သဖြင့် စုစုပေါင်း ၅ ကွက် ထိန်းချုပ်နိုင်သည်။ နောက်တည့်တည့်သို့ တိုက်ရိုက်မဆုတ်နိုင်သော်လည်း ထောင့်ဖြတ်ဖြင့် ပြန်ဆုတ်နိုင်သည်။',
    specialEn: 'Asymmetric Power: Its forward step lets it break deadlocks on center squares that a General alone cannot reach.',
    specialMm: 'ထူးခြားချက် — ရှေ့တည့်တည့်တစ်ကွက် တိုးနိုင်သဖြင့် စစ်ကဲထက် ဗဟိုကွက်ထိန်းချုပ်မှု ပိုမိုအားကောင်းသည်။',
    movePattern: {
      steps: [[1,1],[2,1],[3,1],[1,3],[3,3]],
      captures: [],
      rays: [],
      showGoldDiag: false,
      summaryEn: '1 square forward + all 4 diagonals (5 total squares).',
      summaryMm: 'ရှေ့တည့်တည့် ၁ ကွက် + ထောင့်ဖြတ် ၄ ကွက် (စုစုပေါင်း ၅ ကွက်)။'
    }
  },
  {
    id: 'H',
    nameEn: 'Horse',
    nameMm: 'မြင်း',
    shortMm: 'မြင်း',
    roleEn: 'Royal Cavalry • Leaping Tactical Striker',
    roleMm: 'မြင်းတပ် • ခုန်ကျော်တိုက်ခိုက်ရေးအကောင်',
    qty: '2 per side',
    height: '7.0 cm',
    value: '340 pts',
    descEn: 'The Horse (Myin) leaps in the classic L-shape (2 squares orthogonally + 1 square perpendicular) and is the ONLY piece in Sittuyin that can jump over friendly or enemy pieces. In closed Sittuyin pawn chains, Horses are deadly tactical forks.',
    descMm: 'မြင်းသည် အယ်လ် (L) ပုံစံ ၂ ကွက်နှင့် ၁ ကွက် ခုန်ကျော်ရွှေ့လျားနိုင်ပြီး စစ်တုရင်တွင် အခြားအကောင်များကို ခုန်ကျော်နိုင်သည့် တစ်ခုတည်းသော အကောင်ဖြစ်သည်။ နယ်တန်းများ ပိတ်ဆို့နေချိန်တွင် မြင်းတပ်သည် ရန်သူ၏ မင်းကြီးနှင့် ရထားကို တွဲဖက်ချိန်ရွယ် (Fork) နိုင်စွမ်းကြီးမားသည်။',
    specialEn: 'Cornerstone of Myin-set (မြင်းစစ်): Paired Horses guarding central squares dominate early skirmishes.',
    specialMm: 'မြင်းစစ်ခင်းကျင်းပုံ၏ အသက်ဖြစ်ပြီး အလယ်ကွက်များကို အလျင်အမြန် ထိန်းချုပ်နိုင်သည်။',
    movePattern: {
      steps: [[1,0],[3,0],[0,1],[4,1],[0,3],[4,3],[1,4],[3,4]],
      captures: [],
      rays: [],
      showGoldDiag: false,
      summaryEn: 'Classic L-shape jump (2 + 1). Jumps over blocking pieces.',
      summaryMm: 'L ပုံစံ ခုန်ကျော်ရွှေ့လျားနိုင်ပြီး အကောင်များကို ကျော်ဖြတ်နိုင်သည်။'
    }
  },
  {
    id: 'R',
    nameEn: 'Chariot',
    nameMm: 'ရထား',
    shortMm: 'ရထား',
    roleEn: 'Heavy Siege Chariot • Long-Range Powerhouse',
    roleMm: 'စစ်ရထား • အဝေးပစ် အင်အားအကြီးဆုံးအကောင်',
    qty: '2 per side',
    height: '6.5 cm',
    value: '540 pts',
    descEn: 'The Chariot (Ya-hta) is the strongest combat piece in Burmese Sittuyin, sweeping any number of unobstructed squares horizontally or vertically. During the opening Free Setup phase, both Chariots must be stationed along the back rank.',
    descMm: 'ရထားသည် မြန်မာ့စစ်တုရင်တွင် တိုက်ခိုက်အားအကြီးမားဆုံး အကောင်ဖြစ်သည်။ ရှေ့နောက်ဘေးတိုက် တန်းလျားအတိုင်း အတားအဆီးမရှိသမျှ မည်မျှဝေးဝေး ရွှေ့လျားတိုက်ခိုက်နိုင်သည်။ စစ်ခင်းကျင်းချိန်တွင် ရထားနှစ်စီးလုံးကို နောက်ဆုံးတန်းတွင်သာ ချထားရသည်။',
    specialEn: '16-Move Checkmate Power: A lone King facing a Chariot triggers the fastest Sittuyin endgame countdown (16 moves).',
    specialMm: 'ရထားဖြင့် မင်းကြီးတစ်ပါးတည်းကို ချုပ်ပါက အမြန်ဆုံး ၁၆ ကွက်အတွင်း ချုပ်ရသည့် စည်းမျဉ်းရှိသည်။',
    movePattern: {
      steps: [],
      captures: [],
      rays: [[2,0],[2,1],[2,3],[2,4],[0,2],[1,2],[3,2],[4,2]],
      showGoldDiag: false,
      summaryEn: 'Slides any unobstructed distance orthogonally (Rook).',
      summaryMm: 'ဒေါင်လိုက်နှင့် အလျားလိုက် တန်းလျားအတိုင်း အကန့်အသတ်မရှိ ရွှေ့နိုင်သည်။'
    }
  },
  {
    id: 'P',
    nameEn: 'Pawn',
    nameMm: 'နယ်',
    shortMm: 'နယ်',
    roleEn: 'Infantry Soldier • Sit-ke Promotion Candidate',
    roleMm: 'ခြေလျင်တပ်သား • စစ်ကဲရာထူးတက်နိုင်သူ',
    qty: '8 per side',
    height: '4.5 cm',
    value: '100 pts',
    descEn: 'Pawns (Ne) begin fixed in Sittuyin’s signature staggered wall (a3–d3 and e4–h4 for Red). They step 1 square straight forward without capturing, and capture 1 square diagonally forward. There is no double initial push and no en passant.',
    descMm: 'နယ် (၈) ကောင်သည် စစ်တုရင်ခုံပေါ်တွင် အသေသတ်မှတ်ထားသော တန်းအတိုင်း (a3–d3 နှင့် e4–h4) စတင်နေရာယူရသည်။ ရှေ့တည့်တည့်သို့ ၁ ကွက်ချင်းတက်ပြီး ရှေ့ထောင့်ဖြတ် ၁ ကွက်ဖြင့် ရန်သူကို စားသည်။ ၂ ကွက်ခုန်တက်ခြင်း မရှိပါ။',
    specialEn: 'Gold X-Diagonal Promotion: Reaching the enemy half of the inlaid gold Sit-ke diagonals promotes a Pawn into a General (when you have no General).',
    specialMm: 'စစ်ကဲမရှိတော့ချိန်တွင် ရန်သူ့ဘက်ခြမ်းရှိ ရွှေစစ်ကဲမျဉ်းပေါ် ရောက်သောနယ်သည် စစ်ကဲအဖြစ် ရာထူးတက်နိုင်သည်။',
    movePattern: {
      steps: [[2,1]],
      captures: [[1,1],[3,1]],
      rays: [],
      promoSquares: [[1,1],[3,1]],
      showGoldDiag: true,
      summaryEn: '1 square straight forward; captures 1 square diagonally forward. Promotes on gold Sit-ke lines.',
      summaryMm: 'ရှေ့တည့် ၁ ကွက်တက်၊ ရှေ့ထောင့်ဖြတ် ၁ ကွက်စားပြီး ရွှေစစ်ကဲမျဉ်းပေါ်တွင် စစ်ကဲတက်နိုင်သည်။'
    }
  }
];

export const FAMOUS_BURMESE_STRATEGIES = [
  {
    id: 'myin-set',
    drillId: 'myin-set',
    tag: 'Classic Opening • စစ်ခင်း ၁',
    nameMm: 'မြင်းစစ် (Myin-set)',
    nameEn: 'Cavalry Vanguard Formation',
    descMm: 'မြန်မာ့စစ်တုရင်လောကတွင် အထင်ရှားဆုံးနှင့် အသုံးအများဆုံး တိုက်စစ်ဦးစားပေး စစ်ခင်းကျင်းပုံဖြစ်သည်။ မြင်းနှစ်ကောင်ကို အလယ်ဗဟိုနယ်တန်းများနောက်တွင် အသင့်တင်ထားပြီး ဆင်နှင့် စစ်ကဲက မင်းကြီးကို ဝန်းရံကာကွယ်ပေးထားသည်။',
    descEn: 'The most iconic balanced offensive setup in traditional Burmese Sittuyin. Both Horses stage immediately behind the advanced right-wing pawns to contest the center early, while Elephants and the General support central breaks.',
    keyPoints: [
      'မြင်းများဖြင့် e4–f5 အလယ်ဗဟိုကွက်များကို အလျင်အမြန် ဖိအားပေးနိုင်သည်။ (Fast central Horse pressure)',
      'ရထားနှစ်စီးကို ထောင့်စွန်း a1 နှင့် h1 တွင်ထား၍ ဘေးတန်းဖွင့်တိုက်စစ်အတွက် အသင့်ပြင်ထားသည်။ (Corner Chariots ready for open files)',
      'မင်းကြီးကို d1 တွင် ဗဟိုကာကွယ်မှုဖြင့် ထားရှိပြီး တန်ပြန်တိုက်စစ်အတွက် ဟန်ချက်ညီသည်။'
    ],
    redPieces: [
      { type: 'R', col: 0, row: 0 }, { type: 'R', col: 7, row: 0 },
      { type: 'K', col: 3, row: 0 }, { type: 'G', col: 4, row: 1 },
      { type: 'E', col: 2, row: 1 }, { type: 'E', col: 5, row: 2, hl: true },
      { type: 'H', col: 3, row: 1, hl: true }, { type: 'H', col: 6, row: 2, hl: true }
    ]
  },
  {
    id: 'min-gyi-pone',
    drillId: 'min-gyi-pone',
    tag: 'Defensive Fortress • စစ်ခင်း ၂',
    nameMm: 'မင်းကြီးပုန်း (Min-gyi-pone)',
    nameEn: 'The Hidden King Citadel',
    descMm: 'မင်းကြီးကို ညာဘက်ထောင့်ခြမ်း (h2) သို့ လုံခြုံစွာ ဖွက်ထားပြီး စစ်ကဲနှင့် ဆင်တို့ဖြင့် သံမဏိခံတပ်တည်ဆောက်သည့် နာမည်ကြီး ခံစစ်ဗျူဟာဖြစ်သည်။ ရန်သူ၏ တိုက်စစ်အရှိန်ကို ချိုးဖျက်ပြီးမှ ဘယ်ဘက်ရထားဖြင့် ပြန်လည်ထိုးဖောက်ကစားသည်။',
    descEn: 'A celebrated Burmese defensive fortress that tucks the King safely on the right flank (h2) behind an interlocking wall of General, Elephant, and advanced pawns, neutralizing direct Chariot attacks down the center files.',
    keyPoints: [
      'မင်းကြီး h2 ကို စစ်ကဲ (g2) နှင့် ဆင် (g3) တို့က အထပ်ထပ် ကာကွယ်ထားသည်။ (Multi-layered flank King citadel)',
      'ရထား (a1, f1) နှစ်စီးကို ဘယ်နှင့်အလယ်တန်းများသို့ စုစည်း၍ တန်ပြန်တိုက်စစ်ဆင်နိုင်သည်။',
      'အတွေ့အကြုံရင့် မြန်မာစစ်တုရင်ပညာရှင်များ ပြိုင်ပွဲကြီးများတွင် အထူးအားထားသည့် စစ်ခင်းဖြစ်သည်။'
    ],
    redPieces: [
      { type: 'R', col: 0, row: 0 }, { type: 'R', col: 5, row: 0 },
      { type: 'K', col: 7, row: 1, hl: true }, { type: 'G', col: 6, row: 1, hl: true },
      { type: 'E', col: 6, row: 2, hl: true }, { type: 'E', col: 3, row: 1 },
      { type: 'H', col: 2, row: 1 }, { type: 'H', col: 4, row: 2 }
    ]
  },
  {
    id: 'sin-set',
    drillId: 'sin-set',
    tag: 'Center Control • စစ်ခင်း ၃',
    nameMm: 'ဆင်စစ် (Sin-set)',
    nameEn: 'Twin War-Elephant Phalanx',
    descMm: 'တိုက်ဆင်နှစ်ကောင်လုံးကို ရှေ့တန်း e3 နှင့် f3 သို့ ယှဉ်တွဲတင်ထားပြီး ဗဟိုကွက်များနှင့် စစ်ကဲမျဉ်းကြောင်းကို စောစီးစွာ စိုးမိုးသည့် ဗျူဟာဖြစ်သည်။ ဆင်၏ ၅ ကွက်တိုက်စစ်အားကြောင့် ရန်သူ့နယ်တန်းများ ရှေ့မတိုးနိုင်အောင် ချုပ်နှောင်ထားနိုင်သည်။',
    descEn: 'Deploys both War Elephants side-by-side on the third rank (e3 & f3) directly supporting the advanced pawns. Their overlapping 5-square forward and diagonal reach locks down central Sit-ke diagonals.',
    keyPoints: [
      'ဆင်နှစ်ကောင် ယှဉ်တွဲထားသဖြင့် ဗဟိုကွက် d4–g4 တစ်လျှောက်ကို တင်းကျပ်စွာ ပိတ်ဆို့နိုင်သည်။',
      'ရထားများကို b1 နှင့် g1 တွင် ထား၍ အတွင်းတန်းများသို့ အမြန်ဆွဲထုတ်နိုင်သည်။',
      'နယ်တန်းချင်း ဖလှယ်ပြီးနောက် ဆင်နှင့် မြင်းတွဲဖက်တိုက်စစ်တွင် အထူးထိရောက်သည်။'
    ],
    redPieces: [
      { type: 'R', col: 1, row: 0 }, { type: 'R', col: 6, row: 0 },
      { type: 'K', col: 4, row: 0 }, { type: 'G', col: 3, row: 1 },
      { type: 'E', col: 4, row: 2, hl: true }, { type: 'E', col: 5, row: 2, hl: true },
      { type: 'H', col: 2, row: 1 }, { type: 'H', col: 6, row: 1 }
    ]
  },
  {
    id: 'yahta-break',
    drillId: 'myin-set',
    tag: 'Tactical Principle • နည်းဗျူဟာ ၄',
    nameMm: 'ရထားတန်းဖွင့် တိုက်စစ် (Ya-hta File Break)',
    nameEn: 'Chariot Open-File Breakthrough',
    descMm: 'စစ်တုရင်တွင် ရထားသည် တန်ဖိုးအကြီးဆုံးဖြစ်သော်လည်း အစပိုင်းတွင် နယ်တန်းများဖြင့် ပိတ်နေတတ်သည်။ ထို့ကြောင့် b-file သို့မဟုတ် g-file ရှိ နယ်ကို အသာစီးဖြင့် ဖလှယ်ဖွင့်လှစ်ပြီး ရထားကို ရန်သူ့နောက်တန်း (7th/8th rank) သို့ ထိုးသွင်းခြင်းသည် အနိုင်ရရန် အဓိကသော့ချက်ဖြစ်သည်။',
    descEn: 'Because starting Pawns form a full barrier across all 8 files, Chariots start locked behind the infantry. Sacrificing or trading a wing Pawn early to open a clean vertical file for a Chariot invasion onto the enemy back rank is often decisive.',
    keyPoints: [
      'နယ်တစ်ကောင် ဖလှယ်၍ ရထားလမ်းကြောင်း (Open File) ကို ရန်သူထက် အရင်ဖွင့်ပါ။',
      'ရထားနှစ်စီးကို တန်းတစ်တန်းတည်းတွင် တွဲဖက် (Doubled Chariots) နိုင်ပါက ခံစစ်ကို အလွယ်တကူ ဖြိုခွဲနိုင်သည်။',
      'ရန်သူ့ရထားဝင်လမ်းကို ဆင် သို့မဟုတ် မြင်းဖြင့် ကြိုတင်ပိတ်ဆို့ထားပါ။'
    ],
    redPieces: [
      { type: 'R', col: 1, row: 0, hl: true }, { type: 'R', col: 1, row: 1, hl: true },
      { type: 'K', col: 4, row: 0 }, { type: 'G', col: 5, row: 1 },
      { type: 'E', col: 3, row: 1 }, { type: 'E', col: 6, row: 2 },
      { type: 'H', col: 2, row: 2 }, { type: 'H', col: 5, row: 2 }
    ]
  },
  {
    id: 'sitke-promo',
    drillId: 'free-sandbox',
    tag: 'Sit-ke Mastery • နည်းဗျူဟာ ၅',
    nameMm: 'စစ်ကဲမျဉ်းနှင့် နယ်တက်ဗျူဟာ',
    nameEn: 'Sit-ke Diagonal Promotion Timing',
    descMm: 'မြန်မာ့စစ်တုရင်၏ အလှဆုံးဗျူဟာမှာ စစ်ကဲဖလှယ်ချိန်ကို တွက်ချက်ခြင်းဖြစ်သည်။ မိမိ၏နယ်တစ်ကောင် ရန်သူ့ဘက်ခြမ်း ရွှေစစ်ကဲမျဉ်း (d5, e5, c6, f6, b7, g7) ပေါ်သို့ ရောက်လုနီးချိန်တွင် မိမိစစ်ကဲကို ရန်သူ့အကောင်ကြီးနှင့် တမင်ဖလှယ်ပစ်ပြီး နယ်ကို ချက်ချင်း စစ်ကဲအသစ်အဖြစ် ရာထူးတင်ကစားနိုင်သည်။',
    descEn: 'Timing a General exchange right as your Pawn arrives on an enemy Sit-ke gold diagonal square lets you instantly promote a fresh General deep inside enemy lines—often delivering a surprise checkmate or winning material.',
    keyPoints: [
      'ရွှေမျဉ်းကြောင်းပေါ်ရှိ d5 နှင့် e5 ကွက်များသည် စစ်ကဲအမြန်ဆုံး တက်နိုင်သော အချက်အချာကွက်များဖြစ်သည်။',
      'မိမိတွင် စစ်ကဲရှိနေသေးပါက နယ်ရာထူးမတက်နိုင်သဖြင့် စစ်ကဲကို အကျိုးရှိစွာ ဖလှယ်ချိန်တွက်ချက်ပါ။',
      'ရာထူးတက်ချိန်တွင် နေရာတင်တက်ခြင်း (သို့) ထောင့်ဖြတ် ၁ ကွက်ရွှေ့၍ တက်ခြင်းဖြင့် ရန်သူကို အငိုက်မိစေနိုင်သည်။'
    ],
    redPieces: [
      { type: 'R', col: 0, row: 0 }, { type: 'R', col: 7, row: 0 },
      { type: 'K', col: 3, row: 0 }, { type: 'E', col: 4, row: 2 },
      { type: 'E', col: 2, row: 2 }, { type: 'H', col: 5, row: 2 },
      { type: 'H', col: 2, row: 1 }, { type: 'P', col: 3, row: 4, hl: true }
    ]
  },
  {
    id: 'endgame-counting',
    drillId: 'endgame-16',
    tag: 'Endgame Drill • ချုပ်ကွက် ၆',
    nameMm: 'မင်းကြီးတစ်ပါးတည်း ချုပ်ကွက် (၁၆ / ၄၄ / ၆၄)',
    nameEn: 'Bare-King Endgame Countdown Mastery',
    descMm: 'ပွဲသိမ်းပိုင်းတွင် ခံစစ်ဘက်၌ မင်းကြီးတစ်ပါးတည်း ကျန်ရှိသောအခါ ရှေးမြန်မာစစ်တုရင် စည်းမျဉ်းအရ ကွက်ရေအကန့်အသတ်ဖြင့် ချုပ်ရသည်။ ရထားပါလျှင် ၁၆ ကွက်၊ ဆင်ပါလျှင် ၄၄ ကွက်၊ ကျန်အကောင်များဖြင့် ၆၄ ကွက်အတွင်း မချုပ်နိုင်ပါက သရေကျသည်။',
    descEn: 'When a player is reduced to a lone King, Sittuyin’s traditional countdown rule starts immediately: 16 moves if the attacker holds a Chariot, 44 moves with an Elephant, or 64 moves otherwise. Practice driving the lone King to the edge without wasting tempos!',
    keyPoints: [
      'ရထား + မင်းကြီး + စစ်ကဲ တွဲဖက်၍ ရန်သူ့မင်းကြီးကို ဘေးတန်းသို့ ညှပ်သွင်းကာ ၁၆ ကွက်အတွင်း ချုပ်ပါ။',
      'ကွက်အလဟဿ မဖြစ်စေရန် မင်းကြီးချင်း မျက်နှာချင်းဆိုင် (Opposition) ယူတတ်ရမည်။',
      'အောက်ပါ ခလုတ်ကိုနှိပ်ပြီး ၁၆ ကွက် ချုပ်ကွက်လေ့ကျင့်ခန်းကို 3D ဖြင့် တိုက်ရိုက်စမ်းသပ်နိုင်သည်။'
    ],
    endgameMode: true,
    redPieces: [
      { type: 'K', col: 3, row: 1, hl: true },
      { type: 'R', col: 0, row: 0, hl: true },
      { type: 'G', col: 4, row: 2, hl: true }
    ]
  }
];
