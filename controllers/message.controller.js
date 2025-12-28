const Message = require('../models/message');
const Conversation = require('../models/conversation');

exports.sendMessage = async (req, res) => {
  try {
    const sender = req.user && req.user.id;
    const { recipient, content, messageType = 'text', attachmentUrl, conversationId } = req.body;
    if (!sender) return res.status(401).json({ message: 'Unauthorized' });
    if (!recipient || !content || !conversationId) return res.status(400).json({ message: 'recipient, content and conversationId required' });

    const message = await Message.create({ sender, recipient, content, messageType, attachmentUrl, conversationId });

    // Update conversation lastMessage
    try {
      const conv = await Conversation.findById(conversationId);
      if (conv) await conv.updateLastMessage(message._id);
    } catch (e) {
      // non-fatal: continue
    }

    await message.populate('sender', 'username avatar');
    return res.status(201).json({ message });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.getMessages = async (req, res) => {
  try {
    const userId = req.user && req.user.id;
    const conversationId = req.params.conversationId || req.query.conversationId;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    if (!conversationId) return res.status(400).json({ message: 'conversationId required' });

    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(200, parseInt(req.query.limit) || 50);
    const skip = (page - 1) * limit;

    const messages = await Message.find({ conversationId, isDeleted: false })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('sender', 'username avatar')
      .lean();

    return res.json({ messages, page, limit });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.markAsRead = async (req, res) => {
  try {
    const userId = req.user && req.user.id;
    const { messageId, conversationId } = req.body;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    if (messageId) {
      const msg = await Message.findById(messageId);
      if (!msg) return res.status(404).json({ message: 'Message not found' });
      if (String(msg.recipient) !== String(userId)) return res.status(403).json({ message: 'Forbidden' });
      await msg.markAsRead();
      return res.json({ message: 'Marked as read', msg });
    }

    if (conversationId) {
      const result = await Message.updateMany({ conversationId, recipient: userId, isRead: false }, { $set: { isRead: true, readAt: new Date() } });
      return res.json({ message: 'Marked conversation messages as read', modifiedCount: result.nModified || result.modifiedCount });
    }

    return res.status(400).json({ message: 'messageId or conversationId required' });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.editMessage = async (req, res) => {
  try {
    const userId = req.user && req.user.id;
    const { messageId, newContent } = req.body;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    if (!messageId || typeof newContent !== 'string') return res.status(400).json({ message: 'messageId and newContent required' });

    const msg = await Message.findById(messageId);
    if (!msg) return res.status(404).json({ message: 'Message not found' });
    if (String(msg.sender) !== String(userId)) return res.status(403).json({ message: 'Only sender can edit message' });
    if (msg.isDeleted) return res.status(400).json({ message: 'Cannot edit deleted message' });

    const edited = await msg.editMessage(newContent);
    await edited.populate('sender', 'username avatar');
    return res.json({ message: 'Message edited', edited });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.deleteMessage = async (req, res) => {
  try {
    const userId = req.user && req.user.id;
    const { messageId } = req.body;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    if (!messageId) return res.status(400).json({ message: 'messageId required' });

    const msg = await Message.findById(messageId);
    if (!msg) return res.status(404).json({ message: 'Message not found' });
    if (String(msg.sender) !== String(userId)) return res.status(403).json({ message: 'Only sender can delete message' });

    await msg.softDelete();
    return res.json({ message: 'Message deleted' });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};
