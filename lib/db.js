import mysql from "mysql2/promise";

let connection;

const connectToDatabase = async (error) => {
  if (!connection) {
    connectToDatabase = await mysql.createConnection({
      host: process.env.DB_host,
      user: process.env.DB_user,
      password: process.env.DB_password,
      database: process.env.DB_name,
    });
  }
  console.log("Mysql connected sucessfully");
  if (error) {
    console.log("DB error", error);
  }
  return connection;
};

export default connectToDatabase;
