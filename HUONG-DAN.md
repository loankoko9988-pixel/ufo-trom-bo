# UFO Trộm Bò — Telegram Mini App (màn dọc)

Toàn bộ game nằm trong một file: `index.html`.

## Cách chơi
- UFO tự bay, tự hút gia súc (khoang chở 3 con) và tự mang về tàu mẹ để đổi lấy Coin. Mỗi con hút lên còn cho thêm một chút Ngọc vào kho tàu mẹ.
- Bot (nông dân, tháp pháo, drone, xe tuần tra) chỉ bắn cho vui, đạn trúng sẽ hiện "MISS". UFO không bao giờ chết.
- Chạm màn hình để UFO tăng tốc 3 giây.
- Dùng coin để nâng 4 chỉ số. **Không giới hạn cấp**, mỗi cấp chỉ tăng một chút:

| Nâng cấp | Mỗi cấp | Giá cấp sau |
| --- | --- | --- |
| Động cơ | Khoảng +2% tốc độ bay, tăng chậm dần, tối đa khoảng x2,2 | Cấp 1: 40 coin, mỗi cấp ×1,15 |
| Tia hút | Khoảng +5% tốc độ hút, tăng chậm dần, tối đa khoảng x5 | Cấp 1: 50 coin, mỗi cấp ×1,15 |
| Kho tàu mẹ | +3 phút sức chứa Ngọc (bắt đầu 1 giờ) | Cấp 1: 120 coin, mỗi cấp ×1,17 |
| Chợ đêm | +3% coin mỗi con | Cấp 1: 80 coin, mỗi cấp ×1,16 |

Giá tăng nhanh hơn lợi ích, nên càng lên cao càng tốn công. Nhờ vậy game không bị "phá đảo".
- Bấm **BẢN ĐỒ · SHOP** ở góc trên để mua map mới bằng coin. Map đã mua có thể chuyển qua lại miễn phí.

## 11 bản đồ (đủ 11 loài của game gốc)
Theo mô phỏng, người chơi cày đều (không dùng buff quảng cáo) cần khoảng: map 2 sau 7 giờ, map 4 sau 33 giờ, map 6 sau 88 giờ, map 8 sau 270 giờ, map 11 sau khoảng 1.400 giờ chơi.

| Map | Giá (coin) | Loài | Hệ số |
| --- | ---: | --- | ---: |
| Sân gà đầu làng | Miễn phí | Gà, Vịt | x1 |
| Trại heo Vườn Táo | 5.000 | Heo, Gà | x1,3 |
| Hồ cá Ngọc Lam | 25.000 | Cá, Vịt | x1,6 |
| Đồi cừu Gió Hát | 100.000 | Cừu, Dê | x2 |
| Dốc dê Xương Rồng | 400.000 | Dê, Bò | x2,5 |
| Bò sữa Trăng Non | 1,5 triệu | Bò sữa, Bò | x3 |
| Đầm trâu Lau Sậy | 5 triệu | Trâu, Bò sữa, Vịt | x3,6 |
| Rừng heo Lá Đỏ | 16 triệu | Heo rừng, Trâu | x4,3 |
| Tuần lộc Tuyết Trắng | 50 triệu | Tuần lộc, Cừu, Heo rừng | x5 |
| Trại cá Băng Xanh | 120 triệu | Cá, Tuần lộc | x6 |
| Pháo đài Nông Trại | 300 triệu | Tuần lộc, Heo rừng, Trâu, Bò sữa, Cá | x7 |

Hệ số map nhân **Ngọc mỗi con** (0,02 × √(giá loài × Chợ đêm) × hệ số map) và nhân cả coin. Ngọc vẫn bị giới hạn theo số quảng cáo đã xem, nên map xịn chỉ giúp đạt hạn mức Ngọc nhanh hơn.

