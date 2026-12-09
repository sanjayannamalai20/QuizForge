const User = require('../models/User');
const { generateTempPassword } = require('../utils/passwordUtils');
const { sendWelcomeEmail } = require('../services/emailService');
const { sendSuccess, sendError } = require('../utils/responseHandler');

/**
 * Create Student
 * POST /api/students
 */
const createStudent = async (req, res) => {
  try {
    const { name, email } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return sendError(res, 409, 'An account with this email address already exists.');
    }

    const tempPassword = generateTempPassword(10);

    const student = await User.create({
      name,
      email: email.toLowerCase(),
      password: tempPassword,
      role: 'student',
      isActive: true,
      isFirstLogin: true,
    });

    // Asynchronously send welcome email with credentials
    sendWelcomeEmail({
      name: student.name,
      email: student.email,
      tempPassword,
    });

    return sendSuccess(res, 201, 'Student created successfully. Credentials sent via email.', {
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        isActive: student.isActive,
        isFirstLogin: student.isFirstLogin,
        createdAt: student.createdAt,
      },
    });
  } catch (error) {
    return sendError(res, 500, 'Failed to create student', error.message);
  }
};

/**
 * Get Students List (with search & status filter)
 * GET /api/students
 */
const getStudents = async (req, res) => {
  try {
    const { search, status } = req.query;
    const query = { role: 'student' };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    if (status === 'active') {
      query.isActive = true;
    } else if (status === 'inactive') {
      query.isActive = false;
    }

    const students = await User.find(query).sort({ createdAt: -1 });
    return sendSuccess(res, 200, 'Students fetched successfully', { students });
  } catch (error) {
    return sendError(res, 500, 'Failed to fetch students', error.message);
  }
};

/**
 * Get Student by ID
 * GET /api/students/:id
 */
const getStudentById = async (req, res) => {
  try {
    const student = await User.findOne({ _id: req.params.id, role: 'student' });
    if (!student) {
      return sendError(res, 404, 'Student not found.');
    }
    return sendSuccess(res, 200, 'Student details fetched', { student });
  } catch (error) {
    return sendError(res, 500, 'Failed to fetch student', error.message);
  }
};

/**
 * Toggle Student Active Status
 * PATCH /api/students/:id/status
 */
const toggleStudentStatus = async (req, res) => {
  try {
    const student = await User.findOne({ _id: req.params.id, role: 'student' });
    if (!student) {
      return sendError(res, 404, 'Student not found.');
    }

    student.isActive = !student.isActive;
    await student.save();

    return sendSuccess(res, 200, `Student account ${student.isActive ? 'activated' : 'deactivated'} successfully.`, {
      student,
    });
  } catch (error) {
    return sendError(res, 500, 'Failed to update student status', error.message);
  }
};

/**
 * Delete Student
 * DELETE /api/students/:id
 */
const deleteStudent = async (req, res) => {
  try {
    const student = await User.findOneAndDelete({ _id: req.params.id, role: 'student' });
    if (!student) {
      return sendError(res, 404, 'Student not found.');
    }
    return sendSuccess(res, 200, 'Student account deleted successfully.');
  } catch (error) {
    return sendError(res, 500, 'Failed to delete student', error.message);
  }
};

module.exports = {
  createStudent,
  getStudents,
  getStudentById,
  toggleStudentStatus,
  deleteStudent,
};
