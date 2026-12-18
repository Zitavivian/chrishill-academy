
import { useState, useEffect } from 'react';
import API_BASE_URL from '../api';

function Teachers() {
    const API_URL = `${API_BASE_URL}/api/teachers`;

    const [teachers, setTeachers] = useState([]);
    const [editId, setEditId] = useState(null);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [teachername, setTeachername] = useState('');
    const [staffId, setStaffId] = useState('');
    const [subject, setSubject] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');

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

    // Retrieve all registered teachers
    async function fetchTeachers() {
        try {
            setLoading(true);

            const response = await fetch(API_URL, {
                headers: getHeaders()
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Could not retrieve teachers');
            }

            setTeachers(
                Array.isArray(data.teachers) ? data.teachers : []
            );

        } catch (error) {
            console.error('Error retrieving teachers:', error);
            alert(error.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchTeachers();
    }, []);

    // Update an existing teacher
    async function handleSubmit(event) {
        event.preventDefault();

        if (editId === null) return;

        const teacherData = {
            name: teachername.trim(),
            staff_id: staffId.trim(),
            subject: subject.trim(),
            email: email.trim().toLowerCase(),
            phone: phone.trim()
        };

        if (!teacherData.name || !teacherData.staff_id ||
            !teacherData.subject || !teacherData.email) {
            alert('Please complete all required fields.');
            return;
        }

        try {
            setSaving(true);

            const response = await fetch(`${API_URL}/${editId}`, {
                method: 'PUT',
                headers: getHeaders(true),
                body: JSON.stringify(teacherData)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to update teacher');
            }

            setTeachers(previousTeachers =>
                previousTeachers.map(teacher =>
                    teacher.id === editId ? data.teacher : teacher
                )
            );

            alert('Teacher details updated successfully!');
            handleCancel();

        } catch (error) {
            console.error('Error updating teacher:', error);
            alert(error.message);
        } finally {
            setSaving(false);
        }
    }

    // Load teacher details into the edit form
    function handleEdit(teacher) {
        setTeachername(teacher.name || '');
        setStaffId(teacher.staff_id || '');

        const teacherSubjects = Array.isArray(teacher.subjects)
            ? teacher.subjects.join(', ')
            : teacher.subject || '';

        setSubject(teacherSubjects);
        setEmail(teacher.email || '');
        setPhone(teacher.phone || '');
        setEditId(teacher.id);

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    }

    // Cancel editing
    function handleCancel() {
        setTeachername('');
        setStaffId('');
        setSubject('');
        setEmail('');
        setPhone('');
        setEditId(null);
    }

    // Delete a teacher who has no linked records
    async function handleDelete(id) {
        const confirmed = window.confirm(
            'Are you sure you want to delete this teacher record?'
        );

        if (!confirmed) return;

        try {
            const response = await fetch(`${API_URL}/${id}`, {
                method: 'DELETE',
                headers: getHeaders()
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to delete teacher');
            }

            setTeachers(previousTeachers =>
                previousTeachers.filter(teacher => teacher.id !== id)
            );

            if (editId === id) {
                handleCancel();
            }

            alert('Teacher deleted successfully!');

        } catch (error) {
            console.error('Error deleting teacher:', error);

            const linkedRecords = error.linkedRecords;

            if (Array.isArray(linkedRecords) && linkedRecords.length) {
                alert(
                    `${error.message}\nLinked records: ${linkedRecords.join(', ')}`
                );
            } else {
                alert(error.message);
            }
        }
    }

    // Search teachers
    const filteredTeachers = teachers.filter(teacher => {
        const searchText = search.toLowerCase();

        const subjects = Array.isArray(teacher.subjects)
            ? teacher.subjects.join(', ')
            : teacher.subject || '';

        return (
            (teacher.name || '').toLowerCase().includes(searchText) ||
            (teacher.staff_id || '').toLowerCase().includes(searchText) ||
            subjects.toLowerCase().includes(searchText) ||
            (teacher.email || '').toLowerCase().includes(searchText) ||
            (teacher.account_status || '').toLowerCase().includes(searchText)
        );
    });

    function getStatusLabel(status) {
        if (!status || status === 'legacy') {
            return 'Existing Record';
        }

        return status.charAt(0).toUpperCase() + status.slice(1);
    }

    return (
        <section className="cat3">

            <h2>Teacher Management</h2>

            <p>
                View and manage teacher records and their registered subjects.
                New teachers must register through the teacher registration page.
            </p>

            {editId !== null && (
                <div className="catteacher1">

                    <h3>Edit Teacher Details</h3>

                    <form onSubmit={handleSubmit}>

                        <label>Teacher Name</label>

                        <input
                            type="text"
                            placeholder="Enter teacher name"
                            value={teachername}
                            onChange={event => setTeachername(event.target.value)}
                            required
                        />

                        <label>Staff ID</label>

                        <input
                            type="text"
                            placeholder="Enter staff ID"
                            value={staffId}
                            onChange={event => setStaffId(event.target.value)}
                            required
                        />

                        <label>Subjects</label>

                        <input
                            type="text"
                            placeholder="e.g. Mathematics, Physics, Chemistry"
                            value={subject}
                            onChange={event => setSubject(event.target.value)}
                            required
                        />

                        <small>
                            Separate multiple subjects with commas.
                        </small>

                        <label>Email Address</label>

                        <input
                            type="email"
                            placeholder="Enter teacher email"
                            value={email}
                            onChange={event => setEmail(event.target.value)}
                            required
                        />

                        <label>Phone Number</label>

                        <input
                            type="tel"
                            placeholder="Enter phone number"
                            value={phone}
                            onChange={event => setPhone(event.target.value)}
                        />

                        <button type="submit" disabled={saving}>
                            {saving ? 'Saving...' : 'Update Teacher'}
                        </button>

                        <button type="button" onClick={handleCancel}>
                            Cancel
                        </button>

                    </form>
                </div>
            )}

            <h2>Registered Teachers</h2>

            <input
                type="text"
                placeholder="Search by name, staff ID, subject, email or status"
                value={search}
                onChange={event => setSearch(event.target.value)}
            />

            {loading ? (
                <p>Loading teachers...</p>
            ) : (
                <div className="catteacher">

                    {filteredTeachers.map(teacher => {

                        const subjects = Array.isArray(teacher.subjects)
                            ? teacher.subjects
                            : (teacher.subject || '')
                                .split(',')
                                .map(item => item.trim())
                                .filter(Boolean);

                        return (
                            <div className="catteacher1" key={teacher.id}>

                                <h3>{teacher.name}</h3>

                                <p>
                                    <strong>Staff ID:</strong>{' '}
                                    {teacher.staff_id || 'Not provided'}
                                </p>

                                <p>
                                    <strong>Subjects:</strong>{' '}
                                    {subjects.length
                                        ? subjects.join(', ')
                                        : 'Not provided'}
                                </p>

                                <p>
                                    <strong>Email:</strong>{' '}
                                    {teacher.email || 'Not provided'}
                                </p>

                                <p>
                                    <strong>Phone:</strong>{' '}
                                    {teacher.phone || 'Not provided'}
                                </p>

                                <p>
                                    <strong>Account Status:</strong>{' '}
                                    {getStatusLabel(teacher.account_status)}
                                </p>

                                <button
                                    type="button"
                                    onClick={() => handleEdit(teacher)}
                                >
                                    Edit
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleDelete(teacher.id)}
                                >
                                    Delete
                                </button>

                            </div>
                        );
                    })}

                    {filteredTeachers.length === 0 && (
                        <p>No teachers found.</p>
                    )}

                </div>
            )}

        </section>
    );
}

export default Teachers;
