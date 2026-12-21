(function () {
  'use strict';

  var stage = document.getElementById('travel-map-stage');
  var dataEl = document.getElementById('travel-data-json');
  var postsEl = document.getElementById('travel-posts-json');
  if (!stage || !dataEl || typeof d3 === 'undefined' || typeof topojson === 'undefined') {
    return;
  }

  var travelData;
  var postsMap = {};
  try {
    travelData = JSON.parse(dataEl.textContent || '{}');
  } catch (e) {
    console.error('Failed to parse travel data JSON', e);
    return;
  }
  try {
    if (postsEl) {
      postsMap = JSON.parse(postsEl.textContent || '{}');
    }
  } catch (e) {
    postsMap = {};
  }

  var countries = Array.isArray(travelData.countries) ? travelData.countries : [];
  var worldUrl = stage.getAttribute('data-world-url') || '/assets/data/world-110m.json';
  var chinaUrl = stage.getAttribute('data-china-url') || '';
  var loadingEl = document.getElementById('travel-map-loading');
  var tooltipEl = document.getElementById('travel-tooltip');

  // Lookup maps
  var countryByCode = new Map();
  var numericToCountry = new Map();
  var visitedProvinces = new Map();
  var allCities = [];
  var continentsSet = new Set();
  var essaySlugs = new Set();

  countries.forEach(function (country) {
    countryByCode.set(country.code, country);
    if (country.continent) continentsSet.add(country.continent);
    if (country.post_slug && postsMap[country.post_slug]) {
      essaySlugs.add(country.post_slug);
    }
    (country.numeric || []).forEach(function (num) {
      numericToCountry.set(String(num).padStart(3, '0'), country);
    });
    if (country.code === 'CN' && Array.isArray(country.provinces)) {
      country.provinces.forEach(function (prov) {
        visitedProvinces.set(String(prov.adcode), prov);
      });
    }
    (country.cities || []).forEach(function (city) {
      if (city.post_slug && postsMap[city.post_slug]) {
        essaySlugs.add(city.post_slug);
      }
      allCities.push({
        name: city.name,
        zh: city.zh,
        note: city.note || '',
        year: city.year != null ? String(city.year) : '',
        coords: city.coords,
        label_dir: city.label_dir || 'right',
        post_slug: city.post_slug || null,
        post: city.post_slug ? postsMap[city.post_slug] || null : null,
        country: country
      });
    });
  });

  // Sync dynamic stats
  var statCountries = document.getElementById('stat-countries');
  var statWorldPct = document.getElementById('stat-world-pct');
  var statProvinces = document.getElementById('stat-provinces');
  var statProvincesSub = document.getElementById('stat-provinces-sub');
  var statCities = document.getElementById('stat-cities');
  var statCitiesSub = document.getElementById('stat-cities-sub');
  var statEssays = document.getElementById('stat-essays');
  var cityCountryCodes = [];
  countries.forEach(function (country) {
    if (country.cities && country.cities.length && cityCountryCodes.indexOf(country.code) === -1) {
      cityCountryCodes.push(country.code);
    }
  });
  var worldPctStr = ((countries.length / 195) * 100).toFixed(1);
  if (statCountries) statCountries.textContent = String(countries.length);
  if (statWorldPct) statWorldPct.textContent = worldPctStr + '% of 195 · ' + continentsSet.size + ' continents';
  if (statProvinces) statProvinces.innerHTML = visitedProvinces.size + '<span class="travel-stat-denom"> / 34</span>';
  if (statProvincesSub) statProvincesSub.textContent = ((visitedProvinces.size / 34) * 100).toFixed(1) + '% explored';
  if (statCities) statCities.textContent = String(allCities.length);
  if (statCitiesSub && cityCountryCodes.length) statCitiesSub.textContent = cityCountryCodes.join(' · ');
  if (statEssays) statEssays.textContent = String(essaySlugs.size);

  var WIDTH = 960;
  var HEIGHT = 500;
  var LABEL_ZOOM_THRESHOLD = 1.85;

  var REGION_PRESETS = {
    world: null,
    china: { center: [105, 34.5], scale: 3.25 },
    usa: { center: [-97, 39], scale: 3.1 },
    americas: { center: [-88, 15], scale: 2.35 }
  };

  var regionButtons = Array.prototype.slice.call(document.querySelectorAll('.travel-pill[data-region]'));
  var directoryCards = Array.prototype.slice.call(document.querySelectorAll('.travel-country-card[data-country]'));

  function setActiveRegionButton(region) {
    regionButtons.forEach(function (btn) {
      var active = btn.getAttribute('data-region') === region;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function hideTooltip() {
    if (!tooltipEl) return;
    tooltipEl.hidden = true;
    tooltipEl.innerHTML = '';
  }

  function positionTooltip(clientX, clientY) {
    if (!tooltipEl || tooltipEl.hidden) return;
    var rect = stage.getBoundingClientRect();
    var relX = clientX - rect.left;
    var relY = clientY - rect.top;
    var tipW = tooltipEl.offsetWidth || 180;
    var tipH = tooltipEl.offsetHeight || 60;
    var pad = 12;

    var left = relX + 16;
    if (left + tipW + pad > rect.width) {
      left = relX - tipW - 16;
    }
    if (left < pad) left = pad;

    var top = relY - tipH - 12;
    if (top < pad) {
      top = relY + 18;
    }
    if (top + tipH + pad > rect.height) {
      top = Math.max(pad, rect.height - tipH - pad);
    }

    tooltipEl.style.left = left + 'px';
    tooltipEl.style.top = top + 'px';
  }

  function showCountryTooltip(country, fallbackName, clientX, clientY) {
    if (!tooltipEl) return;
    if (!country) {
      tooltipEl.innerHTML = '<div class="tt-muted">' + escapeHtml(fallbackName || 'Unknown') + '</div>';
      tooltipEl.hidden = false;
      positionTooltip(clientX, clientY);
      return;
    }
    var statusLabel = country.status === 'lived' ? 'Lived' : 'Visited';
    var statusClass = country.status === 'lived' ? 'is-lived' : 'is-visited';
    var html =
      '<div class="tt-header">' +
      '<span class="tt-flag">' + escapeHtml(country.flag || '') + '</span>' +
      '<strong>' + escapeHtml(country.name) + '</strong>' +
      '<span class="tt-en">' + escapeHtml(country.zh) + '</span>' +
      '</div>' +
      '<div class="tt-meta">' +
      '<span class="tt-status ' + statusClass + '">' + statusLabel + '</span>' +
      (country.year != null && country.year !== '' ? '<span class="tt-year">' + escapeHtml(country.year) + '</span>' : '') +
      (country.note ? '<span class="tt-note">' + escapeHtml(country.note) + '</span>' : '') +
      '</div>';

    if (country.cities && country.cities.length) {
      var names = country.cities.map(function (c) { return c.name; }).join(' · ');
      html += '<div class="tt-cities">' + escapeHtml(names) + '</div>';
      html += '<div class="tt-action">Click to zoom into cities →</div>';
    } else {
      html += '<div class="tt-action">Click to focus →</div>';
    }
    tooltipEl.innerHTML = html;
    tooltipEl.hidden = false;
    positionTooltip(clientX, clientY);
  }

  function showCityTooltip(city, clientX, clientY) {
    if (!tooltipEl) return;
    var statusClass = city.country.status === 'lived' ? 'is-lived' : 'is-visited';
    var html =
      '<div class="tt-header">' +
      '<span class="tt-dot ' + statusClass + '"></span>' +
      '<strong>' + escapeHtml(city.name) + '</strong>' +
      '<span class="tt-en">' + escapeHtml(city.zh) + '</span>' +
      '</div>' +
      '<div class="tt-meta">' +
      '<span>' + escapeHtml((city.country.flag || '') + ' ' + city.country.name) + '</span>' +
      (city.year ? '<span class="tt-year">' + escapeHtml(city.year) + '</span>' : '') +
      (city.note ? '<span class="tt-note">' + escapeHtml(city.note) + '</span>' : '') +
      '</div>';
    if (city.post) {
      html += '<div class="tt-action">Read “' + escapeHtml(city.post.title) + '” →</div>';
    } else {
      html += '<div class="tt-action">Click to focus city →</div>';
    }
    tooltipEl.innerHTML = html;
    tooltipEl.hidden = false;
    positionTooltip(clientX, clientY);
  }

  function setHoveredCountry(code, on) {
    if (!code) return;
    d3.selectAll('.map-country[data-country="' + code + '"]').classed('is-hovered', on);
    d3.selectAll('.city-marker[data-country="' + code + '"]').classed('is-country-hovered', on);
    directoryCards.forEach(function (card) {
      if (card.getAttribute('data-country') === code) {
        card.classList.toggle('is-hovered', on);
      }
    });
  }

  var provinceChips = Array.prototype.slice.call(document.querySelectorAll('.travel-province-chip[data-province]'));

  function setHoveredProvince(adcode, on) {
    if (!adcode) return;
    d3.selectAll('.map-province[data-province="' + adcode + '"]').classed('is-hovered', on);
    provinceChips.forEach(function (chip) {
      if (chip.getAttribute('data-province') === adcode) {
        chip.classList.toggle('is-hovered', on);
      }
    });
  }

  function showProvinceTooltip(props, visited, clientX, clientY) {
    if (!tooltipEl) return;
    if (!visited) {
      tooltipEl.innerHTML = '<div class="tt-muted">' + escapeHtml(props.name + ' · ' + props.zh) + '</div>';
      tooltipEl.hidden = false;
      positionTooltip(clientX, clientY);
      return;
    }
    var china = countryByCode.get('CN');
    var flag = china && china.flag ? china.flag : '🇨🇳';
    var provData = visitedProvinces.get(String(props.adcode || ''));
    var yearHtml = provData && provData.year != null && provData.year !== ''
      ? '<span class="tt-year">' + escapeHtml(provData.year) + '</span>'
      : '';
    tooltipEl.innerHTML =
      '<div class="tt-header">' +
      '<span class="tt-dot is-lived"></span>' +
      '<strong>' + escapeHtml(props.name) + '</strong>' +
      '<span class="tt-en">' + escapeHtml(props.zh) + '</span>' +
      '</div>' +
      '<div class="tt-meta">' +
      '<span class="tt-status is-lived">Visited</span>' +
      yearHtml +
      '<span>' + escapeHtml(flag + ' China') + '</span>' +
      '</div>';
    tooltipEl.hidden = false;
    positionTooltip(clientX, clientY);
  }

  function labelOffset(dir) {
    switch (dir) {
      case 'left':
        return { x: -8, y: 3.5, anchor: 'end' };
      case 'top':
        return { x: 0, y: -9, anchor: 'middle' };
      case 'bottom':
        return { x: 0, y: 15, anchor: 'middle' };
      case 'right':
      default:
        return { x: 8, y: 3.5, anchor: 'start' };
    }
  }

  var worldFetch = fetch(worldUrl).then(function (resp) {
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    return resp.json();
  });
  var chinaFetch = chinaUrl
    ? fetch(chinaUrl).then(function (resp) { return resp.ok ? resp.json() : null; }).catch(function () { return null; })
    : Promise.resolve(null);

  Promise.all([worldFetch, chinaFetch])
    .then(function (results) {
      var world = results[0];
      var chinaGeo = results[1];
      var hasChinaProvinces = Boolean(chinaGeo && Array.isArray(chinaGeo.features) && chinaGeo.features.length);
      if (loadingEl) loadingEl.remove();

      var allFeatures = topojson.feature(world, world.objects.countries).features;
      var features = allFeatures.filter(function (f) {
        return String(f.id).padStart(3, '0') !== '010';
      });
      var filteredCollection = {
        type: 'FeatureCollection',
        features: features
      };

      var projection = d3.geoNaturalEarth1().fitExtent([[18, 16], [WIDTH - 18, HEIGHT - 16]], filteredCollection);
      var path = d3.geoPath(projection);

      // Pre-project city coordinates once for smooth zooming
      allCities.forEach(function (c) {
        c._pt = projection(c.coords) || [0, 0];
      });

      var svg = d3.select(stage)
        .insert('svg', '#travel-tooltip')
        .attr('id', 'travel-map-svg')
        .attr('viewBox', '0 0 ' + WIDTH + ' ' + HEIGHT)
        .attr('preserveAspectRatio', 'xMidYMid meet')
        .attr('role', 'img')
        .attr('aria-label', 'Interactive world map highlighting visited and lived countries');

      var viewport = svg.append('g').attr('class', 'map-viewport');

      // Sphere backdrop first so graticule lines remain crisp on top
      viewport.append('path')
        .datum({ type: 'Sphere' })
        .attr('class', 'map-sphere')
        .attr('d', path);

      // Subtle latitude/longitude grid
      viewport.append('path')
        .datum(d3.geoGraticule10())
        .attr('class', 'map-graticule')
        .attr('d', path);

      // Country paths
      var countriesLayer = viewport.append('g').attr('class', 'countries-layer');
      countriesLayer.selectAll('path.map-country')
        .data(features)
        .enter()
        .append('path')
        .attr('class', function (d) {
          var id = String(d.id).padStart(3, '0');
          var country = numericToCountry.get(id);
          if (!country) return 'map-country';
          return 'map-country is-' + country.status;
        })
        .attr('data-country', function (d) {
          var id = String(d.id).padStart(3, '0');
          var country = numericToCountry.get(id);
          return country ? country.code : null;
        })
        .attr('d', path)
        .on('mouseenter', function (event, d) {
          var id = String(d.id).padStart(3, '0');
          var country = numericToCountry.get(id);
          if (country) setHoveredCountry(country.code, true);
          showCountryTooltip(country, d.properties && d.properties.name, event.clientX, event.clientY);
        })
        .on('mousemove', function (event) {
          positionTooltip(event.clientX, event.clientY);
        })
        .on('mouseleave', function (event, d) {
          var id = String(d.id).padStart(3, '0');
          var country = numericToCountry.get(id);
          if (country) setHoveredCountry(country.code, false);
          hideTooltip();
        })
        .on('click', function (event, d) {
          var id = String(d.id).padStart(3, '0');
          var country = numericToCountry.get(id);
          if (!country) return;
          if (country.code === 'CN') {
            applyRegionPreset('china');
            return;
          }
          if (country.code === 'US') {
            applyRegionPreset('usa');
            return;
          }
          if (country.focus_center && country.focus_scale) {
            focusCoords(country.focus_center, country.focus_scale);
            setActiveRegionButton('');
          }
        });

      // China provincial layer (shown smoothly when zoomed in >= LABEL_ZOOM_THRESHOLD)
      if (hasChinaProvinces) {
        var provincesLayer = viewport.append('g').attr('class', 'china-provinces-layer');
        provincesLayer.selectAll('path.map-province')
          .data(chinaGeo.features)
          .enter()
          .append('path')
          .attr('class', function (d) {
            var adcode = String(d.properties && d.properties.adcode || '');
            return visitedProvinces.has(adcode) ? 'map-province is-visited' : 'map-province';
          })
          .attr('data-province', function (d) {
            return String(d.properties && d.properties.adcode || '');
          })
          .attr('d', path)
          .on('mouseenter', function (event, d) {
            var props = d.properties || {};
            var adcode = String(props.adcode || '');
            var isVisited = visitedProvinces.has(adcode);
            setHoveredProvince(adcode, true);
            setHoveredCountry('CN', true);
            showProvinceTooltip(props, isVisited, event.clientX, event.clientY);
          })
          .on('mousemove', function (event) {
            positionTooltip(event.clientX, event.clientY);
          })
          .on('mouseleave', function (event, d) {
            var adcode = String(d.properties && d.properties.adcode || '');
            setHoveredProvince(adcode, false);
            setHoveredCountry('CN', false);
            hideTooltip();
          })
          .on('click', function () {
            if (currentZoomK < 2.2) {
              applyRegionPreset('china');
            }
          });
      }

      // Cities layer
      var citiesLayer = viewport.append('g').attr('class', 'cities-layer');
      var cityGroups = citiesLayer.selectAll('g.city-marker')
        .data(allCities)
        .enter()
        .append('g')
        .attr('class', function (c) {
          var cls = 'city-marker status-' + c.country.status;
          if (c.post) cls += ' has-post';
          return cls;
        })
        .attr('data-country', function (c) { return c.country.code; })
        .attr('data-city', function (c) { return c.name; })
        .attr('transform', function (c) {
          return 'translate(' + c._pt[0] + ',' + c._pt[1] + ') scale(1)';
        });

      // Invisible generous hit target for easy hover/click
      cityGroups.append('circle')
        .attr('class', 'city-hit')
        .attr('r', 10);

      cityGroups.append('circle')
        .attr('class', 'city-halo')
        .attr('r', function (c) { return c.post ? 8.2 : 6.5; });

      cityGroups.append('circle')
        .attr('class', 'city-dot')
        .attr('r', function (c) { return c.post ? 3.8 : 3.2; });

      cityGroups.append('text')
        .attr('class', 'city-label')
        .attr('x', function (c) { return labelOffset(c.label_dir).x; })
        .attr('y', function (c) { return labelOffset(c.label_dir).y; })
        .attr('text-anchor', function (c) { return labelOffset(c.label_dir).anchor; })
        .text(function (c) { return c.name; });

      cityGroups
        .on('mouseenter', function (event, c) {
          event.stopPropagation();
          d3.select(this).classed('is-hovered', true).raise();
          setHoveredCountry(c.country.code, true);
          showCityTooltip(c, event.clientX, event.clientY);
        })
        .on('mousemove', function (event) {
          event.stopPropagation();
          positionTooltip(event.clientX, event.clientY);
        })
        .on('mouseleave', function (event, c) {
          event.stopPropagation();
          d3.select(this).classed('is-hovered', false);
          setHoveredCountry(c.country.code, false);
          hideTooltip();
        })
        .on('click', function (event, c) {
          event.stopPropagation();
          if (c.post && c.post.url) {
            window.location.href = c.post.url;
          } else {
            focusCoords(c.coords, 4.2);
            setActiveRegionButton('');
          }
        });

      // Zoom & pan
      var currentZoomK = 1;
      var zoom = d3.zoom()
        .scaleExtent([1, 9])
        .translateExtent([[-120, -80], [WIDTH + 120, HEIGHT + 80]])
        .filter(function (event) {
          if (event.type === 'wheel') {
            return Boolean(event.ctrlKey || event.metaKey);
          }
          if (event.type === 'touchstart' && currentZoomK <= 1.01 && event.touches && event.touches.length < 2) {
            return false;
          }
          return !event.button;
        })
        .on('zoom', function (event) {
          var t = event.transform;
          currentZoomK = t.k;
          viewport.attr('transform', t);
          svg.classed('is-zoomed', t.k > 1.02);

          var inv = 1 / t.k;
          cityGroups.attr('transform', function (c) {
            return 'translate(' + c._pt[0] + ',' + c._pt[1] + ') scale(' + inv + ')';
          });
          citiesLayer.classed('show-labels', t.k >= LABEL_ZOOM_THRESHOLD);
          viewport.classed('show-china-provinces', hasChinaProvinces && t.k >= LABEL_ZOOM_THRESHOLD);
        });

      svg.call(zoom);
      svg.on('dblclick.zoom', null);
      svg.on('mouseleave', hideTooltip);

      function focusCoords(lngLat, scale) {
        var pt = projection(lngLat);
        if (!pt) return;
        var target = d3.zoomIdentity
          .translate(WIDTH / 2, HEIGHT / 2)
          .scale(scale)
          .translate(-pt[0], -pt[1]);
        svg.transition()
          .duration(650)
          .ease(d3.easeCubicInOut)
          .call(zoom.transform, target);
      }

      function applyRegionPreset(region) {
        setActiveRegionButton(region);
        var preset = REGION_PRESETS[region];
        if (!preset) {
          svg.transition()
            .duration(650)
            .ease(d3.easeCubicInOut)
            .call(zoom.transform, d3.zoomIdentity);
          return;
        }
        focusCoords(preset.center, preset.scale);
      }

      regionButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          applyRegionPreset(btn.getAttribute('data-region'));
        });
      });

      var btnZoomIn = document.getElementById('travel-zoom-in');
      var btnZoomOut = document.getElementById('travel-zoom-out');
      var btnReset = document.getElementById('travel-zoom-reset');

      if (btnZoomIn) {
        btnZoomIn.addEventListener('click', function () {
          svg.transition().duration(320).call(zoom.scaleBy, 1.5);
          setActiveRegionButton('');
        });
      }
      if (btnZoomOut) {
        btnZoomOut.addEventListener('click', function () {
          svg.transition().duration(320).call(zoom.scaleBy, 1 / 1.5);
          if (currentZoomK / 1.5 <= 1.15) setActiveRegionButton('world');
        });
      }
      if (btnReset) {
        btnReset.addEventListener('click', function () {
          applyRegionPreset('world');
        });
      }

      function scrollMapIntoViewIfNeeded() {
        var rect = stage.getBoundingClientRect();
        if (rect.top < 40 || rect.bottom > window.innerHeight) {
          stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }

      // Directory card hover & click sync
      directoryCards.forEach(function (card) {
        var code = card.getAttribute('data-country');
        card.addEventListener('mouseenter', function () {
          setHoveredCountry(code, true);
        });
        card.addEventListener('mouseleave', function () {
          setHoveredCountry(code, false);
        });
        card.addEventListener('focus', function () {
          setHoveredCountry(code, true);
        });
        card.addEventListener('blur', function () {
          setHoveredCountry(code, false);
        });
        card.addEventListener('click', function (event) {
          if (event.target.closest('a, button, summary, .travel-provinces-drawer')) return;
          var country = countryByCode.get(code);
          if (!country) return;
          scrollMapIntoViewIfNeeded();
          if (code === 'CN') {
            applyRegionPreset('china');
          } else if (code === 'US') {
            applyRegionPreset('usa');
          } else if (country.focus_center && country.focus_scale) {
            focusCoords(country.focus_center, country.focus_scale);
            setActiveRegionButton('');
          }
        });
        card.addEventListener('keydown', function (event) {
          if (event.target !== card) return;
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            card.click();
          }
        });
      });

      // City chips (non-link buttons) focus on that city
      document.querySelectorAll('.travel-city-chip[data-city-coords]').forEach(function (chip) {
        chip.addEventListener('click', function (event) {
          event.stopPropagation();
          var coords;
          try {
            coords = JSON.parse(chip.getAttribute('data-city-coords'));
          } catch (e) {
            return;
          }
          if (!Array.isArray(coords) || coords.length !== 2) return;
          scrollMapIntoViewIfNeeded();
          focusCoords(coords, 4.2);
          setActiveRegionButton('');
        });
      });

      // Prevent blog links from bubbling up to card click handler
      document.querySelectorAll('.travel-city-chip.has-post').forEach(function (link) {
        link.addEventListener('click', function (event) {
          event.stopPropagation();
        });
      });

      // Province drawer chip hover & click sync
      provinceChips.forEach(function (chip) {
        var adcode = chip.getAttribute('data-province');
        chip.addEventListener('mouseenter', function () {
          setHoveredProvince(adcode, true);
        });
        chip.addEventListener('mouseleave', function () {
          setHoveredProvince(adcode, false);
        });
        chip.addEventListener('click', function (event) {
          event.stopPropagation();
          scrollMapIntoViewIfNeeded();
          applyRegionPreset('china');
          setHoveredProvince(adcode, true);
          window.setTimeout(function () {
            setHoveredProvince(adcode, false);
          }, 1800);
        });
      });

      // Expand all / Collapse all continent drawers
      var toggleAllBtn = document.getElementById('travel-toggle-all');
      var continentDrawers = Array.prototype.slice.call(document.querySelectorAll('.travel-continent-drawer'));
      function syncToggleAllLabel() {
        if (!toggleAllBtn || !continentDrawers.length) return;
        var allOpen = continentDrawers.every(function (d) { return d.open; });
        toggleAllBtn.textContent = allOpen ? 'Collapse all' : 'Expand all';
      }
      if (toggleAllBtn && continentDrawers.length) {
        toggleAllBtn.addEventListener('click', function () {
          var shouldOpen = !continentDrawers.every(function (d) { return d.open; });
          continentDrawers.forEach(function (d) {
            d.open = shouldOpen;
          });
          syncToggleAllLabel();
        });
        continentDrawers.forEach(function (d) {
          d.addEventListener('toggle', syncToggleAllLabel);
        });
        syncToggleAllLabel();
      }
    })
    .catch(function (err) {
      console.error('Failed to load world map data:', err);
      if (loadingEl) {
        loadingEl.innerHTML = '<span>Unable to load map data right now.</span>';
      }
    });
})();
