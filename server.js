const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");
const multer = require("multer");

const app = express();

app.use(cors());
app.use(express.json());

// Multer memory storage for images
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// MySQL connection pool
const pool = mysql.createPool({
    host: "localhost",
    user: "root",
    password: "",
    database: "mixerdb",
    port: 3307
});

// ===============================
// TEST ROUTE
// ===============================
app.get("/api/ping", (req, res) => {
    res.json({ message: "Mixer API is alive" });
});

// ===============================
// CREATE USER
// ===============================
app.post("/api/createUser", async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({
            success: false,
            message: "Username and password required"
        });
    }

    try {
        // Create user
        const [result] = await pool.query(
            "INSERT INTO users (username, password) VALUES (?, ?)",
            [username, password]
        );

        const newUserId = result.insertId;

        // Default role = user
        await pool.query(
            "INSERT INTO user_roles (user_id, role) VALUES (?, 'user')",
            [newUserId]
        );

        res.json({ success: true });

    } catch (err) {
        console.error("Create user error:", err);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

// ===============================
// LOGIN WITH ADMIN ROLE CHECK
// ===============================
app.post("/api/login", async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({
            success: false,
            message: "Username and password required"
        });
    }

    try {
        const [rows] = await pool.query(
            "SELECT id, username FROM users WHERE username = ? AND password = ?",
            [username, password]
        );

        if (rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password"
            });
        }

        const user = rows[0];

        // Check role in user_roles table
        const [roleRows] = await pool.query(
            "SELECT role FROM user_roles WHERE user_id = ?",
            [user.id]
        );

        const isAdmin =
            roleRows.length > 0 && roleRows[0].role === "admin";

        res.json({
            success: true,
            username: user.username,
            isAdmin: isAdmin
        });

    } catch (err) {
        console.error("Login error:", err);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

// ===============================
// UPLOAD NEW RECIPE
// ===============================
app.post("/api/uploadRecipe", upload.single("image"), async (req, res) => {
    const { name, ingredients, instructions } = req.body;

    if (!name || !ingredients || !instructions) {
        return res.status(400).json({
            success: false,
            message: "Missing required fields"
        });
    }

    let imageData = null;
    let imageMime = null;

    if (req.file) {
        imageData = req.file.buffer;
        imageMime = req.file.mimetype;
    }

    try {
        const [result] = await pool.query(
            "INSERT INTO recipes (name, ingredients, instructions, image, image_mime) VALUES (?, ?, ?, ?, ?)",
            [name, ingredients, instructions, imageData, imageMime]
        );

        res.json({
            success: true,
            recipeId: result.insertId
        });

    } catch (err) {
        console.error("Upload error:", err);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

// ===============================
// FETCH RECIPE IMAGE
// ===============================
app.get("/api/recipeImage/:id", async (req, res) => {
    const id = req.params.id;

    try {
        const [rows] = await pool.query(
            "SELECT image, image_mime FROM recipes WHERE id = ?",
            [id]
        );

        if (rows.length === 0 || !rows[0].image) {
            return res.sendFile("mixer2.png", { root: "./" });
        }

        res.set("Content-Type", rows[0].image_mime);
        res.send(rows[0].image);

    } catch (err) {
        console.error("Image error:", err);
        res.status(500).send("Server error");
    }
});

// ===============================
// GET FULL RECIPE DETAILS
// ===============================
app.get("/api/recipe/:id", async (req, res) => {
    const id = req.params.id;

    try {
        const [rows] = await pool.query(
            "SELECT id, name, ingredients, instructions FROM recipes WHERE id = ?",
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Recipe not found"
            });
        }

        res.json({
            success: true,
            recipe: rows[0]
        });

    } catch (err) {
        console.error("Recipe details error:", err);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

// ===============================
// LOAD RECIPE FOR EDIT PAGE
// ===============================
app.get("/api/editRecipe/:id", async (req, res) => {
    const id = req.params.id;

    try {
        const [rows] = await pool.query(
            "SELECT id, name, ingredients, instructions FROM recipes WHERE id = ?",
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Recipe not found"
            });
        }

        res.json({
            success: true,
            recipe: rows[0]
        });

    } catch (err) {
        console.error("Edit load error:", err);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

// ===============================
// UPDATE RECIPE (with optional new image)
// ===============================
app.post("/api/updateRecipe/:id", upload.single("image"), async (req, res) => {
    const id = req.params.id;
    const { name, ingredients, instructions } = req.body;

    if (!name || !ingredients || !instructions) {
        return res.status(400).json({
            success: false,
            message: "All fields are required"
        });
    }

    let sql;
    let params;

    if (req.file) {
        // Update including new image
        sql = `
            UPDATE recipes
            SET name = ?, ingredients = ?, instructions = ?, image = ?, image_mime = ?
            WHERE id = ?
        `;
        params = [
            name,
            ingredients,
            instructions,
            req.file.buffer,
            req.file.mimetype,
            id
        ];
    } else {
        // Update without touching image
        sql = `
            UPDATE recipes
            SET name = ?, ingredients = ?, instructions = ?
            WHERE id = ?
        `;
        params = [name, ingredients, instructions, id];
    }

    try {
        await pool.query(sql, params);
        res.json({ success: true });

    } catch (err) {
        console.error("Update error:", err);
        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});

// ===============================
// SMART SEARCH (Name + Ingredients)
// ===============================
app.get("/api/smartSearch", async (req, res) => {
    const raw = (req.query.query || "").trim();

    if (!raw) {
        return res.status(400).json({
            success: false,
            message: "Query is required"
        });
    }

    const terms = raw.split(/\s+/);

    const nameConds = terms.map(() => "name LIKE ?");
    const ingConds = terms.map(() => "ingredients LIKE ?");

    const nameSql = `
        SELECT id, name, ingredients, 1 AS priority
        FROM recipes
        WHERE ${nameConds.join(" AND ")}
    `;

    const ingSql = `
        SELECT id, name, ingredients, 2 AS priority
        FROM recipes
        WHERE ${ingConds.join(" AND ")}
    `;

    const params = terms.map(t => `%${t}%`);

    try {
        const [nameRows] = await pool.query(nameSql, params);
        const [ingRows] = await pool.query(ingSql, params);

        const map = new Map();

        [...nameRows, ...ingRows].forEach(row => {
            if (!map.has(row.id)) {
                map.set(row.id, row);
            }
        });

        const results = [...map.values()].sort(
            (a, b) => a.priority - b.priority
        );

        res.json({
            success: true,
            searchTerms: terms,
            recipes: results
        });

    } catch (err) {
        console.error("Smart Search error:", err);
        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});

// ===============================
// START SERVER
// ===============================
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Mixer API running on http://localhost:${PORT}`);
});
