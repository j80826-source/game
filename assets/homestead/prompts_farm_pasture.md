# 農田與牧場素材 — 網頁版 Gemini 分層生圖指令包

> 為了能**安全插入程式並支援之後第二階段的互動（播種／澆水／生長／動物走動）**，所有素材都已拆成獨立分層：
> - **底圖（圍欄＋草地）**：**不要**把耕地、作物、水池、飼料槽或動物畫死在底圖上，方便程式動態疊加與判斷碰撞。
> - **小物件／作物／小動物**：統一使用 `#FF00FF` 洋紅底、**嚴格正交無斜角**、**粗顆粒低解析度像素網格**，去背後可精準套入 `js/02c_homestead_system.js`。

---

## 一、檔名與遊戲內精準尺寸對照表

| 類別 | 建議檔名 | 遊戲內尺寸 | 寬高比 | 建議虛擬網格 | 分層用途 |
| --- | --- | --- | --- | --- | --- |
| 底圖 | `farm_bg.png` | `236 × 114` px | `2.07 : 1` | `100 × 48`（約 `80×40`～`120×58`） | 農田圍欄＋空草地底圖 |
| 底圖 | `pasture_bg.png` | `236 × 114` px | `2.07 : 1` | `100 × 48`（約 `80×40`～`120×58`） | 牧場圍欄＋空草地底圖 |
| 耕地 | `soil_dry.png` | `36 × 22` px | `1.64 : 1` | `24 × 16` | 乾燥已翻土的耕地格 |
| 耕地 | `soil_wet.png` | `36 × 22` px | `1.64 : 1` | `24 × 16` | 已澆水的深濕耕地格 |
| 作物 | `crop_seed.png` | `36 × 22` px | `1.64 : 1` | `24 × 16` | 階段 1：剛播下的種子（透明疊在耕地上） |
| 作物 | `crop_sprout.png` | `36 × 22` px | `1.64 : 1` | `24 × 16` | 階段 2：小嫩芽 |
| 作物 | `crop_growing.png` | `36 × 22` px | `1.64 : 1` | `24 × 16` | 階段 3：成長中的綠葉作物 |
| 作物 | `crop_ready.png` | `36 × 22` px | `1.64 : 1` | `24 × 16` | 階段 4：成熟可收成（金黃小麥範例） |
| 牧場物件 | `pasture_pond.png` | `68 × 40` px | `1.70 : 1` | `34 × 20` | 牧場小水池（獨立圖層） |
| 牧場物件 | `pasture_trough.png` | `42 × 14` px | `3.00 : 1` | `24 × 10` | 木製牧草飼料槽（獨立圖層） |
| 小動物 | `animal_chick.png` | 約 `12 × 12` px | `1 : 1` | `16 × 16` | 羽光小雞（朝右，向左程式自動鏡像） |
| 小動物 | `animal_sheep.png` | 約 `19 × 15` px | `4 : 3` | `24 × 18` | 雲朵小羊（朝右，向左程式自動鏡像） |

---

## 二、使用方式（網頁版 Gemini）

1. **上傳參考圖**：建議把你剛整合完成的「莊園室內新床／灶台」截圖或之前的角色截圖一起上傳，像素顆粒會更一致。
2. **每段指令都是完整獨立的**：你可以**一次貼整包**（叫它一張一張出），或**直接複製單張**重畫某一張。
3. **下載後放哪裡**：統一放進 `assets/homestead/`（若為原圖可保留檔名），之後交給我幫你一鍵做**洋紅去背、精準裁切縮放到上表像素尺寸，並安全接進 `js/02c_homestead_system.js`**。
4. **若畫太細或出現斜角**，直接回它：
   ```text
   Too detailed / tilted! Redraw with STRICTLY zero isometric angle (all fence/soil edges perfectly horizontal and vertical parallel to canvas borders), make pixels twice as big and chunky, simplify shading to 2-3 tones per material, keep flat #FF00FF magenta background.
   ```

---

## 三、分組單張完整提示詞（可直接逐張複製）

