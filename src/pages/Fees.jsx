
import { useState } from 'react';

function Fees() {
  const [studentname, setStudentname] = useState('');
  const [studentclass, setStudentclass] = useState('');
  const [feedescription, setFeedescription] = useState('');
  const [totalamount, setTotalamount] = useState('');
  const [amountpaid, setAmountpaid] = useState('');

  const [payments, setPayments] = useState([]);
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState('');

  function handleSubmit(e) {
    e.preventDefault();

    if (Number(amountpaid) > Number(totalamount)) {
      alert('Amount paid cannot be greater than total amount due.');
      return;
    }

    if (editId !== null) {
      const updatedPayments = payments.map((payment) =>
        payment.id === editId
          ? {
              ...payment,
              studentname,
              studentclass,
              feedescription,
              totalamount: Number(totalamount),
              amountpaid: Number(amountpaid)
            }
          : payment
      );

      setPayments(updatedPayments);
      setEditId(null);
    } else {
      const newPayment = {
        id: Date.now(),
        studentname,
        studentclass,
        feedescription,
        totalamount: Number(totalamount),
        amountpaid: Number(amountpaid)
      };

      setPayments([...payments, newPayment]);
    }

    setStudentname('');
    setStudentclass('');
    setFeedescription('');
    setTotalamount('');
    setAmountpaid('');
  }

  function handleEdit(payment) {
    setStudentname(payment.studentname);
    setStudentclass(payment.studentclass);
    setFeedescription(payment.feedescription);
    setTotalamount(String(payment.totalamount));
    setAmountpaid(String(payment.amountpaid));
    setEditId(payment.id);
  }

  function handleDelete(id) {
    setPayments(payments.filter((payment) => payment.id !== id));

    if (editId === id) {
      setEditId(null);
      setStudentname('');
      setStudentclass('');
      setFeedescription('');
      setTotalamount('');
      setAmountpaid('');
    }
  }

  const filteredPayments = payments.filter((payment) =>
    payment.studentname.toLowerCase().includes(search.toLowerCase()) ||
    payment.studentclass.toLowerCase().includes(search.toLowerCase()) ||
    payment.feedescription.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <section className="cat7">
      <h2>School Fees Management</h2>

      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Student Name"
          value={studentname}
          onChange={(e) => setStudentname(e.target.value)}
          required
        />

        <input
          type="text"
          placeholder="Student Class"
          value={studentclass}
          onChange={(e) => setStudentclass(e.target.value)}
          required
        />

        <input
          type="text"
          placeholder="Fee Description"
          value={feedescription}
          onChange={(e) => setFeedescription(e.target.value)}
          required
        />

        <input
          type="number"
          placeholder="Total Amount Due"
          value={totalamount}
          onChange={(e) => setTotalamount(e.target.value)}
          min="0"
          required
        />

        <input
          type="number"
          placeholder="Amount Paid"
          value={amountpaid}
          onChange={(e) => setAmountpaid(e.target.value)}
          min="0"
          required
        />

        <button type="submit">
          {editId !== null ? 'Update Payment' : 'Record Payment'}
        </button>
      </form>

      <h3>Payment Records</h3>

      <input
        type="text"
        placeholder="Search by student, class or fee"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {filteredPayments.map((payment) => {
        const balance = payment.totalamount - payment.amountpaid;

        const paymentstatus =
          balance === 0 ? 'Paid' :
          payment.amountpaid === 0 ? 'Unpaid' : 'Part Payment';

        return (
          <div className="catpayment" key={payment.id}>
            <p>Student: {payment.studentname}</p>
            <p>Class: {payment.studentclass}</p>
            <p>Fee: {payment.feedescription}</p>
            <p>Total Amount: ₦{payment.totalamount}</p>
            <p>Amount Paid: ₦{payment.amountpaid}</p>
            <p>Outstanding Balance: ₦{balance}</p>
            <p>Payment Status: {paymentstatus}</p>

            <button onClick={() => handleEdit(payment)}>
              Edit
            </button>

            <button onClick={() => handleDelete(payment.id)}>
              Delete
            </button>
          </div>
        );
      })}
    </section>
  );
}

export default Fees;
