const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const config = require("../config/env");

const uploadDir = path.resolve(config.uploadDir);
fs.mkdirSync(uploadDir, { recursive: true });

const ALLOWED = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  // Random name: the client's file name is never used, so no path tricks or overwrites
  filename: (req, file, cb) =>
    cb(null, crypto.randomBytes(16).toString("hex") + ALLOWED[file.mimetype]),
});

const upload = multer({
  storage,
  limits: { fileSize: config.maxUploadBytes, files: 1, fields: 20 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED[file.mimetype]) {
      const err = new Error("Only JPEG, PNG or WebP images are allowed.");
      err.code = "BAD_FILE_TYPE";
      return cb(err);
    }
    cb(null, true);
  },
}).single("profile_picture");

// The mimetype is sent by the client and can be faked, so also check the real file bytes
function looksLikeImage(filePath) {
  const buf = Buffer.alloc(12);
  const fd = fs.openSync(filePath, "r");
  fs.readSync(fd, buf, 0, 12, 0);
  fs.closeSync(fd);
  const jpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const png = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const webp = buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP";
  return jpeg || png || webp;
}

// Delete a stored file safely (basename stops "../" tricks)
function removeFile(file) {
  if (!file) return;
  fs.unlink(path.join(uploadDir, path.basename(file)), () => {});
}

function uploadProfilePicture(req, res, next) {
  upload(req, res, (err) => {
    if (err) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({ status: false, message: "Image is too large. Maximum size is 2 MB." });
      }
      if (err instanceof multer.MulterError || err.code === "BAD_FILE_TYPE") {
        return res.status(400).json({ status: false, message: err.message });
      }
      return next(err);
    }
    if (req.file && !looksLikeImage(req.file.path)) {
      removeFile(req.file.filename);
      return res.status(400).json({ status: false, message: "File content is not a valid image." });
    }
    next();
  });
}

module.exports = { uploadProfilePicture, removeFile, uploadDir };