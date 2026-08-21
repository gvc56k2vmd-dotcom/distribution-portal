const params = new URLSearchParams(window.location.search);

const state = {
  authed: params.has("preview"),
  route: params.get("view") || "dashboard",
  query: "",
  region: "all",
  status: "all",
  selectedAgent: null,
  toast: "",
};

const formatMoney = (value) =>
  "R " + value.toLocaleString("en-ZA", { minimumFractionDigits: 0 });

const agents = [
  { id: "A-1042", name: "Thabo Mokoena", region: "Soweto", status: "active", sales: 186400, target: 180000, lastActive: "12 min ago", phone: "082 441 2291" },
  { id: "A-1108", name: "Aisha Patel", region: "Sandton", status: "active", sales: 241900, target: 220000, lastActive: "4 min ago", phone: "083 902 1184" },
  { id: "A-0981", name: "Sipho Dlamini", region: "Durban", status: "onboarding", sales: 18400, target: 90000, lastActive: "Yesterday", phone: "071 334 8802" },
  { id: "A-1211", name: "Lerato Molefe", region: "Pretoria", status: "active", sales: 154750, target: 160000, lastActive: "31 min ago", phone: "076 221 0944" },
  { id: "A-0876", name: "Nomsa Khumalo", region: "Cape Town", status: "active", sales: 198220, target: 175000, lastActive: "1 hr ago", phone: "072 118 5530" },
  { id: "A-1320", name: "Kagiso Ndlovu", region: "Johannesburg", status: "active", sales: 132800, target: 150000, lastActive: "22 min ago", phone: "081 667 4412" },
  { id: "A-0774", name: "Fatima Abrahams", region: "Cape Town", status: "inactive", sales: 42100, target: 140000, lastActive: "12 days ago", phone: "074 990 2218" },
  { id: "A-1402", name: "Pieter van Wyk", region: "Bloemfontein", status: "active", sales: 97850, target: 110000, lastActive: "8 min ago", phone: "082 330 7715" },
  { id: "A-1518", name: "Zanele Mhlongo", region: "Nelspruit", status: "onboarding", sales: 6200, target: 80000, lastActive: "2 hrs ago", phone: "079 441 2286" },
  { id: "A-1188", name: "Mandla Sithole", region: "Polokwane", status: "active", sales: 121440, target: 120000, lastActive: "17 min ago", phone: "073 228 4419" },
];

const products = [
  { name: "Airtime", desc: "Prepaid airtime denominations from R5 to R250 for all major MNOs.", volume: "42%", commission: "4.2%", sku: 18 },
  { name: "Data bundles", desc: "Daily, weekly and monthly data packs for MTN, Vodacom, Telkom and Cell C.", volume: "31%", commission: "5.0%", sku: 24 },
  { name: "Airtime Credit (ACS)", desc: "Micro airtime and data advances recovered on the next recharge.", volume: "19%", commission: "6.5%", sku: 8 },
  { name: "Nano credit", desc: "Small-ticket mobile loans for eligible prepaid customers.", volume: "5%", commission: "7.0%", sku: 4 },
  { name: "Micro insurance", desc: "Funeral and device cover sold at the agent till.", volume: "2%", commission: "8.5%", sku: 3 },
  { name: "Digital content", desc: "VAS packs including entertainment, gaming and learning subscriptions.", volume: "1%", commission: "9.0%", sku: 6 },
];

const sales = [
  { time: "09:14", agent: "Aisha Patel", product: "Data 2GB weekly", amount: 79, channel: "USSD", status: "settled" },
  { time: "09:11", agent: "Thabo Mokoena", product: "Airtime R50", amount: 50, channel: "App", status: "settled" },
  { time: "09:08", agent: "Nomsa Khumalo", product: "ACS R20 advance", amount: 20, channel: "IVR", status: "settled" },
  { time: "08:57", agent: "Mandla Sithole", product: "Airtime R100", amount: 100, channel: "USSD", status: "settled" },
  { time: "08:49", agent: "Lerato Molefe", product: "Data 1GB daily", amount: 29, channel: "App", status: "pending" },
  { time: "08:41", agent: "Kagiso Ndlovu", product: "Nano credit R150", amount: 150, channel: "App", status: "settled" },
  { time: "08:33", agent: "Pieter van Wyk", product: "Airtime R20", amount: 20, channel: "USSD", status: "settled" },
  { time: "08:22", agent: "Aisha Patel", product: "Funeral cover monthly", amount: 49, channel: "App", status: "settled" },
];

const week = [
  { d: "Sat", v: 62 },
  { d: "Sun", v: 48 },
  { d: "Mon", v: 91 },
  { d: "Tue", v: 84 },
  { d: "Wed", v: 97 },
  { d: "Thu", v: 88 },
  { d: "Fri", v: 76 },
];

