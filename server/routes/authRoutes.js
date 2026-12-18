
const express = require('express');
const router = express.Router();

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

require('dotenv').config();

const SCHOOL_CLASSES = [
    'JSS 1',
    'JSS 2',
    'JSS 3',
    'SS 1',
    'SS 2',
    'SS 3'
];

// ======================================
// REGISTER STUDENT, TEACHER OR STAFF
// ======================================

router.post('/activate', async (req, res) => {
    let connection;

    try {
        const {
            fullname,
            email,
            password,
            role,
            studentclass,
            department,
            position,
            subject,
            phone
        } = req.body;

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

        if (!['student', 'teacher', 'staff'].includes(role)) {
            return res.status(403).json({
                message: 'Invalid registration category.'
            });
        }

        const cleanName = fullname.trim();
        const cleanEmail = email.trim().toLowerCase();

        if (cleanName.length > 100) {
            return res.status(400).json({
                message: 'Full name must not exceed 100 characters.'
            });
        }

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

        // ======================================
        // VALIDATE STUDENT CLASS
        // ======================================

        let cleanStudentClass = null;

        if (role === 'student') {
            if (
                typeof studentclass !== 'string' ||
                !SCHOOL_CLASSES.includes(studentclass.trim())
            ) {
                return res.status(400).json({
                    message: 'Please select a valid school class.'
                });
            }

            cleanStudentClass = studentclass.trim();
        }

        // ======================================
        // VALIDATE TEACHER SUBJECTS
        // ======================================

        let teacherSubjects = [];

        if (role === 'teacher') {
            if (typeof subject !== 'string' || !subject.trim()) {
                return res.status(400).json({
                    message: 'Please enter at least one teaching subject.'
                });
            }

            teacherSubjects = [
                ...new Set(
                    subject
                        .split(',')
                        .map(item => item.trim().replace(/\s+/g, ' '))
                        .filter(Boolean)
                )
            ];

            if (
                !teacherSubjects.length ||
                teacherSubjects.some(item => item.length > 100)
            ) {
                return res.status(400).json({
                    message: 'Please enter valid teaching subjects.'
                });
            }
        }

        // ======================================
        // VALIDATE STAFF POSITION
        // ======================================

        if (
            role === 'staff' &&
            (typeof position !== 'string' || !position.trim())
        ) {
            return res.status(400).json({
                message: 'Please enter your staff position.'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        connection = await db.getConnection();
        await connection.beginTransaction();

        const [existingUsers] = await connection.query(
            'SELECT id FROM users WHERE email = ?',
            [cleanEmail]
        );

        if (existingUsers.length) {
            await connection.rollback();

            return res.status(409).json({
                message: 'An account with this email already exists.'
            });
        }

        let studentId = null;
        let teacherId = null;
        let staffRecordId = null;
        let generatedId = null;

        // ======================================
        // STUDENT SELF-REGISTRATION
        // ======================================

        if (role === 'student') {
            const [studentResult] = await connection.query(
                `INSERT INTO students
                (name, studentclass, email)
                VALUES (?, ?, ?)`,
                [
                    cleanName,
                    cleanStudentClass,
                    cleanEmail
                ]
            );

            studentId = studentResult.insertId;

            generatedId = `CHR-STU-${String(studentId).padStart(5, '0')}`;

            await connection.query(
                'UPDATE students SET admission_number = ? WHERE id = ?',
                [generatedId, studentId]
            );
        }

        // ======================================
        // TEACHER SELF-REGISTRATION
        // ======================================

        if (role === 'teacher') {
            const [teacherResult] = await connection.query(
                `INSERT INTO teachers
                (name, subject, email, phone)
                VALUES (?, ?, ?, ?)`,
                [
                    cleanName,
                    teacherSubjects[0],
                    cleanEmail,
                    phone || null
                ]
            );

            teacherId = teacherResult.insertId;

            generatedId = `CHR-TCH-${String(teacherId).padStart(5, '0')}`;

            await connection.query(
                'UPDATE teachers SET staff_id = ? WHERE id = ?',
                [generatedId, teacherId]
            );

            for (const teacherSubject of teacherSubjects) {
                await connection.query(
                    `INSERT INTO teacher_subjects
                    (teacher_id, subject)
                    VALUES (?, ?)`,
                    [teacherId, teacherSubject]
                );
            }
        }

        // ======================================
        // NON-TEACHING STAFF SELF-REGISTRATION
        // ======================================

        if (role === 'staff') {
            const [staffResult] = await connection.query(
                `INSERT INTO staff
                (name, staff_id, department, position, email, phone)
                VALUES (?, ?, ?, ?, ?, ?)`,
                [
                    cleanName,
                    `TEMP-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
                    department || null,
                    position.trim(),
                    cleanEmail,
                    phone || null
                ]
            );

            staffRecordId = staffResult.insertId;

            generatedId = `CHR-STF-${String(staffRecordId).padStart(5, '0')}`;

            await connection.query(
                'UPDATE staff SET staff_id = ? WHERE id = ?',
                [generatedId, staffRecordId]
            );
        }

        // ======================================
        // CREATE PENDING LOGIN ACCOUNT
        // ======================================

        await connection.query(
            `INSERT INTO users
            (
                fullname,
                email,
                password,
                role,
                student_id,
                teacher_id,
                staff_record_id,
                account_status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
            [
                cleanName,
                cleanEmail,
                hashedPassword,
                role,
                studentId,
                teacherId,
                staffRecordId
            ]
        );

        await connection.commit();

        return res.status(201).json({
            message: 'Registration successful. Your account is awaiting administrator approval.',
            account_status: 'pending',
            generated_id: generatedId,
            studentclass: cleanStudentClass
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error('Registration error:', error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'An account with these details already exists.'
            });
        }

        return res.status(500).json({
            message: 'Unable to complete registration.'
        });

    } finally {
        if (connection) {
            connection.release();
        }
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

        if (!users.length) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const user = users[0];

        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        if (user.account_status !== 'approved') {
            return res.status(403).json({
                message: 'Your account is awaiting administrator approval or is not active.'
            });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error('JWT_SECRET is not configured.');
        }

        const token = jwt.sign(
            {
                id: user.id,
                role: user.role,
                studentId: user.student_id,
                teacherId: user.teacher_id,
                staffRecordId: user.staff_record_id
            },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        return res.json({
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

        return res.status(500).json({
            message: 'Unable to log in.'
        });
    }
});

module.exports = router;
