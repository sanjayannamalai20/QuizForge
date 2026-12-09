const Quiz = require('../models/Quiz');
const User = require('../models/User');
const { sendInvitationEmail } = require('../services/emailService');
const { sendSuccess, sendError } = require('../utils/responseHandler');

/**
 * Send Email Invitations to Assigned Students
 * POST /api/invitations/send
 */
const sendInvitations = async (req, res) => {
  try {
    const { quizId, studentIds } = req.body;

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return sendError(res, 404, 'Quiz not found.');
    }

    if (quiz.status !== 'published') {
      return sendError(res, 400, 'Invitations can only be sent for published quizzes.');
    }

    if (!Array.isArray(studentIds) || studentIds.length === 0) {
      return sendError(res, 400, 'Please select at least one student to send an invitation to.');
    }

    const students = await User.find({ _id: { $in: studentIds }, role: 'student', isActive: true });
    if (students.length === 0) {
      return sendError(res, 404, 'No active students found for the provided selection.');
    }

    // Assign students to quiz if not already assigned
    const currentAssigned = new Set(quiz.assignedStudents.map((id) => id.toString()));
    students.forEach((st) => currentAssigned.add(st._id.toString()));
    quiz.assignedStudents = Array.from(currentAssigned);
    await quiz.save();

    // Trigger email sending
    let sentCount = 0;
    for (const student of students) {
      const success = await sendInvitationEmail({
        name: student.name,
        email: student.email,
        quizTitle: quiz.title,
        duration: quiz.duration,
        description: quiz.description,
      });
      if (success) sentCount++;
    }

    return sendSuccess(res, 200, `Successfully sent ${sentCount} quiz invitation emails.`, {
      sentCount,
      totalSelected: students.length,
    });
  } catch (error) {
    return sendError(res, 500, 'Failed to send invitations', error.message);
  }
};

module.exports = {
  sendInvitations,
};