const regions = [
  { name: "Gauteng", progress: 92, sales: 842100 },
  { name: "KwaZulu-Natal", progress: 78, sales: 311400 },
  { name: "Western Cape", progress: 86, sales: 274900 },
  { name: "Limpopo", progress: 71, sales: 121440 },
  { name: "Free State", progress: 64, sales: 97850 },
  { name: "Mpumalanga", progress: 41, sales: 6200 },
];

const icon = (name) => {
  const paths = {
    dashboard: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
    agents: '<circle cx="9" cy="8" r="3"/><path d="M4 18c.8-3 2.8-5 5-5s4.2 2 5 5"/><circle cx="16" cy="8" r="2.4"/><path d="M14 18c.4-2 1.6-3.4 3.2-3.8"/>',
    products: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M12 12V4"/><path d="M4 8l8 4 8-4"/>',
    float: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18"/><circle cx="15" cy="14" r="1.4"/>',
    sales: '<path d="M4 16l5-5 4 3 7-8"/><path d="M14 6h6v6"/>',
    targets: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>',
  };
  return `<svg viewBox="0 0 24 24">${paths[name]}</svg>`;
};

function showToast(message) {
  state.toast = message;
  render();
  setTimeout(() => {
    state.toast = "";
    render();
  }, 2200);
}

function filteredAgents() {
  return agents.filter((agent) => {
    const q = state.query.toLowerCase();
    const matchesQuery = !q || agent.name.toLowerCase().includes(q) || agent.id.toLowerCase().includes(q);
    const matchesRegion = state.region === "all" || agent.region === state.region;
    const matchesStatus = state.status === "all" || agent.status === state.status;
    return matchesQuery && matchesRegion && matchesStatus;
  });
}

function loginView() {
  return `
    <section class="login">
      <div class="login-panel">
        <div>
          <img class="login-mark" src="assets/logo.png" alt="IMS Ventures" />
          <div class="login-kicker">Agent network</div>
          <h1>Distribution Portal</h1>
          <p>Recruit, onboard and manage distribution agents selling airtime, data, ACS and nano financial services across the IMS network.</p>
        </div>
        <div class="login-stats">
          <div class="login-stat"><b>248</b><span>Active agents</span></div>
          <div class="login-stat"><b>R 1.8m</b><span>MTD sales</span></div>
          <div class="login-stat"><b>84%</b><span>Target hit</span></div>
        </div>
      </div>
      <div class="login-form-wrap">
        <form class="login-card" id="login-form">
          <h2>Sign in</h2>
          <p class="hint">Use any email to preview the mock. No password is stored.</p>
          <div class="field">
            <label for="email">Work email</label>
            <input id="email" type="email" placeholder="mmokoka@imsglobalventures.com" value="mmokoka@imsglobalventures.com" />
          </div>
          <div class="field">
            <label for="password">Password</label>
            <input id="password" type="password" value="preview" />
          </div>
          <button class="btn btn-primary btn-block" type="submit">Open portal</button>
          <div class="demo-note">This is a local design preview with sample agent, float and sales data.</div>
        </form>
      </div>
    </section>
  `;
}

function shell(title, subtitle, body) {
  const nav = [
    ["dashboard", "Overview"],
    ["agents", "Agents"],
    ["products", "Products"],
    ["float", "Float"],
    ["sales", "Sales ledger"],
    ["targets", "Targets"],
  ];
  return `
    <div class="shell">
      <aside class="sidebar">
        <div class="brand"><img src="assets/logo.png" alt="IMS Ventures" /></div>
        <div class="nav-label">Network</div>
        ${nav
          .map(
            ([id, label]) => `
          <button class="nav-btn ${state.route === id ? "active" : ""}" data-route="${id}">
            ${icon(id)} ${label}
          </button>`
          )
          .join("")}
        <div class="sidebar-foot">
          <div class="user-chip">
            <div class="avatar">MM</div>
            <div>
              <strong>Mondli Mokoka</strong>
              <small>Trade Development · Super User</small>
            </div>
          </div>
        </div>
      </aside>
      <div class="main">
        <header class="topbar">
          <div>
            <h1 class="page-title">${title}</h1>
            <p class="page-sub">${subtitle}</p>
          </div>
          <div class="top-actions">
            <button class="btn btn-ghost" data-action="allocate">Allocate float</button>
            <button class="btn btn-primary" data-action="recruit">Recruit agent</button>
          </div>
        </header>
        <div class="content">${body}</div>
      </div>
    </div>
    ${state.selectedAgent ? agentModal() : ""}
    ${state.toast ? `<div class="toast">${state.toast}</div>` : ""}
  `;
}

