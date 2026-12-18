
const express = require('express');
const router = express.Router();

const db = require('../config/db');

const {
    verifyToken,
    verifyRole
} = require('../middleware/authMiddleware');

router.use(verifyToken, verifyRole('teacher'));


// ======================================
// HELPER: GET TEACHER INFORMATION
// ======================================

async function getTeacher(req) {
    const teacherId = req.user.teacherId;

    if (!teacherId) {
        return null;
    }

    const [teachers] = await db.execute(
        `SELECT id, name
         FROM teachers
         WHERE id = ?
         LIMIT 1`,
        [teacherId]
    );

    return teachers.length ? teachers[0] : null;
}


// ======================================
// HELPER: CHECK ASSIGNED CLASS
// ======================================

async function hasAssignedClass(teacher, className) {
    const [classes] = await db.execute(
        `SELECT id
         FROM classes
         WHERE name = ?
         AND teacher = ?
         LIMIT 1`,
        [className, teacher.name]
    );

    return classes.length > 0;
}


// ======================================
// HELPER: CHECK REGISTERED SUBJECT
// ======================================

async function hasSubject(teacherId, subject) {
    const [subjects] = await db.execute(
        `SELECT id
         FROM teacher_subjects
         WHERE teacher_id = ?
         AND LOWER(TRIM(subject)) = LOWER(TRIM(?))
         LIMIT 1`,
        [teacherId, subject]
    );

    return subjects.length > 0;
}


// ======================================
// GET TEACHER'S ASSIGNED CLASSES
// ======================================

router.get('/classes', async (req, res) => {
    try {
        const teacher = await getTeacher(req);

        if (!teacher) {
            return res.status(404).json({
                message: 'Teacher record not found.'
            });
        }

        const [classes] = await db.execute(
            `SELECT id, name, created_at
             FROM classes
             WHERE teacher = ?
             ORDER BY name ASC`,
            [teacher.name]
        );

        return res.json({ classes });

    } catch (error) {
        console.error('Teacher classes error:', error);

        return res.status(500).json({
            message: 'Unable to load assigned classes.'
        });
    }
});


// ======================================
// GET TEACHER'S SUBJECTS
// ======================================

router.get('/subjects', async (req, res) => {
    try {
        const teacher = await getTeacher(req);

        if (!teacher) {
            return res.status(404).json({
                message: 'Teacher record not found.'
            });
        }

        const [subjects] = await db.execute(
            `SELECT id, subject
             FROM teacher_subjects
             WHERE teacher_id = ?
             ORDER BY subject ASC`,
            [teacher.id]
        );

        return res.json({ subjects });

    } catch (error) {
        console.error('Teacher subjects error:', error);

        return res.status(500).json({
            message: 'Unable to load teaching subjects.'
        });
    }
});


// ======================================
// GET RESULTS FOR ASSIGNED CLASSES
// ======================================

router.get('/results', async (req, res) => {
    try {
        const teacher = await getTeacher(req);

        if (!teacher) {
            return res.status(404).json({
                message: 'Teacher record not found.'
            });
        }

        const [results] = await db.execute(
            `SELECT r.*
             FROM results r
             INNER JOIN classes c
                ON c.name = r.studentclass
             INNER JOIN teacher_subjects ts
                ON ts.teacher_id = ?
                AND LOWER(TRIM(ts.subject)) = LOWER(TRIM(r.subject))
             WHERE c.teacher = ?
             ORDER BY r.studentclass, r.subject, r.name`,
            [teacher.id, teacher.name]
        );

        return res.json({ results });

    } catch (error) {
        console.error('Teacher results error:', error);

        return res.status(500).json({
            message: 'Unable to load results.'
        });
    }
});


// ======================================
// ADD RESULT
// ======================================

