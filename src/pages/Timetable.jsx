
import { useEffect, useState } from 'react';
import API_BASE_URL from '../api';

const API_URL = `${API_BASE_URL}/api`;

const SCHOOL_CLASSES = [
    'JSS 1',
    'JSS 2',
    'JSS 3',
    'SS 1',
    'SS 2',
    'SS 3'
];

const DAYS = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday'
];

function Timetable() {
    const [teachers, setTeachers] = useState([]);

    const [studentclass, setStudentclass] = useState('JSS 1');
    const [subject, setSubject] = useState('');
    const [teacher, setTeacher] = useState('');
    const [day, setDay] = useState('Monday');
    const [starttime, setStarttime] = useState('');
    const [endtime, setEndtime] = useState('');

    const [timetable, setTimetable] = useState([]);
    const [editId, setEditId] = useState(null);
    const [search, setSearch] = useState('');
    const [viewClass, setViewClass] = useState('JSS 1');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showForm, setShowForm] = useState(false);

    function getHeaders(includeContentType = false) {
        const token = sessionStorage.getItem('token');

        if (!token) {
            throw new Error('Please log in again. Your login token was not found.');
        }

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
        setLoading(true);

        try {
            const [teacherResponse, timetableResponse] = await Promise.all([
                fetch(`${API_URL}/teachers`, {
                    headers: getHeaders()
                }),
                fetch(`${API_URL}/timetable`, {
                    headers: getHeaders()
                })
            ]);

            const teacherData = await teacherResponse.json();
            const timetableData = await timetableResponse.json();

            if (!teacherResponse.ok) {
                throw new Error(
                    teacherData.message || 'Unable to retrieve teachers.'
                );
            }

            if (!timetableResponse.ok) {
                throw new Error(
                    timetableData.message || 'Unable to retrieve timetable.'
                );
            }

            setTeachers(
                Array.isArray(teacherData.teachers)
                    ? teacherData.teachers
                    : []
            );

            setTimetable(
                Array.isArray(timetableData.timetable)
                    ? timetableData.timetable
                    : []
            );

        } catch (error) {
            console.error('Timetable loading error:', error.message);
            alert(error.message);
        } finally {
            setLoading(false);
        }
    }

    function resetForm() {
        setStudentclass('JSS 1');
        setSubject('');
        setTeacher('');
        setDay('Monday');
        setStarttime('');
        setEndtime('');
        setEditId(null);
        setShowForm(false);
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (!teachers.some(item => item.name === teacher)) {
            alert('Please select an approved teacher.');
            return;
        }

        if (!subject.trim()) {
            alert('Please enter a subject.');
            return;
        }

        if (!starttime || !endtime || endtime <= starttime) {
            alert('End time must be later than start time.');
            return;
        }

        const hasConflict = timetable.some(lesson => {
            const lessonStart = String(lesson.start_time).slice(0, 5);
            const lessonEnd = String(lesson.end_time).slice(0, 5);

            return (
                Number(lesson.id) !== Number(editId) &&
                lesson.studentclass.toLowerCase() === studentclass.toLowerCase() &&
                lesson.day === day &&
                starttime < lessonEnd &&
                endtime > lessonStart
            );
        });

        if (hasConflict) {
            alert('This class already has a lesson during that time.');
            return;
        }

        const lessonData = {
            studentclass,
            subject: subject.trim(),
            teacher,
            day,
            start_time: starttime,
            end_time: endtime
        };

        setSaving(true);

        try {
            const url = editId !== null
                ? `${API_URL}/timetable/${editId}`
                : `${API_URL}/timetable`;

            const response = await fetch(url, {
                method: editId !== null ? 'PUT' : 'POST',
                headers: getHeaders(true),
                body: JSON.stringify(lessonData)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to save lesson.');
            }

            alert(data.message || 'Lesson saved successfully.');

            resetForm();
            await fetchTimetable();

        } catch (error) {
            console.error('Timetable saving error:', error.message);
            alert(error.message);
        } finally {
            setSaving(false);
        }
    }

    async function fetchTimetable() {
        try {
            const response = await fetch(`${API_URL}/timetable`, {
                headers: getHeaders()
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to refresh timetable.');
            }

            setTimetable(
                Array.isArray(data.timetable) ? data.timetable : []
            );

        } catch (error) {
            console.error(error.message);
            alert(error.message);
        }
    }

    function handleEdit(lesson) {
        setStudentclass(lesson.studentclass);
        setSubject(lesson.subject);
        setTeacher(lesson.teacher);
        setDay(lesson.day);
        setStarttime(String(lesson.start_time).slice(0, 5));
        setEndtime(String(lesson.end_time).slice(0, 5));
        setEditId(lesson.id);
        setShowForm(true);

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    }

    async function handleDelete(id) {
        const confirmed = window.confirm(
            'Are you sure you want to delete this lesson?'
        );

        if (!confirmed) return;

        try {
            const response = await fetch(
                `${API_URL}/timetable/${id}`,
                {
                    method: 'DELETE',
                    headers: getHeaders()
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to delete lesson.');
            }

            alert(data.message || 'Lesson deleted successfully.');

            if (Number(editId) === Number(id)) {
                resetForm();
            }

            await fetchTimetable();

        } catch (error) {
            console.error(error.message);
            alert(error.message);
        }
    }

    const filteredTimetable = timetable.filter(lesson => {
        const matchesClass = lesson.studentclass === viewClass;
        const searchText = search.toLowerCase();

        const matchesSearch =
            (lesson.studentclass || '').toLowerCase().includes(searchText) ||
            (lesson.subject || '').toLowerCase().includes(searchText) ||
            (lesson.teacher || '').toLowerCase().includes(searchText) ||
            (lesson.day || '').toLowerCase().includes(searchText);

        return matchesClass && matchesSearch;
    });

    const timeSlots = [
        ...new Map(
            filteredTimetable.map(lesson => [
                `${String(lesson.start_time).slice(0, 5)}-${String(lesson.end_time).slice(0, 5)}`,
                {
                    start: String(lesson.start_time).slice(0, 5),
                    end: String(lesson.end_time).slice(0, 5)
                }
            ])
        ).values()
    ].sort((a, b) => a.start.localeCompare(b.start));

    const classLessonCount = timetable.filter(
        lesson => lesson.studentclass === viewClass
    ).length;

    const classTeacherCount = new Set(
        timetable
            .filter(lesson => lesson.studentclass === viewClass)
            .map(lesson => lesson.teacher)
    ).size;

    const classSubjectCount = new Set(
        timetable
            .filter(lesson => lesson.studentclass === viewClass)
            .map(lesson => lesson.subject)
    ).size;

    return (
        <section className="cat8 catmodernpage cattimetablepage">

            <div className="catmodernheader">
                <div>
                    <span className="catmoderneyebrow">
                        ACADEMIC SCHEDULING
                    </span>

                    <h2>School Timetable Management</h2>

                    <p>
                        Organise lessons, assign teachers and manage weekly class schedules.
                    </p>
                </div>

                <div className="catmodernheadericon">
                    🗓️
                </div>
            </div>

            <div className="catmodernstats cattimetablestats">

                <div className="catmodernstatcard">
                    <div className="catmodernstaticon">📚</div>
                    <div>
                        <span>Total Lessons</span>
                        <strong>{timetable.length}</strong>
                    </div>
                </div>

                <div className="catmodernstatcard">
                    <div className="catmodernstaticon">🏫</div>
                    <div>
                        <span>School Classes</span>
                        <strong>{SCHOOL_CLASSES.length}</strong>
                    </div>
                </div>

                <div className="catmodernstatcard">
                    <div className="catmodernstaticon">👨‍🏫</div>
                    <div>
                        <span>Approved Teachers</span>
                        <strong>{teachers.length}</strong>
                    </div>
                </div>

                <div className="catmodernstatcard">
                    <div className="catmodernstaticon">📅</div>
                    <div>
                        <span>Selected Class Lessons</span>
                        <strong>{classLessonCount}</strong>
                    </div>
                </div>

            </div>

            <div className="catmodernpanel cattimetableformpanel">

                <div className="catmodernpanelheading">
                    <div>
                        <h3>
                            {editId !== null ? 'Update Lesson' : 'Create a Lesson'}
                        </h3>

                        <p>
                            Add a subject, approved teacher, class and lesson time.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="catmodernprimarybutton"
                        onClick={() => {
                            if (showForm) {
                                resetForm();
                            } else {
                                setShowForm(true);
                            }
                        }}
                    >
                        {showForm ? '− Close Form' : '+ Add New Lesson'}
                    </button>
                </div>

                {showForm && (
                    <form
                        className="catmodernformgrid cattimetableform"
                        onSubmit={handleSubmit}
                    >

                        <div className="catmodernfield">
                            <label>Choose Class</label>

                            <select
                                value={studentclass}
                                onChange={event => setStudentclass(event.target.value)}
                                required
                            >
                                {SCHOOL_CLASSES.map(schoolclass => (
                                    <option key={schoolclass} value={schoolclass}>
                                        {schoolclass}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="catmodernfield">
                            <label>Subject</label>

                            <input
                                type="text"
                                placeholder="Enter subject name"
                                value={subject}
                                onChange={event => setSubject(event.target.value)}
                                required
                            />
                        </div>

                        <div className="catmodernfield">
                            <label>Approved Teacher</label>

                            <select
                                value={teacher}
                                onChange={event => setTeacher(event.target.value)}
                                required
                            >
                                <option value="">Select teacher</option>

                                {teachers.map(item => (
                                    <option key={item.id} value={item.name}>
                                        {item.name}
                                        {item.staff_id ? ` (${item.staff_id})` : ''}
                                    </option>
                                ))}
                            </select>

                            {teachers.length === 0 && (
                                <small>No approved teachers are available yet.</small>
                            )}
                        </div>

                        <div className="catmodernfield">
                            <label>Day of the Week</label>

                            <select
                                value={day}
                                onChange={event => setDay(event.target.value)}
                                required
                            >
                                {DAYS.map(schoolday => (
                                    <option key={schoolday} value={schoolday}>
                                        {schoolday}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="catmodernfield">
                            <label>Start Time</label>

                            <input
                                type="time"
                                value={starttime}
                                onChange={event => setStarttime(event.target.value)}
                                required
                            />
                        </div>

                        <div className="catmodernfield">
                            <label>End Time</label>

                            <input
                                type="time"
                                value={endtime}
                                onChange={event => setEndtime(event.target.value)}
                                required
                            />
                        </div>

                        <div className="catmodernformactions cattimetableactions">
                            <button
                                type="submit"
                                className="catmodernprimarybutton"
                                disabled={saving || teachers.length === 0}
                            >
                                {saving
                                    ? 'Please wait...'
                                    : editId !== null
                                        ? 'Update Lesson'
                                        : 'Save Lesson'}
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
                )}

            </div>

            <div className="catmodernpanel cattimetableviewpanel">

                <div className="catmodernpanelheading">
                    <div>
                        <h3>Weekly Class Timetable</h3>
                        <p>
                            Select a class to view its weekly lesson schedule.
                        </p>
                    </div>

                    <span className="catattendancerecordcount">
                        Monday – Friday
                    </span>
                </div>

                <div className="cattimetablefilters">

                    <div className="catmodernfield">
                        <label>Choose Class</label>

                        <select
                            value={viewClass}
                            onChange={event => setViewClass(event.target.value)}
                        >
                            {SCHOOL_CLASSES.map(schoolclass => (
                                <option key={schoolclass} value={schoolclass}>
                                    {schoolclass}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="catmodernfield cattimetablesearch">
                        <label>Search Timetable</label>

                        <input
                            type="text"
                            placeholder="Search subject, teacher or day..."
                            value={search}
                            onChange={event => setSearch(event.target.value)}
                        />
                    </div>

                </div>

                <div className="cattimetableclasssummary">
                    <div>
                        <span>Selected Class</span>
                        <strong>{viewClass}</strong>
                    </div>

                    <div>
                        <span>Lessons</span>
                        <strong>{classLessonCount}</strong>
                    </div>

                    <div>
                        <span>Subjects</span>
                        <strong>{classSubjectCount}</strong>
                    </div>

                    <div>
                        <span>Teachers</span>
                        <strong>{classTeacherCount}</strong>
                    </div>
                </div>

                {loading ? (
                    <div className="catmodernempty">
                        <span>⏳</span>
                        <p>Loading timetable...</p>
                    </div>
                ) : (
                    <div className="cattimetabletablewrapper">
                        <table className="catmoderntimetabletable">

                            <thead>
                                <tr>
                                    <th className="cattimetabletimeheading">
                                        Time
                                    </th>

                                    {DAYS.map(schoolday => (
                                        <th key={schoolday}>
                                            {schoolday}
                                        </th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody>
                                {timeSlots.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan="6"
                                            className="cattimetableemptycell"
                                        >
                                            <span>📅</span>
                                            <strong>No Lessons Found</strong>
                                            <p>
                                                No lessons have been added for {viewClass}
                                                {search ? ' matching your search.' : ' yet.'}
                                            </p>
                                        </td>
                                    </tr>
                                ) : (
                                    timeSlots.map(slot => (
                                        <tr key={`${slot.start}-${slot.end}`}>

                                            <td className="cattimetabletimecell">
                                                <strong>{slot.start}</strong>
                                                <span>to {slot.end}</span>
                                            </td>

                                            {DAYS.map(schoolday => {
                                                const lesson = filteredTimetable.find(
                                                    item =>
                                                        item.day === schoolday &&
                                                        String(item.start_time).slice(0, 5) === slot.start &&
                                                        String(item.end_time).slice(0, 5) === slot.end
                                                );

                                                return (
                                                    <td key={schoolday}>
                                                        {lesson ? (
                                                            <div className="catmoderntimetablelesson">
                                                                <strong>
                                                                    {lesson.subject}
                                                                </strong>

                                                                <span>
                                                                    👨‍🏫 {lesson.teacher}
                                                                </span>

                                                                <div className="catmoderntimetableactions">
                                                                    <button
                                                                        type="button"
                                                                        className="catmoderneditbutton"
                                                                        onClick={() => handleEdit(lesson)}
                                                                    >
                                                                        Edit
                                                                    </button>

                                                                    <button
                                                                        type="button"
                                                                        className="catmoderndeletebutton"
                                                                        onClick={() => handleDelete(lesson.id)}
                                                                    >
                                                                        Delete
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <span className="cattimetableblank">
                                                                —
                                                            </span>
                                                        )}
                                                    </td>
                                                );
                                            })}

                                        </tr>
                                    ))
                                )}
                            </tbody>

                        </table>
                    </div>
                )}

                <div className="cattimetablelegend">
                    <span className="cattimetablelegenddot"></span>
                    <span>Scheduled lesson</span>
                    <span className="cattimetableblanklegend">—</span>
                    <span>Free period</span>
                </div>

            </div>

        </section>
    );
}

export default Timetable;
