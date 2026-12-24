const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is not set in server/.env');
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 12000,
    maxPoolSize: 10,
  });
  
  

  console.log(
    `[MongoDB] Connected: ${conn.connection.host} (db: ${conn.connection.name})`
  );
  return conn;
};

module.exports = connectDB;
