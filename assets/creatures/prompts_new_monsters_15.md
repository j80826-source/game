# 新型怪物設計方案 ＆ 網頁版 Gemini 生圖指令包（3 族系 × 5 屬性 ＝ 15 隻）

> 本文件對齊遊戲現有 `assets/creatures/` 規格：
> - **畫布與像素密度**：`64 × 64` px GBA / FRLG 風格戰鬥精靈（比莊園 24×24 家具更精細，與鳳凰、獅鷲、蜥蜴人、史萊姆完全一致）
> - **朝向**：統一**朝左（Facing LEFT）** 的 3/4 動態戰鬥姿態
> - **屬性**：對齊 `js/00_core_data_and_state.js` 中的 `ELEMENTS` 五大屬性（`water` 水、`fire` 火、`grass` 草、`light` 光／電、`dark` 暗）
> - **去背建議底色**：一般屬性使用純洋紅 `#FF00FF`；**含紫紅／暗紫色的 `dark` 系（特別是 `mawworm_dark`）建議改用純螢光青 `#00FFFF` 或純綠 `#00FF00`**，去背時不會傷到紫色肉體！

---

## 一、三大新怪物族系 ＆ 專屬戰鬥機制設計

### 1. 聖面天使系（`angels/` — 參考附圖三）
- **視覺特徵**：懸浮於半空、華麗金屬雕花假面（保留神秘莊嚴感）、後腦浮空神聖光環、流線長袍、單手長槍、背後展開一對層次分明的羽毛翅膀（完全原創像素造型，融入遊戲 5 大元素）。
- **建議新戰鬥機制：「神罰護盾 ＆ 聖槍審判」**
  1. **神聖庇護（Sacred Ward）**：開場自帶 1 層聖光護盾，未破盾時受到傷害 `×0.5`；使用**屬性剋制攻擊**、**重擊／魔法**或**答對加倍題（Quiz Crit）**可直接破盾並獲得 1 回合破防紅利。
  2. **聖槍審判（Judgment Spear）**：特定回合舉槍蓄力 1 回合（發出警示），下回合施放高傷害穿甲突刺；若玩家在蓄力期間破盾或命中弱點即可**中斷並暈眩 1 回合**。
- **五屬性微差**：
  - `water`（潮汐聖使）：護盾存在時每回合微幅回血
  - `fire`（熾羽聖使）：護盾被擊破時引發灼傷反擊
  - `grass`（森靈聖使）：蓄力時順便淨化自身異常狀態
  - `light`（輝雷聖使）：高暴擊雷光連刺（機率 `paralyze` 麻痺）
  - `dark`（墮羽聖使）：長槍附加 `defDebuff`（破甲）

### 2. 異口深淵蠕蟲系（`mawworms/` — 參考附圖四）
- **視覺特徵**：拱起如巨蛇的肉質／甲殼深淵長蟲身軀、表面分佈數個佈滿細密利齒的張開異口與小眼睛、最大的一張主口吐出長舌（呈現壓迫感十足但不血腥的復古 GBA 怪獸質感）。
- **建議新戰鬥機制：「多口吞噬 ＆ 狂亂蛻變」**
  1. **百口貪食（Devouring Maws）**：每次攻擊同時造成傷害並回復造成傷害的 `15%–20%` HP（吸血），偶爾伴隨異常狀態。
  2. **深淵共振（Abyssal Chorus）**：HP 降至 `50%` 以下時進入「飢餓暴走」（攻擊力 `+25%`、防禦 `-15%`），多口齊鳴高機率疊加 `poisonStacks` 或 `defDebuff`。
- **五屬性微差**：
  - `water`（深海吞噬蟲）：高額吸血＋潮水減速
  - `fire`（熔核巨口蟲）：火舌爆發＋高額灼傷
  - `grass`（腐孢寄宿蟲）：快速疊加 `poisonStacks`（劇毒）
  - `light`（雷顎電蠕蟲）：口器電弧撕咬（機率 `paralyze` 麻痺）
  - `dark`（虛空百口蟲）：額外吸收玩家少量 MP 或清除玩家 1 項增益

