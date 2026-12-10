
import './App.css'

      
import { useEffect, useMemo, useState } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  useMap
} from "react-leaflet";

import "leaflet/dist/leaflet.css";
import "./App.css";

const RWANDA_CENTER = [-1.9403, 29.8739];

const CATEGORIES = [
  "All",
  "Hospital",
  "Clinic",
  "Medical Practice",
  "Pharmacy"
];

function getFacilityType(amenity) {
  if (amenity === "hospital") return "Hospital";
  if (amenity === "clinic") return "Clinic";
  if (amenity === "pharmacy") return "Pharmacy";
  return "Medical Practice";
}

function getCoordinates(element) {
  const lat = element.lat ?? element.center?.lat;
  const lng = element.lon ?? element.center?.lon;

  if (typeof lat !== "number" || typeof lng !== "number") {
    return null;
  }

  return { lat, lng };
}

function MapController({ selectedFacility, userLocation }) {
  const map = useMap();

  useEffect(() => {
    if (selectedFacility) {
      map.flyTo(
        [selectedFacility.lat, selectedFacility.lng],
        15,
        { duration: 1.2 }
      );
    }
  }, [selectedFacility, map]);

  useEffect(() => {
    if (userLocation) {
      map.flyTo(
        [userLocation.lat, userLocation.lng],
        14,
        { duration: 1.2 }
      );
    }
  }, [userLocation, map]);

  return null;
}

function FacilityCard({ facility, selected, onClick }) {
  return (
    <button
      className={`facility-card ${selected ? "selected" : ""}`}
      onClick={onClick}
    >
      <div className="facility-card-top">
        <span className="facility-icon">
          {facility.type === "Hospital"
            ? "🏥"
            : facility.type === "Pharmacy"
            ? "💊"
            : facility.type === "Clinic"
            ? "🩺"
            : "⚕️"}
        </span>

        <span className="facility-type">{facility.type}</span>
      </div>

      <h3>{facility.name}</h3>

      <p>{facility.address || "Address not available"}</p>

      <span className="view-details">View on map →</span>
    </button>
  );
}

