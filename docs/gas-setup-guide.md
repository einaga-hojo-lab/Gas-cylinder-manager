# Google Apps Script Keep-Alive 設定ガイド

## 概要
Google Apps Script (GAS) を使用して、Supabaseデータベースの休止を防ぐ自動実行スクリプトを設定します。

## 設定手順

### 1. Google Apps Scriptプロジェクトの作成

1. **Google Apps Script**にアクセス
   - https://script.google.com/ を開く
   - Googleアカウントでログイン

2. **新しいプロジェクトを作成**
   - 「新しいプロジェクト」をクリック
   - プロジェクト名を「Supabase Keep-Alive」に変更

### 2. スクリプトの設定

1. **コードをコピー**
   - `scripts/gas-keepalive.js` の内容をすべてコピー
   - GASエディタの `Code.gs` に貼り付け

2. **URL設定**
   \`\`\`javascript
   const APP_URL = 'https://your-app-domain.vercel.app';
   \`\`\`
   - `your-app-domain` を実際のVercelアプリのドメインに変更

3. **保存**
   - Ctrl+S または「保存」ボタンで保存

### 3. 初回テスト実行

1. **関数選択**
   - 関数選択ドロップダウンから `testKeepAlive` を選択

2. **実行**
   - 「実行」ボタンをクリック
   - 初回実行時は権限の承認が必要

3. **権限承認**
   - 「権限を確認」をクリック
   - Googleアカウントを選択
   - 「詳細」→「Supabase Keep-Alive（安全ではないページ）に移動」
   - 「許可」をクリック

4. **実行結果確認**
   - 実行ログで成功メッセージを確認

### 4. 自動実行トリガーの設定

1. **トリガー設定関数を実行**
   - 関数選択から `setupTriggers` を選択
   - 「実行」ボタンをクリック

2. **トリガー確認**
   - 左メニューの「トリガー」をクリック
   - `keepSupabaseAlive` が6時間ごとに設定されていることを確認

### 5. 実行履歴の確認（オプション）

スプレッドシートに実行履歴を記録したい場合：

1. **新しいスプレッドシートを作成**
   - Google Sheetsで新しいスプレッドシートを作成
   - URLからスプレッドシートIDをコピー
   - 例: `https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit`

2. **スクリプトにIDを設定**
   \`\`\`javascript
   const SPREADSHEET_ID = 'YOUR_SPREADSHEET_ID_HERE';
   \`\`\`

3. **再実行**
   - `setupTriggers` を再実行
   - スプレッドシートに実行履歴が記録されることを確認

## トラブルシューティング

### エラー: "Exception: Request failed for https://..."

**原因**: アプリのURLが間違っているか、アプリがダウンしている
**解決**: 
- APP_URLが正しいか確認
- ブラウザでアプリにアクセスできるか確認

### エラー: "ReferenceError: UrlFetchApp is not defined"

**原因**: Google Apps Scriptの環境で実行されていない
**解決**: script.google.com で実行していることを確認

### トリガーが動作しない

**原因**: トリガーの設定に問題がある
**解決**: 
1. 「トリガー」メニューで設定を確認
2. `removeTriggers` → `setupTriggers` の順で再設定

## メンテナンス

### トリガーの停止
\`\`\`javascript
// 関数選択で removeTriggers を実行
\`\`\`

### 手動実行
\`\`\`javascript
// 関数選択で testKeepAlive を実行
\`\`\`

### 実行頻度の変更
\`\`\`javascript
// setupTriggers 関数内で変更
.everyHours(4)  // 4時間ごと
.everyHours(12) // 12時間ごと
\`\`\`

## 注意事項

- GASの無料枠: 1日あたり6分の実行時間制限
- Keep-aliveは数秒で完了するため、制限に達することはほぼありません
- トリガーは最大20個まで設定可能
- 90日間実行されないトリガーは自動削除されます
