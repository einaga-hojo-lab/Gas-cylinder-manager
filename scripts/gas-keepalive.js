/**
 * Google Apps Script用 Supabase Keep-Alive スクリプト
 *
 * 設定手順:
 * 1. https://script.google.com/ にアクセス
 * 2. 新しいプロジェクトを作成
 * 3. このコードをコピー＆ペースト
 * 4. APP_URLを実際のVercelアプリのURLに変更
 * 5. 保存後、トリガーを設定（6時間ごと実行）
 */

// Declare the variables before using them
var UrlFetchApp = UrlFetchApp
var SpreadsheetApp = SpreadsheetApp
var ScriptApp = ScriptApp

// 設定: 実際のアプリのURLに変更してください
const APP_URL = "https://v0-japanese-web-app-three.vercel.app"

/**
 * Keep-Alive APIを呼び出してSupabaseの休止を防ぐ
 */
function keepSupabaseAlive() {
  const startTime = new Date()
  console.log(`Keep-alive started at: ${startTime.toISOString()}`)

  try {
    // Keep-alive APIエンドポイントを呼び出し
    const response = UrlFetchApp.fetch(`${APP_URL}/api/keepalive`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "GAS-KeepAlive/1.0",
      },
      muteHttpExceptions: true, // エラーレスポンスも取得
    })

    const statusCode = response.getResponseCode()
    const responseText = response.getContentText()

    console.log(`Response status: ${statusCode}`)
    console.log(`Response body: ${responseText}`)

    if (statusCode === 200) {
      const result = JSON.parse(responseText)
      console.log(`✅ Keep-alive successful: ${result.message}`)

      // 成功をスプレッドシートに記録（オプション）
      logToSpreadsheet("SUCCESS", result.message, startTime)
    } else {
      console.error(`❌ Keep-alive failed with status ${statusCode}: ${responseText}`)

      // 失敗をスプレッドシートに記録（オプション）
      logToSpreadsheet("ERROR", `HTTP ${statusCode}: ${responseText}`, startTime)
    }
  } catch (error) {
    console.error(`❌ Keep-alive error: ${error.toString()}`)

    // エラーをスプレッドシートに記録（オプション）
    logToSpreadsheet("ERROR", error.toString(), startTime)
  }

  const endTime = new Date()
  const duration = endTime.getTime() - startTime.getTime()
  console.log(`Keep-alive completed in ${duration}ms`)
}

/**
 * 実行結果をスプレッドシートに記録（オプション機能）
 * スプレッドシートIDを設定すると、実行履歴を記録できます
 */
function logToSpreadsheet(status, message, timestamp) {
  // スプレッドシートIDを設定する場合はコメントアウトを外してください
  // const SPREADSHEET_ID = 'YOUR_SPREADSHEET_ID_HERE';

  const SPREADSHEET_ID = null // 無効化

  if (!SPREADSHEET_ID) {
    return // スプレッドシート記録は無効
  }

  try {
    const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getActiveSheet()

    // ヘッダーが無い場合は追加
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(["Timestamp", "Status", "Message"])
    }

    // 実行結果を記録
    sheet.appendRow([timestamp.toISOString(), status, message])

    console.log(`📊 Logged to spreadsheet: ${status}`)
  } catch (error) {
    console.error(`Failed to log to spreadsheet: ${error.toString()}`)
  }
}

/**
 * 手動テスト用関数
 * GASエディタから直接実行してテストできます
 */
function testKeepAlive() {
  console.log("🧪 Manual test started")
  keepSupabaseAlive()
  console.log("🧪 Manual test completed")
}

/**
 * トリガー設定用関数
 * 初回実行時に自動でトリガーを設定します
 */
function setupTriggers() {
  // 既存のトリガーを削除
  const triggers = ScriptApp.getProjectTriggers()
  triggers.forEach((trigger) => {
    if (trigger.getHandlerFunction() === "keepSupabaseAlive") {
      ScriptApp.deleteTrigger(trigger)
    }
  })

  // 6時間ごとのトリガーを作成
  ScriptApp.newTrigger("keepSupabaseAlive").timeBased().everyHours(6).create()

  console.log("✅ Trigger set up: keepSupabaseAlive will run every 6 hours")

  // 初回実行
  keepSupabaseAlive()
}

/**
 * トリガー削除用関数
 */
function removeTriggers() {
  const triggers = ScriptApp.getProjectTriggers()
  triggers.forEach((trigger) => {
    if (trigger.getHandlerFunction() === "keepSupabaseAlive") {
      ScriptApp.deleteTrigger(trigger)
    }
  })

  console.log("🗑️ All keepSupabaseAlive triggers removed")
}