Mỗi con vật mang về có giá: **giá loài × hệ số map × Chợ đêm × (x2 nếu đang bật quảng cáo)**.
Giá từng loài: Gà 1, Vịt 1,5, Heo 3, Cá 4, Cừu 4,5, Dê 6, Bò 9, Bò sữa 13, Trâu 18, Heo rừng 25, Tuần lộc 35.
Bạn có thể chỉnh giá map, hệ số và loài trong mảng `MAPS` trong file.
- **Chế độ AFK:** khi người chơi offline, UFO vẫn tự đào tối đa **8 giờ**, được 50% tốc độ lúc online, ra cả **coin và Ngọc**. Khi tàu mẹ đầy, UFO nghỉ nên cả coin lẫn Ngọc AFK đều dừng, và vẫn tính trong hạn mức ngày, nên bạn không lỗ. Khi quay lại, xem quảng cáo thì nhận x3 phần coin.

## Hai loại tiền
- **Ngọc** (kim cương): **loại duy nhất rút ra tiền được**. **10.000 Ngọc = 1 TON**, rút tối thiểu 10.000 Ngọc (1 TON) về ví TON, phí rút 5%. Ngọc cũng đổi được sang Coin.
- **Coin**: chỉ dùng để nâng cấp và mua map, không rút được.

### Cách Ngọc sinh ra
- **Tàu mẹ chính là kho Ngọc:**
  - Mỗi lượt UFO con mang thú về, Ngọc của chuyến đó được cất vào tàu mẹ. Dưới tàu mẹ có thanh đầy và số Ngọc đang chứa.
  - Tàu mẹ chứa được Ngọc đào trong **1 giờ**, tính từ lần thu hoạch trước. Nâng cấp "Kho tàu mẹ" thêm 3 phút mỗi cấp.
  - **Khi tàu mẹ đầy, UFO con chuyển sang trạng thái nghỉ:** bay cạnh tàu mẹ với chữ "z z", không trộm thú, không ra coin lẫn Ngọc.
  - Người chơi **chạm vào tàu mẹ** rồi bấm **THU HOẠCH** để chuyển Ngọc vào ví, và UFO làm việc tiếp.
- **Ngọc mỗi chuyến** bằng tổng Ngọc các con trong chuyến đó, hiện "+0,06 Ngọc vào tàu mẹ" mỗi lần giao.
- Ngọc mỗi con = 0,02 × √(giá loài × Chợ đêm) × hệ số map. Gà ở map đầu được 0,02, thú xịn ở map cao khoảng 1–2.
- **Hạn mức Ngọc mỗi ngày** (người chơi không thấy, chỉ để chống lỗ):
  - Mỗi ngày được 1 Ngọc miễn phí (`FREE_DAILY_GEMS`).
  - Mỗi quảng cáo xem hết mở thêm **3,33 Ngọc** (tối đa 60 quảng cáo/ngày).
  - Hết hạn mức thì thú chỉ cho coin, và game nhắc người chơi xem quảng cáo để tiếp tục trộm ra Ngọc.

Vì vậy tổng Ngọc mỗi ngày của một người ≤ 1 Ngọc + 50% doanh thu quảng cáo của chính người đó.

**Phần 1 Ngọc miễn phí** tốn khoảng 0,0001 TON (≈ 0,00015 USD) mỗi người mỗi ngày, để người chơi mới thấy tiền tăng ngay. Nếu muốn tuyệt đối không bỏ ra đồng nào, đặt `FREE_DAILY_GEMS: 0`.

### Đổi Ngọc sang Coin
Số Ngọc của 1 quảng cáo đổi được khoảng 5 phút thu nhập Coin, tức 1 Ngọc ≈ 90 giây thu nhập (tối thiểu 100 Coin).

**Mỗi Ngọc người chơi đổi sang Coin là phần bạn không phải trả**, nên đó là lợi nhuận thêm của bạn.

