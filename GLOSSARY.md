# PKM Pink

SillyTavern 角色卡（Pokemon Pink）的插件與前端：st-bridge 在酒館內載入 pack，MVU 保存 `stat_data.pkm`，Dashboard、Battle、Creative 三個前端在 iframe 中讀寫同一份狀態。

## Language

**State**:
酒館樓層中的正規化 PKM 狀態（`stat_data.pkm`），是隊伍、盒子、世界與關係的唯一真實來源。
_Avoid_: data, db, dashboard data

**Dashboard view**:
State 投影成舊版 Dashboard 形狀後的唯讀視圖；Dashboard 只讀這份視圖。
_Avoid_: state, snapshot

**Pack**:
`manifest.json` 中的一個載入單位，列出 st-bridge 依序載入的腳本。
_Avoid_: creative pack, bundle, plugin

**Creative overrides**:
瀏覽器本地的物種、招式與暱稱覆寫，只在 Battle 中生效，不寫入 State，也不跨裝置同步。
_Avoid_: creative data, custom pack, loadout

**Creative pack**:
Creative overrides 的 JSON 匯出／匯入檔。
_Avoid_: pack, save file

**Creative media**:
自訂物種的精靈圖、背面圖、靜態圖標與叫聲；未提供時回退到官方素材。
_Avoid_: assets, sprites

**Floor**:
酒館聊天中的一則訊息，以 `message_id` 識別。
_Avoid_: message, turn

**Action**:
送往 host 的具名狀態變更請求（例如 `party.updatePokemon`），由 actions-api 執行並以 state replay 寫回 State。
_Avoid_: command, request, mutation

**Bridge**:
st-bridge 的載入器與 host 端；負責 pack 載入、postMessage 與酒館 API 存取。
_Avoid_: plugin, adapter

**Battle**:
以 iframe 載入的戰鬥模擬器；讀取 `<PKM_FRONTEND>` 的戰鬥資料，結束後把戰報寫回酒館輸入欄。
_Avoid_: battle engine, simulator

**Dashboard**:
以 iframe 載入的面板，顯示與編輯 State；分為 main 與 universal 兩個 product。
_Avoid_: UI, panel

**Creative panel**:
編輯 Creative overrides 的面板，可從 Dashboard 或獨立頁開啟。
_Avoid_: creative UI, editor
