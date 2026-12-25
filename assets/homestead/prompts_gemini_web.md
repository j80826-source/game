# 莊園室內家具 & 收集物 — 網頁版 Gemini 生圖指令包

> 這份文件把所有**正交俯視／正視（無斜角）＋ 遊戲原生低解析度像素網格**的提示詞整合成可直接複製貼上的格式，讓你能在網頁版 Gemini 一次下完指令。

---

## 一、你的遊戲室內解析度參考（已從程式碼確認）

| 項目 | 遊戲內尺寸 | 建議虛擬像素網格 | 對應格位 |
| --- | --- | --- | --- |
| 室內畫布 | `640 × 360` px | — | 10 × 6 格 |
| 單格地板 / 一般家具 | `40 × 34` px | `24×24`（上限 `32×32`） | 1 × 1 格 |
| 主角的小床（`home_bed.png`） | `76 × 48` px | `40×24`（上限 `48×32`） | 左上 2 × 1 格（`gx=0,1, gy=0`） |
| 廚房灶台（`home_kitchen_stove.png`） | `76 × 36` px | `40×20`（上限 `48×24`） | 右上 2 × 1 格（`gx=8,9, gy=0`） |
| 主角顯示寬度 | 約 `30` px | — | 原圖 `ow_base.png` 為 `120×80` |

---

## 二、網頁版 Gemini 使用建議

1. **上傳參考圖**：把你的遊戲室內截圖一起附給 Gemini，效果會準非常多。
2. **如果它一次只出一張**：貼上「批量指令」後，直接回覆「繼續生成下一張」即可依序產出。
3. **如果畫得太細或有斜角**，直接貼這句修正：
   ```text
   Too detailed / tilted! Redraw with STRICTLY zero isometric angle (all edges perfectly horizontal and vertical parallel to canvas borders), reduce resolution by half, make pixels twice as big and chunky, simplify shading to only 2-3 tones per material, strictly flat #FF00FF magenta background.
   ```
4. **下載後存放位置**：全部放進 `assets/homestead/`，之後我可以幫你統一做 **洋紅去背轉透明 PNG ＋ Nearest-Neighbor 縮放到精準遊戲尺寸（`76×48`、`76×36`、`40×34`）**。

---

## 三、一鍵整包指令（直接複製貼給網頁版 Gemini）

### 📦 整包 A：固定雙格家具（床鋪＋灶台，共 2 張）

> 建議附上你的室內遊戲截圖再貼上。

```text
Please generate the following 2 separate game sprite images one by one (starting with #1), using the attached game screenshot as a strict style, perspective, and pixel-density reference.

GLOBAL RULES FOR ALL IMAGES:
- 16-bit GBA pixel art sprite inspired by The Legend of Zelda: The Minish Cap.
- STRICTLY ORTHOGRAPHIC straight-on top-down 3/4 RPG indoor perspective matching a flat rectangular tile grid (like Stardew Valley or Zelda Minish Cap furniture placed flush against a north wall).
- CRITICAL: NO isometric angle, NO diagonal tilt, NO 45-degree rotation, NO perspective convergence — all outer edges MUST be strictly horizontal and strictly vertical, parallel to the image borders.
- TRUE LOW-RESOLUTION retro pixel grid: draw strictly as if created on a tiny pixel canvas (specified per item below), upscaled cleanly with huge chunky visible square pixel blocks. Match the chunky pixel size, simple flat shading, and outline thickness of the character, wooden chair, and potted plant in the screenshot.
- Limited color palette (8-12 colors max), crisp 1-virtual-pixel dark brown outline (#3d2415), NO fine micro-details, NO intricate filigree, NO dense shading, NO sub-pixel detail.
- Single isolated game asset centered with generous padding, NO text, NO labels, NO drop shadow extending far outside.
- Solid flat bright magenta background (#FF00FF) for easy transparency cutout, sharp nearest-neighbor pixels, no anti-aliasing, no blur.

IMAGE 1 — home_bed.png (virtual grid: 40x24 pixels, horizontal wide rectangle ~1.6:1 ratio):
Object: a cozy single wooden fantasy RPG bed laid out HORIZONTALLY SIDEWAYS fitting a 2x1 tile footprint: dark warm wooden headboard and puffy cream-white pillow on the LEFT side, neat folded light cream-blue sheet cuff vertically down the middle-left, sky-blue quilted blanket covering the RIGHT two-thirds, sturdy wooden footboard on the right edge, slight front-facing thickness visible along the straight bottom horizontal edge and straight top headboard rail.

IMAGE 2 — home_kitchen_stove.png (virtual grid: 40x20 pixels, horizontal wide rectangle ~2:1 ratio):
Object: a wide horizontal compact rustic warm-grey stone kitchen cooking stove counter fitting a 2x1 tile footprint, viewed straight-on from the front slightly above: solid brickwork front with simple brass corner trim, recessed dark firebox with glowing orange embers/flames and small iron door latch on the LEFT half, simmering dark slate-blue iron soup pot with crisp opaque pure-white pixel steam puffs rising above on the RIGHT half, completely flat horizontal countertop.
```

