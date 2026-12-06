const bcrypt = require("bcryptjs");
const User = require("../models/userModel");

class UserService {
  static async getUserByUsername(username) {
    return await User.findByUsername(username);
  }

  static async getProfile(userId) {
    const user = await User.getProfile(userId);
    if (!user) throw new Error("Không tìm thấy user");
    return user;
  }

  static async createUser(data) {
    const { username, email, password, full_name, phone, role_id } = data;

    if (!username || !email || !password) {
      throw new Error("Thiếu dữ liệu");
    }
    if (role_id !== undefined && ![1, 2, 3].includes(Number(role_id))) {
      throw new Error("Vai trò người dùng không hợp lệ");
    }
    if (password.length < 6) {
      throw new Error("Mật khẩu phải có ít nhất 6 ký tự");
    }

    const existedUsername = await User.findByUsername(username);
    if (existedUsername) throw new Error("Username đã tồn tại");

    const existedEmail = await User.findByEmail(email);
    if (existedEmail) throw new Error("Email đã tồn tại");

    const hash = await bcrypt.hash(password, 10);

    return await User.create({
      username,
      email,
      password_hash: hash,
      full_name,
      phone,
      role_id,
    });
  }

  static async updatePassword(userId, passwordHash) {
    return await User.updatePassword(userId, passwordHash);
  }

  static async updateProfile(userId, data) {
    const { email } = data;

    if (email) {
      const existing = await User.findByEmail(email);
      if (existing && existing.id !== userId) {
        throw new Error("Email đã tồn tại");
      }
    }

    return await User.updateProfile(userId, data);
  }

  static async changePassword(
    userId,
    { password, newPassword, confirmPassword },
  ) {
    if (!password || !newPassword || !confirmPassword) {
      throw new Error("Thiếu dữ liệu");
    }

    if (newPassword !== confirmPassword) {
      throw new Error("Mật khẩu xác nhận không khớp");
    }
    if (newPassword.length < 6) {
      throw new Error("Mật khẩu mới phải có ít nhất 6 ký tự");
    }

    const user = await User.getById(userId);
    if (!user) throw new Error("User không tồn tại");

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) throw new Error("Sai mật khẩu cũ");

    const hash = await bcrypt.hash(newPassword, 10);

    return await User.updatePassword(userId, hash);
  }

  static async getAllUsers() {
    return await User.getAll();
  }
  static async getUserById(id) {
    return await User.getById(id);
  }
  static async updateUser(userId, data, io) {
    if (data.role_id !== undefined && ![1, 2, 3].includes(Number(data.role_id))) {
      throw new Error("Vai trò người dùng không hợp lệ");
    }

    const result = await User.updateAdmin(userId, data);
    if (!data.is_active) {
      if (io) {
        io.to(`user_${userId}`).emit("force_logout");
      }
    }

    return result;
  }

  static async deleteUser(userId, io) {
    const ok = await User.delete(userId);

    if (!ok) {
      throw new Error("Không tìm thấy user");
    }

    if (io) {
      io.to(`user_${userId}`).emit("force_logout");
    }

    return true;
  }

  static async getStaffProductPermissions(employeeId) {
    const id = Number(employeeId);
    if (!Number.isSafeInteger(id) || id <= 0) {
      const error = new Error("Mã nhân viên không hợp lệ");
      error.status = 400;
      throw error;
    }
    return User.getStaffProductPermissions(id);
  }

  static async setStaffProductPermissions(employeeId, data, grantedBy) {
    const id = Number(employeeId);
    if (!Number.isSafeInteger(id) || id <= 0) {
      const error = new Error("Mã nhân viên không hợp lệ");
      error.status = 400;
      throw error;
    }
    const productIds = data?.product_ids;
    if (
      !Array.isArray(productIds) ||
      productIds.some(
        (id) => !Number.isSafeInteger(Number(id)) || Number(id) <= 0,
      )
    ) {
      const error = new Error("Danh sách sản phẩm không hợp lệ");
      error.status = 400;
      throw error;
    }

    const normalizedIds = productIds.map(Number);
    if (new Set(normalizedIds).size !== normalizedIds.length) {
      const error = new Error("Danh sách sản phẩm có ID trùng lặp");
      error.status = 400;
      throw error;
    }

    return User.setStaffProductPermissions(
      id,
      normalizedIds,
      grantedBy,
    );
  }
}

module.exports = UserService;