function dashboardView() {
  const active = agents.filter((a) => a.status === "active").length;
  const mtd = agents.reduce((sum, a) => sum + a.sales, 0);
  const body = `
    <div class="grid kpis">
      <article class="card kpi"><div class="label">Active agents</div><div class="value">${active}</div><div class="delta up">+6 this month</div></article>
      <article class="card kpi"><div class="label">MTD sales</div><div class="value">${formatMoney(mtd)}</div><div class="delta up">+12.4% vs last month</div></article>
      <article class="card kpi"><div class="label">Float on hand</div><div class="value">R 428,600</div><div class="delta down">12 agents below threshold</div></article>
      <article class="card kpi"><div class="label">Target attainment</div><div class="value">84%</div><div class="delta up">Gauteng leading</div></article>
    </div>
    <div class="grid split" style="margin-top:18px">
      <section class="card panel">
        <h3>Sales this week · R '000</h3>
        <div class="bars">
          ${week
            .map(
              (day) => `
            <div class="bar-col">
              <div class="bar" style="height:${day.v}%"></div>
              <span>${day.d}</span>
            </div>`
            )
            .join("")}
        </div>
      </section>
      <section class="card panel">
        <h3>Top agents</h3>
        ${agents
          .slice()
          .sort((a, b) => b.sales - a.sales)
          .slice(0, 5)
          .map(
            (agent) => `
          <div class="agent-row" style="grid-template-columns:1fr auto auto">
            <div>
              <strong>${agent.name}</strong>
              <div class="page-sub">${agent.region}</div>
            </div>
            <div>${formatMoney(agent.sales)}</div>
            <span class="pill ${agent.status}">${agent.status}</span>
          </div>`
          )
          .join("")}
      </section>
    </div>
  `;
  return shell("Overview", "Friday, 21 August 2026 · Southern Africa network", body);
}

function agentsView() {
  const rows = filteredAgents();
  const regionsList = [...new Set(agents.map((a) => a.region))];
  const body = `
    <div class="toolbar">
      <input id="search" placeholder="Search agent or ID" value="${state.query}" />
      <select id="region">
        <option value="all">All regions</option>
        ${regionsList.map((r) => `<option ${state.region === r ? "selected" : ""} value="${r}">${r}</option>`).join("")}
      </select>
      <select id="status">
        <option value="all">All statuses</option>
        <option value="active" ${state.status === "active" ? "selected" : ""}>Active</option>
        <option value="onboarding" ${state.status === "onboarding" ? "selected" : ""}>Onboarding</option>
        <option value="inactive" ${state.status === "inactive" ? "selected" : ""}>Inactive</option>
      </select>
    </div>
    <section class="card table-wrap">
      <table class="table">
        <thead>
          <tr>
            <th>Agent</th>
            <th>Region</th>
            <th>Status</th>
            <th>MTD sales</th>
            <th>Target</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map((agent) => {
              const pct = Math.round((agent.sales / agent.target) * 100);
              return `
                <tr>
                  <td>
                    <strong>${agent.name}</strong>
                    <div class="page-sub">${agent.id} · ${agent.phone}</div>
                  </td>
                  <td>${agent.region}</td>
                  <td><span class="pill ${agent.status}">${agent.status}</span></td>
                  <td>${formatMoney(agent.sales)}</td>
                  <td>
                    <div>${pct}%</div>
                    <div class="progress"><span style="width:${Math.min(pct, 100)}%"></span></div>
                  </td>
                  <td><button class="linkish" data-agent="${agent.id}">View</button></td>
                </tr>`;
            })
            .join("")}
        </tbody>
      </table>
    </section>
  `;
  return shell("Agents", `${rows.length} in this view · recruitment, onboarding and performance`, body);
}

function productsView() {
  const body = `
    <div class="grid product-grid">
      ${products
        .map(
          (product) => `
        <article class="card product">
          <div class="icon">${icon("products")}</div>
          <h3>${product.name}</h3>
          <p>${product.desc}</p>
          <div class="meta"><span>${product.sku} SKUs</span><span>${product.volume} of volume</span></div>
          <div class="meta" style="margin-top:8px"><span>Agent commission</span><strong>${product.commission}</strong></div>
        </article>`
        )
        .join("")}
    </div>
  `;
  return shell("Products", "Airtime, data, ACS and nano financial services sold through the agent channel", body);
}

