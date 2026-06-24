"use strict";

// ========== CONFIG ==========
const NASA_API_KEY = "9fKUcnsf9g22ovR3WZL2ccQuI1hc5bNTD1Im0G4h";

// ========== NAV LOGIC ==========
document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", () => {
    const target = link.dataset.section;

    document.querySelectorAll(".app-section").forEach((section) => {
      section.classList.add("hidden");
    });
    document.getElementById(target).classList.remove("hidden");

    document.querySelectorAll(".nav-link").forEach((nav) => {
      nav.classList.remove("bg-blue-500/10", "text-blue-400");
      nav.classList.add("text-slate-300");
    });
    link.classList.add("bg-blue-500/10", "text-blue-400");
    link.classList.remove("text-slate-300");

    if (target === "today-in-space") loadAPOD();
    if (target === "launches") loadLaunches();
    if (target === "planets") loadPlanets();
  });
});

// ========== 1. TODAY IN SPACE ==========

function formatDate(dateStr) {
  const [year, month, day] = dateStr.split("-");
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function getTodayDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

async function loadAPOD(date = "", retryCount = 0) {
  document.getElementById("apod-loading").classList.remove("hidden");
  document.getElementById("apod-image").classList.add("hidden");

  const url = date
    ? `https://api.nasa.gov/planetary/apod?api_key=${NASA_API_KEY}&date=${date}`
    : `https://api.nasa.gov/planetary/apod?api_key=${NASA_API_KEY}`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    // If NASA returned an error object instead of data
    if (data.error || !data.date) {
      throw new Error(data.error?.message || "Invalid response");
    }

    document.getElementById("apod-date-label").textContent = formatDate(
      data.date,
    );
    document.getElementById("apod-date").textContent =
      `Astronomy Picture of the Day - ${formatDate(data.date)}`;

    const img = document.getElementById("apod-image");
    if (data.media_type === "image") {
      img.src = data.url;
      document
        .getElementById("view-full-res-btn")
        .setAttribute("data-url", data.url);
      img.alt = data.title;
      img.classList.remove("hidden");
    } else {
      img.src = "./assets/images/placeholder.webp";
      document
        .getElementById("view-full-res-btn")
        .setAttribute("data-url", data.url);
      img.classList.remove("hidden");
    }

    document.getElementById("apod-title").textContent = data.title;
    document.getElementById("apod-date-detail").innerHTML =
      `<i class="far fa-calendar mr-2"></i>${data.date}`;
    document.getElementById("apod-explanation").textContent = data.explanation;
    document.getElementById("apod-copyright").innerHTML = data.copyright
      ? `&copy; ${data.copyright.trim()}`
      : "&copy; NASA/JPL";

    document.getElementById("apod-date-info").textContent = data.date;
    document.getElementById("apod-media-type").textContent =
      data.media_type === "image" ? "Image" : "Video";

    document.getElementById("apod-date-input").value = data.date;
  } catch (error) {
    if (retryCount < 1) {
      console.log("APOD: retrying...");
      setTimeout(() => loadAPOD(date, retryCount + 1), 1000);
      return;
    }
    console.error("APOD fetch error:", error);
    document.getElementById("apod-image").classList.remove("hidden");
    const dateLabel = document.getElementById("apod-date-label");
    dateLabel.textContent =
      "⚠️ NASA servers unavailable for this date. Try another.";
    dateLabel.style.color = "#f87171";
  } finally {
    document.getElementById("apod-loading").classList.add("hidden");
  }
}

// Load button
document.getElementById("load-date-btn").addEventListener("click", () => {
  const date = document.getElementById("apod-date-input").value;
  if (date) loadAPOD(date);
});

// Date picker change
document.getElementById("apod-date-input").addEventListener("change", () => {
  const selectedDate = document.getElementById("apod-date-input").value;
  document.getElementById("apod-date-label").textContent =
    formatDate(selectedDate);
});

