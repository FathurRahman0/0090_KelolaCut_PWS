const express = require('express');
const router = express.Router();
const chatController = require('../controller/chatController');

/**
 * @swagger
 * /api/chat:
 *   post:
 *     summary: Kirim pesan ke Asisten AI KelolaCut (SSE Streaming)
 *     tags: [AI Chatbot]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - messages
 *             properties:
 *               messages:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     role:
 *                       type: string
 *                       example: user
 *                     content:
 *                       type: string
 *                       example: Jelaskan fitur utama KelolaCut dan jumlah data saat ini.
 *     responses:
 *       200:
 *         description: Respons streaming text/event-stream dari Gemini AI
 *       400:
 *         description: Format array messages tidak valid
 *       500:
 *         description: Gagal memproses respons AI
 */
router.post('/', chatController.chatStream);

module.exports = router;