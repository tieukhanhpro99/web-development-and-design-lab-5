# Lab 5 · Daybook

Nguyễn Nam Khánh · 26560028 · Web Development and Design

Ứng dụng quản lý công việc và ghi chú. Backend Express 5 và frontend React chạy độc lập. Dùng Node.js 22.12+ hoặc 24 và npm.

## GitHub Pages

[Mở Tasks](https://tieukhanhpro99.github.io/web-development-and-design-lab-5/#tasks) · [Mở Notes](https://tieukhanhpro99.github.io/web-development-and-design-lab-5/#notes) · [Ví dụ API](https://tieukhanhpro99.github.io/web-development-and-design-lab-5/exercise1/) · [Báo cáo PDF](LAB5_Nguyen_Nam_Khanh_26560028.pdf)

Bản Pages lưu công việc và ghi chú trong localStorage của từng trình duyệt. Các trang bài tập API hiển thị kết quả do `api/examples.js` thu từ Express trong lúc build. Khi push lên main, GitHub Actions chạy kiểm thử và triển khai lại trang. Để kiểm tra trực tiếp HTTP, CORS và Postman, chạy bản đầy đủ dưới đây.

## Chạy từ bản tải về

Mở hai terminal tại thư mục chứa README này.

**Terminal 1** chạy API tại http://localhost:3000

```sh
cd api
npm ci
npm run dev
```

Có thể dùng `npm start` để chạy không có nodemon. Kiểm tra tại http://localhost:3000/api/health.

**Terminal 2** chạy giao diện tại http://localhost:5173

```sh
cd client
npm ci
cp -n .env.example .env
npm run dev
```

Nếu cổng 3000 đang bận, trong thư mục api chạy `PORT=3005 npm start` trên macOS/Linux. Đặt `VITE_API_URL=http://localhost:3005/api` trong client/.env rồi khởi động lại Vite. Trên máy làm bài, client/.env đã dùng cổng 3005.

Dữ liệu lưu trong bộ nhớ. Khi API khởi động lại, danh sách trở về 5 công việc mẫu và 0 ghi chú.

## Nội dung bài làm

| Bài | Chức năng |
| --- | --- |
| 1 | GET / trả lời chào, GET /api/health và GET /api/about trả JSON |
| 2 | GET /api/todos, GET /api/todos/:id, kết hợp ?done=false&q=react |
| 3 | POST /api/todos với `{"title":"Finish Lab 5"}`. Từ chối tiêu đề trống, sai kiểu, dài quá 100 ký tự (400) hoặc trùng khi bỏ qua hoa thường (409) |
| 4 | PUT và DELETE /api/todos/:id, GET /api/todos/stats trả total, done, remaining |
| 5 | Tab Tasks hỗ trợ thêm, đổi tên, đánh dấu, xóa, lọc All / Active / Done, hiện lỗi tại chỗ và khóa nút khi gửi |
| Homework 1 | GET và POST /api/notes, GET, PUT và DELETE /api/notes/:id. Mỗi ghi chú có id, title, content tối đa 1000 ký tự, createdAt, updatedAt |
| Homework 2 | Tab Notes hỗ trợ thêm, sửa, xóa, sắp xếp theo ngày tạo và tìm trong tiêu đề hoặc nội dung sau 300 ms ngừng gõ. Ví dụ GET /api/notes?sort=oldest&q=lab |

POST trả 201. PUT nhận từng trường cần sửa, ví dụ `{"done":true}`, và trả 200. DELETE trả 204 với thân rỗng. ID không tồn tại trả 404. Các lỗi API có trường `error`.

## Kiểm thử

- Chạy `npm test` trong api. Bộ test dùng cổng tạm và dữ liệu độc lập.
- Import `Lab5.postman_collection.json` vào Postman. Chỉnh biến `base` theo cổng API, mặc định là `http://localhost:3000/api`. Chạy cả collection theo thứ tự để tự lấy ID từ POST cho các bước sau.
- Chạy `npm run build` trong client để tạo bản production trong dist.
- Trong DevTools → Network, kiểm tra OPTIONS trước PUT, DELETE và header Access-Control-Allow-Origin do middleware cors thêm vào. Trình duyệt kiểm tra quyền đọc phản hồi giữa hai cổng khác nhau.
