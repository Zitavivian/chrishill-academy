
import { useEffect, useState } from 'react';
import API_BASE_URL from '../api';

const API_URL = `${API_BASE_URL}/api`;

const SCHOOL_CLASSES = [
  'JSS 1', 'JSS 2', 'JSS 3',
  'SS 1', 'SS 2', 'SS 3'
];

function Fees() {
  const [students, setStudents] = useState([]);
  const [feeStructure, setFeeStructure] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [payments, setPayments] = useState([]);

  const [studentName, setStudentName] = useState('');
  const [studentClass, setStudentClass] = useState('');
  const [selectedFees, setSelectedFees] = useState([]);

  const [selectedAccount, setSelectedAccount] = useState('');
  const [amountPaid, setAmountPaid] = useState('');

  const [editingAccount, setEditingAccount] = useState(null);
  const [editAmount, setEditAmount] = useState('');

  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  function formatMoney(amount) {
    return Number(amount).toLocaleString('en-NG', {
      style: 'currency',
      currency: 'NGN'
    });
  }

  // USE THE SAME LOGIN TOKEN AS THE OTHER PAGES
  function getAuthHeaders(extraHeaders = {}) {
    const token = sessionStorage.getItem('token');

    if (!token) {
      throw new Error('Please log in again. Your login token was not found.');
    }

    return {
      ...extraHeaders,
      Authorization: `Bearer ${token}`
    };
  }

  // GET STUDENTS
  async function fetchStudents() {
    const response = await fetch(`${API_URL}/students`, {
      headers: getAuthHeaders()
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Unable to retrieve students');
    }

    setStudents(data.students || []);
    return data.students || [];
  }

  // GET FEE STRUCTURE
  async function fetchFeeStructure() {
    const response = await fetch(`${API_URL}/fee-structure`, {
      headers: getAuthHeaders()
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Unable to retrieve fee structure');
    }

    setFeeStructure(data.feeStructure || []);
  }

  // GET FEE ACCOUNTS
  async function fetchAccounts() {
    const response = await fetch(`${API_URL}/fee-accounts`, {
      headers: getAuthHeaders()
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Unable to retrieve fee accounts');
    }

    setAccounts(data.accounts || []);
  }

  async function loadData() {
    setLoading(true);

    try {
      await Promise.all([
        fetchStudents(),
        fetchFeeStructure(),
        fetchAccounts()
      ]);
    } catch (error) {
      console.error(error.message);
      alert(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const availableFees = feeStructure.filter(
    fee => fee.studentclass === studentClass
  );

  const totalSelected = availableFees
    .filter(fee => selectedFees.includes(Number(fee.id)))
    .reduce((total, fee) => total + Number(fee.amount), 0);

  function handleFeeSelection(feeId) {
    const id = Number(feeId);

    setSelectedFees(current =>
      current.includes(id)
        ? current.filter(item => item !== id)
        : [...current, id]
    );
  }

  // REGISTER STUDENT AND CREATE FEE ACCOUNTS
  async function handleCreateAccounts(e) {
    e.preventDefault();

    const cleanName = studentName.trim();

    if (!cleanName || !studentClass) {
      alert('Please enter the student name and select a class.');
      return;
    }

    if (selectedFees.length === 0) {
      alert('Please select at least one fee.');
      return;
    }

    setSaving(true);

    try {
      const latestStudents = await fetchStudents();

      const existingStudent = latestStudents.find(student =>
        student.name.trim().toLowerCase() === cleanName.toLowerCase() &&
        student.studentclass === studentClass
      );

      let studentId;

      if (existingStudent) {
        studentId = existingStudent.id;
      } else {
        const registerResponse = await fetch(`${API_URL}/students`, {
          method: 'POST',
          headers: getAuthHeaders({
            'Content-Type': 'application/json'
          }),
          body: JSON.stringify({
            name: cleanName,
            studentclass: studentClass
          })
        });

        const registerData = await registerResponse.json();

        if (!registerResponse.ok) {
          throw new Error(
            registerData.message || 'Unable to register student'
          );
        }

        studentId = registerData.student.id;
      }

      const response = await fetch(`${API_URL}/fee-accounts`, {
        method: 'POST',
        headers: getAuthHeaders({
          'Content-Type': 'application/json'
        }),
        body: JSON.stringify({
          studentId: Number(studentId),
          feeStructureIds: selectedFees
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to create fee accounts');
      }

      alert(
        `Student: ${cleanName}\n` +
        `Class: ${studentClass}\n\n` +
        `${data.message}`
      );

      setStudentName('');
      setStudentClass('');
      setSelectedFees([]);

      await Promise.all([
        fetchStudents(),
        fetchAccounts()
      ]);

    } catch (error) {
      console.error(error.message);
      alert(error.message);
    } finally {
      setSaving(false);
    }
  }

  // GET PAYMENT HISTORY
  async function fetchPaymentHistory(accountId) {
    try {
      const response = await fetch(
        `${API_URL}/fee-accounts/${accountId}/payments`,
        {
          headers: getAuthHeaders()
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to retrieve payment history'
        );
      }

      setPayments(data.payments || []);
      setSelectedAccount(String(accountId));

    } catch (error) {
      console.error(error.message);
      alert(error.message);
    }
  }

  // RECORD PAYMENT
  async function handlePayment(e) {
    e.preventDefault();

    const account = accounts.find(
      item => String(item.id) === String(selectedAccount)
    );

    if (!account) {
      alert('Please select a fee to pay.');
      return;
    }

    const payment = Number(amountPaid);
    const balance = Number(account.balance);

    if (amountPaid === '' || !Number.isFinite(payment) || payment <= 0) {
      alert('Please enter a valid payment amount.');
      return;
    }

    if (payment > balance) {
      alert('Payment cannot be greater than the outstanding balance.');
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(
        `${API_URL}/fee-accounts/${selectedAccount}/payments`,
        {
          method: 'POST',
          headers: getAuthHeaders({
            'Content-Type': 'application/json'
          }),
          body: JSON.stringify({ amountPaid: payment })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to record payment');
      }

      alert('Payment recorded successfully!');

      setAmountPaid('');

      await fetchAccounts();
      await fetchPaymentHistory(selectedAccount);

    } catch (error) {
      console.error(error.message);
      alert(error.message);
    } finally {
      setSaving(false);
    }
  }

  // EDIT FEE
  function handleEditClick(account) {
    setEditingAccount(account.id);
    setEditAmount(String(account.amount_due));
  }

  async function handleUpdateFee(accountId) {
    const amount = Number(editAmount);

    if (editAmount === '' || !Number.isFinite(amount) || amount < 0) {
      alert('Please enter a valid fee amount.');
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(
        `${API_URL}/fee-accounts/${accountId}`,
        {
          method: 'PUT',
          headers: getAuthHeaders({
            'Content-Type': 'application/json'
          }),
          body: JSON.stringify({ amountDue: amount })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update fee');
      }

      alert('Fee amount updated successfully!');

      setEditingAccount(null);
      setEditAmount('');

      await fetchAccounts();

    } catch (error) {
      console.error(error.message);
      alert(error.message);
    } finally {
      setSaving(false);
    }
  }

  // DELETE ONE FEE ITEM
  async function handleDeleteFee(accountId) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this fee item?'
    );

    if (!confirmed) return;

    setSaving(true);

    try {
      const response = await fetch(
        `${API_URL}/fee-accounts/${accountId}`,
        {
          method: 'DELETE',
          headers: getAuthHeaders()
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete fee');
      }

      alert(data.message);

      if (String(selectedAccount) === String(accountId)) {
        setSelectedAccount('');
        setPayments([]);
      }

      await fetchAccounts();

    } catch (error) {
      console.error(error.message);
      alert(error.message);
    } finally {
      setSaving(false);
    }
  }

  // DELETE ONE PAYMENT
  async function handleDeletePayment(paymentId) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this payment record?'
    );

    if (!confirmed) return;

    setSaving(true);

    try {
      const response = await fetch(
        `${API_URL}/fee-accounts/${selectedAccount}/payments/${paymentId}`,
        {
          method: 'DELETE',
          headers: getAuthHeaders()
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete payment');
      }

      alert(data.message);

      await fetchAccounts();
      await fetchPaymentHistory(selectedAccount);

    } catch (error) {
      console.error(error.message);
      alert(error.message);
    } finally {
      setSaving(false);
    }
  }

  // DELETE ALL FEE RECORDS FOR ONE STUDENT
  async function handleDeleteEntireStudentFeeRecord(student) {
    const confirmed = window.confirm(
      `WARNING: You are about to delete ALL fee records for ${student.studentname} (${student.studentclass}).\n\n` +
      'This includes every fee item and all payment history belonging to this student.\n\n' +
      'The student will NOT be deleted from the Students section.\n\n' +
      'Other students will NOT be affected.\n\n' +
      'Do you want to continue?'
    );

    if (!confirmed) return;

    setSaving(true);

    try {
      const response = await fetch(
        `${API_URL}/student-fee-records/${student.studentId}`,
        {
          method: 'DELETE',
          headers: getAuthHeaders()
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to delete the student fee records'
        );
      }

      const selectedAccountBelongsToStudent = accounts.some(
        account =>
          Number(account.id) === Number(selectedAccount) &&
          Number(account.student_id) === Number(student.studentId)
      );

      if (selectedAccountBelongsToStudent) {
        setSelectedAccount('');
        setPayments([]);
      }

      setEditingAccount(null);
      setEditAmount('');

      alert(data.message);

      await fetchAccounts();

    } catch (error) {
      console.error(error.message);
      alert(error.message);
    } finally {
      setSaving(false);
    }
  }

  const filteredAccounts = accounts.filter(account =>
    `${account.studentname} ${account.studentclass} ${account.feedescription}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const groupedStudents = Object.values(
    filteredAccounts.reduce((groups, account) => {
      const studentId = account.student_id;

      if (!groups[studentId]) {
        groups[studentId] = {
          studentId,
          studentname: account.studentname,
          studentclass: account.studentclass,
          fees: [],
          totalDue: 0,
          totalPaid: 0,
          totalBalance: 0
        };
      }

      groups[studentId].fees.push(account);
      groups[studentId].totalDue += Number(account.amount_due);
      groups[studentId].totalPaid += Number(account.amount_paid);
      groups[studentId].totalBalance += Number(account.balance);

      return groups;
    }, {})
  );

  const totalDue = accounts.reduce(
    (total, account) => total + Number(account.amount_due),
    0
  );

  const totalPaid = accounts.reduce(
    (total, account) => total + Number(account.amount_paid),
    0
  );

  const totalBalance = totalDue - totalPaid;

  return (
    <section className="cat7 catfees">

      <h2>School Fees Management</h2>

      {loading ? (
        <p>Loading school fee information...</p>
      ) : (
        <>

          <div className="catpayment">
            <h3>Payment Overview</h3>

            <p><strong>Total Fees:</strong> {formatMoney(totalDue)}</p>
            <p><strong>Total Paid:</strong> {formatMoney(totalPaid)}</p>
            <p><strong>Outstanding Balance:</strong> {formatMoney(totalBalance)}</p>
          </div>

          <form className="catpayment" onSubmit={handleCreateAccounts}>
            <h3>Student Registration and Fee Selection</h3>

            <label>Student Name</label>

            <input
              type="text"
              placeholder="Enter student's full name"
              value={studentName}
              onChange={e => {
                setStudentName(e.target.value);
                setSelectedFees([]);
              }}
              required
            />

            <label>Select Class</label>

            <select
              value={studentClass}
              onChange={e => {
                setStudentClass(e.target.value);
                setSelectedFees([]);
              }}
              required
            >
              <option value="">Select Class</option>

              {SCHOOL_CLASSES.map(schoolClass => (
                <option key={schoolClass} value={schoolClass}>
                  {schoolClass}
                </option>
              ))}
            </select>

            {studentClass && (
              <>
                <h4>Available Fees for {studentClass}</h4>

                {availableFees.length === 0 ? (
                  <p>No approved fees found for this class.</p>
                ) : (
                  availableFees.map(fee => {
                    const existingStudent = students.find(
                      student =>
                        student.name.trim().toLowerCase() ===
                        studentName.trim().toLowerCase() &&
                        student.studentclass === studentClass
                    );

                    const alreadyExists = existingStudent &&
                      accounts.some(account =>
                        Number(account.student_id) ===
                        Number(existingStudent.id) &&
                        Number(account.fee_structure_id) === Number(fee.id)
                      );

                    return (
                      <div key={fee.id}>
                        <label>
                          <input
                            type="checkbox"
                            checked={selectedFees.includes(Number(fee.id))}
                            disabled={alreadyExists}
                            onChange={() => handleFeeSelection(fee.id)}
                          />

                          {fee.feedescription} - {formatMoney(fee.amount)}

                          {alreadyExists && <span> (Already added)</span>}
                        </label>
                      </div>
                    );
                  })
                )}

                <h3>Total Selected: {formatMoney(totalSelected)}</h3>

                <button
                  type="submit"
                  disabled={saving || !studentName.trim() || selectedFees.length === 0}
                >
                  {saving ? 'Saving...' : 'Continue and Add Fees'}
                </button>
              </>
            )}
          </form>

          <form className="catpayment" onSubmit={handlePayment}>
            <h3>Record a Payment</h3>

            <select
              value={selectedAccount}
              onChange={e => {
                setSelectedAccount(e.target.value);
                setAmountPaid('');
                setPayments([]);
              }}
              required
            >
              <option value="">Select Fee to Pay</option>

              {accounts
                .filter(account => Number(account.balance) > 0)
                .map(account => (
                  <option key={account.id} value={account.id}>
                    {account.studentname} - {account.feedescription} - Balance: {formatMoney(account.balance)}
                  </option>
                ))}
            </select>

            <input
              type="number"
              placeholder="Amount to Pay"
              value={amountPaid}
              onChange={e => setAmountPaid(e.target.value)}
              min="0.01"
              step="0.01"
              required
            />

            <button type="submit" disabled={saving || !selectedAccount}>
              {saving ? 'Processing...' : 'Record Payment'}
            </button>
          </form>

          <h3>Student Fee Accounts</h3>

          <input
            type="text"
            placeholder="Search by student, class or fee"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          {groupedStudents.length === 0 ? (
            <p>No fee accounts found.</p>
          ) : (
            groupedStudents.map(student => {
              const status =
                student.totalBalance <= 0
                  ? 'Paid'
                  : student.totalPaid > 0
                    ? 'Part Payment'
                    : 'Unpaid';

              return (
                <div className="catpayment" key={student.studentId}>
                  <h3>{student.studentname}</h3>

                  <p>
                    <strong>Class:</strong> {student.studentclass}
                  </p>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      handleDeleteEntireStudentFeeRecord(student)
                    }
                  >
                    {saving ? 'Please wait...' : 'Delete Entire Student Fee Record'}
                  </button>

                  <div style={{ overflowX: 'auto' }}>
                    <table
                      style={{
                        width: '100%',
                        borderCollapse: 'collapse',
                        minWidth: '850px'
                      }}
                    >
                      <thead>
                        <tr>
                          <th style={tableHeading}>Fee</th>
                          <th style={tableHeading}>Amount Due</th>
                          <th style={tableHeading}>Amount Paid</th>
                          <th style={tableHeading}>Balance</th>
                          <th style={tableHeading}>Actions</th>
                        </tr>
                      </thead>

                      <tbody>
                        {student.fees.map(account => (
                          <tr key={account.id}>
                            <td style={tableCell}>{account.feedescription}</td>

                            {editingAccount === account.id ? (
                              <>
                                <td style={tableCell}>
                                  <input
                                    type="number"
                                    min={Number(account.amount_paid)}
                                    step="0.01"
                                    value={editAmount}
                                    onChange={e => setEditAmount(e.target.value)}
                                  />
                                </td>

                                <td style={tableCell}>
                                  {formatMoney(account.amount_paid)}
                                </td>

                                <td style={tableCell}>
                                  {formatMoney(
                                    Number(editAmount || 0) -
                                    Number(account.amount_paid)
                                  )}
                                </td>

                                <td style={tableCell}>
                                  <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => handleUpdateFee(account.id)}
                                  >
                                    Save
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingAccount(null);
                                      setEditAmount('');
                                    }}
                                  >
                                    Cancel
                                  </button>
                                </td>
                              </>
                            ) : (
                              <>
                                <td style={tableCell}>{formatMoney(account.amount_due)}</td>
                                <td style={tableCell}>{formatMoney(account.amount_paid)}</td>
                                <td style={tableCell}>{formatMoney(account.balance)}</td>

                                <td style={tableCell}>
                                  <button
                                    type="button"
                                    onClick={() => handleEditClick(account)}
                                  >
                                    Edit
                                  </button>

                                  <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => handleDeleteFee(account.id)}
                                  >
                                    Delete
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => fetchPaymentHistory(account.id)}
                                  >
                                    View Payment History
                                  </button>
                                </td>
                              </>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <hr />

                  <h4>Student Fee Summary</h4>

                  <p><strong>Total Fees:</strong> {formatMoney(student.totalDue)}</p>
                  <p><strong>Total Paid:</strong> {formatMoney(student.totalPaid)}</p>
                  <p><strong>Outstanding Balance:</strong> {formatMoney(student.totalBalance)}</p>
                  <p><strong>Payment Status:</strong> {status}</p>
                </div>
              );
            })
          )}

          {selectedAccount && (
            <div className="catpayment">
              <h3>Payment History</h3>

              {payments.length === 0 ? (
                <p>No payments recorded for this fee yet.</p>
              ) : (
                payments.map(payment => (
                  <div key={payment.id}>
                    <p>
                      {formatMoney(payment.amount_paid)} -{' '}
                      {new Date(payment.payment_date).toLocaleString()}
                    </p>

                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleDeletePayment(payment.id)}
                    >
                      Delete Payment
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

        </>
      )}
    </section>
  );
}

const tableHeading = {
  border: '1px solid #ccc',
  padding: '12px',
  textAlign: 'left',
  backgroundColor: '#eeeeee',
  color: '#222'
};

const tableCell = {
  border: '1px solid #ccc',
  padding: '12px',
  textAlign: 'left',
  verticalAlign: 'middle'
};

export default Fees;
