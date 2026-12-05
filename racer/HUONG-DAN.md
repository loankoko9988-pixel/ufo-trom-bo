# 🏎️ Voxel Racer — Game đua xe tự động "Ads to Earn" trên Telegram

Telegram Mini App kiểu idle: xe 3D voxel tự đua vô tận và tự kiếm xu. Người chơi xem quảng cáo thưởng (AdsGram) để buff xe, nâng cấp và nhận kim cương (rút ra TON).

## Tính năng (kiểu idle như game UFO)
- **Một màn hình duy nhất.** Xe tự đua **vô tận**, không có vạch đích hay nút "đua". Người chơi chỉ cần mở game và xem.
- **Kiếm xu tự động:** mỗi vòng nhận xu (`10 + 0,8 × tổng cấp`, nhân thêm % skin, thưởng giải và buff x2), mỗi lần vượt xe thêm 2 xu. Xe AI luôn chậm hơn một chút và được đưa lên phía trước liên tục, nên lúc nào cũng có xe để vượt.
- **Buff bằng quảng cáo** (4 nút tròn bên phải): Tốc độ x1.25, Xu x2, Bám đường +30%, Nitro vô hạn. Mỗi lần xem quảng cáo được 10 phút (Nitro vô hạn 5 phút), cộng dồn tối đa 60 phút. Vòng sáng quanh nút cho biết thời gian buff còn lại.
- **Kim cương (rút ra TON)** — ví ở góc trên. Kim cương hiển thị đã nhân 10. Tỉ giá được server tự tính để chia 65/35 (xem mục Ăn chia), rút tối thiểu 10.000 kim cương (`MIN_WITHDRAW_GEMS`). Có 3 nguồn:
  1. **Rương kim cương:** mỗi vòng rơi một rương trên đường (xe chạy qua là nhặt), kể cả khi tắt game. Rương cộng dồn **không giới hạn** (người mới có sẵn 3), mở lúc nào cũng được, mỗi rương cần xem 1 quảng cáo. Nút "MỞ RƯƠNG" lớn nằm giữa đồng hồ tốc độ và nút NITRO, có hiệu ứng lắc, phát sáng và số rương; thanh nhỏ bên dưới là tiến độ tới rương tiếp theo.
  2. **Xe mạnh thì rương giá trị hơn:** mỗi rương cho `10 × (1 + 10% × số giải + ½ × % thưởng skin)` kim cương, từ 10 (người mới) đến 25 (giải Thần tốc + Hoàng Kim).
  3. **BXH tuần:** xếp hạng theo số vòng trong tuần. Top 100 chia quỹ bằng 10% doanh thu quảng cáo thưởng của tuần (hoặc quỹ cố định nếu đặt `WEEKLY_POOL_GEMS`): hạng 1 nhận 20%, hạng 2 nhận 12%, hạng 3 nhận 8%, hạng 4–10 mỗi người 3%, hạng 11–50 mỗi người 0,7%, hạng 51–100 mỗi người 0,22%. Server tự trả thưởng lúc 0h thứ Hai (giờ VN) và nhắn cho người thắng. Nếu ít hơn 100 người chơi thì phần quỹ của các hạng trống không bị chi.
  4. **Kim cương rơi trên đường:** các quảng cáo không cho kim cương (buff, +1 cấp, +xu, rương xu, x2 xu…) coi như phần lời của chủ game. Mỗi quảng cáo loại này trích **25% doanh thu của nó** (server quy ra kim cương theo tỉ giá, khoảng 3 viên) vào "quỹ rơi" của chính người xem. Mỗi vòng rơi ngẫu nhiên 1–2 viên (mỗi viên 1 💎) ở vị trí bất kỳ trên đường. Người chơi **chạm hoặc kéo trái/phải trên màn hình** để lái xe chạy qua và nhặt; viên nào bị bỏ lỡ thì mất. Server chỉ cộng tối đa đúng số viên đã rơi. Khoản này lấy từ phần 35% của chủ game, không làm thay đổi tỉ giá rương. Lệnh `/rate` có hiện số kim cương rơi đã được nhặt.
  - Ngoài ra người mời nhận thêm 10% kim cương bạn bè mở rương.