## Chia lời 50/50 và rút TON (chỉnh trong `CONFIG`)
| Thông số | Mặc định | Ý nghĩa |
| --- | --- | --- |
| AD_CPM_USD | 1.0 | Doanh thu **thật** cho 1000 lượt xem rewarded, lấy từ trang AdsGram. |
| PAYOUT_SHARE | 0.50 | Người chơi nhận 50% doanh thu mỗi quảng cáo. |
| GEM_PER_TON | 10.000 | 10.000 Ngọc = 1 TON. |
| TON_USD | 1.5 | Giá 1 TON tính bằng USD. **Phải cập nhật thường xuyên.** |
| MIN_WITHDRAW_GEMS | 10.000 | Rút tối thiểu 10.000 Ngọc = 1 TON. |
| WITHDRAW_FEE | 0.05 | Phí rút 5%: rút 10.000 Ngọc thì nhận 0,95 TON. Bạn giữ phần phí. |
| DAILY_GEM_ADS | 60 | Mỗi người nạp Ngọc tối đa 60 quảng cáo/ngày. |

Ngọc mỗi quảng cáo = CPM ÷ 1000 × 50% ÷ giá TON × 10.000.

Với CPM 1 USD và TON 1,5 USD:
- **Mỗi quảng cáo** mở thêm **3,33 Ngọc** = 0,000333 TON ≈ 0,0005 USD, đúng một nửa doanh thu.
- **Mỗi người mỗi ngày** nhận tối đa 200 Ngọc = 0,02 TON.
- **Thời gian để rút lần đầu (10.000 Ngọc = 1 TON):** khoảng 3.000 quảng cáo, tức khoảng 50 ngày nếu xem tối đa mỗi ngày. Mời bạn bè giúp nhanh hơn.

**Rủi ro giá TON:** bạn thu tiền quảng cáo bằng USD nhưng trả người chơi bằng TON. Nếu giá TON tăng mà bạn không sửa `TON_USD`, bạn sẽ trả quá 50%. Vì vậy:
- Cập nhật `TON_USD` hằng tuần.
- Tốt nhất là để máy chủ lấy giá TON tự động khi duyệt lệnh rút.
- Nếu CPM thật thấp hơn số bạn đặt trong `AD_CPM_USD`, người chơi cũng sẽ nhận hơn 50%. Hãy cập nhật con số này theo trang AdsGram.

**Vì sao trộm thú ra Ngọc mà không lỗ:** hạn mức Ngọc mỗi ngày chỉ tăng khi người chơi xem quảng cáo. Nâng cấp, map hay buff chỉ giúp đạt hạn mức nhanh hơn, không làm ra nhiều Ngọc hơn. Thu nhập khi vắng mặt, túi coin, thùng hàng và điểm danh đều chỉ cho Coin.

### Luồng rút
Ngay trong Ví Ngọc có ô nhập **số Ngọc cần rút** (tối thiểu 10.000, có nút TỐI ĐA), game hiện **phí 5%** và số TON thực nhận, kèm ô nhập **địa chỉ ví TON** (bắt đầu bằng UQ hoặc EQ…, game kiểm tra đúng định dạng) và **memo** nếu rút về sàn. Game gửi đến `WITHDRAW_URL`:
```
{ initData, address, memo, gems, fee, ton }   // gems = số Ngọc trừ, fee = phí (Ngọc), ton = TON thực chuyển
```
Máy chủ cần trả về `{ ok: true, gems: <số Ngọc đã trừ> }`. Sau đó bạn chuyển TON từ ví của mình, có thể làm tự động hoặc thủ công. Khi chưa có máy chủ, popup sẽ báo "chưa kết nối" và **không trừ Ngọc** của người chơi.

