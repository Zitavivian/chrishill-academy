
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

            // STUDENT RESULTS
            const [results] = await db.execute(
                `SELECT id, student_id, name, studentclass,
                        subject, test, exam, total, created_at
                 FROM results
                 WHERE student_id = ?
                 ORDER BY created_at DESC`,
                [studentId]
            );

            // STUDENT ATTENDANCE
            const [attendance] = await db.execute(
                `SELECT *
                 FROM attendance
                 WHERE studentname = ?
                 AND studentclass = ?
                 ORDER BY date DESC`,
                [student.name, student.studentclass]
            );

            // STUDENT FEE ACCOUNTS WITH FEE DESCRIPTIONS
            const [feeAccounts] = await db.execute(
                `SELECT
                    sfa.id,
                    sfa.student_id,
                    sfa.fee_structure_id,
                    sfa.amount_due,
                    sfa.amount_paid,
                    sfa.created_at,
                    fs.feedescription,
                    fs.amount AS standard_fee_amount,
                    fs.studentclass AS fee_class,
                    GREATEST(
                        sfa.amount_due - sfa.amount_paid,
                        0
                    ) AS balance
                 FROM student_fee_accounts sfa
                 LEFT JOIN fee_structure fs
                    ON sfa.fee_structure_id = fs.id
                 WHERE sfa.student_id = ?
                 ORDER BY sfa.created_at DESC`,
                [studentId]
            );

            // STUDENT PAYMENT HISTORY
            const [payments] = await db.execute(
                `SELECT
                    fp.id,
                    fp.student_fee_account_id,
                    fp.amount_paid,
                    fp.payment_date,
                    fs.feedescription
                 FROM fee_payments fp
                 INNER JOIN student_fee_accounts sfa
                    ON fp.student_fee_account_id = sfa.id
                 LEFT JOIN fee_structure fs
                    ON sfa.fee_structure_id = fs.id
                 WHERE sfa.student_id = ?
                 ORDER BY fp.payment_date DESC`,
                [studentId]
            );

            // FEE SUMMARY
            const totalFees = feeAccounts.reduce(
                (sum, fee) => sum + Number(fee.amount_due || 0),
                0
            );

            const totalPaid = feeAccounts.reduce(
                (sum, fee) => sum + Number(fee.amount_paid || 0),
                0
            );

            const outstandingBalance = feeAccounts.reduce(
                (sum, fee) => sum + Number(fee.balance || 0),
                0
            );

            res.json({
                message: 'Student portal information retrieved successfully.',
                student,
                results,
                attendance,
                feeAccounts,
                payments,
                feeSummary: {
                    totalFees,
                    totalPaid,
                    outstandingBalance
                }
            });

        } catch (error) {
            console.error('Student portal error:', error);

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

            const [subjectRows] = await db.execute(
                `SELECT id, subject
                 FROM teacher_subjects
                 WHERE teacher_id = ?
                 ORDER BY subject ASC`,
                [teacherId]
            );

            const subjects = subjectRows.map(
                item => item.subject
            );

            const [classes] = await db.execute(
                `SELECT *
                 FROM classes
                 WHERE teacher = ?
                 ORDER BY name ASC`,
                [teacher.name]
            );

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
                teacher: {
                    ...teacher,
                    subjects
                },
                classes,
                timetable
            });

        } catch (error) {
            console.error('Teacher portal error:', error);

            res.status(500).json({
                message: 'Unable to load teacher portal information.'
            });
        }
    }
);


// ======================================
// NON-TEACHING STAFF PORTAL
// ======================================

router.get(
    '/staff',
    verifyToken,
    verifyRole('staff'),
    async (req, res) => {
        try {
            const staffRecordId = req.user.staffRecordId;

            if (!staffRecordId) {
                return res.status(403).json({
                    message: 'No staff record is linked to this account.'
                });
            }

            const [staffMembers] = await db.execute(
                `SELECT id, name, staff_id, department,
                        position, email, phone, created_at
                 FROM staff
                 WHERE id = ?
                 LIMIT 1`,
                [staffRecordId]
            );

            if (!staffMembers.length) {
                return res.status(404).json({
                    message: 'Staff record not found.'
                });
            }

            res.json({
                message: 'Staff portal information retrieved successfully.',
                staff: staffMembers[0]
            });

        } catch (error) {
            console.error('Staff portal error:', error);

            res.status(500).json({
                message: 'Unable to load staff portal information.'
            });
        }
    }
);


module.exports = router;
