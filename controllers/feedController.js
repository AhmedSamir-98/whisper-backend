import { Question } from '../models/Question.js';
import { User } from '../models/User.js';

export async function listGlobalFeed(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    
    const filter = {
      status: 'answered',
      visibility: 'public'
    };
    
    if (req.query.tag) {
      const userIds = await User.find({ tags: req.query.tag }).distinct('_id');
      if (userIds.length === 0) {
        return res.json({
          data: [],
          page,
          limit,
          total: 0,
          totalPages: 0
        });
      }
      filter.recipient = { $in: userIds };
    }
    
    const total = await Question.countDocuments(filter);
    const data = await Question.find(filter)
      .populate('recipient', 'username displayName avatarUrl tags')
      .sort({ answeredAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
      
    res.json({
      data: data.map(q => q.toJSON()),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });
  } catch (err) {
    next(err);
  }
}