### A. 整塊農田／牧場底圖（`2:1` 橫向，空地＋圍欄）

#### 1. `farm_bg.png`（農田圍欄空地底圖，`236×114`）
```text
16-bit GBA pixel art game map layer inspired by The Legend of Zelda: The Minish Cap, STRICTLY ORTHOGRAPHIC straight-on top-down 3/4 RPG perspective matching a flat rectangular tile grid. CRITICAL: NO isometric angle, NO diagonal tilt, NO perspective convergence — the wooden fence frame MUST form a perfectly straight horizontal-and-vertical rectangle parallel to the image borders. TRUE LOW-RESOLUTION retro pixel grid drawn strictly on a tiny 100x48 pixel canvas (chunky visible square pixel blocks), limited color palette, crisp dark brown pixel outlines (#3d2415), warm sunlit cozy RPG colors, NO text, NO labels, NO signs, NO crops, NO tilled soil plots, NO animals, NO shadows extending outside the fence. Wide horizontal 2:1 aspect ratio, centered with generous solid flat bright magenta background (#FF00FF) for easy transparency cutout, sharp nearest-neighbor pixels, no anti-aliasing, no blur. Object: a wide empty rectangular farmland enclosure bordered on all four sides by a rustic warm oak wooden post-and-rail fence (tiny open gap/gate suggestion optional at center-left), filled INSIDE with clean flat sunlit olive-green grass and very sparse subtle grass tuft pixels so the interior is empty and ready for separate soil plot sprites to be placed on top.
```

#### 2. `pasture_bg.png`（牧場圍欄空地底圖，`236×114`）
```text
16-bit GBA pixel art game map layer inspired by The Legend of Zelda: The Minish Cap, STRICTLY ORTHOGRAPHIC straight-on top-down 3/4 RPG perspective matching a flat rectangular tile grid. CRITICAL: NO isometric angle, NO diagonal tilt, NO perspective convergence — the wooden fence frame MUST form a perfectly straight horizontal-and-vertical rectangle parallel to the image borders. TRUE LOW-RESOLUTION retro pixel grid drawn strictly on a tiny 100x48 pixel canvas (chunky visible square pixel blocks), limited color palette, crisp dark brown pixel outlines (#3d2415), warm sunlit cozy RPG colors, NO text, NO labels, NO signs, NO pond, NO water, NO trough, NO animals, NO shadows extending outside the fence. Wide horizontal 2:1 aspect ratio, centered with generous solid flat bright magenta background (#FF00FF) for easy transparency cutout, sharp nearest-neighbor pixels, no anti-aliasing, no blur. Object: a wide empty rectangular fantasy animal pasture enclosure bordered on all four sides by a rustic warm brown wooden post-and-rail fence, filled INSIDE with clean flat bright sunlit meadow green grass with a few tiny pixel wildflowers and subtle grass blades — leave the whole interior open so pond, trough, and animal sprites can be layered separately on top.
```

---

### B. 單塊耕地／作物階段圖（`3:2` 橫向，`36×22`，網格 `24×16`）

#### 3. `soil_dry.png`（乾燥耕地格）
```text
16-bit GBA pixel art sprite inspired by The Legend of Zelda: The Minish Cap, STRICTLY ORTHOGRAPHIC straight-on top-down flat rectangular tile (NO isometric angle, NO tilt — all four outer edges perfectly horizontal and vertical). TRUE LOW-RESOLUTION retro pixel grid drawn strictly on a tiny 24x16 pixel canvas upscaled cleanly with huge chunky visible square pixel blocks, limited color palette (4-6 tones), crisp dark brown pixel outline (#3d2415), NO text, NO plants, NO shadow extending outside, centered with generous solid flat bright magenta background (#FF00FF), sharp nearest-neighbor pixels, no anti-aliasing, no blur. Wide 3:2 horizontal aspect ratio. Object: a single small rectangular patch of dry light-warm-brown freshly tilled farmland soil with 3 neat straight horizontal furrow ridges and tiny lighter brown dirt clod highlights.
```

