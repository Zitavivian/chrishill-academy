
import { useState, useEffect } from 'react';
import API_BASE_URL from '../api';

const API_URL = `${API_BASE_URL}/api/attendance`;
const STUDENTS_URL = `${API_BASE_URL}/api/students`;

function Attendance() {
    const [students, setStudents] = useState([]);
    const [studentId, setStudentId] = useState('');
    const [studentname, setStudentname] = useState('');
    const [studentclass, setStudentclass] = useState('');
    const [date, setDate] = useState('');
    const [status, setStatus] = useState('Present');

    const [attendance, setAttendance] = useState([]);
    const [editId, setEditId] = useState(null);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);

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

    useEffect(() => {
        loadPageData();
    }, []);

    async function loadPageData() {
        try {
            const [studentsResponse, attendanceResponse] = await Promise.all([
                fetch(STUDENTS_URL, { headers: getHeaders() }),
                fetch(API_URL, { headers: getHeaders() })
            ]);

            const studentsData = await studentsResponse.json();
            const attendanceData = await attendanceResponse.json();

            if (!studentsResponse.ok) {
                throw new Error(studentsData.message || 'Unable to load students.');
            }

            if (!attendanceResponse.ok) {
                throw new Error(attendanceData.message || 'Unable to load attendance.');
            }

            setStudents(
                Array.isArray(studentsData.students) ? studentsData.students : []
            );

            setAttendance(
                Array.isArray(attendanceData.attendance)
                    ? attendanceData.attendance
                    : []
            );
        } catch (error) {
            console.error('Attendance loading error:', error.message);
            alert(error.message);
        } finally {
            setLoading(false);
        }
    }

    function handleStudentChange(event) {
        const selectedId = event.target.value;
        setStudentId(selectedId);

        const selectedStudent = students.find(
            student => String(student.id) === selectedId
        );

        if (selectedStudent) {
            setStudentname(selectedStudent.name);
            setStudentclass(selectedStudent.studentclass);
        } else {
            setStudentname('');
            setStudentclass('');
        }
    }

    function resetForm() {
        setStudentId('');
        setStudentname('');
        setStudentclass('');
        setDate('');
        setStatus('Present');
        setEditId(null);
        setShowForm(false);
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (!studentId || !studentname || !studentclass) {
            alert('Please select an approved student.');
            return;
        }

        if (!date) {
            alert('Please select an attendance date.');
            return;
        }

        const attendanceData = {
            studentname,
            studentclass,
            date,
            status
        };

        try {
            const url = editId !== null ? `${API_URL}/${editId}` : API_URL;

            const response = await fetch(url, {
                method: editId !== null ? 'PUT' : 'POST',
                headers: getHeaders(true),
                body: JSON.stringify(attendanceData)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to save attendance.');
            }

            alert(data.message || 'Attendance saved successfully.');

            resetForm();
            await loadAttendance();
        } catch (error) {
            console.error('Attendance saving error:', error.message);
            alert(error.message);
        }
    }

    async function loadAttendance() {
        try {
            const response = await fetch(API_URL, {
                headers: getHeaders()
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to refresh attendance.');
            }

            setAttendance(
                Array.isArray(data.attendance) ? data.attendance : []
            );
        } catch (error) {
            console.error('Attendance refresh error:', error.message);
            alert(error.message);
        }
    }

    function handleEdit(record) {
        const matchingStudent = students.find(
            student =>
                student.name === record.studentname &&
                student.studentclass === record.studentclass
        );

        if (!matchingStudent) {
            alert(
                'This attendance record does not match a currently approved student. ' +
                'Please check the student registration.'
            );
            return;
        }

        setStudentId(String(matchingStudent.id));
        setStudentname(matchingStudent.name);
        setStudentclass(matchingStudent.studentclass);
        setDate(String(record.date).slice(0, 10));
        setStatus(record.status);
        setEditId(record.id);
        setShowForm(true);

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    }

    async function handleDelete(id) {
        const confirmDelete = window.confirm(
            'Are you sure you want to delete this attendance record?'
        );

        if (!confirmDelete) return;

        try {
            const response = await fetch(`${API_URL}/${id}`, {
                method: 'DELETE',
                headers: getHeaders()
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to delete attendance.');
            }

            alert(data.message || 'Attendance deleted successfully.');

            if (editId === id) resetForm();

            await loadAttendance();
        } catch (error) {
            console.error('Attendance deletion error:', error.message);
            alert(error.message);
        }
    }

    const filteredAttendance = attendance.filter(record => {
        const searchText = search.toLowerCase();

        return (
            (record.studentname || '').toLowerCase().includes(searchText) ||
            (record.studentclass || '').toLowerCase().includes(searchText) ||
            (record.status || '').toLowerCase().includes(searchText)
        );
    });

    const presentCount = attendance.filter(
        record => record.status === 'Present'
    ).length;

    const absentCount = attendance.filter(
        record => record.status === 'Absent'
    ).length;

    const lateCount = attendance.filter(
        record => record.status === 'Late'
    ).length;

    const attendanceRate = attendance.length
        ? Math.round((presentCount / attendance.length) * 100)
        : 0;

    return (
        <section className="cat6 catmodernpage catattendancepage">

            <div className="catattendancewelcome">
                <div className="catattendancewelcomecontent">
                    <span className="catattendanceeyebrow">
                        CHRISHILL ACADEMY
                    </span>

                    <h2>Attendance Management</h2>

                    <p>
                        Keep track of student attendance and monitor daily
                        participation across the school.
                    </p>

                    <button
                        type="button"
                        className="catattendanceherobutton"
                        onClick={() => {
                            if (showForm) {
                                resetForm();
                            } else {
                                setShowForm(true);
                            }
                        }}
                    >
                        {showForm ? 'Close Attendance Form' : '+ Record Attendance'}
                    </button>
                </div>

                <div className="catattendancewelcomevisual">
                    <div className="catattendancevisualcircle">
                        <span>📋</span>
                    </div>
                    <strong>Daily Attendance</strong>
                    <small>Monitor. Record. Manage.</small>
                </div>
            </div>

            <div className="catattendancestatheading">
                <div>
                    <span>OVERVIEW</span>
                    <h3>Attendance Summary</h3>
                </div>
                <p>{attendance.length} total attendance records</p>
            </div>

            <div className="catmodernstats catattendancestats">

                <div className="catmodernstatcard">
                    <div className="catmodernstaticon">📊</div>
                    <div>
                        <span>Total Records</span>
                        <strong>{attendance.length}</strong>
                    </div>
                </div>

                <div className="catmodernstatcard">
                    <div className="catmodernstaticon catpresenticon">✓</div>
                    <div>
                        <span>Present</span>
                        <strong>{presentCount}</strong>
                    </div>
                </div>

                <div className="catmodernstatcard">
                    <div className="catmodernstaticon catabsenticon">✕</div>
                    <div>
                        <span>Absent</span>
                        <strong>{absentCount}</strong>
                    </div>
                </div>

                <div className="catmodernstatcard">
                    <div className="catmodernstaticon catlateicon">◷</div>
                    <div>
                        <span>Late</span>
                        <strong>{lateCount}</strong>
                    </div>
                </div>
            </div>

            <div className="catattendanceprogresspanel">
                <div>
                    <span>Overall Present Rate</span>
                    <strong>{attendanceRate}%</strong>
                </div>

                <div className="catattendanceprogresstrack">
                    <div
                        className="catattendanceprogressfill"
                        style={{ width: `${attendanceRate}%` }}
                    />
                </div>

                <small>
                    Based on all recorded attendance entries.
                </small>
            </div>

            {showForm && (
                <div className="catmodernpanel catattendanceformpanel">
                    <div className="catmodernpanelheading">
                        <div>
                            <span className="catattendanceformeyebrow">
                                ATTENDANCE ENTRY
                            </span>

                            <h3>
                                {editId !== null
                                    ? 'Update Attendance'
                                    : 'Record Student Attendance'}
                            </h3>

                            <p>
                                Complete the details below to save an attendance record.
                            </p>
                        </div>
                    </div>

                    <form
                        className="catmodernformgrid catattendanceform"
                        onSubmit={handleSubmit}
                    >
                        <div className="catmodernfield">
                            <label>Student Name</label>

                            <select
                                value={studentId}
                                onChange={handleStudentChange}
                                required
                            >
                                <option value="">Select an approved student</option>

                                {students.map(student => (
                                    <option key={student.id} value={student.id}>
                                        {student.name} - {student.studentclass}
                                    </option>
                                ))}
                            </select>

                            {students.length === 0 && !loading && (
                                <small>No approved students are available yet.</small>
                            )}
                        </div>

                        <div className="catmodernfield">
                            <label>Student Class</label>

                            <input
                                type="text"
                                placeholder="Student class"
                                value={studentclass}
                                readOnly
                                required
                            />
                        </div>

                        <div className="catmodernfield">
                            <label>Attendance Date</label>

                            <input
                                type="date"
                                value={date}
                                onChange={event => setDate(event.target.value)}
                                required
                            />
                        </div>

                        <div className="catmodernfield">
                            <label>Attendance Status</label>

                            <select
                                value={status}
                                onChange={event => setStatus(event.target.value)}
                            >
                                <option value="Present">Present</option>
                                <option value="Absent">Absent</option>
                                <option value="Late">Late</option>
                            </select>
                        </div>

                        <div className="catmodernformactions catattendanceactions">
                            <button
                                type="submit"
                                className="catmodernprimarybutton"
                                disabled={students.length === 0}
                            >
                                {editId !== null
                                    ? 'Update Attendance'
                                    : 'Save Attendance'}
                            </button>

                            <button
                                type="button"
                                className="catmoderncancelbutton"
                                onClick={resetForm}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="catmodernpanel catattendancerecordspanel">

                <div className="catmodernpanelheading catattendancerecordheading">
                    <div>
                        <span className="catattendanceformeyebrow">
                            STUDENT RECORDS
                        </span>
                        <h3>Attendance Records</h3>
                        <p>
                            View, search and manage recorded attendance.
                        </p>
                    </div>

                    <span className="catattendancerecordcount">
                        {filteredAttendance.length} Records
                    </span>
                </div>

                <div className="catmodernsearch catattendancesearch">
                    <span>⌕</span>

                    <input
                        type="text"
                        placeholder="Search by student, class or status..."
                        value={search}
                        onChange={event => setSearch(event.target.value)}
                    />
                </div>

                {loading ? (
                    <div className="catmodernempty">
                        <span>⏳</span>
                        <p>Loading attendance records...</p>
                    </div>
                ) : filteredAttendance.length === 0 ? (
                    <div className="catmodernempty">
                        <span>📋</span>
                        <h3>No Attendance Records Found</h3>
                        <p>
                            {search
                                ? 'Try another search term.'
                                : 'Attendance records will appear here after they are recorded.'}
                        </p>
                    </div>
                ) : (
                    <div className="catmodernattendancegrid">
                        {filteredAttendance.map(record => (
                            <div
                                className="catmodernattendancecard"
                                key={record.id}
                            >
                                <div className="catmodernattendancetop">
                                    <div className="catmodernattendanceavatar">
                                        {(record.studentname || 'S')
                                            .charAt(0)
                                            .toUpperCase()}
                                    </div>

                                    <span
                                        className={`catmodernattendancestatus ${
                                            record.status === 'Present'
                                                ? 'catstatuspresent'
                                                : record.status === 'Absent'
                                                    ? 'catstatusabsent'
                                                    : 'catstatuslate'
                                        }`}
                                    >
                                        {record.status}
                                    </span>
                                </div>

                                <h4>{record.studentname}</h4>

                                <p className="catmodernattendanceclass">
                                    {record.studentclass}
                                </p>

                                <div className="catmodernattendancedate">
                                    <span>📅</span>
                                    {String(record.date).slice(0, 10)}
                                </div>

                                <div className="catmodernattendanceactions">
                                    <button
                                        type="button"
                                        className="catmoderneditbutton"
                                        onClick={() => handleEdit(record)}
                                    >
                                        Edit
                                    </button>

                                    <button
                                        type="button"
                                        className="catmoderndeletebutton"
                                        onClick={() => handleDelete(record.id)}
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}

export default Attendance;
