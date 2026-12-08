
import { useState, useEffect } from 'react';

function Teachers() {

    const API_URL = 'http://localhost:5000/api/teachers';

    const [teachername, setTeachername] = useState('');
    const [subject, setSubject] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');

    const [teachers, setTeachers] = useState([]);

    const [editId, setEditId] = useState(null);
    const [search, setSearch] = useState('');

    // GET: Retrieve teachers from MySQL
    useEffect(() => {

        async function fetchTeachers() {
            try {
                const response = await fetch(API_URL);
                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || 'Could not retrieve teachers');
                }

                setTeachers(
                    Array.isArray(data.teachers) ? data.teachers : []
                );

            } catch (error) {
                console.error('Error retrieving teachers:', error);
                alert('Could not load teachers. Check that your backend is running.');
            }
        }

        fetchTeachers();

    }, []);

    // POST and PUT: Register or update teacher
    async function handleSubmit(event) {
        event.preventDefault();

        const teacherData = {
            name: teachername,
            subject: subject,
            email: email,
            phone: phone
        };

        try {

            const url = editId === null
                ? API_URL
                : `${API_URL}/${editId}`;

            const response = await fetch(url, {
                method: editId === null ? 'POST' : 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(teacherData)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to save teacher');
            }

            if (editId === null) {
                setTeachers([...teachers, data.teacher]);
                alert('Teacher registered successfully!');
            } else {
                setTeachers(
                    teachers.map((teacher) =>
                        teacher.id === editId ? data.teacher : teacher
                    )
                );

                alert('Teacher updated successfully!');
                setEditId(null);
            }

            setTeachername('');
            setSubject('');
            setEmail('');
            setPhone('');

        } catch (error) {
            console.error('Error saving teacher:', error);
            alert(error.message);
        }
    }

    // Load teacher details into the form
    function handleEdit(teacher) {
        setTeachername(teacher.name);
        setSubject(teacher.subject);
        setEmail(teacher.email);
        setPhone(teacher.phone || '');
        setEditId(teacher.id);
    }

    // DELETE: Remove teacher from MySQL
    async function handleDelete(id) {

        if (!window.confirm('Are you sure you want to delete this teacher?')) {
            return;
        }

        try {
            const response = await fetch(`${API_URL}/${id}`, {
                method: 'DELETE'
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to delete teacher');
            }

            setTeachers(
                teachers.filter((teacher) => teacher.id !== id)
            );

            alert('Teacher deleted successfully!');

        } catch (error) {
            console.error('Error deleting teacher:', error);
            alert(error.message);
        }
    }

    // SEARCH: Filter teachers
    const filteredTeachers = teachers.filter((teacher) => {

        return (
            teacher.name.toLowerCase().includes(search.toLowerCase()) ||
            teacher.subject.toLowerCase().includes(search.toLowerCase()) ||
            teacher.email.toLowerCase().includes(search.toLowerCase())
        );

    });

    return (
        <section className="cat3">

            <h2>Teacher Registration</h2>

            <form onSubmit={handleSubmit}>

                <label>Teacher Name</label>

                <input
                    type="text"
                    placeholder="Enter teacher name"
                    value={teachername}
                    onChange={(event) => setTeachername(event.target.value)}
                    required
                />

                <label>Subject</label>

                <input
                    type="text"
                    placeholder="Enter subject taught"
                    value={subject}
                    onChange={(event) => setSubject(event.target.value)}
                    required
                />

                <label>Email Address</label>

                <input
                    type="email"
                    placeholder="Enter teacher email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                />

                <label>Phone Number</label>

                <input
                    type="tel"
                    placeholder="Enter phone number"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                />

                <button type="submit">
                    {editId === null ? 'Register Teacher' : 'Update Teacher'}
                </button>

            </form>

            <h2>Registered Teachers</h2>

            <input
                type="text"
                placeholder="Search by teacher name, subject or email"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
            />

            <div className="catteacher">

                {filteredTeachers.map((teacher) => (
                    <div className="catteacher1" key={teacher.id}>

                        <p>Teacher Name: {teacher.name}</p>

                        <p>Subject: {teacher.subject}</p>

                        <p>Email: {teacher.email}</p>

                        <p>Phone: {teacher.phone || 'Not provided'}</p>

                        <button onClick={() => handleEdit(teacher)}>
                            Edit
                        </button>

                        <button onClick={() => handleDelete(teacher.id)}>
                            Delete
                        </button>

                    </div>
                ))}

                {filteredTeachers.length === 0 && (
                    <p>No teachers found.</p>
                )}

            </div>

        </section>
    );
}

export default Teachers;
