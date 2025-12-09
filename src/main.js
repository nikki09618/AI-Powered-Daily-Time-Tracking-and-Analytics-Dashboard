import { saveActivity, getActivities, deleteActivity, getTotalMinutes } from "./ui.js";

firebase.auth().onAuthStateChanged(async (user) => {
  if (!user) return (window.location = "index.html");

  const uid = user.uid;

  const datePicker = document.getElementById("date");
  const activityList = document.getElementById("activity-list");
  const remaining = document.getElementById("remaining");

  datePicker.addEventListener("change", async () => {
    loadActivities();
  });

  async function loadActivities() {
    const date = datePicker.value;
    if (!date) return;

    const data = await getActivities(uid, date);
    const total = await getTotalMinutes(uid, date);
    remaining.textContent = 1440 - total + " minutes left";

    activityList.innerHTML = "";

    Object.keys(data).forEach((id) => {
      const a = data[id];
      const li = document.createElement("li");
      li.innerHTML = `
        <div>
          <strong>${a.name}</strong> – ${a.duration} min
        </div>
        <button data-id="${id}" class="del">Delete</button>
      `;
      activityList.appendChild(li);
    });

    // delete listener
    document.querySelectorAll(".del").forEach((btn) =>
      btn.addEventListener("click", async () => {
        await deleteActivity(uid, datePicker.value, btn.dataset.id);
        loadActivities();
      })
    );
  }

  // Add Activity
  document.getElementById("addBtn").addEventListener("click", async () => {
    const name = document.getElementById("name").value;
    const duration = Number(document.getElementById("duration").value);

    const date = datePicker.value;
    if (!date) return alert("Select date first");

    const currentTotal = await getTotalMinutes(uid, date);
    if (currentTotal + duration > 1440)
      return alert("Day limit exceeded");

    const activity = {
      id: Date.now(),
      name,
      duration,
    };

    await saveActivity(uid, date, activity);
    loadActivities();
  });
});