## Các vị trí quảng cáo
| Vị trí | Thưởng | Giới hạn |
| --- | --- | --- |
| X2 coin | x2 coin trong 3 phút | Cộng dồn tối đa 15 phút |
| Siêu tốc | x2 tốc độ bay và hút trong 3 phút | Chờ 5 phút |
| Túi coin | Khoảng 30 giây thu nhập (tối thiểu 10 coin) | Chờ 3 phút |
| Nâng cấp miễn phí (nhãn "QC 0/3 → +1 CẤP" khi thiếu coin) | Xem đủ 3 quảng cáo → +1 cấp | 5 phút/lần |
| Thùng hàng (rơi sau mỗi 15 chuyến) | x2 so với nhận thường | Theo số chuyến |
| Điểm danh hằng ngày | x2, thưởng tăng dần đến ngày 7 | 1 lần/ngày |
| Thu nhập AFK khi quay lại | x3 phần coin | Mỗi lần quay lại |
| Chuyển cảnh khi đổi map (Interstitial, không thưởng) | — | Tối thiểu 3 phút/lần |

Mọi quảng cáo nhận thưởng đều mở thêm hạn mức Ngọc trộm được trong ngày, tối đa 60 lượt/ngày.

**Cách lấy blockId:** tạo một block **Reward** trên partner.adsgram.ai rồi dán vào `ADSGRAM_BLOCK_ID`. Nếu muốn có quảng cáo chuyển cảnh, tạo thêm một block **Interstitial** và dán vào `INTERSTITIAL_BLOCK_ID`. Khi chưa có blockId: **mở ngoài Telegram** (trình duyệt) thì game hiện quảng cáo thử 5 giây để bạn test; **mở trong Telegram** thì không có quảng cáo thử, không ai nhận được thưởng (tránh mất Ngọc miễn phí).

## Nhiệm vụ (nút NHIỆM VỤ ở góc phải màn chơi)
Nhiệm vụ chỉ thưởng **coin (vàng)**, không thưởng Ngọc, nên không ảnh hưởng tỷ lệ chia 50/50. Thưởng tính theo tốc độ kiếm coin hiện tại của người chơi (tối thiểu 50 coin), nên càng về sau thưởng càng lớn. Nút có chấm đỏ đếm số nhiệm vụ đang chờ nhận.

**Hằng ngày** (làm mới lúc 0 giờ theo giờ máy người chơi):
| Nhiệm vụ | Thưởng ≈ |
| --- | --- |
| Xem 3 quảng cáo (có nút XEM QC ngay trong nhiệm vụ) | 3 phút thu nhập |
| Xem 10 quảng cáo | 8 phút |
| Xem 25 quảng cáo | 20 phút |
| Trộm 50 con thú | 2 phút |
| Trộm 300 con thú | 7 phút |
| Nâng cấp 5 lần | 2,5 phút |
| Chia sẻ game cho bạn bè | 2 phút |

**Thành tựu** (mỗi chuỗi chỉ hiện mốc tiếp theo):
- Mỗi nâng cấp đạt cấp 10, 25, 50, 100, 200, 400.
- Sở hữu 2, 4, 6, 8, 11 bản đồ.
- Tổng trộm 100, 1.000, 5.000, 20.000, 100.000 con.

**Mời bạn:**
- Link mời có dạng `t.me/<BOT_USERNAME>/<APP_SHORT_NAME>?startapp=ref_<id người mời>`. Bạn điền `BOT_USERNAME` và `APP_SHORT_NAME` trong `CONFIG`.
- Người được mời nhận +500 coin ở lần mở game đầu tiên (`REF_WELCOME_COINS`).
- Người mời nhận **Ngọc** theo mốc: 1 bạn +10, 3 bạn +20, 10 bạn +70, 25 bạn +150, 50 bạn +250 Ngọc. Trung bình khoảng 10 Ngọc mỗi bạn (≈ 0,001 TON ≈ 0,0015 USD).
- **Chỉ tính bạn đã hoạt động**, tức đã xem đủ `REF_QUALIFY_ADS` = 10 quảng cáo. Máy chủ phải kiểm tra điều kiện này khi đếm, để chặn tài khoản ảo.
- **Không lỗ:** 10 quảng cáo của người bạn mang về khoảng 0,01 USD, bạn giữ 50% là 0,005 USD, trong khi thưởng mời chỉ khoảng 0,0015 USD.
- Nhiệm vụ "Chia sẻ game" hằng ngày vẫn thưởng coin, vì game không kiểm tra được người chơi có thật sự chia sẻ hay không.
- **Đếm số bạn đã mời cần máy chủ.** Máy chủ đọc `start_param` của người mới (có trong initData) để ghi nhận ai mời ai, rồi trả `{invites: n}` tại `REF_COUNT_URL`.

