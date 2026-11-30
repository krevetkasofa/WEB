
const WEATHER_API = "https://api.open-meteo.com/v1/forecast";



const forecastDays = ["Сегодня", "Завтра", "Послезавтра"];


const locationName = document.getElementById("location-name");
const temperature = document.getElementById("temperature");
const weatherDescription = document.getElementById("weather-description");
const weatherIcon = document.getElementById("weather-icon");
const feelsLike = document.getElementById("feels-like");
const windSpeed = document.getElementById("wind-speed");
const humidity = document.getElementById("humidity");
const pressure = document.getElementById("pressure");
const forecastList = document.getElementById("forecast-list");
const cityModal = document.getElementById("city-modal");
const modalTitle = document.getElementById("modal-title");
const closeModalButton = document.getElementById("close-modal");
const addCityButton = document.getElementById("add-city-button");
const cityForm = document.getElementById("city-form");
const cityInput = document.getElementById("city-input");
const citySuggestions = document.getElementById("city-suggestions");
const inputError = document.getElementById("input-error");


function getWeatherInfo(code) {
    if (code === 0) {
        return { description: "Ясно", icon: "☀️" };
    }

    if (code === 1 || code === 2) {
        return { description: "Переменная облачность", icon: "🌤️" };
    }

    if (code === 3) {
        return { description: "Пасмурно", icon: "☁️" };
    }

    if ([45, 48].includes(code)) {
        return { description: "Туман", icon: "🌫️" };
    }

    if ([51, 53, 55, 56, 57].includes(code)) {
        return { description: "Морось", icon: "🌦️" };
    }

    if ([61, 63, 65, 66, 67].includes(code)) {
        return { description: "Дождь", icon: "🌧️" };
    }

    if ([71, 73, 75, 77].includes(code)) {
        return { description: "Снег", icon: "🌨️" };
    }

    if ([80, 81, 82].includes(code)) {
        return { description: "Ливень", icon: "🌧️" };
    }

    if ([85, 86].includes(code)) {
        return { description: "Снегопад", icon: "🌨️" };
    }

    if ([95, 96, 99].includes(code)) {
        return { description: "Гроза", icon: "⛈️" };
    }

    return { description: "Нет данных", icon: "❔" };
}

function formatTemperature(value) {
    if (value === null || !Number.isFinite(value)) {
        return "— °C";
    }

    const rounded = Math.round(value);
    return `${rounded > 0 ? "+" : ""}${rounded} °C`;
}


async function fetchWeather(latitude, longitude) {
    const params = new URLSearchParams({
        latitude: latitude,
        longitude: longitude,
        current: [
            "temperature_2m",
            "relative_humidity_2m",
            "apparent_temperature",
            "weather_code",
            "wind_speed_10m",
            "surface_pressure"
        ].join(","),
        daily: [
            "weather_code",
            "temperature_2m_max",
            "temperature_2m_min"
        ].join(","),
        timezone: "auto",
        forecast_days: "3",
        wind_speed_unit: "ms"
    });

    const response = await fetch(`${WEATHER_API}?${params}`);

    if (!response.ok) {
        throw new Error(`Ошибка HTTP: ${response.status}`);
    }

    return await response.json();
}

function renderCurrentWeather(data, name) {
    const current = data.current;
    const weather = getWeatherInfo(current.weather_code);

    locationName.textContent = name;
    temperature.textContent = formatTemperature(current.temperature_2m);
    weatherDescription.textContent = weather.description;
    weatherIcon.textContent = weather.icon;

    feelsLike.textContent = formatTemperature(current.apparent_temperature);
    windSpeed.textContent = `${current.wind_speed_10m ?? "—"} м/с`;
    humidity.textContent = `${current.relative_humidity_2m ?? "—"} %`;
    pressure.textContent = Number.isFinite(current.surface_pressure)
        ? `${Math.round(current.surface_pressure)} гПа`
        : "— гПа";
}