---

### 📦 整包 B：全部 18 項可擺放家具（單格 1×1，共 18 張）

> 建議分成 2～3 批生成（一次要求太多張容易跑偏），以下已全部整理好；可以直接貼整段叫它一張一張產出。

```text
Please generate the following 18 separate 1:1 square game sprite images one by one (starting with #1), using the attached game screenshot as a strict style, perspective, and pixel-density reference.

GLOBAL RULES FOR ALL IMAGES:
- 16-bit GBA pixel art sprite inspired by The Legend of Zelda: The Minish Cap.
- STRICTLY ORTHOGRAPHIC straight-on top-down 3/4 RPG indoor perspective matching a flat rectangular tile grid.
- CRITICAL: NO isometric angle, NO diagonal tilt, NO 45-degree rotation — all edges MUST be perfectly horizontal and perfectly vertical, strictly parallel to the image borders.
- TRUE LOW-RESOLUTION retro pixel grid: draw strictly as if created on a tiny 24x24 pixel canvas (max 32x32), upscaled cleanly with huge chunky visible square pixel blocks. Limited color palette (8-12 colors max), thick 1-virtual-pixel dark brown outline (#3d2415), NO fine micro-details, NO dense shading, bold readable iconic silhouette.
- Single isolated game asset centered with generous padding, NO text, NO labels, NO drop shadow extending far outside.
- Solid flat bright magenta background (#FF00FF) for easy transparency cutout, sharp nearest-neighbor pixels, no anti-aliasing, no blur, 1:1 square icon.

LIST OF ASSETS:
1. rug_cream.png — flat rectangular cream-beige woven area rug viewed straight down from top-down, subtle inner tan border frame and tiny white fringe tassels along top and bottom straight horizontal edges.
2. rug_crimson.png — flat rectangular crimson-red guild area rug viewed straight down from top-down, simple golden woven border and tiny centered gold crest emblem, short gold fringe tassels on top and bottom straight edges.
3. rug_star.png — flat rectangular deep midnight-blue mystical area rug viewed straight down from top-down, golden border with simple moon-and-stars motif and tiny glowing stardust dots.
4. chair_wood.png — single cozy oak wooden dining chair viewed straight-on from the front slightly above (facing south), horizontal flat backrest slats, square flat wooden seat, straight vertical wooden legs.
5. stool_velvet.png — compact wooden stool with a plush round burgundy-red velvet cushion seat and tiny brass studs, viewed straight-on top-down 3/4.
6. table_oak.png — small round warm oak wooden cafe table with a thick tabletop and sturdy central pedestal base, viewed straight-on top-down 3/4.
7. table_dining.png — wide horizontal rectangular oak wooden dining table viewed strictly straight-on top-down 3/4, flat planked tabletop and straight sturdy legs, all edges strictly horizontal and vertical.
8. bookshelf_small.png — compact upright wooden RPG bookshelf placed flush against a north wall, viewed straight-on from the front slightly above, two shelves packed neatly with colorful books and a small rolled parchment scroll.
9. cabinet_herb.png — rustic wooden apothecary herb cabinet placed flush against a north wall, viewed straight-on from the front slightly above, simple grid of wooden drawers with brass pulls and tiny glass spice jars and green herb bundle on top.
10. chest_home.png — sturdy rectangular oak wooden treasure storage chest placed flush against a north wall, viewed straight-on from the front slightly above, brass corner brackets and brass front clasp lock.
11. plant_potted.png — cute potted indoor small green leafy tree inside a straight-on terracotta clay flower pot with dark soil rim, viewed from the front slightly above.
12. flower_vase.png — cheerful bright golden sunflower bouquet standing inside a glazed cream-and-blue ceramic vase, viewed straight-on top-down 3/4.
13. bonsai_sakura.png — delicate miniature pink cherry blossom sakura bonsai tree in a wide shallow dark teal glazed ceramic rectangular bonsai dish, viewed straight-on from the front slightly above.
14. lamp_brass.png — tall vintage brass standing floor lamp viewed straight-on from the front slightly above, round brass base, slender pole, glowing warm amber glass lampshade.
15. clock_gear.png — antique steampunk wooden pendulum grandfather clock placed flush against a north wall, viewed straight-on from the front slightly above, brass clock face with tiny exposed brass gear and visible pendulum.
16. fireplace.png — cozy red-brick indoor cottage fireplace hearth placed flush against a north wall, viewed straight-on from the front slightly above, warm oak wooden mantel shelf, glowing orange fire inside dark hearth opening.
17. trophy_slime.png — cute shiny polished golden slime monster trophy statue standing on a flat square dark wooden pedestal with tiny brass plaque, viewed straight-on from the front slightly above.
18. globe_star.png — mystical glowing sapphire crystal globe mounted in a golden brass ring stand on a dark wood base, viewed straight-on from the front slightly above.
```

