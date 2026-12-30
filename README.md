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

Mở [trang đăng nhập](http://127.0.0.1:5173). Cấu hình và seed tài khoản quản trị theo README backend trước. Đăng nhập bằng ADMIN_EMAIL và mật khẩu ban đầu đã đặt. Admin có thể tạo, tìm, chỉnh sửa, phân quyền và khóa tài khoản. Mọi người dùng đều có thể sửa họ tên, đổi mật khẩu và đăng xuất. Vite chuyển tiếp /api sang 127.0.0.1:3000.

## Kiểm tra bản build

Chạy `npm run build` để kiểm tra kiểu và tạo thư mục dist. Dùng `npm run preview` để xem bản build. Khi triển khai trên máy chủ riêng, cấu hình reverse proxy cho /api tới backend.

Tách từ [bản Sprint 1](https://github.com/PhuongNamkk5/it-helpdesk/commit/4660708).

## FR-03 · Danh mục

Sau khi cập nhật migration backend, đăng nhập bằng tài khoản Admin và chọn **Danh mục**. Chọn Phòng ban, Loại sự cố hoặc Mức ưu tiên để thêm, sửa, ngừng sử dụng hoặc kích hoạt lại. Nút Xóa chỉ xuất hiện nếu chưa có tài khoản hoặc ticket tham chiếu. Khi sửa tài khoản có phòng ban đã ngừng, bạn có thể giữ nguyên phòng ban cũ.

## FR-04 · Yêu cầu của tôi

Đăng nhập và chọn **Yêu cầu của tôi** → **+ Tạo yêu cầu**. Điền tiêu đề, loại sự cố, mức ưu tiên và mô tả. Nếu danh mục trống, Admin cần thêm loại sự cố và kích hoạt mức ưu tiên. Bạn có thể sửa hoặc hủy yêu cầu của mình khi còn ở trạng thái Mới tạo. Yêu cầu đã hủy vẫn hiển thị để đối chiếu.

## FR-05 · Tra cứu ticket

Mở **Yêu cầu của tôi**, nhập mã ticket hoặc từ khóa, chọn bộ lọc và bấm **Tìm kiếm**. Có thể sắp xếp theo ngày tạo, cập nhật gần nhất hoặc SLA ngắn nhất. Dùng **Trước** và **Sau** để chuyển trang. **Đặt lại** quay về danh sách cá nhân mặc định. Admin và IT Support chọn **Phạm vi → Toàn bộ hàng đợi** rồi bấm **Tìm kiếm** để xem các yêu cầu của nhóm. Chỉ chủ ticket có thể sửa hoặc hủy khi ticket còn mở.

## FR-06 · Phân công và tự nhận

Trong **Yêu cầu của tôi**, chọn **Toàn bộ hàng đợi** và bấm **Tìm kiếm**. IT Support bấm **Tự nhận** trên ticket mới, sau đó lọc **Tôi phụ trách** để xem các ticket đã nhận. Admin bấm **Phân công** hoặc **Giao lại**, chọn kỹ thuật viên và xác nhận. Nếu người khác nhận trước, trang tải lại danh sách và báo xung đột.
