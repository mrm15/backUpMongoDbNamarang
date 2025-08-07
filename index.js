import dotenv from 'dotenv';
import cron from 'node-cron';
import {promisify} from 'util';
import {exec} from 'child_process';
import fs from 'fs/promises';
import path from 'path';

// Load environment variables
dotenv.config();

// Convert exec to return a Promise
const execAsync = promisify(exec);

// Fetch environment variables
const mongoUri = process.env.MONGO_URI;
const backupDir = process.env.BACKUP_DIR;
const logFile = path.join(backupDir, 'backup_errors.log');

// Ensure the backup directory exists
async function ensureBackupDir() {
  try {
    await fs.mkdir(backupDir, {recursive: true});
  } catch (err) {
    console.error('Failed to create backup directory:', err);
    await logError(`Failed to create backup directory: ${err.message}`);
  }
}

// Function to log errors to a file
async function logError(errorMessage) {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] ${errorMessage}\n`;
  try {
    await fs.appendFile(logFile, logMessage);
  } catch (err) {
    console.error('Failed to write to log file:', err);
  }
}

// Function to perform MongoDB backup using mongodump
async function backupDatabase() {
  const backupFile = path.join(backupDir, `ticket_backup_${new Date().toISOString().slice(0, 15)}.dump`);
  const command = `mongodump --uri="${mongoUri}" --archive="${backupFile}" --db=ticket --verbose --excludeCollection=logs`;

  console.log(`Running command!!!!`);

  try {
    const {stdout, stderr} = await execAsync(command);
    if (stderr) {
      console.error(`ERROR Backup warning: ${stderr}`);
      await logError(stderr);
    }
    console.log(`Backup completed successfully: ${stdout}`);
  } catch (err) {
    console.log(`ERROR Backup failed: ${err.message}`);
    await logError(err.message);
  } finally {
    console.log(" Here Is finally In backupDatabase")
  }
}

async function startBackupService() {

  const currentTime = new Date()
  const DateTime = currentTime.toLocaleString("fa-ir")
  console.log("DateTime" + DateTime)
  console.log('Starting MongoDB backup service...');
  await ensureBackupDir();
  await backupDatabase(); // Run once on startup

  // Schedule the backup to run at 2 AM daily
  cron.schedule('0 2 * * *', async () => {
    console.log('Starting CRON JOB  MongoDB backup...');
    await backupDatabase();
  }, {
    scheduled: true,
    timezone: 'Asia/Tehran',
  });

  console.log('MongoDB backup service is running...');
}

startBackupService().then(r => {
  console.log("start Running process!")
});