- Xe **luôn chạy**, kể cả khi đang mở popup; chỉ tạm dừng trong lúc phát quảng cáo.
- **Cột trái:** vòng quay, rương quảng cáo mỗi giờ, điểm danh 7 ngày (x2 bằng quảng cáo), kiếm xu (quảng cáo +80 xu, tua nhanh AFK, tham gia kênh), skin xe, mời bạn.
- **Skin xe mua bằng xu**: 14 mẫu chia 6 độ hiếm (Thường → Tối thượng), giá từ 0 đến 200 triệu xu, cộng thêm 3–100% xu mỗi vòng. Từ Bóng Đêm trở lên xe có đèn gầm phát sáng. Các siêu xe Rồng Vàng, Kim Cương, Cầu Vồng, Hoàng Kim (có vương miện) là mục tiêu dài hạn. Bấm skin để xem trước trên xe 3D.
- **Nâng cấp vô hạn**: mỗi cấp tăng chỉ số một chút (giảm dần) và +0,8 xu/vòng, giá tăng 16% mỗi cấp. Thanh tiến độ chia bậc 10 cấp; đầy một bậc thì thanh đổi màu (vàng → xanh lá → xanh dương → đỏ → tím → …) và hiện huy hiệu ★. Thiếu xu thì xem quảng cáo để +1 cấp miễn phí (5 lần/mục/ngày). Phụ kiện xe mở ở Lv 10/25/30/50.
- **Lên giải (prestige):** khi tổng cấp nâng cấp đạt 110 (+15 mỗi giải), có thể lên giải (Tân binh → Đồng → … → Thần tốc, 10 lần). Nâng cấp và xu đặt lại về 0, skin được giữ, đổi lại +40% xu vĩnh viễn mỗi giải.
- **Nhịp tiến độ (mô phỏng người treo máy, có dùng buff):** lên giải đầu tiên sau khoảng 26 giờ, giải 5 sau khoảng 174 giờ, skin Thiên Hà sau khoảng 420 giờ, Hoàng Kim sau khoảng 1.560 giờ.
- **Tắt game xe vẫn chạy như bình thường**, không giới hạn số giờ. Server ước tính số vòng theo tốc độ xe (tốc độ trung bình ≈ 60% tốc độ tối đa, xe mới khoảng 46 giây/vòng). Các vòng này được cộng đủ: xu (không tính buff), vòng BXH tuần và rương. Khi mở lại game có popup nhận, kèm nút x2 xu bằng quảng cáo. Nếu app bị ẩn hơn 2 phút, phần này cũng tự cộng ở vòng kế tiếp.
- **Quảng cáo xen kẽ** (không thưởng) sau mỗi 10 vòng (khoảng 5–8 phút), có thể tắt bằng `INTERSTITIAL_EVERY_LAPS: 0`.
- **Không giới hạn số quảng cáo mỗi ngày** (`AD_DAILY_CAP: 0`). Hai quảng cáo phải cách nhau ít nhất 8 giây. Vài tính năng vẫn có giới hạn riêng: +1 cấp miễn phí 5 lần/mục/ngày, vòng quay 5 lượt quảng cáo/ngày, quảng cáo +80 xu chờ 30 giây, tua nhanh AFK chờ 10 phút. Server chặn gửi vòng nhanh hơn 12 giây và tối đa 15 lần vượt được tính mỗi vòng.

## Cấu trúc
```
web/            Mini App (tĩnh)
  index.html    Giao diện (cấu hình lấy từ server/.env qua /config.js)
  game.js       Engine đua 3D (Three.js)
  app.js        UI, kết nối server, quảng cáo
  economy.js    Luật kinh tế (dùng chung client & server)
worker/         Máy chủ Cloudflare Worker (src/ = mã nguồn, worker.js = file đã gộp để dán vào Cloudflare)
server/         Máy chủ Node.js (cách chạy trên VPS)
Dockerfile, docker-compose.yml, Caddyfile   Deploy lên VPS có HTTPS tự động
```

## Đưa lên Telegram — giống hệt cách UFO Trộm Bò đang chạy
Game tĩnh nằm trên **GitHub Pages**, máy chủ là **Cloudflare Worker + KV**, quảng cáo là **AdsGram**.

