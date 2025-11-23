// State Management
const state = {
  currentUser: null,
  posts: [],
  filteredPosts: [],
  searchQuery: "",
  sortBy: "latest",
  isDarkMode: false,
}

// Initialize App
document.addEventListener("DOMContentLoaded", () => {
  loadTheme()
  checkLoggedInUser()
  setupEventListeners()
})

// Setup Event Listeners
function setupEventListeners() {
  // Auth Forms
  document.getElementById("loginForm").addEventListener("submit", handleLogin)
  document.getElementById("signupForm").addEventListener("submit", handleSignup)

  // Post Creation
  document.getElementById("createPostForm").addEventListener("submit", handleCreatePost)

  // Search and Filter
  document.getElementById("searchInput").addEventListener("input", handleSearch)
  document.getElementById("sortSelect").addEventListener("change", handleSort)

  // Theme Toggle
  document.getElementById("themeToggle").addEventListener("click", toggleTheme)

  // Logout
  document.getElementById("logoutBtn").addEventListener("click", handleLogout)
}

// Authentication Functions
function handleLogin(e) {
  e.preventDefault()
  const email = document.getElementById("loginEmail").value.trim()
  const password = document.getElementById("loginPassword").value.trim()

  // Demo admin account
  if (email === "admin" && password === "admin123") {
    state.currentUser = { name: "Admin", email: "admin@demo.com" }
    saveUserSession()
    showFeed()
    return
  }

  // Check if user exists in localStorage
  const users = JSON.parse(localStorage.getItem("users")) || []
  const user = users.find((u) => u.email === email && u.password === password)

  if (user) {
    state.currentUser = { name: user.name, email: user.email }
    saveUserSession()
    showFeed()
  } else {
    alert("Invalid email or password")
  }
}

function handleSignup(e) {
  e.preventDefault()
  const name = document.getElementById("signupName").value.trim()
  const email = document.getElementById("signupEmail").value.trim()
  const password = document.getElementById("signupPassword").value.trim()
  const confirmPassword = document.getElementById("signupConfirmPassword").value.trim()

  if (password !== confirmPassword) {
    alert("Passwords do not match")
    return
  }

  if (password.length < 6) {
    alert("Password must be at least 6 characters")
    return
  }

  const users = JSON.parse(localStorage.getItem("users")) || []
  if (users.find((u) => u.email === email)) {
    alert("Email already registered")
    return
  }

  users.push({ name, email, password })
  localStorage.setItem("users", JSON.stringify(users))

  state.currentUser = { name, email }
  saveUserSession()
  showFeed()
}

function toggleAuthForm(e) {
  e.preventDefault()
  document.getElementById("loginForm").classList.toggle("active")
  document.getElementById("signupForm").classList.toggle("active")
  document.getElementById("loginEmail").value = ""
  document.getElementById("loginPassword").value = ""
  document.getElementById("signupName").value = ""
  document.getElementById("signupEmail").value = ""
  document.getElementById("signupPassword").value = ""
  document.getElementById("signupConfirmPassword").value = ""
}

function saveUserSession() {
  localStorage.setItem("currentUser", JSON.stringify(state.currentUser))
}

function checkLoggedInUser() {
  const savedUser = localStorage.getItem("currentUser")
  if (savedUser) {
    state.currentUser = JSON.parse(savedUser)
    loadPosts()
    showFeed()
  }
}

function handleLogout() {
  if (confirm("Are you sure you want to logout?")) {
    state.currentUser = null
    localStorage.removeItem("currentUser")
    document.getElementById("feedContainer").classList.add("hidden")
    document.getElementById("authContainer").classList.remove("hidden")
    resetAuthForms()
  }
}

function resetAuthForms() {
  document.getElementById("loginForm").classList.add("active")
  document.getElementById("signupForm").classList.remove("active")
  document.getElementById("loginForm").reset()
  document.getElementById("signupForm").reset()
}

// UI Display Functions
function showFeed() {
  document.getElementById("authContainer").classList.add("hidden")
  document.getElementById("feedContainer").classList.remove("hidden")
  document.getElementById("welcomeText").textContent = `Welcome, ${state.currentUser.name}!`
  loadPosts()
  renderPosts()
}

// Post Functions
function handleCreatePost(e) {
  e.preventDefault()
  const content = document.getElementById("postContent").value.trim()
  const imageUrl = document.getElementById("postImageUrl").value.trim()

  if (!content) {
    alert("Please write something in your post")
    return
  }

  const post = {
    id: Date.now(),
    author: state.currentUser.name,
    content,
    imageUrl: imageUrl || null,
    timestamp: new Date().toISOString(),
    likes: [],
  }

  state.posts.unshift(post)
  savePosts()
  document.getElementById("createPostForm").reset()
  renderPosts()
}

