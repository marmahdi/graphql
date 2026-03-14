// profile.js
import { graphqlRequest } from "./graphql.js"

export async function loadProfile(userId) {

  const query = `
  {
    user(where: { id: { _eq: ${userId} } }) {
      id
      login
      attrs
    }
  }
  `

  const data = await graphqlRequest(query)

  const user = data.data.user[0]

  if (!user) return

  processProfile(user)
}

function processProfile(user) {

  const attrs = user.attrs || {}

  // Combine address fields
  const address = `
House: ${safe(attrs.addressStreet)}, Road: ${safe(attrs.addressComplementStreet)},
Block ${safe(attrs.addressPostalCode)}, City: ${safe(attrs.addressCity)}

`.trim()

  // Combine emergency contact info
  const emergencyContact = attrs.emergencyAffiliation || "-"
    ? `Relationship: ${safe(attrs.emergencyAffiliation)}, Name: ${safe(attrs.emergencyFirstName)} ${safe(attrs.emergencyLastName)}, Phone: ${safe(attrs.emergencyTel)}`
    : "-"

  const profileData = {
    username: user.login,
    id: user.id,

    fullName: safe(attrs.firstName) + " " + safe(attrs.lastName),

    phone: safe(attrs.PhoneNumber),

    cpr: safe(attrs.CPRnumber),

    gender: safe(attrs.genders),

    dob: formatDate(attrs.dateOfBirth),

    country: safe(attrs.country),

    placeOfBirth: safe(attrs.placeOfBirth),

    qualification: safe(attrs.qualification),

    degree: safe(attrs.Degree),

    graduation: safe(attrs.graddate),

    employment: safe(attrs.employment),

    company: safe(attrs.jobtitle),

    address: address,

    emergencyContact: emergencyContact

  }

  displayProfile(profileData)
}

