const mongoose = require('mongoose');

// filepath: D:/ProgramFiles/backend-codes/resendx/server/models/message.js

const messageSchema = new mongoose.Schema(
    {
        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Please provide a sender'],
        },
        recipient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Please provide a recipient'],
        },
        content: {
            type: String,
            required: [true, 'Please provide message content'],
            trim: true,
            maxlength: 5000,
        },
        messageType: {
            type: String,
            enum: ['text', 'image', 'file', 'audio'],
            default: 'text',
        },
        attachmentUrl: {
            type: String,
            default: null,
        },
        isRead: {
            type: Boolean,
            default: false,
        },
        readAt: {
            type: Date,
            default: null,
        },
        isEdited: {
            type: Boolean,
            default: false,
        },
        editedAt: {
            type: Date,
            default: null,
        },
        isDeleted: {
            type: Boolean,
            default: false,
        },
        deletedAt: {
            type: Date,
            default: null,
        },
        conversationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Conversation',
            required: true,
        },
    },
    { timestamps: true }
);

// Index for faster queries
messageSchema.index({ conversationId: 1, createdAt: -1 });
messageSchema.index({ sender: 1, recipient: 1 });

// Method to mark message as read
messageSchema.methods.markAsRead = async function () {
    this.isRead = true;
    this.readAt = new Date();
    return await this.save();
};

// Method to edit message
messageSchema.methods.editMessage = async function (newContent) {
    this.content = newContent;
    this.isEdited = true;
    this.editedAt = new Date();
    return await this.save();
};

// Method to soft delete message
messageSchema.methods.softDelete = async function () {
    this.isDeleted = true;
    this.deletedAt = new Date();
    return await this.save();
};

module.exports = mongoose.model('Message', messageSchema);