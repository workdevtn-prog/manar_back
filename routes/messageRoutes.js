const express = require('express');
const router = express.Router();
const {
  getConversations,
  getMessages,
  sendMessage,
  getUnreadCount,
  getAvailableContacts
} = require('../controllers/messageController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(protect);

// Get all conversations for current user
router.get('/conversations', getConversations);

// Get messages for specific conversation
router.get('/conversation/:conversationId/:conversationRole', getMessages);

// Send a message (with optional file upload)
router.post('/', upload.single('file'), sendMessage);

// Get unread message count
router.get('/unread-count', getUnreadCount);

// Get available contacts
router.get('/contacts', getAvailableContacts);

module.exports = router;
