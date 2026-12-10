
import { useEffect, useState } from 'react';

const API_URL = 'http://localhost:5000/api';

const SCHOOL_CLASSES = [
    'JSS 1',
    'JSS 2',
    'JSS 3',
    'SS 1',
    'SS 2',
    'SS 3'
];

function Students() {
    const [students, setStudents] = useState([]);

    const [studentname, setStudentname] = useState('');
    const [studentclass, setStudentclass] = useState('');
    const [admissionNumber, setAdmissionNumber] = useState('');
    const [email, setEmail] = useState('');

    const [editId, setEditId] = useState(null);
    const [search, setSearch] = useState('');

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // ======================================
    // LOGIN TOKEN
    // ======================================

    function getHeaders(includeContentType = false) {
        const token = sessionStorage.getItem('token');

        const headers = {
            Authorization: `Bearer ${token}`
        };

        if (includeContentType) {
            headers['Content-Type'] = 'application/json';
        }

        return headers;
    }

    // ======================================
    // GET ALL STUDENTS FROM MYSQL
    // ======================================

    async function fetchStudents() {
        try {
            const response = await fetch(`${API_URL}/students`, {
                headers: getHeaders()
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to retrieve students'
                );
            }

            setStudents(data.students || []);

        } catch (error) {
            console.error(error.message);
            alert(error.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchStudents();
    }, []);

    // ======================================
    // REGISTER OR UPDATE STUDENT
    // ======================================

    async function handleSubmit(e) {
        e.preventDefault();

        if (
            !studentname.trim() ||
            !studentclass ||
            !admissionNumber.trim() ||
            !email.trim()
        ) {
            alert('Please complete all student details.');
            return;
        }

        setSaving(true);

        try {
            const url = editId
                ? `${API_URL}/students/${editId}`
                : `${API_URL}/students`;

            const method = editId ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method,
                headers: getHeaders(true),
                body: JSON.stringify({
                    name: studentname.trim(),
                    studentclass,
                    admission_number: admissionNumber.trim(),
                    email: email.trim()
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to save student'
                );
            }

            alert(data.message);

            handleCancel();
            await fetchStudents();

        } catch (error) {
            console.error(error.message);
            alert(error.message);
        } finally {
            setSaving(false);
        }
    }

    // ======================================
    // EDIT STUDENT
    // ======================================

    function handleEdit(student) {
        setStudentname(student.name);
        setStudentclass(student.studentclass);
        setAdmissionNumber(student.admission_number || '');
        setEmail(student.email || '');
        setEditId(student.id);

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    }

    // ======================================
    // CANCEL EDITING
    // ======================================

    function handleCancel() {
        setStudentname('');
        setStudentclass('');
        setAdmissionNumber('');
        setEmail('');
        setEditId(null);
    }

    // ======================================
    // DELETE STUDENT
    // ======================================

    async function handleDelete(id) {
        const confirmDelete = window.confirm(
            'Are you sure you want to delete this student? This action may affect linked school records.'
        );

        if (!confirmDelete) return;

        try {
            const response = await fetch(
                `${API_URL}/students/${id}`,
                {
                    method: 'DELETE',
                    headers: getHeaders()
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to delete student'
                );
            }

            alert(data.message);

            if (Number(editId) === Number(id)) {
                handleCancel();
            }

            await fetchStudents();

        } catch (error) {
            console.error(error.message);
            alert(error.message);
        }
    }

    // ======================================
    // SEARCH STUDENTS
    // ======================================

    const filteredStudents = students.filter(student =>
        `${student.name} ${student.studentclass} ${student.admission_number || ''} ${student.email || ''}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    // ======================================
    // PAGE DISPLAY
    // ======================================

    return (
        <section className="cat2">

            <h2>Student Registration</h2>

            <form onSubmit={handleSubmit}>

                <label>Student Name</label>

                <input
                    type="text"
                    placeholder="Enter student's full name"
                    value={studentname}
                    onChange={e => setStudentname(e.target.value)}
                    required
                />

                <label>Student Class</label>

                <select
                    value={studentclass}
                    onChange={e => setStudentclass(e.target.value)}
                    required
                >
                    <option value="">Select Class</option>

                    {SCHOOL_CLASSES.map(schoolClass => (
                        <option
                            key={schoolClass}
                            value={schoolClass}
                        >
                            {schoolClass}
                        </option>
                    ))}
                </select>

                <label>Admission Number</label>

                <input
                    type="text"
                    placeholder="Enter admission number"
                    value={admissionNumber}
                    onChange={e => setAdmissionNumber(e.target.value)}
                    required
                />

                <label>Student Email Address</label>

                <input
                    type="email"
                    placeholder="Enter student's email address"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                />

                <button type="submit" disabled={saving}>
                    {saving
                        ? 'Saving...'
                        : editId
                            ? 'Update Student'
                            : 'Register Student'}
                </button>

                {editId && (
                    <button
                        type="button"
                        onClick={handleCancel}
                        disabled={saving}
                    >
                        Cancel
                    </button>
                )}

            </form>

            <h2>Registered Students</h2>

            <input
                type="text"
                placeholder="Search by name, class, admission number or email"
                value={search}
                onChange={e => setSearch(e.target.value)}
            />

            {loading ? (
                <p>Loading students...</p>
            ) : filteredStudents.length === 0 ? (
                <p>No students found.</p>
            ) : (
                <div className="catstudent">

                    {filteredStudents.map(student => (
                        <div
                            className="catstudent1"
                            key={student.id}
                        >

                            <h3>{student.name}</h3>

                            <p>
                                <strong>Student ID:</strong>{' '}
                                {student.id}
                            </p>

                            <p>
                                <strong>Class:</strong>{' '}
                                {student.studentclass}
                            </p>

                            <p>
                                <strong>Admission Number:</strong>{' '}
                                {student.admission_number || 'Not provided'}
                            </p>

                            <p>
                                <strong>Email:</strong>{' '}
                                {student.email || 'Not provided'}
                            </p>

                            <button
                                type="button"
                                onClick={() => handleEdit(student)}
                            >
                                Edit
                            </button>

                            <button
                                type="button"
                                onClick={() => handleDelete(student.id)}
                            >
                                Delete
                            </button>

                        </div>
                    ))}

                </div>
            )}

        </section>
    );
}

export default Students;
