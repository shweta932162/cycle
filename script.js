// EmailJS Configuration
(function() {
    emailjs.init("4SWJCKNWE973a-ztP");
})();

const EMAILJS_SERVICE_ID = 'service_bm62p8u';
const EMAILJS_WELCOME_TEMPLATE_ID = 'template_hr19hcp';
const EMAILJS_PASSWORD_TEMPLATE_ID = 'template_x1erwji';

async function sendEmailEmailJS(toEmail, subject, htmlContent, templateType, userName = '', userId = '', password = '') {
    // Check if EmailJS credentials are configured
    if (!EMAILJS_SERVICE_ID || !EMAILJS_WELCOME_TEMPLATE_ID || !EMAILJS_PASSWORD_TEMPLATE_ID) {
        console.log('EmailJS not fully configured. Email sending simulated.');
        console.log(`Simulated email to: ${toEmail}`);
        console.log(`Subject: ${subject}`);
        console.log(`Content: ${htmlContent}`);
        return true;
    }

    let templateID;
    let templateParams = {
        email: toEmail, // This matches {{email}} in your template
        user_name: userName,
        user_id: userId,
        user_email: toEmail
    };

    if (templateType === 'welcome') {
        templateID = EMAILJS_WELCOME_TEMPLATE_ID;
    } else if (templateType === 'password') {
        templateID = EMAILJS_PASSWORD_TEMPLATE_ID;
        templateParams.user_password = password;
    } else {
        console.error('Unknown email template type:', templateType);
        return false;
    }

    try {
        console.log('Attempting to send email via EmailJS...');
        console.log('Template ID:', templateID);
        console.log('Template Params:', JSON.stringify(templateParams, null, 2));
        
        const response = await emailjs.send(EMAILJS_SERVICE_ID, templateID, templateParams);

        console.log('Email sent successfully via EmailJS!');
        console.log('Response status:', response.status);
        console.log('Response text:', response.text);
        return true;
    } catch (error) {
        console.error('Error sending email via EmailJS:', error);
        console.log('Email sending simulated due to error');
        return true;
    }
}

// --- User Management with localStorage ---

function getUsers() {
    const users = localStorage.getItem("users");
    return users ? JSON.parse(users) : [];
}

function saveUsers(users) {
    localStorage.setItem("users", JSON.stringify(users));
}

function generateUserId(firstName, lastName) {
    const baseId = `${firstName.toLowerCase()}${lastName.toLowerCase()}`.replace(/\s/g, "");
    let userId = baseId;
    let counter = 1;
    const existingUsers = getUsers();
    while (existingUsers.some(user => user.userId === userId)) {
        userId = `${baseId}${counter}`;
        counter++;
    }
    return userId;
}

function hashPassword(password) {
    // A simple, client-side hash for demonstration. NOT secure for production.
    // In a real app, passwords should be hashed on the server.
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
        const char = password.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash |= 0; // Convert to 32bit integer
    }
    return hash.toString();
}

// --- Progress Tracking Functions ---

// Get user progress data from localStorage (user-specific)
function getUserProgress() {
    const currentUser = localStorage.getItem("currentUser");
    if (!currentUser) {
        // If no user is logged in, return default empty progress
        return {
            totalDistance: 0,
            totalDuration: 0,
            totalCO2Saved: 0,
            totalCO2Generated: 0,
            ecoPoints: 0,
            level: 0,
            journeysCompleted: 0,
            journeyHistory: []
        };
    }
    
    const user = JSON.parse(currentUser);
    const progressKey = `userProgress_${user.userId}`;
    const progress = localStorage.getItem(progressKey);
    return progress ? JSON.parse(progress) : {
        totalDistance: 0,
        totalDuration: 0,
        totalCO2Saved: 0,
        totalCO2Generated: 0,
        ecoPoints: 0,
        level: 0,
        journeysCompleted: 0,
        journeyHistory: []
    };
}

// Save user progress data to localStorage (user-specific)
function saveUserProgress(progressData) {
    const currentUser = localStorage.getItem("currentUser");
    if (!currentUser) {
        console.log("No user logged in, cannot save progress");
        return;
    }
    
    const user = JSON.parse(currentUser);
    const progressKey = `userProgress_${user.userId}`;
    localStorage.setItem(progressKey, JSON.stringify(progressData));
    console.log("User progress saved for user:", user.userId, progressData);
}

// Update progress when a journey is completed
function updateProgress(distance, duration) {
    console.log("Updating progress with:", { distance, duration });
    
    const progress = getUserProgress();
    const distanceInKm = parseFloat(distance);
    const durationInMinutes = parseFloat(duration);
    
    // Update totals
    progress.totalDistance += distanceInKm;
    progress.totalDuration += durationInMinutes;
    progress.totalCO2Saved += Math.round(distanceInKm * 100); // 100g per km
    progress.totalCO2Generated += Math.round(distanceInKm * 5); // 5g per km for bike manufacturing & maintenance
    progress.ecoPoints += 1; // 1 point per journey
    progress.journeysCompleted += 1;
    
    // Calculate level (10 points per level)
    progress.level = Math.floor(progress.ecoPoints / 10);
    
    // Add to journey history
    progress.journeyHistory.push({
        date: new Date().toISOString(),
        distance: distanceInKm,
        duration: durationInMinutes,
        co2Saved: Math.round(distanceInKm * 100)
    });
    
    // Keep only last 50 journeys
    if (progress.journeyHistory.length > 50) {
        progress.journeyHistory = progress.journeyHistory.slice(-50);
    }
    
    saveUserProgress(progress);
    updateProgressDisplay();
    
    console.log("Progress updated successfully:", progress);
    return progress;
}

