
import { useState, useEffect } from 'react';
import API_BASE_URL from '../api';

function Classes() {

    const API_URL = `${API_BASE_URL}/api/classes`;

    const [classname, setClassname] = useState('');
    const [classteacher, setClassteacher] = useState('');

    const [classes, setClasses] = useState([]);

    const [editId, setEditId] = useState(null);
    const [search, setSearch] = useState('');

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

    // GET: Retrieve classes from MySQL
    useEffect(() => {

        async function fetchClasses() {
            try {
                const response = await fetch(API_URL, {
                    headers: getHeaders()
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || 'Could not retrieve classes');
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

    // POST and PUT: Add or update a class
    async function handleSubmit(event) {
        event.preventDefault();

        const classData = {
            name: classname,
            teacher: classteacher
        };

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
                throw new Error(data.message || 'Unable to save class');
            }

            if (editId === null) {

                setClasses([...classes, data.schoolclass]);
                alert('Class registered successfully!');

            } else {

                setClasses(
                    classes.map((schoolclass) =>
                        schoolclass.id === editId
                            ? data.schoolclass
                            : schoolclass
                    )
                );

                alert('Class updated successfully!');
                setEditId(null);
            }

            setClassname('');
            setClassteacher('');

        } catch (error) {
            console.error('Error saving class:', error);
            alert(error.message);
        }
    }

    // Load class details into the form
    function handleEdit(schoolclass) {
        setClassname(schoolclass.name);
        setClassteacher(schoolclass.teacher);
        setEditId(schoolclass.id);
    }

    // DELETE: Remove a class from MySQL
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
                throw new Error(data.message || 'Unable to delete class');
            }

            setClasses(
                classes.filter((schoolclass) => schoolclass.id !== id)
            );

            alert('Class deleted successfully!');

        } catch (error) {
            console.error('Error deleting class:', error);
            alert(error.message);
        }
    }

    // SEARCH: Filter classes
    const filteredClasses = classes.filter((schoolclass) => {

        return (
            (schoolclass.name || '').toLowerCase().includes(search.toLowerCase()) ||
            (schoolclass.teacher || '').toLowerCase().includes(search.toLowerCase())
        );

    });

    return (
        <section className="cat4">

            <h2>Class Registration</h2>

            <form onSubmit={handleSubmit}>

                <label>Class Name</label>

                <input
                    type="text"
                    placeholder="Enter class name"
                    value={classname}
                    onChange={(event) => setClassname(event.target.value)}
                    required
                />

                <label>Class Teacher</label>

                <input
                    type="text"
                    placeholder="Enter class teacher"
                    value={classteacher}
                    onChange={(event) => setClassteacher(event.target.value)}
                    required
                />

                <button type="submit">
                    {editId === null ? 'Add Class' : 'Update Class'}
                </button>

            </form>

            <h2>Registered Classes</h2>

            <input
                type="text"
                placeholder="Search by class or teacher"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
            />

            <div className="catclass">

                {filteredClasses.map((schoolclass) => (
                    <div className="catclass1" key={schoolclass.id}>

                        <p>Class Name: {schoolclass.name}</p>

                        <p>Class Teacher: {schoolclass.teacher}</p>

                        <button onClick={() => handleEdit(schoolclass)}>
                            Edit
                        </button>

                        <button onClick={() => handleDelete(schoolclass.id)}>
                            Delete
                        </button>

                    </div>
                ))}

                {filteredClasses.length === 0 && (
                    <p>No classes found.</p>
                )}

            </div>

        </section>
    );
}

export default Classes;
