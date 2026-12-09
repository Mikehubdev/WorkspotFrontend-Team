const API_BASE_URL = "https://your-backend-api.com/api";
    const WORKSPACE_ID = "yaba-tech-hub-01";
    const USE_REAL_API = false; // Set to `true` once your backend endpoint is live

    // Default initial state
    let workspaceData = {
      id: WORKSPACE_ID,
      name: "Yaba Tech Hub",
      location: "12 Herbert Macaulay Way",
      price_per_day: "4,500",
      facilities: ["Air con", "Backup power"],
      electricity: "Stable",
      internet: "Fast",
      available_seats: 12,
      total_seats: 30,
      noise_level: "Quiet",
      updated_at: "12 min ago"
    };

    // 2. API SERVICE LAYER (GET & PATCH)
    // 
    async function apiGetWorkspace() {
      if (USE_REAL_API) {
        const res = await fetch(`${API_BASE_URL}/workspaces/${WORKSPACE_ID}`, {
          method: "GET",
          headers: { "Content-Type": "application/json" }
        });
        if (!res.ok) throw new Error(`Failed to fetch workspace (${res.status})`);
        return await res.json();
      } else {
        // Simulated database persistence via localStorage for immediate testing
        const saved = localStorage.getItem(`workspot_${WORKSPACE_ID}`);
        return saved ? JSON.parse(saved) : workspaceData;
      }
    }

    async function apiPatchWorkspace(payload) {
      if (USE_REAL_API) {
        const res = await fetch(`${API_BASE_URL}/workspaces/${WORKSPACE_ID}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json"
            // Add Authorization header if your manager routes require a token:
            // "Authorization": `Bearer ${localStorage.getItem("token")}`
          },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error(`API Error (${res.status}): Could not save changes`);
        return await res.json();
      } else {
        // Simulate network delay & save to localStorage
        await new Promise(resolve => setTimeout(resolve, 400));
        const updated = { ...workspaceData, ...payload, updated_at: "just now" };
        localStorage.setItem(`workspot_${WORKSPACE_ID}`, JSON.stringify(updated));
        return updated;
      }
    }

    // 3. LOAD DATA & SYNC ALL SCREENS (Dashboard, Forms, & Discover Page)
    // 
    async function loadWorkspaceFromAPI() {
      const badge = document.getElementById("sync-indicator");
      badge.textContent = "Syncing...";

      try {
        workspaceData = await apiGetWorkspace();
        renderAllViews();
        badge.textContent = "Synced";
      } catch (err) {
        console.error(err);
        badge.textContent = "Offline";
      }
    }

    function renderAllViews() {
      const d = workspaceData;

      // Sync Page 1: Manager Dashboard
      document.getElementById("dash-electricity").textContent = d.electricity;
      document.getElementById("dash-internet").textContent = d.internet;
      document.getElementById("dash-seats").textContent = `${d.available_seats}/${d.total_seats}`;
      document.getElementById("dash-hub-name").textContent = d.name;
      document.getElementById("dash-updated").textContent = `Status updated ${d.updated_at}`;

      // Sync Page 2 & 3: Update Status Form & Confirmation
      syncPills("group-electricity", d.electricity);
      syncPills("group-internet", d.internet);
      syncPills("group-noise", d.noise_level);
      document.getElementById("form-seat-count").textContent = d.available_seats;
      document.getElementById("form-updated-note").textContent = `Last updated ${d.updated_at}`;

      syncPills("confirm-electricity", d.electricity);
      syncPills("confirm-internet", d.internet);
      syncPills("confirm-noise", d.noise_level);
      document.getElementById("confirm-seat-count").textContent = d.available_seats;

      // Sync Page 4 & 5: Manage Workspace Form & Confirmation
      document.getElementById("input-name").value = d.name;
      document.getElementById("input-location").value = d.location;
      document.getElementById("input-price").value = d.price_per_day;
      syncPills("form-facilities", d.facilities);

      document.getElementById("confirm-name").value = d.name;
      document.getElementById("confirm-location").value = d.location;
      document.getElementById("confirm-price").value = d.price_per_day;
      syncPills("confirm-facilities", d.facilities);

      // Sync Page 6: User Discover Workspaces Page
      document.getElementById("discover-name").textContent = d.name;
      document.getElementById("discover-price").textContent = `₦${d.price_per_day}/day`;
      document.getElementById("discover-location").textContent = d.location;
      document.getElementById("discover-electricity").textContent = `⚡ ${d.electricity}`;
      document.getElementById("discover-internet").textContent = `📶 ${d.internet}`;
      document.getElementById("discover-seats").textContent = `💺 ${d.available_seats}/${d.total_seats} open`;
      document.getElementById("discover-noise").textContent = `🔇 ${d.noise_level}`;
      document.getElementById("discover-updated").textContent = `Updated ${d.updated_at}`;

      const facContainer = document.getElementById("discover-facilities");
      facContainer.innerHTML = d.facilities.length
        ? d.facilities.map(f => `<span class="badge">${f}</span>`).join("")
        : `<span class="badge">None listed</span>`;
    }

    
    // 4. SAVE HANDLERS (Sends Data to Backend API on Button Click)
    // 
    async function saveStatusToAPI() {
      const btn = document.getElementById("btn-save-status");
      const errorBox = document.getElementById("status-error");
      errorBox.style.display = "none";
      btn.disabled = true;
      btn.textContent = "Saving to database...";

      const payload = {
        electricity: workspaceData.electricity,
        internet: workspaceData.internet,
        available_seats: workspaceData.available_seats,
        noise_level: workspaceData.noise_level
      };

      try {
        workspaceData = await apiPatchWorkspace(payload);
        renderAllViews();
        goToPage(3); // Navigate to "Status Updated" screen
      } catch (err) {
        errorBox.textContent = err.message;
        errorBox.style.display = "block";
      } finally {
        btn.disabled = false;
        btn.textContent = "Save status";
      }
    }

    async function saveDetailsToAPI() {
      const btn = document.getElementById("btn-save-changes");
      const errorBox = document.getElementById("details-error");
      errorBox.style.display = "none";
      btn.disabled = true;
      btn.textContent = "Saving changes...";

      const payload = {
        name: document.getElementById("input-name").value.trim() || "Yaba Tech Hub",
        location: document.getElementById("input-location").value.trim(),
        price_per_day: document.getElementById("input-price").value.trim(),
        facilities: workspaceData.facilities
      };

      try {
        workspaceData = await apiPatchWorkspace(payload);
        renderAllViews();
        goToPage(5); // Navigate to "Changes Saved" screen
      } catch (err) {
        errorBox.textContent = err.message;
        errorBox.style.display = "block";
      } finally {
        btn.disabled = false;
        btn.textContent = "Save changes";
      }
    }

    // 5. UI INTERACTION HELPERS
    // 
    function goToPage(pageNumber) {
      document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
      document.getElementById(`page-${pageNumber}`).classList.add("active");

      document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
      if (pageNumber === 1) document.getElementById("nav-home").classList.add("active");
      if (pageNumber === 2 || pageNumber === 3) document.getElementById("nav-status").classList.add("active");
      if (pageNumber === 4 || pageNumber === 5) document.getElementById("nav-workspace").classList.add("active");
      if (pageNumber === 6) {
        document.getElementById("nav-discover").classList.add("active");
        loadWorkspaceFromAPI(); // Fetch fresh data whenever user opens Discover
      }
    }

    function selectSinglePill(btn, field) {
      btn.parentElement.querySelectorAll(".pill").forEach(p => p.classList.remove("selected"));
      btn.classList.add("selected");
      const val = btn.textContent.trim();
      if (field === "electricity") workspaceData.electricity = val;
      if (field === "internet") workspaceData.internet = val;
      if (field === "noise") workspaceData.noise_level = val;
    }

    function toggleFacility(btn) {
      btn.classList.toggle("selected");
      const name = btn.textContent.trim();
      if (btn.classList.contains("selected")) {
        if (!workspaceData.facilities.includes(name)) workspaceData.facilities.push(name);
      } else {
        workspaceData.facilities = workspaceData.facilities.filter(f => f !== name);
      }
    }

    function changeSeats(delta) {
      const next = workspaceData.available_seats + delta;
      if (next >= 0 && next <= workspaceData.total_seats) {
        workspaceData.available_seats = next;
        document.getElementById("form-seat-count").textContent = next;
      }
    }

    function syncPills(containerId, selectedValues) {
      const list = Array.isArray(selectedValues) ? selectedValues : [selectedValues];
      document.querySelectorAll(`#${containerId} .pill`).forEach(pill => {
        pill.classList.toggle("selected", list.includes(pill.textContent.trim()));
      });
    }

    // Initial load when app opens
    window.addEventListener("DOMContentLoaded", loadWorkspaceFromAPI);