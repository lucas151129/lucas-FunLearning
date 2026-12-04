# 金幣禮堂 · Coin Hall

一個沒有任務、沒有終點的小遊戲：在萬鈞伯裘書院禮堂裡按一下，存款 +1，金幣爆出來。適合減壓，不適合追求生產力。

## 開啟

直接雙擊 `index.html`。純 HTML／CSS／JavaScript，沒有 build、沒有外部連線；背景圖和程式都在本資料夾。

## 玩法

- 進場畫面只有金幣 icon 和「搞錢！」，按下去開始。
- 遊戲畫面只有一個大金幣按鈕；存款數字直接顯示在金幣上，沒有其他文字。
- 按金幣，存款 +1，金幣爆出。
- 每次按鈕有 10% 機會觸發金幣雨；金幣雨是視覺效果，當次仍然只 +1。
- 存款存在 `localStorage`（`coin-hall-balance-v1`），關掉再開仍在。

## 檔案

```
coin-hall/
├─ index.html
├─ style.css
├─ game.js
├─ preview.png
└─ assets/
   ├─ hall-landscape.jpg   桌面橫向背景
   └─ hall-portrait.jpg    手機直向背景
```

背景是為這個遊戲生成的插畫，禮堂參考萬鈞伯裘書院與「虛擬校園 STEAM 成果展」的場景；圖中學生是原創、非真實學生。

## 驗證

已用 Chrome DevTools Protocol 量度：

- 桌面 1440×900：`scrollWidth = clientWidth = 1440`
- 手機 390×844：`scrollWidth = clientWidth = 390`
- 手機橫向 844×390：`scrollWidth = clientWidth = 844`
- 重新載入後存款保留。
