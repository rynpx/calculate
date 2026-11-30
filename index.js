require('dotenv').config();

const pool = require('./db');

async function getVehicles() {
    try {
        const res = await pool.query('SELECT * FROM vehicles');
        console.log(res.rows);
    }
    catch (err) {
        console.error('Error db', err.stack);
    } 
    finally {
        await pool.end();
}
}


getVehicles()