router.post('/results', async (req, res) => {
    try {
        const teacher = await getTeacher(req);

        if (!teacher) {
            return res.status(404).json({
                message: 'Teacher record not found.'
            });
        }

        const {
            name,
            studentclass,
            subject,
            test,
            exam
        } = req.body;

        if (
            typeof name !== 'string' ||
            typeof studentclass !== 'string' ||
            typeof subject !== 'string' ||
            !name.trim() ||
            !studentclass.trim() ||
            !subject.trim()
        ) {
            return res.status(400).json({
                message: 'Please provide the student, class and subject.'
            });
        }

        const testScore = Number(test);
        const examScore = Number(exam);

        if (
            !Number.isInteger(testScore) ||
            !Number.isInteger(examScore) ||
            testScore < 0 ||
            testScore > 30 ||
            examScore < 0 ||
            examScore > 70
        ) {
            return res.status(400).json({
                message: 'Test must be 0–30 and exam must be 0–70.'
            });
        }

        const className = studentclass.trim();
        const subjectName = subject.trim();
        const studentName = name.trim();

        if (!(await hasAssignedClass(teacher, className))) {
            return res.status(403).json({
                message: 'You are not assigned to this class.'
            });
        }

        if (!(await hasSubject(teacher.id, subjectName))) {
            return res.status(403).json({
                message: 'You are not registered to teach this subject.'
            });
        }

        const [students] = await db.execute(
            `SELECT id
             FROM students
             WHERE LOWER(TRIM(name)) = LOWER(TRIM(?))
             AND LOWER(TRIM(studentclass)) = LOWER(TRIM(?))
             LIMIT 1`,
            [studentName, className]
        );

        if (!students.length) {
            return res.status(404).json({
                message: 'Student not found in the selected class.'
            });
        }

        const total = testScore + examScore;

        await db.execute(
            `INSERT INTO results
            (name, studentclass, subject, test, exam, total)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                studentName,
                className,
                subjectName,
                testScore,
                examScore,
                total
            ]
        );

        return res.status(201).json({
            message: 'Result added successfully.',
            total
        });

    } catch (error) {
        console.error('Add teacher result error:', error);

        return res.status(500).json({
            message: 'Unable to add result.'
        });
    }
});


// ======================================
// UPDATE RESULT
// ======================================

router.put('/results/:id', async (req, res) => {
    try {
        const teacher = await getTeacher(req);

        if (!teacher) {
            return res.status(404).json({
                message: 'Teacher record not found.'
            });
        }

        const resultId = Number(req.params.id);

        if (!Number.isInteger(resultId) || resultId <= 0) {
            return res.status(400).json({
                message: 'Invalid result ID.'
            });
        }

        const { test, exam } = req.body;

        const testScore = Number(test);
        const examScore = Number(exam);

        if (
            !Number.isInteger(testScore) ||
            !Number.isInteger(examScore) ||
            testScore < 0 ||
            testScore > 30 ||
            examScore < 0 ||
            examScore > 70
        ) {
            return res.status(400).json({
                message: 'Test must be 0–30 and exam must be 0–70.'
            });
        }

        const [records] = await db.execute(
            `SELECT r.id
             FROM results r
             INNER JOIN classes c
                ON c.name = r.studentclass
             INNER JOIN teacher_subjects ts
                ON ts.teacher_id = ?
                AND LOWER(TRIM(ts.subject)) = LOWER(TRIM(r.subject))
             WHERE r.id = ?
             AND c.teacher = ?
             LIMIT 1`,
            [teacher.id, resultId, teacher.name]
        );

        if (!records.length) {
            return res.status(403).json({
                message: 'You cannot edit this result.'
            });
        }

        await db.execute(
            `UPDATE results
             SET test = ?, exam = ?, total = ?
             WHERE id = ?`,
            [testScore, examScore, testScore + examScore, resultId]
        );

        return res.json({
            message: 'Result updated successfully.'
        });

    } catch (error) {
        console.error('Update teacher result error:', error);

        return res.status(500).json({
            message: 'Unable to update result.'
        });
    }
});


// ======================================
// DELETE RESULT
// ======================================

router.delete('/results/:id', async (req, res) => {
    try {
        const teacher = await getTeacher(req);

        if (!teacher) {
            return res.status(404).json({
                message: 'Teacher record not found.'
            });
        }

        const resultId = Number(req.params.id);

        const [records] = await db.execute(
            `SELECT r.id
             FROM results r
             INNER JOIN classes c
                ON c.name = r.studentclass
             INNER JOIN teacher_subjects ts
                ON ts.teacher_id = ?
                AND LOWER(TRIM(ts.subject)) = LOWER(TRIM(r.subject))
             WHERE r.id = ?
             AND c.teacher = ?
             LIMIT 1`,
            [teacher.id, resultId, teacher.name]
        );

        if (!records.length) {
            return res.status(403).json({
                message: 'You cannot delete this result.'
            });
        }

        await db.execute(
            'DELETE FROM results WHERE id = ?',
            [resultId]
        );

        return res.json({
            message: 'Result deleted successfully.'
        });

    } catch (error) {
        console.error('Delete teacher result error:', error);

        return res.status(500).json({
            message: 'Unable to delete result.'
        });
    }
});


// ======================================
// GET ATTENDANCE FOR ASSIGNED CLASSES
// ======================================

router.get('/attendance', async (req, res) => {
    try {
        const teacher = await getTeacher(req);

        if (!teacher) {
            return res.status(404).json({
                message: 'Teacher record not found.'
            });
        }

        const [attendance] = await db.execute(
            `SELECT a.*
             FROM attendance a
             INNER JOIN classes c
                ON c.name = a.studentclass
             WHERE c.teacher = ?
             ORDER BY a.date DESC, a.studentname ASC`,
            [teacher.name]
        );

        return res.json({ attendance });

    } catch (error) {
        console.error('Teacher attendance error:', error);

        return res.status(500).json({
            message: 'Unable to load attendance.'
        });
    }
});


// ======================================
// RECORD ATTENDANCE
// ======================================

router.post('/attendance', async (req, res) => {
    try {
        const teacher = await getTeacher(req);

        if (!teacher) {
            return res.status(404).json({
                message: 'Teacher record not found.'
            });
        }

        const {
            studentname,
            studentclass,
            date,
            status
        } = req.body;

        if (
            typeof studentname !== 'string' ||
            typeof studentclass !== 'string' ||
            typeof date !== 'string' ||
            !studentname.trim() ||
            !studentclass.trim() ||
            !date.trim()
        ) {
            return res.status(400).json({
                message: 'Please complete all attendance fields.'
            });
        }

        if (!['Present', 'Absent', 'Late'].includes(status)) {
            return res.status(400).json({
                message: 'Invalid attendance status.'
            });
        }

        const className = studentclass.trim();
        const studentName = studentname.trim();

        if (!(await hasAssignedClass(teacher, className))) {
            return res.status(403).json({
                message: 'You are not assigned to this class.'
            });
        }

        const [students] = await db.execute(
            `SELECT id
             FROM students
             WHERE LOWER(TRIM(name)) = LOWER(TRIM(?))
             AND LOWER(TRIM(studentclass)) = LOWER(TRIM(?))
             LIMIT 1`,
            [studentName, className]
        );

        if (!students.length) {
            return res.status(404).json({
                message: 'Student not found in the selected class.'
            });
        }

        await db.execute(
            `INSERT INTO attendance
            (studentname, studentclass, date, status)
            VALUES (?, ?, ?, ?)`,
            [studentName, className, date, status]
        );

        return res.status(201).json({
            message: 'Attendance recorded successfully.'
        });

    } catch (error) {
        console.error('Record teacher attendance error:', error);

        return res.status(500).json({
            message: 'Unable to record attendance.'
        });
    }
});


// ======================================
// UPDATE ATTENDANCE
// ======================================

router.put('/attendance/:id', async (req, res) => {
    try {
        const teacher = await getTeacher(req);

        if (!teacher) {
            return res.status(404).json({
                message: 'Teacher record not found.'
            });
        }

        const attendanceId = Number(req.params.id);
        const { status } = req.body;

        if (!Number.isInteger(attendanceId) || attendanceId <= 0) {
            return res.status(400).json({
                message: 'Invalid attendance ID.'
            });
        }

        if (!['Present', 'Absent', 'Late'].includes(status)) {
            return res.status(400).json({
                message: 'Invalid attendance status.'
            });
        }

        const [records] = await db.execute(
            `SELECT a.id
             FROM attendance a
             INNER JOIN classes c
                ON c.name = a.studentclass
             WHERE a.id = ?
             AND c.teacher = ?
             LIMIT 1`,
            [attendanceId, teacher.name]
        );

        if (!records.length) {
            return res.status(403).json({
                message: 'You cannot edit this attendance record.'
            });
        }

        await db.execute(
            `UPDATE attendance
             SET status = ?
             WHERE id = ?`,
            [status, attendanceId]
        );

        return res.json({
            message: 'Attendance updated successfully.'
        });

    } catch (error) {
        console.error('Update teacher attendance error:', error);

        return res.status(500).json({
            message: 'Unable to update attendance.'
        });
    }
});


module.exports = router;
