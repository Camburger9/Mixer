// Simple recipe database (local, no backend needed)
const recipes = [
    {
        name: "Chocolate Cake",
        ingredients: ["flour", "sugar", "eggs", "cocoa", "butter"],
        link: "#"
    },
    {
        name: "Pancakes",
        ingredients: ["flour", "milk", "eggs", "sugar"],
        link: "#"
    },
    {
        name: "Scrambled Eggs",
        ingredients: ["eggs", "butter", "salt"],
        link: "#"
    },
    {
        name: "Banana Bread",
        ingredients: ["banana", "flour", "sugar", "eggs", "butter"],
        link: "#"
    }
];

// When the page loads
window.onload = function () {
    const input = document.querySelector(".search-container input");
    const button = document.querySelector(".search-button");

    button.addEventListener("click", () => {
        const query = input.value.toLowerCase().trim();
        if (query.length === 0) {
            alert("Please enter an ingredient.");
            return;
        }

        // Filter recipes that contain the ingredient
        const results = recipes.filter(r =>
            r.ingredients.includes(query)
        );

        if (results.length === 0) {
            alert("No recipes found with that ingredient.");
        } else {
            let message = "Recipes you can make:\n\n";
            results.forEach(r => {
                message += "- " + r.name + "\n";
            });
            alert(message);
        }
    });
};
