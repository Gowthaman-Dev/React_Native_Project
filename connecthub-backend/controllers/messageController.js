import Message from '../models/Message.js';

function getRoomId(user1, user2) {
  const ids = [user1, user2].sort();
  return `room_${ids[0]}_${ids[1]}`;
}

export const getMessages = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.id;
    const messages = await Message.find({
      $or: [
        { senderId: currentUserId, receiverId: userId },
        { senderId: userId, receiverId: currentUserId },
      ],
    })
      .sort({ createdAt: 1 })
      .populate('senderId', '_id name email profilePic')
      .populate('receiverId', '_id name email profilePic');
    res.json(messages);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const editMessage = async (req, res) => {
  try {
    const { text } = req.body;
    const message = await Message.findById(req.params.id);
    if (!message) return res.status(404).json({ message: 'Message not found' });
    if (message.senderId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    message.text = text;
    message.edited = true;
    message.editedAt = new Date();
    await message.save();
    const updated = await Message.findById(message._id)
      .populate('senderId', '_id name email profilePic')
      .populate('receiverId', '_id name email profilePic');
    const io = req.app.get('io');
    const roomId = getRoomId(message.senderId, message.receiverId);
    io.to(roomId).emit('message-edited', updated);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const forwardMessage = async (req, res) => {
  try {
    const { messageId, targetUserId } = req.body;
    const original = await Message.findById(messageId);
    if (!original) return res.status(404).json({ message: 'Original message not found' });
    const newMessage = await Message.create({
      senderId: req.user.id,
      receiverId: targetUserId,
      text: original.text,
      delivered: false,
      seen: false,
    });
    const populated = await Message.findById(newMessage._id)
      .populate('senderId', '_id name email profilePic')
      .populate('receiverId', '_id name email profilePic');
    const io = req.app.get('io');
    const roomId = getRoomId(req.user.id, targetUserId);
    io.to(roomId).emit('receiveMessage', populated);
    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};