// Today button
document.getElementById("today-apod-btn").addEventListener("click", () => {
  const today = getTodayDate();
  document.getElementById("apod-date-input").value = today;
  document.getElementById("apod-date-label").textContent = formatDate(today);
  loadAPOD();
});

// View Full Resolution button
document.getElementById("view-full-res-btn").addEventListener("click", () => {
  const url = document
    .getElementById("view-full-res-btn")
    .getAttribute("data-url");
  if (url) window.open(url, "_blank");
});

// Set today's date on load
const today = getTodayDate();
document.getElementById("apod-date-input").value = today;
document.getElementById("apod-date-label").textContent = formatDate(today);
loadAPOD();

// ========== 2. LAUNCHES ==========

function formatLaunchDate(dateStr) {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatLaunchTime(dateStr) {
  const date = new Date(dateStr);
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  });
}

function getDaysUntilLaunch(dateStr) {
  const now = new Date();
  const launch = new Date(dateStr);
  const diff = Math.ceil((launch - now) / (1000 * 60 * 60 * 24));
  return diff;
}

function getStatusColor(status) {
  const name = status?.abbrev || "";
  if (name === "Go") return "bg-green-500/90";
  if (name === "TBC") return "bg-yellow-500/90";
  if (name === "TBD") return "bg-blue-500/90";
  return "bg-slate-500/90";
}

// Default image for launches with no image
const DEFAULT_LAUNCH_IMG =
  "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/NASA_logo.svg/440px-NASA_logo.svg.png";

function buildFeaturedHTML(launch) {
  const days = getDaysUntilLaunch(launch.net);
  const statusColor =
    launch.status?.abbrev === "Go"
      ? "bg-green-500/20 text-green-400"
      : launch.status?.abbrev === "TBC"
        ? "bg-yellow-500/20 text-yellow-400"
        : "bg-blue-500/20 text-blue-400";
  const imgUrl = launch.image?.image_url || DEFAULT_LAUNCH_IMG;

  // Format full date like "Thursday, June 25, 2026"
  const fullDate = new Date(launch.net).toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return `
    <div class="relative bg-slate-800/30 border border-slate-700 rounded-3xl overflow-hidden group hover:border-blue-500/50 transition-all">
      <div class="absolute inset-0 bg-linear-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
      <div class="relative grid grid-cols-1 lg:grid-cols-2 gap-6 p-8">
        <div class="flex flex-col justify-between">
          <div>
            <div class="flex items-center gap-3 mb-4">
              <span class="px-4 py-1.5 bg-blue-500/20 text-blue-400 rounded-full text-sm font-semibold flex items-center gap-2">
                <i class="fas fa-star"></i> Featured Launch
              </span>
              <span class="px-4 py-1.5 ${statusColor} rounded-full text-sm font-semibold">
                ${launch.status?.abbrev || "TBD"}
              </span>
            </div>
            <h3 class="text-3xl font-bold mb-3 leading-tight">${launch.name}</h3>
            <div class="flex flex-col xl:flex-row xl:items-center gap-4 mb-6 text-slate-400">
              <div class="flex items-center gap-2">
                <i class="fas fa-building"></i>
                <span>${launch.launch_service_provider?.name || "Unknown"}</span>
              </div>
              <div class="flex items-center gap-2">
                <i class="fas fa-rocket"></i>
                <span>${launch.rocket?.configuration?.name || "Unknown"}</span>
              </div>
            </div>
            <div class="inline-flex items-center gap-3 px-6 py-3 bg-linear-to-r from-blue-500/20 to-purple-500/20 rounded-xl mb-6">
              <i class="fas fa-clock text-2xl text-blue-400"></i>
              <div>
                <p class="text-2xl font-bold text-blue-400">${days > 0 ? days : 0}</p>
                <p class="text-xs text-slate-400">Days Until Launch</p>
              </div>
            </div>
            <div class="grid xl:grid-cols-2 gap-4 mb-6">
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2">
                  <i class="fas fa-calendar"></i> Launch Date
                </p>
                <p class="font-semibold">${fullDate}</p>
              </div>
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2">
                  <i class="fas fa-clock"></i> Launch Time
                </p>
                <p class="font-semibold">${formatLaunchTime(launch.net)}</p>
              </div>
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2">
                  <i class="fas fa-map-marker-alt"></i> Location
                </p>
                <p class="font-semibold text-sm">${launch.pad?.location?.name || "Unknown"}</p>
              </div>
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2">
                  <i class="fas fa-globe"></i> Country
                </p>
                <p class="font-semibold">${launch.pad?.location?.country?.name || launch.pad?.location?.country_code || "Unknown"}</p>
              </div>
            </div>
            ${
              launch.mission?.description
                ? `<p class="text-slate-300 leading-relaxed mb-6">${launch.mission.description}</p>`
                : ""
            }
          </div>
          <div class="flex flex-col md:flex-row gap-3">
            <button
              onclick="window.open('https://ll.thespacedevs.com/2.3.0/launches/${launch.id}', '_blank')"
              class="flex-1 self-start md:self-center px-6 py-3 bg-blue-500 rounded-xl hover:bg-blue-600 transition-colors font-semibold flex items-center justify-center gap-2">
              <i class="fas fa-info-circle"></i> View Full Details
            </button>
            <div class="icons self-end md:self-center flex gap-2">
              <button class="px-4 py-3 bg-slate-700 rounded-xl hover:bg-slate-600 transition-colors">
                <i class="far fa-heart"></i>
              </button>
              <button class="px-4 py-3 bg-slate-700 rounded-xl hover:bg-slate-600 transition-colors">
                <i class="fas fa-bell"></i>
              </button>
            </div>
          </div>
        </div>
        <div class="relative">
          <div class="relative h-full min-h-[400px] rounded-2xl overflow-hidden bg-slate-900/50">
            <img src="${imgUrl}" class="w-full h-full object-cover" alt="${launch.name}"
              onerror="this.src='${DEFAULT_LAUNCH_IMG}'" />
            <div class="absolute inset-0 bg-linear-to-t from-slate-900 via-transparent to-transparent"></div>
          </div>
        </div>
      </div>
    </div>`;
}

