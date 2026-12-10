
const express = require('express');
const router = express.Router();

const db = require('../config/db');

const {
    verifyToken,
    verifyRole
} = require('../middleware/authMiddleware');


// ======================================
// SCHOOL INFORMATION
// ======================================

router.get('/school', (req, res) => {
    res.json({
        name: 'CHRISHILL ACADEMY',
        location: 'Nigeria',
        message: 'Welcome to our school portal'
    });
});

// ======================================
// PROTECT SCHOOL MANAGEMENT ROUTES
// ADMIN ONLY
// ======================================

router.use(verifyToken, verifyRole('admin'));


 // ======================================
 // STUDENTS MODULE
 // ======================================

router.get('/students', async (req, res) => {
    try {
        const [students] = await db.execute(
            'SELECT * FROM students ORDER BY id DESC'
        );

        res.json({
            message: 'Students retrieved successfully',
            students
        });

    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: 'Unable to retrieve students'
        });
    }
});


// REGISTER STUDENT

router.post('/students', async (req, res) => {
    try {
        const {
            name,
            studentclass,
            admission_number,
            email
        } = req.body;

        if (
            typeof name !== 'string' || !name.trim() ||
            typeof studentclass !== 'string' || !studentclass.trim() ||
            typeof admission_number !== 'string' || !admission_number.trim() ||
            typeof email !== 'string' || !email.trim()
        ) {
            return res.status(400).json({
                message: 'Name, class, admission number and email are required'
            });
        }

        const cleanEmail = email.trim().toLowerCase();
        const cleanAdmission = admission_number.trim();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({
                message: 'Please enter a valid email address'
            });
        }

        const [result] = await db.execute(
            `INSERT INTO students
             (name, studentclass, admission_number, email)
             VALUES (?, ?, ?, ?)`,
            [
                name.trim(),
                studentclass.trim(),
                cleanAdmission,
                cleanEmail
            ]
        );

        const [students] = await db.execute(
            'SELECT * FROM students WHERE id = ?',
            [result.insertId]
        );

        res.status(201).json({
            message: 'Student registered successfully',
            student: students[0]
        });

    } catch (error) {
        console.error(error.message);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'This admission number or email address is already registered'
            });
        }

        res.status(500).json({
            message: 'Unable to register student'
        });
    }
});


// UPDATE STUDENT

router.put('/students/:id', async (req, res) => {
    try {
        const studentId = Number(req.params.id);

        const {
            name,
            studentclass,
            admission_number,
            email
        } = req.body;

        if (!Number.isInteger(studentId) || studentId < 1) {
            return res.status(400).json({
                message: 'Invalid student ID'
            });
        }

        if (
            typeof name !== 'string' || !name.trim() ||
            typeof studentclass !== 'string' || !studentclass.trim() ||
            typeof admission_number !== 'string' || !admission_number.trim() ||
            typeof email !== 'string' || !email.trim()
        ) {
            return res.status(400).json({
                message: 'Name, class, admission number and email are required'
            });
        }

        const cleanEmail = email.trim().toLowerCase();
        const cleanAdmission = admission_number.trim();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({
                message: 'Please enter a valid email address'
            });
        }

        const [existing] = await db.execute(
            'SELECT id FROM students WHERE id = ?',
            [studentId]
        );

        if (!existing.length) {
            return res.status(404).json({
                message: 'Student not found'
            });
        }

        await db.execute(
            `UPDATE students
             SET name = ?, studentclass = ?,
                 admission_number = ?, email = ?
             WHERE id = ?`,
            [
                name.trim(),
                studentclass.trim(),
                cleanAdmission,
                cleanEmail,
                studentId
            ]
        );

        const [students] = await db.execute(
            'SELECT * FROM students WHERE id = ?',
            [studentId]
        );

        res.json({
            message: 'Student updated successfully',
            student: students[0]
        });

    } catch (error) {
        console.error(error.message);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'This admission number or email address is already registered to another student'
            });
        }

        res.status(500).json({
            message: 'Unable to update student'
        });
    }
});



// DELETE STUDENT

router.delete('/students/:id', async (req, res) => {
    try {
        const studentId = Number(req.params.id);

        if (!Number.isInteger(studentId) || studentId < 1) {
            return res.status(400).json({
                message: 'Invalid student ID'
            });
        }

        const [students] = await db.execute(
            'SELECT id, name, studentclass FROM students WHERE id = ?',
            [studentId]
        );

        if (!students.length) {
            return res.status(404).json({
                message: 'Student not found'
            });
        }

        const student = students[0];
        const linkedRecords = [];

        const [users] = await db.execute(
            'SELECT id FROM users WHERE student_id = ? LIMIT 1',
            [studentId]
        );

        if (users.length) linkedRecords.push('login account');

        const [feeAccounts] = await db.execute(
            'SELECT id FROM student_fee_accounts WHERE student_id = ? LIMIT 1',
            [studentId]
        );

        if (feeAccounts.length) linkedRecords.push('student fee accounts');

        const [results] = await db.execute(
            'SELECT id FROM results WHERE name = ? AND studentclass = ? LIMIT 1',
            [student.name, student.studentclass]
        );

        if (results.length) linkedRecords.push('results');

        const [attendance] = await db.execute(
            'SELECT id FROM attendance WHERE studentname = ? AND studentclass = ? LIMIT 1',
            [student.name, student.studentclass]
        );

        if (attendance.length) linkedRecords.push('attendance records');

        const [fees] = await db.execute(
            'SELECT id FROM fees WHERE studentname = ? AND studentclass = ? LIMIT 1',
            [student.name, student.studentclass]
        );

        if (fees.length) linkedRecords.push('fee records');

        if (linkedRecords.length) {
            return res.status(409).json({
                message: 'This student cannot be deleted because linked records exist.',
                linkedRecords
            });
        }

        await db.execute(
            'DELETE FROM students WHERE id = ?',
            [studentId]
        );

        res.json({
            message: 'Student deleted successfully'
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            message: 'Unable to delete student. Linked records may exist.'
        });
    }
});




