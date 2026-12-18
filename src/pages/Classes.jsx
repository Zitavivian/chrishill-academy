
import { useState, useEffect } from 'react';
import API_BASE_URL from '../api';

function Classes() {
    const API_URL = `${API_BASE_URL}/api/classes`;
    const TEACHERS_URL = `${API_BASE_URL}/api/teachers`;

    const [classname, setClassname] = useState('');
    const [classteacher, setClassteacher] = useState('');

    const [classes, setClasses] = useState([]);
    const [teachers, setTeachers] = useState([]);

    const [editId, setEditId] = useState(null);
    const [search, setSearch] = useState('');

    const [loading, setLoading] = useState(false);
    const [teacherLoading, setTeacherLoading] = useState(true);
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

    const availableTeachers = teachers.filter(teacher =>
        teacher.account_status === 'approved' ||
        teacher.account_status === 'legacy'
    );

    useEffect(() => {
        async function fetchTeachers() {
            try {
                const response = await fetch(TEACHERS_URL, {
                    headers: getHeaders()
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || 'Could not retrieve teachers.'
                    );
                }

                setTeachers(
                    Array.isArray(data.teachers) ? data.teachers : []
                );

            } catch (error) {
                console.error('Error retrieving teachers:', error);
                alert(error.message);
            } finally {
                setTeacherLoading(false);
            }
        }

        fetchTeachers();
    }, []);

    useEffect(() => {
        async function fetchClasses() {
            try {
                const response = await fetch(API_URL, {
                    headers: getHeaders()
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || 'Could not retrieve classes.'
                    );
                }

                setClasses(
                    Array.isArray(data.classes) ? data.classes : []
                );

            } catch (error) {
                console.error('Error retrieving classes:', error);
                alert(error.message);
            }
        }

        fetchClasses();
    }, []);

    async function handleSubmit(event) {
        event.preventDefault();

        if (!classname.trim() || !classteacher.trim()) {
            alert('Please enter a class name and select a class teacher.');
            return;
        }

        const selectedTeacher = availableTeachers.find(
            teacher => teacher.name === classteacher
        );

        const existingAssignment = editId !== null &&
            classes.some(schoolclass =>
                schoolclass.id === editId &&
                schoolclass.teacher === classteacher
            );

        if (!selectedTeacher && !existingAssignment) {
            alert('Please select an approved teacher.');
            return;
        }

        const classData = {
            name: classname.trim(),
            teacher: classteacher
        };

        setLoading(true);

        try {
            const url = editId === null
                ? API_URL
                : `${API_URL}/${editId}`;

            const response = await fetch(url, {
                method: editId === null ? 'POST' : 'PUT',
                headers: getHeaders(true),
                body: JSON.stringify(classData)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to save class.'
                );
            }

            if (editId === null) {
                setClasses(previousClasses => [
                    ...previousClasses,
                    data.schoolclass
                ]);

                alert('Class registered successfully!');

            } else {
                setClasses(previousClasses =>
                    previousClasses.map(schoolclass =>
                        schoolclass.id === editId
                            ? data.schoolclass
                            : schoolclass
                    )
                );

                alert('Class updated successfully!');
            }

            clearForm();
            setShowForm(false);

        } catch (error) {
            console.error('Error saving class:', error);
            alert(error.message);
        } finally {
            setLoading(false);
        }
    }

    function clearForm() {
        setClassname('');
        setClassteacher('');
        setEditId(null);
    }

    function handleEdit(schoolclass) {
        setClassname(schoolclass.name || '');
        setClassteacher(schoolclass.teacher || '');
        setEditId(schoolclass.id);
        setShowForm(true);

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    }

    async function handleDelete(id) {
        if (!window.confirm('Are you sure you want to delete this class?')) {
            return;
        }

        try {
            const response = await fetch(`${API_URL}/${id}`, {
                method: 'DELETE',
                headers: getHeaders()
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to delete class.'
                );
            }

            setClasses(previousClasses =>
                previousClasses.filter(schoolclass =>
                    schoolclass.id !== id
                )
            );

            alert('Class deleted successfully!');

            if (editId === id) {
                clearForm();
            }

        } catch (error) {
            console.error('Error deleting class:', error);
            alert(error.message);
        }
    }

    const filteredClasses = classes.filter(schoolclass => {
        const searchText = search.toLowerCase();

        return (
            (schoolclass.name || '').toLowerCase().includes(searchText) ||
            (schoolclass.teacher || '').toLowerCase().includes(searchText)
        );
    });

    return (
        <section className="cat4 catmodernpage catclassespage">

            <div className="catmodernheader">
                <div>
                    <span className="catmoderneyebrow">
                        ACADEMIC MANAGEMENT
                    </span>

                    <h2>Classes Management</h2>

                    <p>
                        Organise school classes and assign approved teachers
                        to each class.
                    </p>
                </div>

                <div className="catmodernheadericon">🏫</div>
            </div>

            <div className="catmodernstats">
                <div className="catmodernstatcard">
                    <span className="catmodernstaticon">📚</span>
                    <div>
                        <small>Total Classes</small>
                        <h3>{classes.length}</h3>
                    </div>
                </div>

                <div className="catmodernstatcard">
                    <span className="catmodernstaticon">👩‍🏫</span>
                    <div>
                        <small>Available Teachers</small>
                        <h3>{availableTeachers.length}</h3>
                    </div>
                </div>

                <div className="catmodernstatcard">
                    <span className="catmodernstaticon">🔎</span>
                    <div>
                        <small>Search Results</small>
                        <h3>{filteredClasses.length}</h3>
                    </div>
                </div>
            </div>

            <div className="catmodernpanel">

                <div className="catmodernpanelheading">
                    <div>
                        <span className="catmoderneyebrow">
                            CLASS DETAILS
                        </span>

                        <h3>
                            {editId === null
                                ? 'Register a New Class'
                                : 'Update Class Details'}
                        </h3>

                        <p>
                            Enter the class information and assign a teacher.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="catmodernoutlinebutton"
                        onClick={() => {
                            if (editId !== null) {
                                clearForm();
                            }
                            setShowForm(!showForm);
                        }}
                    >
                        {showForm ? 'Hide Form −' : 'Show Form +'}
                    </button>
                </div>

                {showForm && (
                    <form
                        className="catmodernform"
                        onSubmit={handleSubmit}
                    >
                        <div className="catmodernformgrid">

                            <div className="catmodernfield">
                                <label>Class Name</label>

                                <input
                                    type="text"
                                    placeholder="Enter class name"
                                    value={classname}
                                    onChange={event =>
                                        setClassname(event.target.value)
                                    }
                                    required
                                />

                                <small>
                                    Enter the name of the school class.
                                </small>
                            </div>

                            <div className="catmodernfield">
                                <label>Class Teacher</label>

                                <select
                                    value={classteacher}
                                    onChange={event =>
                                        setClassteacher(event.target.value)
                                    }
                                    required
                                    disabled={teacherLoading}
                                >
                                    <option value="">
                                        {teacherLoading
                                            ? 'Loading teachers...'
                                            : 'Select a class teacher'}
                                    </option>

                                    {availableTeachers.map(teacher => (
                                        <option
                                            key={teacher.id}
                                            value={teacher.name}
                                        >
                                            {teacher.name}
                                            {teacher.subject
                                                ? ` — ${teacher.subject}`
                                                : ''}
                                        </option>
                                    ))}

                                    {editId !== null &&
                                        classteacher &&
                                        !availableTeachers.some(
                                            teacher =>
                                                teacher.name === classteacher
                                        ) && (
                                            <option value={classteacher}>
                                                {classteacher} (Existing assignment)
                                            </option>
                                        )}
                                </select>

                                <small>
                                    Only approved teachers can be assigned.
                                </small>
                            </div>

                        </div>

                        {!teacherLoading &&
                            availableTeachers.length === 0 && (
                                <p className="catmodernnotice">
                                    No approved teachers are available.
                                    Approve teacher registrations before
                                    assigning classes.
                                </p>
                            )}

                        <div className="catmodernformactions">
                            <button
                                type="submit"
                                className="catmodernprimarybutton"
                                disabled={
                                    loading ||
                                    teacherLoading ||
                                    availableTeachers.length === 0
                                }
                            >
                                {loading
                                    ? 'Saving...'
                                    : editId === null
                                        ? '+ Register Class'
                                        : 'Save Changes'}
                            </button>

                            {editId !== null && (
                                <button
                                    type="button"
                                    className="catmoderncancelbutton"
                                    onClick={clearForm}
                                >
                                    Cancel Edit
                                </button>
                            )}
                        </div>
                    </form>
                )}
            </div>

            <div className="catmodernpanel">

                <div className="catmodernpanelheading">
                    <div>
                        <span className="catmoderneyebrow">
                            SCHOOL RECORDS
                        </span>

                        <h3>Registered Classes</h3>

                        <p>
                            View, search, edit and manage your school classes.
                        </p>
                    </div>
                </div>

                <div className="catmodernsearch">
                    <span>🔍</span>

                    <input
                        type="search"
                        placeholder="Search by class name or teacher..."
                        value={search}
                        onChange={event => setSearch(event.target.value)}
                    />
                </div>

                {filteredClasses.length > 0 ? (
                    <div className="catmodernclassgrid">

                        {filteredClasses.map(schoolclass => (
                            <div
                                className="catmodernclasscard"
                                key={schoolclass.id}
                            >
                                <div className="catmodernclasscardtop">
                                    <span className="catmodernclassicon">
                                        🏫
                                    </span>

                                    <span className="catmodernclassbadge">
                                        Registered
                                    </span>
                                </div>

                                <h3>{schoolclass.name}</h3>

                                <div className="catmodernteacherinfo">
                                    <span>👩‍🏫</span>

                                    <div>
                                        <small>Class Teacher</small>
                                        <strong>
                                            {schoolclass.teacher}
                                        </strong>
                                    </div>
                                </div>

                                <div className="catmodernclassactions">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleEdit(schoolclass)
                                        }
                                        className="catmoderneditbutton"
                                    >
                                        Edit Class
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleDelete(schoolclass.id)
                                        }
                                        className="catmoderndeletebutton"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        ))}

                    </div>
                ) : (
                    <div className="catmodernempty">
                        <span>📚</span>

                        <h3>No Classes Found</h3>

                        <p>
                            {search
                                ? 'Try another search term.'
                                : 'Register your first class using the form above.'}
                        </p>
                    </div>
                )}

            </div>

        </section>
    );
}

export default Classes;