### 3. 黃衣觸手使者系（`elders/` — 參考附圖五）
- **視覺特徵**：高聳瘦削、頭部隱沒在深邃兜帽陰影中（無臉、偶爾閃爍屬性微光）、胸前掛著神秘圓形屬性符文徽章、破舊飄逸的長袍下襬與周圍蔓延數條帶吸盤的扭動觸手。
- **建議新戰鬥機制：「理智侵蝕 ＆ 觸手束縛」**
  1. **不可名狀之低語（Eldritch Whisper）**：每 2 回合為玩家疊加 1 層「理智動搖」（滿 3 層自動觸發 1 回合 `confuse` 混亂或 MP 流失 `10%`）。**答對知識題或使用恢復／輔助技可降低 1 層**，強化答題戰鬥的策略互動！
  2. **異界觸鬚（Tendril Bind）**：從袍底伸出觸手纏繞，造成傷害並讓自身獲得短暫防禦強化（`eBuffs.def`），使用**近戰斬擊／重擊**可斬斷觸手解除防禦。
- **五屬性微差**：
  - `water`（溺影使者）：潮霧低語造成額外 MP 流失
  - `fire`（餘燼使者）：燃燒符印＋持續火傷
  - `grass`（苔蝕使者）：藤蔓觸手纏繞＋疊毒
  - `light`（瘋鳴使者）：電光秘印＋高機率麻痺與混亂
  - `dark`（黃印古神使）：經典黃袍深淵觸手＋雙層低語與降防

---

## 二、建議檔案路徑與命名對照表（15 隻）

| 屬性 | 聖面天使系（`assets/creatures/angels/`） | 異口蠕蟲系（`assets/creatures/mawworms/`） | 黃衣使者系（`assets/creatures/elders/`） |
| --- | --- | --- | --- |
| 水 `water` | `angel_water_hd.png`（潮汐聖使） | `mawworm_water_hd.png`（深海吞噬蟲） | `elder_water_hd.png`（溺影使者） |
| 火 `fire` | `angel_fire_hd.png`（熾羽聖使） | `mawworm_fire_hd.png`（熔核巨口蟲） | `elder_fire_hd.png`（餘燼使者） |
| 草 `grass` | `angel_grass_hd.png`（森靈聖使） | `mawworm_grass_hd.png`（腐孢寄宿蟲） | `elder_grass_hd.png`（苔蝕使者） |
| 光 `light` | `angel_light_hd.png`（輝雷聖使） | `mawworm_light_hd.png`（雷顎電蠕蟲） | `elder_light_hd.png`（瘋鳴使者） |
| 暗 `dark` | `angel_dark_hd.png`（墮羽聖使） | `mawworm_dark_hd.png`（虛空百口蟲） | `elder_dark_hd.png`（黃印古神使） |

---

## 三、統一前綴（網頁版 Gemini 生圖用）

> **強烈建議**：生圖時把**附圖一（火鳳凰）、附圖二（雷獅鷲）**一起上傳當作「像素密度、陰影層次、輪廓線風格」的參考圖；生各族系時可再加附對應參考圖（附圖三／四／五）。

### 通用像素風格前綴（一般屬性 — `#FF00FF` 洋紅底）
```text
64x64 GBA RPG battle monster sprite in the exact pixel-art style of Pokemon FireRed/LeafGreen and the attached phoenix/griffin monster sprites: rich 4-to-5-tone pixel shading, crisp dark tinted pixel outlines (near-black or deep brown/indigo), dynamic 3/4 combat pose FACING LEFT, sharp chunky nearest-neighbor pixels (NO anti-aliasing, NO blur, NO smooth gradients, NO realistic painterly texture), single isolated monster centered with generous padding, NO text, NO watermark, NO ground shadow, solid flat bright magenta background (#FF00FF) for easy transparency cutout, 1:1 square icon.
```

