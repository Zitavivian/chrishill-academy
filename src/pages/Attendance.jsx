
import { useState, useEffect } from 'react';

const API_URL = 'http://localhost:5000/api/attendance';

function Attendance() {
    const [studentname, setStudentname] = useState('');
    const [studentclass, setStudentclass] = useState('');
    const [date, setDate] = useState('');
    const [status, setStatus] = useState('Present');

    const [attendance, setAttendance] = useState([]);
    const [editId, setEditId] = useState(null);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);

    // LOGIN TOKEN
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

    // GET: Load attendance records from MySQL
    useEffect(() => {
        fetchAttendance();
    }, []);

    async function fetchAttendance() {
        try {
            const response = await fetch(API_URL, {
                headers: getHeaders()
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to load attendance');
            }

            setAttendance(data.attendance || []);
        } catch (error) {
            console.error('Attendance loading error:', error.message);
            alert(error.message);
        } finally {
            setLoading(false);
        }
    }

    function resetForm() {
        setStudentname('');
        setStudentclass('');
        setDate('');
        setStatus('Present');
        setEditId(null);
    }

    // POST and PUT: Save or update attendance
    async function handleSubmit(e) {
        e.preventDefault();

        const attendanceData = {
            studentname,
            studentclass,
            date,
            status
        };

        try {
            const url = editId !== null
                ? `${API_URL}/${editId}`
                : API_URL;

            const response = await fetch(url, {
                method: editId !== null ? 'PUT' : 'POST',
                headers: getHeaders(true),
                body: JSON.stringify(attendanceData)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to save attendance');
            }

            alert(data.message);

            resetForm();
            await fetchAttendance();

        } catch (error) {
            console.error('Attendance saving error:', error.message);
            alert(error.message);
        }
    }

    // Edit attendance
    function handleEdit(record) {
        setStudentname(record.studentname);
        setStudentclass(record.studentclass);
        setDate(String(record.date).slice(0, 10));
        setStatus(record.status);
        setEditId(record.id);
    }

    // DELETE: Remove attendance
    async function handleDelete(id) {
        const confirmDelete = window.confirm(
            'Are you sure you want to delete this attendance record?'
        );

        if (!confirmDelete) {
            return;
        }

        try {
            const response = await fetch(`${API_URL}/${id}`, {
                method: 'DELETE',
                headers: getHeaders()
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to delete attendance');
            }

            alert(data.message);

            if (editId === id) {
                resetForm();
            }

            await fetchAttendance();

        } catch (error) {
            console.error('Attendance deletion error:', error.message);
            alert(error.message);
        }
    }

    // Search attendance records
    const filteredAttendance = attendance.filter((record) =>
        (record.studentname || '').toLowerCase().includes(search.toLowerCase()) ||
        (record.studentclass || '').toLowerCase().includes(search.toLowerCase()) ||
        (record.status || '').toLowerCase().includes(search.toLowerCase())
    );

    return (
        <section className="cat6">
            <h2>Attendance Management</h2>

            <form onSubmit={handleSubmit}>
                <input
                    type="text"
                    placeholder="Student Name"
                    value={studentname}
                    onChange={(e) => setStudentname(e.target.value)}
                    required
                />

                <input
                    type="text"
                    placeholder="Student Class"
                    value={studentclass}
                    onChange={(e) => setStudentclass(e.target.value)}
                    required
                />

                <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                />

                <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                >
                    <option value="Present">Present</option>
                    <option value="Absent">Absent</option>
                    <option value="Late">Late</option>
                </select>

                <button type="submit">
                    {editId !== null
                        ? 'Update Attendance'
                        : 'Record Attendance'}
                </button>

                {editId !== null && (
                    <button type="button" onClick={resetForm}>
                        Cancel Edit
                    </button>
                )}
            </form>

            <h3>Attendance Records</h3>

            <input
                type="text"
                placeholder="Search by student, class or status"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
            />

            {loading ? (
                <p>Loading attendance records...</p>
            ) : filteredAttendance.length === 0 ? (
                <p>No attendance records found.</p>
            ) : (
                filteredAttendance.map((record) => (
                    <div className="catattendance" key={record.id}>
                        <p>Student: {record.studentname}</p>
                        <p>Class: {record.studentclass}</p>
                        <p>Date: {String(record.date).slice(0, 10)}</p>
                        <p>Status: {record.status}</p>

                        <button onClick={() => handleEdit(record)}>
                            Edit
                        </button>

                        <button onClick={() => handleDelete(record.id)}>
                            Delete
                        </button>
                    </div>
                ))
            )}
        </section>
    );
}

export default Attendance;
