
import { useState } from 'react';

function Results() {

  const [studentname, setStudentname] = useState('');
  const [studentclass, setStudentclass] = useState('');
  const [subject, setSubject] = useState('');
  const [testscore, setTestscore] = useState('');
  const [examscore, setExamscore] = useState('');

  const [results, setResults] = useState([]);

  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState('');

  function handleSubmit(event) {
    event.preventDefault();

    const newResult = {
      id: editId === null ? Date.now() : editId,
      name: studentname,
      studentclass: studentclass,
      subject: subject,
      test: Number(testscore),
      exam: Number(examscore),
      total: Number(testscore) + Number(examscore)
    };

    if (editId === null) {
      setResults([...results, newResult]);
    } else {
      const updatedResults = results.map((result) => {
        if (result.id === editId) {
          return newResult;
        }

        return result;
      });

      setResults(updatedResults);
      setEditId(null);
    }

    setStudentname('');
    setStudentclass('');
    setSubject('');
    setTestscore('');
    setExamscore('');
  }

  function handleEdit(result) {
    setStudentname(result.name);
    setStudentclass(result.studentclass);
    setSubject(result.subject);
    setTestscore(String(result.test));
    setExamscore(String(result.exam));
    setEditId(result.id);
  }

  function handleDelete(id) {
    const remainingResults = results.filter((result) => {
      return result.id !== id;
    });

    setResults(remainingResults);
  }

  const filteredResults = results.filter((result) => {
    return (
      result.name.toLowerCase().includes(search.toLowerCase()) ||
      result.studentclass.toLowerCase().includes(search.toLowerCase()) ||
      result.subject.toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <section className="cat5">

      <h2>Student Results</h2>

      <form onSubmit={handleSubmit}>

        <label>Student Name</label>
        <input
          type="text"
          placeholder="Enter student name"
          value={studentname}
          onChange={(event) => setStudentname(event.target.value)}
          required
        />

        <label>Class</label>
        <input
          type="text"
          placeholder="Enter student class"
          value={studentclass}
          onChange={(event) => setStudentclass(event.target.value)}
          required
        />

        <label>Subject</label>
        <input
          type="text"
          placeholder="Enter subject"
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
          required
        />

        <label>Test Score (30)</label>
        <input
          type="number"
          min="0"
          max="30"
          placeholder="Enter test score"
          value={testscore}
          onChange={(event) => setTestscore(event.target.value)}
          required
        />

        <label>Examination Score (70)</label>
        <input
          type="number"
          min="0"
          max="70"
          placeholder="Enter examination score"
          value={examscore}
          onChange={(event) => setExamscore(event.target.value)}
          required
        />

        <button type="submit">
          {editId === null ? 'Save Result' : 'Update Result'}
        </button>

      </form>

      <h2>Recorded Results</h2>

      <input
        type="text"
        placeholder="Search by student, class or subject"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />

      <div className="catresult">

        {filteredResults.map((result) => (
          <div className="catresult1" key={result.id}>

            <p>Student: {result.name}</p>
            <p>Class: {result.studentclass}</p>
            <p>Subject: {result.subject}</p>
            <p>Test Score: {result.test}</p>
            <p>Examination Score: {result.exam}</p>
            <p>Total Score: {result.total}/100</p>

            <button type="button" onClick={() => handleEdit(result)}>
              Edit
            </button>

            <button type="button" onClick={() => handleDelete(result.id)}>
              Delete
            </button>

          </div>
        ))}

        {filteredResults.length === 0 && (
          <p>No results found.</p>
        )}

      </div>

    </section>
  );
}

export default Results;