async function loadLaunches() {
  const url =
    "https://lldev.thespacedevs.com/2.3.0/launches/upcoming/?limit=10";

  try {
    const response = await fetch(url);
    const data = await response.json();
    const launches = data.results;

    if (!launches || launches.length === 0) return;

    // Update header count
    document.getElementById("launches-count").textContent =
      `${launches.length} Launches`;
    document.getElementById("launches-count-mobile").textContent =
      launches.length;

    // ---- FEATURED LAUNCH (first one) ----
    document.getElementById("featured-launch").innerHTML = buildFeaturedHTML(
      launches[0],
    );

    // ---- LAUNCHES GRID (remaining ones) ----
    const gridLaunches = launches.slice(1);
    document.getElementById("launches-grid").innerHTML = gridLaunches
      .map((launch, index) => {
        const imgUrl = launch.image?.image_url || DEFAULT_LAUNCH_IMG;
        return `
        <div class="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden hover:border-blue-500/30 transition-all group cursor-pointer">
          <div class="relative h-48 bg-slate-900/50 flex items-center justify-center overflow-hidden">
            <img
              src="${imgUrl}"
              class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
              alt="${launch.name}"
              onerror="this.src='${DEFAULT_LAUNCH_IMG}'"
            />
            <div class="absolute top-3 right-3">
              <span class="px-3 py-1 ${getStatusColor(launch.status)} text-white backdrop-blur-sm rounded-full text-xs font-semibold">
                ${launch.status?.abbrev || "TBD"}
              </span>
            </div>
          </div>
          <div class="p-5">
            <div class="mb-3">
              <h4 class="font-bold text-lg mb-2 line-clamp-2 group-hover:text-blue-400 transition-colors">${launch.name}</h4>
              <p class="text-sm text-slate-400 flex items-center gap-2">
                <i class="fas fa-building text-xs"></i>
                ${launch.launch_service_provider?.name || "Unknown"}
              </p>
            </div>
            <div class="space-y-2 mb-4">
              <div class="flex items-center gap-2 text-sm">
                <i class="fas fa-calendar text-slate-500 w-4"></i>
                <span class="text-slate-300">${formatLaunchDate(launch.net)}</span>
              </div>
              <div class="flex items-center gap-2 text-sm">
                <i class="fas fa-clock text-slate-500 w-4"></i>
                <span class="text-slate-300">${formatLaunchTime(launch.net)}</span>
              </div>
              <div class="flex items-center gap-2 text-sm">
                <i class="fas fa-rocket text-slate-500 w-4"></i>
                <span class="text-slate-300">${launch.rocket?.configuration?.name || "Unknown"}</span>
              </div>
              <div class="flex items-center gap-2 text-sm">
                <i class="fas fa-map-marker-alt text-slate-500 w-4"></i>
                <span class="text-slate-300 line-clamp-1">${launch.pad?.location?.name || "Unknown"}</span>
              </div>
            </div>
            <div class="flex items-center gap-2 pt-4 border-t border-slate-700">
              <button
                onclick="setFeaturedLaunch(${index + 1})"
                class="flex-1 px-4 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors text-sm font-semibold">
                Details
              </button>
              <button
                class="px-3 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors">
                <i class="far fa-heart"></i>
              </button>
            </div>
          </div>
        </div>`;
      })
      .join("");

    // Store launches globally for Details button access
    window._launches = launches;
  } catch (error) {
    console.error("Launches fetch error:", error);
    document.getElementById("launches-grid").innerHTML = `
      <div class="col-span-3 text-center py-12 text-slate-400">
        <i class="fas fa-exclamation-triangle text-4xl mb-4"></i>
        <p>Failed to load launches. Please try again later.</p>
      </div>`;
  }
}