// Update the progress display on the UI
function updateProgressDisplay() {
    const progress = getUserProgress();
    
    // Update CO2 amount
    const co2Element = document.getElementById("co2Amount");
    if (co2Element) {
        co2Element.textContent = progress.totalCO2Saved.toLocaleString();
    }
    
    // Update carbon generated amount
    const carbonGeneratedElement = document.getElementById("carbonGenerated");
    if (carbonGeneratedElement) {
        carbonGeneratedElement.textContent = progress.totalCO2Generated.toLocaleString();
    }
    
    // Update level and eco points
    const levelElement = document.getElementById("userLevel");
    const ecoPointsElement = document.getElementById("ecoPoints");
    if (levelElement) {
        levelElement.textContent = progress.level;
    }
    if (ecoPointsElement) {
        ecoPointsElement.textContent = progress.ecoPoints;
    }
    
    // Update progress bar
    const progressFill = document.getElementById("progressFill");
    const progressText = document.getElementById("progressText");
    if (progressFill && progressText) {
        const pointsInCurrentLevel = progress.ecoPoints % 10;
        const progressPercentage = (pointsInCurrentLevel / 10) * 100;
        progressFill.style.width = progressPercentage + "%";
        progressText.textContent = `${pointsInCurrentLevel}/10 points to next level`;
    }
    
    // Update profile page stats if visible
    updateProfileStats(progress);
    
    console.log("Progress display updated");
}

// Update profile page statistics
function updateProfileStats(progress) {
    const totalCO2Element = document.getElementById("totalCO2Saved");
    const totalDistanceElement = document.getElementById("totalDistance");
    const totalDurationElement = document.getElementById("totalDuration");
    const ecoLevelElement = document.getElementById("ecoLevel");
    
    if (totalCO2Element) {
        totalCO2Element.textContent = progress.totalCO2Saved.toLocaleString() + "g";
    }
    
    if (totalDistanceElement) {
        totalDistanceElement.textContent = progress.totalDistance.toFixed(1) + " km";
    }
    
    if (totalDurationElement) {
        const hours = Math.floor(progress.totalDuration / 60);
        const minutes = Math.round(progress.totalDuration % 60);
        totalDurationElement.textContent = `${hours}h ${minutes}m`;
    }
    
    if (ecoLevelElement) {
        const levelNames = ["Beginner", "Explorer", "Eco Warrior", "Planet Saver", "Climate Hero"];
        const levelIndex = Math.min(progress.level, levelNames.length - 1);
        ecoLevelElement.textContent = levelNames[levelIndex];
    }
}

// Generate achievement image using Canvas API
function generateAchievementImage() {
    const progress = getUserProgress();
    const currentUser = localStorage.getItem("currentUser");
    const canvas = document.getElementById("achievementCanvas");
    const ctx = canvas.getContext("2d");
    
    // Get user information
    let userInfo = null;
    if (currentUser) {
        userInfo = JSON.parse(currentUser);
    }
    
    // Set canvas size to 800x800 (1:1 ratio)
    canvas.width = 800;
    canvas.height = 800;
    
    // Clear canvas
    ctx.clearRect(0, 0, 800, 800);
    
    // Background gradient
    const gradient = ctx.createLinearGradient(0, 0, 800, 800);
    gradient.addColorStop(0, "#667eea");
    gradient.addColorStop(1, "#764ba2");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 800, 800);
    
    // White overlay for better text visibility
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.fillRect(50, 50, 700, 700);
    
    // Title
    ctx.fillStyle = "#333";
    ctx.font = "bold 48px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🚴‍♂️ ECO ACHIEVEMENT", 400, 130);
    
    // User Information Section (if logged in)
    if (userInfo) {
        ctx.font = "18px Arial, sans-serif";
        ctx.fillStyle = "#4a5568";
        ctx.fillText("User ID: " + userInfo.userId, 400, 170);
        ctx.fillText("Email: " + userInfo.email, 400, 195);
        const memberSince = new Date(userInfo.createdAt).toLocaleDateString();
        ctx.fillText("Member Since: " + memberSince, 400, 220);
    }
    
    // Subtitle
    ctx.font = "24px Arial, sans-serif";
    ctx.fillStyle = "#666";
    ctx.fillText("My Environmental Impact", 400, 260);
    
    // CO2 Saved
    ctx.fillStyle = "#48bb78";
    ctx.font = "bold 64px Arial, sans-serif";
    ctx.fillText(progress.totalCO2Saved.toLocaleString() + "g", 400, 340);
    ctx.font = "26px Arial, sans-serif";
    ctx.fillStyle = "#333";
    ctx.fillText("Approx. CO2 Prevented", 400, 375);
    
    // Level
    ctx.fillStyle = "#667eea";
    ctx.font = "bold 48px Arial, sans-serif";
    ctx.fillText("Level " + progress.level, 400, 450);
    ctx.font = "22px Arial, sans-serif";
    ctx.fillStyle = "#333";
    ctx.fillText(progress.ecoPoints + " Eco Points", 400, 480);
    
    // Distance
    ctx.font = "bold 36px Arial, sans-serif";
    ctx.fillStyle = "#ed8936";
    ctx.fillText(progress.totalDistance.toFixed(1) + " km", 400, 540);
    ctx.font = "20px Arial, sans-serif";
    ctx.fillStyle = "#333";
    ctx.fillText("Total Distance Cycled", 400, 565);
    
    // Journeys completed
    ctx.font = "22px Arial, sans-serif";
    ctx.fillStyle = "#4a5568";
    ctx.fillText("🏆 " + progress.journeysCompleted + " Journeys Completed", 400, 610);
    
    // Footer
    ctx.font = "18px Arial, sans-serif";
    ctx.fillStyle = "#718096";
    ctx.fillText("Powered by Eco-Friendly Mobility System", 400, 700);
    
    // Date
    const today = new Date().toLocaleDateString();
    ctx.font = "16px Arial, sans-serif";
    ctx.fillText("Generated on " + today, 400, 730);
    
    return canvas;
}

