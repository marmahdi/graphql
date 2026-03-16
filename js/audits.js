import { graphqlRequest } from "./graphql.js";

document.getElementById("audits").classList.add("active");

export async function loadAudits(userId) {
  const query = `{
    audit(
      where: { auditorId: { _eq: ${userId} } }
      order_by: { createdAt: asc }
    ) {
      id
      grade
      resultId
      createdAt
      endAt
      group {
        captainId
        captain { login }
        object { name }
      }
    }
  }`;

  const data = await graphqlRequest(query);
  const audits = data.data.audit;

  const filteredAudits = [];
  const seen = new Set(); // key = project-user-status

  let succeeded = 0, failed = 0, pending = 0, expired = 0;

  // audits.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  audits.forEach(audit => {
    const captainId = audit.group.captainId;
    if (captainId === userId) return;

    const project = audit.group.object.name;
    const user = audit.group.captain.login;

    const status = getAuditStatus(audit);

    const key = `${project}-${user}-${status}`;

    if (status !== "SUCCEEDED" && seen.has(key)) return;
    seen.add(key);

    filteredAudits.push({ ...audit, status });

    // Count for graph
    if (status === "SUCCEEDED") succeeded++;
    else if (status === "FAILED") failed++;
    else if (status === "PENDING") pending++;
    else if (status === "EXPIRED") expired++;
  });

  filteredAudits.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  displayAudits(filteredAudits);
  drawAuditGraph({ succeeded, failed, pending, expired });

  const ratioStats = await getAuditRatio(userId);
  displayAuditRatio(ratioStats);
}

// ----------------------
// audit ratio
// ----------------------
async function getAuditRatio(userId) {
  const query = `
  {
    up: transaction_aggregate(
      where: { userId: { _eq: ${userId} }, type: { _eq: "up" } }
    ) {
      aggregate { sum { amount } }
    }

    down: transaction_aggregate(
      where: { userId: { _eq: ${userId} }, type: { _eq: "down" } }
    ) {
      aggregate { sum { amount } }
    }
  }
  `;

  const data = await graphqlRequest(query);

  const up = data.data.up.aggregate.sum.amount || 0;
  const down = data.data.down.aggregate.sum.amount || 0;
  const ratio = down === 0 ? 0 : (up / down).toFixed(2);

  return { up, down, ratio };
}

function displayAuditRatio(stats) {
  const container = document.getElementById("audit-ratio");

  const done = stats.up;
  const received = stats.down;
  const total = done + received;

  const donePercent = total ? (done / total) * 100 : 0;
  const receivedPercent = total ? (received / total) * 100 : 0;

  const doneMB = (done / 1000000).toFixed(2);
  const receivedMB = (received / 1000000).toFixed(2);

  container.innerHTML = `
    <div>
      <p class="audit-title">Audit Ratio</p>
      <div class="audit-ratio-value">${stats.ratio}</div>
    </div>

    <div class="audit-progress-row">
      <div class="audit-progress-label">Done</div>
      <div class="audit-track">
        <div class="audit-fill done-fill" style="width:${donePercent}%"></div>
      </div>
      <div class="audit-progress-value">${doneMB} MB</div>
    </div>

    <div class="audit-progress-row">
      <div class="audit-progress-label">Received</div>
      <div class="audit-track">
        <div class="audit-fill received-fill" style="width:${receivedPercent}%"></div>
      </div>
      <div class="audit-progress-value">${receivedMB} MB</div>
    </div>
  `;
}

// ----------------------
// Display audits
// ----------------------
function displayAudits(audits) {
  const container = document.getElementById("audit-list");
  let total = 0;
  const rows = [];

  audits.forEach(audit => {
    const project = audit.group.object.name;
    const user = audit.group.captain.login;

    const status = audit.status

    const statusClass =
      status === "SUCCEEDED" ? "status-succeeded" :
      status === "FAILED" ? "status-failed" :
      status === "PENDING" ? "status-pending" :
      "status-expired";

    rows.push(`
      <div class="audit-row">
        <span>${project}</span>
        <span>${user}</span>
        <span class="status ${statusClass}">${status}</span>
      </div>
    `);

    total++;
  });

  container.innerHTML = `
    <div class="audit-header">
      <span class="audit-title">Performed Audits</span>
      <span class="audit-total">Total: ${total}</span>
    </div>
    ${rows.join("")}
  `;
}

