const form = document.getElementById("login-form")

form.addEventListener("submit", async (e) => {
  e.preventDefault()

  const usernameInput = document.getElementById("username")
  const passwordInput = document.getElementById("password")

  const username = usernameInput.value.trim()
  const password = passwordInput.value.trim()

  /* ---------- FRONTEND VALIDATION ---------- */

  if (!username || !password) {
    showError("Username and password are required.")
    return
  }

  const credentials = btoa(`${username}:${password}`)

  try {

    const response = await fetch("https://learn.reboot01.com/api/auth/signin", {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`
      }
    })

    if (!response.ok) {
      showError("Invalid credentials. Please try again.")
      return
    }

    const token = await response.json()

    localStorage.setItem("token", token)

    window.location.href = "profile.html"

  } catch (error) {
    showError("Network error. Please try again.")
  }

})

if (localStorage.getItem("token")) {
  window.location.href = "profile.html"
}

document.getElementById("username").addEventListener("input", clearError)
document.getElementById("password").addEventListener("input", clearError)

function clearError() {
  const error = document.getElementById("login-error")
  error.textContent = ""
}

function showError(message) {

  let error = document.getElementById("login-error")

  if (!error) {
    error = document.createElement("p")
    error.id = "login-error"
    error.style.color = "red"
    form.appendChild(error)
  }

  error.textContent = message
}