// Called when Details button is clicked — promotes card to featured
function setFeaturedLaunch(index) {
  const launch = window._launches?.[index];
  if (!launch) return;
  document.getElementById("featured-launch").innerHTML =
    buildFeaturedHTML(launch);
  // Scroll to top of launches section
  document
    .getElementById("featured-launch")
    .scrollIntoView({ behavior: "smooth", block: "start" });
}

// ========== 3. PLANETS ==========

// Maps API planet names to your local image filenames and colors
const PLANET_CONFIG = {
  Mercury: {
    img: "./assets/images/mercury.png",
    color: "#eab308",
    id: "mercury",
  },
  Venus: { img: "./assets/images/venus.png", color: "#f97316", id: "venus" },
  Earth: { img: "./assets/images/earth.png", color: "#3b82f6", id: "earth" },
  Mars: { img: "./assets/images/mars.png", color: "#ef4444", id: "mars" },
  Jupiter: {
    img: "./assets/images/jupiter.png",
    color: "#fb923c",
    id: "jupiter",
  },
  Saturn: { img: "./assets/images/saturn.png", color: "#facc15", id: "saturn" },
  Uranus: { img: "./assets/images/uranus.png", color: "#06b6d4", id: "uranus" },
  Neptune: {
    img: "./assets/images/neptune.png",
    color: "#2563eb",
    id: "neptune",
  },
};