### 暗屬性防吃色前綴（`dark` 紫色系 — `#00FFFF` 亮青底）
```text
64x64 GBA RPG battle monster sprite in the exact pixel-art style of Pokemon FireRed/LeafGreen and the attached phoenix/griffin monster sprites: rich 4-to-5-tone pixel shading, crisp dark tinted pixel outlines, dynamic 3/4 combat pose FACING LEFT, sharp chunky nearest-neighbor pixels (NO anti-aliasing, NO blur, NO smooth gradients), single isolated monster centered with generous padding, NO text, NO watermark, NO ground shadow, solid flat bright cyan background (#00FFFF) for easy transparency cutout (avoiding purple background conflict), 1:1 square icon.
```

---

## 四、15 隻新怪物完整生圖提示詞（可直接逐張複製）

### A. 聖面天使系（`angels/` — 參考附圖三）

#### 1. `angel_water_hd.png`（水・潮汐聖使）
```text
[貼上一般屬性前綴] Subject: an ethereal floating fantasy angel monster inspired by the attached masked angel reference, wearing a flowing translucent pale aqua-and-white silk robe with silver wave trim, an ornate silver filigree full-face mask with blank glowing cyan eyes, floating icy-blue water-ring halo above dark flowing hair, large feathered sapphire-and-foam-white wings spread behind, holding a slender silver-and-crystal trident spear pointing downward-left, surrounded by a few tiny crisp pixel water droplets and bubble sparkles.
```

#### 2. `angel_fire_hd.png`（火・熾羽聖使）
```text
[貼上一般屬性前綴] Subject: an ethereal floating fantasy angel monster inspired by the attached masked angel reference, wearing a flowing cream-and-crimson ceremonial robe with golden flame trim, an ornate molten-gold filigree full-face mask with glowing amber eyes, floating blazing solar halo above wavy auburn hair, large sweeping crimson-orange-gold phoenix-feathered wings spread behind, holding a slender gleaming golden flame-tipped spear pointing downward-left, surrounded by a few tiny crisp pixel ember sparks.
```

#### 3. `angel_grass_hd.png`（草・森靈聖使）
```text
[貼上一般屬性前綴] Subject: an ethereal floating fantasy angel monster inspired by the attached masked angel reference, wearing a flowing pale cream-and-emerald druid robe woven with tiny leaf hems, an ornate antique bronze-and-jade filigree full-face mask with glowing chartreuse eyes, floating leafy golden-vine halo above wavy brown hair, large mossy-emerald and sage feathered wings with tiny blossom tips, holding a slender wooden-and-gold vine spear pointing downward-left, surrounded by a few tiny crisp floating green leaf pixels.
```

#### 4. `angel_light_hd.png`（光・輝雷聖使）
```text
[貼上一般屬性前綴] Subject: an ethereal floating fantasy angel monster inspired by the attached masked angel reference, wearing a flowing pure ivory-white robe with radiant gold trim, an ornate gleaming golden filigree full-face mask with bright glowing white-gold eyes, floating ornate sun-engraved gold halo above wavy dark brown hair, large ivory-and-bronze layered feathered wings spread behind, holding a slender gleaming golden spear emitting tiny crisp yellow-cyan lightning arcs pointing downward-left, surrounded by small golden pixel light motes.
```

#### 5. `angel_dark_hd.png`（暗・墮羽聖使 — 建議用 `#00FFFF` 亮青底）
```text
[貼上暗屬性防吃色前綴] Subject: an eerie floating fallen fantasy angel monster inspired by the attached masked angel reference, wearing a tattered charcoal-violet and pale ash flowing robe, an ornate tarnished black-gold cracked filigree full-face mask with glowing violet eyes, floating shattered obsidian-and-purple eclipse halo above dark waving hair, large tattered deep indigo-and-black feathered wings spread behind, holding a slender dark-iron and purple-crystal spear pointing downward-left, surrounded by tiny crisp dark-violet miasma wisps.
```

