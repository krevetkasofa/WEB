const WEATHER_API = "https://api.open-meteo.com/v1/forecast";
const GEOCODING_API = "https://geocoding-api.open-meteo.com/v1/search";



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
const citiesList = document.getElementById("cities-list");
const emptyMessage = document.getElementById("empty-message");
const backLocationButton = document.getElementById("back-location-button");
const loading = document.getElementById("loading");
const errorMessage = document.getElementById("error-message");
const errorText = document.getElementById("error-text");
const currentWeather = document.getElementById("current-weather");
const forecastSection = document.querySelector(".forecast");
const errorBackButton = document.getElementById("error-back-button");
const refreshButton = document.getElementById("refresh-button");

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




function showLoading() {
    loading.hidden = false;
    errorMessage.hidden = true;

    currentWeather.hidden = true;
    forecastSection.hidden = true;
}


function showSuccess() {
    loading.hidden = true;
    errorMessage.hidden = true;

    currentWeather.hidden = false;
    forecastSection.hidden = false;
}


function showError(message) {
    loading.hidden = true;

    errorText.textContent = message;
    errorMessage.hidden = false;

    currentWeather.hidden = true;
    forecastSection.hidden = true;

    errorBackButton.hidden =
        !mainLocation || activeLocation === mainLocation;
}



async function loadWeather(location) {
    activeLocation = location;

    const requestId = ++weatherRequestId;

    backLocationButton.hidden = activeLocation === mainLocation;

    renderCities();
    showLoading();

    try {
        const data = await fetchWeather(
            location.latitude,
            location.longitude
        );

        // Игнорируем устаревшие ответы сервера
        if (requestId !== weatherRequestId) {
            return;
        }

        location.weather = data;
        location.error = false;

        renderCurrentWeather(data, location.name);
        renderForecast(data);

        renderCities();
        showSuccess();

        console.log("Полученные данные:", data);

    } catch (error) {
        if (requestId !== weatherRequestId) {
            return;
        }

        location.error = true;
        location.weather = null;

        showError(
            `Не удалось загрузить погоду для локации «${location.name}». Проверьте подключение к интернету и попробуйте снова.`
        );

        renderCities();

        console.error("Не удалось загрузить погоду:", error);
    }
}


let mainLocation = null;
let additionalCities = [];
let activeLocation = null;
let weatherRequestId = 0;


// Ключ для хранения городов в localStorage
const STORAGE_KEY = "weather-app-locations";

// Сохранение основной локации и дополнительных городов
function saveLocations() {
    const savedData = {
        mainLocation: mainLocation
            ? {
                id: mainLocation.id,
                name: mainLocation.name,
                latitude: mainLocation.latitude,
                longitude: mainLocation.longitude,
                country: mainLocation.country || "",
                region: mainLocation.region || ""
            }
            : null,

        additionalCities: additionalCities.map(city => ({
            id: city.id,
            name: city.name,
            latitude: city.latitude,
            longitude: city.longitude,
            country: city.country || "",
            region: city.region || ""
        }))
    };

    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(savedData)
        );
    } catch (error) {
        console.error("Не удалось сохранить города:", error);
    }
}


function restoreLocations() {
    try {
        const savedData = localStorage.getItem(STORAGE_KEY);

        if (!savedData) {
            return false;
        }

        const parsedData = JSON.parse(savedData);

        if (
            !parsedData.mainLocation ||
            !Number.isFinite(parsedData.mainLocation.latitude) ||
            !Number.isFinite(parsedData.mainLocation.longitude) ||
            !Array.isArray(parsedData.additionalCities)
        ) {
            return false;
        }

        mainLocation = parsedData.mainLocation;
        additionalCities = parsedData.additionalCities;

        return true;
    } catch (error) {
        console.error("Не удалось загрузить сохранённые города:", error);
        return false;
    }
}


let isMainLocationSelection = false;


let selectedCity = null;

let searchTimeout = null;

let searchRequestId = 0;



// Получение списка городов через API
async function searchCities(query) {
    const params = new URLSearchParams({
        name: query,
        count: "10",
        language: "ru",
        format: "json"
    });

    const response = await fetch(`${GEOCODING_API}?${params}`);

    if (!response.ok) {
        throw new Error(`Ошибка HTTP: ${response.status}`);
    }

    const data = await response.json();

    return (data.results || []).filter(
        city => city.feature_code?.startsWith("PPL")
    );
}

// Сброс результатов поиска
function resetCitySearch() {
    clearTimeout(searchTimeout);
    searchRequestId++;
    selectedCity = null;

    citySuggestions.innerHTML = "";
    citySuggestions.hidden = true;
    inputError.textContent = "";
    inputError.hidden = true;
}

// Отображение выпадающего списка
function renderCitySuggestions(cities) {
    citySuggestions.innerHTML = "";

    if (cities.length === 0) {
        citySuggestions.hidden = true;
        showInputError("Город не найден. Проверьте название.");
        return;
    }

    cities.forEach(city => {
        const item = document.createElement("li");

        const button = document.createElement("button");
        button.type = "button";
        button.classList.add("city-option");

        const name = document.createElement("strong");
        name.textContent = city.name;

        const details = document.createElement("span");
        details.classList.add("city-option-details");

        details.textContent = [city.admin1, city.country]
            .filter(Boolean)
            .join(", ");

        button.appendChild(name);
        button.appendChild(details);

        // Выбор города из списка
        button.addEventListener("click", () => {
            selectedCity = {
                id: city.id,
                name: city.name,
                latitude: city.latitude,
                longitude: city.longitude,
                country: city.country || "",
                region: city.admin1 || ""
            };

            cityInput.value = city.name;
            citySuggestions.hidden = true;
            inputError.hidden = true;
        });

        item.appendChild(button);
        citySuggestions.appendChild(item);
    });

    citySuggestions.hidden = false;
}