// ======================================
// TEACHERS MODULE
// ======================================

// GET: Retrieve teachers
router.get('/teachers', async (req, res) => {
    try {
        const [teachers] = await db.execute(
            'SELECT * FROM teachers ORDER BY id DESC'
        );

        res.json({
            message: 'Teachers retrieved successfully',
            teachers
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: 'Unable to retrieve teachers'
        });
    }
});

// POST: Register teacher
router.post('/teachers', async (req, res) => {
    try {
        const { name, staff_id, subject, email, phone } = req.body;

        if (
            typeof name !== 'string' || !name.trim() ||
            typeof staff_id !== 'string' || !staff_id.trim() ||
            typeof subject !== 'string' || !subject.trim() ||
            typeof email !== 'string' || !email.trim()
        ) {
            return res.status(400).json({
                message: 'Name, staff ID, subject and email are required'
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({
                message: 'Please enter a valid email address'
            });
        }

        const [result] = await db.execute(
            `INSERT INTO teachers
             (name, staff_id, subject, email, phone)
             VALUES (?, ?, ?, ?, ?)`,
            [
                name.trim(),
                staff_id.trim(),
                subject.trim(),
                cleanEmail,
                typeof phone === 'string' && phone.trim()
                    ? phone.trim()
                    : null
            ]
        );

        const [teachers] = await db.execute(
            'SELECT * FROM teachers WHERE id = ?',
            [result.insertId]
        );

        res.status(201).json({
            message: 'Teacher registered successfully',
            teacher: teachers[0]
        });

    } catch (error) {
        console.error(error.message);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'This Staff ID or email address is already registered'
            });
        }

        res.status(500).json({
            message: 'Unable to register teacher'
        });
    }
});

// PUT: Update teacher
router.put('/teachers/:id', async (req, res) => {
    try {
        const teacherId = Number(req.params.id);
        const { name, staff_id, subject, email, phone } = req.body;

        if (!Number.isInteger(teacherId) || teacherId < 1) {
            return res.status(400).json({
                message: 'Invalid teacher ID'
            });
        }

        if (
            typeof name !== 'string' || !name.trim() ||
            typeof staff_id !== 'string' || !staff_id.trim() ||
            typeof subject !== 'string' || !subject.trim() ||
            typeof email !== 'string' || !email.trim()
        ) {
            return res.status(400).json({
                message: 'Name, staff ID, subject and email are required'
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({
                message: 'Please enter a valid email address'
            });
        }

        const [existing] = await db.execute(
            'SELECT id FROM teachers WHERE id = ?',
            [teacherId]
        );

        if (!existing.length) {
            return res.status(404).json({
                message: 'Teacher not found'
            });
        }

        await db.execute(
            `UPDATE teachers
             SET name = ?, staff_id = ?, subject = ?, email = ?, phone = ?
             WHERE id = ?`,
            [
                name.trim(),
                staff_id.trim(),
                subject.trim(),
                cleanEmail,
                typeof phone === 'string' && phone.trim()
                    ? phone.trim()
                    : null,
                teacherId
            ]
        );

        const [teachers] = await db.execute(
            'SELECT * FROM teachers WHERE id = ?',
            [teacherId]
        );

        res.json({
            message: 'Teacher updated successfully',
            teacher: teachers[0]
        });

    } catch (error) {
        console.error(error.message);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'This Staff ID or email address is already registered to another teacher'
            });
        }

        res.status(500).json({
            message: 'Unable to update teacher'
        });
    }
});


 // DELETE: Remove teacher

router.delete('/teachers/:id', async (req, res) => {
    try {
        const teacherId = Number(req.params.id);

        if (!Number.isInteger(teacherId) || teacherId < 1) {
            return res.status(400).json({
                message: 'Invalid teacher ID'
            });
        }

        const [teachers] = await db.execute(
            'SELECT id, name FROM teachers WHERE id = ?',
            [teacherId]
        );

        if (!teachers.length) {
            return res.status(404).json({
                message: 'Teacher not found'
            });
        }

        const teacher = teachers[0];
        const linkedRecords = [];

        const [users] = await db.execute(
            'SELECT id FROM users WHERE teacher_id = ? LIMIT 1',
            [teacherId]
        );

        if (users.length) linkedRecords.push('login account');

        const [classes] = await db.execute(
            'SELECT id FROM classes WHERE teacher = ? LIMIT 1',
            [teacher.name]
        );

        if (classes.length) linkedRecords.push('class assignments');

        const [timetable] = await db.execute(
            'SELECT id FROM timetable WHERE teacher = ? LIMIT 1',
            [teacher.name]
        );

        if (timetable.length) linkedRecords.push('timetable lessons');

        if (linkedRecords.length) {
            return res.status(409).json({
                message: 'This teacher cannot be deleted because linked records exist.',
                linkedRecords
            });
        }

        await db.execute(
            'DELETE FROM teachers WHERE id = ?',
            [teacherId]
        );

        res.json({
            message: 'Teacher deleted successfully'
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            message: 'Unable to delete teacher. Linked records may exist.'
        });
    }
});


// ======================================
// CLASSES MODULE
// ======================================

router.get('/classes', async (req, res) => {
    try {
        const [classes] = await db.execute(
            'SELECT * FROM classes ORDER BY id DESC'
        );

        res.json({
            message: 'Classes retrieved successfully',
            classes
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: 'Unable to retrieve classes' });
    }
});

router.post('/classes', async (req, res) => {
    try {
        const { name, teacher } = req.body;

        if (!name?.trim() || !teacher?.trim()) {
            return res.status(400).json({
                message: 'Class name and class teacher are required'
            });
        }

        const [result] = await db.execute(
            'INSERT INTO classes (name, teacher) VALUES (?, ?)',
            [name.trim(), teacher.trim()]
        );

        const [classes] = await db.execute(
            'SELECT * FROM classes WHERE id = ?',
            [result.insertId]
        );

        res.status(201).json({
            message: 'Class registered successfully',
            schoolclass: classes[0]
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: 'Unable to register class' });
    }
});

