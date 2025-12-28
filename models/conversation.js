const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema(
    {
        participants: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User',
                required: true,
            },
        ],
        lastMessage: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Message',
            default: null,
        },
        isGroup: {
            type: Boolean,
            default: false,
        },
        groupName: {
            type: String,
            default: null,
        },
        createdAt: {
            type: Date,
            default: Date.now,
        },
        updatedAt: {
            type: Date,
            default: Date.now,
        },
    },
    { timestamps: true }
);

// Method to add a participant to the conversation
conversationSchema.methods.addParticipant = async function (userId) {
    if (!this.participants.includes(userId)) {
        this.participants.push(userId);
        await this.save();
    }
};

// Method to remove a participant from the conversation
conversationSchema.methods.removeParticipant = async function (userId) {
    this.participants = this.participants.filter(participant => participant.toString() !== userId.toString());
    await this.save();
};

// Method to update the last message in the conversation
conversationSchema.methods.updateLastMessage = async function (messageId) {
    this.lastMessage = messageId;
    this.updatedAt = new Date();
    await this.save();
};

module.exports = mongoose.model('Conversation', conversationSchema);