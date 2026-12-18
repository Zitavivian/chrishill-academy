
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
const db = require('../config/db');

dotenv.config();

// ======================================
// VERIFY USER TOKEN AND ACCOUNT STATUS
// ======================================

async function verifyToken(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            message: 'Access denied. Please log in.'
        });
    }

    const token = authHeader.split(' ')[1];

    try {
        // Verify the JWT token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Get the latest account information from the database
        const [users] = await db.query(
            `SELECT
                id,
                role,
                account_status,
                student_id,
                teacher_id,
                staff_record_id
             FROM users
             WHERE id = ?
             LIMIT 1`,
            [decoded.id]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: 'Account not found. Please log in again.'
            });
        }

        const user = users[0];

        // Only approved accounts can access protected routes
        if (user.account_status !== 'approved') {
            return res.status(403).json({
                message: 'Your account is not approved. Please contact the school administrator.'
            });
        }

        // Confirm that the database role matches the token role
        if (user.role !== decoded.role) {
            return res.status(403).json({
                message: 'Account permissions have changed. Please log in again.'
            });
        }

        // Confirm that the account has the correct linked record
        if (user.role === 'student' && !user.student_id) {
            return res.status(403).json({
                message: 'Student profile not found. Please contact the school administrator.'
            });
        }

        if (user.role === 'teacher' && !user.teacher_id) {
            return res.status(403).json({
                message: 'Teacher profile not found. Please contact the school administrator.'
            });
        }

        if (user.role === 'staff' && !user.staff_record_id) {
            return res.status(403).json({
                message: 'Staff profile not found. Please contact the school administrator.'
            });
        }

        // Use trusted information from the database
        req.user = {
            id: user.id,
            role: user.role,
            studentId: user.student_id,
            teacherId: user.teacher_id,
            staffRecordId: user.staff_record_id
        };

        next();

    } catch (error) {
        if (
            error.name === 'JsonWebTokenError' ||
            error.name === 'TokenExpiredError'
        ) {
            return res.status(401).json({
                message: 'Invalid or expired token.'
            });
        }

        console.error('Authentication error:', error);

        return res.status(500).json({
            message: 'Unable to verify your account at this time.'
        });
    }
}

// ======================================
// CHECK USER ROLE
// ======================================

function verifyRole(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                message: 'You do not have permission to access this resource.'
            });
        }

        next();
    };
}

module.exports = {
    verifyToken,
    verifyRole
};