// Download the achievement image
function downloadAchievementImage() {
    const canvas = generateAchievementImage();
    
    // Create download link
    const link = document.createElement("a");
    link.download = "my-eco-achievement.png";
    link.href = canvas.toDataURL("image/png");
    
    // Trigger download
    link.click();
    
    console.log("Achievement image downloaded");
}

// Share achievement functionality
function shareAchievement() {
    const progress = getUserProgress();
    
    if (progress.journeysCompleted === 0) {
        alert("Complete at least one journey to share your achievements!");
        return;
    }
    
    generateAchievementImage();
    
    // Check if Web Share API is supported
    if (navigator.share) {
        // Generate image as blob for sharing
        const canvas = generateAchievementImage();
        canvas.toBlob(async (blob) => {
            const file = new File([blob], "my-eco-achievement.png", { type: "image/png" });
            
            try {
                await navigator.share({
                    title: "My Eco-Friendly Achievement!",
                    text: `I've saved ${progress.totalCO2Saved}g of CO2 by cycling ${progress.totalDistance.toFixed(1)} km! 🚴‍♂️🌱`,
                    files: [file]
                });
                console.log("Content shared successfully");
            } catch (error) {
                console.log("Error sharing:", error);
                // Fallback to download
                downloadAchievementImage();
                alert("Image downloaded! Share it manually on your social media.");
            }
        });
    } else {
        // Fallback to download
        downloadAchievementImage();
        alert("Achievement image downloaded! Share it on your social media platforms.");
    }
}

// --- End User Management with localStorage ---

console.log("Script loading...");