router.put('/classes/:id', async (req, res) => {
    try {
        const classId = Number(req.params.id);
        const { name, teacher } = req.body;

        if (!Number.isInteger(classId) || classId < 1) {
            return res.status(400).json({ message: 'Invalid class ID' });
        }

        if (!name?.trim() || !teacher?.trim()) {
            return res.status(400).json({
                message: 'Class name and class teacher are required'
            });
        }

        const [existing] = await db.execute(
            'SELECT id FROM classes WHERE id = ?',
            [classId]
        );

        if (!existing.length) {
            return res.status(404).json({ message: 'Class not found' });
        }

        await db.execute(
            'UPDATE classes SET name = ?, teacher = ? WHERE id = ?',
            [name.trim(), teacher.trim(), classId]
        );

        const [classes] = await db.execute(
            'SELECT * FROM classes WHERE id = ?',
            [classId]
        );

        res.json({
            message: 'Class updated successfully',
            schoolclass: classes[0]
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: 'Unable to update class' });
    }
});

router.delete('/classes/:id', async (req, res) => {
    try {
        const classId = Number(req.params.id);

        if (!Number.isInteger(classId) || classId < 1) {
            return res.status(400).json({ message: 'Invalid class ID' });
        }

        const [existing] = await db.execute(
            'SELECT id FROM classes WHERE id = ?',
            [classId]
        );

        if (!existing.length) {
            return res.status(404).json({ message: 'Class not found' });
        }

        await db.execute(
            'DELETE FROM classes WHERE id = ?',
            [classId]
        );

        res.json({ message: 'Class deleted successfully' });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: 'Unable to delete class' });
    }
});


// ======================================
// RESULTS MODULE
// ======================================

router.get('/results', async (req, res) => {
    try {
        const [results] = await db.execute(
            'SELECT * FROM results ORDER BY id DESC'
        );

        res.json({
            message: 'Results retrieved successfully',
            results
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: 'Unable to retrieve results' });
    }
});

