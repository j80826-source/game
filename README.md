# 異世界自然科冒險 RPG — GitHub Pages 模組化版本

本專案已將原單檔 HTML 拆分為「程式碼模組（`js/`）」、「獨立圖檔素材（`assets/`）」與「外掛 JSON 題庫（`data/questions/`）」，可直接部署於 GitHub Pages 並嵌入 Google Sites。

## 一、快速部署到 GitHub Pages

1. 在 GitHub 建立一個新的公開 Repository（例如 `isekai-science-rpg`）。
2. 將解壓縮後資料夾內的 **全部檔案與子資料夾**（`index.html`、`assets/`、`data/`、`js/`、`README.md`）上傳到 Repository 根目錄。
3. 前往 Repository 的 **Settings → Pages**：
   - Source 選擇 **Deploy from a branch**
   - Branch 選擇 `main`，資料夾選擇 `/ (root)`，點擊 **Save**。
4. 等待約 1–2 分鐘取得 GitHub Pages 網址後，開啟測試（建議按 `F12` 檢查 Console 與 Network 無 404 錯誤），即可透過 Google Sites 的「嵌入 → 透過網址」使用。

## 二、如何新增或修改題庫（免改程式碼）

- 所有單元題庫位於 `data/questions/`，每個單元為獨立的 `.json` 檔（共 8 個單元、292 題）。
- **修改題目**：直接編輯對應的 `.json` 檔案即可（例如 `data/questions/8-1.json`）。
- **新增單元**：
  1. 在 `data/questions/` 新增一支 `.json` 檔（格式參照既有檔案：`{ "code": "代碼", "label": "顯示名稱", "qs": [...] }`）。
  2. 在 `data/questions/index.json` 的 `units` 陣列中補上該單元的 `code`、`label` 與 `file` 路徑。
- 備註：若在個人電腦本機測試外掛 JSON，請使用 VS Code 的 **Live Server** 開啟；若直接雙擊 `index.html`，遊戲會自動退回內建題庫正常執行。

## 三、如何替換美術圖檔（免改程式碼）

- 所有角色、裝備、怪物、Boss、商店老闆娘與大地圖皆已解碼為標準 PNG／JPG，存放於 `assets/`。
- 如需更新圖片，**直接以相同檔名覆蓋 `assets/` 內對應的檔案**即可（注意 GitHub Pages 區分檔名大小寫）。
- 所有路徑對照表集中管理於 `js/01_assets_manifest.js`。
