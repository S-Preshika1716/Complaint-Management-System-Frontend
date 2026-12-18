
const API = "https://complaint-management-system-backend-g9fg.onrender.com/api";

let token = localStorage.getItem("token");
let currentUser = JSON.parse(localStorage.getItem("user") || "null");

const authSection = document.getElementById("authSection");
const dashboard = document.getElementById("dashboard");
const authMessage = document.getElementById("authMessage");
const dashboardMessage = document.getElementById("dashboardMessage");

function showMessage(element, message) {
  element.textContent = message;
}

function showDashboard() {
  if (!token || !currentUser) {
    authSection.classList.remove("hidden");
    dashboard.classList.add("hidden");
    return;
  }

  authSection.classList.add("hidden");
  dashboard.classList.remove("hidden");

  document.getElementById("welcome").textContent =
    "Welcome, " + currentUser.name;

  document.getElementById("roleText").textContent =
    "Role: " + currentUser.role;

  if (currentUser.role === "USER") {
    document.getElementById("userArea").classList.remove("hidden");
    document.getElementById("listHeading").textContent = "My Complaints";
  } else {
    document.getElementById("userArea").classList.add("hidden");
    document.getElementById("listHeading").textContent = "All Complaints";
  }

  loadComplaints();
}

async function apiRequest(path, method = "GET", data = null) {
  const options = {
    method,
    headers: { "Content-Type": "application/json" }
  };

  if (token) {
    options.headers.Authorization = "Bearer " + token;
  }

  if (data) {
    options.body = JSON.stringify(data);
  }

  const response = await fetch(API + path, options);
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Something went wrong");
  }

  return result;
}

// REGISTER
document.getElementById("registerForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  try {
    const data = {
      name: document.getElementById("regName").value,
      email: document.getElementById("regEmail").value,
      password: document.getElementById("regPassword").value
    };

    const result = await apiRequest("/auth/register", "POST", data);

    showMessage(authMessage, result.message + ". Now login.");
    event.target.reset();

  } catch (error) {
    showMessage(authMessage, error.message);
  }
});

// LOGIN
document.getElementById("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  try {
    const data = {
      email: document.getElementById("loginEmail").value,
      password: document.getElementById("loginPassword").value
    };

    const result = await apiRequest("/auth/login", "POST", data);

    token = result.token;
    currentUser = result.user;

    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(currentUser));

    showMessage(dashboardMessage, "");
    showMessage(authMessage, "");

    event.target.reset();
    showDashboard();

  } catch (error) {
    showMessage(authMessage, error.message);
  }
});

// SUBMIT COMPLAINT
document.getElementById("complaintForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  try {
    const data = {
      title: document.getElementById("complaintTitle").value,
      description: document.getElementById("complaintDescription").value
    };

    const result = await apiRequest("/complaints", "POST", data);

    showMessage(dashboardMessage, result.message);
    event.target.reset();

    loadComplaints();

  } catch (error) {
    showMessage(dashboardMessage, error.message);
  }
});

