const form = document.getElementById("login-form")

form.addEventListener("submit", async (e) => {
  e.preventDefault()

  const usernameInput = document.getElementById("username")
  const passwordInput = document.getElementById("password")

  const username = usernameInput.value.trim()
  const password = passwordInput.value.trim()

  if (!username || !password) {
    setError("Username and password are required.")
    return
  }

  const credentials = btoa(`${username}:${password}`) //encoding: Base64 format, used for basic authentication

  try {

    // send credintials to the api endpoint
    const response = await fetch("https://learn.reboot01.com/api/auth/signin", {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`
      }
    })

    if (!response.ok) {
      setError("Invalid credentials. Please try again.")
      return
    }

    const token = await response.json() //parsing the JSON response

    localStorage.setItem("token", token) //for future authenticated requests

    window.location.href = "profile.html"

  } catch (error) {
    setError("Network error. Please try again.")
  }

})

if (localStorage.getItem("token")) {
  window.location.href = "profile.html"
}

document.getElementById("username").addEventListener("input", () => setError())
document.getElementById("password").addEventListener("input", () => setError())

function setError(message = "") {
  const error = document.getElementById("login-error");
  
  error.textContent = message;
}