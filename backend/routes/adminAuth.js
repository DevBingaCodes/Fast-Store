const express = require("express");

const {
  refreshAdminSession,
  logoutAdmin,
  checkAdminSession,
} = require("../controllers/adminAuth");
const { authAdminMiddleware } = require("../middleware/jwt");

const router = express.Router();

router.post("/refresh", refreshAdminSession);
router.post("/logout", logoutAdmin);
router.get("/check-session", authAdminMiddleware, checkAdminSession);

module.exports = router;
