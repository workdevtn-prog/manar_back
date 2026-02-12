const db = require('../config/database');

// Get conversations list for current user
const getConversations = async (req, res) => {
  try {
    const { id: userId, role } = req.user;

    let conversations = [];

    if (role === 'wakil') {
      // Wakil only sees "Al Manar Agent" conversation
      const [messages] = await db.query(`
        SELECT 
          'al_manar' as conversation_with,
          'Al Manar Agent' as conversation_name,
          MAX(created_at) as last_message_time,
          COUNT(CASE WHEN is_read = FALSE AND receiver_id = ? THEN 1 END) as unread_count
        FROM messages
        WHERE (sender_id = ? AND sender_role = 'wakil') 
           OR (receiver_id = ? AND receiver_role = 'wakil')
        GROUP BY conversation_with
      `, [userId, userId, userId]);
      
      conversations = messages;
    } else if (role === 'checker' || role === 'amaliyat' || role === 'admin') {
      // Get all conversations with wakils (show as wakil names)
      const [wakilConversations] = await db.query(`
        SELECT DISTINCT
          u.id as conversation_id,
          u.full_name as conversation_name,
          'wakil' as conversation_role,
          (SELECT MAX(created_at) FROM messages 
           WHERE (sender_id = u.id AND sender_role = 'wakil')
              OR (receiver_id = u.id AND receiver_role = 'wakil')) as last_message_time,
          (SELECT COUNT(*) FROM messages 
           WHERE receiver_id = ? AND sender_id = u.id AND is_read = FALSE) as unread_count
        FROM messages m
        JOIN users u ON (m.sender_id = u.id AND m.sender_role = 'wakil') 
                     OR (m.receiver_id = u.id AND m.receiver_role = 'wakil')
        WHERE u.role = 'wakil'
      `, [userId]);

      // Get conversations with other staff members (checker/amaliyat/admin)
      const [staffConversations] = await db.query(`
        SELECT DISTINCT
          u.id as conversation_id,
          u.full_name as conversation_name,
          u.role as conversation_role,
          (SELECT MAX(created_at) FROM messages 
           WHERE (sender_id = ? AND receiver_id = u.id)
              OR (sender_id = u.id AND receiver_id = ?)) as last_message_time,
          (SELECT COUNT(*) FROM messages 
           WHERE receiver_id = ? AND sender_id = u.id AND is_read = FALSE) as unread_count
        FROM users u
        WHERE u.role IN ('checker', 'amaliyat', 'admin') AND u.id != ?
      `, [userId, userId, userId, userId]);

      conversations = [...wakilConversations, ...staffConversations].sort((a, b) => 
        new Date(b.last_message_time) - new Date(a.last_message_time)
      );
    }

    res.json({ success: true, data: conversations });
  } catch (error) {
    console.error('Error getting conversations:', error);
    res.status(500).json({ success: false, message: 'Failed to get conversations' });
  }
};

