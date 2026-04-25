/* =========================
   GRAPH DATA
========================= */

const nodes = {
  Firewall: {
    label: "FIREWALL",
    risk: 4,
    icon: "assets/icons/firewall.png",
    neighbors: ["Web", "User", "Admin"]
  },
  Web: {
    label: "WEB SERVER",
    risk: 7,
    icon: "3.png",
    neighbors: ["Firewall", "App", "Database"]
  },
  App: {
    label: "APP SERVER",
    risk: 8,
    icon: "2.png",
    neighbors: ["Web", "User", "Database"]
  },
  Database: {
    label: "DATABASE",
    risk: 9,
    icon: "1.png",
    neighbors: ["Web", "App", "Admin"]
  },
  Admin: {
    label: "ADMIN PC",
    risk: 6,
    icon: "assets/icons/admin-pc.png",
    neighbors: ["Firewall", "Database"]
  },
  User: {
    label: "USER PC",
    risk: 5,
    icon: "2.png",
    neighbors: ["Firewall", "App"]
  }
};

/* =========================
   STATE
========================= */

let visited = new Set();
let traversalResult = [];
let traversalPath = [];
let isRunning = false;
let isPaused = false;

/* =========================
   DOM ELEMENTS
========================= */

const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resetBtn = document.getElementById("resetBtn");
const startNodeSelect = document.getElementById("startNode");
const scannerLog = document.getElementById("scannerLog");
const topRiskList = document.getElementById("topRiskList");
const logTitle = document.getElementById("logTitle");

const bellBtn = document.getElementById("bellBtn");
const howPopup = document.getElementById("howPopup");
const closePopup = document.getElementById("closePopup");

/* =========================
   UTILITIES
========================= */

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function updateNodeCount() {
  const totalNodes = Object.keys(nodes).length;

  if (logTitle) {
    logTitle.innerHTML = `SCANNER LOG <span>(visited nodes: ${visited.size}/${totalNodes})</span>`;
  }
}

function edgeId(a, b) {
  const direct = `edge-${a}-${b}`;
  const reverse = `edge-${b}-${a}`;

  if (document.getElementById(direct)) return direct;
  if (document.getElementById(reverse)) return reverse;

  return null;
}

function addLog(message, className = "") {
  if (!scannerLog) return;

  const line = document.createElement("div");
  line.textContent = message;

  if (className) line.className = className;

  scannerLog.appendChild(line);
  scannerLog.scrollTop = scannerLog.scrollHeight;
}

async function waitWhilePaused() {
  while (isPaused) {
    await delay(150);
  }
}

/* =========================
   GRAPH UI
========================= */

function setCurrentNode(nodeName) {
  document.querySelectorAll(".node").forEach((node) => {
    node.classList.remove("current");
  });

  const nodeElement = document.getElementById(`node-${nodeName}`);
  if (nodeElement) nodeElement.classList.add("current");
}

function markVisited(nodeName) {
  const nodeElement = document.getElementById(`node-${nodeName}`);
  if (!nodeElement) return;

  nodeElement.classList.add("visited");

  if (nodes[nodeName].risk >= 8) {
    nodeElement.classList.add("high");
  }
}

function highlightEdge(from, to) {
  const id = edgeId(from, to);
  if (!id) return;

  const edge = document.getElementById(id);
  if (edge) edge.classList.add("active-edge");
}

/* =========================
   DFS LOGIC
========================= */

async function dfs(nodeName, parentName = null) {
  await waitWhilePaused();

  if (visited.has(nodeName)) return;

  visited.add(nodeName);
  traversalResult.push(nodeName);
  traversalPath.push(nodes[nodeName].label);

  updateNodeCount();

  if (parentName) {
    highlightEdge(parentName, nodeName);
    addLog(`Move to ${nodes[nodeName].label}`, "log-move");
    await delay(550);
  }

  setCurrentNode(nodeName);
  markVisited(nodeName);

  const logClass = nodes[nodeName].risk >= 8 ? "log-risk" : "log-visit";
  addLog(`Visit ${nodes[nodeName].label} | Risk ${nodes[nodeName].risk}`, logClass);

  await delay(1000);

  for (const neighbor of nodes[nodeName].neighbors) {
    await waitWhilePaused();

    if (!visited.has(neighbor)) {
      await dfs(neighbor, nodeName);

      await waitWhilePaused();
      setCurrentNode(nodeName);
      addLog(`Backtrack to ${nodes[nodeName].label}`, "log-back");
      await delay(650);
    }
  }
}

/* =========================
   MISSION CONTROLS
========================= */

async function startMission() {
  if (isRunning) return;

  resetMission();

  isRunning = true;
  isPaused = false;

  if (pauseBtn) pauseBtn.textContent = "PAUSE";

  const startNode = startNodeSelect ? startNodeSelect.value : "Firewall";

  addLog(`Start at ${nodes[startNode].label}`, "log-start");

  await dfs(startNode);

  document.querySelectorAll(".node").forEach((node) => {
    node.classList.remove("current");
  });

  addLog("", "");
  addLog("Path Summary:", "log-summary-title");
  addLog(traversalPath.join(" → "), "log-summary");
  addLog("", "");
  addLog("DFS Completed.", "log-done");

  showTopRisk();

  const missionComplete = document.getElementById("missionComplete");
  if (missionComplete) {
    missionComplete.classList.add("show");
    launchConfetti();

    setTimeout(() => {
      missionComplete.classList.remove("show");
    }, 2400);
  }

  isRunning = false;
}

