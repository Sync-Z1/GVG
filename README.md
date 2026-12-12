# 塵煙似夢 — 逆水寒幫戰管理系統

純靜態網站，放在 GitHub Pages。資料存在 Supabase（免費方案就夠用），幹部們登入後看到的是同一份。

`config.js` 還沒填的時候是**試用模式**：不用登入，資料只存在你自己這個瀏覽器，換電腦就看不到。

## 頁面

排表、場次結算、陣容、名冊、戰報。月結算、抽獎、快速抽獎、規則已經拿掉。幫會名稱改到「名冊」頁最上面設定。

戰報直接上傳遊戲匯出的戰後 CSV（檔名像 `20261210_223854_仗劍_橫戈.csv`），可以一次選多個。

## 接上 Supabase（約 5 分鐘）

1. 到 [supabase.com](https://supabase.com) 註冊，按 **New project** 開一個專案（地區選 Tokyo 或 Singapore 比較快）。
2. 左邊 **SQL Editor** → 把 `supabase.sql` 整段貼上 → **Run**。
3. **Authentication → Sign In / Providers**：把 **Allow new users to sign up** 關掉（不然別人可以自己註冊進來）。
4. **Authentication → Users → Add user → Create new user**：
   - Email 隨便取一個，例如 `guild@chenyan.tw`（不用是真的信箱）
   - Password 就是幹部們要輸入的**幫會共用密碼**
   - 勾 **Auto Confirm User**
5. **Project Settings → API**（或 Data API）抄下 **Project URL** 和 **anon public** key。
6. 打開 `config.js` 填上：

   ```js
   window.NSH_CONFIG = {
     supabaseUrl: "https://xxxx.supabase.co",
     supabaseKey: "eyJhbGciOi...（anon public key）",
     loginEmail: "guild@chenyan.tw",
   };
   ```

   anon key 本來就是公開用的，放在網頁裡沒關係。資料由第 2 步的權限規則保護，沒有密碼讀不到。

存檔、推上 GitHub，等一分鐘 Pages 更新就好了。

## 改密碼

Supabase → Authentication → Users → 點那個帳號 → 重設密碼。

## 備份

Supabase → Table Editor → `docs` → 右上 **Export to CSV**。

## 檔案

| 檔案 | 內容 |
|---|---|
| `index.html`、`static/app.js` | 原本的前端（只拿掉四個頁面、改成相對路徑） |
| `static/backend.js` | 原本伺服器做的事，改在瀏覽器裡做；存 Supabase 或本機 |
| `static/theme.css` | 新外觀 |
| `static/style.css` | 原本的樣式（深藍色系換成暖炭色系） |
| `config.js` | Supabase 設定 |
| `supabase.sql` | 資料表與權限 |
