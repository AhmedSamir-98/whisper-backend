import { Question } from '../models/Question.js';
import { User } from '../models/User.js';
import { HttpError } from '../middleware/errorHandler.js';

export async function sendQuestion(req, res, next) {
  try {
    const { username } = req.params;
    const { body } = req.body;
    
    const recipient = await User.findOne({ username });
    if (!recipient) throw new HttpError(404, 'Recipient not found');
    if (recipient.acceptingQuestions === false) throw new HttpError(403, 'Recipient is not accepting questions');

    const question = await Question.create({
      recipient: recipient._id,
      body,
    });
    
    const responseData = question.toJSON();
    delete responseData.recipient;
    
    res.status(201).json(responseData);
  } catch (err) {
    next(err);
  }
}

export async function listInbox(req, res, next) {
  try {
    const statusFilter = req.query.status;
    if (statusFilter && !['pending', 'answered', 'ignored'].includes(statusFilter)) {
      throw new HttpError(400, 'Invalid status');
    }
    
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    
    const filter = { recipient: req.user._id };
    if (statusFilter) {
      filter.status = statusFilter;
    }
    
    const total = await Question.countDocuments(filter);
    const data = await Question.find(filter)
      .sort({ createdAt: -1 })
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

async function getOwnedQuestion(id, userId) {
  const question = await Question.findById(id);
  if (!question) throw new HttpError(404, 'Question not found');
  if (question.recipient.toString() !== userId.toString()) {
    throw new HttpError(403, 'Forbidden');
  }
  return question;
}

export async function answerQuestion(req, res, next) {
  try {
    const { id } = req.params;
    const { answer, visibility } = req.body;
    
    const question = await getOwnedQuestion(id, req.user._id);
    
    question.answer = answer;
    question.answeredAt = new Date();
    question.status = 'answered';
    if (visibility) {
      question.visibility = visibility;
    }
    
    await question.save();
    res.json(question.toJSON());
  } catch (err) {
    next(err);
  }
}

export async function updateQuestion(req, res, next) {
  try {
    const { id } = req.params;
    const { answer, status, visibility } = req.body;
    
    const question = await getOwnedQuestion(id, req.user._id);
    
    if (answer !== undefined) {
      question.answer = answer;
      question.answeredAt = new Date();
      question.status = 'answered';
    }
    if (status !== undefined) {
      question.status = status;
    }
    if (visibility !== undefined) {
      question.visibility = visibility;
    }
    
    await question.save();
    res.json(question.toJSON());
  } catch (err) {
    next(err);
  }
}

export async function removeQuestion(req, res, next) {
  try {
    const { id } = req.params;
    const question = await getOwnedQuestion(id, req.user._id);
    
    await question.deleteOne();
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

export async function listPublicFeed(req, res, next) {
  try {
    const { username } = req.params;
    const user = await User.findOne({ username });
    if (!user) throw new HttpError(404, 'User not found');
    
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    
    const filter = {
      recipient: user._id,
      status: 'answered',
      visibility: 'public'
    };
    
    const total = await Question.countDocuments(filter);
    const data = await Question.find(filter)
      .select('-recipient')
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