// LOAD COMPLAINTS AND FEEDBACK
async function loadComplaints() {
  try {
    const complaints = await apiRequest("/complaints");

    const list = document.getElementById("complaintList");
    list.innerHTML = "";

    // Fetch feedback for the support team
    let feedbackList = [];

    if (currentUser.role === "SUPPORT") {
      feedbackList = await apiRequest("/feedback");
    }

    if (complaints.length === 0) {
      list.textContent = "No complaints found.";
      return;
    }

    complaints.forEach((complaint) => {
      const card = document.createElement("div");
      card.className = "complaint";

      const owner = complaint.userId && complaint.userId.name
        ? "<p><b>Raised by:</b> " + escapeHTML(complaint.userId.name) + "</p>"
        : "";

      // DISPLAY COMPLAINT DETAILS AND SUPPORT REPLY
      card.innerHTML = `
        <h4>${escapeHTML(complaint.title)}</h4>

        <p>${escapeHTML(complaint.description)}</p>

        ${owner}

        <p class="status">
          Status: ${escapeHTML(complaint.status)}
        </p>

        ${
          complaint.supportReply
            ? `
              <div class="support-reply">
                <h4>Support Team Reply</h4>
                <p>${escapeHTML(complaint.supportReply)}</p>
              </div>
            `
            : ""
        }

        <p>
          <small>
            Created: ${new Date(complaint.createdAt).toLocaleString()}
          </small>
        </p>
      `;

      // SUPPORT TEAM: DISPLAY USER FEEDBACK
      if (currentUser.role === "SUPPORT") {

        const complaintFeedback = feedbackList.filter((feedback) => {
          const feedbackComplaintId =
            feedback.complaintId?._id || feedback.complaintId;

          return String(feedbackComplaintId) === String(complaint._id);
        });

        complaintFeedback.forEach((feedback) => {
          const feedbackBox = document.createElement("div");

          feedbackBox.className = "feedback-box";

          const userName = feedback.userId?.name || "User";

          feedbackBox.innerHTML = `
            <h4>User Feedback</h4>

            <p>
              <b>Submitted by:</b>
              ${escapeHTML(userName)}
            </p>

            <p>
              <b>Rating:</b>
              ${escapeHTML(feedback.rating)}/5
            </p>

            <p>
              <b>Comments:</b>
              ${escapeHTML(feedback.comments)}
            </p>
          `;

          card.appendChild(feedbackBox);
        });

        // SUPPORT TEAM: UPDATE STATUS
        const form = document.createElement("form");

        form.className = "inline-form";

        form.innerHTML = `
          <select>
            <option value="OPEN">OPEN</option>
            <option value="IN_PROGRESS">IN_PROGRESS</option>
            <option value="CLOSED">CLOSED</option>
          </select>

          <button type="submit">Update Status</button>
        `;

        form.querySelector("select").value = complaint.status;

        form.addEventListener("submit", async (event) => {
          event.preventDefault();

          try {
            await apiRequest(
              "/complaints/" + complaint._id + "/status",
              "PUT",
              {
                status: form.querySelector("select").value
              }
            );

            showMessage(dashboardMessage, "Complaint status updated.");
            loadComplaints();

          } catch (error) {
            showMessage(dashboardMessage, error.message);
          }
        });

        card.appendChild(form);
      }

      // USER: SUBMIT FEEDBACK WHEN COMPLAINT IS CLOSED
      else if (
        complaint.status === "CLOSED" &&
        !complaint.feedbackSubmitted
      ) {
        const feedbackForm = document.createElement("form");

        feedbackForm.innerHTML = `
          <h4>Submit Feedback</h4>

          <input
            type="number"
            min="1"
            max="5"
            placeholder="Rating (1 to 5)"
            required
          >

          <input
            type="text"
            placeholder="Your comments"
            required
          >

          <button type="submit">Send Feedback</button>
        `;

        feedbackForm.addEventListener("submit", async (event) => {
          event.preventDefault();

          const fields = feedbackForm.querySelectorAll("input");

          try {
            const result = await apiRequest("/feedback", "POST", {
              complaintId: complaint._id,
              rating: Number(fields[0].value),
              comments: fields[1].value
            });

            showMessage(dashboardMessage, result.message);

            loadComplaints();

          } catch (error) {
            showMessage(dashboardMessage, error.message);
          }
        });

        card.appendChild(feedbackForm);
      }

      list.appendChild(card);
    });

  } catch (error) {
    showMessage(dashboardMessage, error.message);
  }
}

// PREVENT HTML INJECTION
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

// LOGOUT
document.getElementById("logoutButton").addEventListener("click", () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");

  token = null;
  currentUser = null;

  showMessage(dashboardMessage, "");
  showMessage(authMessage, "");

  showDashboard();
});

// START APPLICATION
showDashboard();
