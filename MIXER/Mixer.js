/* ===============================
   LOGIN FUNCTION
================================== */
async function doLogin() {
    const username = document.getElementById("username")?.value?.trim();
    const password = document.getElementById("password")?.value?.trim();

    if (!username || !password) {
        alert("Please enter username and password.");
        return;
    }

    const response = await fetch("http://localhost:3000/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
    });

    const data = await response.json();

    if (!data.success) {
        alert("Invalid username or password.");
        return;
    }

    // ⭐ Save login session
    localStorage.setItem("loggedInUser", data.username);
    localStorage.setItem("isAdmin", data.isAdmin ? "true" : "false");

    alert("Login successful!");
    window.location.href = "index.html";
}

/* ===============================
   CREATE USER
================================== */
async function createUser() {
    const username = document.getElementById("newUsername")?.value?.trim();
    const password = document.getElementById("newPassword")?.value?.trim();

    if (!username || !password) {
        alert("Please fill out all fields.");
        return;
    }

    const response = await fetch("http://localhost:3000/api/createUser", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
    });

    const data = await response.json();

    if (!data.success) {
        alert("Failed to create user: " + data.message);
        return;
    }

    alert("User created successfully!");
    document.getElementById("createForm").style.display = "none";
}

function toggleCreateForm() {
    const form = document.getElementById("createForm");
    form.style.display = form.style.display === "block" ? "none" : "block";
}

/* ===============================
   ENTER KEY LOGIN
================================== */
document.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && document.getElementById("username")) {
        doLogin();
    }
});

/* ===============================
   LOGIN / LOGOUT BUTTON
================================== */
function updateLoginButton() {
    const loggedIn = localStorage.getItem("loggedInUser");
    const btn = document.getElementById("loginBtn");

    if (!btn) return;

    if (loggedIn) {
        btn.textContent = "Logout";
        btn.onclick = () => {
            localStorage.removeItem("loggedInUser");
            localStorage.removeItem("isAdmin");
            window.location.href = "index.html";
        };
    } else {
        btn.textContent = "Login";
        btn.onclick = () => {
            window.location.href = "login.html";
        };
    }
}

/* ===============================
   INIT PAGE
================================== */
document.addEventListener("DOMContentLoaded", () => {
    updateLoginButton();
    showAdminElements();
});

/* ===============================
   SHOW ADMIN FEATURES
================================== */
function showAdminElements() {
    const isAdmin = localStorage.getItem("isAdmin") === "true";

    document.querySelectorAll(".adminOnly").forEach(el => {
        el.style.display = isAdmin ? "block" : "none";
    });
}

/* ===============================
   REQUIRE LOGIN (UPLOAD PAGE)
================================== */
function requireLoginForUpload() {
    const loggedIn = localStorage.getItem("loggedInUser");
    if (!loggedIn) {
        alert("You must be logged in to upload recipes.");
        window.location.href = "login.html";
    }
}

/* ===============================
   REQUIRE ADMIN (EDIT PAGE)
================================== */
function requireAdminForEdit() {
    const isAdmin = localStorage.getItem("isAdmin") === "true";
    if (!isAdmin) {
        alert("Only admins can edit recipes.");
        window.location.href = "index.html";
    }
}

/* ===============================
   UPLOAD RECIPE
================================== */
async function uploadRecipe() {
    const name = document.getElementById("recipeName").value.trim();
    const ingredients = document.getElementById("recipeIngredients").value.trim();
    const instructions = document.getElementById("recipeInstructions").value.trim();
    const imageFile = document.getElementById("recipeImage").files[0];

    if (!name || !ingredients || !instructions) {
        alert("Please fill out all fields.");
        return;
    }

    const formData = new FormData();
    formData.append("name", name);
    formData.append("ingredients", ingredients);
    formData.append("instructions", instructions);

    if (imageFile) {
        formData.append("image", imageFile);
    }

    const response = await fetch("http://localhost:3000/api/uploadRecipe", {
        method: "POST",
        body: formData
    });

    const data = await response.json();

    if (data.success) {
        alert("Recipe uploaded!");
        window.location.href = "index.html";
    } else {
        alert("Error uploading recipe.");
    }
}

/* ===============================
   LOAD RECIPE DETAILS
================================== */
async function loadRecipeDetails(recipeId) {
    const response = await fetch(`http://localhost:3000/api/recipe/${recipeId}`);
    const data = await response.json();

    if (!data.success) {
        alert("Failed to load recipe.");
        return;
    }

    const recipe = data.recipe;

    document.getElementById("recipeNameDisplay").textContent = recipe.name;
    document.getElementById("recipeIngredientsDisplay").textContent = recipe.ingredients;
    document.getElementById("recipeInstructionsDisplay").textContent = recipe.instructions;

    document.getElementById("recipeImageDisplay").src =
        `http://localhost:3000/api/recipeImage/${recipeId}`;

    showAdminElements();
}

/* ===============================
   LOAD FOR EDIT
================================== */
async function loadRecipeForEdit(recipeId) {
    requireAdminForEdit();

    const response = await fetch(`http://localhost:3000/api/editRecipe/${recipeId}`);
    const data = await response.json();

    if (!data.success) {
        alert("Failed to load recipe for editing.");
        return;
    }

    const recipe = data.recipe;
    document.getElementById("editName").value = recipe.name;
    document.getElementById("editIngredients").value = recipe.ingredients;
    document.getElementById("editInstructions").value = recipe.instructions;
}

/* ===============================
   UPDATE RECIPE
================================== */
async function updateRecipe(recipeId) {
    const name = document.getElementById("editName").value.trim();
    const ingredients = document.getElementById("editIngredients").value.trim();
    const instructions = document.getElementById("editInstructions").value.trim();
    const imageFile = document.getElementById("editImage").files[0];

    const formData = new FormData();
    formData.append("name", name);
    formData.append("ingredients", ingredients);
    formData.append("instructions", instructions);

    if (imageFile) {
        formData.append("image", imageFile);
    }

    const response = await fetch(`http://localhost:3000/api/updateRecipe/${recipeId}`, {
        method: "POST",
        body: formData
    });

    const data = await response.json();

    if (data.success) {
        alert("Recipe updated!");
        window.location.href = `recipe.html?id=${recipeId}`;
    } else {
        alert("Error updating recipe.");
    }
}

/* ===============================
   SMART SEARCH (Option B)
================================== */
async function runSmartSearch(query) {
    const response = await fetch(
        "http://localhost:3000/api/smartSearch?query=" +
            encodeURIComponent(query)
    );

    return await response.json();
}
