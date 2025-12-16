const API_KEY = "PYV4xuUOWXx72nxZPhruGd7cFE8pVy2n"; // ISI API KEY TOMTOM DI SINI

let sampling = null;
let previous = null;
const DELTA_T = 10 / 60; // 10 detik = 0,1667 menit

window.onload = function () {

  if (typeof tt === "undefined") {
    alert("TomTom SDK gagal dimuat!");
    return;
  }

  tt.setProductInfo("traffic-lab", "1.0");

  /* ================= NAVIGASI ================= */
  const landing = document.getElementById("landing");
  const pages   = document.getElementById("pages");

  const btnHome     = document.getElementById("btn-home");
  const btnFitur    = document.getElementById("btn-fitur");
  const btnTutorial = document.getElementById("btn-tutorial");
  const btnKonsep   = document.getElementById("btn-konsep");
  const btnAnalisis = document.getElementById("btn-analisis");

  const secFitur    = document.getElementById("sec-fitur");
  const secTutorial = document.getElementById("sec-tutorial");
  const secKonsep   = document.getElementById("sec-konsep");
  const secAnalisis = document.getElementById("sec-analisis");

  const allSections = [secFitur, secTutorial, secKonsep, secAnalisis];

  function showSection(section) {
    allSections.forEach(s => s.classList.add("hidden"));
    section.classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (section === secAnalisis && map)
      setTimeout(() => map.resize(), 300);
  }

  function openPage(section) {
    landing.classList.add("hidden");
    pages.classList.remove("hidden");
    pages.classList.add("active");

    showSection(section);
  }

  btnFitur.onclick    = () => openPage(secFitur);
  btnTutorial.onclick = () => openPage(secTutorial);
  btnKonsep.onclick   = () => openPage(secKonsep);
  btnAnalisis.onclick = () => openPage(secAnalisis);

  btnHome.onclick = () => {
     pages.classList.remove("active");
    pages.classList.add("hidden");
    landing.classList.remove("hidden");
    allSections.forEach(s => s.classList.add("hidden"));
  };

  /* ================= UI ================= */
  const statusEl    = document.getElementById("status");
  const detailsEl   = document.getElementById("details");
  const tableBody   = document.getElementById("history-table");
  const downloadBtn = document.getElementById("download-btn");

  const history = [];

  /* ================= WARNA STATUS ================= */
  function getStatusColors(label) {
    if (label === "LANCAR") {
      return {
        chartBorder: "#22c55e",
        chartBg: "rgba(34,197,94,0.25)"
      };
    }
    if (label === "PADAT") {
      return {
        chartBorder: "#facc15",
        chartBg: "rgba(250,204,21,0.25)"
      };
    }
    return {
      chartBorder: "#ef4444",
      chartBg: "rgba(239,68,68,0.25)"
    };
  }

  /* ================= CHART ================= */
  const ctx = document.getElementById("speed-chart").getContext("2d");
  const speedChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: [],
      datasets: [{
        label: "Kecepatan (km/jam)",
        data: [],
        borderWidth: 3,
        tension: 0.3,
        fill: true
      }]
    },
    options: {
      responsive: true,
      animation: false,
      scales: {
        y: { beginAtZero: true }
      }
    }
  });

  /* ================= MAP ================= */
  const map = tt.map({
    key: API_KEY,
    container: "map",
    center: [106.816, -6.2],
    zoom: 12
  });
  map.addControl(new tt.NavigationControl());

  let marker = null;

  map.on("click", e => {
    setPoint(e.lngLat.lat, e.lngLat.lng);
  });


  /* ================= SEARCH LOKASI (AUTOCOMPLETE) ================= */
const searchInput  = document.getElementById("search-input");
const searchBtn    = document.getElementById("search-btn");
const searchResults = document.getElementById("search-results");

function renderSearchResults(results) {
  searchResults.innerHTML = "";
  searchResults.classList.remove("hidden");

  results.forEach(place => {
    const div = document.createElement("div");
    div.className = "search-item";
    div.textContent = place.address.freeformAddress;

    div.onclick = () => {
      const pos = place.position;

      map.flyTo({
        center: [pos.lng, pos.lat],
        zoom: 15
      });

      setPoint(pos.lat, pos.lng);
      searchResults.classList.add("hidden");
      searchInput.value = place.address.freeformAddress;
    };

    searchResults.appendChild(div);
  });
}

searchInput.addEventListener("input", () => {
  const query = searchInput.value.trim();
  if (query.length < 3) {
    searchResults.classList.add("hidden");
    return;
  }

  tt.services.fuzzySearch({
    key: API_KEY,
    query: query,
    limit: 5
  })
  .then(res => {
    if (res.results.length) {
      renderSearchResults(res.results);
    } else {
      searchResults.classList.add("hidden");
    }
  })
  .catch(console.error);
});

searchBtn.onclick = () => {
  const query = searchInput.value.trim();
  if (!query) return;

  tt.services.fuzzySearch({
    key: API_KEY,
    query,
    limit: 1
  })
  .then(res => {
    if (!res.results.length) return;
    const pos = res.results[0].position;

    map.flyTo({
      center: [pos.lng, pos.lat],
      zoom: 15
    });

    setPoint(pos.lat, pos.lng);
    searchResults.classList.add("hidden");
  });
};

/* ================= LOKASI SAYA ================= */
const myLocationBtn = document.getElementById("my-location-btn");