---

### 📦 整包 C：收集物圖示（低解析度統一版，共 6 張 — 選用）

> 我們之前已經生成過 1024×1024 精細版的 6 張收集物；如果你想改用同樣粗顆粒像素風統一視覺，可以貼這段。

```text
Please generate the following 6 separate 1:1 square icon sprites one by one (starting with #1).

GLOBAL RULES FOR ALL IMAGES:
- 16-bit GBA pixel art sprite inspired by The Legend of Zelda: The Minish Cap.
- TRUE LOW-RESOLUTION retro pixel grid: draw strictly as if created on a tiny 24x24 pixel canvas, upscaled cleanly with huge chunky visible square pixel blocks. Limited color palette (8-12 colors max), crisp 1-virtual-pixel dark brown outline (#3d2415), NO fine micro-details, NO dense shading, bold readable silhouette.
- Single isolated game asset centered with generous padding, NO text, NO labels, NO drop shadow extending far outside.
- Solid flat bright magenta background (#FF00FF) for easy transparency cutout, sharp nearest-neighbor pixels, no anti-aliasing, no blur, 1:1 square icon.

LIST OF ASSETS:
1. col_oakWood.png — neat bundle of three cut oak firewood logs tied with hemp twine, visible warm light-brown growth rings.
2. col_linenCloth.png — neatly rolled bolt of cream-beige woven linen cloth tied with a thin golden ribbon.
3. col_copperGear.png — ornate antique brass cogwheel gear with beveled teeth and warm metallic sheen.
4. col_crystalLamp.png — glowing translucent sky-blue hexagonal magic crystal filament core with simple golden cap and base.
5. col_jadeTile.png — polished square emerald-jade glazed decorative ceramic floor tile with simple carved lotus corner pattern, strictly flat straight-on square edges.
6. col_starRelic.png — ancient golden star-shaped relic medallion inlaid with glowing sapphire gem and faint pixel sparkle halo.
```