function App() {
  const [facilities, setFacilities] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [selectedFacility, setSelectedFacility] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [locationMessage, setLocationMessage] = useState("");

  async function loadFacilities() {
    setLoading(true);
    setError("");

    const query = `
      [out:json][timeout:45];
      (
        node["amenity"~"^(hospital|clinic|doctors|pharmacy)$"](-2.85,28.85,-1.04,30.90);
        way["amenity"~"^(hospital|clinic|doctors|pharmacy)$"](-2.85,28.85,-1.04,30.90);
        relation["amenity"~"^(hospital|clinic|doctors|pharmacy)$"](-2.85,28.85,-1.04,30.90);
      );
      out center tags;
    `;

    try {
      const response = await fetch(
        "https://overpass-api.de/api/interpreter",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded"
          },
          body: "data=" + encodeURIComponent(query)
        }
      );

      if (!response.ok) {
        throw new Error("The map data service is temporarily unavailable.");
      }

      const data = await response.json();

      const results = data.elements
        .map((element) => {
          const coordinates = getCoordinates(element);

          if (!coordinates) return null;

          const tags = element.tags || {};
          const amenity = tags.amenity;

          return {
            id: `${element.type}-${element.id}`,
            name: tags.name || tags["name:en"] || "Unnamed facility",
            type: getFacilityType(amenity),
            lat: coordinates.lat,
            lng: coordinates.lng,
            address: [
              tags["addr:street"],
              tags["addr:city"] || tags["addr:district"]
            ].filter(Boolean).join(", "),
            phone: tags.phone || tags["contact:phone"] || "",
            website: tags.website || tags["contact:website"] || "",
            openingHours: tags.opening_hours || ""
          };
        })
        .filter(Boolean);

      setFacilities(results);
    } catch (err) {
      setError(
        err.message ||
        "Could not load healthcare facilities. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFacilities();
  }, []);

  const filteredFacilities = useMemo(() => {
    return facilities.filter((facility) => {
      const matchesCategory =
        category === "All" || facility.type === category;

      const searchText = search.toLowerCase();

      const matchesSearch =
        facility.name.toLowerCase().includes(searchText) ||
        facility.type.toLowerCase().includes(searchText) ||
        facility.address.toLowerCase().includes(searchText);

      return matchesCategory && matchesSearch;
    });
  }, [facilities, category, search]);

  function findMyLocation() {
    setLocationMessage("");

    if (!navigator.geolocation) {
      setLocationMessage("Your browser does not support location services.");
      return;
    }

    setLocationMessage("Finding your location...");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });

        setLocationMessage("Your location has been found.");
      },
      () => {
        setLocationMessage(
          "Location permission was denied or your location is unavailable."
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 10000
      }
    );
  }

  function openDirections(facility) {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${facility.lat},${facility.lng}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  const hospitalCount = facilities.filter(
    (item) => item.type === "Hospital"
  ).length;

  const clinicCount = facilities.filter(
    (item) => item.type === "Clinic"
  ).length;

  const pharmacyCount = facilities.filter(
    (item) => item.type === "Pharmacy"
  ).length;

  return (
    <div className="app">
      <header className="header">
        <div className="header-content">
          <a href="#" className="logo">
            <span className="logo-icon">✚</span>
            <span>Rwanda<span className="logo-highlight">Health</span></span>
          </a>

          <nav>
            <a href="#home">Home</a>
            <a href="#facilities">Facilities</a>
            <a href="#map">Map</a>
          </nav>

          <button className="location-button" onClick={findMyLocation}>
            <span>◎</span> My Location
          </button>
        </div>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <span className="hero-label">HEALTHCARE DIRECTORY IN RWANDA</span>

            <h1>
              Find the right healthcare
              <span> near you.</span>
            </h1>

            <p>
              Discover hospitals, clinics, pharmacies and medical
              facilities across Rwanda using one simple map.
            </p>

            <a href="#facilities" className="hero-button">
              Explore Facilities →
            </a>
          </div>

          <div className="hero-decoration">
            <div className="medical-circle">✚</div>
            <div className="small-circle circle-one"></div>
            <div className="small-circle circle-two"></div>
          </div>
        </section>

        <section className="statistics">
          <div className="stat-card">
            <span>🏥</span>
            <div>
              <h2>{hospitalCount}</h2>
              <p>Hospitals</p>
            </div>
          </div>

          <div className="stat-card">
            <span>🩺</span>
            <div>
              <h2>{clinicCount}</h2>
              <p>Clinics</p>
            </div>
          </div>

          <div className="stat-card">
            <span>💊</span>
            <div>
              <h2>{pharmacyCount}</h2>
              <p>Pharmacies</p>
            </div>
          </div>

          <div className="stat-card">
            <span>📍</span>
            <div>
              <h2>{facilities.length}</h2>
              <p>Total facilities</p>
            </div>
          </div>
        </section>

        <section className="directory-section" id="facilities">
          <div className="section-heading">
            <div>
              <span className="section-label">EXPLORE HEALTHCARE</span>
              <h2>Find healthcare facilities</h2>
              <p>Search and discover healthcare locations in Rwanda.</p>
            </div>

            <button
              className="refresh-button"
              onClick={loadFacilities}
              disabled={loading}
            >
              ↻ Refresh
            </button>
          </div>

          <div className="search-box">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search by facility name or location..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            {search && (
              <button onClick={() => setSearch("")}>Clear</button>
            )}
          </div>

          <div className="filter-buttons">
            {CATEGORIES.map((item) => (
              <button
                key={item}
                className={category === item ? "active-filter" : ""}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          {locationMessage && (
            <p className="location-message">{locationMessage}</p>
          )}

          {error && (
            <div className="error-message">
              <p>{error}</p>
              <button onClick={loadFacilities}>Try again</button>
            </div>
          )}

          <div className="directory-layout">
            <div className="facilities-panel">
              <div className="panel-heading">
                <h3>Available facilities</h3>
                <span>{filteredFacilities.length} found</span>
              </div>

              {loading ? (
                <div className="loading">
                  <div className="spinner"></div>
                  <p>Loading facilities in Rwanda...</p>
                </div>
              ) : filteredFacilities.length === 0 ? (
                <div className="empty-state">
                  <span>🔎</span>
                  <h3>No facilities found</h3>
                  <p>Try another search or category.</p>
                </div>
              ) : (
                <div className="facility-list">
                  {filteredFacilities.map((facility) => (
                    <FacilityCard
                      key={facility.id}
                      facility={facility}
                      selected={selectedFacility?.id === facility.id}
                      onClick={() => setSelectedFacility(facility)}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="map-panel" id="map">
              <div className="map-heading">
                <div>
                  <h3>Explore the map</h3>
                  <p>Healthcare locations across Rwanda</p>
                </div>

                <button onClick={findMyLocation} title="Find my location">
                  ◎
                </button>
              </div>

              <MapContainer
                center={RWANDA_CENTER}
                zoom={8}
                scrollWheelZoom={true}
                className="leaflet-map"
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <MapController
                  selectedFacility={selectedFacility}
                  userLocation={userLocation}
                />

                {filteredFacilities.map((facility) => (
                  <CircleMarker
                    key={facility.id}
                    center={[facility.lat, facility.lng]}
                    radius={
                      selectedFacility?.id === facility.id ? 10 : 7
                    }
                    pathOptions={{
                      color: "#ffffff",
                      weight: 2,
                      fillColor:
                        facility.type === "Hospital"
                          ? "#087f72"
                          : facility.type === "Clinic"
                          ? "#2685d8"
                          : facility.type === "Pharmacy"
                          ? "#e99a28"
                          : "#8255bd",
                      fillOpacity: 0.95
                    }}
                    eventHandlers={{
                      click: () => setSelectedFacility(facility)
                    }}
                  >
                    <Popup>
                      <div className="popup-content">
                        <strong>{facility.name}</strong>
                        <p>{facility.type}</p>

                        {facility.phone && (
                          <p>Phone: {facility.phone}</p>
                        )}

                        <button
                          onClick={() => openDirections(facility)}
                        >
                          Get directions
                        </button>
                      </div>
                    </Popup>
                  </CircleMarker>
                ))}

                {userLocation && (
                  <CircleMarker
                    center={[userLocation.lat, userLocation.lng]}
                    radius={9}
                    pathOptions={{
                      color: "#ffffff",
                      weight: 3,
                      fillColor: "#e23d3d",
                      fillOpacity: 1
                    }}
                  >
                    <Popup>Your current location</Popup>
                  </CircleMarker>
                )}
              </MapContainer>
            </div>
          </div>
        </section>

        <section className="information-section">
          <h2>Healthcare information at your fingertips</h2>
          <p>
            Use Rwanda Health to explore healthcare facilities and
            locate services more easily.
          </p>

          <div className="information-grid">
            <div>
              <span>🔍</span>
              <h3>Easy Search</h3>
              <p>Find healthcare facilities by name or category.</p>
            </div>

            <div>
              <span>📍</span>
              <h3>Location Services</h3>
              <p>View your location and nearby mapped facilities.</p>
            </div>

            <div>
              <span>🗺️</span>
              <h3>Interactive Map</h3>
              <p>Explore facility locations across Rwanda.</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <h2>RwandaHealth</h2>
        <p>Helping people discover healthcare facilities in Rwanda.</p>
        <p className="footer-small">
          Map data © OpenStreetMap contributors.
        </p>
      </footer>
    </div>
  );
}



export default App
