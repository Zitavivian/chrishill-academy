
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

        if (
            !teacherData.name ||
            !teacherData.staff_id ||
            !teacherData.subject ||
            !teacherData.email
        ) {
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

    function handleCancel() {
        setTeachername('');
        setStaffId('');
        setSubject('');
        setEmail('');
        setPhone('');
        setEditId(null);
    }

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
                const error = new Error(
                    data.message || 'Unable to delete teacher'
                );
                error.linkedRecords = data.linkedRecords;
                throw error;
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

    const activeCount = teachers.filter(
        teacher => teacher.account_status === 'active'
    ).length;

    const pendingCount = teachers.filter(
        teacher => teacher.account_status === 'pending'
    ).length;

    const subjectCount = new Set(
        teachers.flatMap(teacher =>
            Array.isArray(teacher.subjects)
                ? teacher.subjects
                : (teacher.subject || '').split(',')
        ).map(item => item.trim().toLowerCase()).filter(Boolean)
    ).size;

    return (
        <section className="admin-teachers">

            <style>{`
                .admin-teachers {
                    --at-navy: #102b4e;
                    --at-blue: #245b91;
                    --at-muted: #78869a;
                    --at-border: #e8edf4;
                    width: 100%;
                    max-width: 1320px;
                    margin: 0 auto;
                    padding: 28px 22px 50px;
                    color: #25364b;
                    box-sizing: border-box;
                    font-family: inherit;
                }

                .admin-teachers *,
                .admin-teachers *::before,
                .admin-teachers *::after {
                    box-sizing: border-box;
                }

                .admin-teachers .at-banner {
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
                    box-shadow: 0 10px 28px rgba(16,43,78,.14);
                }

                .admin-teachers .at-banner::after {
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

                .admin-teachers .at-eyebrow {
                    margin: 0 0 9px;
                    color: #c7dcf2;
                    font-size: 11px;
                    font-weight: 800;
                    letter-spacing: 2px;
                    text-transform: uppercase;
                }

                .admin-teachers .at-banner h2 {
                    margin: 0 0 9px;
                    color: white;
                    font-size: 27px;
                    font-weight: 750;
                }

                .admin-teachers .at-banner p {
                    margin: 0;
                    color: #d4e2f1;
                    font-size: 14px;
                    line-height: 1.6;
                }

                .admin-teachers .at-banner-mark {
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

                .admin-teachers .at-summary {
                    display: grid;
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: 17px;
                    margin-bottom: 25px;
                }

                .admin-teachers .at-stat {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    padding: 20px;
                    min-width: 0;
                    background: white;
                    border: 1px solid var(--at-border);
                    border-radius: 15px;
                    box-shadow: 0 4px 15px rgba(25,48,78,.035);
                }

                .admin-teachers .at-stat-icon {
                    display: grid;
                    place-items: center;
                    width: 48px;
                    height: 48px;
                    flex-shrink: 0;
                    border-radius: 13px;
                    font-size: 22px;
                }

                .admin-teachers .at-stat-icon.blue {
                    background: #eaf2fc;
                    color: #2863a0;
                }

                .admin-teachers .at-stat-icon.green {
                    background: #e8f6ef;
                    color: #26865a;
                }

                .admin-teachers .at-stat-icon.gold {
                    background: #fff5e5;
                    color: #b77a20;
                }

                .admin-teachers .at-stat-icon.purple {
                    background: #f1edfc;
                    color: #7354b5;
                }

                .admin-teachers .at-stat-label {
                    margin-bottom: 6px;
                    color: var(--at-muted);
                    font-size: 11px;
                    font-weight: 750;
                    letter-spacing: .5px;
                }

                .admin-teachers .at-stat-number {
                    color: var(--at-navy);
                    font-size: 26px;
                    font-weight: 800;
                    line-height: 1.1;
                }

                .admin-teachers .at-panel {
                    padding: 25px;
                    margin-bottom: 24px;
                    background: white;
                    border: 1px solid var(--at-border);
                    border-radius: 16px;
                    box-shadow: 0 4px 17px rgba(25,48,78,.035);
                }

                .admin-teachers .at-panel-heading {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 15px;
                    flex-wrap: wrap;
                    margin-bottom: 23px;
                }

                .admin-teachers .at-panel-title {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }

                .admin-teachers .at-heading-icon {
                    display: grid;
                    place-items: center;
                    width: 42px;
                    height: 42px;
                    border-radius: 12px;
                    background: #edf4fb;
                    color: var(--at-blue);
                    font-size: 19px;
                }

                .admin-teachers .at-panel-heading h3 {
                    margin: 0;
                    color: var(--at-navy);
                    font-size: 18px;
                }

                .admin-teachers .at-panel-heading p {
                    margin: 5px 0 0;
                    color: var(--at-muted);
                    font-size: 12px;
                    line-height: 1.5;
                }

                .admin-teachers .at-record-count {
                    padding: 8px 13px;
                    border-radius: 30px;
                    background: #edf4fb;
                    color: #245b91;
                    font-size: 12px;
                    font-weight: 750;
                    white-space: nowrap;
                }

                .admin-teachers .at-form-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 19px;
                }

                .admin-teachers .at-field {
                    min-width: 0;
                }

                .admin-teachers .at-field label {
                    display: block;
                    margin-bottom: 8px;
                    color: #34475e;
                    font-size: 12px;
                    font-weight: 750;
                }

                .admin-teachers .at-field input,
                .admin-teachers .at-search {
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

                .admin-teachers .at-field input:focus,
                .admin-teachers .at-search:focus {
                    border-color: #477eaf;
                    background: white;
                    box-shadow: 0 0 0 3px rgba(71,126,175,.11);
                }

                .admin-teachers .at-form-hint {
                    display: block;
                    margin-top: 7px;
                    color: #8994a4;
                    font-size: 11px;
                }

                .admin-teachers .at-form-actions {
                    display: flex;
                    gap: 11px;
                    flex-wrap: wrap;
                    margin-top: 22px;
                }

                .admin-teachers .at-primary-button,
                .admin-teachers .at-secondary-button {
                    min-height: 43px;
                    padding: 11px 20px;
                    border: none;
                    border-radius: 9px;
                    font-size: 12px;
                    font-weight: 750;
                    cursor: pointer;
                    transition: transform .2s, opacity .2s;
                }

                .admin-teachers .at-primary-button {
                    background: linear-gradient(120deg, #173d68, #28669e);
                    color: white;
                    box-shadow: 0 4px 10px rgba(23,61,104,.16);
                }

                .admin-teachers .at-secondary-button {
                    background: #edf1f6;
                    color: #45566c;
                }

                .admin-teachers .at-primary-button:hover,
                .admin-teachers .at-secondary-button:hover {
                    transform: translateY(-1px);
                }

                .admin-teachers .at-primary-button:disabled,
                .admin-teachers .at-secondary-button:disabled {
                    cursor: not-allowed;
                    opacity: .65;
                }

                .admin-teachers .at-search-wrap {
                    position: relative;
                    width: 100%;
                    max-width: 440px;
                }

                .admin-teachers .at-search-wrap span {
                    position: absolute;
                    top: 50%;
                    left: 14px;
                    transform: translateY(-50%);
                    font-size: 17px;
                    color: #8493a6;
                    pointer-events: none;
                }

                .admin-teachers .at-search {
                    padding-left: 42px;
                }

                .admin-teachers .at-teacher-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 17px;
                }

                .admin-teachers .at-teacher-card {
                    min-width: 0;
                    padding: 20px;
                    border: 1px solid #e7edf4;
                    border-radius: 14px;
                    background: linear-gradient(145deg, #fff, #fcfdff);
                    transition: transform .2s, box-shadow .2s, border-color .2s;
                }

                .admin-teachers .at-teacher-card:hover {
                    transform: translateY(-3px);
                    border-color: #cbdced;
                    box-shadow: 0 10px 25px rgba(27,55,88,.075);
                }

                .admin-teachers .at-teacher-top {
                    display: flex;
                    align-items: center;
                    gap: 13px;
                    margin-bottom: 18px;
                }

                .admin-teachers .at-avatar {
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

                .admin-teachers .at-teacher-heading {
                    flex: 1;
                    min-width: 0;
                }

                .admin-teachers .at-teacher-name {
                    margin: 0 0 5px;
                    color: var(--at-navy);
                    font-size: 15px;
                    font-weight: 800;
                    overflow-wrap: anywhere;
                }

                .admin-teachers .at-teacher-id {
                    margin: 0;
                    color: #8996a7;
                    font-size: 11px;
                }

                .admin-teachers .at-detail {
                    display: flex;
                    align-items: flex-start;
                    justify-content: space-between;
                    gap: 13px;
                    padding: 12px 0;
                    border-top: 1px solid #edf1f5;
                    font-size: 12px;
                }

                .admin-teachers .at-detail-label {
                    color: #8794a5;
                    flex-shrink: 0;
                }

                .admin-teachers .at-detail-value {
                    color: #34475e;
                    font-weight: 700;
                    text-align: right;
                    overflow-wrap: anywhere;
                }

                .admin-teachers .at-status {
                    display: inline-block;
                    padding: 6px 10px;
                    border-radius: 20px;
                    background: #edf1f6;
                    color: #526174;
                    font-size: 11px;
                    font-weight: 750;
                    white-space: nowrap;
                }

                .admin-teachers .at-status.active {
                    background: #e8f6ee;
                    color: #267447;
                }

                .admin-teachers .at-status.pending {
                    background: #fff5df;
                    color: #94630b;
                }

                .admin-teachers .at-status.rejected {
                    background: #fff0ef;
                    color: #b33d37;
                }

                .admin-teachers .at-card-actions {
                    display: flex;
                    gap: 9px;
                    margin-top: 14px;
                    padding-top: 14px;
                    border-top: 1px solid #edf1f5;
                }

                .admin-teachers .at-edit-button,
                .admin-teachers .at-delete-button {
                    min-height: 36px;
                    padding: 9px 14px;
                    border: none;
                    border-radius: 8px;
                    font-size: 11px;
                    font-weight: 800;
                    cursor: pointer;
                    transition: opacity .2s, transform .2s;
                }

                .admin-teachers .at-edit-button {
                    background: #eaf2fc;
                    color: #245b91;
                }

                .admin-teachers .at-delete-button {
                    background: #fff0ef;
                    color: #b33d37;
                }

                .admin-teachers .at-edit-button:hover,
                .admin-teachers .at-delete-button:hover {
                    opacity: .8;
                    transform: translateY(-1px);
                }

                .admin-teachers .at-empty,
                .admin-teachers .at-loading {
                    padding: 45px 15px;
                    border-radius: 12px;
                    background: #f8fafc;
                    text-align: center;
                    color: #7d8b9d;
                }

                .admin-teachers .at-empty-icon {
                    margin-bottom: 10px;
                    font-size: 30px;
                }

                .admin-teachers .at-empty h3 {
                    margin: 0 0 7px;
                    color: var(--at-navy);
                    font-size: 17px;
                }

                .admin-teachers .at-empty p {
                    margin: 0;
                    font-size: 13px;
                }

                @media (max-width: 950px) {
                    .admin-teachers .at-summary {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }
                }

                @media (max-width: 650px) {
                    .admin-teachers {
                        padding: 17px 12px 35px;
                    }

                    .admin-teachers .at-banner {
                        padding: 24px 20px;
                        border-radius: 14px;
                    }

                    .admin-teachers .at-banner h2 {
                        font-size: 21px;
                    }

                    .admin-teachers .at-banner-mark {
                        width: 55px;
                        height: 55px;
                        border-radius: 14px;
                        font-size: 25px;
                    }

                    .admin-teachers .at-summary {
                        gap: 10px;
                    }

                    .admin-teachers .at-stat {
                        padding: 14px 11px;
                        gap: 9px;
                    }

                    .admin-teachers .at-stat-icon {
                        width: 38px;
                        height: 38px;
                        font-size: 18px;
                    }

                    .admin-teachers .at-stat-number {
                        font-size: 22px;
                    }

                    .admin-teachers .at-stat-label {
                        font-size: 9px;
                    }

                    .admin-teachers .at-panel {
                        padding: 17px 14px;
                        border-radius: 13px;
                    }

                    .admin-teachers .at-form-grid,
                    .admin-teachers .at-teacher-grid {
                        grid-template-columns: 1fr;
                    }

                    .admin-teachers .at-search-wrap {
                        max-width: 100%;
                    }

                    .admin-teachers .at-detail {
                        align-items: flex-start;
                    }
                }

                @media (max-width: 380px) {
                    .admin-teachers .at-banner-mark {
                        display: none;
                    }

                    .admin-teachers .at-stat {
                        display: block;
                    }

                    .admin-teachers .at-stat-icon {
                        margin-bottom: 9px;
                    }
                }
            `}</style>

            <div className="at-banner">
                <div>
                    <p className="at-eyebrow">
                        CHRISHILL ACADEMY · ADMINISTRATION
                    </p>
                    <h2>Teacher Management</h2>
                    <p>
                        Manage teacher profiles, subjects and staff account information.
                    </p>
                </div>
                <div className="at-banner-mark">👩‍🏫</div>
            </div>

            <div className="at-summary">
                <div className="at-stat">
                    <div className="at-stat-icon blue">👥</div>
                    <div>
                        <div className="at-stat-label">TOTAL TEACHERS</div>
                        <div className="at-stat-number">{teachers.length}</div>
                    </div>
                </div>

                <div className="at-stat">
                    <div className="at-stat-icon green">✓</div>
                    <div>
                        <div className="at-stat-label">ACTIVE ACCOUNTS</div>
                        <div className="at-stat-number">{activeCount}</div>
                    </div>
                </div>

                <div className="at-stat">
                    <div className="at-stat-icon gold">◷</div>
                    <div>
                        <div className="at-stat-label">PENDING ACCOUNTS</div>
                        <div className="at-stat-number">{pendingCount}</div>
                    </div>
                </div>

                <div className="at-stat">
                    <div className="at-stat-icon purple">📚</div>
                    <div>
                        <div className="at-stat-label">SUBJECTS</div>
                        <div className="at-stat-number">{subjectCount}</div>
                    </div>
                </div>
            </div>

            {editId !== null && (
                <div className="at-panel">
                    <div className="at-panel-heading">
                        <div className="at-panel-title">
                            <div className="at-heading-icon">✎</div>
                            <div>
                                <h3>Edit Teacher Details</h3>
                                <p>Update the selected teacher's information.</p>
                            </div>
                        </div>
                        <span className="at-record-count">Editing teacher</span>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className="at-form-grid">
                            <div className="at-field">
                                <label>Teacher Full Name</label>
                                <input
                                    type="text"
                                    placeholder="Enter teacher name"
                                    value={teachername}
                                    onChange={event => setTeachername(event.target.value)}
                                    required
                                />
                            </div>

                            <div className="at-field">
                                <label>Staff ID</label>
                                <input
                                    type="text"
                                    placeholder="Enter staff ID"
                                    value={staffId}
                                    onChange={event => setStaffId(event.target.value)}
                                    required
                                />
                            </div>

                            <div className="at-field">
                                <label>Subjects</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Mathematics, Physics"
                                    value={subject}
                                    onChange={event => setSubject(event.target.value)}
                                    required
                                />
                                <span className="at-form-hint">
                                    Separate multiple subjects with commas.
                                </span>
                            </div>

                            <div className="at-field">
                                <label>Email Address</label>
                                <input
                                    type="email"
                                    placeholder="Enter teacher email"
                                    value={email}
                                    onChange={event => setEmail(event.target.value)}
                                    required
                                />
                            </div>

                            <div className="at-field">
                                <label>Phone Number</label>
                                <input
                                    type="tel"
                                    placeholder="Enter phone number"
                                    value={phone}
                                    onChange={event => setPhone(event.target.value)}
                                />
                            </div>
                        </div>

                        <div className="at-form-actions">
                            <button
                                type="submit"
                                className="at-primary-button"
                                disabled={saving}
                            >
                                {saving ? 'Saving...' : '✓ Update Teacher'}
                            </button>

                            <button
                                type="button"
                                className="at-secondary-button"
                                onClick={handleCancel}
                                disabled={saving}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="at-panel">
                <div className="at-panel-heading">
                    <div className="at-panel-title">
                        <div className="at-heading-icon">▤</div>
                        <div>
                            <h3>Registered Teachers</h3>
                            <p>Browse and manage teacher profiles.</p>
                        </div>
                    </div>

                    <span className="at-record-count">
                        {filteredTeachers.length} Records
                    </span>
                </div>

                <div className="at-search-wrap" style={{ marginBottom: '21px' }}>
                    <span>⌕</span>
                    <input
                        className="at-search"
                        type="text"
                        placeholder="Search name, staff ID, subject, email or status..."
                        value={search}
                        onChange={event => setSearch(event.target.value)}
                    />
                </div>

                {loading ? (
                    <div className="at-loading">Loading teacher records...</div>
                ) : filteredTeachers.length === 0 ? (
                    <div className="at-empty">
                        <div className="at-empty-icon">👩‍🏫</div>
                        <h3>No Teachers Found</h3>
                        <p>
                            {search
                                ? 'Try another search term.'
                                : 'Registered teachers will appear here.'}
                        </p>
                    </div>
                ) : (
                    <div className="at-teacher-grid">
                        {filteredTeachers.map(teacher => {
                            const subjects = Array.isArray(teacher.subjects)
                                ? teacher.subjects
                                : (teacher.subject || '')
                                    .split(',')
                                    .map(item => item.trim())
                                    .filter(Boolean);

                            const status = (teacher.account_status || 'legacy')
                                .toLowerCase();

                            return (
                                <div className="at-teacher-card" key={teacher.id}>
                                    <div className="at-teacher-top">
                                        <div className="at-avatar">
                                            {(teacher.name || 'T')
                                                .charAt(0).toUpperCase()}
                                        </div>

                                        <div className="at-teacher-heading">
                                            <h3 className="at-teacher-name">
                                                {teacher.name}
                                            </h3>
                                            <p className="at-teacher-id">
                                                Staff ID: {teacher.staff_id || 'Not provided'}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="at-detail">
                                        <span className="at-detail-label">Subjects</span>
                                        <span className="at-detail-value">
                                            {subjects.length
                                                ? subjects.join(', ')
                                                : 'Not provided'}
                                        </span>
                                    </div>

                                    <div className="at-detail">
                                        <span className="at-detail-label">Email</span>
                                        <span className="at-detail-value">
                                            {teacher.email || 'Not provided'}
                                        </span>
                                    </div>

                                    <div className="at-detail">
                                        <span className="at-detail-label">Phone</span>
                                        <span className="at-detail-value">
                                            {teacher.phone || 'Not provided'}
                                        </span>
                                    </div>

                                    <div className="at-detail">
                                        <span className="at-detail-label">
                                            Account Status
                                        </span>
                                        <span className="at-detail-value">
                                            <span className={`at-status ${
                                                ['active', 'pending', 'rejected'].includes(status)
                                                    ? status
                                                    : ''
                                            }`}>
                                                {getStatusLabel(teacher.account_status)}
                                            </span>
                                        </span>
                                    </div>

                                    <div className="at-card-actions">
                                        <button
                                            type="button"
                                            className="at-edit-button"
                                            onClick={() => handleEdit(teacher)}
                                        >
                                            ✎ Edit Details
                                        </button>

                                        <button
                                            type="button"
                                            className="at-delete-button"
                                            onClick={() => handleDelete(teacher.id)}
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </section>
    );
}

export default Teachers;