function getAuditStatus(audit) {
  const now = new Date()

  if (audit.grade !== null) {
    return audit.grade >= 1 ? "SUCCEEDED" : "FAILED"
  }

  if (new Date(audit.endAt) < now) {
    return "EXPIRED"
  }

  return "PENDING"
}

// ----------------------
// Draw audits graph
// ----------------------
function drawAuditGraph(stats) {
  const colors = {
    "Succeeded": "#22b573",
    "Failed": "#e74c3c",
    "Pending": "#7c8aee",
    "Expired": "#f0a030"
  };

  const svg = document.getElementById("audit-chart");
  svg.innerHTML = "";

  const data = [
    { label: "Succeeded", value: stats.succeeded },
    { label: "Failed", value: stats.failed },
    { label: "Pending", value: stats.pending },
    { label: stats.expired !== undefined ? "Expired" : "", value: stats.expired }
  ].filter(d => d.label !== "");

  const max = Math.max(...data.map(d => d.value), 1);

  const width = 90;
  const spacing = 50;
  const height = 250;
  const topOffset = 100;
  const leftOffset = 50;

  const svgWidth = data.length * (width + spacing) + leftOffset * 2 - spacing;
  const svgHeight = height + topOffset + 70;
  /* svgWidth
  data.length: Number of bars to draw.
  (width + spacing): Total horizontal space occupied by one bar plus the gap after it.
  data.length * (width + spacing): Total width for all bars plus gaps.
  + leftOffset * 2: Adds margin on both sides (left and right).
  - spacing: Adjusts for the last extra spacing added after the last bar (since after the last bar, no need for extra spacing).
  */

  svg.setAttribute("viewBox", `0 0 ${svgWidth} ${svgHeight}`);
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");

  //Delete any fixed pixel dimensions for responsivity
  svg.removeAttribute("width");
  svg.removeAttribute("height");

  //title
  const title = document.createElementNS("http://www.w3.org/2000/svg", "text");
  title.setAttribute("x", svgWidth / 2);
  title.setAttribute("y", 30);
  title.setAttribute("text-anchor", "middle"); //center the text horizontally
  title.setAttribute("font-size", "20");
  title.setAttribute("font-weight", "600");
  title.setAttribute("fill", "#344055");
  title.textContent = "Audits Overview";
  svg.appendChild(title);

  data.forEach((d, i) => {
    const barHeight = (d.value / max) * height;
    if (barHeight <= 0) return; //skip if the bar height is zero

    const x = leftOffset + i * (width + spacing);
    const y = topOffset + (height - barHeight);
    const radius = Math.min(12, barHeight / 2);

    const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    rect.setAttribute("x", x);
    rect.setAttribute("y", y);
    rect.setAttribute("width", width);
    rect.setAttribute("height", barHeight);
    rect.setAttribute("fill", colors[d.label]);
    rect.setAttribute("rx", radius);
    rect.setAttribute("ry", radius);
    svg.appendChild(rect);

    const cover = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    cover.setAttribute("x", x);
    cover.setAttribute("y", y + barHeight - radius);
    cover.setAttribute("width", width);
    cover.setAttribute("height", radius);
    cover.setAttribute("fill", colors[d.label]);
    svg.appendChild(cover);

    const value = document.createElementNS("http://www.w3.org/2000/svg", "text");
    value.setAttribute("x", x + width / 2);
    value.setAttribute("y", y - 12);
    value.setAttribute("text-anchor", "middle");
    value.setAttribute("font-size", "16");
    value.setAttribute("font-weight", "600");
    value.textContent = d.value;
    svg.appendChild(value);

    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", x + width / 2);
    label.setAttribute("y", topOffset + height + 25);
    label.setAttribute("text-anchor", "middle");
    label.setAttribute("font-size", "15");
    label.setAttribute("font-weight", "500");
    label.textContent = d.label;
    svg.appendChild(label);
  });
}