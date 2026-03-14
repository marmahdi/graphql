import { graphqlRequest } from "./graphql.js"

export async function loadSkills(userId) {
    const query = `
  {
    transaction(
      where: {
        userId: { _eq: ${userId} }
        type: { _like: "skill_%" }
      }
    ) {
      type
      amount
      object { name }
    }
  }
  `
    const data = await graphqlRequest(query)
    const transactions = data.data.transaction
    const skills = organizeSkills(transactions)

    displaySkills(skills)
    drawSkillsGraph(skills)
}

// skills.js

function organizeSkills(transactions) {
    const skills = {}
    transactions.forEach(t => {
        // Reverted: Keep the hyphen (e.g., "skill_front-end" becomes "FRONT-END")
        const skillName = t.type.replace("skill_", "").toUpperCase().trim()
        
        if (!skillName) return
        if (!skills[skillName]) {
            skills[skillName] = { amount: 0, projects: 0 }
        }
        skills[skillName].amount += t.amount || 0
        skills[skillName].projects += 1 
    })
    return skills
}

function displaySkills(skills) {
  const container = document.getElementById("skills-list")
  container.innerHTML = ""

  Object.entries(skills)
    .sort((a, b) => b[1].projects - a[1].projects)
    .forEach(([skill, data]) => {
      const div = document.createElement("div")
      div.className = "skill-item"
      const projectText = data.projects === 1 ? "project" : "projects" 
      div.innerHTML = `
        <strong>${skill}</strong>
        <span class="skill-count">${data.projects} ${projectText}</span>
      `
      container.appendChild(div)
    })
}

function drawSkillsGraph(skills) {
  const svg = document.getElementById("skills-chart");
  svg.innerHTML = ""; 

  const entries = Object.entries(skills)
    .sort((a, b) => b[1].amount - a[1].amount)
    .slice(0, 8); 

  const vSize = 500;
  svg.setAttribute("viewBox", `0 0 ${vSize} ${vSize}`);
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");

  // --- 1. TITLE ---
  const title = document.createElementNS("http://www.w3.org/2000/svg", "text");
  title.setAttribute("x", vSize / 2);
  title.setAttribute("y", 40); // Kept near top
  title.setAttribute("text-anchor", "middle");
  title.setAttribute("font-size", "24");
  title.setAttribute("font-weight", "700");
  title.setAttribute("fill", "#1a202c");
  title.textContent = "Skills Radar";
  svg.appendChild(title);

  // --- 2. COORDINATES (Increased spacing from title) ---
  const centerX = vSize / 2;
  const centerY = 290; // Pushed down to create more space from title
  const radius = 140;  // Slightly reduced to fit comfortably with multi-line labels
  const numSkills = entries.length;
  const angleStep = (Math.PI * 2) / numSkills;

  const topAmount = Math.max(...entries.map(([_, d]) => d.amount));
  const maxAmount = Math.ceil(topAmount * 1.1);

  // Background circles
  for (let i = 1; i <= 5; i++) {
    const r = (i / 5) * radius;
    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", centerX);
    circle.setAttribute("cy", centerY);
    circle.setAttribute("r", r);
    circle.setAttribute("stroke", "#edf2f7");
    circle.setAttribute("fill", "none");
    svg.appendChild(circle);
  }

  // Axes
  entries.forEach((_, i) => {
    const angle = i * angleStep - Math.PI / 2;
    const x = centerX + radius * Math.cos(angle);
    const y = centerY + radius * Math.sin(angle);
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", centerX);
    line.setAttribute("y1", centerY);
    line.setAttribute("x2", x);
    line.setAttribute("y2", y);
    line.setAttribute("stroke", "#edf2f7");
    svg.appendChild(line);
  });

  // Data Polygon
  const points = entries.map(([_, data], i) => {
    const angle = i * angleStep - Math.PI / 2;
    const r = (data.amount / maxAmount) * radius;
    const x = centerX + r * Math.cos(angle);
    const y = centerY + r * Math.sin(angle);
    return `${x},${y}`;
  }).join(" ");

  const polygon = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
  polygon.setAttribute("points", points);
  polygon.setAttribute("fill", "rgba(91, 111, 168, 0.25)");
  polygon.setAttribute("stroke", "#5b6fa8");
  polygon.setAttribute("stroke-width", "3");
  polygon.setAttribute("stroke-linejoin", "round");
  svg.appendChild(polygon);

  // --- 3. MULTI-LINE LABELS ---
  entries.forEach(([skill], i) => {
    const angle = i * angleStep - Math.PI / 2;
    const labelRadius = radius + 35;
    const x = centerX + labelRadius * Math.cos(angle);
    const y = centerY + labelRadius * Math.sin(angle);

    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("font-size", "12"); // Slightly smaller to accommodate hyphens
    text.setAttribute("font-weight", "700");
    text.setAttribute("fill", "#4a5568");

    // Split ONLY by space. This keeps "FRONT-END" as one word on one line.
    const words = skill.split(" "); 
    
    const lineHt = 14;
    const startY = words.length > 1 ? y - (lineHt * (words.length - 1)) / 2 : y;

    words.forEach((word, index) => {
      const tspan = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
      tspan.setAttribute("x", x);
      tspan.setAttribute("y", startY + (index * lineHt));
      
      const cos = Math.cos(angle);
      if (Math.abs(cos) < 0.1) tspan.setAttribute("text-anchor", "middle");
      else if (cos > 0) tspan.setAttribute("text-anchor", "start");
      else tspan.setAttribute("text-anchor", "end");

      tspan.textContent = word;
      text.appendChild(tspan);
    });
    svg.appendChild(text);
  });

}