// Quick facts per planet (static — API doesn't provide these)
const PLANET_FACTS = {
  Mercury: [
    "Closest planet to the Sun",
    "No atmosphere or moons",
    "Surface temperatures vary wildly",
    "A year lasts only 88 Earth days",
  ],
  Venus: [
    "Hottest planet in the solar system",
    "Rotates backwards compared to most planets",
    "A day on Venus is longer than its year",
    "Dense CO₂ atmosphere causes extreme greenhouse effect",
  ],
  Earth: [
    "Only known planet with liquid water",
    "Atmosphere contains 78% nitrogen",
    "Magnetic field protects from solar wind",
    "Formed 4.54 billion years ago",
  ],
  Mars: [
    "Home to Olympus Mons, the tallest volcano",
    "Has two small moons: Phobos and Deimos",
    "A Martian day is 24h 37m",
    "Evidence of ancient liquid water found",
  ],
  Jupiter: [
    "Largest planet in the solar system",
    "Great Red Spot is a storm older than 350 years",
    "Has at least 95 known moons",
    "Acts as a shield deflecting comets from inner planets",
  ],
  Saturn: [
    "Least dense planet — it could float on water",
    "Rings are made of ice and rock particles",
    "Has 146 known moons including Titan",
    "Winds can reach 1,800 km/h",
  ],
  Uranus: [
    "Rotates on its side at 98° tilt",
    "Has 13 known rings",
    "Coldest planetary atmosphere in the solar system",
    "Has 27 known moons named after Shakespeare characters",
  ],
  Neptune: [
    "Farthest planet from the Sun",
    "Strongest winds in the solar system (2,100 km/h)",
    "Has a storm called the Great Dark Spot",
    "Takes 165 Earth years to orbit the Sun",
  ],
};

function formatScientific(value, exponent) {
  if (!value && value !== 0) return "N/A";
  return `${value} × 10<sup>${exponent}</sup>`;
}

function showPlanetDetail(planet) {
  const config = PLANET_CONFIG[planet.englishName] || {};
  const img = config.img || "./assets/images/earth.png";

  // Image & name
  document.getElementById("planet-detail-image").src = img;
  document.getElementById("planet-detail-image").alt = planet.englishName;
  document.getElementById("planet-detail-name").textContent =
    planet.englishName;

  // Description
  document.getElementById("planet-detail-description").textContent =
    `${planet.englishName} is the ${getOrdinal(planet.englishName)} planet from the Sun with a mean radius of ${planet.meanRadius?.toLocaleString() || "N/A"} km. It completes one orbit every ${planet.sideralOrbit?.toFixed(1) || "N/A"} Earth days.`;

  // Stats grid
  document.getElementById("planet-distance").textContent = planet.semimajorAxis
    ? `${(planet.semimajorAxis / 1000000).toFixed(1)}M km`
    : "N/A";
  document.getElementById("planet-radius").textContent = planet.meanRadius
    ? `${planet.meanRadius.toLocaleString()} km`
    : "N/A";
  document.getElementById("planet-mass").innerHTML = planet.mass
    ? formatScientific(
        planet.mass.massValue?.toFixed(2),
        planet.mass.massExponent,
      ) + " kg"
    : "N/A";
  document.getElementById("planet-density").textContent = planet.density
    ? `${planet.density} g/cm³`
    : "N/A";
  document.getElementById("planet-orbital-period").textContent =
    planet.sideralOrbit ? `${planet.sideralOrbit.toFixed(2)} days` : "N/A";
  document.getElementById("planet-rotation").textContent =
    planet.sideralRotation
      ? `${Math.abs(planet.sideralRotation).toFixed(2)} hours`
      : "N/A";
  document.getElementById("planet-moons").textContent = planet.moons
    ? planet.moons.length
    : "0";
  document.getElementById("planet-gravity").textContent = planet.gravity
    ? `${planet.gravity} m/s²`
    : "N/A";

  // Discovery info
  document.getElementById("planet-discoverer").textContent =
    planet.discoveredBy || "Known since antiquity";
  document.getElementById("planet-discovery-date").textContent =
    planet.discoveryDate || "Ancient";
  document.getElementById("planet-body-type").textContent =
    planet.bodyType || "Planet";
  document.getElementById("planet-volume").innerHTML = planet.vol
    ? formatScientific(
        planet.vol.volValue?.toFixed(3),
        planet.vol.volExponent,
      ) + " km³"
    : "N/A";

  // Orbital characteristics
  document.getElementById("planet-perihelion").textContent = planet.perihelion
    ? `${(planet.perihelion / 1000000).toFixed(1)}M km`
    : "N/A";
  document.getElementById("planet-aphelion").textContent = planet.aphelion
    ? `${(planet.aphelion / 1000000).toFixed(1)}M km`
    : "N/A";
  document.getElementById("planet-eccentricity").textContent =
    planet.eccentricity ?? "N/A";
  document.getElementById("planet-inclination").textContent =
    planet.inclination != null ? `${planet.inclination}°` : "N/A";
  document.getElementById("planet-axial-tilt").textContent =
    planet.axialTilt != null ? `${planet.axialTilt}°` : "N/A";
  document.getElementById("planet-temp").textContent = planet.avgTemp
    ? `${(planet.avgTemp - 273.15).toFixed(0)}°C`
    : "N/A";
  document.getElementById("planet-escape").textContent = planet.escape
    ? `${(planet.escape / 1000).toFixed(1)} km/s`
    : "N/A";

  // Quick facts
  const facts = PLANET_FACTS[planet.englishName] || ["No facts available"];
  document.getElementById("planet-facts").innerHTML = facts
    .map(
      (f) => `<li class="flex items-start">
      <i class="fas fa-check text-green-400 mt-1 mr-2"></i>
      <span class="text-slate-300">${f}</span>
    </li>`,
    )
    .join("");

  // Highlight active planet card
  document.querySelectorAll(".planet-card").forEach((card) => {
    card.style.borderColor = "#334155";
  });
  const activeCard = document.querySelector(`[data-planet-id="${config.id}"]`);
  if (activeCard) activeCard.style.borderColor = config.color + "80";
}

