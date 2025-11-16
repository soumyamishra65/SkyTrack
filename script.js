const API_KEY = "fd0e1864913a4b94925ed5b98e1e49d6";

const weatherEmoji = desc => {
  desc = desc.toLowerCase();
  if (desc.includes("clear")) return "☀️";
  if (desc.includes("cloud")) return "⛅";
  if (desc.includes("rain")) return "🌧️";
  if (desc.includes("storm")) return "⛈️";
  if (desc.includes("snow")) return "❄️";
  if (desc.includes("mist") || desc.includes("fog")) return "🌫️";
  return "🌍";
};

const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const locBtn = document.getElementById("loc-btn");
const themeToggle = document.getElementById("theme-toggle");
const forecastContainer = document.getElementById("forecast");
const hourlyContainer = document.getElementById("hourly");
const hourNote = document.getElementById("hour-note");

searchBtn.addEventListener("click", () => {
  const city = cityInput.value.trim();
  if (city) fetchWeather(city);
});

cityInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") searchBtn.click();
});

locBtn.addEventListener("click", () => {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      async pos => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;

        const revUrl = `https://api.openweathermap.org/geo/1.0/reverse?lat=${lat}&lon=${lon}&limit=1&appid=${API_KEY}`;
        const revRes = await fetch(revUrl);
        const revData = await revRes.json();

        let realCity = "Unknown";
        if (revData && revData.length > 0) realCity = revData[0].name;

        fetchByCoords(lat, lon, realCity);
      },
      () => alert("Location access denied.")
    );
  } else alert("Geolocation not supported.");
});

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("light");
  themeToggle.textContent = document.body.classList.contains("light") ? "☀" : "🌙";
});

function formatLocalTimeFromUnix(unixSec, tzOffsetSeconds) {
  const time = new Date((unixSec + tzOffsetSeconds) * 1000);
  const hrs = time.getUTCHours();
  const mins = time.getUTCMinutes().toString().padStart(2, '0');
  const ampm = hrs >= 12 ? "pm" : "am";
  const h12 = ((hrs + 11) % 12) + 1;
  return `${h12}:${mins} ${ampm}`;
}

async function fetchWeather(city) {
  try {
    const geoUrl = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(city)}&limit=5&appid=${API_KEY}`;
    const geoRes = await fetch(geoUrl);
    const geoData = await geoRes.json();

    if (!geoData.length) return alert("City not found ❌");

    const chosen = geoData[0];
    fetchByCoords(chosen.lat, chosen.lon, chosen.name);
  } catch {
    alert("Error fetching location.");
  }
}

async function fetchByCoords(lat, lon, preferName = "") {
  try {
    const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`;
    const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`;

    const [w, f] = await Promise.all([fetch(weatherUrl), fetch(forecastUrl)]);
    const weatherData = await w.json();
    const forecastData = await f.json();

    const tzOffset = forecastData.city.timezone || 0;
    const name = preferName || weatherData.name || "Unknown";

    document.getElementById("hourly-title").textContent =
      `Today's Next Hours — ${name}`;

    updateCurrent(weatherData, name, weatherData.sys.country);
    updateForecast(forecastData.list);
    updateHourly(forecastData.list, tzOffset);
  } catch {
    alert("Error fetching weather.");
  }
}

function updateCurrent(data, name, country) {
  document.getElementById("city-name").textContent = `${name}, ${country}`;
  document.getElementById("condition").textContent = data.weather[0].description;
  document.getElementById("temperature").textContent = `${Math.round(data.main.temp)}°C`;

  document.getElementById("realfeel").textContent = `${Math.round(data.main.feels_like)}°C`;
  document.getElementById("humidity").textContent = `${data.main.humidity}%`;
  document.getElementById("pressure").textContent = `${data.main.pressure} hPa`;
  document.getElementById("wind").textContent = `${(data.wind.speed * 3.6).toFixed(1)} km/h`;

  const icon = weatherEmoji(data.weather[0].description);
  document.getElementById("big-icon").innerHTML = `<span>${icon}</span>`;
}

function updateForecast(list) {
  forecastContainer.innerHTML = "";
  const daily = {};

  list.forEach(i => {
    const d = i.dt_txt.split(" ")[0];
    if (!daily[d]) daily[d] = i;
  });

  Object.keys(daily).slice(0, 5).forEach(day => {
    const item = daily[day];
    const date = new Date(day);
    const desc = item.weather[0].description;
    const emoji = weatherEmoji(desc);
    const temp = Math.round(item.main.temp);

    forecastContainer.innerHTML += `
      <div class="day-card">
        <h4>${date.toLocaleDateString("en-US", { weekday: "short" })}</h4>
        <div class="emoji">${emoji}</div>
        <p>${temp}°C</p>
        <p>${desc}</p>
      </div>`;
  });
}

function updateHourly(list, tzOffsetSeconds = 0) {
  hourlyContainer.innerHTML = "";
  hourNote.textContent = "";

  const now = Date.now() / 1000;
  let next = list.filter(i => i.dt > now).slice(0, 5);

  if (!next.length) {
    hourNote.textContent = "No hourly data.";
    return;
  }

  next.forEach(item => {
    const time = formatLocalTimeFromUnix(item.dt, tzOffsetSeconds);
    const emoji = weatherEmoji(item.weather[0].description);
    const temp = Math.round(item.main.temp);
    const desc = item.weather[0].description;

    hourlyContainer.innerHTML += `
      <div class="hour-card">
        <h4>${time}</h4>
        <div class="emoji">${emoji}</div>
        <p>${temp}°C</p>
        <p style="text-transform:capitalize">${desc}</p>
      </div>`;
  });
}