| Thành phần | Giá trị dự kiến |
|---|---|
| Game (GitHub Pages) | `https://loankoko9988-pixel.github.io/<repo>/` (thư mục `web/`) |
| Máy chủ (Cloudflare Worker) | `https://voxel-racer.loankoko9988.workers.dev` (file `worker/worker.js`) |
| Kho dữ liệu | Cloudflare KV (ví dụ `racer-db`), gắn tên **`DB`** |

### 1. Bot
@BotFather → `/newbot` để lấy token. Sau đó dùng `/newapp`, chọn bot, dán link GitHub Pages và đặt short name (ví dụ `play`). Link chơi sẽ là `https://t.me/<TênBot>/play`.

### 2. Cloudflare Worker (làm giống UFO)
1. Cloudflare → **Workers & Pages** → **Create** → Worker, đặt tên `voxel-racer` → Deploy → **Edit code**. Dán toàn bộ `worker/worker.js` → **Deploy**.
2. **Storage & Databases → KV** → tạo namespace `racer-db`. Vào Worker → **Settings → Bindings** → thêm KV namespace với tên biến **`DB`**.
3. **Settings → Variables and secrets:**
   - Secret: `BOT_TOKEN`, `ADSGRAM_KEY` (chuỗi ngẫu nhiên tự đặt), `ADMIN_KEY` (chuỗi ngẫu nhiên tự đặt).
   - Text: `ALLOWED_ORIGIN` = `https://loankoko9988-pixel.github.io`, `BOT_USERNAME`, `APP_SHORT_NAME` = `play`, `GAME_LINK` = `https://t.me/<TênBot>/play`, `ADMIN_ID` (Telegram id của bạn), `ECPM_USD`, `TON_USD`, `ADSGRAM_BLOCK_ID`, (tuỳ chọn) `ADSGRAM_INTER_BLOCK_ID`, `CHANNEL_URL`.
4. **Settings → Triggers → Cron Triggers** → thêm `7 * * * *` (mỗi giờ kiểm tra trả thưởng BXH tuần).
5. Mở `https://voxel-racer.loankoko9988.workers.dev/admin/setup-bot?key=<ADMIN_KEY>` một lần để gắn webhook cho bot.

### 3. AdsGram (giống UFO)
Trên partner.adsgram.ai: tạo **platform mới** cho Voxel Racer (dán link mini app), rồi tạo block **Reward** và dán Block ID vào biến `ADSGRAM_BLOCK_ID` của Worker. **Reward URL** của block:
`https://voxel-racer.loankoko9988.workers.dev/adsgram?userid=[userId]&key=<ADSGRAM_KEY>`
Nếu muốn có quảng cáo xen kẽ, tạo thêm block **Interstitial** và dán vào `ADSGRAM_INTER_BLOCK_ID`.
> Không dùng lại block của UFO: Reward URL của block đó trỏ về máy chủ UFO, nên Voxel Racer sẽ không bao giờ nhận được xác nhận quảng cáo.

### 4. GitHub Pages
Đưa nội dung thư mục `web/` (kèm file `.nojekyll`) lên repo, rồi vào **Settings → Pages** → Deploy from branch `main` / root. Địa chỉ máy chủ đã đặt sẵn trong `web/index.html` (`API_BASE`). Nếu đặt tên Worker khác thì sửa ở đó.

### Quản trị
- Trong bot (chỉ `ADMIN_ID` dùng được): `/rate`, `/setecpm 2.4`, `/setton 3.1`, `/pending`, `/paid <id>`, `/reject <id>`.
- Đường dẫn: `/admin/withdrawals?key=…` (thêm `&all=1` để xem cả lệnh đã xử lý), `/admin/mark?key=…&id=<id>&status=paid|rejected&tx=…`, `/admin/rate?key=…`.
- Sửa logic xong thì chạy `npm i esbuild && node worker/build.mjs` để tạo lại `worker/worker.js`, rồi dán lại vào Cloudflare.

### Cách khác: VPS + Docker
Thư mục `server/` (Node.js, Express, bot polling) kèm `Dockerfile` / `docker-compose.yml` vẫn dùng được nếu bạn muốn tự chạy máy chủ. Khi dùng cách này, để `API_BASE` trống trong `web/index.html`.

