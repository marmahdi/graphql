import { graphqlRequest } from "./graphql.js"

export async function loadXP(userId) {

  const query = `
{
  transaction(
    where: {
      userId: { _eq: ${userId} }
      type: { _eq: "xp" }
      _or: [
        { object: { type: { _in: ["project", "piscine"] } } },
        {
          object: { type: { _eq: "exercise" } }
          path: { _nlike: "%piscine%" }
        }
      ]
    }
    order_by: { createdAt: asc }
  ) {
    amount
    objectId
    createdAt
    path
    object {
      name
      type
    }
  }

  result(
    where: {
      userId: { _eq: ${userId} }
      grade: { _gte: 1 }
    }
  ) {
    objectId
  }

  progress(
    where: {
      userId: { _eq: ${userId} }
      grade: { _gte: 1 }
    }
  ) {
    objectId
  }
}
`

  const data = await graphqlRequest(query)

  const transactions = data.data.transaction
  const results = data.data.result
  const progress = data.data.progress

  // all passed project IDs
  const passedIds = new Set([
    ...results.map(r => r.objectId),
    ...progress.map(p => p.objectId)
  ])

  // remove failed projects
  const validTransactions = transactions.filter(t => {

    if (t.amount <= 0) return false

    const type = t.object?.type

    // exercises are always valid
    if (type === "exercise") return true

    // project/piscine must exist in passed results
    return passedIds.has(t.objectId)

  })

  processXP(validTransactions)

}

function processXP(transactions) {

  const now = new Date()
  const weekAgo = new Date()
  weekAgo.setDate(now.getDate() - 7)

  let totalXP = 0
  let weekXP = 0

  const xpProgress = []

  transactions.forEach(t => {

    if (t.amount <= 0) return

    totalXP += t.amount

    const date = new Date(t.createdAt)

    if (date >= weekAgo) {
      weekXP += t.amount
    }

    xpProgress.push({
      date,
      xp: totalXP
    })

  })

  displayXPStats(totalXP, weekXP)

  drawXPGraph(xpProgress)

}

function displayXPStats(total, week) {

  const totalKB = (total / 1000).toFixed(0)
  const weekKB = (week / 1000).toFixed(0)

  document.getElementById("total-xp").textContent = `${totalKB} KB`
  document.getElementById("week-xp").textContent = `${weekKB} KB`

}

