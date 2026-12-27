<div align="center">

# ♛ SITTUYIN 3D · မြန်မာ့စစ်တုရင် 3D ♛

**Traditional Burmese Chess Reimagined in Real-Time Interactive 3D**  
**မြန်မာ့ရိုးရာ စစ်တုရင်ကစားနည်းကို 3D ရုပ်လုံးကြွဖြင့် အွန်လိုင်းတွင် တိုက်ရိုက်ကစားနိုင်သော ဝဘ်ဂိမ်း**

[![Play Live](https://img.shields.io/badge/▶_PLAY_LIVE_NOW-GitHub_Pages-cfa046?style=for-the-badge)](https://aungmyinthu.github.io/sittuyin/)
[![3D Codex](https://img.shields.io/badge/📖_3D_CODEX_%26_STRATEGY-Learn_Sittuyin-2d7a59?style=for-the-badge)](https://aungmyinthu.github.io/sittuyin/codex.html)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL_3D-1c1c1e?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Multiplayer](https://img.shields.io/badge/Multiplayer-WebRTC_P2P-8b2635?style=for-the-badge)](https://aungmyinthu.github.io/sittuyin/)

[🇬🇧 English](#-english) • [🇲🇲 မြန်မာဘာသာ (Burmese)](#-မြန်မာဘာသာ-burmese)

</div>

---

## 🇬🇧 English

### About the Game

**Sittuyin (စစ်တုရင်)** is the traditional chess of Myanmar — an ancient strategy board game directly descended from Indian *Chaturanga*. Unlike Western chess, **Sittuyin begins with an asymmetric tactical Setup Phase**, where both commanders arrange their armies behind diagonal lines of pawns before the first battle move is played.

**Sittuyin 3D** brings this heritage to the browser with sculpted 3D chess sets, physically-based lighting and materials, realistic metal-on-wood movement physics, offline AI, and serverless peer-to-peer online multiplayer — runnable on **Desktop, Tablet, and Mobile** with zero installation required.

> 🎮 **Play directly in your browser:** [https://aungmyinthu.github.io/sittuyin/](https://aungmyinthu.github.io/sittuyin/)  
> 📖 **Explore the 3D Piece Codex & Burmese Strategy Guide:** [https://aungmyinthu.github.io/sittuyin/codex.html](https://aungmyinthu.github.io/sittuyin/codex.html)

---

### ✨ Key Features

| Category | Highlights |
| :--- | :--- |
| **♟️ Authentic Sittuyin Rules** | Full official Burmese Chess rules — **Free Setup Phase** (with Undo, Clear & click-to-reposition), diagonal promotion (`Sit-ke` promotion on the `Sit-ke` diagonal), checkmate detection, stalemate, and draw countdown rules. |
| **🤖 Offline AI (3 Difficulties)** | Play against a built-in Web Worker AI in **Easy**, **Medium**, and **Hard** modes, plus an automatic **Hint** suggestion when you pause to think in PvE matches. |
| **🌐 Online Multiplayer PvP** | Zero-backend **WebRTC (PeerJS)** multiplayer with shareable **Room Codes & Invite Links (`?room=XXXXXX`)**, custom **Player Nicknames**, live synchronized moves, blind setup reveal, and live **Give Up / Resign** & rematch sync. |
| **🏛️ Sculpted 3D Heritage Sets** | Switch between two handcrafted 3D GLB collections — **Konbaung (ကုန်းဘောင်)** and **Nyaung Yan (ညောင်ရမ်း)** — rendered with HDRI reflections, carved wooden boards, side capture trays, and carpet/floor environments. |
| **🎨 Per-Player Theme Customization** | Independently customize **Player 1** and **Player 2** piece colors, custom color picker, hue shift, and tint blend while preserving detailed 3D textures. |
| **⚔️ Training & 8 Classic Formations** | Practice classic openings including *Myin-set*, *Min-gyi-pone*, *Sin-pyaung*, *Yathar-twin*, *Baw-hlan*, *Aung-myin-set*, *Sit-ke-twin*, and *Let-ya-myin*, plus endgame checkmate drills. |
| **📖 Interactive 3D Piece Codex** | Dedicated bilingual Learn & Strategy guide featuring an orbitable 3D piece turntable, move diagrams, and famous Burmese Sittuyin strategies. |
| **🔊 Immersion & Performance** | Weighted gravity-bounce piece motion, custom background music & sound effects (check, victory, defeat, draw), Burmese move log, match **Stats** with expandable move history & `.txt` log export, and **Low / Balance / Quality** 3D graphics presets. |
| **📱 Desktop, Tablet & Mobile Ready** | Responsive landscape layout with a collapsible bottom-left **Settings Gear (`⚙`)** bar for **3D / 2D Top / Eye-Level** cameras, move rings, panel toggle, and 3D render quality. |

---

### ♟️ Sittuyin Pieces & Movements

| Piece | Burmese Name | Movement Rules |
| :--- | :--- | :--- |
| **King** (`Min-gyi`) | မင်းကြီး | Moves **1 square** in any direction (orthogonal or diagonal). Must be protected from checkmate. |
| **General** (`Sit-ke`) | စစ်ကဲ | Moves **1 square diagonally** (4 directions). Pawns promote into a General along the diagonal promotion line. |
| **Elephant** (`Sin`) | ဆင် | Moves **1 square diagonally** OR **1 square straight forward** (5 directions). |
| **Horse** (`Myin`) | မြင်း | Jumps in an **L-shape** (2 squares + 1 square perpendicular), leaping over other pieces. |
| **Chariot** (`Yathar`) | ရထား | Slides **any number of squares horizontally or vertically** (like a Rook). |
| **Pawn** (`Neh`) | နယ် | Moves **1 square straight forward** and captures **1 square diagonally forward**. |

---

### 🕹️ How to Play

1. **Choose a Mode** from the Main Menu:
   - **Player vs AI** — Pick *Easy / Medium / Hard*, choose *Quick Classic* (with 8 classic formations) or *Free Setup Phase*, and start.
   - **Multiplayer** — Enter your nickname, click **Create Invite Room** to get a room code/link, or paste a friend's room code to join live.
   - **Training & Formations** — Practice famous Burmese openings and endgame checkmates.
   - **Learn / Strategy** — Inspect every 3D piece and read Burmese Sittuyin tactics.
2. **In-Game Controls:**
   - **Click / Tap** a piece to preview legal moves (green rings) and captures (red rings).
   - **Drag** to orbit the 3D board, **Scroll / Pinch** to zoom.
   - Click the **Settings Gear (`⚙`)** at the bottom-left to unfold camera angles (**3D**, **2D Top**, **Eye-Level**), **Rings**, **Panel**, and **Low / Balance / Quality** presets.

---

### 💻 Run Locally

Because the game uses ES Modules and loads 3D `.glb` assets, serve the folder with any static HTTP server:

```bash
# Using Node.js
npx serve .

# Or using Python 3
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

---

<br/>

## 🇲🇲 မြန်မာဘာသာ (Burmese)

### ဂိမ်းအကြောင်း မိတ်ဆက်

**မြန်မာ့စစ်တုရင် (Sittuyin)** သည် မြန်မာ့ယဉ်ကျေးမှု အမွေအနှစ်ဖြစ်သော ရှေးဟောင်း ဉာဏ်စမ်းစစ်ဗျူဟာ ကစားနည်းတစ်ခု ဖြစ်ပါသည်။ အနောက်တိုင်း စစ်တုရင်နှင့် မတူဘဲ စစ်တုရင်ကစားပွဲ စတင်ရာတွင် ကစားသမားနှစ်ဦးစလုံးသည် မိမိတို့၏ နယ်ရုပ်များနောက်တွင် အကောင်ကြီးများကို **စိတ်ကြိုက် စစ်ဆင်ရေးပုံစံ ချထားခွင့် (Free Setup Phase)** ရှိသည့် ထူးခြားချက် ပါဝင်ပါသည်။

**Sittuyin 3D** သည် မြန်မာ့ရိုးရာ စစ်တုရင်အရုပ်များကို အနုစိတ် **3D GLB မော်ဒယ်များ**၊ သဘာဝကျသော အလင်းအမှောင် (HDRI / PBR) နှင့် ရွေ့လျားမှု ရူပဗေဒအထိအတွေ့များဖြင့် ဝဘ်ဘရောက်ဆာတွင် တိုက်ရိုက်ကစားနိုင်ရန် ဖန်တီးထားခြင်း ဖြစ်ပါသည်။ ကွန်ပျူတာ၊ တက်ဘလက်နှင့် ဖုန်းများတွင် အက်ပ်ထည့်သွင်းစရာမလိုဘဲ ချက်ချင်းကစားနိုင်ပါသည်။

> 🎮 **ယခုပင် တိုက်ရိုက်ကစားရန်:** [https://aungmyinthu.github.io/sittuyin/](https://aungmyinthu.github.io/sittuyin/)  
> 📖 **3D အကောင်များနှင့် မြန်မာ့စစ်တုရင် နည်းဗျူဟာ လေ့လာရန်:** [https://aungmyinthu.github.io/sittuyin/codex.html](https://aungmyinthu.github.io/sittuyin/codex.html)

---

### ✨ အဓိက ပါဝင်သော လုပ်ဆောင်ချက်များ

- **♟️ စစ်မှန်သော မြန်မာ့စစ်တုရင် စည်းမျဉ်းများ** — စိတ်ကြိုက်အကောင်ချထားခြင်း (*Free Setup Phase* — Undo / Clear နှင့် ပြန်ရွှေ့နိုင်ခြင်း)၊ စစ်ကဲတက်ခြင်း (*Promotion*)၊ မင်းကြီးပိတ်မိခြင်း (*Checkmate*) နှင့် သရေကျခြင်း (*Draw / Stalemate*) စည်းမျဉ်းအပြည့်အစုံ ပါဝင်သည်။
- **🤖 အော့ဖ်လိုင်း AI ကစားဖော်** — **Easy (အလွယ်)**၊ **Medium (အလယ်အလတ်)** နှင့် **Hard (အခက်)** အဆင့် (၃) ဆင့်ဖြင့် ကစားနိုင်ပြီး စဉ်းစားချိန် ၁၀ စက္ကန့်ကျော်ပါက အကြံပေးခလုတ် (**Hint**) ပေါ်လာမည်။
- **🌐 အွန်လိုင်း နှစ်ယောက်ကစားခြင်း (Multiplayer PvP)** — ဆာဗာမလိုဘဲ **WebRTC (PeerJS)** ဖြင့် **Room Code / Invite Link** မျှဝေ၍ သူငယ်ချင်းများနှင့် တိုက်ရိုက်ကစားနိုင်သည်။ မိမိ၏ **Nickname** သတ်မှတ်နိုင်ပြီး အရွှေ့များနှင့် အရှုံးပေးခြင်း (**Give Up**) ကို အချိန်နှင့်တပြေးညီ ချိတ်ဆက်ပြသပေးသည်။
- **🏛️ ရိုးရာ 3D အရုပ်ဒီဇိုင်း (၂) မျိုး** — **ကုန်းဘောင် (Konbaung)** နှင့် **ညောင်ရမ်း (Nyaung Yan)** 3D စစ်တုရင်အစုံ (၂) မျိုးကို စိတ်ကြိုက်ပြောင်းလဲကစားနိုင်သည်။
- **🎨 ကစားသမားတစ်ဦးချင်း အရောင်ပြောင်းလဲနိုင်ခြင်း** — **Player 1** နှင့် **Player 2** အရုပ်များ၏ အရောင်၊ Hue နှင့် Tint များကို 3D အသားအရည်မပျက်ဘဲ စိတ်ကြိုက်ညှိနိုင်သည်။
- **⚔️ လေ့ကျင့်ရေးနှင့် နာမည်ကြီး စစ်ဆင်ရေးပုံစံ (၈) မျိုး** — *မြင်းစစ်*၊ *မင်းကြီးပုန်း*၊ *ဆင်ပြောင်း*၊ *ရထားတွင်း* စသည့် ရိုးရာစစ်ဆင်ရေးပုံစံ (၈) မျိုးနှင့် အဆုံးသတ်လေ့ကျင့်ခန်းများ ပါဝင်သည်။
- **📖 3D အကောင်လမ်းညွှန်နှင့် နည်းဗျူဟာ (Codex)** — 3D အကောင်တစ်ခုချင်းစီကို လှည့်ပတ်ကြည့်ရှုနိုင်ပြီး ရွှေ့ကွက်ပုံစံနှင့် နာမည်ကြီး မြန်မာ့စစ်တုရင် နည်းဗျူဟာများကို မြန်မာ-အင်္ဂလိပ် နှစ်ဘာသာဖြင့် လေ့လာနိုင်သည်။
- **📊 မှတ်တမ်းနှင့် အသံစနစ်** — မြန်မာဘာသာ အရွှေ့မှတ်တမ်း (*Move Log*)၊ ပွဲစဉ်မှတ်တမ်း (**Stats**) နှင့် `.txt` ဖိုင်အဖြစ် ဒေါင်းလုဒ်ဆွဲနိုင်ခြင်း၊ နောက်ခံတေးဂီတနှင့် အနိုင်/အရှုံး/သရေ အသံများ ပါဝင်သည်။
- **📱 ဖုန်း၊ တက်ဘလက်နှင့် ကွန်ပျူတာ အားလုံးအတွက် အဆင်ပြေခြင်း** — ဘယ်ဘက်အောက်ခြေရှိ **Settings ခလုတ် (`⚙`)** ကို နှိပ်၍ **3D / 2D Top / Eye-Level** ကင်မရာမြင်ကွင်းများနှင့် **Low / Balance / Quality** ဂရပ်ဖစ်အဆင့်များကို အလွယ်တကူ ဖွင့်/ပိတ် ပြောင်းလဲနိုင်သည်။

---

### ♟️ စစ်တုရင် အကောင်များနှင့် ရွှေ့ကွက်များ

| အကောင်အမည် | အင်္ဂလိပ်အမည် | ရွှေ့လျားပုံ စည်းမျဉ်း |
| :--- | :--- | :--- |
| **မင်းကြီး** | King (`Min-gyi`) | ပတ်ပတ်လည် (၈) ဘက်လုံးသို့ **တစ်ကွက်စီ** ရွှေ့နိုင်သည်။ မင်းကြီးပိတ်မိပါက ပွဲရှုံးသည်။ |
| **စစ်ကဲ** | General (`Sit-ke`) | ထောင့်ဖြတ် (၄) ဘက်သို့ **တစ်ကွက်စီ** ရွှေ့နိုင်သည်။ နယ်ရုပ်များ စစ်ကဲမျဉ်းပေါ်ရောက်လျှင် စစ်ကဲအဖြစ် တက်နိုင်သည်။ |
| **ဆင်** | Elephant (`Sin`) | ထောင့်ဖြတ် (၄) ဘက်နှင့် ရှေ့တည့်တည့် (၁) ဘက် — စုစုပေါင်း **(၅) ဘက်သို့ တစ်ကွက်စီ** ရွှေ့နိုင်သည်။ |
| **မြင်း** | Horse (`Myin`) | **L ပုံစံ** (တည့်တည့် ၂ ကွက် + ဘေး ၁ ကွက်) ဖြင့် အခြားအကောင်များကို ကျော်ခုန်ရွှေ့နိုင်သည်။ |
| **ရထား** | Chariot (`Yathar`) | အလျားလိုက်နှင့် ဒေါင်လိုက် (၄) ဘက်သို့ **အကွက်အကန့်အသတ်မရှိ** တည့်တည့်ရွှေ့နိုင်သည်။ |
| **နယ်** | Pawn (`Neh`) | ရှေ့တည့်တည့်သို့ **တစ်ကွက်** ရွှေ့နိုင်ပြီး ရှေ့ထောင့်ဖြတ် (၂) ဘက်သို့ **တစ်ကွက်** စားနိုင်သည်။ |

---

### 🕹️ ကစားနည်း အကျဉ်း

1. **မူလစာမျက်နှာ (Main Menu)** မှ မိမိနှစ်သက်ရာ ကစားနည်းကို ရွေးချယ်ပါ — *Player vs AI*၊ *Multiplayer*၊ *Training & Formations* သို့မဟုတ် *Learn / Strategy*။
2. **ကစားနေစဉ် ထိန်းချုပ်မှုများ** —
   - မိမိအကောင်ကို နှိပ်ပါက ရွှေ့နိုင်သောအကွက်များ (**အစိမ်းကွင်း**) နှင့် စားနိုင်သောအကွက်များ (**အနီကွင်း**) ပေါ်လာမည်။
   - မျက်နှာပြင်ကို ဆွဲ၍ 3D ဘုတ်ခုံကို လှည့်ပတ်ကြည့်ရှုနိုင်ပြီး Scroll / Pinch ဖြင့် အနီးအဝေး ချိန်ညှိနိုင်သည်။
   - ဘယ်ဘက်အောက်ခြေရှိ **`⚙` ခလုတ်** ကို နှိပ်၍ ကင်မရာအမြင် (**3D / 2D Top / Eye-Level**) နှင့် ဂရပ်ဖစ်အရည်အသွေး (**Low / Balance / Quality**) ကို မိမိစက်နှင့်ကိုက်ညီအောင် ရွေးချယ်နိုင်သည်။

---

<div align="center">

Built with **Three.js**, **WebGL**, **PeerJS WebRTC**, and **Pure Vanilla JS / CSS**  
*Preserving Myanmar's Chess Heritage in Interactive 3D*

</div>