## Ăn chia doanh thu: người chơi 65% / chủ game 35% (tự động)
Số kim cương mỗi quảng cáo khác nhau giữa người mới (10) và người chơi mạnh (25, cộng 10% hoa hồng là 27,5), nên **không thể dùng một tỉ giá cố định**. Server tự tính tỉ giá theo số liệu thật của 7 ngày gần nhất:

```
R  = eCPM / 1000                     (doanh thu mỗi quảng cáo thưởng, USD)
g  = tổng kim cương phát ra / tổng quảng cáo thưởng   (gồm cả hoa hồng; QC buff/xu không cho KC nên kéo g xuống)
Tỉ giá (💎 cho 1 TON) = g × giá_TON / (0,55 × R)
Quỹ BXH tuần (💎)      = 10% × doanh thu QC thưởng của tuần, quy ra kim cương theo tỉ giá
```
→ Người chơi nhận **55% qua rương + 10% qua BXH = 65%**, chủ game giữ **35%**. Ngoài ra chủ game giữ toàn bộ doanh thu quảng cáo xen kẽ (Interstitial).

- Mình đã chạy thử với 300 người chơi (1/3 xem quảng cáo buff, 2/3 mở rương), eCPM $2, TON $3: tỉ giá tự tính ra 18.200 💎 = 1 TON, phần trả qua rương đúng 54,9% doanh thu.
- Khi chưa đủ 200 quảng cáo trong 7 ngày, server tạm giả định 12 💎/quảng cáo (hơi thận trọng).
- Mức rút tối thiểu là **10.000 kim cương** (`MIN_WITHDRAW_GEMS`), quy ra TON theo tỉ giá của ngày rút. Tỉ giá hiện trong Ví ("tỉ giá hôm nay") và trong BXH.
- **Bạn cần cập nhật 2 con số** qua bot (chỉ admin dùng được):
  - `/setecpm 2.4`: eCPM quảng cáo thưởng thật, xem trong bảng điều khiển AdsGram, nên cập nhật vài ngày một lần.
  - `/setton 3.1`: giá TON bằng USD.
  - `/rate`: xem số quảng cáo, kim cương phát ra, tỉ giá, doanh thu ước tính và % đã trả trong 7 ngày.
- Kim cương chưa rút (người chưa đủ 1 TON hoặc bỏ game) không bao giờ bị trả, nên thực tế phần của bạn thường cao hơn 35%.
- Lưu ý: vì tỉ giá thay đổi theo ngày, giá trị kim cương người chơi đang giữ cũng lên xuống theo. Nên ghi rõ điều này trong điều khoản của game.
- Muốn đổi tỉ lệ ăn chia: sửa `USER_SHARE_CHEST` (0,55) và `USER_SHARE_POOL` (0,10) trong `web/economy.js`.

## Chỉnh kinh tế game
Mọi con số (xu mỗi vòng, giá nâng cấp, skin, giải, buff, kim cương/TON, mức rút tối thiểu…) nằm trong `web/economy.js` → `ECON`. Sửa xong thì khởi động lại server.

## Lưu ý quan trọng
- Dữ liệu được lưu vào một file JSON (`/data/db.json` khi chạy Docker), phù hợp khoảng vài nghìn người chơi. Khi đông hơn, nên chuyển sang Postgres/Redis.
- Số vòng và số lần vượt do client gửi lên. Server giới hạn tối đa 1 vòng/12 giây và 15 lần vượt/vòng. Vì xu không rút được, gian lận phần này không gây mất tiền.
- Kim cương chỉ được cộng khi AdsGram xác nhận quảng cáo (`REQUIRE_AD_CALLBACK=1`). Vẫn có thể có người lập nhiều tài khoản Telegram để cày: hãy xem số liệu trong tin nhắn yêu cầu rút trước khi `/paid`.
- Rút tiền thật là cam kết tài chính của bạn: hãy giữ tổng tiền trả ra thấp hơn doanh thu quảng cáo, công bố điều khoản rõ ràng và tìm hiểu quy định pháp luật tại nơi bạn hoạt động trước khi mở rút.
