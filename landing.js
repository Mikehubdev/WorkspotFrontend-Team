const screenLanding = document.getElementById('screen-landing');
    const screenDiscovery = document.getElementById('screen-discovery');
    const landingSearchTrigger = document.getElementById('landing-search-trigger');
    const cancelBtn = document.getElementById('cancel-btn');
    const discoveryInput = document.getElementById('discovery-input');

    const defaultView = document.getElementById('discovery-default-view');
    const resultsView = document.getElementById('discovery-results-view');
    const typedQueryLabel = document.getElementById('typed-query-label');
    const dynamicResultsContainer = document.getElementById('dynamic-results-container');

    const recentList = document.getElementById('recent-list');
    const clearRecentBtn = document.getElementById('clear-recent-btn');

    // Dataset matching Page 3 (Yaba) + other popular areas
    const searchDatabase = {
      areas: [
        { name: 'Yaba', detail: 'Area · Lagos Mainland' },
        { name: 'Yaba', detail: 'Area · Ogun State' },
        { name: 'Lekki Phase 1', detail: 'Area · Lagos Island' },
        { name: 'Surulere', detail: 'Area · Lagos Mainland' },
        { name: 'Ikoyi', detail: 'Area · Lagos Island' },
        { name: 'Ikeja', detail: 'Area · Lagos Mainland' }
      ],
      workspaces: [
        { name: 'Yaba Tech Hub', area: 'Yaba ·', badge: 'Stable Power' },
        { name: 'Lekki Co-Create Space', area: 'Lekki ·', badge: 'Stable Power' },
        { name: 'Surulere Work Lounge', area: 'Surulere ·', badge: 'Fast Internet' }
      ]
    };

    // 1. Go from Page 1 (Landing) -> Page 2 (Discovery) via search input
    function openDiscoveryScreen() {
      screenLanding.classList.remove('active');
      screenDiscovery.classList.add('active');
      discoveryInput.value = '';
      showDefaultDiscovery();
      setTimeout(() => discoveryInput.focus(), 50);
    }

    landingSearchTrigger.addEventListener('click', openDiscoveryScreen);

    // 2. Go from Page 2/3 (Discovery) -> Page 1 (Landing)
    cancelBtn.addEventListener('click', () => {
      screenDiscovery.classList.remove('active');
      screenLanding.classList.add('active');
      discoveryInput.value = '';
    });

    // 3. Toggle between Page 2 (Default) and Page 3 (Filtered Yaba Results)
    function showDefaultDiscovery() {
      defaultView.style.display = 'block';
      resultsView.style.display = 'none';
    }

    function renderSearchResults(query) {
      const cleanQuery = query.trim();
      if (!cleanQuery) {
        showDefaultDiscovery();
        return;
      }

      defaultView.style.display = 'none';
      resultsView.style.display = 'block';
      typedQueryLabel.textContent = cleanQuery;

      const lower = cleanQuery.toLowerCase();

      const matchedAreas = searchDatabase.areas.filter(item =>
        item.name.toLowerCase().includes(lower)
      );

      const matchedWorkspaces = searchDatabase.workspaces.filter(item =>
        item.name.toLowerCase().includes(lower) || item.area.toLowerCase().includes(lower)
      );

      let html = '';

      if (matchedAreas.length > 0) {
        html += `<div class="result-group-label">Areas</div>`;
        matchedAreas.forEach(area => {
          html += `
            <div class="result-card" onclick="selectResult('${area.name} (${area.detail})')">
              <div>
                <div class="result-title">${area.name}</div>
                <div class="result-sub">${area.detail}</div>
              </div>
            </div>
          `;
        });
      }

      if (matchedWorkspaces.length > 0) {
        html += `<div class="result-group-label">Workspaces</div>`;
        matchedWorkspaces.forEach(ws => {
          html += `
            <div class="result-card" onclick="selectResult('${ws.name}')">
              <div>
                <div class="result-title">${ws.name}</div>
                <div class="result-sub">${ws.area}</div>
              </div>
              <span class="badge badge-blue">${ws.badge}</span>
            </div>
          `;
        });
      }

      if (matchedAreas.length === 0 && matchedWorkspaces.length === 0) {
        html = `
          <div class="result-card">
            <div>
              <div class="result-title">No exact matches found</div>
              <div class="result-sub">Try searching "Yaba" or "Yaba Tech Hub"</div>
            </div>
          </div>
        `;
      }

      dynamicResultsContainer.innerHTML = html;
    }

    // Listen to typing in Page 2 search input
    discoveryInput.addEventListener('input', (e) => {
      renderSearchResults(e.target.value);
    });

    // Clicking a Popular Area pill triggers Page 3 results for that area
    document.querySelectorAll('.area-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        const area = pill.getAttribute('data-area');
        discoveryInput.value = area;
        renderSearchResults(area);
      });
    });

    // Clicking a Recent Search triggers Page 3 results
    document.querySelectorAll('.recent-item').forEach(item => {
      item.addEventListener('click', (e) => {
        if (e.target.classList.contains('btn-remove-recent')) {
          item.remove();
          return;
        }
        const term = item.getAttribute('data-search');
        discoveryInput.value = term;
        renderSearchResults(term);
      });
    });

    // Clear all recent searches
    clearRecentBtn.addEventListener('click', () => {
      recentList.innerHTML = '<p style="font-size:12px; color:#71717a;">No recent searches</p>';
    });

    function selectResult(label) {
      alert(`opening details for: ${label}`);
    }