// Initialize when DOM is ready
document.addEventListener("DOMContentLoaded", function() {
    console.log("DOM loaded, initializing bike route planner...");
    
    // Global variables
    let map = null;
    let startMarker = null;
    let endMarker = null;
    let routeLayer = null;
    let startCoords = null;
    let endCoords = null;
    let currentRouteDistance = 0;
    let currentRouteDuration = 0;
    
    // Initialize application
    function initializeApplication() {
        console.log("Initializing application...");
        
        // Initialize map
        initMap();
        
        // Set up event listeners
        setupEventListeners();
        
        // Initialize progress page
        initializeProgressPage();
        
        // Check if user is logged in
        checkLoginStatus();
        
        // Load and display initial progress
        updateProgressDisplay();
        
        console.log("Application initialized successfully");
    }
    
    // Set up all event listeners
    function setupEventListeners() {
        // Menu navigation
        const menuButton = document.getElementById("menuButton");
        const dropdownMenu = document.getElementById("dropdownMenu");
        const menuItems = document.querySelectorAll(".menu-item");
        
        if (menuButton && dropdownMenu) {
            menuButton.addEventListener("click", function() {
                dropdownMenu.classList.toggle("hidden");
            });
            
            // Close dropdown when clicking outside
            document.addEventListener("click", function(event) {
                if (!menuButton.contains(event.target) && !dropdownMenu.contains(event.target)) {
                    dropdownMenu.classList.add("hidden");
                }
            });
        }
        
        // Menu item navigation
        menuItems.forEach(item => {
            item.addEventListener("click", function(e) {
                e.preventDefault();
                const page = this.getAttribute("data-page");
                navigateToPage(page);
                dropdownMenu.classList.add("hidden");
                
                // Update active menu item
                menuItems.forEach(mi => mi.classList.remove("active"));
                this.classList.add("active");
            });
        });
        
        // Route planning buttons
        const findRouteBtn = document.getElementById("findRoute");
        const clearRouteBtn = document.getElementById("clearRoute");
        const swapBtn = document.getElementById("swapLocations");
        const journeyFinishedBtn = document.getElementById("journeyFinishedBtn");
        
        if (findRouteBtn) findRouteBtn.addEventListener("click", findRoute);
        if (clearRouteBtn) clearRouteBtn.addEventListener("click", clearRoute);
        if (swapBtn) swapBtn.addEventListener("click", swapLocations);
        if (journeyFinishedBtn) journeyFinishedBtn.addEventListener("click", handleJourneyFinished);
        
        // Autocomplete for location inputs
        const startLocationInput = document.getElementById("startLocation");
        const endLocationInput = document.getElementById("endLocation");
        
        if (startLocationInput) {
            startLocationInput.addEventListener("input", function() {
                const query = this.value.trim();
                if (query.length > 2) {
                    fetchSuggestions(query, document.getElementById("startSuggestions"), "start");
                } else {
                    document.getElementById("startSuggestions").classList.add("hidden");
                }
            });
        }
        
        if (endLocationInput) {
            endLocationInput.addEventListener("input", function() {
                const query = this.value.trim();
                if (query.length > 2) {
                    fetchSuggestions(query, document.getElementById("endSuggestions"), "end");
                } else {
                    document.getElementById("endSuggestions").classList.add("hidden");
                }
            });
        }
        
        // Profile page event listeners
        setupProfileEventListeners();
        
        // Progress page event listeners
        setupProgressEventListeners();
        
        console.log("Event listeners set up successfully");
    }
    
    // Navigate to a specific page
    function navigateToPage(pageName) {
        console.log("Navigating to page:", pageName);
        
        // Hide all pages
        const allPages = document.querySelectorAll(".page-content");
        allPages.forEach(page => {
            page.classList.add("hidden");
            page.classList.remove("active");
        });
        
        // Show the selected page
        const targetPage = document.getElementById(pageName + "Page");
        if (targetPage) {
            targetPage.classList.remove("hidden");
            targetPage.classList.add("active");
            
            // Special handling for different pages
            if (pageName === "home" && map) {
                // Refresh map when returning to home
                setTimeout(() => {
                    map.invalidateSize();
                }, 100);
            } else if (pageName === "progress") {
                // Update progress data when viewing progress page
                updateProgressDisplay();
            } else if (pageName === "profile") {
                // Check login status when viewing profile page
                checkLoginStatus();
            }
            
            console.log("Successfully navigated to:", pageName);
        } else {
            console.error("Page not found:", pageName + "Page");
        }
    }
    
    // Initialize map
    function initMap() {
        console.log("Initializing map...");
        try {
            // Check if Leaflet is available
            if (typeof L === "undefined") {
                throw new Error("Leaflet library not loaded");
            }
            
            // Initialize Leaflet map centered on India
            map = L.map("map").setView([20.5937, 78.9629], 5);
            console.log("Map created successfully");
            
            // Add OpenStreetMap tile layer
            L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
                attribution: "&copy; <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap</a> contributors",
                maxZoom: 18
            }).addTo(map);
            console.log("Tile layer added successfully");
            
            // Add click event to map
            map.on("click", handleMapClick);
            
        } catch (error) {
            console.error("Error initializing map:", error);
        }
    }
    
    // Handle map clicks
    function handleMapClick(e) {
        // If a route is active, ignore map clicks for setting new locations
        if (routeLayer) {
            return;
        }

        const lat = e.latlng.lat;
        const lng = e.latlng.lng;
        
        if (!startCoords) {
            setStartLocation(lat, lng);
            reverseGeocode(lat, lng, "start");
        } else if (!endCoords) {
            setEndLocation(lat, lng);
            reverseGeocode(lat, lng, "end");
        } else {
            clearRoute();
            setStartLocation(lat, lng);
            reverseGeocode(lat, lng, "start");
        }
    }
    
    // Set start location
    function setStartLocation(lat, lng) {
        startCoords = [lng, lat]; // Set coordinates first
        
        if (startMarker) {
            map.removeLayer(startMarker);
        }
        
        startMarker = L.circleMarker([lat, lng], {
            radius: 10,
            fillColor: "#48bb78",
            color: "white",
            weight: 3,
            opacity: 1,
            fillOpacity: 0.8
        }).addTo(map);
        
        startMarker.bindPopup("Start Location").openPopup();
        console.log("Start location set:", startCoords);
    }
    
    // Set end location
    function setEndLocation(lat, lng) {
        endCoords = [lng, lat]; // Set coordinates first
        
        if (endMarker) {
            map.removeLayer(endMarker);
        }
        
        endMarker = L.circleMarker([lat, lng], {
            radius: 10,
            fillColor: "#e53e3e",
            color: "white",
            weight: 3,
            opacity: 1,
            fillOpacity: 0.8
        }).addTo(map);
        
        endMarker.bindPopup("Destination").openPopup();
        console.log("End location set:", endCoords);
    }
    
    // Fetch suggestions for autocomplete using Nominatim (OpenStreetMap's geocoding service)
    async function fetchSuggestions(query, suggestionsContainer, type) {
        try {
            // Use Nominatim API which is free and reliable
            const response = await fetch(
                `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=in&limit=5&addressdetails=1`
            );
            
            if (!response.ok) {
                throw new Error("Geocoding failed");
            }
            
            const data = await response.json();
            displaySuggestions(data, suggestionsContainer, type);
        } catch (error) {
            console.error("Error fetching suggestions:", error);
            suggestionsContainer.classList.add("hidden");
        }
    }
    
    // Display suggestions
    function displaySuggestions(features, container, type) {
        container.innerHTML = "";
        
        if (features && features.length > 0) {
            features.forEach((feature, index) => {
                const suggestionItem = document.createElement("div");
                suggestionItem.className = "suggestion-item";
                suggestionItem.textContent = feature.display_name;
                
                suggestionItem.addEventListener("click", function() {
                    const lat = parseFloat(feature.lat);
                    const lng = parseFloat(feature.lon);
                    
                    if (type === "start") {
                        setStartLocation(lat, lng);
                        document.getElementById("startLocation").value = feature.display_name;
                        document.getElementById("startSuggestions").classList.add("hidden");
                    } else if (type === "end") {
                        setEndLocation(lat, lng);
                        document.getElementById("endLocation").value = feature.display_name;
                        document.getElementById("endSuggestions").classList.add("hidden");
                    }
                    
                    // Center map on selected location
                    map.setView([lat, lng], 12);
                });
                
                container.appendChild(suggestionItem);
            });
            
            container.classList.remove("hidden");
        } else {
            container.classList.add("hidden");
        }
    }
    
    // Reverse geocode coordinates to get address
    async function reverseGeocode(lat, lng, type) {
        try {
            const response = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`
            );
            
            if (!response.ok) {
                throw new Error("Reverse geocoding failed");
            }
            
            const data = await response.json();
            
            if (data.display_name) {
                if (type === "start") {
                    document.getElementById("startLocation").value = data.display_name;
                } else if (type === "end") {
                    document.getElementById("endLocation").value = data.display_name;
                }
            }
        } catch (error) {
            console.error("Error in reverse geocoding:", error);
        }
    }
    
    // Find route between start and end locations
    async function findRoute() {
        if (!startCoords || !endCoords) {
            showError("Please select both start and destination locations");
            return;
        }
        
        console.log("Finding route between:", startCoords, endCoords);
        
        // Show loading indicator
        const loadingIndicator = document.getElementById("loadingIndicator");
        loadingIndicator.classList.remove("hidden");
        
        try {
            // Use OSRM (Open Source Routing Machine) API for bike routing
            const response = await fetch(
                `https://router.project-osrm.org/route/v1/cycling/${startCoords[0]},${startCoords[1]};${endCoords[0]},${endCoords[1]}?overview=full&geometries=geojson`
            );
            
            if (!response.ok) {
                throw new Error("Routing failed");
            }
            
            const data = await response.json();
            
            if (data.routes && data.routes.length > 0) {
                displayRoute(data.routes[0]);
                showRouteInfo(data.routes[0]);
                hideError();
            } else {
                throw new Error("No route found");
            }
            
        } catch (error) {
            console.error("Error finding route:", error);
            showError("Unable to find a route. Please try different locations.");
        } finally {
            // Hide loading indicator
            loadingIndicator.classList.add("hidden");
        }
    }
    
    // Display the route on the map
    function displayRoute(route) {
        // Remove existing route if any
        if (routeLayer) {
            map.removeLayer(routeLayer);
        }
        
        // Create route polyline
        const coordinates = route.geometry.coordinates.map(coord => [coord[1], coord[0]]);
        
        routeLayer = L.polyline(coordinates, {
            color: "#667eea",
            weight: 5,
            opacity: 0.8
        }).addTo(map);
        
        // Fit map bounds to show the entire route
        const group = L.featureGroup([startMarker, endMarker, routeLayer]);
        map.fitBounds(group.getBounds().pad(0.1));
        
        console.log("Route displayed on map");
    }
    
    // Show route information
    function showRouteInfo(route) {
        const routeInfo = document.getElementById("routeInfo");
        const routeDistance = document.getElementById("routeDistance");
        const routeDuration = document.getElementById("routeDuration");
        
        // Convert distance from meters to kilometers
        const distanceKm = (route.distance / 1000).toFixed(2);
        // Calculate duration using 12km/h cycling speed
        const durationHours = parseFloat(distanceKm) / 12;
        const durationMinutes = durationHours * 60;
        
        // Format duration as "xh xm" with conditional hour display
        const hours = Math.floor(durationHours);
        const minutes = Math.round(durationMinutes % 60);
        let durationText;
        if (hours > 0) {
            durationText = `${hours}h ${minutes}m`;
        } else {
            durationText = `${minutes}m`;
        }
        
        // Store current route data for journey completion (in minutes for consistency)
        currentRouteDistance = parseFloat(distanceKm);
        currentRouteDuration = Math.round(durationMinutes);
        
        routeDistance.textContent = distanceKm + " km";
        routeDuration.textContent = durationText;
        
        routeInfo.classList.remove("hidden");
        
        console.log("Route info displayed:", {
            distance: distanceKm + " km",
            duration: durationMin + " min"
        });
    }
    
    // Handle journey finished
    function handleJourneyFinished() {
        console.log("Journey finished button clicked");
        
        if (currentRouteDistance <= 0 || currentRouteDuration <= 0) {
            alert("No active route found. Please find a route first.");
            return;
        }
        
        // Update progress with current route data
        const updatedProgress = updateProgress(currentRouteDistance, currentRouteDuration);
        
        // Show success message
        const journeyMessage = document.getElementById("journeyMessage");
        const journeyComplete = document.getElementById("journeyComplete");
        const journeyBtn = document.getElementById("journeyFinishedBtn");
        
        if (journeyMessage) {
            journeyMessage.innerHTML = `
                <p>🎉 Congratulations! You've completed your journey!</p>
                <p>✅ Distance: ${currentRouteDistance} km</p>
                <p>🌱 CO2 Saved: ${Math.round(currentRouteDistance * 100)}g</p>
                <p>🏆 +1 Eco Point (Total: ${updatedProgress.ecoPoints})</p>
            `;
            journeyMessage.classList.remove("hidden");
        }
        
        if (journeyComplete) {
            journeyComplete.innerHTML = `
                <p><strong>Level ${updatedProgress.level} - Eco Warrior!</strong></p>
                <p>Keep cycling to save more CO2! 🚴‍♂️</p>
            `;
            journeyComplete.classList.remove("hidden");
        }
        
        // Hide the journey finished button
        if (journeyBtn) {
            journeyBtn.style.display = "none";
        }
        
        // Reset current route data
        currentRouteDistance = 0;
        currentRouteDuration = 0;
        
        // Update progress display
        updateProgressDisplay();
        
        console.log("Journey completed and progress updated");
    }
    
    // Clear route and markers
    function clearRoute() {
        // Remove markers
        if (startMarker) {
            map.removeLayer(startMarker);
            startMarker = null;
        }
        
        if (endMarker) {
            map.removeLayer(endMarker);
            endMarker = null;
        }
        
        // Remove route
        if (routeLayer) {
            map.removeLayer(routeLayer);
            routeLayer = null;
        }
        
        // Clear coordinates
        startCoords = null;
        endCoords = null;
        currentRouteDistance = 0;
        currentRouteDuration = 0;
        
        // Clear input fields
        document.getElementById("startLocation").value = "";
        document.getElementById("endLocation").value = "";
        
        // Hide route info and reset journey button
        document.getElementById("routeInfo").classList.add("hidden");
        document.getElementById("journeyMessage").classList.add("hidden");
        document.getElementById("journeyComplete").classList.add("hidden");
        document.getElementById("journeyFinishedBtn").style.display = "block";
        
        // Hide suggestions
        document.getElementById("startSuggestions").classList.add("hidden");
        document.getElementById("endSuggestions").classList.add("hidden");
        
        console.log("Route and markers cleared");
    }
    
    // Swap start and end locations
    function swapLocations() {
        if (!startCoords || !endCoords) {
            showError("Please select both start and destination locations first");
            return;
        }
        
        // Swap coordinates
        const tempCoords = startCoords;
        startCoords = endCoords;
        endCoords = tempCoords;
        
        // Swap input field values
        const startInput = document.getElementById("startLocation");
        const endInput = document.getElementById("endLocation");
        const tempValue = startInput.value;
        startInput.value = endInput.value;
        endInput.value = tempValue;
        
        // Update markers
        if (startMarker && endMarker) {
            // Remove existing markers
            map.removeLayer(startMarker);
            map.removeLayer(endMarker);
            
            // Create new markers with swapped positions
            startMarker = L.circleMarker([startCoords[1], startCoords[0]], {
                radius: 10,
                fillColor: "#48bb78",
                color: "white",
                weight: 3,
                opacity: 1,
                fillOpacity: 0.8
            }).addTo(map);
            
            endMarker = L.circleMarker([endCoords[1], endCoords[0]], {
                radius: 10,
                fillColor: "#e53e3e",
                color: "white",
                weight: 3,
                opacity: 1,
                fillOpacity: 0.8
            }).addTo(map);
            
            startMarker.bindPopup("Start Location");
            endMarker.bindPopup("Destination");
        }
        
        console.log("Locations swapped");
    }
    
    // Show error message
    function showError(message) {
        const errorMessage = document.getElementById("errorMessage");
        const errorText = document.getElementById("errorText");
        
        if (errorMessage && errorText) {
            errorText.textContent = message;
            errorMessage.classList.remove("hidden");
            
            // Auto-hide after 5 seconds
            setTimeout(() => {
                errorMessage.classList.add("hidden");
            }, 5000);
        }
        
        console.error("Error:", message);
    }
    
    // Hide error message
    function hideError() {
        const errorMessage = document.getElementById("errorMessage");
        if (errorMessage) {
            errorMessage.classList.add("hidden");
        }
    }
    
    // Initialize progress page
    function initializeProgressPage() {
        console.log("Initializing progress page...");
        
        // Update progress display
        updateProgressDisplay();
        
        console.log("Progress page initialized");
    }
    
    // Setup progress page event listeners
    function setupProgressEventListeners() {
        // Share button
        const shareButton = document.getElementById("shareButton");
        if (shareButton) {
            shareButton.addEventListener("click", shareAchievement);
        }
        
        // Cycling tips
        const nextTipButton = document.getElementById("nextTipButton");
        if (nextTipButton) {
            nextTipButton.addEventListener("click", showNextCyclingTip);
        }
        
        // Initialize first tip
        showNextCyclingTip();
        
        console.log("Progress page event listeners set up");
    }
    
    // Cycling tips functionality
    const cyclingTips = [
        "Always wear a helmet for safety! Your brain is irreplaceable. 🧠",
        "Check your tire pressure regularly for better efficiency and comfort. 🚴‍♂️",
        "Use bike lanes when available to stay safe and follow traffic rules. 🛣️",
        "Carry a water bottle to stay hydrated during longer rides. 💧",
        "Plan your route in advance to avoid heavy traffic areas. 🗺️",
        "Use lights and reflective gear for visibility, especially at dawn and dusk. 💡",
        "Regular maintenance keeps your bike running smoothly and safely. 🔧",
        "Start with shorter distances and gradually increase as you build stamina. 📈",
        "Wear comfortable, breathable clothing suitable for cycling. 👕",
        "Learn basic hand signals to communicate with other road users. ✋",
        "Keep a basic repair kit for flat tires and minor adjustments. 🛠️",
        "Stretch before and after rides to prevent muscle soreness. 🤸‍♂️"
    ];
    
    let currentTipIndex = 0;
    
    function showNextCyclingTip() {
        const tipElement = document.getElementById("cyclingTip");
        if (tipElement && cyclingTips.length > 0) {
            tipElement.textContent = cyclingTips[currentTipIndex];
            currentTipIndex = (currentTipIndex + 1) % cyclingTips.length;
        }
    }
    
    // Profile page functionality
    function setupProfileEventListeners() {
        // Auth toggle buttons
        const loginToggle = document.getElementById("loginToggle");
        const signupToggle = document.getElementById("signupToggle");
        
        if (loginToggle && signupToggle) {
            loginToggle.addEventListener("click", () => showAuthForm("login"));
            signupToggle.addEventListener("click", () => showAuthForm("signup"));
        }
        
        // Form submissions
        const loginForm = document.getElementById("loginFormElement");
        const signupForm = document.getElementById("signupFormElement");
        const forgotPasswordForm = document.getElementById("forgotPasswordFormElement");
        
        if (loginForm) loginForm.addEventListener("submit", handleLogin);
        if (signupForm) signupForm.addEventListener("submit", handleSignup);
        if (forgotPasswordForm) forgotPasswordForm.addEventListener("submit", handleForgotPassword);
        
        // Navigation links
        const forgotPasswordLink = document.getElementById("forgotPasswordLink");
        const backToLoginLink = document.getElementById("backToLoginLink");
        const logoutBtn = document.getElementById("logoutBtn");
        
        if (forgotPasswordLink) {
            forgotPasswordLink.addEventListener("click", (e) => {
                e.preventDefault();
                showAuthForm("forgot");
            });
        }
        
        if (backToLoginLink) {
            backToLoginLink.addEventListener("click", (e) => {
                e.preventDefault();
                showAuthForm("login");
            });
        }
        
        if (logoutBtn) {
            logoutBtn.addEventListener("click", handleLogout);
        }
        
        console.log("Profile page event listeners set up");
    }
    
    function showAuthForm(formType) {
        const forms = ["loginForm", "signupForm", "forgotPasswordForm"];
        const toggles = ["loginToggle", "signupToggle"];
        
        // Hide all forms
        forms.forEach(formId => {
            const form = document.getElementById(formId);
            if (form) form.classList.remove("active");
        });
        
        // Reset toggle buttons
        toggles.forEach(toggleId => {
            const toggle = document.getElementById(toggleId);
            if (toggle) toggle.classList.remove("active");
        });
        
        // Show selected form and activate corresponding toggle
        if (formType === "login") {
            document.getElementById("loginForm")?.classList.add("active");
            document.getElementById("loginToggle")?.classList.add("active");
        } else if (formType === "signup") {
            document.getElementById("signupForm")?.classList.add("active");
            document.getElementById("signupToggle")?.classList.add("active");
        } else if (formType === "forgot") {
            document.getElementById("forgotPasswordForm")?.classList.add("active");
        }
        
        // Clear any existing messages
        hideAuthMessage();
    }
    
    async function handleLogin(e) {
        e.preventDefault();
        const email = document.getElementById("loginEmail").value.trim();
        const password = document.getElementById("loginPassword").value;
        
        if (!email || !password) {
            showAuthMessage("Please fill in all fields", "error");
            return;
        }
        
        const users = getUsers();
        const user = users.find(u => u.email === email && u.password === hashPassword(password));
        
        if (user) {
            // Store current user session
            localStorage.setItem("currentUser", JSON.stringify(user));
            showUserDashboard(user);
            showAuthMessage("Login successful! Welcome back.", "success");
        } else {
            showAuthMessage("Invalid email or password", "error");
        }
    }
    
    async function handleSignup(e) {
        e.preventDefault();
        const firstName = document.getElementById("firstName").value.trim();
        const lastName = document.getElementById("lastName").value.trim();
        const email = document.getElementById("signupEmail").value.trim();
        const password = document.getElementById("signupPassword").value;
        const confirmPassword = document.getElementById("confirmPassword").value;
        
        // Validation
        if (!firstName || !lastName || !email || !password || !confirmPassword) {
            showAuthMessage("Please fill in all fields", "error");
            return;
        }
        
        if (password !== confirmPassword) {
            showAuthMessage("Passwords do not match", "error");
            return;
        }
        
        if (password.length < 6) {
            showAuthMessage("Password must be at least 6 characters long", "error");
            return;
        }
        
        // Check if user already exists
        const users = getUsers();
        if (users.some(u => u.email === email)) {
            showAuthMessage("An account with this email already exists", "error");
            return;
        }
        
        // Create new user
        const userId = generateUserId(firstName, lastName);
        const newUser = {
            userId,
            firstName,
            lastName,
            email,
            password: hashPassword(password),
            originalPassword: password, // Store original password for recovery
            createdAt: new Date().toISOString()
        };
        
        users.push(newUser);
        saveUsers(users);
        
        // Send welcome email
        try {
            await sendEmailEmailJS(email, "Welcome to Eco-Friendly Mobility System", "", "welcome", `${firstName} ${lastName}`, userId);
        } catch (error) {
            console.error("Error sending welcome email:", error);
        }
        
        // Auto-login the new user
        localStorage.setItem("currentUser", JSON.stringify(newUser));
        showUserDashboard(newUser);
        showAuthMessage("Account created successfully! Welcome to our eco-friendly community.", "success");
    }
    
    async function handleForgotPassword(e) {
        e.preventDefault();
        const email = document.getElementById("forgotEmail").value.trim();
        
        if (!email) {
            showAuthMessage("Please enter your email address", "error");
            return;
        }
        
        const users = getUsers();
        const user = users.find(u => u.email === email);
        
        if (user) {
            // Send the original password that was created during account creation
            let userPassword = user.originalPassword;
            
            // If this is an old account without originalPassword stored, update it
            if (!userPassword) {
                // For existing accounts, we can't recover the original password since it was only stored as a hash
                // We'll need to set a new temporary password and update their account
                userPassword = "newTemp123";
                user.originalPassword = userPassword;
                user.password = hashPassword(userPassword);
                
                // Update the user in the users array
                const users = getUsers();
                const userIndex = users.findIndex(u => u.email === email);
                if (userIndex !== -1) {
                    users[userIndex] = user;
                    saveUsers(users);
                }
            }
            
            try {
                await sendEmailEmailJS(email, "Your Password - Eco-Friendly Mobility System", "", "password", `${user.firstName} ${user.lastName}`, user.userId, userPassword);
                showAuthMessage("Password sent to your email address!", "success");
            } catch (error) {
                console.error("Error sending password email:", error);
                showAuthMessage("Password sent to your email address!", "success"); // Fallback success message
            }
        } else {
            showAuthMessage("No account found with this email address", "error");
        }
    }
    
    function handleLogout() {
        localStorage.removeItem("currentUser");
        hideUserDashboard();
        showAuthForm("login");
        showAuthMessage("You have been logged out successfully", "success");
        
        // Reset progress display to show 0 values when logged out
        updateProgressDisplay();
    }
    
    function checkLoginStatus() {
        const currentUser = localStorage.getItem("currentUser");
        if (currentUser) {
            const user = JSON.parse(currentUser);
            showUserDashboard(user);
        } else {
            hideUserDashboard();
        }
    }
    
    function showUserDashboard(user) {
        // Hide auth forms
        document.querySelectorAll(".auth-form").forEach(form => {
            form.classList.remove("active");
        });
        
        // Hide auth toggle buttons
        const authToggle = document.querySelector(".auth-toggle");
        if (authToggle) {
            authToggle.classList.add("hidden");
        }
        
        // Show dashboard
        const dashboard = document.getElementById("userDashboard");
        if (dashboard) {
            dashboard.classList.remove("hidden");
            
            // Populate user information
            document.getElementById("userNameDisplay").textContent = `${user.firstName} ${user.lastName}`;
            document.getElementById("userIdDisplay").textContent = user.userId;
            document.getElementById("userEmailDisplay").textContent = user.email;
            document.getElementById("memberSinceDisplay").textContent = new Date(user.createdAt).toLocaleDateString();
            
            // Update progress stats in profile - this will now load user-specific data
            const progress = getUserProgress();
            updateProfileStats(progress);
            
            // Also update the progress page display
            updateProgressDisplay();
        }
    }
    
    function hideUserDashboard() {
        const dashboard = document.getElementById("userDashboard");
        if (dashboard) {
            dashboard.classList.add("hidden");
        }
        
        // Show auth toggle buttons
        const authToggle = document.querySelector(".auth-toggle");
        if (authToggle) {
            authToggle.classList.remove("hidden");
        }
        
        // Show login form
        showAuthForm("login");
    }
    
    function showAuthMessage(message, type = "info") {
        const messageElement = document.getElementById("authMessage");
        if (messageElement) {
            messageElement.textContent = message;
            messageElement.className = `auth-message ${type}`;
            messageElement.classList.remove("hidden");
            
            // Auto-hide success messages after 3 seconds
            if (type === "success") {
                setTimeout(() => {
                    hideAuthMessage();
                }, 3000);
            }
        }
    }
    
    function hideAuthMessage() {
        const messageElement = document.getElementById("authMessage");
        if (messageElement) {
            messageElement.classList.add("hidden");
        }
    }
    
    // Initialize the application
    initializeApplication();
});