router.post('/results', async (req, res) => {
    try {
        const { name, studentclass, subject, test, exam } = req.body;

        if (!name?.trim() || !studentclass?.trim() || !subject?.trim()) {
            return res.status(400).json({
                message: 'Student name, class and subject are required'
            });
        }

        if (
            test === undefined || test === null || test === '' ||
            exam === undefined || exam === null || exam === ''
        ) {
            return res.status(400).json({
                message: 'Test and examination scores are required'
            });
        }

        const testScore = Number(test);
        const examScore = Number(exam);

        if (
            !Number.isInteger(testScore) || testScore < 0 || testScore > 30 ||
            !Number.isInteger(examScore) || examScore < 0 || examScore > 70
        ) {
            return res.status(400).json({
                message: 'Test score must be 0–30 and examination score 0–70'
            });
        }

        const total = testScore + examScore;

        const [result] = await db.execute(
            `INSERT INTO results
             (name, studentclass, subject, test, exam, total)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [name.trim(), studentclass.trim(), subject.trim(), testScore, examScore, total]
        );

        const [savedResults] = await db.execute(
            'SELECT * FROM results WHERE id = ?',
            [result.insertId]
        );

        res.status(201).json({
            message: 'Result saved successfully',
            result: savedResults[0]
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: 'Unable to save result' });
    }
});

router.put('/results/:id', async (req, res) => {
    try {
        const resultId = Number(req.params.id);
        const { name, studentclass, subject, test, exam } = req.body;

        if (!Number.isInteger(resultId) || resultId < 1) {
            return res.status(400).json({ message: 'Invalid result ID' });
        }

        if (!name?.trim() || !studentclass?.trim() || !subject?.trim()) {
            return res.status(400).json({
                message: 'Student name, class and subject are required'
            });
        }

        if (
            test === undefined || test === null || test === '' ||
            exam === undefined || exam === null || exam === ''
        ) {
            return res.status(400).json({
                message: 'Test and examination scores are required'
            });
        }

        const testScore = Number(test);
        const examScore = Number(exam);

        if (
            !Number.isInteger(testScore) || testScore < 0 || testScore > 30 ||
            !Number.isInteger(examScore) || examScore < 0 || examScore > 70
        ) {
            return res.status(400).json({
                message: 'Test score must be 0–30 and examination score 0–70'
            });
        }

        const [existing] = await db.execute(
            'SELECT id FROM results WHERE id = ?',
            [resultId]
        );

        if (!existing.length) {
            return res.status(404).json({ message: 'Result not found' });
        }

        const total = testScore + examScore;

        await db.execute(
            `UPDATE results
             SET name = ?, studentclass = ?, subject = ?,
                 test = ?, exam = ?, total = ?
             WHERE id = ?`,
            [name.trim(), studentclass.trim(), subject.trim(), testScore, examScore, total, resultId]
        );

        const [updatedResults] = await db.execute(
            'SELECT * FROM results WHERE id = ?',
            [resultId]
        );

        res.json({
            message: 'Result updated successfully',
            result: updatedResults[0]
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: 'Unable to update result' });
    }
});

router.delete('/results/:id', async (req, res) => {
    try {
        const resultId = Number(req.params.id);

        if (!Number.isInteger(resultId) || resultId < 1) {
            return res.status(400).json({ message: 'Invalid result ID' });
        }

        const [existing] = await db.execute(
            'SELECT id FROM results WHERE id = ?',
            [resultId]
        );

        if (!existing.length) {
            return res.status(404).json({ message: 'Result not found' });
        }

        await db.execute(
            'DELETE FROM results WHERE id = ?',
            [resultId]
        );

        res.json({ message: 'Result deleted successfully' });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: 'Unable to delete result' });
    }
});


// ======================================
// ATTENDANCE MODULE
// ======================================

router.get('/attendance', async (req, res) => {
    try {
        const [attendance] = await db.execute(
            'SELECT * FROM attendance ORDER BY date DESC, id DESC'
        );

        res.json({
            message: 'Attendance records retrieved successfully',
            attendance
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: 'Unable to retrieve attendance records'
        });
    }
});

router.post('/attendance', async (req, res) => {
    try {
        const { studentname, studentclass, date, status } = req.body;
        const allowedStatuses = ['Present', 'Absent', 'Late'];

        if (
            typeof studentname !== 'string' || !studentname.trim() ||
            typeof studentclass !== 'string' || !studentclass.trim() ||
            typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
            !allowedStatuses.includes(status)
        ) {
            return res.status(400).json({
                message: 'Please provide a valid student name, class, date and attendance status'
            });
        }

        const [result] = await db.execute(
            `INSERT INTO attendance
             (studentname, studentclass, date, status)
             VALUES (?, ?, ?, ?)`,
            [studentname.trim(), studentclass.trim(), date, status]
        );

        const [records] = await db.execute(
            'SELECT * FROM attendance WHERE id = ?',
            [result.insertId]
        );

        res.status(201).json({
            message: 'Attendance recorded successfully',
            attendance: records[0]
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: 'Unable to record attendance'
        });
    }
});

router.put('/attendance/:id', async (req, res) => {
    try {
        const attendanceId = Number(req.params.id);
        const { studentname, studentclass, date, status } = req.body;
        const allowedStatuses = ['Present', 'Absent', 'Late'];

        if (!Number.isInteger(attendanceId) || attendanceId < 1) {
            return res.status(400).json({ message: 'Invalid attendance ID' });
        }

        if (
            typeof studentname !== 'string' || !studentname.trim() ||
            typeof studentclass !== 'string' || !studentclass.trim() ||
            typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
            !allowedStatuses.includes(status)
        ) {
            return res.status(400).json({
                message: 'Please provide a valid student name, class, date and attendance status'
            });
        }

        const [existing] = await db.execute(
            'SELECT id FROM attendance WHERE id = ?',
            [attendanceId]
        );

        if (!existing.length) {
            return res.status(404).json({
                message: 'Attendance record not found'
            });
        }

        await db.execute(
            `UPDATE attendance
             SET studentname = ?, studentclass = ?, date = ?, status = ?
             WHERE id = ?`,
            [studentname.trim(), studentclass.trim(), date, status, attendanceId]
        );

        const [records] = await db.execute(
            'SELECT * FROM attendance WHERE id = ?',
            [attendanceId]
        );

        res.json({
            message: 'Attendance updated successfully',
            attendance: records[0]
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: 'Unable to update attendance'
        });
    }
});

router.delete('/attendance/:id', async (req, res) => {
    try {
        const attendanceId = Number(req.params.id);

        if (!Number.isInteger(attendanceId) || attendanceId < 1) {
            return res.status(400).json({ message: 'Invalid attendance ID' });
        }

        const [existing] = await db.execute(
            'SELECT id FROM attendance WHERE id = ?',
            [attendanceId]
        );

        if (!existing.length) {
            return res.status(404).json({
                message: 'Attendance record not found'
            });
        }

        await db.execute(
            'DELETE FROM attendance WHERE id = ?',
            [attendanceId]
        );

        res.json({ message: 'Attendance deleted successfully' });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: 'Unable to delete attendance'
        });
    }
});


// ======================================
// FEE STRUCTURE MODULE
// ======================================

router.get('/fee-structure', async (req, res) => {
    try {
        const [feeStructure] = await db.execute(
            `SELECT * FROM fee_structure
             ORDER BY studentclass, feedescription`
        );

        res.json({
            message: 'Fee structure retrieved successfully',
            feeStructure
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: 'Unable to retrieve fee structure'
        });
    }
});


// ======================================
// OLD FEES MODULE
// ======================================

router.get('/fees', async (req, res) => {
    try {
        const [fees] = await db.execute(
            'SELECT * FROM fees ORDER BY id DESC'
        );

        res.json({ message: 'Fees retrieved successfully', fees });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: 'Unable to retrieve fee records' });
    }
});

router.post('/fees', async (req, res) => {
    try {
        const {
            studentname,
            studentclass,
            feedescription,
            totalamount,
            amountpaid
        } = req.body;

        const total = Number(totalamount);
        const paid = Number(amountpaid);

        if (
            typeof studentname !== 'string' || !studentname.trim() ||
            typeof studentclass !== 'string' || !studentclass.trim() ||
            typeof feedescription !== 'string' || !feedescription.trim()
        ) {
            return res.status(400).json({
                message: 'Student name, class and fee description are required'
            });
        }

        if (
            totalamount === '' || totalamount === undefined ||
            amountpaid === '' || amountpaid === undefined ||
            !Number.isFinite(total) || !Number.isFinite(paid) ||
            total < 0 || paid < 0
        ) {
            return res.status(400).json({
                message: 'Please enter valid fee amounts'
            });
        }

        if (paid > total) {
            return res.status(400).json({
                message: 'Amount paid cannot be greater than total amount due'
            });
        }

        const [result] = await db.execute(
            `INSERT INTO fees
             (studentname, studentclass, feedescription, totalamount, amountpaid)
             VALUES (?, ?, ?, ?, ?)`,
            [studentname.trim(), studentclass.trim(), feedescription.trim(), total, paid]
        );

        const [savedFees] = await db.execute(
            'SELECT * FROM fees WHERE id = ?',
            [result.insertId]
        );

        res.status(201).json({
            message: 'Fee payment recorded successfully',
            fee: savedFees[0]
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: 'Unable to record fee payment' });
    }
});

router.put('/fees/:id', async (req, res) => {
    try {
        const feeId = Number(req.params.id);
        const {
            studentname,
            studentclass,
            feedescription,
            totalamount,
            amountpaid
        } = req.body;

        const total = Number(totalamount);
        const paid = Number(amountpaid);

        if (!Number.isInteger(feeId) || feeId < 1) {
            return res.status(400).json({ message: 'Invalid fee record ID' });
        }

        if (
            typeof studentname !== 'string' || !studentname.trim() ||
            typeof studentclass !== 'string' || !studentclass.trim() ||
            typeof feedescription !== 'string' || !feedescription.trim()
        ) {
            return res.status(400).json({
                message: 'Student name, class and fee description are required'
            });
        }

        if (
            totalamount === '' || totalamount === undefined ||
            amountpaid === '' || amountpaid === undefined ||
            !Number.isFinite(total) || !Number.isFinite(paid) ||
            total < 0 || paid < 0
        ) {
            return res.status(400).json({
                message: 'Please enter valid fee amounts'
            });
        }

        if (paid > total) {
            return res.status(400).json({
                message: 'Amount paid cannot be greater than total amount due'
            });
        }

        const [existing] = await db.execute(
            'SELECT id FROM fees WHERE id = ?',
            [feeId]
        );

        if (!existing.length) {
            return res.status(404).json({ message: 'Fee record not found' });
        }

        await db.execute(
            `UPDATE fees
             SET studentname = ?, studentclass = ?, feedescription = ?,
                 totalamount = ?, amountpaid = ?
             WHERE id = ?`,
            [studentname.trim(), studentclass.trim(), feedescription.trim(), total, paid, feeId]
        );

        const [updatedFees] = await db.execute(
            'SELECT * FROM fees WHERE id = ?',
            [feeId]
        );

        res.json({
            message: 'Fee payment updated successfully',
            fee: updatedFees[0]
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: 'Unable to update fee payment' });
    }
});

router.delete('/fees/:id', async (req, res) => {
    try {
        const feeId = Number(req.params.id);

        if (!Number.isInteger(feeId) || feeId < 1) {
            return res.status(400).json({ message: 'Invalid fee record ID' });
        }

        const [existing] = await db.execute(
            'SELECT id FROM fees WHERE id = ?',
            [feeId]
        );

        if (!existing.length) {
            return res.status(404).json({ message: 'Fee record not found' });
        }

        await db.execute(
            'DELETE FROM fees WHERE id = ?',
            [feeId]
        );

        res.json({ message: 'Fee payment deleted successfully' });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: 'Unable to delete fee payment' });
    }
});


// ======================================
// NEW STUDENT FEE ACCOUNTS MODULE
// ======================================

router.get('/fee-accounts', async (req, res) => {
    try {
        const [accounts] = await db.execute(
            `SELECT
                sfa.id,
                sfa.student_id,
                s.name AS studentname,
                s.studentclass,
                fs.id AS fee_structure_id,
                fs.feedescription,
                sfa.amount_due,
                sfa.amount_paid,
                (sfa.amount_due - sfa.amount_paid) AS balance,
                sfa.created_at
             FROM student_fee_accounts sfa
             JOIN students s ON s.id = sfa.student_id
             JOIN fee_structure fs ON fs.id = sfa.fee_structure_id
             ORDER BY s.name, fs.feedescription`
        );

        res.json({
            message: 'Student fee accounts retrieved successfully',
            accounts
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: 'Unable to retrieve student fee accounts'
        });
    }
});

router.post('/fee-accounts', async (req, res) => {
    let connection;

    try {
        const { studentId, feeStructureIds } = req.body;
        const studentID = Number(studentId);

        if (
            !Number.isInteger(studentID) || studentID < 1 ||
            !Array.isArray(feeStructureIds) || feeStructureIds.length === 0
        ) {
            return res.status(400).json({
                message: 'Select a valid student and at least one fee'
            });
        }

        const selectedIds = [...new Set(feeStructureIds.map(Number))];

        if (selectedIds.some(id => !Number.isInteger(id) || id < 1)) {
            return res.status(400).json({
                message: 'One or more selected fee IDs are invalid'
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        const [students] = await connection.execute(
            'SELECT id, name, studentclass FROM students WHERE id = ?',
            [studentID]
        );

        if (!students.length) {
            await connection.rollback();
            return res.status(404).json({ message: 'Student not found' });
        }

        const student = students[0];
        const placeholders = selectedIds.map(() => '?').join(',');

        const [approvedFees] = await connection.execute(
            `SELECT id, studentclass, feedescription, amount
             FROM fee_structure
             WHERE id IN (${placeholders})
             AND studentclass = ?`,
            [...selectedIds, student.studentclass]
        );

        if (approvedFees.length !== selectedIds.length) {
            await connection.rollback();
            return res.status(400).json({
                message: 'One or more selected fees do not belong to this student class'
            });
        }

        const createdAccounts = [];
        const existingAccounts = [];

        for (const fee of approvedFees) {
            const [existing] = await connection.execute(
                `SELECT id FROM student_fee_accounts
                 WHERE student_id = ? AND fee_structure_id = ?`,
                [studentID, fee.id]
            );

            if (existing.length) {
                existingAccounts.push(fee.feedescription);
                continue;
            }

            const [result] = await connection.execute(
                `INSERT INTO student_fee_accounts
                 (student_id, fee_structure_id, amount_due, amount_paid)
                 VALUES (?, ?, ?, 0)`,
                [studentID, fee.id, fee.amount]
            );

            createdAccounts.push({
                id: result.insertId,
                feedescription: fee.feedescription,
                amount_due: fee.amount,
                amount_paid: 0,
                balance: fee.amount
            });
        }

        await connection.commit();

        res.status(201).json({
            message: 'Student fee accounts processed successfully',
            student: {
                id: student.id,
                name: student.name,
                studentclass: student.studentclass
            },
            createdAccounts,
            existingAccounts
        });
    } catch (error) {
        if (connection) await connection.rollback();

        console.error(error.message);
        res.status(500).json({
            message: 'Unable to create student fee accounts'
        });
    } finally {
        if (connection) connection.release();
    }
});


// ======================================
// EDIT AND DELETE STUDENT FEE ACCOUNTS
// ======================================

router.put('/fee-accounts/:id', async (req, res) => {
    try {
        const accountId = Number(req.params.id);
        const amountDue = Number(req.body.amountDue);

        if (!Number.isInteger(accountId) || accountId < 1) {
            return res.status(400).json({ message: 'Invalid fee account ID' });
        }

        if (
            req.body.amountDue === undefined ||
            req.body.amountDue === '' ||
            !Number.isFinite(amountDue) ||
            amountDue < 0
        ) {
            return res.status(400).json({
                message: 'Please enter a valid fee amount'
            });
        }

        const [accounts] = await db.execute(
            `SELECT id, amount_paid
             FROM student_fee_accounts
             WHERE id = ?`,
            [accountId]
        );

        if (!accounts.length) {
            return res.status(404).json({ message: 'Fee account not found' });
        }

        if (amountDue < Number(accounts[0].amount_paid)) {
            return res.status(400).json({
                message: 'The amount due cannot be less than the amount already paid'
            });
        }

        await db.execute(
            'UPDATE student_fee_accounts SET amount_due = ? WHERE id = ?',
            [amountDue, accountId]
        );

        const [updated] = await db.execute(
            `SELECT id, amount_due, amount_paid,
             (amount_due - amount_paid) AS balance
             FROM student_fee_accounts WHERE id = ?`,
            [accountId]
        );

        res.json({
            message: 'Fee amount updated successfully',
            account: updated[0]
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: 'Unable to update fee amount' });
    }
});


// ADMIN ONLY: Delete a fee account.
// It cannot be deleted while payment history exists.

router.delete(
    '/fee-accounts/:id',
    verifyToken,
    verifyRole('admin'),
    async (req, res) => {
        try {
            const accountId = Number(req.params.id);

            if (!Number.isInteger(accountId) || accountId < 1) {
                return res.status(400).json({
                    message: 'Invalid fee account ID'
                });
            }

            const [accounts] = await db.execute(
                'SELECT id FROM student_fee_accounts WHERE id = ?',
                [accountId]
            );

            if (!accounts.length) {
                return res.status(404).json({
                    message: 'Fee account not found'
                });
            }

            const [payments] = await db.execute(
                `SELECT id FROM fee_payments
                 WHERE student_fee_account_id = ?
                 LIMIT 1`,
                [accountId]
            );

            if (payments.length) {
                return res.status(409).json({
                    message: 'This fee cannot be deleted because it has payment history. Delete its payments first.'
                });
            }

            await db.execute(
                'DELETE FROM student_fee_accounts WHERE id = ?',
                [accountId]
            );

            res.json({ message: 'Fee account deleted successfully' });
        } catch (error) {
            console.error(error.message);
            res.status(500).json({
                message: 'Unable to delete fee account'
            });
        }
    }
);


// ======================================
// DELETE ALL FEE DETAILS FOR ONE STUDENT
// ADMIN ONLY
// ======================================


router.delete(
    '/student-fee-records/:studentId',
    verifyToken,
    verifyRole('admin'),
    async (req, res) => {
        let connection;

        try {
            const studentId = Number(req.params.studentId);

            if (!Number.isInteger(studentId) || studentId < 1) {
                return res.status(400).json({
                    message: 'Invalid student ID'
                });
            }

            connection = await db.getConnection();
            await connection.beginTransaction();

            // Confirm that the student exists
            const [students] = await connection.execute(
                'SELECT id, name FROM students WHERE id = ? FOR UPDATE',
                [studentId]
            );

            if (!students.length) {
                await connection.rollback();

                return res.status(404).json({
                    message: 'Student not found'
                });
            }

            // Find all fee accounts belonging to this student
            const [accounts] = await connection.execute(
                `SELECT id FROM student_fee_accounts
                 WHERE student_id = ?
                 FOR UPDATE`,
                [studentId]
            );

            if (!accounts.length) {
                await connection.rollback();

                return res.status(404).json({
                    message: 'This student has no fee records to delete'
                });
            }

            // Check whether payment history exists
            const [payments] = await connection.execute(
                `SELECT fp.id
                 FROM fee_payments fp
                 INNER JOIN student_fee_accounts sfa
                 ON fp.student_fee_account_id = sfa.id
                 WHERE sfa.student_id = ?
                 LIMIT 1`,
                [studentId]
            );

            // Preserve payment history
            if (payments.length) {
                await connection.rollback();

                return res.status(409).json({
                    message: 'These fee records have payment history and cannot be deleted. Payment records must be preserved.'
                });
            }

            // Delete fee accounts only when no payments exist
            await connection.execute(
                `DELETE FROM student_fee_accounts
                 WHERE student_id = ?`,
                [studentId]
            );

            await connection.commit();

            res.json({
                message: `Fee records for ${students[0].name} deleted successfully`,
                studentId
            });

        } catch (error) {
            if (connection) await connection.rollback();

            console.error(error.message);

            res.status(500).json({
                message: 'Unable to delete the student fee records'
            });

        } finally {
            if (connection) connection.release();
        }
    }
);



// ======================================
// INDIVIDUAL FEE PAYMENT MODULE
// ======================================

router.post('/fee-accounts/:id/payments', async (req, res) => {
    let connection;

    try {
        const accountId = Number(req.params.id);
        const amountPaid = Number(req.body.amountPaid);

        if (!Number.isInteger(accountId) || accountId < 1) {
            return res.status(400).json({
                message: 'Invalid student fee account ID'
            });
        }

        if (
            req.body.amountPaid === undefined ||
            req.body.amountPaid === '' ||
            !Number.isFinite(amountPaid) ||
            amountPaid <= 0
        ) {
            return res.status(400).json({
                message: 'Enter a valid payment amount greater than zero'
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        const [accounts] = await connection.execute(
            `SELECT id, amount_due, amount_paid
             FROM student_fee_accounts
             WHERE id = ?
             FOR UPDATE`,
            [accountId]
        );

        if (!accounts.length) {
            await connection.rollback();
            return res.status(404).json({
                message: 'Student fee account not found'
            });
        }

        const account = accounts[0];
        const balance = Number(account.amount_due) - Number(account.amount_paid);

        if (amountPaid > balance) {
            await connection.rollback();
            return res.status(400).json({
                message: 'Payment cannot be greater than the outstanding balance',
                balance
            });
        }

        await connection.execute(
            `INSERT INTO fee_payments
             (student_fee_account_id, amount_paid)
             VALUES (?, ?)`,
            [accountId, amountPaid]
        );

        await connection.execute(
            `UPDATE student_fee_accounts
             SET amount_paid = amount_paid + ?
             WHERE id = ?`,
            [amountPaid, accountId]
        );

        const [updatedAccounts] = await connection.execute(
            `SELECT id, amount_due, amount_paid,
             (amount_due - amount_paid) AS balance
             FROM student_fee_accounts WHERE id = ?`,
            [accountId]
        );

        await connection.commit();

        res.status(201).json({
            message: 'Payment recorded successfully',
            account: updatedAccounts[0]
        });
    } catch (error) {
        if (connection) await connection.rollback();

        console.error(error.message);
        res.status(500).json({ message: 'Unable to record payment' });
    } finally {
        if (connection) connection.release();
    }
});


// ======================================
// PAYMENT HISTORY MODULE
// ======================================

router.get('/fee-accounts/:id/payments', async (req, res) => {
    try {
        const accountId = Number(req.params.id);

        if (!Number.isInteger(accountId) || accountId < 1) {
            return res.status(400).json({
                message: 'Invalid student fee account ID'
            });
        }

        const [accounts] = await db.execute(
            'SELECT id FROM student_fee_accounts WHERE id = ?',
            [accountId]
        );

        if (!accounts.length) {
            return res.status(404).json({
                message: 'Student fee account not found'
            });
        }

        const [payments] = await db.execute(
            `SELECT * FROM fee_payments
             WHERE student_fee_account_id = ?
             ORDER BY payment_date DESC, id DESC`,
            [accountId]
        );

        res.json({
            message: 'Payment history retrieved successfully',
            payments
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: 'Unable to retrieve payment history'
        });
    }
});


// ======================================
// DELETE INDIVIDUAL PAYMENT
// ADMIN ONLY
// ======================================

router.delete(
    '/fee-accounts/:id/payments/:paymentId',
    verifyToken,
    verifyRole('admin'),
    async (req, res) => {
        let connection;

        try {
            const accountId = Number(req.params.id);
            const paymentId = Number(req.params.paymentId);

            if (
                !Number.isInteger(accountId) || accountId < 1 ||
                !Number.isInteger(paymentId) || paymentId < 1
            ) {
                return res.status(400).json({
                    message: 'Invalid fee account or payment ID'
                });
            }

            connection = await db.getConnection();
            await connection.beginTransaction();

            // Lock the fee account first
            const [accounts] = await connection.execute(
                `SELECT id
                 FROM student_fee_accounts
                 WHERE id = ?
                 FOR UPDATE`,
                [accountId]
            );

            if (!accounts.length) {
                await connection.rollback();
                return res.status(404).json({
                    message: 'Fee account not found'
                });
            }

            // Make sure this payment belongs to this fee account
            const [payments] = await connection.execute(
                `SELECT id
                 FROM fee_payments
                 WHERE id = ?
                 AND student_fee_account_id = ?
                 FOR UPDATE`,
                [paymentId, accountId]
            );

            if (!payments.length) {
                await connection.rollback();
                return res.status(404).json({
                    message: 'Payment record not found'
                });
            }

            // Delete only the selected payment
            await connection.execute(
                `DELETE FROM fee_payments
                 WHERE id = ?
                 AND student_fee_account_id = ?`,
                [paymentId, accountId]
            );

            // Recalculate the total from the remaining payment records
            const [totals] = await connection.execute(
                `SELECT COALESCE(SUM(amount_paid), 0) AS totalPaid
                 FROM fee_payments
                 WHERE student_fee_account_id = ?`,
                [accountId]
            );

            const totalPaid = Number(totals[0].totalPaid);

            await connection.execute(
                `UPDATE student_fee_accounts
                 SET amount_paid = ?
                 WHERE id = ?`,
                [totalPaid, accountId]
            );

            const [updatedAccounts] = await connection.execute(
                `SELECT id, amount_due, amount_paid,
                 (amount_due - amount_paid) AS balance
                 FROM student_fee_accounts
                 WHERE id = ?`,
                [accountId]
            );

            await connection.commit();

            res.json({
                message: 'Payment deleted successfully',
                account: updatedAccounts[0]
            });
        } catch (error) {
            if (connection) await connection.rollback();

            console.error(error.message);
            res.status(500).json({
                message: 'Unable to delete payment'
            });
        } finally {
            if (connection) connection.release();
        }
    }
);


// ======================================
// ADMIN ACCOUNT APPROVAL MODULE
// ======================================

// VIEW ACCOUNTS WAITING FOR APPROVAL
router.get(
    '/admin/pending-accounts',
    verifyToken,
    verifyRole('admin'),
    async (req, res) => {
        try {
            const [accounts] = await db.execute(
                `SELECT
                    id,
                    fullname,
                    email,
                    role,
                    student_id,
                    teacher_id,
                    account_status,
                    created_at
                 FROM users
                 WHERE account_status = 'pending'
                 ORDER BY created_at DESC`
            );

            res.json({
                message: 'Pending accounts retrieved successfully',
                accounts
            });

        } catch (error) {
            console.error(error.message);

            res.status(500).json({
                message: 'Unable to retrieve pending accounts'
            });
        }
    }
);


// APPROVE OR REJECT AN ACCOUNT
router.put(
    '/admin/accounts/:id/status',
    verifyToken,
    verifyRole('admin'),
    async (req, res) => {
        try {
            const accountId = Number(req.params.id);
            const { account_status } = req.body;

            if (!Number.isInteger(accountId) || accountId < 1) {
                return res.status(400).json({
                    message: 'Invalid account ID'
                });
            }

            if (!['approved', 'rejected'].includes(account_status)) {
                return res.status(400).json({
                    message: 'Status must be approved or rejected'
                });
            }

            const [accounts] = await db.execute(
                `SELECT id, fullname, role, account_status
                 FROM users
                 WHERE id = ?
                 AND role IN ('student', 'teacher')`,
                [accountId]
            );

            if (!accounts.length) {
                return res.status(404).json({
                    message: 'Student or teacher account not found'
                });
            }

            await db.execute(
                `UPDATE users
                 SET account_status = ?
                 WHERE id = ?`,
                [account_status, accountId]
            );

            res.json({
                message: account_status === 'approved'
                    ? 'Account approved successfully'
                    : 'Account rejected successfully',
                accountId,
                account_status
            });

        } catch (error) {
            console.error(error.message);

            res.status(500).json({
                message: 'Unable to update account status'
            });
        }
    }
);


// ======================================
// TIMETABLE MODULE
// ======================================

const allowedDays = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday'
];

const allowedClasses = [
    'JSS 1',
    'JSS 2',
    'JSS 3',
    'SS 1',
    'SS 2',
    'SS 3'
];

const validTime = (time) => {
    return typeof time === 'string' &&
        /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(time);
};

const validateLesson = (data) => {
    const {
        studentclass,
        day,
        subject,
        teacher,
        start_time,
        end_time
    } = data;

    if (
        !allowedClasses.includes(studentclass) ||
        !allowedDays.includes(day) ||
        typeof subject !== 'string' || !subject.trim() ||
        typeof teacher !== 'string' || !teacher.trim() ||
        !validTime(start_time) ||
        !validTime(end_time)
    ) {
        return 'Please provide a valid class, day, subject, teacher and lesson times';
    }

    if (start_time >= end_time) {
        return 'Lesson end time must be later than start time';
    }

    return null;
};

const checkLessonConflict = async (
    studentclass,
    day,
    start_time,
    end_time,
    excludeId = null
) => {
    let query = `
        SELECT id FROM timetable
        WHERE studentclass = ?
        AND day = ?
        AND start_time < ?
        AND end_time > ?
    `;

    const values = [studentclass, day, end_time, start_time];

    if (excludeId !== null) {
        query += ' AND id != ?';
        values.push(excludeId);
    }

    const [conflicts] = await db.execute(query, values);
    return conflicts.length > 0;
};

router.get('/timetable', async (req, res) => {
    try {
        const { studentclass } = req.query;

        let query = 'SELECT * FROM timetable';
        const values = [];

        if (studentclass) {
            query += ' WHERE studentclass = ?';
            values.push(studentclass);
        }

        query += `
            ORDER BY
            FIELD(day, 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'),
            start_time ASC
        `;

        const [timetable] = await db.execute(query, values);

        res.json({
            message: 'Timetable retrieved successfully',
            timetable
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: 'Unable to retrieve timetable' });
    }
});

router.post('/timetable', async (req, res) => {
    try {
        const {
            studentclass,
            day,
            subject,
            teacher,
            start_time,
            end_time
        } = req.body;

        const validationError = validateLesson(req.body);

        if (validationError) {
            return res.status(400).json({ message: validationError });
        }

        const conflict = await checkLessonConflict(
            studentclass,
            day,
            start_time,
            end_time
        );

        if (conflict) {
            return res.status(409).json({
                message: `This class already has a lesson scheduled during that time on ${day}`
            });
        }

        const [result] = await db.execute(
            `INSERT INTO timetable
             (studentclass, day, subject, teacher, start_time, end_time)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [studentclass, day, subject.trim(), teacher.trim(), start_time, end_time]
        );

        const [savedLessons] = await db.execute(
            'SELECT * FROM timetable WHERE id = ?',
            [result.insertId]
        );

        res.status(201).json({
            message: 'Lesson added successfully',
            lesson: savedLessons[0]
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: 'Unable to add lesson' });
    }
});

router.put('/timetable/:id', async (req, res) => {
    try {
        const lessonId = Number(req.params.id);

        if (!Number.isInteger(lessonId) || lessonId < 1) {
            return res.status(400).json({
                message: 'Invalid timetable lesson ID'
            });
        }

        const validationError = validateLesson(req.body);

        if (validationError) {
            return res.status(400).json({ message: validationError });
        }

        const {
            studentclass,
            day,
            subject,
            teacher,
            start_time,
            end_time
        } = req.body;

        const [existing] = await db.execute(
            'SELECT id FROM timetable WHERE id = ?',
            [lessonId]
        );

        if (!existing.length) {
            return res.status(404).json({
                message: 'Timetable lesson not found'
            });
        }

        const conflict = await checkLessonConflict(
            studentclass,
            day,
            start_time,
            end_time,
            lessonId
        );

        if (conflict) {
            return res.status(409).json({
                message: `This class already has a lesson scheduled during that time on ${day}`
            });
        }

        await db.execute(
            `UPDATE timetable
             SET studentclass = ?, day = ?, subject = ?, teacher = ?,
                 start_time = ?, end_time = ?
             WHERE id = ?`,
            [studentclass, day, subject.trim(), teacher.trim(), start_time, end_time, lessonId]
        );

        const [updatedLessons] = await db.execute(
            'SELECT * FROM timetable WHERE id = ?',
            [lessonId]
        );

        res.json({
            message: 'Timetable lesson updated successfully',
            lesson: updatedLessons[0]
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: 'Unable to update timetable lesson'
        });
    }
});

router.delete('/timetable/:id', async (req, res) => {
    try {
        const lessonId = Number(req.params.id);

        if (!Number.isInteger(lessonId) || lessonId < 1) {
            return res.status(400).json({
                message: 'Invalid timetable lesson ID'
            });
        }

        const [existing] = await db.execute(
            'SELECT id FROM timetable WHERE id = ?',
            [lessonId]
        );

        if (!existing.length) {
            return res.status(404).json({
                message: 'Timetable lesson not found'
            });
        }

        await db.execute(
            'DELETE FROM timetable WHERE id = ?',
            [lessonId]
        );

        res.json({ message: 'Timetable lesson deleted successfully' });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: 'Unable to delete timetable lesson'
        });
    }
});


// ======================================
// EXPORT ROUTER
// ======================================

module.exports = router;