function floatView() {
  const body = `
    <div class="grid two-col">
      <section class="card float-hero">
        <div class="label">Available master float</div>
        <div class="value">R 428,600</div>
        <p style="opacity:.8;margin:12px 0 0">Threshold alerts fire when an agent wallet falls below R 2,500.</p>
      </section>
      <section class="card panel">
        <h3>Wallets needing top-up</h3>
        ${agents
          .filter((a) => a.status === "active")
          .slice(0, 5)
          .map(
            (agent) => `
          <div class="agent-row" style="grid-template-columns:1fr auto">
            <div>
              <strong>${agent.name}</strong>
              <div class="page-sub">${agent.region}</div>
            </div>
            <button class="btn btn-primary" data-action="allocate">Top up</button>
          </div>`
          )
          .join("")}
      </section>
    </div>
  `;
  return shell("Float", "Master wallet, agent allocations and low-balance alerts", body);
}

function salesView() {
  const body = `
    <section class="card table-wrap">
      <table class="table">
        <thead>
          <tr>
            <th>Time</th>
            <th>Agent</th>
            <th>Product</th>
            <th>Channel</th>
            <th>Amount</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${sales
            .map(
              (row) => `
            <tr>
              <td>${row.time}</td>
              <td>${row.agent}</td>
              <td>${row.product}</td>
              <td>${row.channel}</td>
              <td>${formatMoney(row.amount)}</td>
              <td><span class="pill ${row.status === "settled" ? "active" : "onboarding"}">${row.status}</span></td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>
    </section>
  `;
  return shell("Sales ledger", "Today’s channel mix across USSD, app and IVR", body);
}

function targetsView() {
  const body = `
    <section class="card panel">
      <h3>August regional targets</h3>
      ${regions
        .map(
          (region) => `
        <div class="region-row">
          <strong>${region.name}</strong>
          <div class="progress"><span style="width:${region.progress}%"></span></div>
          <span>${region.progress}%</span>
        </div>`
        )
        .join("")}
    </section>
  `;
  return shell("Targets", "Monthly attainment by region against the TDR scorecard", body);
}

function agentModal() {
  const agent = agents.find((a) => a.id === state.selectedAgent);
  if (!agent) return "";
  const pct = Math.round((agent.sales / agent.target) * 100);
  return `
    <div class="modal-back" data-close="1">
      <div class="modal">
        <h3>${agent.name}</h3>
        <p class="hint">${agent.id} · ${agent.region} · ${agent.phone}</p>
        <div class="grid kpis" style="grid-template-columns:1fr 1fr 1fr">
          <article class="card kpi"><div class="label">MTD sales</div><div class="value" style="font-size:22px">${formatMoney(agent.sales)}</div></article>
          <article class="card kpi"><div class="label">Target</div><div class="value" style="font-size:22px">${pct}%</div></article>
          <article class="card kpi"><div class="label">Last active</div><div class="value" style="font-size:22px">${agent.lastActive}</div></article>
        </div>
        <div class="modal-actions">
          <button class="btn btn-ghost" data-close="1">Close</button>
          <button class="btn btn-primary" data-action="allocate">Allocate float</button>
        </div>
      </div>
    </div>
  `;
}

function currentView() {
  if (!state.authed) return loginView();
  switch (state.route) {
    case "agents":
      return agentsView();
    case "products":
      return productsView();
    case "float":
      return floatView();
    case "sales":
      return salesView();
    case "targets":
      return targetsView();
    default:
      return dashboardView();
  }
}

function render() {
  document.getElementById("app").innerHTML = currentView();
}

function bind() {
  document.addEventListener("submit", (event) => {
    if (event.target.id === "login-form") {
      event.preventDefault();
      state.authed = true;
      render();
    }
  });

  document.addEventListener("click", (event) => {
    const routeBtn = event.target.closest("[data-route]");
    if (routeBtn) {
      state.route = routeBtn.dataset.route;
      state.selectedAgent = null;
      render();
      return;
    }
    const agentBtn = event.target.closest("[data-agent]");
    if (agentBtn) {
      state.selectedAgent = agentBtn.dataset.agent;
      render();
      return;
    }
    if (event.target.closest("[data-close]")) {
      state.selectedAgent = null;
      render();
      return;
    }
    const action = event.target.closest("[data-action]");
    if (action) {
      const messages = {
        allocate: "Float allocation queued for the selected wallet.",
        recruit: "Recruitment form opened. New agents start in onboarding.",
      };
      showToast(messages[action.dataset.action]);
    }
  });

  document.addEventListener("input", (event) => {
    if (event.target.id === "search") {
      state.query = event.target.value;
      render();
      const search = document.getElementById("search");
      if (search) {
        search.focus();
        search.setSelectionRange(state.query.length, state.query.length);
      }
    }
  });

  document.addEventListener("change", (event) => {
    if (event.target.id === "region") state.region = event.target.value;
    if (event.target.id === "status") state.status = event.target.value;
    if (event.target.id === "region" || event.target.id === "status") render();
  });
}

bind();
render();