## BẮT BUỘC trước khi cho rút tiền thật
Hiện số Ngọc đang được tính ngay trên máy người chơi, nên người chơi có thể sửa được. Bạn cần một máy chủ để:
1. **Nhận callback "Reward URL" của AdsGram.** AdsGram sẽ gọi về máy chủ mỗi khi có người xem hết quảng cáo. Ngọc chỉ được cộng ở máy chủ khi có callback này.
2. **Lưu số dư Ngọc theo Telegram user id** và kiểm tra `initData` để xác thực người dùng.
3. **Xử lý yêu cầu rút** do game gửi đến `WITHDRAW_URL` (xem phần Luồng rút ở trên), rồi chuyển TON về địa chỉ ví người chơi đã nhập.

## Đưa lên Telegram
1. Đưa `index.html` lên một host có HTTPS, ví dụ GitHub Pages, Netlify hoặc Vercel.
2. Vào @BotFather, gõ `/newbot` để tạo bot. Sau đó vào **Bot Settings → Configure Mini App → Enable Mini App** và dán link HTTPS ở bước 1.
3. Mở bot trên điện thoại để chơi.

Tiến độ được lưu bằng Telegram CloudStorage, nên đồng bộ giữa các thiết bị. Khi chạy ngoài Telegram, game lưu bằng localStorage.

## CHECKLIST TRƯỚC KHI LÊN TELEGRAM

### Làm được ngay (chỉ cần sửa `CONFIG`)
- [ ] Đưa `index.html` lên host HTTPS: GitHub Pages, Netlify hoặc Vercel.
- [ ] Trong @BotFather: tạo bot bằng `/newbot`, rồi tạo Mini App bằng `/newapp` và dán link HTTPS. Ghi lại **short name** của app.
- [ ] Trong `CONFIG`, điền `BOT_USERNAME` và `APP_SHORT_NAME` để link mời hoạt động.
- [ ] Trên partner.adsgram.ai: tạo Ad platform, một block **Reward** và (nếu muốn) một block **Interstitial**. Dán vào `ADSGRAM_BLOCK_ID` và `INTERSTITIAL_BLOCK_ID`.
- [ ] Đặt `TON_USD` theo giá TON hiện tại, và `AD_CPM_USD` ở mức thấp (0,5–1) cho tuần đầu.

Làm xong các bước trên là chơi được trong Telegram: trộm thú, nâng cấp, map, nhiệm vụ, quảng cáo và tích Ngọc đều chạy.

### BẮT BUỘC trước khi cho rút TON thật (cần máy chủ)
- [ ] **Nhận Reward URL (callback) của AdsGram** và chỉ cộng hạn mức Ngọc ở máy chủ.
- [ ] **Máy chủ giữ số dư Ngọc** theo Telegram user id, và xác thực `initData` bằng token bot. Không tin số Ngọc trình duyệt gửi lên, vì người chơi sửa được.
- [ ] `WITHDRAW_URL`: kiểm tra số dư → trừ Ngọc → chuyển TON (tự động hoặc duyệt tay) → trả `{ok:true, gems}`.
- [ ] `REF_COUNT_URL`: đếm số bạn được mời đã xem đủ 10 quảng cáo.
- [ ] Chuẩn bị sẵn quỹ TON để trả người chơi, vì AdsGram trả tiền cho bạn theo kỳ.

