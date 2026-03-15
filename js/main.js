import { graphqlRequest } from "./graphql.js"
import { loadAudits } from "./audits.js"
import { loadSkills } from "./skills.js"
import { loadXP } from "./xp.js"
import { loadProfile } from "./profile.js"

const token = localStorage.getItem("token")

if (!token) {
  window.location.href = "index.html"
}

let userId = null

const buttons = document.querySelectorAll(".tab-btn")
const tabs = document.querySelectorAll(".tab-content")

const tabLoaders = {
  audits: loadAudits,
  skills: loadSkills,
  xp: loadXP,
  profile: loadProfile
}

buttons[0].classList.add("active")

buttons.forEach(button => {

  button.addEventListener("click", async () => {


    buttons.forEach(btn => btn.classList.remove("active"))
    button.classList.add("active")

    const tabName = button.dataset.tab

    tabs.forEach(tab => tab.classList.remove("active"))

    document.getElementById(tabName).classList.add("active")

    if (tabLoaders[tabName]) {
      await tabLoaders[tabName](userId)
    }


  })

})

// ----------------------
// Get current user id
// ----------------------

async function getUserId() {

  const query = `
{
  user {
    id
  }
}
`

  const data = await graphqlRequest(query)

  userId = data.data.user[0].id
}

init()

async function init() {

  await getUserId()

  await loadAudits(userId)

}

const logoutBtn = document.getElementById("logout")
if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    // Clear user session / token
    localStorage.removeItem("token")
    userId = null

    // Redirect to login page
    window.location.href = "/index.html"
  })
}