#### 4. `soil_wet.png`（已澆水濕潤耕地格）
```text
16-bit GBA pixel art sprite inspired by The Legend of Zelda: The Minish Cap, STRICTLY ORTHOGRAPHIC straight-on top-down flat rectangular tile (NO isometric angle, NO tilt — all four outer edges perfectly horizontal and vertical). TRUE LOW-RESOLUTION retro pixel grid drawn strictly on a tiny 24x16 pixel canvas upscaled cleanly with huge chunky visible square pixel blocks, limited color palette (4-6 tones), crisp dark brown pixel outline (#3d2415), NO text, NO plants, NO shadow extending outside, centered with generous solid flat bright magenta background (#FF00FF), sharp nearest-neighbor pixels, no anti-aliasing, no blur. Wide 3:2 horizontal aspect ratio. Object: a single small rectangular patch of freshly watered DARK rich chocolate-brown damp tilled farmland soil with 3 neat straight horizontal furrow ridges and a few tiny glistening muted-blue moisture highlight pixels.
```

#### 5. `crop_seed.png`（作物階段 1：剛播下的種子 — 透明疊層，**不含泥土底**）
```text
16-bit GBA pixel art sprite inspired by The Legend of Zelda: The Minish Cap, STRICTLY ORTHOGRAPHIC straight-on top-down view, TRUE LOW-RESOLUTION retro pixel grid drawn strictly on a tiny 24x16 pixel canvas with huge chunky visible square pixel blocks, limited color palette, crisp dark brown pixel outlines (#3d2415), NO soil patch, NO ground rectangle, NO text, NO shadow extending outside, centered with generous solid flat bright magenta background (#FF00FF), sharp nearest-neighbor pixels, no anti-aliasing, no blur. Wide 3:2 horizontal aspect ratio. Object: an isolated tiny cluster of 5 to 6 small plump pale-tan and warm-brown planted seeds scattered neatly across a horizontal patch, meant to be overlaid on top of a separate soil tile.
```

#### 6. `crop_sprout.png`（作物階段 2：小嫩芽 — **不含泥土底**）
```text
16-bit GBA pixel art sprite inspired by The Legend of Zelda: The Minish Cap, STRICTLY ORTHOGRAPHIC straight-on top-down 3/4 view, TRUE LOW-RESOLUTION retro pixel grid drawn strictly on a tiny 24x16 pixel canvas with huge chunky visible square pixel blocks, limited color palette, crisp dark brown pixel outlines (#3d2415), NO soil patch, NO ground rectangle, NO text, NO shadow extending outside, centered with generous solid flat bright magenta background (#FF00FF), sharp nearest-neighbor pixels, no anti-aliasing, no blur. Wide 3:2 horizontal aspect ratio. Object: an isolated row of 3 tiny cute bright-green two-leaf young crop sprouts standing neatly side by side across a horizontal patch, meant to be overlaid on top of a separate soil tile.
```

#### 7. `crop_growing.png`（作物階段 3：成長中 — **不含泥土底**）
```text
16-bit GBA pixel art sprite inspired by The Legend of Zelda: The Minish Cap, STRICTLY ORTHOGRAPHIC straight-on top-down 3/4 view, TRUE LOW-RESOLUTION retro pixel grid drawn strictly on a tiny 24x16 pixel canvas with huge chunky visible square pixel blocks, limited color palette, crisp dark brown pixel outlines (#3d2415), NO soil patch, NO ground rectangle, NO text, NO shadow extending outside, centered with generous solid flat bright magenta background (#FF00FF), sharp nearest-neighbor pixels, no anti-aliasing, no blur. Wide 3:2 horizontal aspect ratio. Object: an isolated neat cluster of 3 medium leafy green young wheat stalks growing upright side by side with fresh sunlit leaf highlights, meant to be overlaid on top of a separate soil tile.
```

