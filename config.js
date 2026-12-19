/**
 * 研習線上互動網頁設定檔（講師可修改此檔，或於網頁右上角「講師連線設定」即時設定）
 *
 * 支援三種模式：
 * 1. mode: "demo"     -> 單機展示／測試模式（使用瀏覽器 localStorage，附預載國中教師示範案例）
 * 2. mode: "gas"      -> Google Apps Script 免費即時多人同步模式（部署 web/gas_backend/Code.gs 取得網址）
 * 3. mode: "firebase" -> Firebase Realtime Database 即時多人同步模式（填入 https://xxx.firebaseio.com）
 *
 * 亦支援網址參數自動覆寫，方便講師直接分享含同步參數的連結給參加老師：
 * 例如：https://yourname.github.io/ai-ethics/?mode=gas&endpoint=https://script.google.com/macros/s/XXX/exec
 */
window.WORKSHOP_CONFIG = {
  mode: "gas",                  // "demo" | "gas" | "firebase"
  endpoint: "https://script.google.com/macros/s/AKfycbzA-IN2ISeioDvx_mYHqk23aBvZZsjuClm96bMuXYA1nhEj5CcDnfaazssmq1KeOjz-GA/exec",
  roomId: "ai-ethics-20261220", // 研習場次代碼（可區分不同梯次）
  pollIntervalMs: 18000,        // 學員端自動更新間隔（18 秒，防 150 人併發打爆 GAS 額度）
  presenterPollIntervalMs: 6000 // 講師「投影牆模式」自動更新間隔（6 秒）
};