myLocationBtn.onclick = () => {
  if (!navigator.geolocation) {
    alert("Browser tidak mendukung GPS");
    return;
  }

  myLocationBtn.textContent = "Mencari lokasi...";

  navigator.geolocation.getCurrentPosition(
    pos => {
      const lat = pos.coords.latitude;
      const lon = pos.coords.longitude;

      map.flyTo({
        center: [lon, lat],
        zoom: 15
      });

      setPoint(lat, lon);

      myLocationBtn.textContent = "📍 Lokasi Saya";
    },
    err => {
      alert("Gagal mengambil lokasi. Pastikan GPS aktif & izin diberikan.");
      myLocationBtn.textContent = "📍 Lokasi Saya";
    },
    {
      enableHighAccuracy: true,
      timeout: 10000
    }
  );
};




  /* ================= ANALISIS ================= */
  function resetData() {
    if (sampling) clearInterval(sampling);
    sampling = null;
    previous = null;
    history.length = 0;
    tableBody.innerHTML = "";
    speedChart.data.labels = [];
    speedChart.data.datasets[0].data = [];
    speedChart.update();
    statusEl.textContent = "-";
    detailsEl.textContent = "";
  }

  function setPoint(lat, lon) {
    resetData();
    if (marker) marker.remove();
    marker = new tt.Marker().setLngLat([lon, lat]).addTo(map);
    fetchTraffic(lat, lon);
    sampling = setInterval(() => fetchTraffic(lat, lon), 10000);
  }

  function fetchTraffic(lat, lon) {
    fetch(
      `https://api.tomtom.com/traffic/services/4/flowSegmentData/relative0/10/json?key=${API_KEY}&point=${lat},${lon}&unit=KMPH`
    )
      .then(r => r.json())
      .then(d => {

        const seg = d.flowSegmentData;
        const v  = seg.currentSpeed;
        const vf = seg.freeFlowSpeed;

       const ratio = v / vf;

        const label =
          ratio >= 0.8 ? "LANCAR" :
          ratio >= 0.5 ? "PADAT"  :
                        "MACET";


        const now = Date.now();

          let vPrev = null;
          let dt = null;
          let dvdt = 0;

          if (previous) {
            vPrev = previous.v;
            dt = DELTA_T;
            dvdt = (v - vPrev) / dt;
          }

          history.push({
          time: new Date(now).toLocaleTimeString("id-ID"),
          v,
          vPrev,
          dt,
          dvdt,
          ratio,   // ⬅ rasio disimpan
          vf,      // ⬅ simpan juga v_free
          label
        });


              /* === WAJIB PALING BAWAH === */
              previous = { v, time: now };



        const colors = getStatusColors(label);

        statusEl.textContent = label;
        statusEl.className = "badge " + label.toLowerCase();

        detailsEl.textContent =
        `Kecepatan: ${v} km/jam\n` +
        `Kecepatan bebas: ${vf} km/jam\n` +
        `Rasio (v/vf): ${ratio.toFixed(3)}\n` +
        `v′(tᵢ): ${dvdt.toFixed(2)} km/jam/menit`;


        speedChart.data.labels.push(new Date().toLocaleTimeString());
        speedChart.data.datasets[0].data.push(v);
        speedChart.data.datasets[0].borderColor = colors.chartBorder;
        speedChart.data.datasets[0].backgroundColor = colors.chartBg;
        speedChart.update();

        renderTable();
      });
  }

  function renderTable() {
  tableBody.innerHTML = "";

  history.forEach((r, i) => {
    const tr = document.createElement("tr");
    tr.style.cursor = "pointer";

    tr.innerHTML = `
      <td>${i + 1}</td>
      <td>${r.time}</td>
      <td>${r.v.toFixed(2)}</td>
      <td>${r.label}</td>
      <td>${Number(r.dvdt.toFixed(3))}</td>

    `;

    tr.onclick = () => showCalculation(i);

    tableBody.appendChild(tr);
  });
}


  function showCalculation(i) {
  const r = history[i];
  const box = document.getElementById("calc-detail");

  if (r.vPrev === null) {
    box.textContent = "Data pertama, belum bisa dihitung turunan.";
    return;
  }

 box.textContent =
`Perhitungan turunan numerik (beda mundur)

v(tᵢ)    = ${r.v.toFixed(2)} km/jam
v(tᵢ₋₁)  = ${r.vPrev.toFixed(2)} km/jam

Δt       = ${r.dt.toFixed(3)} menit
         = ${Math.round(r.dt * 60)} detik

v'(tᵢ)   = ( ${r.v.toFixed(2)} − ${r.vPrev.toFixed(2)} ) / ${r.dt.toFixed(3)}
         = ${Number(r.dvdt.toFixed(3))} km/jam/menit


Perhitungan rasio kecepatan

v        = ${r.v.toFixed(2)} km/jam
v_free   = ${r.vf.toFixed(2)} km/jam

R        = v / v_free
         = ${r.v.toFixed(2)} / ${r.vf.toFixed(2)}
         = ${Number(r.ratio.toFixed(3))}
`;

  }


  /* ================= CSV ================= */
  downloadBtn.onclick = () => {
    let csv = "\uFEFFNo;Waktu;Kecepatan(km/jam);Status;v'(ti)(km/jam/menit);Rasio(v/vf)\n";
    history.forEach((r, i) => {
      csv += `${i + 1};${r.time};${r.v.toFixed(2)};${r.label};${r.dvdt.toFixed(3)};${r.ratio.toFixed(3)}\n`;
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "traffic_lab_data.csv";
    a.click();
  };

};
