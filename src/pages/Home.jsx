
import { Link } from 'react-router-dom';

function Home() {
    const dashboardItems = [
        {
            title: 'Students',
            description: 'Register new students, view student records and manage student information.',
            link: '/students',
            linkText: 'Manage Students',
            icon: '🎓'
        },
        {
            title: 'Teachers',
            description: 'Manage teacher records and access staff information.',
            link: '/teachers',
            linkText: 'Manage Teachers',
            icon: '👩‍🏫'
        },
        {
            title: 'Classes',
            description: 'Organise school classes and manage class information.',
            link: '/classes',
            linkText: 'Manage Classes',
            icon: '🏫'
        },
        {
            title: 'Results',
            description: 'Record examination scores, calculate grades and monitor student performance.',
            link: '/results',
            linkText: 'Manage Results',
            icon: '📊'
        },
        {
            title: 'Attendance',
            description: 'Record and monitor student attendance.',
            link: '/attendance',
            linkText: 'Manage Attendance',
            icon: '📋'
        },
        {
            title: 'Fees and Payments',
            description: 'Manage school fees, record payments and monitor outstanding balances.',
            link: '/fees',
            linkText: 'Manage Fees',
            icon: '💳'
        },
        {
            title: 'Timetable',
            description: 'Organise class timetables, subjects and lesson schedules.',
            link: '/timetable',
            linkText: 'Manage Timetable',
            icon: '🗓️'
        }
    ];

    return (
        <section className="cat1 catadminhome">

            <div className="catadminwelcome">
                <p className="catadminwelcomeeyebrow">
                    CHRISHILL ACADEMY
                </p>

                <h2>Welcome to Your Admin Dashboard</h2>

                <p>
                    Manage your school's daily activities, academic records,
                    staff information and student services from one place.
                </p>
            </div>

            <div className="catadminsectionheading">
                <h2>Dashboard Overview</h2>
                <p>
                    Select a section below to manage your school's activities.
                </p>
            </div>

            <div className="catadmindashboardgrid">
                {dashboardItems.map((item) => (
                    <div className="catadmincard" key={item.title}>

                        <div className="catadmincardicon">
                            {item.icon}
                        </div>

                        <h3>{item.title}</h3>

                        <p>{item.description}</p>

                        <Link
                            to={item.link}
                            className="catadmincardlink"
                        >
                            {item.linkText} →
                        </Link>

                    </div>
                ))}
            </div>

        </section>
    );
}

export default Home;