---

### B. 異口深淵蠕蟲系（`mawworms/` — 參考附圖四）

#### 6. `mawworm_water_hd.png`（水・深海吞噬蟲）
```text
[貼上一般屬性前綴] Subject: an arched giant serpentine deep-sea eldritch worm monster inspired by the attached multi-mouthed worm reference, coiling muscular body in deep teal-navy slick wet scales and pale blue barnacle ridges, covered in several gaping toothy lamprey-like mouths and eerie glowing cyan eyes along its curved neck, one large primary gaping maw at the head with sharp white fangs and curled pale-blue tongue lunging left, trailing dripping pixel water splashes and bubbles.
```

#### 7. `mawworm_fire_hd.png`（火・熔核巨口蟲）
```text
[貼上一般屬性前綴] Subject: an arched giant serpentine volcanic eldritch worm monster inspired by the attached multi-mouthed worm reference, coiling muscular body made of dark charred magma-crust plates with glowing molten orange cracks, several gaping toothy lava-filled mouths and glowing yellow eyes along its arched body, one large primary gaping maw at the head with jagged fangs and fiery tongue lunging left, emitting crisp pixel flame wisps and ember sparks.
```

#### 8. `mawworm_grass_hd.png`（草・腐孢寄宿蟲）
```text
[貼上一般屬性前綴] Subject: an arched giant serpentine forest-blight eldritch worm monster inspired by the attached multi-mouthed worm reference, coiling thick mossy dark-green vine-wrapped body with toxic lime-green fungal warts, several gaping toothy flytrap-like mouths and glowing amber eyes along its arched neck, one large primary gaping maw at the head with jagged thorn teeth and long green vine tongue lunging left, releasing tiny crisp toxic lime spore pixels.
```

#### 9. `mawworm_light_hd.png`（光・雷顎電蠕蟲）
```text
[貼上一般屬性前綴] Subject: an arched giant serpentine storm-arc eldritch worm monster inspired by the attached multi-mouthed worm reference, coiling sleek slate-gold and pale ivory armored body charged with glowing electric-yellow veins, several gaping toothy crackling mouths and bright sky-blue eyes along its arched neck, one large primary gaping maw at the head with fangs crackling with bright cyan-yellow lightning tongue lunging left, crackling with crisp pixel lightning bolts.
```

#### 10. `mawworm_dark_hd.png`（暗・虛空百口蟲 — 建議用 `#00FFFF` 亮青底）
```text
[貼上暗屬性防吃色前綴] Subject: an arched giant serpentine eldritch void worm monster inspired by the attached multi-mouthed worm reference, coiling fleshy dark plum-purple and obsidian-black ribbed body, covered in multiple eerie gaping sharp-toothed mouths and shadowy glowing eyes along its curved neck, one huge primary gaping maw at the head with rows of needle fangs and dark curling tongue lunging left, trailing tiny crisp dark-purple shadow-mist wisps.
```

---

### C. 黃衣觸手使者系（`elders/` — 參考附圖五）

#### 11. `elder_water_hd.png`（水・溺影使者）
```text
[貼上一般屬性前綴] Subject: a tall hovering faceless eldritch robed entity inspired by the attached hooded tentacle figure reference, wearing a flowing tattered sea-blue and faded teal hooded cloak with a completely dark shadowed empty face void, a small gleaming silver spiral seashell medallion hanging at the chest, and several sinuous glossy teal-and-slate octopus tentacles with suction cups writhing out from beneath the sweeping robe hems toward the left and right, subtle pixel water mist droplets around.
```