function displayProfile(data) {
  // Set avatar based on gender (Keeping your original logic)
  const avatarImg = document.querySelector(".avatar img");
  if (data.gender.toLowerCase() === "male") {
    avatarImg.src = "/images/m-avatar.png";
  } else if (data.gender.toLowerCase() === "female") {
    avatarImg.src = "/images/f-avatar.png";
  } else {
    avatarImg.src = "/avatar.png";
  }

  document.getElementById("profile-fullname").textContent = data.fullName || "-";
  document.getElementById("profile-username").textContent = data.username || "-";
  document.getElementById("profile-id").textContent = `Student ID #${data.id}`;

  const container = document.getElementById("profile-info");
  container.innerHTML = "";

  // 1. Define the icons mapping (Pure SVG strings)
  const icons = {
    "Phone": '<svg viewBox="0 0 24 24"><path d="M6.62,10.79C8.06,13.62 10.38,15.94 13.21,17.38L15.41,15.18C15.69,14.9 16.08,14.82 16.43,14.93C17.55,15.3 18.75,15.5 20,15.5A1,1 0 0,1 21,16.5V20A1,1 0 0,1 20,21A17,17 0 0,1 3,4A1,1 0 0,1 4,3H7.5A1,1 0 0,1 8.5,4C8.5,5.25 8.7,6.45 9.07,7.57C9.18,7.92 9.1,8.31 8.82,8.59L6.62,10.79Z"/></svg>',
    "CPR": '<svg viewBox="0 0 24 24"><path d="M20,4H4A2,2 0 0,0 2,6V18A2,2 0 0,0 4,20H20A2,2 0 0,0 22,18V6A2,2 0 0,0 20,4M20,18H4V12H20V18M20,8H4V6H20V8M5,14H9V16H5V14Z"/></svg>',
    "Gender": '<svg viewBox="0 0 24 24"><path d="M12,4A4,4 0 0,1 16,8A4,4 0 0,1 12,12A4,4 0 0,1 8,8A4,4 0 0,1 12,4M12,14C16.42,14 20,15.79 20,18V20H4V18C4,15.79 7.58,14 12,14Z"/></svg>',
    "Date of Birth": '<svg viewBox="0 0 24 24"><path d="M19,19H5V8H19M16,1V3H8V1H6V3H5C3.89,3 3,3.89 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5C21,3.89 20.1,3 19,3H18V1M17,12H12V17H17V12Z"/></svg>',
    "Country": '<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm7.93 9h-3.95a15.7 15.7 0 0 0-1.38-5.03A8.01 8.01 0 0 1 19.93 11zM12 4c1.07 1.57 1.86 3.54 2.18 5.97H9.82C10.14 7.54 10.93 5.57 12 4zM4.07 13h3.95c.2 2.09.83 4.04 1.77 5.67A8.01 8.01 0 0 1 4.07 13zm3.95-2H4.07a8.01 8.01 0 0 1 5.72-5.67C8.85 6.96 8.22 8.91 8.02 11zm1.8 2h4.36c-.32 2.43-1.11 4.4-2.18 5.97-1.07-1.57-1.86-3.54-2.18-5.97zm4.39 5.67c.94-1.63 1.57-3.58 1.77-5.67h3.95a8.01 8.01 0 0 1-5.72 5.67z"/></svg>',
    "Place of Birth": '<svg viewBox="0 0 24 24"><path d="M12,2C8.13,2 5,5.13 5,9C5,14.25 12,22 12,22C12,22 19,14.25 19,9C19,5.13 15.87,2 12,2M12,11.5A2.5,2.5 0 0,1 9.5,9A2.5,2.5 0 0,1 12,6.5A2.5,2.5 0 0,1 14.5,9A2.5,2.5 0 0,1 12,11.5Z"/></svg>',
    "Academic Qualification": '<svg viewBox="0 0 24 24"><path d="M12 2L8.5 8H3l4.5 4L5.5 19 12 15.5 18.5 19l-2-7L21 8h-5.5L12 2zm0 11.3l-3.76 2 1-3.88L6.3 9h3.95L12 5.6 13.75 9h3.95l-2.94 2.42 1 3.88L12 13.3z"/></svg>',
    "Degree": '<svg viewBox="0 0 24 24"><path d="M21 6H3v12h18V6zm-2 10H5V8h14v8zM7 10h6v2H7zm0 3h10v2H7z"/></svg>',
    "Date of Graduation": '<svg viewBox="0 0 24 24"><path d="M12,3L1,9L12,15L21,10.09V17H23V9M5,13.18V17.18L12,21L19,17.18V13.18L12,17L5,13.18Z"/></svg>',
    "Employment Status": '<svg viewBox="0 0 24 24"><path d="M10,2H14A2,2 0 0,1 16,4V6H20A2,2 0 0,1 22,8V19A2,2 0 0,1 20,21H4A2,2 0 0,1 2,19V8A2,2 0 0,1 4,6H8V4A2,2 0 0,1 10,2M14,6V4H10V6H14Z"/></svg>',
    "Company / Job Title": '<svg viewBox="0 0 24 24"><path d="M18,15H16V17H18M18,11H16V13H18M20,19H12V17H14V15H12V13H14V11H12V9H20M10,7H8V5H10M10,11H8V9H10M10,15H8V13H10M10,19H8V17H10M6,7H4V5H6M6,11H4V9H6M6,15H4V13H6M6,19H4V17H6M12,7V3H2V21H22V7H12Z"/></svg>'
  };

  // 2. Separate standard fields from Address/Emergency
  const gridFields = [
    ["Phone", data.phone],
    ["Date of Birth", data.dob],
    ["Country", data.country],
    ["CPR", data.cpr],
    ["Gender", data.gender],
    ["Place of Birth", data.placeOfBirth],
    ["Academic Qualification", data.qualification],
    ["Degree", data.degree],
    ["Date of Graduation", data.graduation],
    ["Employment Status", data.employment],
    ["Company / Job Title", data.company]
  ];

  // 3. Create the Grid Section
  const gridContainer = document.createElement("div");
  gridContainer.className = "profile-main-grid";

  gridFields.forEach(([label, value]) => {
    const card = document.createElement("div");
    card.className = "info-card";
    card.innerHTML = `
      <div class="card-icon">${icons[label] || ''}</div>
      <div class="card-content">
        <div class="card-label">${label}</div>
        <div class="card-value">${value}</div>
      </div>
    `;
    gridContainer.appendChild(card);
  });
  container.appendChild(gridContainer);

  // 4. Create the Bottom Section (Address & Emergency)
  const bottomSection = document.createElement("div");
  bottomSection.className = "profile-bottom-section";

  // Address Card
  const addrCard = document.createElement("div");
  addrCard.className = "large-info-card address-card";
  const addrParts = data.address !== "-" ? data.address.split(',').map(s => s.trim()) : ["-"];
  addrCard.innerHTML = `
    <div class="large-card-header">
      <svg viewBox="0 0 24 24"><path d="M10,20V14H14V20H19V12H22L12,3L2,12H5V20H10Z"/></svg>
      <h2>Address</h2>
    </div>
    <div class="list-container">
      ${addrParts.map((p, i) => `<div class="list-item"><span class="dot dot-blue-${i + 1}"></span>${p}</div>`).join('')}
    </div>

        <svg class="card-wave" viewBox="0 0 1440 320" preserveAspectRatio="none"><path fill="#e6ebf6" fill-opacity="1" d="M0,224L80,213.3C160,203,320,181,480,181.3C640,181,800,203,960,181.3C1120,160,1280,96,1360,64L1440,32L1440,320L1360,320C1280,320,1120,320,960,320C800,320,640,320,480,320C320,320,160,320,80,320L0,320Z"></path></svg>

  `;

  // Emergency Card
  const emgCard = document.createElement("div");
  emgCard.className = "large-info-card emergency-card";
  const emgParts = data.emergencyContact !== "-" ? data.emergencyContact.split(',').map(s => s.trim()) : ["-"];
  emgCard.innerHTML = `
    <div class="large-card-header">
      <svg viewBox="0 0 24 24" style="fill: #e67e22;"><path d="M13,14H11V10H13M13,18H11V16H13M1,21H23L12,2L1,21Z"/></svg>
      <h2>Emergency Contact</h2>
    </div>
    <div class="list-container">
      ${emgParts.map((p, i) => `<div class="list-item"><span class="dot dot-orange-${i + 1}"></span>${p}</div>`).join('')}
    </div>

<svg class="card-wave" viewBox="0 0 1440 320" preserveAspectRatio="none">
    <defs>
        <!-- x2="100%" y2="0%" ensures a strong horizontal transition -->
        <linearGradient id="grad-grey-clear" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" style="stop-color:#94a3b8; stop-opacity:1" /> <!-- Deep Slate Grey -->
            <stop offset="100%" style="stop-color:#f8fafc; stop-opacity:1" /> <!-- Very Light Grey -->
        </linearGradient>
    </defs>
    <path fill="url(#grad-grey-clear)" d="M0,160L60,170.7C120,181,240,203,360,192C480,181,600,139,720,133.3C840,128,960,160,1080,144C1200,128,1320,64,1380,32L1440,0L1440,320L1380,320C1320,320,1200,320,1080,320C960,320,840,320,720,320C600,320,480,320,360,320C240,320,120,320,60,320L0,320Z"></path>
</svg>  `;

  bottomSection.appendChild(addrCard);
  bottomSection.appendChild(emgCard);
  container.appendChild(bottomSection);
}

function safe(v) {
  return v || "-"
}

function formatDate(date) {
  if (!date) return "-"
  const d = new Date(date)
  return isNaN(d) ? "-" : d.toLocaleDateString()
}


    // <svg class="card-wave" viewBox="0 0 1440 320" preserveAspectRatio="none">
    // <defs>
    //         <linearGradient id="grad-grey" x1="0%" y1="0%" x2="100%" y2="100%">
    //             <stop offset="0%" style="stop-color:#e8e4e8;stop-opacity:1" />
    //             <stop offset="100%" style="stop-color:#f2f2f7;stop-opacity:1" />
    //         </linearGradient>
    //     </defs>
    //     <path fill="url(#grad-grey)" d="M0,192L48,181.3C96,171,192,149,288,165.3C384,181,480,235,576,250.7C672,267,768,245,864,208C960,171,1056,117,1152,90.7C1248,64,1344,64,1392,64L1440,64L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path></svg>
        