function deletePost(postId) {
  if (!confirm("Are you sure you want to delete this post?")) return

  state.posts = state.posts.filter((p) => p.id !== postId)
  savePosts()
  renderPosts()
}

function toggleLike(postId) {
  const post = state.posts.find((p) => p.id === postId)
  if (!post) return

  const userEmail = state.currentUser.email
  const likeIndex = post.likes.indexOf(userEmail)

  if (likeIndex > -1) {
    post.likes.splice(likeIndex, 1)
  } else {
    post.likes.push(userEmail)
  }

  savePosts()
  renderPosts()
}

function addEmoji(emoji) {
  const textarea = document.getElementById("postContent")
  textarea.value += emoji
  textarea.focus()
}

// Search and Filter
function handleSearch(e) {
  state.searchQuery = e.target.value.toLowerCase()
  renderPosts()
}

function handleSort(e) {
  state.sortBy = e.target.value
  renderPosts()
}

function filterAndSortPosts() {
  const filtered = state.posts.filter((post) => post.content.toLowerCase().includes(state.searchQuery))

  // Sort
  if (state.sortBy === "latest") {
    filtered.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
  } else if (state.sortBy === "oldest") {
    filtered.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
  } else if (state.sortBy === "mostLiked") {
    filtered.sort((a, b) => b.likes.length - a.likes.length)
  }

  return filtered
}

// Render Functions
function renderPosts() {
  const feed = document.getElementById("postsFeed")
  const filtered = filterAndSortPosts()

  if (filtered.length === 0) {
    feed.innerHTML = '<p class="empty-state">No posts found.</p>'
    return
  }

  feed.innerHTML = filtered.map((post) => createPostElement(post)).join("")
}

function createPostElement(post) {
  const userEmail = state.currentUser.email
  const isLiked = post.likes.includes(userEmail)
  const timeago = getTimeAgo(new Date(post.timestamp))
  const canDelete = post.author === state.currentUser.name || state.currentUser.email === "admin@demo.com"

  return `
    <div class="post-card">
      <div class="post-header">
        <div>
          <strong>${escapeHtml(post.author)}</strong>
          <p class="post-time">${timeago}</p>
        </div>
        ${canDelete ? `<button class="post-delete-btn" onclick="deletePost(${post.id})" title="Delete post">🗑️</button>` : ""}
      </div>
      <div class="post-content">${escapeHtml(post.content)}</div>
      ${post.imageUrl ? `<img src="${escapeHtml(post.imageUrl)}" alt="Post image" class="post-image" onerror="this.classList.add('error')">` : ""}
      <div class="post-actions">
        <button class="like-btn ${isLiked ? "liked" : ""}" onclick="toggleLike(${post.id})">
          ${isLiked ? "❤️" : "🤍"} <span>${post.likes.length}</span>
        </button>
      </div>
    </div>
  `
}

// Utility Functions
function getTimeAgo(date) {
  const seconds = Math.floor((new Date() - date) / 1000)
  const intervals = {
    year: 31536000,
    month: 2592000,
    week: 604800,
    day: 86400,
    hour: 3600,
    minute: 60,
  }

  for (const [key, value] of Object.entries(intervals)) {
    const interval = Math.floor(seconds / value)
    if (interval >= 1) {
      return `${interval} ${key}${interval > 1 ? "s" : ""} ago`
    }
  }
  return "just now"
}

function escapeHtml(text) {
  const map = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  }
  return text.replace(/[&<>"']/g, (m) => map[m])
}

// Theme Functions
function toggleTheme() {
  state.isDarkMode = !state.isDarkMode
  saveTheme()
  applyTheme()
}

function loadTheme() {
  const savedTheme = localStorage.getItem("theme")
  if (savedTheme) {
    state.isDarkMode = JSON.parse(savedTheme)
    applyTheme()
  }
}

function saveTheme() {
  localStorage.setItem("theme", JSON.stringify(state.isDarkMode))
}

function applyTheme() {
  if (state.isDarkMode) {
    document.body.classList.add("dark-mode")
    document.getElementById("themeToggle").textContent = "☀️"
  } else {
    document.body.classList.remove("dark-mode")
    document.getElementById("themeToggle").textContent = "🌙"
  }
}

// Storage Functions
function savePosts() {
  localStorage.setItem("posts", JSON.stringify(state.posts))
}

function loadPosts() {
  const savedPosts = localStorage.getItem("posts")
  state.posts = savedPosts ? JSON.parse(savedPosts) : []
}
