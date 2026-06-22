import User from '../models/User.js';

// @desc    Search users by name or email (exclude logged-in user)
// @route   GET /api/users/search?search=query
export const searchUsers = async (req, res) => {
  try {
    const { search } = req.query;
    if (!search || search.trim() === '') {
      return res.json([]);
    }

    const regex = new RegExp(search, 'i');
    const users = await User.find({
      _id: { $ne: req.user.id },
      $or: [{ name: regex }, { email: regex }],
    }).select('_id name email profilePic');

    res.json(users);
  } catch (error) {
    console.error('❌ Search error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get user by ID
// @route   GET /api/users/:id
export const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    console.error('❌ Get user error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get all users except the current user
// @route   GET /api/users/all
export const getAllUsers = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const users = await User.find({ _id: { $ne: currentUserId } })
      .select('_id name email profilePic');
    res.json(users);
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};