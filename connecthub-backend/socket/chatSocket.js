import Message from '../models/Message.js';
import User from '../models/User.js';
import { userSockets } from './index.js';

function getRoomId(user1, user2) {
  const ids = [user1, user2].sort();
  return `room_${ids[0]}_${ids[1]}`;
}

function findSocketIdByUserId(userId) {
  return userSockets.get(userId) || null;
}

export const setupChatSocket = (io, socket) => {
  const userId = socket.userId;

  // --- Online status ---
  (async () => {
    try {
      await User.findByIdAndUpdate(userId, { isOnline: true, lastSeen: new Date() });
      socket.broadcast.emit('user-online', { userId });
    } catch (err) {
      console.error('Online status error:', err);
    }
  })();

  // --- Chat events ---
  socket.on('join-room', ({ senderId, receiverId }) => {
    const roomId = getRoomId(senderId, receiverId);
    socket.join(roomId);
  });

  socket.on('sendMessage', async ({ senderId, receiverId, text }) => {
    try {
      // Create message with delivered: false by default
      const message = await Message.create({ senderId, receiverId, text, seen: false, delivered: false });
      const populated = await Message.findById(message._id)
        .populate('senderId', 'name email profilePic isOnline lastSeen')
        .populate('receiverId', 'name email profilePic isOnline lastSeen');
      const roomId = getRoomId(senderId, receiverId);
      io.to(roomId).emit('receiveMessage', populated);
    } catch (error) {
      socket.emit('message-error', { error: error.message });
    }
  });

  socket.on('typing', ({ senderId, receiverId }) => {
    const roomId = getRoomId(senderId, receiverId);
    socket.to(roomId).emit('typing', { senderId, isTyping: true });
  });

  socket.on('stop-typing', ({ senderId, receiverId }) => {
    const roomId = getRoomId(senderId, receiverId);
    socket.to(roomId).emit('typing', { senderId, isTyping: false });
  });

  socket.on('seen', async ({ senderId, receiverId, messageId }) => {
    try {
      await Message.findByIdAndUpdate(messageId, { seen: true });
      const roomId = getRoomId(senderId, receiverId);
      io.to(roomId).emit('seen-message', { messageId, seen: true });
    } catch (error) {
      console.error('Seen error:', error);
    }
  });

  // --- Message delivered (by receiver) ---
  socket.on('message-delivered', async ({ messageId, senderId, receiverId }) => {
    try {
      await Message.findByIdAndUpdate(messageId, { delivered: true });
      const senderSocketId = findSocketIdByUserId(senderId);
      if (senderSocketId) {
        io.to(senderSocketId).emit('message-delivered', { messageId });
      }
    } catch (error) {
      console.error('Delivered error:', error);
    }
  });

  // --- Disconnect ---
  socket.on('disconnect', async () => {
    try {
      await User.findByIdAndUpdate(userId, { isOnline: false, lastSeen: new Date() });
      socket.broadcast.emit('user-offline', { userId });
    } catch (err) {
      console.error('Disconnect error:', err);
    }
  });
};