#### 12. `elder_fire_hd.png`（火・餘燼使者）
```text
[貼上一般屬性前綴] Subject: a tall hovering faceless eldritch robed entity inspired by the attached hooded tentacle figure reference, wearing a flowing tattered burnt-ochre and crimson-amber hooded cloak with a deep dark face void showing two faint ember flecks, a small gleaming golden flame-sigil medallion at the chest, and several sinuous dark charred-red and orange-tipped tentacles with glowing suction spots writhing from beneath the scorching robe hems, tiny crisp pixel embers rising.
```

#### 13. `elder_grass_hd.png`（草・苔蝕使者）
```text
[貼上一般屬性前綴] Subject: a tall hovering faceless eldritch robed entity inspired by the attached hooded tentacle figure reference, wearing a flowing tattered mossy-olive and faded yellow-green hooded cloak with a completely dark empty face void, a small carved jade-and-gold botanical rune medallion at the chest, and several sinuous thorny dark-green vine tentacles and pale moss-covered tendrils writhing out from beneath the robe hems, tiny crisp floating leaf and spore pixels.
```

#### 14. `elder_light_hd.png`（光・瘋鳴使者）
```text
[貼上一般屬性前綴] Subject: a tall hovering faceless eldritch robed entity inspired by the attached hooded tentacle figure reference, wearing a flowing tattered radiant pale-gold and ivory hooded cloak with a deep shadowed face void glowing subtly with a tiny golden star eye, a small bright brass-and-cyan electric sigil medallion at the chest, and several sinuous pale-gold and sky-blue crackling lightning tentacles writhing out from beneath the robe hems, tiny crisp electric spark pixels.
```

#### 15. `elder_dark_hd.png`（暗・黃印古神使 — 建議用 `#00FFFF` 亮青底）
```text
[貼上暗屬性防吃色前綴] Subject: a tall hovering faceless eldritch king-in-yellow robed entity inspired by the attached hooded tentacle figure reference, wearing a flowing tattered ochre-yellow ancient hooded cloak with a completely hollow pitch-black face void, a small eerie tarnished silver-and-obsidian eldritch sign medallion at the chest, and several sinuous dark olive-charcoal and deep-violet octopus tentacles with suction cups writhing out from beneath the tattered yellow robe hems, faint sickly purple-grey pixel fog wisps.
```

---

## 五、網頁版 Gemini 一次整包生成指令（可分 3 批貼上）

### 整包 1：聖面天使系（5 隻）
```text
Using the attached phoenix and griffin sprites strictly as pixel-art density/shading references, and the attached masked angel image strictly as the silhouette reference, please generate 5 separate 64x64 GBA/FRLG-style RPG battle monster sprites one by one (starting with #1). Each sprite MUST face LEFT, dynamic 3/4 floating combat pose, rich 4-5 tone pixel shading, crisp dark pixel outlines, sharp nearest-neighbor pixels, no anti-aliasing, no blur, no text, no ground shadow, isolated centered with generous padding.
1. angel_water_hd.png (#FF00FF magenta bg): pale aqua/white robe, silver filigree mask with cyan eyes, water-ring halo, sapphire/white wings, crystal trident spear, bubble droplets.
2. angel_fire_hd.png (#FF00FF magenta bg): cream/crimson robe, molten-gold mask with amber eyes, solar halo, crimson-gold phoenix wings, golden flame spear, ember sparks.
3. angel_grass_hd.png (#FF00FF magenta bg): cream/emerald leaf-trim robe, bronze-jade mask with chartreuse eyes, vine halo, mossy-emerald wings, wood-gold vine spear, floating leaf pixels.
4. angel_light_hd.png (#FF00FF magenta bg): ivory/gold robe, gleaming gold mask with white-gold eyes, sun-engraved gold halo, ivory-bronze wings, golden spear with tiny yellow-cyan lightning arcs.
5. angel_dark_hd.png (#00FFFF bright cyan bg): tattered charcoal-violet/ash robe, cracked black-gold mask with violet eyes, shattered obsidian halo, dark indigo tattered wings, dark-iron purple-crystal spear, shadow wisps.
```