// Helper: get ordinal position by planet name
function getOrdinal(name) {
  const positions = {
    Mercury: "first",
    Venus: "second",
    Earth: "third",
    Mars: "fourth",
    Jupiter: "fifth",
    Saturn: "sixth",
    Uranus: "seventh",
    Neptune: "eighth",
  };
  return positions[name] || "unknown";
}

async function loadPlanets() {
  const url = "https://solar-system-opendata-proxy.vercel.app/api/planets";

  try {
    const response = await fetch(url);
    const data = await response.json();

    // API returns array of planet objects
    const planets = Array.isArray(data) ? data : data.bodies || [];

    if (!planets.length) return;

    // Store planets globally for click access
    window._planets = planets;

    // Update AU distances on planet cards from API data
    planets.forEach((planet) => {
      const config = PLANET_CONFIG[planet.englishName];
      if (!config) return;
      const card = document.querySelector(`[data-planet-id="${config.id}"]`);
      if (card) {
        const auEl = card.querySelector("p.text-xs");
        if (auEl && planet.semimajorAxis) {
          const au = (planet.semimajorAxis / 149597870.7).toFixed(2);
          auEl.textContent = `${au} AU`;
        }
      }
    });

    // Add click listeners to planet cards
    document.querySelectorAll(".planet-card").forEach((card) => {
      card.addEventListener("click", () => {
        const planetId = card.dataset.planetId;
        const planet = window._planets.find(
          (p) => PLANET_CONFIG[p.englishName]?.id === planetId,
        );
        if (planet) showPlanetDetail(planet);
      });
    });

    // Show Earth by default (first load)
    const earth = planets.find((p) => p.englishName === "Earth");
    if (earth) showPlanetDetail(earth);

    // Build comparison table dynamically — in order from Sun
    const planetOrder = [
      "Mercury",
      "Venus",
      "Earth",
      "Mars",
      "Jupiter",
      "Saturn",
      "Uranus",
      "Neptune",
    ];
    const allTbodies = document.querySelectorAll("tbody");
    const compTable = allTbodies[allTbodies.length - 1];

    if (compTable) {
      compTable.innerHTML = planetOrder
        .map((name) => {
          const p = planets.find((pl) => pl.englishName === name);
          const config = PLANET_CONFIG[name];
          if (!p || !config) return "";

          const au = p.semimajorAxis
            ? (p.semimajorAxis / 149597870.7).toFixed(2)
            : "N/A";
          const diameter = p.meanRadius
            ? (p.meanRadius * 2).toLocaleString()
            : "N/A";
          const massKg = p.mass
            ? p.mass.massValue * Math.pow(10, p.mass.massExponent)
            : null;
          const EARTH_MASS = 5.972e24;
          const mass = massKg ? (massKg / EARTH_MASS).toFixed(3) : "N/A";
          const orbital = p.sideralOrbit
            ? formatOrbitalPeriod(p.sideralOrbit)
            : "N/A";
          const moons = p.moons ? p.moons.length : 0;
          const type = getPlanetType(name);
          const typeColor = getTypeColor(name);

          return `<tr class="planet-table-row hover:bg-blue-500/10 transition-colors cursor-pointer border-b border-slate-700/50"
          data-planet-table-id="${config.id}"
          onclick="selectPlanetFromTable('${config.id}')">
          <td class="px-4 md:px-6 py-3 md:py-4 sticky left-0 bg-slate-800 z-10">
            <div class="flex items-center space-x-2 md:space-x-3">
              <div class="w-6 h-6 md:w-8 md:h-8 rounded-full flex-shrink-0" style="background-color: ${config.color}"></div>
              <span class="font-semibold text-sm md:text-base whitespace-nowrap">${name}</span>
            </div>
          </td>
          <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${au}</td>
          <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${diameter}</td>
          <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${mass}</td>
          <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${orbital}</td>
          <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${moons}</td>
          <td class="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap">
            <span class="px-2 py-1 rounded text-xs ${typeColor}">${type}</span>
          </td>
        </tr>`;
        })
        .join("");
    }
  } catch (error) {
    console.error("Planets fetch error:", error);
  }
}

