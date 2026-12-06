const Coupon = require("../models/couponModel");

class CouponService {
  static calculateDiscount(coupon, subtotal) {
    const value = Number(coupon.value);
    if (!Number.isFinite(value) || value <= 0) {
      throw new Error("Giá trị mã giảm giá không hợp lệ.");
    }

    let discountAmount;

    if (coupon.type === "percent") {
      if (value > 100) {
        throw new Error("Phần trăm giảm giá không được vượt quá 100%.");
      }
      discountAmount = (subtotal * value) / 100;
    } else if (coupon.type === "fixed") {
      discountAmount = value;
    } else {
      throw new Error("Loại mã giảm giá không hợp lệ.");
    }

    return Math.min(Math.round(discountAmount * 100) / 100, subtotal);
  }

  static async validateCoupon(code, subtotal, userId) {
    const orderSubtotal = Number(subtotal);
    if (!Number.isFinite(orderSubtotal) || orderSubtotal < 0) {
      throw new Error("Tổng tiền đơn hàng không hợp lệ.");
    }

    const coupon = await Coupon.findByCode(code);

    if (!coupon) {
      throw new Error("Mã giảm giá không tồn tại hoặc đã hết hạn.");
    }

    if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) {
      throw new Error("Mã giảm giá này đã hết lượt sử dụng.");
    }

    if (coupon.min_order !== null && orderSubtotal < Number(coupon.min_order)) {
      const minOrderFormatted = new Intl.NumberFormat("vi-VN").format(
        Number(coupon.min_order),
      );

      throw new Error(
        `Đơn hàng tối thiểu ${minOrderFormatted}đ để dùng mã này.`,
      );
    }

    if (userId) {
      const used = await Coupon.checkUserUsedCoupon(userId, coupon.id);

      if (used) {
        throw new Error(
          "Bạn đã sử dụng mã giảm giá này cho một đơn hàng khác rồi.",
        );
      }
    }

    return coupon;
  }

  static async applyCoupon(code, subtotal, userId) {
    const coupon = await this.validateCoupon(code, subtotal, userId);

    const orderSubtotal = Number(subtotal);
    const discountAmount = this.calculateDiscount(coupon, orderSubtotal);

    return {
      couponId: coupon.id,
      code: coupon.code,
      discountAmount,
      newTotal: orderSubtotal - discountAmount,
    };
  }

  static async getAllCoupons(userId) {
    return Coupon.getAllActiveCoupons(userId);
  }
}

module.exports = CouponService;
