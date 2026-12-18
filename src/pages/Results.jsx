
import { useState, useEffect } from 'react';
import API_BASE_URL from '../api';

const API_URL = `${API_BASE_URL}/api/results`;
const STUDENTS_URL = `${API_BASE_URL}/api/students`;

const SCHOOL_CLASSES = [
    'JSS 1',
    'JSS 2',
    'JSS 3',
    'SS 1',
    'SS 2',
    'SS 3'
];

// AUTOMATIC GRADING SYSTEM
function calculateGrade(total) {
    if (total >= 70) return { grade: 'A', remark: 'Excellent', status: 'Pass' };
    if (total >= 60) return { grade: 'B', remark: 'Very Good', status: 'Pass' };
    if (total >= 50) return { grade: 'C', remark: 'Good', status: 'Pass' };
    if (total >= 45) return { grade: 'D', remark: 'Fair', status: 'Pass' };
    if (total >= 40) return { grade: 'E', remark: 'Pass', status: 'Pass' };

    return { grade: 'F', remark: 'Fail', status: 'Fail' };
}

function Results() {
    const [students, setStudents] = useState([]);
    const [studentId, setStudentId] = useState('');
    const [studentname, setStudentname] = useState('');
    const [studentclass, setStudentclass] = useState('');
    const [subject, setSubject] = useState('');
    const [testscore, setTestscore] = useState('');
    const [examscore, setExamscore] = useState('');

    const [results, setResults] = useState([]);
    const [editId, setEditId] = useState(null);
    const [search, setSearch] = useState('');

    // RESULT VIEWING FILTERS
    const [selectedClass, setSelectedClass] = useState('');
    const [selectedViewStudent, setSelectedViewStudent] = useState('');

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showForm, setShowForm] = useState(true);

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

    function resetForm() {
        setStudentId('');
        setStudentname('');
        setStudentclass('');
        setSubject('');
        setTestscore('');
        setExamscore('');
        setEditId(null);
    }

    useEffect(() => {
        async function fetchPageData() {
            try {
                const [studentsResponse, resultsResponse] = await Promise.all([
                    fetch(STUDENTS_URL, { headers: getHeaders() }),
                    fetch(API_URL, { headers: getHeaders() })
                ]);

                const studentsData = await studentsResponse.json();
                const resultsData = await resultsResponse.json();

                if (!studentsResponse.ok) {
                    throw new Error(
                        studentsData.message || 'Unable to retrieve students.'
                    );
                }

                if (!resultsResponse.ok) {
                    throw new Error(
                        resultsData.message || 'Unable to retrieve results.'
                    );
                }

                setStudents(
                    Array.isArray(studentsData.students)
                        ? studentsData.students
                        : []
                );

                setResults(
                    Array.isArray(resultsData.results)
                        ? resultsData.results
                        : []
                );

            } catch (error) {
                console.error('Error loading results page:', error.message);
                alert(error.message);
            } finally {
                setLoading(false);
            }
        }

        fetchPageData();
    }, []);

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

    const classOptions = [
        ...new Set([
            ...SCHOOL_CLASSES,
            ...students.map(student => student.studentclass).filter(Boolean)
        ])
    ];

    const studentsInSelectedClass = students.filter(
        student => student.studentclass === selectedClass
    );

    function handleClassFilterChange(event) {
        setSelectedClass(event.target.value);
        setSelectedViewStudent('');
        setSearch('');
    }

    function handleViewStudentChange(event) {
        setSelectedViewStudent(event.target.value);
        setSearch('');
    }

    const test = testscore === '' ? null : Number(testscore);
    const exam = examscore === '' ? null : Number(examscore);

    const previewTotal =
        test !== null && exam !== null &&
        Number.isInteger(test) && Number.isInteger(exam)
            ? test + exam
            : null;

    const previewGrade =
        previewTotal === null
            ? null
            : calculateGrade(previewTotal);

    async function handleSubmit(event) {
        event.preventDefault();

        if (!studentId || !studentname || !studentclass) {
            alert('Please select an approved student.');
            return;
        }

        if (!subject.trim()) {
            alert('Please enter a subject.');
            return;
        }

        if (
            !Number.isInteger(test) || test < 0 || test > 30 ||
            !Number.isInteger(exam) || exam < 0 || exam > 70
        ) {
            alert(
                'Test must be between 0 and 30, and examination between 0 and 70.'
            );
            return;
        }

        const resultData = {
            student_id: Number(studentId),
            name: studentname,
            studentclass,
            subject: subject.trim(),
            test,
            exam
        };

        setSaving(true);

        try {
            const response = await fetch(
                editId === null ? API_URL : `${API_URL}/${editId}`,
                {
                    method: editId === null ? 'POST' : 'PUT',
                    headers: getHeaders(true),
                    body: JSON.stringify(resultData)
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to save result.');
            }

            if (editId === null) {
                setResults(previousResults => [
                    data.result,
                    ...previousResults
                ]);

                alert('Result saved successfully!');
            } else {
                setResults(previousResults =>
                    previousResults.map(result =>
                        result.id === editId ? data.result : result
                    )
                );

                alert('Result updated successfully!');
            }

            resetForm();
            setShowForm(false);

        } catch (error) {
            console.error('Error saving result:', error.message);
            alert(error.message);
        } finally {
            setSaving(false);
        }
    }

    function handleEdit(result) {
        const matchingStudent = students.find(
            student => Number(student.id) === Number(result.student_id)
        );

        if (!matchingStudent) {
            alert(
                'This result is not linked to a currently approved student. ' +
                'Please check the student registration before editing it.'
            );
            return;
        }

        setStudentId(String(matchingStudent.id));
        setStudentname(matchingStudent.name);
        setStudentclass(matchingStudent.studentclass);
        setSubject(result.subject);
        setTestscore(String(result.test));
        setExamscore(String(result.exam));
        setEditId(result.id);
        setShowForm(true);

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    }

    async function handleDelete(id) {
        const confirmDelete = window.confirm(
            'Are you sure you want to delete this result?'
        );

        if (!confirmDelete) return;

        try {
            const response = await fetch(`${API_URL}/${id}`, {
                method: 'DELETE',
                headers: getHeaders()
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to delete result.');
            }

            setResults(previousResults =>
                previousResults.filter(result => result.id !== id)
            );

            if (editId === id) resetForm();

            alert('Result deleted successfully!');

        } catch (error) {
            console.error('Error deleting result:', error.message);
            alert(error.message);
        }
    }

    // RESULTS ONLY APPEAR AFTER A STUDENT HAS BEEN SELECTED.
    const filteredResults = results.filter(result => {
        const searchText = search.toLowerCase();

        const matchesClass =
            result.studentclass === selectedClass;

        const matchesStudent =
            String(result.student_id) === selectedViewStudent;

        const matchesSearch =
            (result.name || '').toLowerCase().includes(searchText) ||
            (result.studentclass || '').toLowerCase().includes(searchText) ||
            (result.subject || '').toLowerCase().includes(searchText);

        return (
            selectedClass !== '' &&
            selectedViewStudent !== '' &&
            matchesClass &&
            matchesStudent &&
            matchesSearch
        );
    });

    const hasSelectedStudent =
        selectedClass !== '' && selectedViewStudent !== '';

    return (
        <section className="cat5 catmodernpage catresultspage">

            <div className="catmodernheader">
                <div>
                    <span className="catmoderneyebrow">
                        ACADEMIC PERFORMANCE
                    </span>

                    <h2>Student Results Management</h2>

                    <p>
                        Record examination scores, calculate grades
                        and monitor student academic performance.
                    </p>
                </div>

                <div className="catmodernheadericon">📊</div>
            </div>

            <div className="catmodernstats">

                <div className="catmodernstatcard">
                    <span className="catmodernstaticon">📚</span>
                    <div>
                        <small>Total Recorded Results</small>
                        <h3>{results.length}</h3>
                    </div>
                </div>

                <div className="catmodernstatcard">
                    <span className="catmodernstaticon">🎓</span>
                    <div>
                        <small>Approved Students</small>
                        <h3>{students.length}</h3>
                    </div>
                </div>

                <div className="catmodernstatcard">
                    <span className="catmodernstaticon">🔎</span>
                    <div>
                        <small>Displayed Results</small>
                        <h3>{hasSelectedStudent ? filteredResults.length : 0}</h3>
                    </div>
                </div>

            </div>

            {/* RESULT ENTRY */}

            <div className="catmodernpanel">

                <div className="catmodernpanelheading">
                    <div>
                        <span className="catmoderneyebrow">
                            RESULT ENTRY
                        </span>

                        <h3>
                            {editId === null
                                ? 'Record Student Result'
                                : 'Update Student Result'}
                        </h3>

                        <p>
                            Enter the student's scores for automatic grading.
                        </p>
                    </div>
                </div>

                <details
                    className="catresultentryaccordion"
                    open={showForm}
                    onToggle={event =>
                        setShowForm(event.currentTarget.open)
                    }
                >
                    <summary>
                        <span>
                            {showForm
                                ? 'Hide Result Form'
                                : 'Open Result Form'}
                        </span>

                        <span className="catresultentryarrow">⌄</span>
                    </summary>

                    <form
                        className="catmodernform catresultentryform"
                        onSubmit={handleSubmit}
                    >
                        <div className="catmodernformgrid">

                            <div className="catmodernfield">
                                <label>Student Name</label>

                                <select
                                    value={studentId}
                                    onChange={handleStudentChange}
                                    required
                                >
                                    <option value="">
                                        Select an approved student
                                    </option>

                                    {students.map(student => (
                                        <option
                                            key={student.id}
                                            value={student.id}
                                        >
                                            {student.name} - {student.studentclass}
                                        </option>
                                    ))}
                                </select>

                                <small>
                                    Select the student whose result you are recording.
                                </small>
                            </div>

                            <div className="catmodernfield">
                                <label>Class</label>

                                <input
                                    type="text"
                                    value={studentclass}
                                    placeholder="Student class"
                                    readOnly
                                    required
                                />

                                <small>
                                    The class is filled automatically.
                                </small>
                            </div>

                            <div className="catmodernfield">
                                <label>Subject</label>

                                <input
                                    type="text"
                                    placeholder="Enter subject"
                                    value={subject}
                                    onChange={event =>
                                        setSubject(event.target.value)
                                    }
                                    required
                                />
                            </div>

                            <div className="catmodernfield">
                                <label>Test Score (30)</label>

                                <input
                                    type="number"
                                    min="0"
                                    max="30"
                                    step="1"
                                    placeholder="Enter test score"
                                    value={testscore}
                                    onChange={event =>
                                        setTestscore(event.target.value)
                                    }
                                    required
                                />
                            </div>

                            <div className="catmodernfield">
                                <label>Examination Score (70)</label>

                                <input
                                    type="number"
                                    min="0"
                                    max="70"
                                    step="1"
                                    placeholder="Enter examination score"
                                    value={examscore}
                                    onChange={event =>
                                        setExamscore(event.target.value)
                                    }
                                    required
                                />
                            </div>

                        </div>

                        {students.length === 0 && !loading && (
                            <p className="catmodernnotice">
                                No approved students are available yet.
                            </p>
                        )}

                        {previewTotal !== null && (
                            <div className="catgradepreview catmoderngradepreview">

                                <div className="catgradepreviewheading">
                                    <span>✨</span>
                                    <div>
                                        <h3>Automatic Result Calculation</h3>
                                        <p>Your result preview updates as you enter scores.</p>
                                    </div>
                                </div>

                                <div className="catgradepreviewgrid">

                                    <div>
                                        <small>Total Score</small>
                                        <strong>{previewTotal}/100</strong>
                                    </div>

                                    <div>
                                        <small>Grade</small>
                                        <strong>{previewGrade.grade}</strong>
                                    </div>

                                    <div>
                                        <small>Remark</small>
                                        <strong>{previewGrade.remark}</strong>
                                    </div>

                                    <div>
                                        <small>Status</small>
                                        <strong className={
                                            previewGrade.status === 'Pass'
                                                ? 'catresultpass'
                                                : 'catresultfail'
                                        }>
                                            {previewGrade.status}
                                        </strong>
                                    </div>

                                </div>
                            </div>
                        )}

                        <div className="catmodernformactions">

                            <button
                                type="submit"
                                className="catmodernprimarybutton"
                                disabled={students.length === 0 || saving}
                            >
                                {saving
                                    ? 'Saving...'
                                    : editId === null
                                        ? '+ Save Result'
                                        : 'Save Changes'}
                            </button>

                            {editId !== null && (
                                <button
                                    type="button"
                                    className="catmoderncancelbutton"
                                    onClick={resetForm}
                                >
                                    Cancel Edit
                                </button>
                            )}

                        </div>
                    </form>
                </details>

            </div>

            {/* VIEW STUDENT RESULTS */}

            <div className="catmodernpanel">

                <div className="catmodernpanelheading">
                    <div>
                        <span className="catmoderneyebrow">
                            ACADEMIC RECORDS
                        </span>

                        <h3>View Student Results</h3>

                        <p>
                            Select a class and student to view their academic performance.
                        </p>
                    </div>
                </div>

                <div className="catmodernformgrid">

                    <div className="catmodernfield">
                        <label>Select Class</label>

                        <select
                            value={selectedClass}
                            onChange={handleClassFilterChange}
                        >
                            <option value="">Choose a class</option>

                            {classOptions.map(className => (
                                <option key={className} value={className}>
                                    {className}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="catmodernfield">
                        <label>Select Student</label>

                        <select
                            value={selectedViewStudent}
                            onChange={handleViewStudentChange}
                            disabled={!selectedClass}
                        >
                            <option value="">Choose a student</option>

                            {studentsInSelectedClass.map(student => (
                                <option
                                    key={student.id}
                                    value={student.id}
                                >
                                    {student.name}
                                </option>
                            ))}
                        </select>
                    </div>

                </div>

                {!hasSelectedStudent ? (

                    <div className="catmodernempty">
                        <span>🎓</span>

                        <h3>Select a Student</h3>

                        <p>
                            Choose a class and student above.
                            Their recorded results will appear here.
                        </p>
                    </div>

                ) : (
                    <>
                        <div className="catmodernsearch">
                            <span>🔍</span>

                            <input
                                type="search"
                                placeholder="Search this student's subjects..."
                                value={search}
                                onChange={event => setSearch(event.target.value)}
                            />
                        </div>

                        {loading ? (
                            <div className="catmodernempty">
                                <p>Loading results...</p>
                            </div>
                        ) : filteredResults.length > 0 ? (

                            <div className="catmodernresultgrid">

                                {filteredResults.map(result => {
                                    const total = Number(
                                        result.total ??
                                        (Number(result.test) + Number(result.exam))
                                    );

                                    const grading = calculateGrade(total);

                                    return (
                                        <div
                                            className="catmodernresultcard"
                                            key={result.id}
                                        >
                                            <div className="catmodernresulttop">
                                                <div>
                                                    <span className="catmoderneyebrow">
                                                        STUDENT RESULT
                                                    </span>

                                                    <h3>{result.name}</h3>

                                                    <p>
                                                        {result.studentclass} · {result.subject}
                                                    </p>
                                                </div>

                                                <span className={
                                                    grading.status === 'Pass'
                                                        ? 'catmodernstatus catresultpass'
                                                        : 'catmodernstatus catresultfail'
                                                }>
                                                    {grading.status}
                                                </span>
                                            </div>

                                            <div className="catmodernresultscore">
                                                <div>
                                                    <small>Test Score</small>
                                                    <strong>{result.test}/30</strong>
                                                </div>

                                                <div>
                                                    <small>Examination</small>
                                                    <strong>{result.exam}/70</strong>
                                                </div>

                                                <div>
                                                    <small>Total Score</small>
                                                    <strong>{total}/100</strong>
                                                </div>
                                            </div>

                                            <div className="catmodernresultgrade">
                                                <div>
                                                    <small>Grade</small>
                                                    <strong>{grading.grade}</strong>
                                                </div>

                                                <div>
                                                    <small>Remark</small>
                                                    <strong>{grading.remark}</strong>
                                                </div>
                                            </div>

                                            <div className="catmodernresultactions">
                                                <button
                                                    type="button"
                                                    className="catmoderneditbutton"
                                                    onClick={() => handleEdit(result)}
                                                >
                                                    Edit Result
                                                </button>

                                                <button
                                                    type="button"
                                                    className="catmoderndeletebutton"
                                                    onClick={() => handleDelete(result.id)}
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}

                            </div>

                        ) : (

                            <div className="catmodernempty">
                                <span>📊</span>

                                <h3>No Results Found</h3>

                                <p>
                                    {search
                                        ? 'No subjects match your search.'
                                        : 'No recorded results are available for this student yet.'}
                                </p>
                            </div>

                        )}
                    </>
                )}

            </div>

        </section>
    );
}

export default Results;
