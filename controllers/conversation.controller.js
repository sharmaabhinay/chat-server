const Conversation = require('../models/conversation');
const User = require('../models/user');

exports.createConversation = async (req, res) => {
  try {
    const { participants = [], isGroup = false, groupName = null, recipientId } = req.body;
    const creatorId = req.user && req.user.id;

    // Build participants list
    const members = new Set((participants || []).map(String));
    if (recipientId) members.add(String(recipientId));
    if (creatorId) members.add(String(creatorId));

    if (members.size < 2) return res.status(400).json({ message: 'At least two participants required' });

    const participantArray = Array.from(members);

    // If not a group, check for existing one-on-one conversation
    if (!isGroup && participantArray.length === 2) {
      const candidates = await Conversation.find({ isGroup: false, participants: { $all: participantArray } });
      const existing = candidates.find(c => c.participants.length === 2);
      if (existing) return res.status(200).json({ conversation: existing });
    }

    const conv = await Conversation.create({ participants: participantArray, isGroup, groupName: isGroup ? groupName : null });
    await conv.populate('participants', 'username avatar');
    return res.status(201).json({ conversation: conv });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.getUserConversations = async (req, res) => {
  try {
    const userId = req.user && req.user.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const convs = await Conversation.find({ participants: userId })
      .sort({ updatedAt: -1 })
      .populate('lastMessage')
      .populate('participants', 'username avatar');

    return res.json({ conversations: convs });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.addParticipant = async (req, res) => {
  try {
    const userId = req.user && req.user.id;
    const { conversationId, userIdToAdd } = req.body;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    if (!conversationId || !userIdToAdd) return res.status(400).json({ message: 'conversationId and userIdToAdd required' });

    const conv = await Conversation.findById(conversationId);
    if (!conv) return res.status(404).json({ message: 'Conversation not found' });

    await conv.addParticipant(userIdToAdd);
    await conv.populate('participants', 'username avatar');
    return res.json({ conversation: conv });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.removeParticipant = async (req, res) => {
  try {
    const userId = req.user && req.user.id;
    const { conversationId, userIdToRemove } = req.body;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    if (!conversationId || !userIdToRemove) return res.status(400).json({ message: 'conversationId and userIdToRemove required' });

    const conv = await Conversation.findById(conversationId);
    if (!conv) return res.status(404).json({ message: 'Conversation not found' });

    await conv.removeParticipant(userIdToRemove);
    await conv.populate('participants', 'username avatar');
    return res.json({ conversation: conv });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.renameGroup = async (req, res) => {
  try {
    const { conversationId, groupName } = req.body;
    if (!conversationId || typeof groupName !== 'string') return res.status(400).json({ message: 'conversationId and groupName required' });

    const conv = await Conversation.findById(conversationId);
    if (!conv) return res.status(404).json({ message: 'Conversation not found' });
    if (!conv.isGroup) return res.status(400).json({ message: 'Not a group conversation' });

    conv.groupName = groupName;
    await conv.save();
    await conv.populate('participants', 'username avatar');
    return res.json({ conversation: conv });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.leaveConversation = async (req, res) => {
  try {
    const userId = req.user && req.user.id;
    const { conversationId } = req.body;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    if (!conversationId) return res.status(400).json({ message: 'conversationId required' });

    const conv = await Conversation.findById(conversationId);
    if (!conv) return res.status(404).json({ message: 'Conversation not found' });

    await conv.removeParticipant(userId);

    // If no participants left, remove conversation
    if (!conv.participants || conv.participants.length === 0) {
      await Conversation.findByIdAndDelete(conversationId);
      return res.json({ message: 'Left and conversation removed' });
    }

    await conv.populate('participants', 'username avatar');
    return res.json({ conversation: conv });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};
