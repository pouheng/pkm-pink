# Battle Lab（對戰實驗室）

給開發者與 AI agent 用的戰鬥測試介面：在同一個可重複的環境裡跑戰鬥、看完整日誌、重播同一場。

## 為什麼環境和卡片一致

實驗室沒有重寫戰鬥，而是把**卡片實際載入的那一份** `apps/battle-sim/index.html` 放進 iframe：

| 項目 | 卡片 | 實驗室 |
|---|---|---|
| 戰鬥入口 | `index.html` → `src/main.js` | 同一個 `index.html` |
| 資料注入 | `postMessage({type:'pkm-battle-data'})`（`ST/STver.html`） | 同一個訊息契約 |
| 開戰 | `window.initGame()` | 同一個函式 |
| 出招 / 換人 / 逃跑 / 投球 | `handleAttack` / `performSwitch` / `tryRun` / `tryCatch` | 同一組函式 |

所以模組載入順序、全域變數、傷害公式、AI、狀態機都是同一份程式。實驗室只負責「送資料、按按鈕、讀狀態」。

## 怎麼開

```bash
cd apps/battle-sim
npm run dev
# Vite 會印出網址，開 <網址>/lab/
```

或任何靜態伺服器（例如在 repo 根目錄 `python -m http.server`）：

```
http://127.0.0.1:8000/apps/battle-sim/lab/index.html
```

## 介面

- **亂數種子**：同一組「場景 + 種子 + 動作」會得到同一場戰鬥。
- **跳過資源預載**：預設開啟，只略過圖片與音效下載（不影響判定）。
  要與卡片完全相同的載入流程時取消勾選。
- **場景**：內建幾組（基本、換人、天氣、狀態、機制、幻象）。
- **載入內建回歸場景**：直接抓 `data-loader.js` 裡的預設戰鬥資料。
- **我方行動 / 隊伍**：點招式出招、點寶可夢換人；倒下時會要求換人。
- **腳本**：貼動作陣列批次執行，可勾「倒下自動換人」。
- **匯出重播**：輸出 `{seed, scenario, actions}`，可重現整個過程。

## 給程式 / AI agent 的 API

頁面裡的 `window.PKMLab`：

```js
await PKMLab.boot(PKMLab.scenarios.sandbox.data, { seed: 1234 });
await PKMLab.act({ type: 'move', name: 'Thunderbolt' });
await PKMLab.act({ type: 'switch', index: 1 });        // 強制換人 / 主動換人
await PKMLab.act({ type: 'run' });
await PKMLab.act({ type: 'catch', ball: 2 });
await PKMLab.act({ type: 'wait', ms: 500 });

PKMLab.snapshot();       // 完整狀態（雙方隊伍、HP、能力、天氣、場地、結果）
PKMLab.logs();           // 從開場到現在的文字日誌
PKMLab.drainLogs();      // 只拿上次之後的新日誌
await PKMLab.run([...], { autoSwitch: true });
PKMLab.exportRun();      // {seed, scenario, actions}
PKMLab.evaluate('window.battle.weather');   // 同源除錯用，回傳值需可序列化
```

### 動作格式

```js
{ type: 'move', index: 0 }             // 也可以 { move: 0 }
{ type: 'move', name: 'Thunderbolt' }  // 也可以直接傳 'Thunderbolt'
{ type: 'move', index: 0, arm: true }  // 先按機制鈕（Mega/Dynamax/Tera 依寶可夢設定）
{ type: 'move', index: 0, useZ: true } // Z 招式
{ type: 'move', index: 0, style: 'agile' } // 剛猛 / 迅疾
{ type: 'switch', index: 1 }           // 或 { switch: 1 }
{ type: 'run' }
{ type: 'catch', ball: 255 }
{ type: 'wait', ms: 500 }
```

### 回傳值

```js
{
  ok, status,            // status: ready | awaiting-input | ended | timeout
  phase,                 // battle | force_switch | pivot_switch | revival_choice | ended
  choices,               // 需要換人時可選的隊伍索引
  state,                 // 同 snapshot()
  logs                   // 這次動作產生的日誌
}
```

回合會在兩種情況停下來等玩家：`force_switch`（我方倒下）與 `pivot_switch`（急速折返等）。
這時 `status` 是 `awaiting-input`，要用 `{type:'switch', index}` 選擇，原本的回合才會繼續跑完。

## 目前限制

- 只有單打；雙打等格式做進去時，這裡會一起受惠（同一份引擎）。
- 道具／球目前走 UI 既有功能，還沒有「背包 → 裝備 → 戰鬥消耗 → 寫回 MVU」那條線。
- `evaluate` 是除錯後門（同源），不要放進正式卡片流程。

## 建議的除錯流程

1. 用「內建回歸場景」或某個預設場景，固定種子重現問題。
2. 需要特定局面時，用 `PKMLab.evaluate(...)` 直接改 `window.battle`（例如 HP、天氣、能力等級）。
3. 問題重現後按「匯出重播」，把 `{seed, scenario, actions}` 貼到 issue 或測試裡。