#### 8. `crop_ready.png`（作物階段 4：成熟可收成／金黃小麥 — **不含泥土底**）
```text
16-bit GBA pixel art sprite inspired by The Legend of Zelda: The Minish Cap, STRICTLY ORTHOGRAPHIC straight-on top-down 3/4 view, TRUE LOW-RESOLUTION retro pixel grid drawn strictly on a tiny 24x16 pixel canvas with huge chunky visible square pixel blocks, limited color palette, crisp dark brown pixel outlines (#3d2415), NO soil patch, NO ground rectangle, NO text, NO shadow extending outside, centered with generous solid flat bright magenta background (#FF00FF), sharp nearest-neighbor pixels, no anti-aliasing, no blur. Wide 3:2 horizontal aspect ratio. Object: an isolated lush harvest-ready cluster of plump golden-yellow wheat sheaves with tiny warm sparkle highlight pixels, standing upright neatly across a horizontal patch, meant to be overlaid on top of a separate soil tile.
```

---

### C. 牧場物件與小動物（獨立圖層，粗顆粒低解析度）

#### 9. `pasture_pond.png`（小水池，`68×40`，網格 `34×20`）
```text
16-bit GBA pixel art sprite inspired by The Legend of Zelda: The Minish Cap, STRICTLY ORTHOGRAPHIC straight-on top-down view (NO isometric angle, NO diagonal tilt). TRUE LOW-RESOLUTION retro pixel grid drawn strictly on a tiny 34x20 pixel canvas upscaled cleanly with huge chunky visible square pixel blocks, limited color palette (6-8 colors max), crisp dark brown pixel outline (#3d2415), NO text, NO grass background square around it, NO shadow extending outside, centered with generous solid flat bright magenta background (#FF00FF), sharp nearest-neighbor pixels, no anti-aliasing, no blur. Wide horizontal ~1.7:1 aspect ratio. Object: a cozy small oval sky-blue pasture water pond edged with a thin rim of smooth grey-tan rounded pebbles and tiny bright-white pixel water ripple sheen lines in the middle.
```

#### 10. `pasture_trough.png`（木製飼料槽，`42×14`，網格 `24×10`）
```text
16-bit GBA pixel art sprite inspired by The Legend of Zelda: The Minish Cap, STRICTLY ORTHOGRAPHIC straight-on top-down 3/4 view (NO isometric angle, NO diagonal tilt — all outer edges perfectly horizontal and vertical). TRUE LOW-RESOLUTION retro pixel grid drawn strictly on a tiny 24x10 pixel canvas upscaled cleanly with huge chunky visible square pixel blocks, limited color palette (6-8 colors max), crisp dark brown pixel outline (#3d2415), NO text, NO shadow extending outside, centered with generous solid flat bright magenta background (#FF00FF), sharp nearest-neighbor pixels, no anti-aliasing, no blur. Wide horizontal 3:1 aspect ratio. Object: a small low rectangular rustic dark-oak wooden animal feeding trough filled neatly to the brim with bright golden-yellow straw hay, straight horizontal wooden planks and tiny wooden side legs.
```

#### 11. `animal_chick.png`（羽光小雞，`12×12`，網格 `16×16`，朝右）
```text
16-bit GBA pixel art sprite inspired by The Legend of Zelda: The Minish Cap, cute cozy fantasy farm RPG creature, STRICTLY side-front 3/4 orthographic view facing RIGHT. TRUE LOW-RESOLUTION retro pixel grid drawn strictly on a tiny 16x16 pixel canvas upscaled cleanly with huge chunky visible square pixel blocks, very simple limited color palette (6-8 colors max), crisp 1-virtual-pixel dark brown outline (#3d2415), NO text, NO ground patch, NO shadow extending far outside, centered with generous solid flat bright magenta background (#FF00FF), sharp nearest-neighbor pixels, no anti-aliasing, no blur, 1:1 square icon. Object: an adorable tiny plump golden-yellow fluffy fantasy baby chick ("radiant chick") with a soft cream belly, tiny orange beak, cute dark pixel dot eye, tiny folded wing, small orange feet, and a tiny warm light tuft on its head.
```

