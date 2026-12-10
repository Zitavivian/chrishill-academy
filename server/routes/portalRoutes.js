
const express = require('express');
const router = express.Router();

const db = require('../config/db');

const {
    verifyToken,
    verifyRole
} = require('../middleware/authMiddleware');


// ======================================
// STUDENT PORTAL
// ======================================

router.get(
    '/student',
    verifyToken,
    verifyRole('student'),
    async (req, res) => {
        try {
            const studentId = req.user.studentId;

            if (!studentId) {
                return res.status(403).json({
                    message: 'No student record is linked to this account.'
                });
            }

            // Get student's profile
            const [students] = await db.execute(
                `SELECT id, name, studentclass, admission_number, email
                 FROM students
                 WHERE id = ?
                 LIMIT 1`,
                [studentId]
            );

            if (!students.length) {
                return res.status(404).json({
                    message: 'Student record not found.'
                });
            }

            const student = students[0];

            // Get student's results
            const [results] = await db.execute(
                `SELECT *
                 FROM results
                 WHERE name = ?
                 AND studentclass = ?
                 ORDER BY created_at DESC`,
                [student.name, student.studentclass]
            );

            // Get student's attendance
            const [attendance] = await db.execute(
                `SELECT *
                 FROM attendance
                 WHERE studentname = ?
                 AND studentclass = ?
                 ORDER BY date DESC`,
                [student.name, student.studentclass]
            );

            // Get student's fee accounts
            const [feeAccounts] = await db.execute(
                `SELECT id, student_id, fee_structure_id,
                        amount_due, amount_paid, created_at
                 FROM student_fee_accounts
                 WHERE student_id = ?
                 ORDER BY created_at DESC`,
                [studentId]
            );

            // Get payment history
            const [payments] = await db.execute(
                `SELECT fp.id,
                        fp.student_fee_account_id,
                        fp.amount_paid,
                        fp.payment_date
                 FROM fee_payments fp
                 INNER JOIN student_fee_accounts sfa
                 ON fp.student_fee_account_id = sfa.id
                 WHERE sfa.student_id = ?
                 ORDER BY fp.payment_date DESC`,
                [studentId]
            );

            res.json({
                message: 'Student portal information retrieved successfully.',
                student,
                results,
                attendance,
                feeAccounts,
                payments
            });

        } catch (error) {
            console.error('Student portal error:', error.message);

            res.status(500).json({
                message: 'Unable to load student portal information.'
            });
        }
    }
);


// ======================================
// TEACHER PORTAL
// ======================================

router.get(
    '/teacher',
    verifyToken,
    verifyRole('teacher'),
    async (req, res) => {
        try {
            const teacherId = req.user.teacherId;

            if (!teacherId) {
                return res.status(403).json({
                    message: 'No teacher record is linked to this account.'
                });
            }

            // Get teacher's profile
            const [teachers] = await db.execute(
                `SELECT id, name, subject, email, phone, staff_id
                 FROM teachers
                 WHERE id = ?
                 LIMIT 1`,
                [teacherId]
            );

            if (!teachers.length) {
                return res.status(404).json({
                    message: 'Teacher record not found.'
                });
            }

            const teacher = teachers[0];

            // Get classes assigned to this teacher
            const [classes] = await db.execute(
                `SELECT *
                 FROM classes
                 WHERE teacher = ?
                 ORDER BY name ASC`,
                [teacher.name]
            );

            // Get teacher's timetable
            const [timetable] = await db.execute(
                `SELECT *
                 FROM timetable
                 WHERE teacher = ?
                 ORDER BY
                    FIELD(day, 'Monday', 'Tuesday', 'Wednesday',
                          'Thursday', 'Friday'),
                    start_time ASC`,
                [teacher.name]
            );

            res.json({
                message: 'Teacher portal information retrieved successfully.',
                teacher,
                classes,
                timetable
            });

        } catch (error) {
            console.error('Teacher portal error:', error.message);

            res.status(500).json({
                message: 'Unable to load teacher portal information.'
            });
        }
    }
);


module.exports = router;
