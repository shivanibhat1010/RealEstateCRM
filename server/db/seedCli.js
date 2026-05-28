/**
 * Optional: run from server folder — npm run seed:demo
 * Re-runs DB bootstrap (modules, demo fields/records when empty, admin user logic).
 * Uses project-root .env (two levels up from server/db).
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const connectDB = require('./config');

const DATABASE_URL = process.env.DB_URL || 'mongodb://127.0.0.1:27017';
const DATABASE = process.env.DB || 'Prolink';

connectDB(DATABASE_URL, DATABASE)
    .then(() => {
        console.log('seed:demo finished');
        process.exit(0);
    })
    .catch((err) => {
        console.error(err);
        process.exit(1);
    });