Khi chưa có máy chủ, nút rút sẽ báo "chưa kết nối máy chủ" và không trừ Ngọc. Bạn có thể cho người chơi tích Ngọc trước, rồi bật rút sau.

### Chống gian lận đã có sẵn trong game
- Giờ trong game lấy theo **thời điểm Telegram mở app** (`auth_date`), không theo đồng hồ điện thoại. Đổi giờ máy không reset được giới hạn ngày hay thu nhập offline.
- Trong Telegram, nếu chưa cấu hình quảng cáo thì không có quảng cáo thử nào trả thưởng.
- Hạn mức Ngọc mỗi ngày chỉ tăng khi người chơi xem hết quảng cáo.

## Hệ thống đang chạy thật (đã cài đặt)

| Thành phần | Địa chỉ |
|---|---|
| Game (GitHub Pages) | https://loankoko9988-pixel.github.io/ufo-trom-bo/ |
| Bot | @UfoTromBoBot — link mini app: https://t.me/UfoTromBoBot/play |
| Máy chủ (Cloudflare Worker) | https://ufo-trom-bo.loankoko9988.workers.dev |
| Kho dữ liệu | Cloudflare KV `ufo-db`, gắn tên `DB` |
| AdsGram | Platform 59582, khối Reward |

Khoá bí mật trên Cloudflare (Worker → Settings → Variables and secrets): `BOT_TOKEN`, `ADSGRAM_KEY`, `ADMIN_KEY`.
Reward URL trên AdsGram: `https://ufo-trom-bo.loankoko9988.workers.dev/adsgram?userid=[userId]&key=<ADSGRAM_KEY>`

### Duyệt lệnh rút TON (admin)
1. Xem lệnh đang chờ: mở `https://ufo-trom-bo.loankoko9988.workers.dev/admin/withdrawals?key=<ADMIN_KEY>`
   (thêm `&all=1` để xem cả lệnh đã xử lý). Mỗi lệnh có `id`, `address`, `memo`, `ton` (số TON cần chuyển, đã trừ phí 5%).
2. Chuyển TON bằng ví của bạn (Tonkeeper…) tới `address`, ghi `memo` nếu có.
3. Đánh dấu đã trả: `https://ufo-trom-bo.loankoko9988.workers.dev/admin/mark?key=<ADMIN_KEY>&id=<id>&status=paid&tx=<mã giao dịch>`
4. Từ chối (Ngọc tự hoàn lại cho người chơi): `.../admin/mark?key=<ADMIN_KEY>&id=<id>&status=rejected`

Không chia sẻ ADMIN_KEY cho ai. Nếu lộ, đổi giá trị ở Cloudflare là xong.

### Trang quản trị
`https://ufo-trom-bo.loankoko9988.workers.dev/admin?key=<ADMIN_KEY>` — thống kê người chơi, lãi/lỗ, duyệt rút TON bằng nút bấm, dung lượng dữ liệu.

### Chatbot Telegram (@UfoTromBoBot)
- /start → gửi ảnh + lời giới thiệu + nút "Chơi ngay", "Mời bạn bè". /stop → tắt nhắc nhở.
- Nhắc nhở mỗi tối 19:00–19:55 giờ VN (Cron Trigger `*/5 12 * * *`), 7 nội dung xoay vòng theo ngày.
- Người chơi mở game lần đầu sẽ được hỏi cho phép bot nhắn tin; đồng ý là nhận nhắc nhở.
- Cần secret `BOT_TOKEN` trong Cloudflare. Sau khi thêm, vào trang quản trị bấm "Cài đặt lại webhook bot".
- Trang quản trị mới: https://loankoko9988-pixel.github.io/ufo-trom-bo/admin.html#key=<ADMIN_KEY> (link cũ /admin?key=… tự chuyển sang).
