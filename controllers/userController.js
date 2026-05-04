import { User } from '../models/User.js';
import { HttpError } from '../middleware/errorHandler.js';

export async function getPublicProfile(req, res, next) {
  try {
    const { username } = req.params;
    const user = await User.findOne({ username }).select('-email -passwordHash');
    if (!user) {
      throw new HttpError(404, 'User not found');
    }
    res.json(user.toJSON());
  } catch (err) {
    next(err);
  }
}

export async function updateMe(req, res, next) {
  try {
    const allowedFields = ['displayName', 'bio', 'avatarUrl', 'acceptingQuestions', 'tags'];
    const updateData = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      updateData,
      { new: true, runValidators: true }
    );
    res.json(updatedUser.toJSON());
  } catch (err) {
    next(err);
  }
}
