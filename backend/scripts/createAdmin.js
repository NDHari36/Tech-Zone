require("dotenv").config();

const userService = require("../src/services/userService");
const db = require("../src/config/db");

async function createAdmin() {
  const { ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_USERNAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error(
      "Cần cấu hình ADMIN_USERNAME, ADMIN_EMAIL và ADMIN_PASSWORD trong backend/.env",
    );
  }

  const userId = await userService.createUser({
    username: ADMIN_USERNAME,
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    role_id: 1,
  });

  console.log(`Đã tạo tài khoản quản trị viên với ID ${userId}`);
}

createAdmin()
  .catch((error) => {
    console.error("Không thể tạo tài khoản quản trị viên:", error.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
