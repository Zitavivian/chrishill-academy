
function Cathead(props) {
  return (
    <header className="cathead">
      <img src="/images/mainschoollogo.png" alt="CHRISHILL ACADEMY Logo" />

      <h1>CHRISHILL ACADEMY</h1>

      <div className="cathead1">
        <h1>{props.schoolname}</h1>
        <p>{props.description}</p>
      </div>
    </header>
  );
}

export default Cathead;