function handleCityInput() {
    resetCitySearch();

    const query = cityInput.value.trim();

    if (query.length < 2) {
        return;
    }

    const requestId = searchRequestId;

    searchTimeout = setTimeout(async () => {
        try {
            const cities = await searchCities(query);

            if (requestId !== searchRequestId || !cityModal.open) {
                return;
            }

            renderCitySuggestions(cities);

        } catch (error) {
            if (requestId !== searchRequestId || !cityModal.open) {
                return;
            }

            citySuggestions.hidden = true;

            showInputError(
                "Не удалось выполнить поиск. Попробуйте ещё раз."
            );

            console.error("Ошибка поиска города:", error);
        }
    }, 350);
}


function openCityModal(isMain = false) {
    isMainLocationSelection = isMain;

    modalTitle.textContent = isMain
        ? "Выберите своё местоположение"
        : "Добавить город";

    cityInput.value = "";
    resetCitySearch();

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

// Переключение между локациями
function selectCity(city) {
    loadWeather(city);
}

function returnToMainLocation() {
    if (mainLocation) {
        loadWeather(mainLocation);
    }
}

// Отображение списка дополнительных городов
function renderCities() {
    citiesList.innerHTML = "";
    emptyMessage.hidden = additionalCities.length > 0;

    additionalCities.forEach(city => {
        const card = document.createElement("article");
        card.classList.add("city-card");
        if (activeLocation === city) {
            card.classList.add("active");
        }
        card.addEventListener("click", () => selectCity(city));

        const cityInfo = document.createElement("div");
        cityInfo.classList.add("city-info");
        const name = document.createElement("button");
        name.type = "button";
        name.classList.add("city-name");
        name.textContent = city.name;
        const country = document.createElement("p");
        country.classList.add("city-country");
        country.textContent = city.country || "";
        cityInfo.append(name, country);

        const weatherInfo = document.createElement("div");
        weatherInfo.classList.add("city-weather");
        const icon = document.createElement("span");
        icon.classList.add("city-weather-icon");
        const temp = document.createElement("span");
        temp.classList.add("city-temperature");

        if (city.weather) {
            icon.textContent = getWeatherInfo(city.weather.current.weather_code).icon;
            temp.textContent = formatTemperature(city.weather.current.temperature_2m);
        } else if (city.error) {
            icon.textContent = "⚠️";
            temp.textContent = "Нет данных";
        } else {
            icon.textContent = "⏳";
            temp.textContent = "Загрузка...";
        }
        weatherInfo.append(icon, temp);

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.classList.add("remove-city-button");
        removeButton.textContent = "×";
        removeButton.setAttribute("aria-label", `Удалить город ${city.name}`);
        removeButton.addEventListener("click", event => {
            event.stopPropagation();
            removeCity(city.id);
        });
        card.append(cityInfo, weatherInfo, removeButton);
        citiesList.appendChild(card);
    });
}

async function loadCityWeather(city) {
    city.error = false;
    try {
        const data = await fetchWeather(city.latitude, city.longitude);
        if (!city.weather) city.weather = data;
    } catch (error) {
        if (!city.weather) city.error = true;
        console.error(`Ошибка загрузки погоды для города ${city.name}:`, error);
    }
    renderCities();
}

function addCity(city) {
    const newCity = { ...city, weather: null, error: false };

    additionalCities.push(newCity);

    saveLocations();
    renderCities();
    loadCityWeather(newCity);
}

function removeCity(cityId) {
    const isActiveCity = activeLocation?.id === cityId;

    additionalCities = additionalCities.filter(
        city => city.id !== cityId
    );

    saveLocations();

    if (isActiveCity) {
        returnToMainLocation();
    } else {
        renderCities();
    }
}

function handleCitySubmit(event) {
    event.preventDefault();

    if (
        !selectedCity ||
        cityInput.value.trim() !== selectedCity.name
    ) {
        showInputError("Выберите существующий город из списка.");
        return;
    }

    if (isMainLocationSelection) {
        mainLocation = selectedCity;
        saveLocations();
        closeCityModal();
        loadWeather(mainLocation);
        return;
    }

    if (mainLocation && mainLocation.id === selectedCity.id) {
        showInputError("Этот город уже выбран как основной.");
        return;
    }

    const cityExists = additionalCities.some(
        city => city.id === selectedCity.id
    );

    if (cityExists) {
        showInputError("Этот город уже добавлен.");
        return;
    }

    addCity(selectedCity);
    closeCityModal();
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

            saveLocations();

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

    cityInput.addEventListener("input", handleCityInput);

    cityModal.addEventListener("close", resetCitySearch);

    cityModal.addEventListener("cancel", (event) => {
        if (isMainLocationSelection) {
            event.preventDefault();
        }
    });

    backLocationButton.addEventListener(
        "click",
        returnToMainLocation
    );

    errorBackButton.addEventListener(
        "click",
        returnToMainLocation
    );

    refreshButton.addEventListener("click", () => {
        if (activeLocation) {
            loadWeather(activeLocation);
        }
    });
}


function initApp() {
    setupEventListeners();

    const hasSavedLocations = restoreLocations();

    if (hasSavedLocations) {
        loadWeather(mainLocation);

        additionalCities.forEach(city => {
            loadCityWeather(city);
        });

        renderCities();
    } else {
        getUserLocation();
    }
}

initApp();