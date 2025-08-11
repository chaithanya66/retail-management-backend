import express, { Router } from "express";
import bcrypt from "bcrypt";
// import connectToDatabase from "../lib/db.js";
import mysql from "mysql2/promise";
import jwt from "jsonwebtoken";
// import { use } from "react";

const router = express.Router();

let connection;

const connectToDatabase = async (error) => {
  if (!connection) {
    connection = await mysql.createConnection({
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

const connectthedatabase = async (error) => {
  if (!isconnected) {
    isconnected = await mysql.createConnection({
      host: "localhost",
      user: "root",
      password: "",
      database: "shop_users",
    });
    console.log("sql connected");
  } else {
    console.log(error);
  }
  return isconnected;
};
const authhcode = "2006-09-09-authers-id"; // secret key

router.post("/register", async (req, res) => {
  let { username, email, password } = req.body;
  console.log(username, email, password);

  try {
    let db = await connectToDatabase();

    let [rows] = await db.query("SELECT * FROM registration WHERE email=?", [
      email,
    ]);
    console.log("Existing users with email:", rows);

    if (rows.length > 0) {
      return res.status(409).json({ message: "User already exists" });
    }

    const hashPassword = await bcrypt.hash(password, 10);

    const userid = jwt.sign({ email, username }, authhcode);
    console.log("Generated token:", userid);

    await db.query(
      "INSERT INTO registration (username, email,userid, password) VALUES (?, ?, ?, ?)",
      [username, email, userid, hashPassword]
    );

    return res.status(200).json({ userid });
  } catch (err) {
    console.error("Registration error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// router.post("/register", async (req, res) => {
//   let { username, email, password } = req.body;
//   console.log(username, email, password);
//   try {
//     let db = await connectToDatabase();
//     let [rows] = await db.query("SELECT * FROM users WHERE email=?", [email]);
//     console.log(rows);
//     if (rows.length > 0) {
//       return res.status(409).json({ message: "user already exists" });
//     }

//     const hashPassword = await bcrypt.hash(password, 10);
//     await db.query(
//       "INSERT INTO users (username, email, password) VALUES(?, ?, ?)",
//       [username, email, hashPassword]
//     );

//     const authhcode = "2006-09-09-authers-id";

//     const token = jwt.sign({ email, username }, authhcode);
//     console.log(token);

//     return res.status(200).json({ token });
//   } catch (err) {
//     console.log("registration error: ", err);
//     res.status(500).json(err);
//   }
// });

router.post("/login", async (req, res) => {
  let { email, password } = req.body;
  console.log(email, password);
  try {
    let db = await connectToDatabase();
    let [rows] = await db.query("SELECT * FROM registration WHERE email=?", [
      email,
    ]);
    if (rows.length === 0) {
      return res.status(404).json({ message: "user not exists" });
    }

    const isMatch = await bcrypt.compare(password, rows[0].password);

    if (!isMatch) {
      return res.status(401).json({ message: "incorrect password" });
    }
    const userid = rows[0].userid;

    // const token = jwt.sign({ id: rows[0].id }, process.env.JWT_KEY, {
    //   expiresIn: "3h",
    // });

    return res.status(200).json({ userid });
    // return res.status(200).json({ token: token });
  } catch (err) {
    console.log("registration error: ", err);
    res.status(500).json(err);
  }
});

const verifyToken = (req, res, next) => {
  try {
    const token = req.headers["Authorization".split(" ")[1]];
    if (!token) {
      return res.status(403).json({ message: "No token provided" });
    }
    const decoded = jwt.verify(token, process.env.JWT_KEY);
    req.userId = decoded.id;
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "server error" });
  }
};
router.post("/home", async (req, res) => {
  let { userid } = req.body;
  try {
    let db = await connectToDatabase();
    let [fetchtotalproducts] = await db.query(
      "SELECT COUNT(*) AS total_product FROM users_products WHERE userid =?",
      [userid]
    );
    let [totalsales] = await db.query(
      "SELECT SUM(productprice) AS total_sales FROM total_sales WHERE userid=? AND sale_date = CURDATE()",
      [userid]
    );
    return res.status(200).json({
      message: "fetched data sucessfully",
      total_products: fetchtotalproducts,
      total_sales: totalsales,
    });
  } catch (error) {
    return res.status(500).json({ error: error });
  }
});

let isconnected;

router.post("/products", async (req, res) => {
  let { userid, productname, price, quantity, description } = req.body;
  console.log(req.body);
  try {
    const secret_code = "2006-09-09";
    let database = await connectthedatabase();
    const productid = jwt.sign({ productname, userid }, secret_code);
    let [row] = await database.query(
      "INSERT INTO users_products (userid,productid,productname,price,quantity,description) VALUES(?,?,?,?,?,?)",
      [userid, productid, productname, price, quantity, description]
    );
    let totalproducts = await database.query(
      "SELECT COUNT(*) AS total_product FROM users_products WHERE userid =?",
      [userid]
    );
    console.log("total products: ", totalproducts);
    return res
      .status(200)
      .json({ message: "successfully stored", Total_products: totalproducts });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "internal server error" });
  }
});

router.post("/fetchproducts", async (req, res) => {
  let { userid } = req.body;
  try {
    let database = await connectthedatabase();
    let allproducts = await database.query(
      "SELECT * FROM users_products WHERE userid=?",
      [userid]
    );
    res.status(200).json({ data: allproducts[0] });
  } catch (error) {
    res.status(500).json({ error: error });
  }
});

router.put("/updateproducts", async (req, res) => {
  let { productid, quantity } = req.body;
  console.log(productid, quantity);
  try {
    let db = await connectToDatabase();
    let [initialquantity] = await db.query(
      "SELECT quantity FROM users_products WHERE productid=?",
      [productid]
    );
    let iniquantity = initialquantity[0]?.quantity;
    console.log("initial quantity of product", iniquantity);

    let [updateproduct] = await db.query(
      "UPDATE users_products SET quantity=? WHERE productid=?",
      [quantity, productid]
    );

    let [productprice] = await db.query(
      "SELECT price FROM users_products WHERE productid=?",
      [productid]
    );
    let price = productprice[0]?.price;
    // console.log(price * quantity);
    console.log("price of the product", price);

    let [productuserid] = await db.query(
      "SELECT userid FROM users_products WHERE productid=?",
      [productid]
    );
    let userid = productuserid[0]?.userid;
    console.log("product user id: ", userid);
    if (iniquantity > quantity) {
      try {
        let date = new Date().toISOString().slice(0, 10);
        console.log("sale date: ", date);
        let saledquantity = iniquantity - quantity;
        let productprice = (iniquantity - quantity) * price;
        console.log("sales: ", productprice);

        let db = await connectToDatabase();

        let insertsales = await db.query(
          "INSERT INTO total_sales (userid,productid,productprice,saledquantity,sale_date) VALUES (?,?,?,?,?)",
          [userid, productid, productprice, saledquantity, date]
        );
        return res.status(200).json({
          message: "saled sucessfully",
          updated_product: updateproduct,
          inserted_sale: insertsales,
        });
      } catch (error) {
        return res.status(500).json({ error: error });
      }
    }
    return res
      .status(200)
      .json({ message: "updated sucessfully", updated_product: updateproduct });
  } catch (error) {
    return res.status(500).json({ error: error });
  }
});

router.delete("/deleteproducts", async (req, res) => {
  let { productid } = req.body;
  console.log(productid);
  try {
    let db = await connectToDatabase();
    let deleteproduct = await db.query(
      "DELETE FROM users_products WHERE productid=?",
      [productid]
    );
    return res
      .status(200)
      .json({ message: "product deleted sucessfully", deleteproduct });
  } catch (error) {
    return res.status(500).json({ error: error });
  }
});

router.get("/dashboard", async (req, res) => {
  let { userid } = req.body;
  console.log(userid);
  try {
    let db = await connectToDatabase();
    let fetchproduct = await db.query(
      "SELECT COUNT(*) AS totalproducts FROM users_products WHERE userid=?",
      [userid]
    );
    return res.status(200).json({
      message: "data fetched sucessfully",
      total_products: fetchproduct,
    });
  } catch (error) {
    return res.status(500).json({ error: error });
  }
});

export default router;
