/**
 * Google Apps Script（GAS）免費多人即時同步後端
 * 搭配 Google 試算表使用，免付費、免伺服器，可供 GitHub Pages 與 Google Sites 跨網域（CORS）存取。
 *
 * 部署步驟（約 3 分鐘）：
 * 1. 新建一個空白 Google 試算表，點選上方選單「擴充功能」→「Apps Script」。
 * 2. 將本檔全部程式碼複製貼上取代原本的 Code.gs，按 Ctrl+S 存檔。
 * 3. 點選右上角「部署」→「新增部署作業」→ 類型選「網頁應用程式」。
 * 4. 執行身分選「我」，誰可以存取選「所有人」，點「部署」並授權。
 * 5. 複製產出的「網頁應用程式網址（結尾為 /exec）」，貼到互動網頁右上角「講師連線設定」即可！
 */

var SHEET_NAME = "Interactions";

function getOrCreateSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(["id", "roomId", "activity", "author", "payloadJson", "createdAt"]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// 讀取該場次所有互動資料：GET ?roomId=xxx（含 5 秒記憶體快取，防 150 人併發打爆試算表）
function doGet(e) {
  try {
    var roomId = (e && e.parameter && e.parameter.roomId) ? String(e.parameter.roomId) : "default";
    var cache = CacheService.getScriptCache();
    var cacheKey = "room_items_" + roomId;
    var cached = cache.get(cacheKey);
    if (cached) {
      return ContentService
        .createTextOutput(cached)
        .setMimeType(ContentService.MimeType.JSON);
    }

    var sheet = getOrCreateSheet_();
    var values = sheet.getDataRange().getValues();
    var items = [];
    for (var i = 1; i < values.length; i++) {
      var row = values[i];
      if (String(row[1]) === roomId) {
        var payload = {};
        try { payload = JSON.parse(row[4]); } catch (err) {}
        items.push({
          id: String(row[0]),
          roomId: String(row[1]),
          activity: String(row[2]),
          author: String(row[3]),
          payload: payload,
          createdAt: Number(row[5]) || Date.now()
        });
      }
    }
    var outStr = JSON.stringify({ ok: true, items: items, serverTime: Date.now() });
    try { cache.put(cacheKey, outStr, 5); } catch (ce) {}
    return ContentService
      .createTextOutput(outStr)
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

// 寫入一筆互動或按讚／同儕回饋：POST text/plain JSON（避免 CORS preflight）
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var body = JSON.parse(e.postData.contents);
    var sheet = getOrCreateSheet_();
    var action = body.action || "add";

    if (action === "clear" && body.roomId) {
      // 講師清空指定場次資料（選用）
      var data = sheet.getDataRange().getValues();
      for (var r = data.length - 1; r >= 1; r--) {
        if (String(data[r][1]) === String(body.roomId)) {
          sheet.deleteRow(r + 1);
        }
      }
      try { CacheService.getScriptCache().remove("room_items_" + String(body.roomId)); } catch (ce) {}
      return jsonResponse_({ ok: true, cleared: true });
    }

    var id = body.id || ("id_" + Date.now() + "_" + Math.floor(Math.random() * 10000));
    var roomId = String(body.roomId || "default");
    var activity = String(body.activity || "");
    var author = String(body.author || "匿名老師").slice(0, 24);
    var payloadJson = JSON.stringify(body.payload || {});
    var createdAt = Number(body.createdAt) || Date.now();

    sheet.appendRow([id, roomId, activity, author, payloadJson, createdAt]);
    try { CacheService.getScriptCache().remove("room_items_" + roomId); } catch (ce) {}
    return jsonResponse_({ ok: true, id: id });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
