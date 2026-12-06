const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const multer = require("multer");
const logger = require("../utils/logger");

const redactCredentials = (message) => {
  let safeMessage = String(message || "Unknown upload error");
  for (const secret of [
    process.env.CLOUDINARY_API_SECRET,
    process.env.CLOUDINARY_API_KEY,
  ]) {
    if (secret) safeMessage = safeMessage.split(secret).join("[redacted]");
  }
  return safeMessage;
};

function handleUploadError(error, req, res) {
  const requestId = req.requestId || null;
  const isMulterError = error instanceof multer.MulterError;
  const isInvalidCloudName = /invalid cloud[_ ]name/i.test(error.message || "");
  const isCloudinaryAuthError =
    Number(error.http_code || error.statusCode) === 401;
  const status = isMulterError
    ? error.code === "LIMIT_FILE_SIZE"
      ? 413
      : 400
    : 502;
  const message = isMulterError
    ? error.code === "LIMIT_FILE_SIZE"
      ? "Ảnh vượt quá dung lượng tối đa 5 MB."
      : "File ảnh không hợp lệ hoặc không đúng trường tải lên."
    : isInvalidCloudName
      ? "CLOUDINARY_CLOUD_NAME không hợp lệ. Hãy dùng đúng Cloud name trong Cloudinary Dashboard → Account Details, không phải tên cửa hàng."
    : isCloudinaryAuthError
      ? "Cloudinary trả 401: API key/secret không hợp lệ, không cùng tài khoản, hoặc backend đang dùng cấu hình cũ. Hãy cập nhật CLOUDINARY_* rồi khởi động lại backend."
      : "Không thể tải ảnh lên Cloudinary. Vui lòng thử lại sau.";

  logger.error({
    event: "product.image_upload_failed",
    requestId,
    errorName: error.name || "Error",
    errorCode: error.code || null,
    cloudinaryStatus: error.http_code || error.statusCode || null,
    error: redactCredentials(error.message),
  });

  return res.status(status).json({ message, requestId });
}

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "TechZone/Products",
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
});

module.exports = {
  single: (fieldName) => (req, res, next) => {
    const configured = [
      process.env.CLOUDINARY_CLOUD_NAME,
      process.env.CLOUDINARY_API_KEY,
      process.env.CLOUDINARY_API_SECRET,
    ].every(Boolean);

    if (!configured) {
      return res.status(503).json({
        message: "Chức năng tải ảnh chưa được cấu hình Cloudinary.",
      });
    }

    return upload.single(fieldName)(req, res, (error) => {
      if (!error) return next();
      return handleUploadError(error, req, res);
    });
  },
  handleUploadError,
};
