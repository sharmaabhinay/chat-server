const User = require('../models/user.model.js');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// Note: These handlers assume an authentication middleware sets `req.user` with the
// authenticated user's id in `req.user.id` for protected routes.

exports.register = async (req, res) => {
  try {
    const { username, email, password, avatar, bio } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ message: 'username, email and password are required' });
    }
    const existing = await User.findOne({ $or: [{ email }, { username }] });
    if (existing) return res.status(409).json({ message: 'User already exists' });
    // encrypt password before saving
    let hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ username, email, password: hashed });
    return res.status(201).json({ user: user.toJSON() });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password required' });

    const user = await User.findOne({ email }).select('+password');
    if (!user) return res.status(401).json({ message: 'user not exist' });

    // decrypt and compare password
    const isMatch = await bcrypt.compare(password, user.password);
    
    if (!isMatch) return res.status(401).json({ message: 'incorrect password' });

    // No token implementation here — return user profile. Integrate JWT in auth layer if needed.
    let token =  await jwt.sign({
      id:user._id,
      email:user.email,
    },process.env.JWT_SECRET,{expiresIn:'7d'})


    return res.json({ user: user.toJSON(), token });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.verifyToken = async (req,res)=> {
  try {
    if(!req.user.id){return res.status(401).json({message:'Unauthorized'});};
    const user = await User.findById(req.user.id).select('-password');
    if(!user){return res.status(404).json({message:'User not found'});} 
    return res.status(200).json({user});
  } catch (error) {
        return res.status(500).json({ message: err.message });
  }
}

exports.getProfile = async (req, res) => {
  try {
    const id = req.params.id || (req.user && req.user.id);
    if (!id) return res.status(400).json({ message: 'User id is required' });

    const user = await User.findById(id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });

    return res.json({ user });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const id = req.params.id || (req.user && req.user.id);
    if (!id) return res.status(400).json({ message: 'User id is required' });

    const allowed = ['username', 'email', 'avatar', 'bio', 'status', 'password'];
    const updates = {};
    allowed.forEach((k) => {
      if (typeof req.body[k] !== 'undefined') updates[k] = req.body[k];
    });

    const user = await User.findById(id).select('+password');
    if (!user) return res.status(404).json({ message: 'User not found' });

    Object.assign(user, updates);
    await user.save();

    return res.json({ user: user.toJSON() });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.addFriend = async (req, res) => {
  try {
    const userId = req.user && req.user.id;
    const { friendId } = req.body;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    if (!friendId) return res.status(400).json({ message: 'friendId required' });
    if (userId === friendId) return res.status(400).json({ message: 'Cannot friend yourself' });

    const user = await User.findById(userId);
    const friend = await User.findById(friendId);
    if (!user || !friend) return res.status(404).json({ message: 'User not found' });

    if (!user.friends.includes(friendId)) user.friends.push(friendId);
    if (!friend.friends.includes(userId)) friend.friends.push(userId);

    await user.save();
    await friend.save();

    return res.json({ message: 'Friend added', user: user.toJSON() });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.blockUser = async (req, res) => {
  try {
    const userId = req.user && req.user.id;
    const { targetId } = req.body;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    if (!targetId) return res.status(400).json({ message: 'targetId required' });

    const user = await User.findById(userId);
    const target = await User.findById(targetId);
    if (!user || !target) return res.status(404).json({ message: 'User not found' });

    // Add to blocked list
    if (!user.blockedUsers.includes(targetId)) user.blockedUsers.push(targetId);
    // Remove from friends if present
    user.friends = user.friends.filter(f => f.toString() !== targetId.toString());
    target.friends = target.friends.filter(f => f.toString() !== userId.toString());

    await user.save();
    await target.save();

    return res.json({ message: 'User blocked', user: user.toJSON() });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.listUsers = async (req, res) => {
  try {
    const q = req.query.q || '';
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 20);
    const skip = (page - 1) * limit;

    const filter = q
      ? { $or: [{ username: new RegExp(q, 'i') }, { email: new RegExp(q, 'i') }] }
      : {};

    const [users, total] = await Promise.all([
      User.find(filter).select('-password').skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);

    return res.json({ users, page, limit, total });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};
