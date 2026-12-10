
const express = require('express');
const router = express.Router();

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

require('dotenv').config();


// ======================================
// ACTIVATE STUDENT OR TEACHER ACCOUNT
// ======================================

router.post('/activate', async (req, res) => {
    try {
        const {
            fullname,
            email,
            password,
            role,
            admission_number,
            staff_id
        } = req.body;

        // CHECK REQUIRED FIELDS
        if (
            typeof fullname !== 'string' ||
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !fullname.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: 'Please complete all required fields.'
            });
        }

        // ONLY STUDENTS AND TEACHERS CAN ACTIVATE ACCOUNTS
        if (!['student', 'teacher'].includes(role)) {
            return res.status(403).json({
                message: 'Only student and teacher accounts can be activated here.'
            });
        }

        const cleanName = fullname.trim();
        const cleanEmail = email.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({
                message: 'Please enter a valid email address.'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: 'Password must contain at least 8 characters.'
            });
        }

        // CHECK WHETHER EMAIL ALREADY HAS AN ACCOUNT
        const [existingUser] = await db.query(
            'SELECT id FROM users WHERE email = ?',
            [cleanEmail]
        );

        if (existingUser.length > 0) {
            return res.status(409).json({
                message: 'An account with this email already exists.'
            });
        }

        let schoolRecord;
        let linkedId;

        // ======================================
        // VERIFY STUDENT DETAILS
        // ======================================

        if (role === 'student') {

            if (
                typeof admission_number !== 'string' ||
                !admission_number.trim()
            ) {
                return res.status(400).json({
                    message: 'Please enter your admission number.'
                });
            }

            const [students] = await db.query(
                `SELECT id, name, email
                 FROM students
                 WHERE admission_number = ?
                 AND LOWER(TRIM(email)) = ?
                 AND LOWER(TRIM(name)) = LOWER(?)`,
                [
                    admission_number.trim(),
                    cleanEmail,
                    cleanName
                ]
            );

            if (students.length === 0) {
                return res.status(403).json({
                    message: 'Student details could not be verified. Please check your details with the school administrator.'
                });
            }

            schoolRecord = students[0];
            linkedId = schoolRecord.id;
        }

        // ======================================
        // VERIFY TEACHER DETAILS
        // ======================================

        if (role === 'teacher') {

            if (
                typeof staff_id !== 'string' ||
                !staff_id.trim()
            ) {
                return res.status(400).json({
                    message: 'Please enter your staff ID.'
                });
            }

            const [teachers] = await db.query(
                `SELECT id, name, email
                 FROM teachers
                 WHERE staff_id = ?
                 AND LOWER(TRIM(email)) = ?
                 AND LOWER(TRIM(name)) = LOWER(?)`,
                [
                    staff_id.trim(),
                    cleanEmail,
                    cleanName
                ]
            );

            if (teachers.length === 0) {
                return res.status(403).json({
                    message: 'Teacher details could not be verified. Please check your details with the school administrator.'
                });
            }

            schoolRecord = teachers[0];
            linkedId = schoolRecord.id;
        }

        // ======================================
        // CHECK WHETHER SCHOOL RECORD IS ALREADY LINKED
        // ======================================

        const linkColumn = role === 'student'
            ? 'student_id'
            : 'teacher_id';

        const [linkedAccounts] = await db.query(
            `SELECT id FROM users WHERE ${linkColumn} = ?`,
            [linkedId]
        );

        if (linkedAccounts.length > 0) {
            return res.status(409).json({
                message: 'An account has already been activated for this school record. Please contact the school administrator.'
            });
        }

        // ======================================
        // HASH PASSWORD
        // ======================================

        const hashedPassword = await bcrypt.hash(password, 12);

        const studentId = role === 'student' ? linkedId : null;
        const teacherId = role === 'teacher' ? linkedId : null;

        // ======================================
        // CREATE ACCOUNT AS PENDING
        // ADMIN MUST APPROVE BEFORE LOGIN
        // ======================================

        const [result] = await db.query(
            `INSERT INTO users
             (fullname, email, password, role, student_id, teacher_id, account_status)
             VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
            [
                schoolRecord.name,
                cleanEmail,
                hashedPassword,
                role,
                studentId,
                teacherId
            ]
        );

        res.status(201).json({
            message: 'Account activation request submitted successfully. Please wait for administrator approval before logging in.',
            userId: result.insertId,
            account_status: 'pending'
        });

    } catch (error) {
        console.error('Account activation error:', error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'An account already exists with these details.'
            });
        }

        res.status(500).json({
            message: 'Unable to activate account. Please try again.'
        });
    }
});


// ======================================
// USER LOGIN
// ======================================

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: 'Please enter your email and password.'
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        const [users] = await db.query(
            'SELECT * FROM users WHERE email = ?',
            [cleanEmail]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const user = users[0];

        // CHECK PASSWORD
        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        // CHECK ACCOUNT STATUS
        if (user.account_status !== 'approved') {
            return res.status(403).json({
                message: 'Your account is awaiting administrator approval or is not active. Please contact the school administrator.'
            });
        }

        // CHECK JWT SECRET
        if (!process.env.JWT_SECRET) {
            throw new Error('JWT_SECRET is not configured.');
        }

        // CREATE LOGIN TOKEN
        const token = jwt.sign(
            {
                id: user.id,
                role: user.role,
                studentId: user.student_id,
                teacherId: user.teacher_id
            },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        res.json({
            message: 'Login successful.',
            token,
            user: {
                id: user.id,
                fullname: user.fullname,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error('Login error:', error);

        res.status(500).json({
            message: 'Unable to log in.'
        });
    }
});


module.exports = router;
