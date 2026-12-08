
const db = require('./config/db');

async function testConnection() {
    try {
        const [result] = await db.execute('SELECT 1 AS test');

        console.log('Database connection successful!');
        console.log(result);

    } catch (error) {
        console.log('Database connection failed:');
        console.log(error.message);

    } finally {
        await db.end();
    }
}

testConnection();