function drawXPGraph(data) {
  const svg = document.getElementById("xp-chart");
  if (!svg || data.length === 0) return;
  svg.innerHTML = "";

  // 1. Establish a logical coordinate system (ViewBox)
  // This allows the graph to scale perfectly on any screen size.
  const vWidth = 1000;
  const vHeight = 420;
  svg.setAttribute("viewBox", `0 0 ${vWidth} ${vHeight}`);
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");

  const padding = { top: 70, right: 50, bottom: 60, left: 90 };
  const chartW = vWidth - padding.left - padding.right;
  const chartH = vHeight - padding.top - padding.bottom;

  const maxXP = Math.max(...data.map(d => d.xp));
  const maxKB = Math.ceil((maxXP / 1000) / 100) * 100;
  const maxXPScaled = maxKB * 1000;

  const startDate = data[0].date;
  const endDate = data[data.length - 1].date;
  const timeRange = endDate - startDate || 1;

  const gridLines = maxKB / 100;

  // ---------- TITLE ----------
  const title = document.createElementNS("http://www.w3.org/2000/svg", "text");
  title.setAttribute("x", vWidth / 2);
  title.setAttribute("y", 35);
  title.setAttribute("text-anchor", "middle");
  title.setAttribute("font-size", "22");
  title.setAttribute("fill", "#1a202c");
  title.setAttribute("font-weight", "700");
  title.textContent = "XP Earned Over Time";
  svg.appendChild(title);

  // ---------- HORIZONTAL GRID & Y-AXIS LABELS ----------
  for (let i = 0; i <= gridLines; i++) {
    const y = padding.top + chartH - (i / gridLines) * chartH;

    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", padding.left);
    line.setAttribute("x2", padding.left + chartW);
    line.setAttribute("y1", y);
    line.setAttribute("y2", y);
    line.setAttribute("stroke", "#e0e0e0");
    line.setAttribute("stroke-width", "1.5");
    svg.appendChild(line);

    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", padding.left - 10);
    label.setAttribute("y", y + 4);
    label.setAttribute("text-anchor", "end");
    label.setAttribute("font-size", "13");
    label.setAttribute("fill", "#718096");
    label.textContent = `${i * 100} KB`;
    svg.appendChild(label);
  }

  // ---------- AXES ----------
  const xAxis = document.createElementNS("http://www.w3.org/2000/svg", "line");
  xAxis.setAttribute("x1", padding.left);
  xAxis.setAttribute("x2", padding.left + chartW);
  xAxis.setAttribute("y1", padding.top + chartH);
  xAxis.setAttribute("y2", padding.top + chartH);
  xAxis.setAttribute("stroke", "#4a5568");
  xAxis.setAttribute("stroke-width", "2");
  svg.appendChild(xAxis);

  const yAxis = document.createElementNS("http://www.w3.org/2000/svg", "line");
  yAxis.setAttribute("x1", padding.left);
  yAxis.setAttribute("x2", padding.left);
  yAxis.setAttribute("y1", padding.top);
  yAxis.setAttribute("y2", padding.top + chartH);
  yAxis.setAttribute("stroke", "#4a5568");
  yAxis.setAttribute("stroke-width", "2");
  svg.appendChild(yAxis);

  // ---------- X AXIS MARKERS ----------
  const ticks = 5;
  for (let i = 0; i <= ticks; i++) {
    const ratio = i / ticks;
    const x = padding.left + ratio * chartW;
    const date = new Date(startDate.getTime() + ratio * timeRange);

    const tick = document.createElementNS("http://www.w3.org/2000/svg", "line");
    tick.setAttribute("x1", x);
    tick.setAttribute("x2", x);
    tick.setAttribute("y1", padding.top + chartH);
    tick.setAttribute("y2", padding.top + chartH + 7);
    tick.setAttribute("stroke", "#4a5568");
    svg.appendChild(tick);

    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", x);
    label.setAttribute("y", padding.top + chartH + 22);
    label.setAttribute("text-anchor", "middle");
    label.setAttribute("font-size", "13");
    label.setAttribute("fill", "#344055");
    label.textContent = date.toLocaleDateString(undefined, {
      month: "short",
      year: "numeric",
    });
    svg.appendChild(label);
  }

  // ---------- AREA UNDER LINE ----------
  const areaPoints = [
    `${padding.left},${padding.top + chartH}`,
    ...data.map(d => {
      const x = padding.left + ((d.date - startDate) / timeRange) * chartW;
      const y = padding.top + chartH - (d.xp / maxXPScaled) * chartH;
      return `${x},${y}`;
    }),
    `${padding.left + chartW},${padding.top + chartH}`,
  ].join(" ");

  const area = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
  area.setAttribute("points", areaPoints);
  area.setAttribute("fill", "#5b6fa8");
  area.setAttribute("opacity", "0.18");
  svg.appendChild(area);

  // ---------- LINE ----------
  const points = data.map(d => {
    const x = padding.left + ((d.date - startDate) / timeRange) * chartW;
    const y = padding.top + chartH - (d.xp / maxXPScaled) * chartH;
    return `${x},${y}`;
  }).join(" ");

  const polyline = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
  polyline.setAttribute("points", points);
  polyline.setAttribute("fill", "none");
  polyline.setAttribute("stroke", "#5b6fa8");
  polyline.setAttribute("stroke-width", "3.5");
  polyline.setAttribute("stroke-linejoin", "round");
  polyline.setAttribute("stroke-linecap", "round");
  svg.appendChild(polyline);

  // ---------- DATA POINTS ----------
  data.forEach(d => {
    const x = padding.left + ((d.date - startDate) / timeRange) * chartW;
    const y = padding.top + chartH - (d.xp / maxXPScaled) * chartH;

    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", x);
    circle.setAttribute("cy", y);
    circle.setAttribute("r", 5);
    circle.setAttribute("fill", "#5b6fa8");
    svg.appendChild(circle);
  });
}