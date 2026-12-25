
const express = require('express');
const router = express.Router();

const db = require('../config/db');

const {
    verifyToken,
    verifyRole
} = require('../middleware/authMiddleware');


// ======================================
// HELPER FUNCTIONS
// ======================================

function cleanTeacherSubjects(value) {
    const values = Array.isArray(value)
        ? value
        : String(value || '').split(',');

    return [...new Set(
        values
            .map(subject => String(subject).trim().replace(/\s+/g, ' '))
            .filter(Boolean)
    )];
}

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

const validTime = (time) =>
    typeof time === 'string' &&
    /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(time);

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


// Check that a teacher has an approved account.
async function getApprovedTeacher(name) {
    const [teachers] = await db.execute(
        `SELECT t.id, t.name
         FROM teachers t
         INNER JOIN users u ON u.teacher_id = t.id
         WHERE u.role = 'teacher'
         AND u.account_status = 'approved'
         AND t.name = ?
         LIMIT 1`,
        [name]
    );

    return teachers[0] || null;
}


// Check that a student has an approved account.
async function getApprovedStudent(studentId) {
    const [students] = await db.execute(
        `SELECT s.*
         FROM students s
         INNER JOIN users u ON u.student_id = s.id
         WHERE s.id = ?
         AND u.role = 'student'
         AND u.account_status = 'approved'
         LIMIT 1`,
        [studentId]
    );

    return students[0] || null;
}


async function checkLessonConflict(
    studentclass,
    day,
    start_time,
    end_time,
    excludeId = null
) {
    let query = `
        SELECT id FROM timetable
        WHERE studentclass = ?
        AND day = ?
        AND start_time < ?
        AND end_time > ?
    `;

    const values = [
        studentclass,
        day,
        end_time,
        start_time
    ];

    if (excludeId !== null) {
        query += ' AND id != ?';
        values.push(excludeId);
    }

    const [conflicts] = await db.execute(query, values);

    return conflicts.length > 0;
}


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
// SELF-REGISTRATION ONLY
// ======================================

router.get('/students', async (req, res) => {
    try {
        const [students] = await db.execute(
            `SELECT s.*
             FROM students s
             INNER JOIN users u ON u.student_id = s.id
             WHERE u.role = 'student'
             AND u.account_status = 'approved'
             ORDER BY s.id DESC`
        );

        res.json({
            message: 'Approved students retrieved successfully',
            students
        });

    } catch (error) {
        console.error('Retrieve students error:', error.message);

        res.status(500).json({
            message: 'Unable to retrieve approved students'
        });
    }
});


// ======================================
// UPDATE STUDENT DETAILS
// ======================================

