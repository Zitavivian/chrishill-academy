
import { useEffect, useState } from 'react';
import API_BASE_URL from '../api';

const API_URL = `${API_BASE_URL}/api`;

const SCHOOL_CLASSES = [
    'JSS 1', 'JSS 2', 'JSS 3',
    'SS 1', 'SS 2', 'SS 3'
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

    function getHeaders(includeContentType = false) {
        const token = sessionStorage.getItem('token');
        const headers = { Authorization: `Bearer ${token}` };

        if (includeContentType) {
            headers['Content-Type'] = 'application/json';
        }

        return headers;
    }

    async function fetchStudents() {
        try {
            const response = await fetch(`${API_URL}/students`, {
                headers: getHeaders()
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to retrieve students');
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

            const response = await fetch(url, {
                method: editId ? 'PUT' : 'POST',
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
                throw new Error(data.message || 'Unable to save student');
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

    function handleEdit(student) {
        setStudentname(student.name);
        setStudentclass(student.studentclass);
        setAdmissionNumber(student.admission_number || '');
        setEmail(student.email || '');
        setEditId(student.id);

        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function handleCancel() {
        setStudentname('');
        setStudentclass('');
        setAdmissionNumber('');
        setEmail('');
        setEditId(null);
    }

    async function handleDelete(id) {
        const confirmDelete = window.confirm(
            'Are you sure you want to delete this student? This action may affect linked school records.'
        );

        if (!confirmDelete) return;

        try {
            const response = await fetch(`${API_URL}/students/${id}`, {
                method: 'DELETE',
                headers: getHeaders()
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to delete student');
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

    const filteredStudents = students.filter(student =>
        `${student.name} ${student.studentclass} ${student.admission_number || ''} ${student.email || ''}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    const juniorCount = students.filter(
        s => s.studentclass?.startsWith('JSS')
    ).length;

    const seniorCount = students.filter(
        s => s.studentclass?.startsWith('SS')
    ).length;

    const activeClasses = SCHOOL_CLASSES.filter(className =>
        students.some(s => s.studentclass === className)
    ).length;

    return (
        <section className="admin-students">

            <style>{`
                .admin-students {
                    --as-navy: #102b4e;
                    --as-blue: #245b91;
                    --as-muted: #78869a;
                    --as-border: #e8edf4;
                    width: 100%;
                    max-width: 1320px;
                    margin: 0 auto;
                    padding: 28px 22px 50px;
                    color: #25364b;
                    box-sizing: border-box;
                    font-family: inherit;
                }

                .admin-students *,
                .admin-students *::before,
                .admin-students *::after {
                    box-sizing: border-box;
                }

                .admin-students .as-banner {
                    position: relative;
                    overflow: hidden;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 20px;
                    padding: 30px 32px;
                    margin-bottom: 25px;
                    border-radius: 18px;
                    background: linear-gradient(120deg, #102b4e, #245b91);
                    color: white;
                    box-shadow: 0 10px 28px rgba(16, 43, 78, .14);
                }

                .admin-students .as-banner::after {
                    content: '';
                    position: absolute;
                    width: 230px;
                    height: 230px;
                    border: 35px solid rgba(255,255,255,.07);
                    border-radius: 50%;
                    right: -55px;
                    top: -110px;
                    pointer-events: none;
                }

                .admin-students .as-eyebrow {
                    margin: 0 0 9px;
                    color: #c7dcf2;
                    font-size: 11px;
                    font-weight: 800;
                    letter-spacing: 2px;
                    text-transform: uppercase;
                }

                .admin-students .as-banner h2 {
                    margin: 0 0 9px;
                    color: white;
                    font-size: 27px;
                    font-weight: 750;
                }

                .admin-students .as-banner p {
                    margin: 0;
                    color: #d4e2f1;
                    font-size: 14px;
                    line-height: 1.6;
                }

                .admin-students .as-banner-mark {
                    position: relative;
                    z-index: 1;
                    display: grid;
                    place-items: center;
                    width: 76px;
                    height: 76px;
                    flex-shrink: 0;
                    border: 1px solid rgba(255,255,255,.2);
                    border-radius: 20px;
                    background: rgba(255,255,255,.12);
                    font-size: 34px;
                }

                .admin-students .as-summary {
                    display: grid;
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: 17px;
                    margin-bottom: 25px;
                }

                .admin-students .as-stat {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    padding: 20px;
                    min-width: 0;
                    background: white;
                    border: 1px solid var(--as-border);
                    border-radius: 15px;
                    box-shadow: 0 4px 15px rgba(25, 48, 78, .035);
                }

                .admin-students .as-stat-icon {
                    display: grid;
                    place-items: center;
                    width: 48px;
                    height: 48px;
                    flex-shrink: 0;
                    border-radius: 13px;
                    font-size: 22px;
                }

                .admin-students .as-stat-icon.blue {
                    background: #eaf2fc;
                    color: #2863a0;
                }

                .admin-students .as-stat-icon.green {
                    background: #e8f6ef;
                    color: #26865a;
                }

                .admin-students .as-stat-icon.purple {
                    background: #f1edfc;
                    color: #7354b5;
                }

                .admin-students .as-stat-icon.gold {
                    background: #fff5e5;
                    color: #b77a20;
                }

                .admin-students .as-stat-label {
                    margin-bottom: 6px;
                    color: var(--as-muted);
                    font-size: 11px;
                    font-weight: 750;
                    letter-spacing: .5px;
                }

                .admin-students .as-stat-number {
                    color: var(--as-navy);
                    font-size: 26px;
                    font-weight: 800;
                    line-height: 1.1;
                }

                .admin-students .as-panel {
                    padding: 25px;
                    margin-bottom: 24px;
                    background: white;
                    border: 1px solid var(--as-border);
                    border-radius: 16px;
                    box-shadow: 0 4px 17px rgba(25, 48, 78, .035);
                }

                .admin-students .as-panel-heading {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 15px;
                    flex-wrap: wrap;
                    margin-bottom: 23px;
                }

                .admin-students .as-panel-title {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }

                .admin-students .as-heading-icon {
                    display: grid;
                    place-items: center;
                    width: 42px;
                    height: 42px;
                    border-radius: 12px;
                    background: #edf4fb;
                    color: var(--as-blue);
                    font-size: 19px;
                }

                .admin-students .as-panel-heading h3 {
                    margin: 0;
                    color: var(--as-navy);
                    font-size: 18px;
                }

                .admin-students .as-panel-heading p {
                    margin: 5px 0 0;
                    color: var(--as-muted);
                    font-size: 12px;
                    line-height: 1.5;
                }

                .admin-students .as-record-count {
                    padding: 8px 13px;
                    border-radius: 30px;
                    background: #edf4fb;
                    color: #245b91;
                    font-size: 12px;
                    font-weight: 750;
                    white-space: nowrap;
                }

                .admin-students .as-form-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 19px;
                }

                .admin-students .as-field {
                    min-width: 0;
                }

                .admin-students .as-field label {
                    display: block;
                    margin-bottom: 8px;
                    color: #34475e;
                    font-size: 12px;
                    font-weight: 750;
                }

                .admin-students .as-field input,
                .admin-students .as-field select,
                .admin-students .as-search {
                    width: 100%;
                    min-height: 47px;
                    padding: 12px 14px;
                    border: 1px solid #dfe6ef;
                    border-radius: 10px;
                    outline: none;
                    background: #fbfcfe;
                    color: #263b53;
                    font-family: inherit;
                    font-size: 13px;
                    transition: border .2s, box-shadow .2s, background .2s;
                }

                .admin-students .as-field input:focus,
                .admin-students .as-field select:focus,
                .admin-students .as-search:focus {
                    border-color: #477eaf;
                    background: white;
                    box-shadow: 0 0 0 3px rgba(71,126,175,.11);
                }

                .admin-students .as-form-actions {
                    display: flex;
                    gap: 11px;
                    flex-wrap: wrap;
                    margin-top: 22px;
                }

                .admin-students .as-primary-button,
                .admin-students .as-secondary-button {
                    min-height: 43px;
                    padding: 11px 20px;
                    border: none;
                    border-radius: 9px;
                    font-size: 12px;
                    font-weight: 750;
                    cursor: pointer;
                    transition: transform .2s, opacity .2s;
                }

                .admin-students .as-primary-button {
                    background: linear-gradient(120deg, #173d68, #28669e);
                    color: white;
                    box-shadow: 0 4px 10px rgba(23,61,104,.16);
                }

                .admin-students .as-secondary-button {
                    background: #edf1f6;
                    color: #45566c;
                }

                .admin-students .as-primary-button:hover,
                .admin-students .as-secondary-button:hover {
                    transform: translateY(-1px);
                }

                .admin-students .as-primary-button:disabled {
                    cursor: not-allowed;
                    opacity: .65;
                }

                .admin-students .as-list-toolbar {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 15px;
                    flex-wrap: wrap;
                    margin-bottom: 21px;
                }

                .admin-students .as-search-wrap {
                    position: relative;
                    width: 100%;
                    max-width: 440px;
                }

                .admin-students .as-search-wrap span {
                    position: absolute;
                    top: 50%;
                    left: 14px;
                    transform: translateY(-50%);
                    font-size: 17px;
                    color: #8493a6;
                    pointer-events: none;
                }

                .admin-students .as-search {
                    padding-left: 42px;
                }

                .admin-students .as-student-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 17px;
                }

                .admin-students .as-student-card {
                    min-width: 0;
                    padding: 20px;
                    border: 1px solid #e7edf4;
                    border-radius: 14px;
                    background: linear-gradient(145deg, #fff, #fcfdff);
                    transition: transform .2s, box-shadow .2s, border-color .2s;
                }

                .admin-students .as-student-card:hover {
                    transform: translateY(-3px);
                    border-color: #cbdced;
                    box-shadow: 0 10px 25px rgba(27,55,88,.075);
                }

                .admin-students .as-student-top {
                    display: flex;
                    align-items: center;
                    gap: 13px;
                    margin-bottom: 18px;
                }

                .admin-students .as-avatar {
                    display: grid;
                    place-items: center;
                    width: 51px;
                    height: 51px;
                    flex-shrink: 0;
                    border: 3px solid #edf3fa;
                    border-radius: 16px;
                    background: linear-gradient(145deg, #dceafa, #eff5fc);
                    color: #194b7b;
                    font-size: 20px;
                    font-weight: 800;
                }

                .admin-students .as-student-heading {
                    flex: 1;
                    min-width: 0;
                }

                .admin-students .as-student-name {
                    margin: 0 0 5px;
                    color: var(--as-navy);
                    font-size: 15px;
                    font-weight: 800;
                    overflow-wrap: anywhere;
                }

                .admin-students .as-student-id {
                    margin: 0;
                    color: #8996a7;
                    font-size: 11px;
                }

                .admin-students .as-class-badge {
                    flex-shrink: 0;
                    padding: 7px 10px;
                    border: 1px solid #dce9f6;
                    border-radius: 30px;
                    background: #eef5fc;
                    color: #245b91;
                    font-size: 11px;
                    font-weight: 800;
                    white-space: nowrap;
                }

                .admin-students .as-detail {
                    display: flex;
                    align-items: flex-start;
                    justify-content: space-between;
                    gap: 13px;
                    padding: 12px 0;
                    border-top: 1px solid #edf1f5;
                    font-size: 12px;
                }

                .admin-students .as-detail-label {
                    color: #8794a5;
                    flex-shrink: 0;
                }

                .admin-students .as-detail-value {
                    color: #34475e;
                    font-weight: 700;
                    text-align: right;
                    overflow-wrap: anywhere;
                }

                .admin-students .as-card-actions {
                    display: flex;
                    gap: 9px;
                    margin-top: 14px;
                    padding-top: 14px;
                    border-top: 1px solid #edf1f5;
                }

                .admin-students .as-edit-button,
                .admin-students .as-delete-button {
                    min-height: 36px;
                    padding: 9px 14px;
                    border: none;
                    border-radius: 8px;
                    font-size: 11px;
                    font-weight: 800;
                    cursor: pointer;
                    transition: opacity .2s, transform .2s;
                }

                .admin-students .as-edit-button {
                    background: #eaf2fc;
                    color: #245b91;
                }

                .admin-students .as-delete-button {
                    background: #fff0ef;
                    color: #b33d37;
                }

                .admin-students .as-edit-button:hover,
                .admin-students .as-delete-button:hover {
                    opacity: .8;
                    transform: translateY(-1px);
                }

                .admin-students .as-empty,
                .admin-students .as-loading {
                    padding: 45px 15px;
                    border-radius: 12px;
                    background: #f8fafc;
                    text-align: center;
                    color: #7d8b9d;
                }

                .admin-students .as-empty-icon {
                    margin-bottom: 10px;
                    font-size: 30px;
                }

                .admin-students .as-empty h3 {
                    margin: 0 0 7px;
                    color: var(--as-navy);
                    font-size: 17px;
                }

                .admin-students .as-empty p {
                    margin: 0;
                    font-size: 13px;
                }

                @media (max-width: 950px) {
                    .admin-students .as-summary {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }
                }

                @media (max-width: 650px) {
                    .admin-students {
                        padding: 17px 12px 35px;
                    }

                    .admin-students .as-banner {
                        padding: 24px 20px;
                        border-radius: 14px;
                    }

                    .admin-students .as-banner h2 {
                        font-size: 21px;
                    }

                    .admin-students .as-banner-mark {
                        width: 55px;
                        height: 55px;
                        border-radius: 14px;
                        font-size: 25px;
                    }

                    .admin-students .as-summary {
                        gap: 10px;
                    }

                    .admin-students .as-stat {
                        padding: 14px 11px;
                        gap: 9px;
                    }

                    .admin-students .as-stat-icon {
                        width: 38px;
                        height: 38px;
                        font-size: 18px;
                    }

                    .admin-students .as-stat-number {
                        font-size: 22px;
                    }

                    .admin-students .as-stat-label {
                        font-size: 9px;
                    }

                    .admin-students .as-panel {
                        padding: 17px 14px;
                        border-radius: 13px;
                    }

                    .admin-students .as-form-grid,
                    .admin-students .as-student-grid {
                        grid-template-columns: 1fr;
                    }

                    .admin-students .as-list-toolbar,
                    .admin-students .as-search-wrap {
                        max-width: 100%;
                    }

                    .admin-students .as-detail {
                        align-items: flex-start;
                    }
                }

                @media (max-width: 380px) {
                    .admin-students .as-banner-mark {
                        display: none;
                    }

                    .admin-students .as-stat {
                        display: block;
                    }

                    .admin-students .as-stat-icon {
                        margin-bottom: 9px;
                    }
                }
            `}</style>

            <div className="as-banner">
                <div>
                    <p className="as-eyebrow">CHRISHILL ACADEMY · ADMINISTRATION</p>
                    <h2>Student Management</h2>
                    <p>Manage student information, registrations and academic records.</p>
                </div>
                <div className="as-banner-mark">🎓</div>
            </div>

            <div className="as-summary">
                <div className="as-stat">
                    <div className="as-stat-icon blue">👥</div>
                    <div>
                        <div className="as-stat-label">TOTAL STUDENTS</div>
                        <div className="as-stat-number">{students.length}</div>
                    </div>
                </div>

                <div className="as-stat">
                    <div className="as-stat-icon green">📘</div>
                    <div>
                        <div className="as-stat-label">JUNIOR STUDENTS</div>
                        <div className="as-stat-number">{juniorCount}</div>
                    </div>
                </div>

                <div className="as-stat">
                    <div className="as-stat-icon purple">📚</div>
                    <div>
                        <div className="as-stat-label">SENIOR STUDENTS</div>
                        <div className="as-stat-number">{seniorCount}</div>
                    </div>
                </div>

                <div className="as-stat">
                    <div className="as-stat-icon gold">🏫</div>
                    <div>
                        <div className="as-stat-label">ACTIVE CLASSES</div>
                        <div className="as-stat-number">{activeClasses}</div>
                    </div>
                </div>
            </div>

            <div className="as-panel">
                <div className="as-panel-heading">
                    <div className="as-panel-title">
                        <div className="as-heading-icon">✚</div>
                        <div>
                            <h3>{editId ? 'Update Student Details' : 'Register New Student'}</h3>
                            <p>Enter the student's information below.</p>
                        </div>
                    </div>

                    {editId && (
                        <span className="as-record-count">Editing student</span>
                    )}
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="as-form-grid">
                        <div className="as-field">
                            <label>Student Full Name</label>
                            <input
                                type="text"
                                placeholder="Enter student's full name"
                                value={studentname}
                                onChange={e => setStudentname(e.target.value)}
                                required
                            />
                        </div>

                        <div className="as-field">
                            <label>Student Class</label>
                            <select
                                value={studentclass}
                                onChange={e => setStudentclass(e.target.value)}
                                required
                            >
                                <option value="">Select Class</option>
                                {SCHOOL_CLASSES.map(schoolClass => (
                                    <option key={schoolClass} value={schoolClass}>
                                        {schoolClass}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="as-field">
                            <label>Admission Number</label>
                            <input
                                type="text"
                                placeholder="Enter admission number"
                                value={admissionNumber}
                                onChange={e => setAdmissionNumber(e.target.value)}
                                required
                            />
                        </div>

                        <div className="as-field">
                            <label>Student Email Address</label>
                            <input
                                type="email"
                                placeholder="Enter student's email address"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <div className="as-form-actions">
                        <button
                            type="submit"
                            className="as-primary-button"
                            disabled={saving}
                        >
                            {saving
                                ? 'Saving...'
                                : editId
                                    ? '✓ Update Student'
                                    : '+ Register Student'}
                        </button>

                        {editId && (
                            <button
                                type="button"
                                className="as-secondary-button"
                                onClick={handleCancel}
                                disabled={saving}
                            >
                                Cancel
                            </button>
                        )}
                    </div>
                </form>
            </div>

            <div className="as-panel">
                <div className="as-panel-heading">
                    <div className="as-panel-title">
                        <div className="as-heading-icon">▤</div>
                        <div>
                            <h3>Registered Students</h3>
                            <p>Browse and manage student profiles.</p>
                        </div>
                    </div>

                    <span className="as-record-count">
                        {filteredStudents.length} Records
                    </span>
                </div>

                <div className="as-list-toolbar">
                    <div className="as-search-wrap">
                        <span>⌕</span>
                        <input
                            className="as-search"
                            type="text"
                            placeholder="Search by name, class, admission number or email..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />
                    </div>
                </div>

                {loading ? (
                    <div className="as-loading">Loading student records...</div>
                ) : filteredStudents.length === 0 ? (
                    <div className="as-empty">
                        <div className="as-empty-icon">🎓</div>
                        <h3>No Students Found</h3>
                        <p>
                            {search
                                ? 'Try another search term.'
                                : 'Registered students will appear here.'}
                        </p>
                    </div>
                ) : (
                    <div className="as-student-grid">
                        {filteredStudents.map(student => (
                            <div className="as-student-card" key={student.id}>
                                <div className="as-student-top">
                                    <div className="as-avatar">
                                        {(student.name || 'S').charAt(0).toUpperCase()}
                                    </div>

                                    <div className="as-student-heading">
                                        <h3 className="as-student-name">
                                            {student.name}
                                        </h3>
                                        <p className="as-student-id">
                                            Student ID: {student.id}
                                        </p>
                                    </div>

                                    <span className="as-class-badge">
                                        {student.studentclass}
                                    </span>
                                </div>

                                <div className="as-detail">
                                    <span className="as-detail-label">
                                        Admission Number
                                    </span>
                                    <span className="as-detail-value">
                                        {student.admission_number || 'Not provided'}
                                    </span>
                                </div>

                                <div className="as-detail">
                                    <span className="as-detail-label">
                                        Email Address
                                    </span>
                                    <span className="as-detail-value">
                                        {student.email || 'Not provided'}
                                    </span>
                                </div>

                                <div className="as-card-actions">
                                    <button
                                        type="button"
                                        className="as-edit-button"
                                        onClick={() => handleEdit(student)}
                                    >
                                        ✎ Edit Details
                                    </button>

                                    <button
                                        type="button"
                                        className="as-delete-button"
                                        onClick={() => handleDelete(student.id)}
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

export default Students;