### 整包 2：異口深淵蠕蟲系（5 隻）
```text
Using the attached phoenix and griffin sprites strictly as pixel-art density/shading references, and the attached multi-mouthed worm image strictly as the silhouette reference, please generate 5 separate 64x64 GBA/FRLG-style RPG battle monster sprites one by one (starting with #1). Each sprite MUST face LEFT, arched serpentine coiling pose, sharp nearest-neighbor pixels, no anti-aliasing, no blur, no text, no ground shadow, isolated centered with generous padding.
1. mawworm_water_hd.png (#FF00FF magenta bg): deep teal-navy scaled body with barnacle ridges, gaping toothy mouths, cyan eyes, primary lunging maw with pale-blue tongue, water splashes.
2. mawworm_fire_hd.png (#FF00FF magenta bg): charred magma-crust body with glowing orange cracks, lava-filled toothy mouths, yellow eyes, fiery lunging maw, ember sparks.
3. mawworm_grass_hd.png (#FF00FF magenta bg): mossy dark-green vine-wrapped body with toxic lime warts, flytrap-like toothy mouths, amber eyes, thorn-fang maw with vine tongue, lime spore pixels.
4. mawworm_light_hd.png (#FF00FF magenta bg): slate-gold/ivory armored body with glowing yellow veins, crackling toothy mouths, sky-blue eyes, electric-arc maw, tiny lightning bolts.
5. mawworm_dark_hd.png (#00FFFF bright cyan bg): dark plum-purple/obsidian fleshy ribbed body, multiple gaping needle-toothed mouths, shadowy eyes, dark curling tongue, purple shadow-mist wisps.
```

### 整包 3：黃衣觸手使者系（5 隻）
```text
Using the attached phoenix and griffin sprites strictly as pixel-art density/shading references, and the attached hooded tentacle figure strictly as the silhouette reference, please generate 5 separate 64x64 GBA/FRLG-style RPG battle monster sprites one by one (starting with #1). Each sprite MUST face LEFT, tall hovering faceless robed pose, sharp nearest-neighbor pixels, no anti-aliasing, no blur, no text, no ground shadow, isolated centered with generous padding.
1. elder_water_hd.png (#FF00FF magenta bg): tattered sea-blue/teal hooded cloak, pitch-dark face void, silver spiral shell medallion, glossy teal octopus tentacles with suction cups, water mist.
2. elder_fire_hd.png (#FF00FF magenta bg): tattered burnt-ochre/crimson hooded cloak, dark face void with ember flecks, golden flame-sigil medallion, charred-red orange-tipped tentacles, rising embers.
3. elder_grass_hd.png (#FF00FF magenta bg): tattered mossy-olive/yellow-green cloak, dark face void, jade botanical rune medallion, thorny dark-green vine tentacles, floating leaves and spores.
4. elder_light_hd.png (#FF00FF magenta bg): tattered radiant pale-gold/ivory cloak, dark face void with tiny star eye, brass-cyan electric sigil medallion, crackling pale-gold/sky-blue lightning tentacles.
5. elder_dark_hd.png (#00FFFF bright cyan bg): tattered ancient ochre-yellow hooded cloak, hollow pitch-black face void, tarnished silver eldritch medallion, dark olive-charcoal and deep-violet octopus tentacles, grey-purple fog wisps.
```

---

## 六、下載後收尾步驟
生成完直接放進對應資料夾（`assets/creatures/angels/`、`mawworms/`、`elders/`），再通知我即可一次幫你：
1. 自動偵測 `#FF00FF` / `#00FFFF` 去背並去邊紫／青雜色
2. 緊密置中裁切並縮放至精準 **`64 × 64` px 透明 PNG**（與現有怪物完全同規格）
3. 協助將這 15 隻怪物與上述 3 種專屬戰鬥機制接入 `js/00_core_data_and_state.js`、`js/01_assets_manifest.js` 與 `js/04_battle_engine.js`！
