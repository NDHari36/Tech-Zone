const Review = require("../models/reviewModel");

const invalidRequest = (message) => {
  const error = new Error(message);
  error.status = 400;
  return error;
};

const parsePositiveInteger = (value, fallback, fieldName, maximum) => {
  if (value === undefined || value === null || value === "") return fallback;

  const number = Number(value);
  if (
    !Number.isSafeInteger(number) ||
    number < 1 ||
    (maximum && number > maximum)
  ) {
    throw invalidRequest(`${fieldName} không hợp lệ.`);
  }

  return number;
};

class ReviewService {
  static parseManagementFilters(query = {}) {
    const search = query.search === undefined ? "" : query.search;
    if (typeof search !== "string" || search.trim().length > 100) {
      throw invalidRequest("Từ khóa tìm kiếm không hợp lệ.");
    }

    const rating =
      query.rating === undefined ||
      query.rating === "" ||
      query.rating === "all"
        ? null
        : Number(query.rating);
    if (
      rating !== null &&
      (!Number.isInteger(rating) || rating < 1 || rating > 5)
    ) {
      throw invalidRequest("Mức đánh giá không hợp lệ.");
    }

    let visibility = null;
    if (
      query.visibility !== undefined &&
      query.visibility !== "" &&
      query.visibility !== "all"
    ) {
      if (query.visibility === "visible") visibility = 1;
      else if (query.visibility === "hidden") visibility = 0;
      else throw invalidRequest("Trạng thái hiển thị không hợp lệ.");
    }

    return {
      search: search.trim(),
      rating,
      visibility,
      page: parsePositiveInteger(query.page, 1, "Trang"),
      limit: parsePositiveInteger(query.limit, 10, "Số dòng", 100),
    };
  }

  static async getManagementReviews(query) {
    return Review.listForManagement(this.parseManagementFilters(query));
  }

  static async setVisibility(id, isVisible) {
    const reviewId = Number(id);
    if (!Number.isSafeInteger(reviewId) || reviewId < 1) {
      throw invalidRequest("Mã đánh giá không hợp lệ.");
    }

    let visibility;
    if (typeof isVisible === "boolean") {
      visibility = isVisible ? 1 : 0;
    } else if (isVisible === 0 || isVisible === 1) {
      visibility = isVisible;
    } else {
      throw invalidRequest("Trạng thái hiển thị không hợp lệ.");
    }

    const updated = await Review.setVisibility(reviewId, visibility);
    if (!updated) {
      const error = new Error("Không tìm thấy đánh giá.");
      error.status = 404;
      throw error;
    }

    return { id: reviewId, is_visible: visibility };
  }
}

module.exports = ReviewService;
