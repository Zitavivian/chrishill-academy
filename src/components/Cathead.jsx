
function Cathead(props) {
  return (
    <header className="cathead">
      <img src="/images/mainschoollogo.png" alt="CHRISHILL ACADEMY Logo" />

      <h2>CHRISHILL ACADEMY</h2>

      <div className="cathead1">
        <h1>{props.schoolname}</h1>
        <p>{props.description}</p>
      </div>
    </header>
  );
}

export default Cathead;
