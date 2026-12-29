# IT Helpdesk & Ticket Management System — Frontend

Giao diện React, TypeScript, Vite và Tailwind CSS. [Mã nguồn API](https://github.com/PhuongNamkk5/it-helpdesk-backend).

## Chạy trong VS Code

Cài Git, Node.js 22.12 trở lên và npm. Mở hai terminal riêng, chạy backend trước rồi đến frontend. Mỗi repo có package.json và package-lock.json riêng.

```powershell
git clone https://github.com/PhuongNamkk5/it-helpdesk-frontend.git
cd it-helpdesk-frontend
npm ci
npm run dev
```

Nếu đã mở thư mục repo, chỉ cần chạy hai lệnh npm. Trên Windows có thể dùng npm.cmd nếu PowerShell chặn npm.ps1. Nhấn Ctrl+C để dừng.

Mở [trang trạng thái](http://127.0.0.1:5173). Vite chuyển tiếp yêu cầu /api sang http://127.0.0.1:3000. Nếu API chưa chạy, giao diện báo không thể kết nối. Khởi động backend rồi bấm **Kiểm tra lại** để thấy **Đã kết nối**.

## Kiểm tra bản build

Chạy `npm run build` để kiểm tra kiểu và tạo thư mục dist. Dùng `npm run preview` để xem bản build. Khi triển khai trên máy chủ riêng, cấu hình reverse proxy cho /api tới backend.

Tách từ [bản Sprint 1](https://github.com/PhuongNamkk5/it-helpdesk/commit/4660708).