router.put('/students/:id', async (req, res) => {
    let connection;

    try {
        const studentId = Number(req.params.id);

        const {
            name,
            studentclass,
            admission_number,
            email
        } = req.body;

        const cleanName = typeof name === 'string' ? name.trim() : '';
        const cleanAdmissionNumber =
            typeof admission_number === 'string'
                ? admission_number.trim()
                : '';
        const cleanEmail =
            typeof email === 'string'
                ? email.trim().toLowerCase()
                : '';

        if (!Number.isInteger(studentId) || studentId < 1) {
            return res.status(400).json({
                message: 'Invalid student ID'
            });
        }

        if (
            !cleanName ||
            !allowedClasses.includes(studentclass) ||
            !cleanAdmissionNumber ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
        ) {
            return res.status(400).json({
                message: 'Please provide a valid name, class, admission number and email'
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        const [students] = await connection.execute(
            `SELECT s.id, u.id AS user_id
             FROM students s
             INNER JOIN users u ON u.student_id = s.id
             WHERE s.id = ?
             AND u.role = 'student'
             AND u.account_status = 'approved'
             FOR UPDATE`,
            [studentId]
        );

        if (!students.length) {
            await connection.rollback();

            return res.status(404).json({
                message: 'Approved student not found'
            });
        }

        const userId = students[0].user_id;

        const [duplicateEmails] = await connection.execute(
            `SELECT id FROM users
             WHERE email = ?
             AND id != ?
             LIMIT 1`,
            [cleanEmail, userId]
        );

        if (duplicateEmails.length) {
            await connection.rollback();

            return res.status(409).json({
                message: 'This email address is already used by another account'
            });
        }

        await connection.execute(
            `UPDATE students
             SET name = ?,
                 studentclass = ?,
                 admission_number = ?,
                 email = ?
             WHERE id = ?`,
            [
                cleanName,
                studentclass,
                cleanAdmissionNumber,
                cleanEmail,
                studentId
            ]
        );

        await connection.execute(
            `UPDATE users
             SET fullname = ?,
                 email = ?
             WHERE id = ?`,
            [cleanName, cleanEmail, userId]
        );

        const [updatedStudents] = await connection.execute(
            'SELECT * FROM students WHERE id = ?',
            [studentId]
        );

        await connection.commit();

        res.json({
            message: 'Student details updated successfully',
            student: updatedStudents[0]
        });

    } catch (error) {
        if (connection) await connection.rollback();

        console.error('Update student error:', error.message);

        res.status(500).json({
            message: 'Unable to update student details'
        });

    } finally {
        if (connection) connection.release();
    }
});



// ======================================
// TEACHERS MODULE
// SELF-REGISTRATION ONLY
// ======================================

router.get('/teachers', async (req, res) => {
    try {
        const [teachers] = await db.execute(
            `SELECT
                t.*,
                u.account_status
             FROM teachers t
             INNER JOIN users u ON u.teacher_id = t.id
             WHERE u.role = 'teacher'
             AND u.account_status = 'approved'
             ORDER BY t.id DESC`
        );

        if (teachers.length === 0) {
            return res.json({
                message: 'No approved teachers found',
                teachers: []
            });
        }

        const teacherIds = teachers.map(teacher => teacher.id);
        const placeholders = teacherIds.map(() => '?').join(',');

        const [subjectRows] = await db.execute(
            `SELECT teacher_id, subject
             FROM teacher_subjects
             WHERE teacher_id IN (${placeholders})
             ORDER BY subject ASC`,
            teacherIds
        );

        const subjectsByTeacher = {};

        subjectRows.forEach(row => {
            if (!subjectsByTeacher[row.teacher_id]) {
                subjectsByTeacher[row.teacher_id] = [];
            }

            subjectsByTeacher[row.teacher_id].push(row.subject);
        });

        const formattedTeachers = teachers.map(teacher => {
            const subjects = subjectsByTeacher[teacher.id]?.length
                ? subjectsByTeacher[teacher.id]
                : cleanTeacherSubjects(teacher.subject);

            return {
                ...teacher,
                subjects,
                subject: subjects.join(', ')
            };
        });

        res.json({
            message: 'Approved teachers retrieved successfully',
            teachers: formattedTeachers
        });

    } catch (error) {
        console.error('Retrieve teachers error:', error.message);

        res.status(500).json({
            message: 'Unable to retrieve approved teachers'
        });
    }
});


// ======================================
// UPDATE TEACHER DETAILS
// ======================================

router.put('/teachers/:id', async (req, res) => {
    let connection;

    try {
        const teacherId = Number(req.params.id);

        const {
            name,
            staff_id,
            subject,
            email,
            phone
        } = req.body;

        const cleanName = typeof name === 'string' ? name.trim() : '';
        const cleanStaffId =
            typeof staff_id === 'string' ? staff_id.trim() : '';
        const cleanEmail =
            typeof email === 'string'
                ? email.trim().toLowerCase()
                : '';
        const cleanPhone =
            typeof phone === 'string' ? phone.trim() : '';

        const subjects = cleanTeacherSubjects(subject);

        if (!Number.isInteger(teacherId) || teacherId < 1) {
            return res.status(400).json({
                message: 'Invalid teacher ID'
            });
        }

        if (
            !cleanName ||
            !cleanStaffId ||
            subjects.length === 0 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ||
            !cleanPhone
        ) {
            return res.status(400).json({
                message: 'Please provide a valid name, staff ID, subject, email and phone number'
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        const [teachers] = await connection.execute(
            `SELECT t.id, u.id AS user_id
             FROM teachers t
             INNER JOIN users u ON u.teacher_id = t.id
             WHERE t.id = ?
             AND u.role = 'teacher'
             AND u.account_status = 'approved'
             FOR UPDATE`,
            [teacherId]
        );

        if (!teachers.length) {
            await connection.rollback();

            return res.status(404).json({
                message: 'Approved teacher not found'
            });
        }

        const userId = teachers[0].user_id;

        const [duplicateEmails] = await connection.execute(
            `SELECT id FROM users
             WHERE email = ?
             AND id != ?
             LIMIT 1`,
            [cleanEmail, userId]
        );

        if (duplicateEmails.length) {
            await connection.rollback();

            return res.status(409).json({
                message: 'This email address is already used by another account'
            });
        }

        await connection.execute(
            `UPDATE teachers
             SET name = ?,
                 staff_id = ?,
                 subject = ?,
                 email = ?,
                 phone = ?
             WHERE id = ?`,
            [
                cleanName,
                cleanStaffId,
                subjects[0],
                cleanEmail,
                cleanPhone,
                teacherId
            ]
        );

        // Keep the teacher's complete subject list synchronized.
        await connection.execute(
            'DELETE FROM teacher_subjects WHERE teacher_id = ?',
            [teacherId]
        );

        for (const teacherSubject of subjects) {
            await connection.execute(
                `INSERT INTO teacher_subjects
                 (teacher_id, subject)
                 VALUES (?, ?)`,
                [teacherId, teacherSubject]
            );
        }

        await connection.execute(
            `UPDATE users
             SET fullname = ?,
                 email = ?
             WHERE id = ?`,
            [cleanName, cleanEmail, userId]
        );

        const [updatedTeachers] = await connection.execute(
            'SELECT * FROM teachers WHERE id = ?',
            [teacherId]
        );

        await connection.commit();

        res.json({
            message: 'Teacher details updated successfully',
            teacher: {
                ...updatedTeachers[0],
                subjects,
                subject: subjects.join(', ')
            }
        });

    } catch (error) {
        if (connection) await connection.rollback();

        console.error('Update teacher error:', error.message);

        res.status(500).json({
            message: 'Unable to update teacher details'
        });

    } finally {
        if (connection) connection.release();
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

        res.status(500).json({
            message: 'Unable to retrieve classes'
        });
    }
});


router.post('/classes', async (req, res) => {
    try {
        const { name, teacher } = req.body;

        if (
            typeof name !== 'string' || !name.trim() ||
            typeof teacher !== 'string' || !teacher.trim()
        ) {
            return res.status(400).json({
                message: 'Class name and class teacher are required'
            });
        }

        const approvedTeacher = await getApprovedTeacher(teacher.trim());

        if (!approvedTeacher) {
            return res.status(400).json({
                message: 'Select an approved teacher'
            });
        }

        const [result] = await db.execute(
            'INSERT INTO classes (name, teacher) VALUES (?, ?)',
            [name.trim(), approvedTeacher.name]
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

        res.status(500).json({
            message: 'Unable to register class'
        });
    }
});


router.put('/classes/:id', async (req, res) => {
    try {
        const classId = Number(req.params.id);
        const { name, teacher } = req.body;

        if (!Number.isInteger(classId) || classId < 1) {
            return res.status(400).json({
                message: 'Invalid class ID'
            });
        }

        if (
            typeof name !== 'string' || !name.trim() ||
            typeof teacher !== 'string' || !teacher.trim()
        ) {
            return res.status(400).json({
                message: 'Class name and class teacher are required'
            });
        }

        const approvedTeacher = await getApprovedTeacher(teacher.trim());

        if (!approvedTeacher) {
            return res.status(400).json({
                message: 'Select an approved teacher'
            });
        }

        const [existing] = await db.execute(
            'SELECT id FROM classes WHERE id = ?',
            [classId]
        );

        if (!existing.length) {
            return res.status(404).json({
                message: 'Class not found'
            });
        }

        await db.execute(
            'UPDATE classes SET name = ?, teacher = ? WHERE id = ?',
            [name.trim(), approvedTeacher.name, classId]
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

        res.status(500).json({
            message: 'Unable to update class'
        });
    }
});


router.delete('/classes/:id', async (req, res) => {
    try {
        const classId = Number(req.params.id);

        if (!Number.isInteger(classId) || classId < 1) {
            return res.status(400).json({
                message: 'Invalid class ID'
            });
        }

        const [existing] = await db.execute(
            'SELECT id FROM classes WHERE id = ?',
            [classId]
        );

        if (!existing.length) {
            return res.status(404).json({
                message: 'Class not found'
            });
        }

        await db.execute(
            'DELETE FROM classes WHERE id = ?',
            [classId]
        );

        res.json({
            message: 'Class deleted successfully'
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            message: 'Unable to delete class'
        });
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
        console.error('Retrieve results error:', error.message);

        res.status(500).json({
            message: 'Unable to retrieve results'
        });
    }
});


// ======================================
// ADD NEW STUDENT RESULT
// ======================================

router.post('/results', async (req, res) => {
    try {
        const {
            student_id,
            subject,
            test,
            exam
        } = req.body;

        const studentId = Number(student_id);

        if (!Number.isInteger(studentId) || studentId < 1) {
            return res.status(400).json({
                message: 'Please select a valid student'
            });
        }

        if (typeof subject !== 'string' || !subject.trim()) {
            return res.status(400).json({
                message: 'Please enter a subject'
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
            !Number.isInteger(testScore) ||
            testScore < 0 || testScore > 30 ||
            !Number.isInteger(examScore) ||
            examScore < 0 || examScore > 70
        ) {
            return res.status(400).json({
                message: 'Test score must be 0–30 and examination score 0–70'
            });
        }

        // Confirm that the selected student is approved.
        const student = await getApprovedStudent(studentId);

        if (!student) {
            return res.status(404).json({
                message: 'Approved student not found'
            });
        }

        const total = testScore + examScore;

        const [result] = await db.execute(
            `INSERT INTO results
             (student_id, name, studentclass, subject, test, exam, total)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                student.id,
                student.name,
                student.studentclass,
                subject.trim(),
                testScore,
                examScore,
                total
            ]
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
        console.error('Save result error:', error.message);

        res.status(500).json({
            message: 'Unable to save result'
        });
    }
});


// ======================================
// UPDATE STUDENT RESULT
// ======================================

router.put('/results/:id', async (req, res) => {
    try {
        const resultId = Number(req.params.id);
        const studentId = Number(req.body.student_id);

        const { subject, test, exam } = req.body;

        if (!Number.isInteger(resultId) || resultId < 1) {
            return res.status(400).json({
                message: 'Invalid result ID'
            });
        }

        if (!Number.isInteger(studentId) || studentId < 1) {
            return res.status(400).json({
                message: 'Please select a valid student'
            });
        }

        if (typeof subject !== 'string' || !subject.trim()) {
            return res.status(400).json({
                message: 'Please enter a subject'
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
            !Number.isInteger(testScore) ||
            testScore < 0 || testScore > 30 ||
            !Number.isInteger(examScore) ||
            examScore < 0 || examScore > 70
        ) {
            return res.status(400).json({
                message: 'Test score must be 0–30 and examination score 0–70'
            });
        }

        const student = await getApprovedStudent(studentId);

        if (!student) {
            return res.status(404).json({
                message: 'Approved student not found'
            });
        }

        const [existing] = await db.execute(
            'SELECT id FROM results WHERE id = ?',
            [resultId]
        );

        if (!existing.length) {
            return res.status(404).json({
                message: 'Result not found'
            });
        }

        const total = testScore + examScore;

        await db.execute(
            `UPDATE results
             SET student_id = ?,
                 name = ?,
                 studentclass = ?,
                 subject = ?,
                 test = ?,
                 exam = ?,
                 total = ?
             WHERE id = ?`,
            [
                student.id,
                student.name,
                student.studentclass,
                subject.trim(),
                testScore,
                examScore,
                total,
                resultId
            ]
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
        console.error('Update result error:', error.message);

        res.status(500).json({
            message: 'Unable to update result'
        });
    }
});


// ======================================
// DELETE STUDENT RESULT
// ======================================

router.delete('/results/:id', async (req, res) => {
    try {
        const resultId = Number(req.params.id);

        if (!Number.isInteger(resultId) || resultId < 1) {
            return res.status(400).json({
                message: 'Invalid result ID'
            });
        }

        const [existing] = await db.execute(
            'SELECT id FROM results WHERE id = ?',
            [resultId]
        );

        if (!existing.length) {
            return res.status(404).json({
                message: 'Result not found'
            });
        }

        await db.execute(
            'DELETE FROM results WHERE id = ?',
            [resultId]
        );

        res.json({
            message: 'Result deleted successfully'
        });

    } catch (error) {
        console.error('Delete result error:', error.message);

        res.status(500).json({
            message: 'Unable to delete result'
        });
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
        const {
            studentname,
            studentclass,
            date,
            status
        } = req.body;

        const allowedStatuses = ['Present', 'Absent', 'Late'];

        if (
            typeof studentname !== 'string' || !studentname.trim() ||
            typeof studentclass !== 'string' || !studentclass.trim() ||
            typeof date !== 'string' ||
            !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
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
            [
                studentname.trim(),
                studentclass.trim(),
                date,
                status
            ]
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

        const {
            studentname,
            studentclass,
            date,
            status
        } = req.body;

        const allowedStatuses = ['Present', 'Absent', 'Late'];

        if (!Number.isInteger(attendanceId) || attendanceId < 1) {
            return res.status(400).json({
                message: 'Invalid attendance ID'
            });
        }

        if (
            typeof studentname !== 'string' || !studentname.trim() ||
            typeof studentclass !== 'string' || !studentclass.trim() ||
            typeof date !== 'string' ||
            !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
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
            [
                studentname.trim(),
                studentclass.trim(),
                date,
                status,
                attendanceId
            ]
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
            return res.status(400).json({
                message: 'Invalid attendance ID'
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
            'DELETE FROM attendance WHERE id = ?',
            [attendanceId]
        );

        res.json({
            message: 'Attendance deleted successfully'
        });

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

        res.json({
            message: 'Fees retrieved successfully',
            fees
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            message: 'Unable to retrieve fee records'
        });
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
            !Number.isFinite(total) ||
            !Number.isFinite(paid) ||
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
            [
                studentname.trim(),
                studentclass.trim(),
                feedescription.trim(),
                total,
                paid
            ]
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

        res.status(500).json({
            message: 'Unable to record fee payment'
        });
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
            return res.status(400).json({
                message: 'Invalid fee record ID'
            });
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
            !Number.isFinite(total) ||
            !Number.isFinite(paid) ||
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
            return res.status(404).json({
                message: 'Fee record not found'
            });
        }

        await db.execute(
            `UPDATE fees
             SET studentname = ?, studentclass = ?, feedescription = ?,
                 totalamount = ?, amountpaid = ?
             WHERE id = ?`,
            [
                studentname.trim(),
                studentclass.trim(),
                feedescription.trim(),
                total,
                paid,
                feeId
            ]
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

        res.status(500).json({
            message: 'Unable to update fee payment'
        });
    }
});


router.delete('/fees/:id', async (req, res) => {
    try {
        const feeId = Number(req.params.id);

        if (!Number.isInteger(feeId) || feeId < 1) {
            return res.status(400).json({
                message: 'Invalid fee record ID'
            });
        }

        const [existing] = await db.execute(
            'SELECT id FROM fees WHERE id = ?',
            [feeId]
        );

        if (!existing.length) {
            return res.status(404).json({
                message: 'Fee record not found'
            });
        }

        await db.execute(
            'DELETE FROM fees WHERE id = ?',
            [feeId]
        );

        res.json({
            message: 'Fee payment deleted successfully'
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            message: 'Unable to delete fee payment'
        });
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
             INNER JOIN students s ON s.id = sfa.student_id
             INNER JOIN users u ON u.student_id = s.id
             INNER JOIN fee_structure fs ON fs.id = sfa.fee_structure_id
             WHERE u.role = 'student'
             AND u.account_status = 'approved'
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
            !Array.isArray(feeStructureIds) ||
            feeStructureIds.length === 0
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
            `SELECT s.id, s.name, s.studentclass
             FROM students s
             INNER JOIN users u ON u.student_id = s.id
             WHERE s.id = ?
             AND u.role = 'student'
             AND u.account_status = 'approved'`,
            [studentID]
        );

        if (!students.length) {
            await connection.rollback();

            return res.status(404).json({
                message: 'Approved student not found'
            });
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
                `SELECT id
                 FROM student_fee_accounts
                 WHERE student_id = ?
                 AND fee_structure_id = ?`,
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
// EDIT STUDENT FEE ACCOUNTS
// ======================================

router.put('/fee-accounts/:id', async (req, res) => {
    try {
        const accountId = Number(req.params.id);
        const amountDue = Number(req.body.amountDue);

        if (!Number.isInteger(accountId) || accountId < 1) {
            return res.status(400).json({
                message: 'Invalid fee account ID'
            });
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
            return res.status(404).json({
                message: 'Fee account not found'
            });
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
             FROM student_fee_accounts
             WHERE id = ?`,
            [accountId]
        );

        res.json({
            message: 'Fee amount updated successfully',
            account: updated[0]
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            message: 'Unable to update fee amount'
        });
    }
});


// ======================================
// DELETE STUDENT FEE ACCOUNT
// ======================================

router.delete('/fee-accounts/:id', async (req, res) => {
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
            `SELECT id
             FROM fee_payments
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

        res.json({
            message: 'Fee account deleted successfully'
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            message: 'Unable to delete fee account'
        });
    }
});


// ======================================
// DELETE ALL FEE DETAILS FOR ONE STUDENT
// ======================================

router.delete('/student-fee-records/:studentId', async (req, res) => {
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

        const [accounts] = await connection.execute(
            `SELECT id
             FROM student_fee_accounts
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

        const [payments] = await connection.execute(
            `SELECT fp.id
             FROM fee_payments fp
             INNER JOIN student_fee_accounts sfa
             ON fp.student_fee_account_id = sfa.id
             WHERE sfa.student_id = ?
             LIMIT 1`,
            [studentId]
        );

        if (payments.length) {
            await connection.rollback();

            return res.status(409).json({
                message: 'These fee records have payment history and cannot be deleted. Payment records must be preserved.'
            });
        }

        await connection.execute(
            'DELETE FROM student_fee_accounts WHERE student_id = ?',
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
});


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

        const balance =
            Number(account.amount_due) - Number(account.amount_paid);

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
             FROM student_fee_accounts
             WHERE id = ?`,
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

        res.status(500).json({
            message: 'Unable to record payment'
        });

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
// ======================================

router.delete(
    '/fee-accounts/:id/payments/:paymentId',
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

            await connection.execute(
                `DELETE FROM fee_payments
                 WHERE id = ?
                 AND student_fee_account_id = ?`,
                [paymentId, accountId]
            );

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

router.get('/admin/pending-accounts', async (req, res) => {
    try {
        const [accounts] = await db.execute(
            `SELECT
                id,
                fullname,
                email,
                role,
                student_id,
                teacher_id,
                staff_record_id,
                account_status,
                created_at
             FROM users
             WHERE account_status = 'pending'
             AND role IN ('student', 'teacher', 'staff')
             ORDER BY created_at DESC`
        );

        res.json({
            message: 'Pending accounts retrieved successfully',
            accounts
        });

    } catch (error) {
        console.error('Pending accounts error:', error.message);

        res.status(500).json({
            message: 'Unable to retrieve pending accounts'
        });
    }
});


router.put('/admin/accounts/:id/status', async (req, res) => {
    let connection;

    try {
        const accountId = Number(req.params.id);
        const { account_status, studentclass } = req.body;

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

        connection = await db.getConnection();
        await connection.beginTransaction();

        const [accounts] = await connection.execute(
            `SELECT
                id,
                fullname,
                role,
                student_id,
                account_status
             FROM users
             WHERE id = ?
             AND role IN ('student', 'teacher', 'staff')
             FOR UPDATE`,
            [accountId]
        );

        if (!accounts.length) {
            await connection.rollback();

            return res.status(404).json({
                message: 'Student, teacher or staff account not found'
            });
        }

        const account = accounts[0];

        if (account.account_status !== 'pending') {
            await connection.rollback();

            return res.status(409).json({
                message: 'This account has already been reviewed'
            });
        }

        // Students must be assigned to a class before approval.
        if (
            account.role === 'student' &&
            account_status === 'approved'
        ) {
            if (!allowedClasses.includes(studentclass)) {
                await connection.rollback();

                return res.status(400).json({
                    message: 'Please select a valid class before approving this student'
                });
            }

            if (!account.student_id) {
                await connection.rollback();

                return res.status(400).json({
                    message: 'This student account has no linked student record'
                });
            }

            const [students] = await connection.execute(
                'SELECT id FROM students WHERE id = ?',
                [account.student_id]
            );

            if (!students.length) {
                await connection.rollback();

                return res.status(404).json({
                    message: 'The linked student record could not be found'
                });
            }

            await connection.execute(
                'UPDATE students SET studentclass = ? WHERE id = ?',
                [studentclass, account.student_id]
            );
        }

        await connection.execute(
            `UPDATE users
             SET account_status = ?
             WHERE id = ?`,
            [account_status, accountId]
        );

        await connection.commit();

        res.json({
            message: account_status === 'approved'
                ? account.role === 'student'
                    ? `Student approved and assigned to ${studentclass} successfully`
                    : 'Account approved successfully'
                : 'Account rejected successfully',
            accountId,
            role: account.role,
            account_status,
            studentclass: account.role === 'student' && account_status === 'approved'
                ? studentclass
                : null
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error('Account approval error:', error.message);

        res.status(500).json({
            message: 'Unable to update account status'
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});


// ======================================
// TIMETABLE MODULE
// ======================================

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

        res.status(500).json({
            message: 'Unable to retrieve timetable'
        });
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
            return res.status(400).json({
                message: validationError
            });
        }

        const approvedTeacher = await getApprovedTeacher(teacher.trim());

        if (!approvedTeacher) {
            return res.status(400).json({
                message: 'Select an approved teacher'
            });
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
            [
                studentclass,
                day,
                subject.trim(),
                approvedTeacher.name,
                start_time,
                end_time
            ]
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

        res.status(500).json({
            message: 'Unable to add lesson'
        });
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
            return res.status(400).json({
                message: validationError
            });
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

        const approvedTeacher = await getApprovedTeacher(teacher.trim());

        if (!approvedTeacher) {
            return res.status(400).json({
                message: 'Select an approved teacher'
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
            [
                studentclass,
                day,
                subject.trim(),
                approvedTeacher.name,
                start_time,
                end_time,
                lessonId
            ]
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

        res.json({
            message: 'Timetable lesson deleted successfully'
        });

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
