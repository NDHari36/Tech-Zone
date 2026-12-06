# TechZone

TechZone là hệ thống thương mại điện tử chuyên về thiết bị công nghệ, được xây dựng theo kiến trúc SPA và RESTful API. Hệ thống hỗ trợ mua sắm, thanh toán, quản lý sản phẩm, đơn hàng, tồn kho, đánh giá, nhân viên kho và thống kê vận hành.

## Mục lục

- [Tính năng](#tính-năng)
- [Công nghệ sử dụng](#công-nghệ-sử-dụng)
- [Kiến trúc hệ thống](#kiến-trúc-hệ-thống)
- [Cấu trúc thư mục](#cấu-trúc-thư-mục)
- [Yêu cầu môi trường](#yêu-cầu-môi-trường)
- [Cài đặt](#cài-đặt)
- [Cấu hình môi trường](#cấu-hình-môi-trường)
- [Chạy ứng dụng](#chạy-ứng-dụng)
- [Các vai trò và trang chính](#các-vai-trò-và-trang-chính)
- [API và realtime](#api-và-realtime)
- [Script hữu ích](#script-hữu-ích)
- [Kiểm thử và build](#kiểm-thử-và-build)
- [Giao diện minh họa](#giao-diện-minh-họa)
- [Bảo mật và lưu ý triển khai](#bảo-mật-và-lưu-ý-triển-khai)

## Tính năng

### Khách hàng

- Đăng ký, đăng nhập và làm mới phiên bằng JWT
- Tìm kiếm, lọc, so sánh và xem chi tiết sản phẩm
- Quản lý giỏ hàng và địa chỉ giao hàng
- Áp dụng mã giảm giá và tạo đơn hàng
- Theo dõi danh sách đơn hàng và chi tiết từng đơn
- Đánh giá sản phẩm và xem đánh giá công khai
- Nhận cập nhật thời gian thực từ Socket.IO

### Quản trị viên

- Dashboard thống kê doanh thu, đơn hàng và người dùng
- Quản lý danh mục, thương hiệu, sản phẩm và biến thể
- Quản lý người dùng, vai trò và trạng thái tài khoản
- Quản lý đơn hàng và phiếu nhập kho
- Phân quyền sửa thông tin sản phẩm cho nhân viên
- Quản lý hiển thị đánh giá
- Xem health check, metrics runtime và lịch sử thao tác

### Nhân viên kho

- Xem phiếu nhập được phân công
- Cập nhật thông tin sản phẩm được phép chỉnh sửa
- Xác nhận phiếu nhập và hoàn tất thay đổi tồn kho
- Quản lý đánh giá tại khu vực nhân viên

## Công nghệ sử dụng

| Phân hệ       | Công nghệ                                                    |
| ------------- | ------------------------------------------------------------ |
| Frontend      | React 19, React Router DOM 7, Vite/Rolldown, Tailwind CSS 3  |
| UI và dữ liệu | Lucide React, Recharts, Swiper, React Hot Toast, Axios, Zod  |
| Realtime      | Socket.IO Client                                             |
| Backend       | Node.js, Express 5, Socket.IO                                |
| Cơ sở dữ liệu | MySQL 8+ với `mysql2` và connection pool                     |
| Xác thực      | JWT Access Token, Refresh Token bằng cookie, bcrypt/bcryptjs |
| Tệp tin       | Multer, Cloudinary                                           |
| Công cụ       | npm, ESLint, Git                                             |

## Kiến trúc hệ thống

```mermaid
flowchart LR
    C[Trình duyệt / React SPA] -->|HTTP REST| G[Express API]
    C -->|WebSocket| S[Socket.IO Server]
    G --> M[Middlewares]
    M --> K[Controllers]
    K --> V[Services]
    V --> D[Models]
    D --> DB[(MySQL)]
    K --> CL[Cloudinary]
    S -->|Thông báo realtime| C
```

Backend được tổ chức theo các lớp controller, service, model, middleware và route. Dữ liệu MySQL được truy cập qua connection pool; Socket.IO phục vụ các thông báo kho hàng, giỏ hàng và khóa tài khoản theo thời gian thực.

### Luồng thanh toán

```mermaid
flowchart TD
    A[Thêm sản phẩm vào giỏ] --> B[Xác thực đăng nhập]
    B --> C[Chọn địa chỉ và nhập mã giảm giá]
    C --> D[Kiểm tra tồn kho]
    D -->|Hết hàng| E[Thông báo không thể thanh toán]
    D -->|Đủ hàng| F[Trừ tồn kho và tạo đơn]
    F --> G[Xóa giỏ hàng và cập nhật mã giảm giá]
    G --> H[Gửi sự kiện realtime]
```

### Luồng làm mới Access Token

```mermaid
sequenceDiagram
    actor U as Người dùng
    participant F as React/Axios
    participant B as Express API

    U->>F: Gửi yêu cầu cần đăng nhập
    F->>B: Authorization: Bearer accessToken
    alt Access Token còn hạn
        B-->>F: Trả dữ liệu
    else Access Token hết hạn
        B-->>F: 401 Unauthorized
        F->>B: POST /api/auth/refresh-token
        B-->>F: Access Token mới
        F->>B: Gửi lại yêu cầu ban đầu
        B-->>F: Trả dữ liệu
    end
```

## Cấu trúc thư mục

```text
TechZone/
├── backend/
│   ├── scripts/
│   │   └── createAdmin.js
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── Components/
│   │   ├── Pages/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── database/
│   └── database.sql
└── README.md
```

## Yêu cầu môi trường

- Node.js 18 trở lên
- npm 9 trở lên
- MySQL 8 trở lên
- Tài khoản Cloudinary nếu cần tải ảnh lên dịch vụ đám mây

Nên dùng Node.js LTS để tránh sai khác giữa các môi trường.

## Cài đặt

### 1. Clone dự án

```bash
git clone <repository-url>
cd TechZone
```

### 2. Khởi tạo cơ sở dữ liệu

Tạo database và các bảng bằng script:

```bash
mysql -u <username> -p < database/database.sql
```

Hoặc chạy nội dung `database/database.sql` trong MySQL Workbench/phpMyAdmin.

Script tạo database `TechZone`, các bảng nghiệp vụ, vai trò `admin`, `customer` và `staff`, cùng dữ liệu khởi tạo.

### 3. Cài đặt backend

```bash
cd backend
npm install
copy .env.example .env
```

Trên macOS/Linux thay lệnh copy bằng:

```bash
cp .env.example .env
```

Sau đó cập nhật các biến trong `backend/.env`.

### 4. Cài đặt frontend

Mở terminal thứ hai:

```bash
cd frontend
npm install
copy .env.example .env
```

Trên macOS/Linux:

```bash
cp .env.example .env
```

## Cấu hình môi trường

### Backend

Tạo `backend/.env` dựa trên `backend/.env.example`:

```env
PORT=8081
NODE_ENV=development

JWT_ACCESS_SECRET=replace-with-a-long-random-secret
JWT_REFRESH_SECRET=replace-with-a-different-long-random-secret

DB_HOST=localhost
DB_PORT=3306
DB_USER=your_database_user
DB_PASSWORD=your_database_password
DB_NAME=TechZone

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

ADMIN_USERNAME=
ADMIN_EMAIL=
ADMIN_PASSWORD=
```

`ADMIN_*` chỉ cần cấu hình khi chạy script tạo tài khoản quản trị viên. Không commit file `.env` hoặc khóa JWT thực.

### Frontend

Tạo `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:8081/api
VITE_SOCKET_URL=http://localhost:8081
```

Các biến `VITE_*` phải bắt đầu bằng tiền tố `VITE_`.

## Chạy ứng dụng

### Chạy backend

```bash
cd backend
npm run dev
```

Backend mặc định chạy tại:

- API: `http://localhost:8081`
- Health: `http://localhost:8081/api/operations/health`

### Chạy frontend

```bash
cd frontend
npm run dev
```

Mở `http://localhost:5173`.

### Tạo tài khoản quản trị viên đầu tiên

1. Cập nhật `ADMIN_USERNAME`, `ADMIN_EMAIL` và `ADMIN_PASSWORD` trong `backend/.env`.
2. Chạy:

```bash
cd backend
npm run create-admin
```

3. Xóa ba biến `ADMIN_*` khỏi `.env` sau khi tạo tài khoản thành công.

## Các vai trò và trang chính

| Vai trò       | Đường dẫn                                                             | Quyền chính                                  |
| ------------- | --------------------------------------------------------------------- | -------------------------------------------- |
| Khách hàng    | `/store`, `/product/detail/:id`, `/Shopping-Cart`, `/pay`             | Mua sắm, giỏ hàng, thanh toán, đơn hàng      |
| Quản trị viên | `/admin/dashboard`                                                    | Tổng quan và quản trị toàn hệ thống          |
| Quản trị viên | `/admin/products`, `/admin/users`, `/admin/orders`, `/admin/receipts` | Quản lý nghiệp vụ                            |
| Quản trị viên | `/admin/reviews`, `/admin/operations`, `/admin/staff-permissions`     | Review, vận hành, phân quyền                 |
| Nhân viên kho | `/staff/receipts`                                                     | Xử lý phiếu nhập được giao                   |
| Nhân viên kho | `/staff/products`, `/staff/orders`, `/staff/reviews`                  | Cập nhật theo quyền, quản lý đơn và đánh giá |

## API và realtime

Backend cung cấp các nhóm endpoint chính:

| Nhóm API              | Đường dẫn gốc         |
| --------------------- | --------------------- |
| Xác thực              | `/api/auth`           |
| Sản phẩm              | `/api/products`       |
| Giỏ hàng              | `/api/cart`           |
| Đơn hàng              | `/api/orders`         |
| Người dùng và địa chỉ | `/api/users`          |
| Mã giảm giá           | `/api/coupons`        |
| Thương hiệu           | `/api/brands`         |
| Danh mục              | `/api/categories`     |
| Dashboard             | `/api/dashboard`      |
| Phiếu nhập kho        | `/api/stock-receipts` |
| Đánh giá              | `/api/reviews`        |
| Vận hành              | `/api/operations`     |

Socket.IO được dùng cho các sự kiện như khóa tài khoản, cập nhật tồn kho và đồng bộ giỏ hàng.

## Script hữu ích

### Backend

```bash
npm start          # Chạy backend bằng Node
npm run dev        # Chạy backend ở môi trường phát triển
npm run create-admin
npm run hash-password
npm test
```

### Frontend

```bash
npm run dev        # Chạy Vite development server
npm run build      # Build production
npm run preview    # Preview bản build
npm run lint       # Chạy ESLint
```

## Kiểm thử và build

Backend sử dụng Node.js test runner:

```bash
cd backend
npm test
```

Kiểm tra frontend và tạo bundle production:

```bash
cd frontend
npm run lint
npm run build
```

## Giao diện minh họa

### Trang khách hàng

![Trang chủ](https://github.com/user-attachments/assets/57499c06-7d0e-45eb-8b0d-5c04b5cdc0d1)

![Giỏ hàng](https://github.com/user-attachments/assets/6be0cf5d-001a-4411-8331-aed9e2de6075)

![Thanh toán](https://github.com/user-attachments/assets/81ad62c3-f251-4dea-a694-63752a3e81ce)

### Trang quản trị

![Dashboard](https://github.com/user-attachments/assets/392b9ed3-d51a-4546-97c6-221486df73b6)

![Quản lý sản phẩm](https://github.com/user-attachments/assets/18619044-7853-4db9-ab4a-a684cbcb9bd2)

![Quản lý đơn hàng](https://github.com/user-attachments/assets/4a48a974-af91-41f3-aeb6-ccf37576e4c7)

## Bảo mật và lưu ý triển khai

- Tạo JWT secret riêng, dài và ngẫu nhiên cho từng môi trường.
- Không commit `.env`, khóa API hoặc thông tin Cloudinary.
- Cấu hình CORS và domain Socket.IO theo domain triển khai thực tế.
- Dùng HTTPS trong production để bảo vệ cookie và Access Token.
- Sao lưu cơ sở dữ liệu trước khi thay đổi schema hoặc cập nhật dữ liệu.
- Kiểm tra lại quyền truy cập của từng vai trò trước khi triển khai công khai.
