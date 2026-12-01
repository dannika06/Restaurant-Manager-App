// ---------- Page elements ----------
const message = document.getElementById("message");
const results = document.getElementById("results");
const searchBtn = document.getElementById("search-btn");
const addBtn = document.getElementById("add-btn");

// The restaurants currently shown in the table (used by the Edit button)
let currentRestaurants = [];

// ---------- Helpers ----------
function showMessage(text, type) {
  // type is "success" or "error" (matches the CSS classes)
  message.textContent = text;
  message.className = type;
}

// Turns special characters into safe text so names can't break the HTML
function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ---------- READ + FILTER ----------
async function loadRestaurants() {
  const params = new URLSearchParams();
  const borough = document.getElementById("filter-borough").value;
  const cuisine = document.getElementById("filter-cuisine").value.trim();
  if (borough) params.append("borough", borough);
  if (cuisine) params.append("cuisine", cuisine);

  try {
    const res = await fetch("/api/restaurants?" + params);
    const data = await res.json();
    if (!res.ok) return showMessage(data.error, "error");
    renderTable(data);
  } catch (err) {
    showMessage("Could not reach the server.", "error");
  }
}

function renderTable(restaurants) {
  currentRestaurants = restaurants;

  if (restaurants.length === 0) {
    results.innerHTML = '<tr><td colspan="5">No restaurants found.</td></tr>';
    return;
  }

  results.innerHTML = restaurants
    .map((r) => {
      const building = r.address?.building ?? "";
      const street = r.address?.street ?? "";
      return `<tr>
        <td>${escapeHtml(r.name)}</td>
        <td>${escapeHtml(r.borough)}</td>
        <td>${escapeHtml(r.cuisine)}</td>
        <td>${escapeHtml((building + " " + street).trim())}</td>
        <td>
          <button class="edit" data-id="${escapeHtml(r._id)}">Edit</button>
          <button class="delete" data-id="${escapeHtml(r._id)}">Delete</button>
        </td>
      </tr>`;
    })
    .join("");
}

// ---------- CREATE ----------
async function addRestaurant() {
  const name = document.getElementById("name").value.trim();
  const borough = document.getElementById("borough").value;
  const cuisine = document.getElementById("cuisine").value.trim();
  const street = document.getElementById("street").value.trim();
  const zipcode = document.getElementById("zipcode").value.trim();

  // Validation: these three are required
  if (!name || !borough || !cuisine) {
    return showMessage("Name, borough, and cuisine are required.", "error");
  }

  const restaurant = { name, borough, cuisine, address: { street, zipcode } };

  try {
    const res = await fetch("/api/restaurants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(restaurant),
    });
    const data = await res.json();
    if (!res.ok) return showMessage(data.error, "error");

    showMessage("Restaurant added.", "success");
    // Clear the form
    ["name", "cuisine", "street", "zipcode"].forEach(
      (id) => (document.getElementById(id).value = "")
    );
    document.getElementById("borough").value = "";
    loadRestaurants();
  } catch (err) {
    showMessage("Could not reach the server.", "error");
  }
}

// ---------- UPDATE ----------
async function editRestaurant(restaurant) {
  if (!restaurant) return showMessage("Restaurant not found.", "error");

  const newName = prompt("Enter new name:", restaurant.name);
  if (newName === null) return; // user pressed Cancel
  if (!newName.trim()) return showMessage("Name cannot be empty.", "error");

  try {
    const res = await fetch("/api/restaurants/" + restaurant._id, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim() }), // only the changed field
    });
    const data = await res.json();
    if (!res.ok) return showMessage(data.error, "error");

    showMessage("Updated.", "success");
    loadRestaurants();
  } catch (err) {
    showMessage("Could not reach the server.", "error");
  }
}

// ---------- DELETE ----------
async function deleteRestaurant(id) {
  if (!confirm("Delete this restaurant?")) return;

  try {
    const res = await fetch("/api/restaurants/" + id, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) return showMessage(data.error, "error");

    showMessage("Deleted.", "success");
    loadRestaurants();
  } catch (err) {
    showMessage("Could not reach the server.", "error");
  }
}

// ---------- Wire everything up ----------
searchBtn.addEventListener("click", loadRestaurants);
addBtn.addEventListener("click", addRestaurant);

// One listener for every Edit/Delete button in the table
results.addEventListener("click", (e) => {
  const id = e.target.dataset.id;
  if (!id) return;
  if (e.target.classList.contains("delete")) deleteRestaurant(id);
  if (e.target.classList.contains("edit")) {
    editRestaurant(currentRestaurants.find((r) => r._id === id));
  }
});

// Fill the table when the page opens
loadRestaurants();