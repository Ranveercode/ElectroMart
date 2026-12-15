const express = require("express");
const { handleChat, getChatHistory } = require("../controllers/aiController");
const { protect, optionalProtect } = require("../middlewares/authMiddleware");

const router = express.Router();

router.post("/chat", optionalProtect, handleChat);
router.get("/history", protect, getChatHistory);

module.exports = router;
