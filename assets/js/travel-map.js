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

  var isCoarsePointer = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  var lastTouchTs = 0;

  function isRecentTouch() {
    return performance.now() - lastTouchTs < 700;
  }

  function isMobileViewport() {
    return window.innerWidth <= 600;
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
    tooltipEl.classList.remove('is-touch-pinned');
    tooltipEl.style.left = '';
    tooltipEl.style.top = '';
    tooltipEl.innerHTML = '';
  }

  function showPinnedTooltip(html) {
    if (!tooltipEl) return;
    tooltipEl.innerHTML =
      '<button type="button" class="tt-close" aria-label="Close">×</button>' + html;
    tooltipEl.classList.add('is-touch-pinned');
    tooltipEl.style.left = '';
    tooltipEl.style.top = '';
    tooltipEl.hidden = false;
    var closeBtn = tooltipEl.querySelector('.tt-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        hideTooltip();
      });
    }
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

  function showCountryTooltip(country, fallbackName, clientX, clientY, pinned) {
    if (!tooltipEl) return;
    if (!country) {
      var fallbackHtml = '<div class="tt-muted">' + escapeHtml(fallbackName || 'Unknown') + '</div>';
      if (pinned) {
        showPinnedTooltip(fallbackHtml);
      } else {
        tooltipEl.classList.remove('is-touch-pinned');
        tooltipEl.innerHTML = fallbackHtml;
        tooltipEl.hidden = false;
        positionTooltip(clientX, clientY);
      }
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
      if (!pinned) html += '<div class="tt-action">Click to zoom into cities →</div>';
    } else if (!pinned) {
      html += '<div class="tt-action">Click to focus →</div>';
    }
    if (pinned) {
      showPinnedTooltip(html);
    } else {
      tooltipEl.classList.remove('is-touch-pinned');
      tooltipEl.innerHTML = html;
      tooltipEl.hidden = false;
      positionTooltip(clientX, clientY);
    }
  }

  function showCityTooltip(city, clientX, clientY, pinned) {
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
      if (pinned) {
        html += '<a class="tt-link-btn" href="' + escapeHtml(city.post.url) + '">Read “' + escapeHtml(city.post.title) + '” ↗</a>';
      } else {
        html += '<div class="tt-action">Read “' + escapeHtml(city.post.title) + '” →</div>';
      }
    } else if (!pinned) {
      html += '<div class="tt-action">Click to focus city →</div>';
    }
    if (pinned) {
      showPinnedTooltip(html);
    } else {
      tooltipEl.classList.remove('is-touch-pinned');
      tooltipEl.innerHTML = html;
      tooltipEl.hidden = false;
      positionTooltip(clientX, clientY);
    }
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

  function showProvinceTooltip(props, visited, clientX, clientY, pinned) {
    if (!tooltipEl) return;
    if (!visited) {
      var mutedHtml = '<div class="tt-muted">' + escapeHtml(props.name + ' · ' + props.zh) + '</div>';
      if (pinned) {
        showPinnedTooltip(mutedHtml);
      } else {
        tooltipEl.classList.remove('is-touch-pinned');
        tooltipEl.innerHTML = mutedHtml;
        tooltipEl.hidden = false;
        positionTooltip(clientX, clientY);
      }
      return;
    }
    var china = countryByCode.get('CN');
    var flag = china && china.flag ? china.flag : '🇨🇳';
    var provData = visitedProvinces.get(String(props.adcode || ''));
    var yearHtml = provData && provData.year != null && provData.year !== ''
      ? '<span class="tt-year">' + escapeHtml(provData.year) + '</span>'
      : '';
    var html =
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
    if (pinned) {
      showPinnedTooltip(html);
    } else {
      tooltipEl.classList.remove('is-touch-pinned');
      tooltipEl.innerHTML = html;
      tooltipEl.hidden = false;
      positionTooltip(clientX, clientY);
    }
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
      var flatFeatures = allFeatures.filter(function (f) {
        return String(f.id).padStart(3, '0') !== '010';
      });
      var filteredCollection = {
        type: 'FeatureCollection',
        features: flatFeatures
      };

      // Projections: 2D Natural Earth & 3D Orthographic Globe
      var flatProjection = d3.geoNaturalEarth1().fitExtent([[18, 16], [WIDTH - 18, HEIGHT - 16]], filteredCollection);
      var flatPath = d3.geoPath(flatProjection);

      var BASE_GLOBE_SCALE = 222;
      var PACIFIC_CENTER = [-172, 24];
      var PACIFIC_ROTATE = [-PACIFIC_CENTER[0], -PACIFIC_CENTER[1], 0];
      var GLOBE_PRESETS = {
        world: { center: PACIFIC_CENTER, zoom: 1.0 },
        china: { center: [105, 34.5], zoom: 2.75 },
        usa: { center: [-97, 39], zoom: 2.7 },
        americas: { center: [-88, 15], zoom: 2.05 }
      };
      var MOBILE_GLOBE_PRESETS = {
        world: { center: PACIFIC_CENTER, zoom: 1.0 },
        china: { center: [108, 34.5], zoom: 1.95 },
        usa: { center: [-96, 39], zoom: 1.92 },
        americas: { center: [-88, 15], zoom: 1.6 }
      };

      var globeProjection = d3.geoOrthographic()
        .translate([WIDTH / 2, HEIGHT / 2])
        .scale(BASE_GLOBE_SCALE)
        .rotate(PACIFIC_ROTATE)
        .clipAngle(90);
      var globePath = d3.geoPath(globeProjection);

      // Pre-project city coordinates once for fast 2D zooming
      allCities.forEach(function (c) {
        c._pt = flatProjection(c.coords) || [0, 0];
      });

      var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var viewMode = 'globe';
      var activeRegion = 'world';
      var globeRotate = PACIFIC_ROTATE.slice();
      var globeScale = BASE_GLOBE_SCALE;
      var globeTargetScale = BASE_GLOBE_SCALE;
      var autoRotateEnabled = !reducedMotion;
      var hoverPaused = false;
      var isDragging = false;
      var isPinching = false;
      var pinchStartDist = null;
      var pinchStartScale = BASE_GLOBE_SCALE;
      var isAnimatingGlobe = false;
      var globeAnimRaf = null;
      var currentZoomK = 1;

      var modeButtons = Array.prototype.slice.call(document.querySelectorAll('.travel-mode-btn[data-mode]'));
      var hintTextEl = document.getElementById('travel-map-hint-text');

      var svg = d3.select(stage)
        .insert('svg', '#travel-tooltip')
        .attr('id', 'travel-map-svg')
        .attr('class', 'is-mode-globe')
        .attr('viewBox', '0 0 ' + WIDTH + ' ' + HEIGHT)
        .attr('preserveAspectRatio', 'xMidYMid meet')
        .attr('role', 'img')
        .attr('aria-label', 'Interactive world globe and map highlighting visited and lived countries');

      // SVG gradients for 3D globe ocean depth & atmospheric rim
      var defs = svg.append('defs');
      var oceanGrad = defs.append('radialGradient')
        .attr('id', 'globe-ocean-grad')
        .attr('cx', '38%')
        .attr('cy', '34%')
        .attr('r', '68%');
      oceanGrad.append('stop').attr('offset', '0%').attr('stop-color', '#1a2c4f');
      oceanGrad.append('stop').attr('offset', '55%').attr('stop-color', '#0e192f');
      oceanGrad.append('stop').attr('offset', '100%').attr('stop-color', '#070c17');

      var atmoGrad = defs.append('radialGradient')
        .attr('id', 'globe-atmo-grad')
        .attr('cx', '50%')
        .attr('cy', '50%')
        .attr('r', '50%');
      atmoGrad.append('stop').attr('offset', '78%').attr('stop-color', 'rgba(56, 189, 248, 0.20)');
      atmoGrad.append('stop').attr('offset', '92%').attr('stop-color', 'rgba(56, 189, 248, 0.06)');
      atmoGrad.append('stop').attr('offset', '100%').attr('stop-color', 'rgba(56, 189, 248, 0)');

      var viewport = svg.append('g').attr('class', 'map-viewport');

      // Outer atmospheric glow (visible in 3D Globe mode)
      var atmoHalo = viewport.append('circle')
        .attr('class', 'globe-atmo-halo')
        .attr('cx', WIDTH / 2)
        .attr('cy', HEIGHT / 2)
        .attr('r', BASE_GLOBE_SCALE + 26);

      var lastDragEndTs = 0;
      function wasJustDragging() {
        return performance.now() - lastDragEndTs < 250;
      }

      // Sphere backdrop first so graticule lines remain crisp on top
      var spherePath = viewport.append('path')
        .datum({ type: 'Sphere' })
        .attr('class', 'map-sphere')
        .on('click', function () {
          if (wasJustDragging()) return;
          hideTooltip();
        });

      // Subtle latitude/longitude grid
      var graticulePath = viewport.append('path')
        .datum(d3.geoGraticule10())
        .attr('class', 'map-graticule');

      // Country paths (include Antarctica for 3D pole views; hidden via CSS in 2D Flat)
      var countriesLayer = viewport.append('g').attr('class', 'countries-layer');
      var countryPaths = countriesLayer.selectAll('path.map-country')
        .data(allFeatures)
        .enter()
        .append('path')
        .attr('class', function (d) {
          var id = String(d.id).padStart(3, '0');
          if (id === '010') return 'map-country is-antarctica';
          var country = numericToCountry.get(id);
          if (!country) return 'map-country';
          return 'map-country is-' + country.status;
        })
        .attr('data-country', function (d) {
          var id = String(d.id).padStart(3, '0');
          var country = numericToCountry.get(id);
          return country ? country.code : null;
        })
        .on('mouseenter', function (event, d) {
          if (isRecentTouch()) return;
          hoverPaused = true;
          var id = String(d.id).padStart(3, '0');
          var country = numericToCountry.get(id);
          if (country) setHoveredCountry(country.code, true);
          showCountryTooltip(country, d.properties && d.properties.name, event.clientX, event.clientY, false);
        })
        .on('mousemove', function (event) {
          if (isRecentTouch()) return;
          positionTooltip(event.clientX, event.clientY);
        })
        .on('mouseleave', function (event, d) {
          if (isRecentTouch()) return;
          hoverPaused = false;
          var id = String(d.id).padStart(3, '0');
          var country = numericToCountry.get(id);
          if (country) setHoveredCountry(country.code, false);
          hideTooltip();
        })
        .on('click', function (event, d) {
          if (wasJustDragging()) return;
          var id = String(d.id).padStart(3, '0');
          var country = numericToCountry.get(id);
          if (!country) {
            hideTooltip();
            return;
          }
          if (isRecentTouch()) {
            showCountryTooltip(country, d.properties && d.properties.name, 0, 0, true);
          }
          if (country.code === 'CN') {
            applyRegionPreset('china', false, isRecentTouch());
            return;
          }
          if (country.code === 'US') {
            applyRegionPreset('usa', false, isRecentTouch());
            return;
          }
          if (country.focus_center && country.focus_scale) {
            focusCountry(country);
            setActiveRegionButton('');
            activeRegion = '';
          }
        });

      // China provincial layer (shown smoothly when zoomed in >= LABEL_ZOOM_THRESHOLD)
      var provincesLayer = null;
      var provincePaths = null;
      if (hasChinaProvinces) {
        provincesLayer = viewport.append('g').attr('class', 'china-provinces-layer');
        provincePaths = provincesLayer.selectAll('path.map-province')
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
          .on('mouseenter', function (event, d) {
            if (isRecentTouch()) return;
            hoverPaused = true;
            var props = d.properties || {};
            var adcode = String(props.adcode || '');
            var isVisited = visitedProvinces.has(adcode);
            setHoveredProvince(adcode, true);
            setHoveredCountry('CN', true);
            showProvinceTooltip(props, isVisited, event.clientX, event.clientY, false);
          })
          .on('mousemove', function (event) {
            if (isRecentTouch()) return;
            positionTooltip(event.clientX, event.clientY);
          })
          .on('mouseleave', function (event, d) {
            if (isRecentTouch()) return;
            hoverPaused = false;
            var adcode = String(d.properties && d.properties.adcode || '');
            setHoveredProvince(adcode, false);
            setHoveredCountry('CN', false);
            hideTooltip();
          })
          .on('click', function (event, d) {
            if (wasJustDragging()) return;
            var props = d.properties || {};
            var adcode = String(props.adcode || '');
            var isVisited = visitedProvinces.has(adcode);
            var z = viewMode === 'globe' ? globeScale / BASE_GLOBE_SCALE : currentZoomK;
            if (isRecentTouch()) {
              showProvinceTooltip(props, isVisited, 0, 0, true);
            }
            if (z < 2.2) {
              applyRegionPreset('china', false, isRecentTouch());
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
        .attr('data-city', function (c) { return c.name; });

      // Invisible generous hit target for easy hover/tap
      cityGroups.append('circle')
        .attr('class', 'city-hit')
        .attr('r', isCoarsePointer ? 15 : 10);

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
          if (isRecentTouch()) return;
          event.stopPropagation();
          hoverPaused = true;
          d3.select(this).classed('is-hovered', true).raise();
          setHoveredCountry(c.country.code, true);
          showCityTooltip(c, event.clientX, event.clientY, false);
        })
        .on('mousemove', function (event) {
          if (isRecentTouch()) return;
          event.stopPropagation();
          positionTooltip(event.clientX, event.clientY);
        })
        .on('mouseleave', function (event, c) {
          if (isRecentTouch()) return;
          event.stopPropagation();
          hoverPaused = false;
          d3.select(this).classed('is-hovered', false);
          setHoveredCountry(c.country.code, false);
          hideTooltip();
        })
        .on('click', function (event, c) {
          event.stopPropagation();
          if (wasJustDragging()) return;
          if (isRecentTouch()) {
            showCityTooltip(c, 0, 0, true);
            var z = viewMode === 'globe' ? globeScale / BASE_GLOBE_SCALE : currentZoomK;
            if (z < 2.2) {
              focusCityCoords(c.coords);
              setActiveRegionButton('');
              activeRegion = '';
            }
            return;
          }
          if (c.post && c.post.url) {
            window.location.href = c.post.url;
          } else {
            focusCityCoords(c.coords);
            setActiveRegionButton('');
            activeRegion = '';
          }
        });

      function shortestDeltaLng(from, to) {
        return ((to - from + 540) % 360) - 180;
      }

      function cancelGlobeAnimation() {
        if (globeAnimRaf !== null) {
          window.cancelAnimationFrame(globeAnimRaf);
          globeAnimRaf = null;
        }
        isAnimatingGlobe = false;
        globeTargetScale = globeScale;
      }

      function renderGlobe() {
        globeProjection.rotate(globeRotate).scale(globeScale);
        spherePath.attr('d', globePath);
        atmoHalo.attr('r', globeScale + 26);
        graticulePath.attr('d', globePath);
        countryPaths.attr('d', globePath);

        var zoomRatio = globeScale / BASE_GLOBE_SCALE;
        var showDetails = zoomRatio >= LABEL_ZOOM_THRESHOLD;

        if (provincePaths && showDetails) {
          provincePaths.attr('d', globePath);
        }
        citiesLayer.classed('show-labels', showDetails);
        viewport.classed('show-china-provinces', hasChinaProvinces && showDetails);

        var viewCenter = [-globeRotate[0], -globeRotate[1]];
        cityGroups.each(function (c) {
          var dist = d3.geoDistance(c.coords, viewCenter);
          if (dist < Math.PI / 2 - 0.03) {
            var pt = globeProjection(c.coords);
            if (pt) {
              this.style.display = '';
              this.setAttribute('transform', 'translate(' + pt[0] + ',' + pt[1] + ') scale(1)');
              return;
            }
          }
          this.style.display = 'none';
        });
      }

      function renderFlatPaths() {
        spherePath.attr('d', flatPath);
        graticulePath.attr('d', flatPath);
        countryPaths.attr('d', flatPath);
        if (provincePaths) provincePaths.attr('d', flatPath);
        var inv = 1 / currentZoomK;
        cityGroups.each(function (c) {
          this.style.display = '';
          this.setAttribute('transform', 'translate(' + c._pt[0] + ',' + c._pt[1] + ') scale(' + inv + ')');
        });
        citiesLayer.classed('show-labels', currentZoomK >= LABEL_ZOOM_THRESHOLD);
        viewport.classed('show-china-provinces', hasChinaProvinces && currentZoomK >= LABEL_ZOOM_THRESHOLD);
      }

      function animateGlobeTo(centerLngLat, targetZoom, resumeAuto) {
        cancelGlobeAnimation();
        var startRot = globeRotate.slice();
        var targetRot = [-centerLngLat[0], -centerLngLat[1], 0];
        var dLng = shortestDeltaLng(startRot[0], targetRot[0]);
        var dLat = targetRot[1] - startRot[1];
        var startScale = globeScale;
        var endScale = Math.max(BASE_GLOBE_SCALE, Math.min(BASE_GLOBE_SCALE * 5.5, BASE_GLOBE_SCALE * targetZoom));
        var duration = 700;
        var t0 = performance.now();
        isAnimatingGlobe = true;
        autoRotateEnabled = false;

        function step(now) {
          var p = Math.min(1, (now - t0) / duration);
          var e = d3.easeCubicInOut(p);
          globeRotate[0] = startRot[0] + dLng * e;
          globeRotate[1] = startRot[1] + dLat * e;
          globeRotate[2] = 0;
          globeScale = startScale + (endScale - startScale) * e;
          globeTargetScale = globeScale;
          renderGlobe();
          if (p < 1) {
            globeAnimRaf = window.requestAnimationFrame(step);
          } else {
            globeAnimRaf = null;
            isAnimatingGlobe = false;
            globeTargetScale = globeScale;
            if (resumeAuto && !reducedMotion) {
              autoRotateEnabled = true;
            }
          }
        }
        globeAnimRaf = window.requestAnimationFrame(step);
      }

      // Unified animation loop: smooth zoom damping + gentle auto-rotation
      var lastFrameTs = performance.now();
      function frameLoop(now) {
        var dt = Math.min(80, Math.max(0, now - lastFrameTs));
        lastFrameTs = now;
        if (viewMode === 'globe' && !isAnimatingGlobe && !document.hidden) {
          var diff = globeTargetScale - globeScale;
          if (Math.abs(diff) > 0.12) {
            var alpha = 1 - Math.exp(-dt * 0.015);
            globeScale = Math.abs(diff) < 0.2 ? globeTargetScale : globeScale + diff * alpha;
            renderGlobe();
          } else if (autoRotateEnabled && !hoverPaused && !isDragging && !isPinching) {
            globeRotate[0] = ((globeRotate[0] + dt * 0.0055) + 180) % 360 - 180;
            renderGlobe();
          }
        }
        window.requestAnimationFrame(frameLoop);
      }
      window.requestAnimationFrame(frameLoop);

      function normalizeWheelDeltaY(event) {
        var dy = event.deltaY;
        if (event.deltaMode === 1) dy *= 16;
        else if (event.deltaMode === 2) dy *= 400;
        return Math.max(-80, Math.min(80, dy));
      }

      // 2D Zoom & pan (strictly disabled while in 3D Globe mode)
      var zoom = d3.zoom()
        .scaleExtent([1, 9])
        .translateExtent([[-120, -80], [WIDTH + 120, HEIGHT + 80]])
        .wheelDelta(function (event) {
          var dy = normalizeWheelDeltaY(event);
          var sens = (event.ctrlKey && !event.metaKey) ? 0.005 : 0.0025;
          return -dy * sens;
        })
        .filter(function (event) {
          if (viewMode !== 'flat') return false;
          if (event.type === 'wheel') {
            return Boolean(event.ctrlKey || event.metaKey);
          }
          if (event.type === 'touchstart' && currentZoomK <= 1.01 && event.touches && event.touches.length < 2) {
            return false;
          }
          return !event.button;
        })
        .on('zoom', function (event) {
          if (viewMode !== 'flat') return;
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

      // 3D Globe drag rotation with tap threshold (strictly disabled in 2D Map / 2-finger pinch)
      var dragStartX = 0;
      var dragStartY = 0;
      var dragMoved = false;
      var drag = d3.drag()
        .filter(function (event) {
          if (viewMode !== 'globe' || isPinching) return false;
          if (event.touches && event.touches.length > 1) return false;
          return !event.button;
        })
        .on('start', function (event) {
          dragStartX = event.x;
          dragStartY = event.y;
          dragMoved = false;
        })
        .on('drag', function (event) {
          if (viewMode !== 'globe' || isPinching) return;
          if (!dragMoved) {
            var movedDist = Math.hypot(event.x - dragStartX, event.y - dragStartY);
            if (movedDist < 3) return;
            dragMoved = true;
            isDragging = true;
            autoRotateEnabled = false;
            cancelGlobeAnimation();
            hideTooltip();
          }
          var sensitivity = (isMobileViewport() ? 58 : 75) / globeScale;
          globeRotate[0] = ((globeRotate[0] + event.dx * sensitivity) + 180) % 360 - 180;
          globeRotate[1] = Math.max(-65, Math.min(65, globeRotate[1] - event.dy * sensitivity));
          setActiveRegionButton('');
          activeRegion = '';
          renderGlobe();
        })
        .on('end', function () {
          if (dragMoved) {
            lastDragEndTs = performance.now();
          }
          isDragging = false;
          dragMoved = false;
        });

      svg.call(zoom);
      svg.call(drag);
      svg.on('dblclick.zoom', null);
      svg.on('mouseleave', function () {
        if (isRecentTouch()) return;
        hoverPaused = false;
        hideTooltip();
      });

      // Responsive mobile viewBox for full-size 3D Globe
      function updateSvgViewBox() {
        if (viewMode === 'globe' && isMobileViewport()) {
          svg.attr('viewBox', '210 0 540 500');
          stage.classList.add('is-mobile-globe');
        } else {
          svg.attr('viewBox', '0 0 960 500');
          stage.classList.remove('is-mobile-globe');
        }
      }
      window.addEventListener('resize', updateSvgViewBox);

      // Native 2-finger pinch-to-zoom on 3D Globe + touch tracking
      var svgNode = svg.node();
      function touchDistance(t1, t2) {
        return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      }
      svgNode.addEventListener('touchstart', function (event) {
        lastTouchTs = performance.now();
        hoverPaused = false;
        if (viewMode === 'globe' && event.touches && event.touches.length === 2) {
          event.preventDefault();
          isPinching = true;
          isDragging = false;
          autoRotateEnabled = false;
          cancelGlobeAnimation();
          hideTooltip();
          pinchStartDist = touchDistance(event.touches[0], event.touches[1]);
          pinchStartScale = globeTargetScale;
        }
      }, { passive: false, capture: true });

      svgNode.addEventListener('touchmove', function (event) {
        if (viewMode !== 'globe' || !event.touches || event.touches.length !== 2 || !pinchStartDist) return;
        event.preventDefault();
        var dist = touchDistance(event.touches[0], event.touches[1]);
        var ratio = dist / pinchStartDist;
        globeTargetScale = Math.max(
          BASE_GLOBE_SCALE,
          Math.min(BASE_GLOBE_SCALE * 5.5, pinchStartScale * ratio)
        );
        if (globeTargetScale > BASE_GLOBE_SCALE * 1.15) {
          setActiveRegionButton('');
          activeRegion = '';
        } else if (globeTargetScale <= BASE_GLOBE_SCALE * 1.03) {
          setActiveRegionButton('world');
          activeRegion = 'world';
        }
      }, { passive: false });

      function endPinch(event) {
        lastTouchTs = performance.now();
        if (!event.touches || event.touches.length < 2) {
          pinchStartDist = null;
        }
        if (!event.touches || event.touches.length === 0) {
          isPinching = false;
        }
      }
      svgNode.addEventListener('touchend', endPinch, { passive: true });
      svgNode.addEventListener('touchcancel', endPinch, { passive: true });

      // Proportional, damped Mac trackpad pinch & Cmd/Ctrl+scroll zoom in 3D Globe mode
      svg.node().addEventListener('wheel', function (event) {
        if (viewMode !== 'globe') return;
        if (!(event.ctrlKey || event.metaKey)) return;
        event.preventDefault();
        if (isAnimatingGlobe) cancelGlobeAnimation();
        autoRotateEnabled = false;
        var dy = normalizeWheelDeltaY(event);
        var sens = (event.ctrlKey && !event.metaKey) ? 0.0042 : 0.0022;
        globeTargetScale = Math.max(
          BASE_GLOBE_SCALE,
          Math.min(BASE_GLOBE_SCALE * 5.5, globeTargetScale * Math.exp(-dy * sens))
        );
        if (globeTargetScale > BASE_GLOBE_SCALE * 1.15) {
          setActiveRegionButton('');
          activeRegion = '';
        } else if (globeTargetScale <= BASE_GLOBE_SCALE * 1.03) {
          setActiveRegionButton('world');
          activeRegion = 'world';
        }
      }, { passive: false });

      function focusFlatCoords(lngLat, scale) {
        var pt = flatProjection(lngLat);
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

      function focusCountry(country) {
        if (!country || !country.focus_center) return;
        if (viewMode === 'globe') {
          var targetZoom = country.focus_scale ? Math.max(1.8, Math.min(4.2, country.focus_scale * 0.85)) : 2.5;
          animateGlobeTo(country.focus_center, targetZoom, false);
        } else if (country.focus_scale) {
          focusFlatCoords(country.focus_center, country.focus_scale);
        }
      }

      function focusCityCoords(lngLat) {
        if (viewMode === 'globe') {
          animateGlobeTo(lngLat, 3.6, false);
        } else {
          focusFlatCoords(lngLat, 4.2);
        }
      }

      function applyRegionPreset(region, instant, keepTooltip) {
        activeRegion = region;
        setActiveRegionButton(region);
        hoverPaused = false;
        if (!keepTooltip) hideTooltip();
        if (viewMode === 'globe') {
          var presetMap = isMobileViewport() ? MOBILE_GLOBE_PRESETS : GLOBE_PRESETS;
          var gp = presetMap[region] || presetMap.world;
          if (instant) {
            cancelGlobeAnimation();
            globeRotate = [-gp.center[0], -gp.center[1], 0];
            globeScale = BASE_GLOBE_SCALE * gp.zoom;
            globeTargetScale = globeScale;
            autoRotateEnabled = (region === 'world') && !reducedMotion;
            renderGlobe();
          } else {
            animateGlobeTo(gp.center, gp.zoom, region === 'world');
          }
          return;
        }
        var preset = REGION_PRESETS[region];
        if (!preset) {
          svg.transition()
            .duration(instant ? 0 : 650)
            .ease(d3.easeCubicInOut)
            .call(zoom.transform, d3.zoomIdentity);
          return;
        }
        if (instant) {
          var pt = flatProjection(preset.center);
          if (pt) {
            svg.call(zoom.transform, d3.zoomIdentity.translate(WIDTH / 2, HEIGHT / 2).scale(preset.scale).translate(-pt[0], -pt[1]));
          }
        } else {
          focusFlatCoords(preset.center, preset.scale);
        }
      }

      function setViewMode(mode, instant) {
        viewMode = mode === 'flat' ? 'flat' : 'globe';
        cancelGlobeAnimation();
        svg.interrupt();
        hoverPaused = false;
        hideTooltip();
        svg.classed('is-mode-globe', viewMode === 'globe');
        svg.classed('is-mode-flat', viewMode === 'flat');
        updateSvgViewBox();
        modeButtons.forEach(function (btn) {
          var active = btn.getAttribute('data-mode') === viewMode;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        if (hintTextEl) {
          hintTextEl.textContent = viewMode === 'globe'
            ? 'Drag to spin globe · Pinch or ⌘/Ctrl+scroll to zoom · Click a country to focus · Click glowing pins to read essays'
            : 'Pinch or ⌘/Ctrl+scroll to zoom · Click a country to focus · Click glowing pins to read essays';
        }
        if (viewMode === 'flat') {
          autoRotateEnabled = false;
          currentZoomK = 1;
          svg.classed('is-zoomed', false);
          renderFlatPaths();
          if (activeRegion && activeRegion !== 'world') {
            applyRegionPreset(activeRegion, true);
          } else {
            svg.call(zoom.transform, d3.zoomIdentity);
          }
        } else {
          viewport.attr('transform', null);
          currentZoomK = 1;
          svg.classed('is-zoomed', false);
          svg.call(zoom.transform, d3.zoomIdentity);
          applyRegionPreset(activeRegion || 'world', Boolean(instant));
        }
      }

      modeButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          setViewMode(btn.getAttribute('data-mode'), false);
        });
      });

      regionButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          applyRegionPreset(btn.getAttribute('data-region'), false);
        });
      });

      var btnZoomIn = document.getElementById('travel-zoom-in');
      var btnZoomOut = document.getElementById('travel-zoom-out');
      var btnReset = document.getElementById('travel-zoom-reset');

      if (btnZoomIn) {
        btnZoomIn.addEventListener('click', function () {
          if (viewMode === 'globe') {
            if (isAnimatingGlobe) cancelGlobeAnimation();
            autoRotateEnabled = false;
            globeTargetScale = Math.min(BASE_GLOBE_SCALE * 5.5, globeTargetScale * 1.32);
          } else {
            svg.transition().duration(380).ease(d3.easeCubicOut).call(zoom.scaleBy, 1.35);
          }
          setActiveRegionButton('');
          activeRegion = '';
        });
      }
      if (btnZoomOut) {
        btnZoomOut.addEventListener('click', function () {
          if (viewMode === 'globe') {
            if (isAnimatingGlobe) cancelGlobeAnimation();
            globeTargetScale = Math.max(BASE_GLOBE_SCALE, globeTargetScale / 1.32);
            if (globeTargetScale <= BASE_GLOBE_SCALE * 1.05) {
              setActiveRegionButton('world');
              activeRegion = 'world';
              if (!reducedMotion) autoRotateEnabled = true;
            }
          } else {
            svg.transition().duration(380).ease(d3.easeCubicOut).call(zoom.scaleBy, 1 / 1.35);
            if (currentZoomK / 1.35 <= 1.15) {
              setActiveRegionButton('world');
              activeRegion = 'world';
            }
          }
        });
      }
      if (btnReset) {
        btnReset.addEventListener('click', function () {
          applyRegionPreset('world', false);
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
            applyRegionPreset('china', false);
          } else if (code === 'US') {
            applyRegionPreset('usa', false);
          } else {
            focusCountry(country);
            setActiveRegionButton('');
            activeRegion = '';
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
          focusCityCoords(coords);
          setActiveRegionButton('');
          activeRegion = '';
        });
      });

      // Initialize in 3D Globe mode centered on the Pacific Rim
      setViewMode('globe', true);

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