// Get messages for a specific conversation
const getMessages = async (req, res) => {
  try {
    const { id: userId, role } = req.user;
    const { conversationId, conversationRole } = req.params;

    let messages = [];

    if (role === 'wakil') {
      // Wakil sees all messages from Al Manar (checker/amaliyat/admin)
      // Group by created_at and message_text to show each message only once
      const [rows] = await db.query(`
        SELECT 
          MIN(m.id) as id,
          m.sender_id,
          m.sender_role,
          m.receiver_id,
          m.receiver_role,
          m.message_text,
          m.message_type,
          m.file_url,
          m.is_read,
          m.created_at,
          m.read_at,
          u.full_name as sender_name,
          'Al Manar Agent' as display_sender_name
        FROM messages m
        JOIN users u ON m.sender_id = u.id
        WHERE (m.sender_id = ? AND m.sender_role = 'wakil')
           OR (m.receiver_id = ? AND m.receiver_role = 'wakil')
        GROUP BY m.created_at, m.message_text, m.sender_id, m.message_type, m.file_url
        ORDER BY m.created_at ASC
      `, [userId, userId]);
      
      messages = rows;
    } else {
      // Staff sees actual sender names
      if (conversationRole === 'wakil') {
        // Messages with wakil - show ALL messages between this wakil and ANY staff member
        // Group wakil messages to avoid duplicates (wakil sends create 3 messages)
        const [rows] = await db.query(`
          SELECT 
            MIN(m.id) as id,
            m.sender_id,
            m.sender_role,
            m.receiver_id,
            m.receiver_role,
            m.message_text,
            m.message_type,
            m.file_url,
            m.is_read,
            m.created_at,
            m.read_at,
            u.full_name as sender_name,
            u.role as sender_role_name
          FROM messages m
          JOIN users u ON m.sender_id = u.id
          WHERE (m.sender_id = ? AND m.sender_role = 'wakil')
             OR (m.receiver_id = ? AND m.receiver_role = 'wakil')
          GROUP BY m.created_at, m.message_text, m.sender_id, m.message_type, m.file_url, m.sender_role
          ORDER BY m.created_at ASC
        `, [conversationId, conversationId]);
        
        messages = rows;
        
        // Mark only messages addressed to current user as read
        await db.query(`
          UPDATE messages 
          SET is_read = TRUE, read_at = NOW()
          WHERE receiver_id = ? AND sender_id = ? AND is_read = FALSE
        `, [userId, conversationId]);
      } else {
        // Messages with other staff
        const [rows] = await db.query(`
          SELECT 
            m.*,
            u.full_name as sender_name
          FROM messages m
          JOIN users u ON m.sender_id = u.id
          WHERE (m.sender_id = ? AND m.receiver_id = ?)
             OR (m.sender_id = ? AND m.receiver_id = ?)
          ORDER BY m.created_at ASC
        `, [userId, conversationId, conversationId, userId]);
        
        messages = rows;
        
        // Mark messages as read
        await db.query(`
          UPDATE messages 
          SET is_read = TRUE, read_at = NOW()
          WHERE receiver_id = ? AND sender_id = ? AND is_read = FALSE
        `, [userId, conversationId]);
      }
    }

    // Mark messages as read for wakil (all messages from staff)
    if (role === 'wakil') {
      await db.query(`
        UPDATE messages 
        SET is_read = TRUE, read_at = NOW()
        WHERE receiver_id = ? AND receiver_role = 'wakil' AND is_read = FALSE
      `, [userId]);
    }

    res.json({ success: true, data: messages });
  } catch (error) {
    console.error('Error getting messages:', error);
    res.status(500).json({ success: false, message: 'Failed to get messages' });
  }
};

// Send a new message
const sendMessage = async (req, res) => {
  try {
    const { id: senderId, role: senderRole } = req.user;
    const { receiverId, receiverRole, messageText, messageType } = req.body;
    const fileUrl = req.file ? `/uploads/${req.file.filename}` : null;

    if (senderRole === 'wakil') {
      // Wakil sends to Al Manar - creates messages for all checker/amaliyat/admin
      const [staffUsers] = await db.query(`
        SELECT id, role FROM users 
        WHERE role IN ('checker', 'amaliyat', 'admin')
      `);

      for (const user of staffUsers) {
        await db.query(`
          INSERT INTO messages (sender_id, sender_role, receiver_id, receiver_role, message_text, message_type, file_url)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [senderId, senderRole, user.id, user.role, messageText, messageType || 'text', fileUrl]);
      }

      res.json({ success: true, message: 'Message sent to Al Manar team' });
    } else {
      // Staff sends direct message
      await db.query(`
        INSERT INTO messages (sender_id, sender_role, receiver_id, receiver_role, message_text, message_type, file_url)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [senderId, senderRole, receiverId, receiverRole, messageText, messageType || 'text', fileUrl]);

      res.json({ success: true, message: 'Message sent successfully' });
    }
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ success: false, message: 'Failed to send message' });
  }
};

// Get unread message count
const getUnreadCount = async (req, res) => {
  try {
    const { id: userId } = req.user;

    const [result] = await db.query(`
      SELECT COUNT(*) as count FROM messages
      WHERE receiver_id = ? AND is_read = FALSE
    `, [userId]);

    res.json({ success: true, data: { count: result[0].count } });
  } catch (error) {
    console.error('Error getting unread count:', error);
    res.status(500).json({ success: false, message: 'Failed to get unread count' });
  }
};

// Get available contacts for staff (to choose who to message)
const getAvailableContacts = async (req, res) => {
  try {
    const { id: userId, role } = req.user;

    if (role === 'wakil') {
      // Wakil can only contact Al Manar
      return res.json({ 
        success: true, 
        data: [{ id: 'al_manar', name: 'Al Manar Agent', role: 'al_manar' }] 
      });
    }

    // Staff can contact wakils and other staff
    const [contacts] = await db.query(`
      SELECT id, full_name as name, role, email
      FROM users
      WHERE id != ? AND role IN ('wakil', 'checker', 'amaliyat', 'admin')
      ORDER BY role, full_name
    `, [userId]);

    res.json({ success: true, data: contacts });
  } catch (error) {
    console.error('Error getting contacts:', error);
    res.status(500).json({ success: false, message: 'Failed to get contacts' });
  }
};

module.exports = {
  getConversations,
  getMessages,
  sendMessage,
  getUnreadCount,
  getAvailableContacts
};