function pauseMission() {
  if (!isRunning) return;

  isPaused = !isPaused;

  if (pauseBtn) {
    pauseBtn.textContent = isPaused ? "RESUME" : "PAUSE";
  }
}

function resetMission() {
  visited = new Set();
  traversalResult = [];
  traversalPath = [];
  isRunning = false;
  isPaused = false;

  updateNodeCount();

  if (pauseBtn) pauseBtn.textContent = "PAUSE";
  if (scannerLog) scannerLog.innerHTML = "";

  document.querySelectorAll(".node").forEach((node) => {
    node.classList.remove("current", "visited", "high");
  });

  document.querySelectorAll(".graph-lines line").forEach((line) => {
    line.classList.remove("active-edge");
  });

  if (topRiskList) {
    topRiskList.innerHTML = `<p class="empty-result">Run DFS to reveal results.</p>`;
  }
}

/* =========================
   TOP RISK RESULT
========================= */

function showTopRisk() {
  if (!topRiskList) return;

  const sorted = [...traversalResult]
    .map((name) => ({
      name,
      label: nodes[name].label,
      risk: nodes[name].risk,
      icon: nodes[name].icon
    }))
    .sort((a, b) => b.risk - a.risk)
    .slice(0, 3);

  topRiskList.innerHTML = "";

  sorted.forEach((item, index) => {
    const row = document.createElement("div");
    row.className = "risk-item";

    row.innerHTML = `
      <div class="risk-rank">${index + 1}</div>
      <img src="${item.icon}" alt="${item.label}">
      <div class="risk-name">${item.label}</div>
      <div class="risk-score">${item.risk}</div>
    `;

    topRiskList.appendChild(row);
  });
}

/* =========================
   POPUPS
========================= */

if (bellBtn && howPopup) {
  bellBtn.addEventListener("click", () => {
    howPopup.classList.add("show");
  });
}

if (closePopup && howPopup) {
  closePopup.addEventListener("click", () => {
    howPopup.classList.remove("show");
  });
}

if (howPopup) {
  howPopup.addEventListener("click", (event) => {
    if (event.target === howPopup) {
      howPopup.classList.remove("show");
    }
  });
}

function openDfsInfo() {
  const popup = document.getElementById("dfsInfoPopup");
  if (popup) popup.classList.add("show");
}

function closeDfsInfo() {
  const popup = document.getElementById("dfsInfoPopup");
  if (popup) popup.classList.remove("show");
}

/* =========================
   NAVIGATION
========================= */

function goToMission() {
  window.location.href = "mission.html";
}

/* =========================
   CONFETTI EFFECT
========================= */

function launchConfetti() {
  const layer = document.getElementById("confettiLayer");
  if (!layer) return;

  layer.innerHTML = "";

  const colors = ["#39ff75", "#ffd21f", "#38bdf8", "#ef4444", "#a855f7", "#ffffff"];

  for (let i = 0; i < 70; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti";
    piece.style.left = Math.random() * 100 + "vw";
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.animationDelay = Math.random() * 0.5 + "s";
    piece.style.animationDuration = 1.5 + Math.random() * 1.2 + "s";

    layer.appendChild(piece);
  }
}

/* =========================
   HEADER TYPING EFFECT
========================= */

const titleText = "DFS CYBER RISK SCANNER";
const subtitleText = "Depth-First Search network risk simulation";

let i = 0;
let j = 0;

function typeTitle() {
  const title = document.getElementById("title");
  if (!title) return;

  if (i < titleText.length) {
    title.innerHTML += titleText.charAt(i);
    i++;
    setTimeout(typeTitle, 50);
  } else {
    typeSubtitle();
  }
}

function typeSubtitle() {
  const subtitle = document.getElementById("subtitle");
  if (!subtitle) return;

  if (j < subtitleText.length) {
    subtitle.innerHTML += subtitleText.charAt(j);
    j++;
    setTimeout(typeSubtitle, 30);
  }
}

/* =========================
   ENTER OVERLAY EFFECT
========================= */

window.addEventListener("load", () => {
  const textEl = document.getElementById("enterText");
  const overlay = document.getElementById("enterOverlay");

  if (!textEl || !overlay) return;

  const text = "> entering system...";
  let index = 0;

  function type() {
    if (index < text.length) {
      textEl.textContent += text.charAt(index);
      index++;
      setTimeout(type, 40);
    } else {
      setTimeout(() => {
        overlay.classList.add("fade-out");
      }, 400);
    }
  }

  type();

  setTimeout(() => {
    overlay.style.display = "none";
  }, 1500);
});

/* =========================
   EVENT LISTENERS
========================= */

if (startBtn) startBtn.addEventListener("click", startMission);
if (pauseBtn) pauseBtn.addEventListener("click", pauseMission);
if (resetBtn) resetBtn.addEventListener("click", resetMission);

/* =========================
   INITIAL LOAD
========================= */

window.addEventListener("load", () => {
  updateNodeCount();
  typeTitle();
});