function renderForecast(data) {
    forecastList.innerHTML = "";

    const daily = data.daily;

    daily.time.forEach((date, index) => {
        const weather = getWeatherInfo(daily.weather_code[index]);

        const maxTemperature = formatTemperature(
            daily.temperature_2m_max[index]
        );

        const minTemperature = formatTemperature(
            daily.temperature_2m_min[index]
        );

        const card = document.createElement("article");
        card.classList.add("forecast-card");

        card.innerHTML = `
            <h3>${forecastDays[index]}</h3>
            <div class="forecast-icon">${weather.icon}</div>
            <p class="forecast-temperature">${maxTemperature}</p>
            <p class="forecast-description">
                Мин. ${minTemperature}
            </p>
            <p class="forecast-description">
                ${weather.description}
            </p>
        `;

        forecastList.appendChild(card);
    });
}

async function loadWeather(location) {
    try {
        const data = await fetchWeather(
            location.latitude,
            location.longitude
        );

        renderCurrentWeather(data, location.name);
        renderForecast(data);

        console.log("Полученные данные:", data);
    } catch (error) {
        console.error("Не удалось загрузить погоду:", error);
    }
}


let mainLocation = null;


let isMainLocationSelection = false;


const availableCities = [
    { name: "Москва", latitude: 55.7558, longitude: 37.6176 },
    { name: "Санкт-Петербург", latitude: 59.9343, longitude: 30.3351 },
    { name: "Казань", latitude: 55.7961, longitude: 49.1064 },
    { name: "Сочи", latitude: 43.5855, longitude: 39.7231 },
    { name: "Екатеринбург", latitude: 56.8389, longitude: 60.6057 }
];

function openCityModal(isMain = false) {
    isMainLocationSelection = isMain;

    modalTitle.textContent = isMain
        ? "Выберите своё местоположение"
        : "Добавить город";

    cityInput.value = "";
    inputError.textContent = "";
    inputError.hidden = true;
    citySuggestions.innerHTML = "";
    citySuggestions.hidden = true;

    closeModalButton.hidden = isMain;

    if (!cityModal.open) {
        cityModal.showModal();
    }

    cityInput.focus();
}

function closeCityModal() {
    cityModal.close();
}

function showInputError(message) {
    inputError.textContent = message;
    inputError.hidden = false;
}

function handleCitySubmit(event) {
    event.preventDefault();

    const cityName = cityInput.value.trim().toLowerCase();

    const selectedCity = availableCities.find(
        city => city.name.toLowerCase() === cityName
    );

    if (!selectedCity) {
        showInputError("Город не найден. Проверьте название.");
        return;
    }

    if (isMainLocationSelection) {
        mainLocation = selectedCity;
        closeCityModal();
        loadWeather(mainLocation);
    } else {
        showInputError(
            "Добавление дополнительных городов пока недоступно."
        );
    }
}




function getUserLocation() {
    if (!navigator.geolocation) {
        console.error("Браузер не поддерживает геолокацию");

        openCityModal(true);
        return;
    }

    navigator.geolocation.getCurrentPosition(
        (position) => {
            mainLocation = {
                name: "Текущее местоположение",
                latitude: position.coords.latitude,
                longitude: position.coords.longitude
            };

            console.log("Геолокация получена");

            loadWeather(mainLocation);
        },

        (error) => {
            console.error("Ошибка геолокации:", error.message);

            openCityModal(true);
        },

        {
            enableHighAccuracy: false,
            timeout: 10000,
            maximumAge: 0
        }
    );
}



function setupEventListeners() {
    addCityButton.addEventListener("click", () => {
        openCityModal(mainLocation === null);
    });

    closeModalButton.addEventListener("click", closeCityModal);

    cityForm.addEventListener("submit", handleCitySubmit);

    cityInput.addEventListener("input", () => {
        inputError.hidden = true;
    });

   
    cityModal.addEventListener("cancel", (event) => {
        if (isMainLocationSelection) {
            event.preventDefault();
        }
    });
}

function initApp() {
    setupEventListeners();
    getUserLocation();
}

initApp();