#### 12. `animal_sheep.png`（雲朵小羊，`19×15`，網格 `24×18`，朝右）
```text
16-bit GBA pixel art sprite inspired by The Legend of Zelda: The Minish Cap, cute cozy fantasy farm RPG creature, STRICTLY side-front 3/4 orthographic view facing RIGHT. TRUE LOW-RESOLUTION retro pixel grid drawn strictly on a tiny 24x18 pixel canvas upscaled cleanly with huge chunky visible square pixel blocks, very simple limited color palette (6-8 colors max), crisp 1-virtual-pixel dark brown outline (#3d2415), NO text, NO ground patch, NO shadow extending far outside, centered with generous solid flat bright magenta background (#FF00FF), sharp nearest-neighbor pixels, no anti-aliasing, no blur, 4:3 horizontal aspect ratio. Object: an adorable fluffy white cloud-shaped fantasy baby sheep standing facing right, puffy scalloped cream-white wool body with soft pale-blue shading, cute charcoal-slate face with dot eye and floppy ear, and four short stubby slate-grey legs.
```

---

## 四、一次貼上整包指令版（適合想讓 Gemini 依序連出）

```text
Please generate the following 12 separate retro pixel art game sprite assets one by one (starting with #1), matching the exact pixel-density, chunky square pixel blocks, limited color palette, and crisp dark brown pixel outlines (#3d2415) of my existing Stardew Valley / Zelda Minish Cap style RPG sprites.

GLOBAL RULES:
- STRICTLY ORTHOGRAPHIC straight-on top-down / 3/4 view matching a flat rectangular tile grid (NO isometric angle, NO diagonal tilt, NO perspective convergence).
- TRUE LOW-RESOLUTION chunky pixel grid (specified per item below), sharp nearest-neighbor pixels, NO anti-aliasing, NO blur, NO fine micro-details, NO text, NO labels, NO drop shadow extending far outside.
- Single isolated asset centered with generous solid flat bright magenta background (#FF00FF) for easy transparency cutout.

1. farm_bg.png (100x48 grid, 2:1 horizontal): empty rectangular warm oak wooden fenced farmland enclosure filled inside with clean flat sunlit olive-green grass (NO soil plots, NO crops, NO signs inside).
2. pasture_bg.png (100x48 grid, 2:1 horizontal): empty rectangular wooden fenced animal pasture filled inside with clean flat meadow green grass and sparse tiny wildflowers (NO pond, NO trough, NO animals inside).
3. soil_dry.png (24x16 grid, 3:2 horizontal): single flat rectangular dry warm-brown tilled soil plot with 3 straight horizontal furrow ridges.
4. soil_wet.png (24x16 grid, 3:2 horizontal): single flat rectangular watered dark chocolate-brown damp tilled soil plot with 3 straight horizontal furrow ridges and subtle blue moisture highlights.
5. crop_seed.png (24x16 grid, 3:2 horizontal): isolated tiny pale-tan planted seeds scattered neatly (NO soil base).
6. crop_sprout.png (24x16 grid, 3:2 horizontal): isolated row of 3 tiny bright-green two-leaf young crop sprouts (NO soil base).
7. crop_growing.png (24x16 grid, 3:2 horizontal): isolated cluster of 3 medium leafy green young wheat stalks (NO soil base).
8. crop_ready.png (24x16 grid, 3:2 horizontal): isolated plump harvest-ready golden-yellow wheat sheaves with warm highlight sparkles (NO soil base).
9. pasture_pond.png (34x20 grid, ~1.7:1 horizontal): small oval sky-blue pasture pond rimmed with rounded pebbles and tiny white ripple sheen lines (NO surrounding grass square).
10. pasture_trough.png (24x10 grid, 3:1 horizontal): low rectangular rustic oak wooden feeding trough filled with golden straw hay.
11. animal_chick.png (16x16 grid, 1:1 square, facing RIGHT): cute tiny plump golden-yellow fluffy baby chick with tiny orange beak and feet, soft cream belly, head tuft.
12. animal_sheep.png (24x18 grid, 4:3 horizontal, facing RIGHT): cute fluffy white cloud-shaped baby sheep with charcoal face, floppy ear, and short stubby legs.
```