---

## 四、單張快速複製區（想重畫特定一張時用）

### 主角的小床 `home_bed.png`
```text
16-bit GBA pixel art sprite inspired by The Legend of Zelda: The Minish Cap, STRICTLY ORTHOGRAPHIC straight-on top-down 3/4 RPG indoor perspective matching a flat rectangular tile grid. CRITICAL: NO isometric angle, NO diagonal tilt, NO 45-degree rotation — all edges MUST be perfectly horizontal and vertical parallel to image borders. TRUE LOW-RESOLUTION retro pixel grid drawn strictly on a tiny 40x24 pixel canvas upscaled cleanly with huge chunky visible square pixel blocks, limited color palette (8-12 colors max), crisp dark brown outline (#3d2415), NO fine micro-details, NO dense shading, single isolated game asset centered with generous padding, NO text, NO labels, solid flat bright magenta background (#FF00FF), sharp nearest-neighbor pixels, no anti-aliasing, no blur. Wide horizontal 1.6:1 aspect ratio. Object: a cozy single wooden fantasy RPG bed laid out HORIZONTALLY SIDEWAYS fitting a 2x1 tile footprint: dark warm wooden headboard and puffy cream-white pillow on the LEFT side, neat folded light cream-blue sheet cuff vertically down the middle-left, sky-blue quilted blanket covering the RIGHT two-thirds, sturdy wooden footboard on the right edge, slight front-facing thickness visible along the straight bottom horizontal edge and straight top headboard rail.
```

### 廚房灶台 `home_kitchen_stove.png`
```text
16-bit GBA pixel art sprite inspired by The Legend of Zelda: The Minish Cap, STRICTLY ORTHOGRAPHIC straight-on top-down 3/4 RPG indoor perspective matching a flat rectangular tile grid. CRITICAL: NO isometric angle, NO diagonal tilt, NO 45-degree rotation, NO perspective convergence — left and right outer edges MUST be strictly vertical, top and bottom edges strictly horizontal. TRUE LOW-RESOLUTION retro pixel grid drawn strictly on a tiny 40x20 pixel canvas upscaled cleanly with huge chunky visible square pixel blocks, limited color palette (8-12 colors max), crisp dark brown outline (#3d2415), NO fine micro-details, NO dense shading, single isolated game asset centered with generous padding, NO text, NO labels, solid flat bright magenta background (#FF00FF), sharp nearest-neighbor pixels, no anti-aliasing, no blur. Wide horizontal 2:1 aspect ratio. Object: a wide horizontal compact rustic warm-grey stone kitchen cooking stove counter fitting a 2x1 tile footprint, viewed straight-on from the front slightly above: solid brickwork front with simple brass corner trim, recessed dark firebox with glowing orange embers/flames and small iron door latch on the LEFT half, simmering dark slate-blue iron soup pot with crisp opaque pure-white pixel steam puffs rising above on the RIGHT half, completely flat horizontal countertop.
```

### 主角的小屋 `house_exterior.png`（如需低解析度統一版）
```text
16-bit GBA pixel art sprite inspired by The Legend of Zelda: The Minish Cap, STRICTLY ORTHOGRAPHIC front-facing exterior view, zero diagonal tilt. TRUE LOW-RESOLUTION retro pixel grid drawn strictly on a tiny 64x64 pixel canvas upscaled cleanly with chunky visible square pixel blocks, limited color palette, crisp dark brown outline (#3d2415), single isolated game asset centered with generous padding, NO text, NO labels, solid flat bright magenta background (#FF00FF), sharp nearest-neighbor pixels, no anti-aliasing, no blur, 1:1 square icon. Object: a charming small fantasy cottage house exterior facing front, terracotta shingle gabled roof, brick chimney with tiny opaque white puff of smoke, cream timber-framed walls, two glowing warm windows with colorful flower boxes, arched oak door and tiny red mailbox beside it.
```
