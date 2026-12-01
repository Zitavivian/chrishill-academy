
import { useState } from 'react';

function Classes() {

    const [classname, setClassname] = useState('');
    const [classteacher, setClassteacher] = useState('');

    const [classes, setClasses] = useState([]);

    const [editId, setEditId] = useState(null);

    const [search, setSearch] = useState('');

    function handleSubmit(event) {
        event.preventDefault();

        if (editId === null) {

            const newClass = {
                id: Date.now(),
                name: classname,
                teacher: classteacher
            };

            setClasses([...classes, newClass]);

        } else {

            const updatedClasses = classes.map((schoolclass) => {
                if (schoolclass.id === editId) {
                    return {
                        ...schoolclass,
                        name: classname,
                        teacher: classteacher
                    };
                }

                return schoolclass;
            });

            setClasses(updatedClasses);
            setEditId(null);
        }

        setClassname('');
        setClassteacher('');
    }

    function handleEdit(schoolclass) {
        setClassname(schoolclass.name);
        setClassteacher(schoolclass.teacher);
        setEditId(schoolclass.id);
    }

    function handleDelete(id) {
        const remainingClasses = classes.filter((schoolclass) => {
            return schoolclass.id !== id;
        });

        setClasses(remainingClasses);
    }

    const filteredClasses = classes.filter((schoolclass) => {
        return (
            schoolclass.name.toLowerCase().includes(search.toLowerCase()) ||
            schoolclass.teacher.toLowerCase().includes(search.toLowerCase())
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