function selectPlanetFromTable(planetId) {
  // Highlight selected row
  document.querySelectorAll(".planet-table-row").forEach((row) => {
    row.style.backgroundColor = "";
  });
  const selectedRow = document.querySelector(
    `[data-planet-table-id="${planetId}"]`,
  );
  if (selectedRow) selectedRow.style.backgroundColor = "rgba(59,130,246,0.15)";

  // Click the planet card to update detail panel
  const card = document.querySelector(`[data-planet-id="${planetId}"]`);
  if (card) card.click();

  // Scroll to top of planets section smoothly
  document.getElementById("planets").scrollIntoView({ behavior: "smooth" });
}

function formatOrbitalPeriod(days) {
  if (days < 365) return `${days.toFixed(0)} days`;
  return `${(days / 365.25).toFixed(1)} years`;
}

function getPlanetType(name) {
  const types = {
    Mercury: "Terrestrial",
    Venus: "Terrestrial",
    Earth: "Terrestrial",
    Mars: "Terrestrial",
    Jupiter: "Gas Giant",
    Saturn: "Gas Giant",
    Uranus: "Ice Giant",
    Neptune: "Ice Giant",
  };
  return types[name] || "Planet";
}

function getTypeColor(name) {
  const colors = {
    Mercury: "bg-orange-500/50 text-orange-200",
    Venus: "bg-orange-500/50 text-orange-200",
    Earth: "bg-orange-500/50 text-orange-200",
    Mars: "bg-orange-500/50 text-orange-200",
    Jupiter: "bg-purple-500/50 text-purple-200",
    Saturn: "bg-yellow-500/50 text-yellow-200",
    Uranus: "bg-cyan-500/50 text-cyan-200",
    Neptune: "bg-blue-500/50 text-blue-200",
  };
  return colors[name] || "bg-slate-500/50 text-slate-200";
}
