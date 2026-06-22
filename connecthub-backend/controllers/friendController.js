import FriendRequest from '../models/FriendRequest.js';
import User from '../models/User.js';

// @desc    Send friend request
// @route   POST /api/friends/send-request
export const sendRequest = async (req, res) => {
  try {
    const { receiverId } = req.body;
    const senderId = req.user.id;

    if (senderId === receiverId) {
      return res.status(400).json({ message: 'Cannot send request to yourself' });
    }

    // Check if receiver exists
    const receiver = await User.findById(receiverId);
    if (!receiver) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if request already exists
    const existing = await FriendRequest.findOne({
      $or: [
        { senderId, receiverId },
        { senderId: receiverId, receiverId: senderId },
      ],
    });

    if (existing) {
      if (existing.status === 'Pending') {
        return res.status(400).json({ message: 'Request already pending' });
      } else if (existing.status === 'Accepted') {
        return res.status(400).json({ message: 'Already friends' });
      } else if (existing.status === 'Rejected') {
        // If rejected, allow re-sending by updating the old request
        existing.status = 'Pending';
        await existing.save();
        return res.json({ message: 'Request re-sent' });
      }
    }

    const newRequest = await FriendRequest.create({ senderId, receiverId });
    res.status(201).json({ message: 'Friend request sent', request: newRequest });
  } catch (error) {
    console.error('❌ Send request error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get pending requests for logged-in user
// @route   GET /api/friends/requests
export const getRequests = async (req, res) => {
  try {
    const requests = await FriendRequest.find({
      receiverId: req.user.id,
      status: 'Pending',
    }).populate('senderId', '_id name email profilePic');

    res.json(requests);
  } catch (error) {
    console.error('❌ Get requests error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Accept friend request
// @route   PUT /api/friends/accept-request
export const acceptRequest = async (req, res) => {
  try {
    const { requestId } = req.body;
    const request = await FriendRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    // Ensure the logged-in user is the receiver
    if (request.receiverId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (request.status !== 'Pending') {
      return res.status(400).json({ message: 'Request is not pending' });
    }

    request.status = 'Accepted';
    await request.save();

    res.json({ message: 'Request accepted', request });
  } catch (error) {
    console.error('❌ Accept request error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Reject friend request
// @route   PUT /api/friends/reject-request
export const rejectRequest = async (req, res) => {
  try {
    const { requestId } = req.body;
    const request = await FriendRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (request.receiverId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (request.status !== 'Pending') {
      return res.status(400).json({ message: 'Request is not pending' });
    }

    request.status = 'Rejected';
    await request.save();

    res.json({ message: 'Request rejected', request });
  } catch (error) {
    console.error('❌ Reject request error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get friends list of logged-in user (with online status)
// @route   GET /api/friends
export const getFriends = async (req, res) => {
  try {
    const userId = req.user.id;

    // Find all accepted requests where user is either sender or receiver
    const requests = await FriendRequest.find({
      status: 'Accepted',
      $or: [{ senderId: userId }, { receiverId: userId }],
    })
      .populate('senderId', '_id name email profilePic isOnline lastSeen')   // ✅ include online fields
      .populate('receiverId', '_id name email profilePic isOnline lastSeen'); // ✅ include online fields

    // Extract the "other" user from each request
    const friends = requests.map((req) => {
      const isSender = req.senderId._id.toString() === userId;
      const friend = isSender ? req.receiverId : req.senderId;
      return friend;
    });

    // Remove duplicates (just in case)
    const uniqueFriends = [];
    const seen = new Set();
    for (const friend of friends) {
      if (!seen.has(friend._id.toString())) {
        seen.add(friend._id.toString());
        uniqueFriends.push(friend);
      }
    }

    res.json(uniqueFriends);
  } catch (error) {
    console.error('❌ Get friends error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};