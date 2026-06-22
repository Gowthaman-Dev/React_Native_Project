import mongoose from 'mongoose';

const FriendRequestSchema = new mongoose.Schema(
  {
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Rejected'],
      default: 'Pending',
    },
  },
  { timestamps: true }
);

// Ensure a user cannot send multiple pending requests to the same person
FriendRequestSchema.index({ senderId: 1, receiverId: 1 }, { unique: true });

export default mongoose.model('FriendRequest', FriendRequestSchema);