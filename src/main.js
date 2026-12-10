// Pastoralism Atlas: a MapLibre story map for pastoral landscapes.


// ============================================================
// IMPORTS
// ============================================================

import * as maplibregl from 'maplibre-gl';

import 'maplibre-gl/dist/maplibre-gl.css';
import './style.css';

import {
  CASE_STUDIES,
  CHAPTER_DIALOGUES as HIMACHAL_DIALOGUES,
  IMAGES,
  imageDerivative,
  ELEVATION_RANGES,
  HIMACHAL_CONCLUSION,
  SEASON_COLORS,
  SEASON_CYCLES,
  HIMACHAL_LOCATIONS,
  NARRATION_AUDIO,
  STORY as HIMACHAL_STORY,
  STORY_REGISTRY
} from './stories/index.js';

import {
  createCameraComposer,
  getCurrentCamera
} from './atlas/camera-composer.js';
import { createElevationProfile } from './atlas/elevation-profile.js';

import {
  MAP_ASSETS
} from './atlas/map-assets.js';

import workerUrl from
  'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';

maplibregl.setWorkerUrl(workerUrl);


// ============================================================
// FILE PATHS
// ============================================================

const ROUTE_URL = MAP_ASSETS.himachal.route;
const ISPUR_DARCHA_ROUTE_URL = MAP_ASSETS.himachal.storyRoute;
const POINTS_URL = MAP_ASSETS.himachal.storyPoints;
const SCALE_SPREAD_POINTS_URL = MAP_ASSETS.himachal.scaleSpreadPoints;
const SHEARING_URL = MAP_ASSETS.himachal.shearing;
const RIVERS_URL = MAP_ASSETS.himachal.rivers;
const TEMPLE_URL = MAP_ASSETS.himachal.temple;
const SANCTUARY_URL = MAP_ASSETS.himachal.sanctuary;
const HIMACHAL_BOUNDARY_URL = MAP_ASSETS.himachal.boundary;
const HIMACHAL_DISTRICT_BOUNDARY_URL = MAP_ASSETS.himachal.districtBoundary;
const GADDERAN_BOUNDARY_URL = MAP_ASSETS.himachal.gadderanBoundary;

// Exhibition controls intentionally sit on top of the existing story engine.
// They share STORY/currentStoryIndex rather than creating a second narrative.
let exhibitionSeason = 'summer';
let exhibitionMode = 'guided';
let miniMap = null;
let miniMapReady = false;
let exhibitionPoints = [];
let miniPositionMarker = null;
let elevationProfileRenderer = null;
let miniRouteMetrics = { summer: null, winter: null };

function routeCoordinatesFromGeoJSON(geoJSON, reverse = false) {
  const feature = geoJSON?.features?.find((item) => item.geometry?.type === 'LineString');
  if (!feature) return [];
  const coordinates = feature.geometry.coordinates.map(([longitude, latitude]) => [longitude, latitude]);
  return reverse ? coordinates.reverse() : coordinates;
}

function buildMiniRouteMetric(coordinates) {
  const distances = [0];
  let length = 0;
  for (let index = 1; index < coordinates.length; index += 1) {
    const previous = coordinates[index - 1];
    const current = coordinates[index];
    const latitudeScale = Math.cos(((previous[1] + current[1]) / 2) * Math.PI / 180);
    length += Math.hypot((current[0] - previous[0]) * latitudeScale, current[1] - previous[1]);
    distances.push(length);
  }
  return { coordinates, distances, length };
}

function progressOnMiniRoute(coordinate, metric) {
  if (!coordinate || !metric?.coordinates?.length || !metric.length) return null;
  let closestDistance = Infinity;
  let closestProgress = 0;
  for (let index = 1; index < metric.coordinates.length; index += 1) {
    const start = metric.coordinates[index - 1];
    const end = metric.coordinates[index];
    const latitudeScale = Math.cos(coordinate[1] * Math.PI / 180);
    const segmentX = (end[0] - start[0]) * latitudeScale;
    const segmentY = end[1] - start[1];
    const pointX = (coordinate[0] - start[0]) * latitudeScale;
    const pointY = coordinate[1] - start[1];
    const segmentLength = segmentX * segmentX + segmentY * segmentY;
    const ratio = segmentLength ? Math.max(0, Math.min(1, (pointX * segmentX + pointY * segmentY) / segmentLength)) : 0;
    const distance = Math.hypot(pointX - segmentX * ratio, pointY - segmentY * ratio);
    if (distance < closestDistance) {
      closestDistance = distance;
      closestProgress = (metric.distances[index - 1] + (metric.distances[index] - metric.distances[index - 1]) * ratio) / metric.length;
    }
  }
  return closestProgress;
}


function utm43ToWgs84(
  easting,
  northing
) {

  const semiMajorAxis = 6378137;
  const eccentricitySquared = 0.00669438;
  const scaleFactor = 0.9996;
  const falseEasting = 500000;
  const falseNorthing = 0;
  const centralMeridian = 75;

  const eccentricityPrimeSquared =
    eccentricitySquared
    / (
      1
      - eccentricitySquared
    );

  ['route-points', 'route-labels'].forEach((layerId) => {
    if (map.getLayer(layerId)) {
      map.setLayoutProperty(layerId, 'visibility', atlasMode ? 'visible' : visibility);
    }
  });
  const meridionalArc =
    (northing - falseNorthing)
    / scaleFactor;

  const mu =
    meridionalArc
    / (
      semiMajorAxis
      * (
        1
        - eccentricitySquared / 4
        - 3 * eccentricitySquared ** 2 / 64
        - 5 * eccentricitySquared ** 3 / 256
      )
    );

  const eccentricityOne =
    (
      1
      - Math.sqrt(
        1
        - eccentricitySquared
      )
    )
    / (
      1
      + Math.sqrt(
        1
        - eccentricitySquared
      )
    );

  const footpointLatitude =
    mu
    + (
      3 * eccentricityOne / 2
      - 27 * eccentricityOne ** 3 / 32
    )
    * Math.sin(2 * mu)
    + (
      21 * eccentricityOne ** 2 / 16
      - 55 * eccentricityOne ** 4 / 32
    )
    * Math.sin(4 * mu)
    + 151 * eccentricityOne ** 3 / 96
    * Math.sin(6 * mu)
    + 1097 * eccentricityOne ** 4 / 512
    * Math.sin(8 * mu);

  const radiusOfCurvature =
    semiMajorAxis
    / Math.sqrt(
      1
      - eccentricitySquared
      * Math.sin(footpointLatitude) ** 2
    );

  const tangentSquared =
    Math.tan(footpointLatitude) ** 2;

  const curvatureRatio =
    eccentricityPrimeSquared
    * Math.cos(footpointLatitude) ** 2;

  const distanceFromMeridian =
    (easting - falseEasting)
    / (
      radiusOfCurvature
      * scaleFactor
    );

  const latitude =
    footpointLatitude
    - (
      radiusOfCurvature
      * Math.tan(footpointLatitude)
      / semiMajorAxis
    )
    * (
      distanceFromMeridian ** 2 / 2
      - (
        5
        + 3 * tangentSquared
        + 10 * curvatureRatio
        - 4 * curvatureRatio ** 2
        - 9 * eccentricityPrimeSquared
      )
      * distanceFromMeridian ** 4 / 24
      + (
        61
        + 90 * tangentSquared
        + 298 * curvatureRatio
        + 45 * tangentSquared ** 2
        - 252 * eccentricityPrimeSquared
        - 3 * curvatureRatio ** 2
      )
      * distanceFromMeridian ** 6 / 720
    );

  const longitude =
    centralMeridian
    + (
      distanceFromMeridian
      - (
        1
        + 2 * tangentSquared
        + curvatureRatio
      )
      * distanceFromMeridian ** 3 / 6
      + (
        5
        - 2 * curvatureRatio
        + 28 * tangentSquared
        - 3 * curvatureRatio ** 2
        + 8 * eccentricityPrimeSquared
        + 24 * tangentSquared ** 2
      )
      * distanceFromMeridian ** 5 / 120
    )
    / Math.cos(footpointLatitude)
    * 180
    / Math.PI;

  return [
    longitude,
    latitude * 180 / Math.PI
  ];

}


// ============================================================
// ATLAS HOME CAMERA
// ============================================================

const ATLAS_CAMERA = {

  center: [77.15, 31.82],

  zoom: 7.25,

  pitch: 34,

  bearing: -8

};


// ============================================================
// STORY STATE
// ============================================================

let STORY = HIMACHAL_STORY;

let activeDialogues = HIMACHAL_DIALOGUES;

let activeStoryId = 'himachal';

let activeSeasonCycle = SEASON_CYCLES.himachal;

let activeElevationRange = ELEVATION_RANGES.himachal;

let atlasMode = true;

let selectedOverviewState = null;

let currentStoryIndex = 0;

let cameraAnimating = false;
let pendingCaseStudy = null;

let storyReady = false;

let scrollLocked = false;
let touchNavigationStart = null;
let touchNavigationCamera = null;
let touchNavigationAxis = null;
let touchNavigationHandled = false;

let templeMarker = null;

let sanctuaryLabelMarker = null;

let flockMarker = null;

let routeCoordinates = [];

let routeDistances = [];

let routeLength = 0;

let routeStartProgress = 0;

let journeyProgress = 0;
let suppressMiniMapFullHighlight = false;
let showBothMiniRoutes = false;
let fullRouteOverviewActive = false;
let summerOverviewRouteActive = false;
let autumnRouteWinterOnly = false;
let gadderanMapFadeStarted = false;
let gadderanBoundaryRevealStarted = false;
let gadderanBoundaryRevealComplete = false;
let gadderanBoundaryFrame = null;
let conclusionActive = false;
let bharmourIntroShown = false;
let landscapeIntroductionActive = false;
let ambientAudio = null;
let ambientAudioUserGesture = false;
let ambientAudioFadeFrame = null;
let ambientAudioMuted = false;
const sceneState = {
  phase: 'overview',
  locationId: null,
  token: 0
};

let flockTravelDirection = 1;

let flockAnimationFrame = null;

let route3dLayer = null;

let route3dVisible = false;

const FLOCK_START_PROGRESS =
  0.003;

let riverAnimationFrame = null;
let gadderanMapFadeFrame = null;


const TANDI_RIVER_BOUNDS = [
  76.82,
  32.42,
  77.15,
  32.70
];


function coordinatesTouchBounds(
  coordinates,
  bounds
) {

  if (
    typeof coordinates[0] ===
    'number'
  ) {

    return (
      coordinates[0] >= bounds[0]
      && coordinates[0] <= bounds[2]
      && coordinates[1] >= bounds[1]
      && coordinates[1] <= bounds[3]
    );

  }

  return coordinates.some(
    (child) =>
      coordinatesTouchBounds(
        child,
        bounds
      )
  );

}


function stripRiverElevation(
  coordinates
) {

  if (
    typeof coordinates[0] ===
    'number'
  ) {

    return [
      coordinates[0],
      coordinates[1]
    ];

  }

  return coordinates.map(
    (child) =>
      stripRiverElevation(
        child
      )
  );

}


// ============================================================
// CREATE MAP
// ============================================================

const map = new maplibregl.Map({

  container:
    'india-map',

  style: {

    version: 8,

    sources: {

      satellite: {

        type:
          'raster',

        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        ],

        tileSize:
          256,

        maxzoom:
          17,

        attribution:
          'Esri, Maxar, Earthstar Geographics'
      },


      terrain: {

        type:
          'raster-dem',

        tiles: [
          'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
        ],

        tileSize:
          256,

        encoding:
          'terrarium',

        maxzoom:
          14

      }

    },


    layers: [

      {

        id:
          'satellite',

        type:
          'raster',

        source:
          'satellite',

        paint: {

          'raster-saturation':
            -0.18,

          'raster-contrast':
            0.05,

          'raster-brightness-min':
            0.05,

          'raster-brightness-max':
            0.91,

          'raster-fade-duration':
            0

        }

      }

    ]

  },


  center:
    ATLAS_CAMERA.center,

  zoom:
    ATLAS_CAMERA.zoom,

  pitch:
    ATLAS_CAMERA.pitch,

  bearing:
    ATLAS_CAMERA.bearing,

  antialias:
    true,

  fadeDuration:
    0,

  refreshExpiredTiles:
    false,

  maxTileCacheSize:
    1024

});

const chapterTilePrefetches = new Set();
const wideTilePrefetchChapters = new Set([
  'kugti-pass', 'tandi', 'darcha',
  'dehra-gopipur', 'ambota', 'shivbari', 'ispur'
]);
const viewportTilePrefetchChapters = new Set(['kugti-pass', 'ambota', 'dehra-gopipur-ambota-path']);
const pathTilePrefetchChapters = new Set(['dehra-gopipur-ambota-path']);
const prefetchTileTemplates = [
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
];
function prefetchChapterTiles(chapter) {
  if (!chapter?.center || !Number.isFinite(chapter.zoom)) return;
  // Camera stops often use fractional zooms. Warm the first higher-resolution
  // tile level MapLibre will request instead of only warming the lower floor.
  const highZoom = Math.max(0, Math.min(14, Math.ceil(chapter.zoom)));
  const zoomLevels = [...new Set([Math.max(0, highZoom - 1), highZoom])];
  const radius = pathTilePrefetchChapters.has(chapter.id)
    ? 2
    : viewportTilePrefetchChapters.has(chapter.id)
    ? 3
    : wideTilePrefetchChapters.has(chapter.id)
      ? 2
      : 1;
  zoomLevels.forEach((zoom) => {
    const levelRadius = zoom === highZoom ? radius : Math.max(1, radius - 1);
    const scale = 2 ** zoom;
    const centerX = Math.floor(((chapter.center[0] + 180) / 360) * scale);
    const latitude = chapter.center[1] * Math.PI / 180;
    const centerY = Math.floor(
      (1 - Math.log(Math.tan(latitude) + 1 / Math.cos(latitude)) / Math.PI) / 2 * scale
    );
    for (let offsetX = -levelRadius; offsetX <= levelRadius; offsetX += 1) {
      for (let offsetY = -levelRadius; offsetY <= levelRadius; offsetY += 1) {
        const tileX = ((centerX + offsetX) % scale + scale) % scale;
        const tileY = Math.max(0, Math.min(scale - 1, centerY + offsetY));
        prefetchTileTemplates.forEach((template) => {
          const url = template
            .replace('{z}', String(zoom))
            .replace('{x}', String(tileX))
            .replace('{y}', String(tileY));
          if (chapterTilePrefetches.has(url)) return;
          chapterTilePrefetches.add(url);
          fetch(url, { cache: 'force-cache' }).then((response) => response.arrayBuffer()).catch(() => {});
        });
      }
    }
  });
}

function prefetchTransitionPathTiles(fromChapter, toChapter) {
  if (fromChapter?.id !== 'dehra-gopipur' || toChapter?.id !== 'ambota') return;
  const sampleCount = 4;
  for (let index = 1; index <= sampleCount; index += 1) {
    const progress = index / sampleCount;
    prefetchChapterTiles({
      id: 'dehra-gopipur-ambota-path',
      center: [
        fromChapter.center[0] + (toChapter.center[0] - fromChapter.center[0]) * progress,
        fromChapter.center[1] + (toChapter.center[1] - fromChapter.center[1]) * progress
      ],
      zoom: fromChapter.zoom + (toChapter.zoom - fromChapter.zoom) * progress
    });
  }
}


// ============================================================
// MAP LIMITS
// ============================================================

map.setMinZoom(3.5);

map.setMaxZoom(16);

map.setMaxPitch(68);

if (
  typeof map.setPrefetchZoomDelta === 'function'
) {
  map.setPrefetchZoomDelta(2);
}


// ============================================================
// NAVIGATION CONTROL
// ============================================================

// Retained for the India overview; the journey uses the compact controls
// rendered in the exhibition interface instead.
map.addControl(new maplibregl.NavigationControl(), 'top-right');

// A deliberately quiet second MapLibre map: north-up, fixed extent, and
// independent from the cinematic camera on the primary map.
function initializeMiniMap() {
  // The exhibition shell is mounted once, but keep this guard in place so a
  // late/ repeated setup cannot create a second MapLibre canvas in the same
  // container.
  if (miniMap) return;
  miniMap = new maplibregl.Map({
  container: 'mini-map',
  interactive: false,
  dragPan: false,
  dragRotate: false,
  scrollZoom: false,
  touchZoomRotate: false,
  doubleClickZoom: false,
  boxZoom: false,
  keyboard: false,
  attributionControl: false,
  style: {
    version: 8,
    sources: {},
    layers: [{ id: 'mini-background', type: 'background', paint: { 'background-color': '#141a14' } }]
  },
  center: [76.7, 32.15],
  zoom: 7,
  bearing: 0,
  pitch: 0
});
miniMap.on('load', async () => {
  try {
    const [summerResponse, winterResponse, pointsResponse, boundaryResponse] = await Promise.all([
      fetch(ROUTE_URL), fetch(ISPUR_DARCHA_ROUTE_URL), fetch(POINTS_URL), fetch(HIMACHAL_BOUNDARY_URL)
    ]);
    const summer = await summerResponse.json();
    const winter = await winterResponse.json();
    const points = await pointsResponse.json();
    const boundary = boundaryResponse.ok ? await boundaryResponse.json() : null;
    const pointFeatures = (points.features || []).map((feature, index) => ({ ...feature, id: index }));
    exhibitionPoints = pointFeatures;
    const summerCoordinates = routeCoordinatesFromGeoJSON(summer);
    const winterCoordinates = routeCoordinatesFromGeoJSON(winter, true);
    miniRouteMetrics = {
      summer: buildMiniRouteMetric(summerCoordinates),
      winter: buildMiniRouteMetric(winterCoordinates)
    };
    const miniWinter = {
      ...winter,
      features: winter.features.map((feature) => ({
        ...feature,
        geometry: { ...feature.geometry, coordinates: winterCoordinates }
      }))
    };
    miniMap.addSource('mini-summer', { type: 'geojson', data: summer, lineMetrics: true });
    miniMap.addSource('mini-winter', { type: 'geojson', data: miniWinter, lineMetrics: true });
    miniMap.addSource('mini-points', { type: 'geojson', data: { ...points, features: pointFeatures } });
    if (boundary) {
      miniMap.addSource('mini-boundary', { type: 'geojson', data: boundary });
      miniMap.addLayer({ id: 'mini-boundary', type: 'line', source: 'mini-boundary', paint: { 'line-color': '#aebd98', 'line-width': 1, 'line-opacity': 0.5 } });
    }
    miniMap.addLayer({ id: 'mini-summer-line', type: 'line', source: 'mini-summer', paint: { 'line-color': '#f18700', 'line-width': 2.2, 'line-opacity': 0.38 } });
    miniMap.addLayer({ id: 'mini-winter-line', type: 'line', source: 'mini-winter', paint: { 'line-color': '#55aadd', 'line-width': 2, 'line-dasharray': [2, 2], 'line-opacity': 0.34 } });
    miniMap.addLayer({ id: 'mini-summer-travel', type: 'line', source: 'mini-summer', paint: { 'line-color': '#f18700', 'line-width': 3.4, 'line-opacity': 0 } });
    miniMap.addLayer({ id: 'mini-winter-travel', type: 'line', source: 'mini-winter', paint: { 'line-color': '#55aadd', 'line-width': 3.2, 'line-opacity': 0 } });
    miniMap.addLayer({ id: 'mini-points', type: 'circle', source: 'mini-points', paint: {
      'circle-radius': 2.5,
      'circle-color': ['match', ['get', '2_SEASONs'], 'WINTER', '#55aadd', '#f18700'],
      'circle-opacity': 0.72,
      'circle-stroke-color': '#eef1d8',
      'circle-stroke-width': 0.5
    } });
    const positionElement = document.createElement('div');
    positionElement.className = 'mini-position-marker';
    positionElement.setAttribute('aria-label', 'Current journey position');
    miniPositionMarker = new maplibregl.Marker({ element: positionElement, anchor: 'center' })
      .setLngLat(getRouteCoordinate(journeyProgress) || STORY[currentStoryIndex]?.routeStop || STORY[0].center)
      .addTo(miniMap);
    const bounds = new maplibregl.LngLatBounds();
    summerCoordinates.forEach((coordinate) => bounds.extend(coordinate));
    winterCoordinates.forEach((coordinate) => bounds.extend(coordinate));
    if (!bounds.isEmpty()) miniMap.fitBounds(bounds, { padding: 95, duration: 0 });
    miniMapReady = true;
    setMiniMapProgress(journeyProgress, exhibitionSeason);
    updateExhibitionRail();
  } catch (error) { console.warn('Mini-map data unavailable:', error); }
});
}





if (
  new URLSearchParams(
    window.location.search
  ).has('composer')
) {
  createCameraComposer({
    map,
    chapters: STORY
  });
}


// ============================================================
// ATLAS HOME UI
// ============================================================

const atlasHome =
  document.createElement('section');


atlasHome.id =
  'atlas-home';


atlasHome.innerHTML = `
  <div class="opening-landing-image">
    <img src="${imageDerivative(IMAGES.circle, 'display')}" alt="The Circle of Gadderan illustration" fetchpriority="high">
  </div>
  <div class="atlas-intro">
    <h1>The Circle of Gadderan</h1>
    <p>Walk with Mohan Lal through a year on the move.</p>
    <button id="overview-begin" type="button" aria-label="Begin Journey"><span class="begin-journey-letter">B</span><span class="begin-journey-letter">E</span><span class="begin-journey-letter">G</span><span class="begin-journey-letter">I</span><span class="begin-journey-letter">N</span><span class="begin-journey-space" aria-hidden="true">&nbsp;</span><span class="begin-journey-letter">J</span><span class="begin-journey-letter">O</span><span class="begin-journey-letter">U</span><span class="begin-journey-letter">R</span><span class="begin-journey-letter">N</span><span class="begin-journey-letter">E</span><span class="begin-journey-letter">Y</span></button>
  </div>
`;


document.body.appendChild(
  atlasHome
);
document.body.classList.add('landing-active');
document.querySelector('#overview-begin').addEventListener('click', () => {
  const beginButton = document.querySelector('#overview-begin');
  if (beginButton?.classList.contains('begin-journey-started')) return;
  beginButton?.classList.add('begin-journey-started');
  const caseStudy = CASE_STUDIES.find((item) => item.active) || CASE_STUDIES[0];
  if (caseStudy) {
    unlockAmbientAudio();
    loadNarrationForChapter(HIMACHAL_STORY[0], { autoplay: true });
    if (storyReady) enterStateCaseStudy(caseStudy);
    else pendingCaseStudy = caseStudy;
  }
});

// ============================================================
// CASE STUDY MARKERS
// ============================================================

const caseStudyMarkers =
  [];


function createCaseStudyMarkers() {


  CASE_STUDIES.forEach(
    (caseStudy) => {

      const marker =
        document.createElement('button');


      marker.className =
        caseStudy.active
        || caseStudy.overviewOnly
          ? 'case-study-marker active'
          : 'case-study-marker future';


      marker.type =
        'button';


      marker.innerHTML = `

        <span class="case-study-dot"></span>

        <span class="case-study-label">

          <strong>
            ${caseStudy.state}
          </strong>

          <small>
            ${caseStudy.subtitle}
          </small>

        </span>

      `;

      const markerLabel = marker.querySelector(
        '.case-study-label'
      );
      if (caseStudy.labelOffset && markerLabel) {
        markerLabel.style.transform = `translate(${caseStudy.labelOffset[0]}px, ${caseStudy.labelOffset[1]}px)`;
      }


      if (caseStudy.active) {

        marker.setAttribute(
          'aria-label',
          `Explore ${caseStudy.state}`
        );


        marker.addEventListener(
          'click',
          () => {

            enterStateCaseStudy(caseStudy);

          }
        );

      }
      else if (caseStudy.overviewOnly) {
        marker.setAttribute(
          'aria-label',
          `View ${caseStudy.state} boundary`
        );
        marker.addEventListener(
          'click',
          () => enterStateCaseStudy(caseStudy)
        );
      }
      else {

        marker.disabled =
          true;

      }



      const mapMarker =
        new maplibregl.Marker({

          element:
            marker,

          anchor:
            'left'

        })

          .setLngLat(
            caseStudy.markerCenter || caseStudy.center
          )

          .addTo(
            map
          );


      caseStudyMarkers.push(
        mapMarker
      );

    }
  );

}


// ============================================================
// STORY PANEL
// ============================================================

const storyPanel =
  document.createElement('section');


storyPanel.id =
  'story-panel';


storyPanel.classList.add(
  'hidden'
);


storyPanel.innerHTML = `

  <div class="story-panel-inner">

    <button
      id="back-to-atlas"
      type="button"
    >
      ← Atlas
    </button>


    <div id="story-eyebrow"></div>

    <h1 id="story-title"></h1>

    <div id="story-location"></div>

    <div
      id="season-indicator"
      aria-label="Seasonal migration cycle"
    >
      <div class="season-indicator-heading">
        <span>Seasonal cycle</span>
        <strong id="season-indicator-label">Summer</strong>
      </div>
      <div
        id="season-indicator-track"
        role="list"
      ></div>
    </div>

    <div
      id="elevation-meter"
      aria-label="Current elevation"
      hidden
    >
      <div class="elevation-meter-heading">
        <span>Elevation</span>
        <strong id="elevation-meter-value">—</strong>
      </div>
      <div class="elevation-meter-track">
        <div id="elevation-meter-fill"></div>
      </div>
      <div class="elevation-meter-range">
        <span>0 m</span>
        <span id="elevation-meter-high">5,200 m</span>
      </div>
    </div>

    <section id="story-dialogue" hidden>
      <div class="story-dialogue-label">Voice from the route</div>
      <blockquote id="story-dialogue-quote"></blockquote>
      <div id="story-dialogue-attribution"></div>
      <button id="story-dialogue-toggle" type="button">Read conversation</button>
      <div id="story-dialogue-expanded" hidden></div>
    </section>

    <p id="story-text"></p>

    <div id="story-media"></div>

    <p id="story-detail"></p>

    <div class="story-progress">

      <div
        class="story-progress-track"
        role="tablist"
        aria-label="Story stops"
      >

        <div class="story-progress-line">

          <div id="story-progress-fill"></div>

        </div>

        ${STORY.map(
          (chapter, index) => `
            <button
              class="story-progress-stop"
              type="button"
              role="tab"
              data-story-index="${index}"
              aria-label="Go to ${chapter.location}"
              aria-selected="${index === 0}"
            >
              <span>${String(index + 1).padStart(2, '0')}</span>
            </button>
          `
        ).join('')}

      </div>

    </div>


    <div id="story-scroll-hint">
      Scroll to continue
    </div>

  </div>

`;


document.body.appendChild(
  storyPanel
);


// ============================================================
// STORY IMAGE VIEWER
// ============================================================

const imageViewer =
  document.createElement('div');


imageViewer.id =
  'image-viewer';


imageViewer.setAttribute(
  'aria-hidden',
  'true'
);


imageViewer.innerHTML = `

  <div class="image-viewer-backdrop"></div>

  <div
    class="image-viewer-dialog"
    role="dialog"
    aria-modal="true"
    aria-label="Expanded story images"
  >

    <button
      class="image-viewer-close"
      type="button"
      aria-label="Close image viewer"
    >
      ×
    </button>

    <div class="image-viewer-heading">
      <span id="image-viewer-location"></span>
      <span id="image-viewer-count"></span>
    </div>

    <div class="image-viewer-stage">

      <button
        class="image-viewer-arrow image-viewer-previous"
        type="button"
        aria-label="Previous image"
      >
        ‹
      </button>

      <img
        id="image-viewer-image"
        alt=""
      >

      <button
        class="image-viewer-arrow image-viewer-next"
        type="button"
        aria-label="Next image"
      >
        ›
      </button>

    </div>

    <div
      class="image-viewer-dots"
      aria-label="Image selection"
    ></div>
    <div id="image-viewer-caption"></div>

  </div>

`;


document.body.appendChild(
  imageViewer
);


const imageViewerImage =
  imageViewer.querySelector(
    '#image-viewer-image'
  );


const imageViewerLocation =
  imageViewer.querySelector(
    '#image-viewer-location'
  );


const imageViewerCount =
  imageViewer.querySelector(
    '#image-viewer-count'
  );


const imageViewerDots =
  imageViewer.querySelector(
    '.image-viewer-dots'
  );

const imageViewerCaption = imageViewer.querySelector('#image-viewer-caption');


const imageViewerClose =
  imageViewer.querySelector(
    '.image-viewer-close'
  );


const imageViewerPrevious =
  imageViewer.querySelector(
    '.image-viewer-previous'
  );


const imageViewerNext =
  imageViewer.querySelector(
    '.image-viewer-next'
  );


let imageViewerImages = [];
let imageViewerIndex = 0;
let imageViewerTouchStartX = 0;


function renderImageViewerImage(
  direction = 0
) {

  const image =
    imageViewerImages[
      imageViewerIndex
    ];

  imageViewerImage.classList.remove(
    'image-viewer-image-next',
    'image-viewer-image-previous'
  );

  if (direction !== 0) {
    // Restart the entrance animation when moving between images.
    void imageViewerImage.offsetWidth;

    imageViewerImage.classList.add(
      direction > 0
        ? 'image-viewer-image-next'
        : 'image-viewer-image-previous'
    );
  }

  imageViewerImage.src =
    image.src;

  imageViewerImage.alt =
    image.alt;

  if (imageViewerCaption) {
    imageViewerCaption.textContent = [image.caption, image.credit].filter(Boolean).join(' · ');
  }

  imageViewerCount.textContent =
    `${String(imageViewerIndex + 1).padStart(2, '0')} / ${String(imageViewerImages.length).padStart(2, '0')}`;

  imageViewerDots.innerHTML =
    imageViewerImages.map(
      (item, index) => `
        <button
          class="image-viewer-dot${index === imageViewerIndex ? ' active' : ''}"
          type="button"
          aria-label="Show image ${index + 1}"
          aria-current="${index === imageViewerIndex}"
          data-image-index="${index}"
        ></button>
      `
    ).join('');

  imageViewerDots.querySelectorAll(
    '.image-viewer-dot'
  ).forEach(
    (dot) => {
      dot.addEventListener(
        'click',
        () => {
          imageViewerIndex = Number(
            dot.dataset.imageIndex
          );

          renderImageViewerImage();
        }
      );
    }
  );

  imageViewerPrevious.hidden =
    imageViewerImages.length < 2;

  imageViewerNext.hidden =
    imageViewerImages.length < 2;

  imageViewerDots.hidden =
    imageViewerImages.length < 2;

}


function openImageViewer(
  images,
  index
) {

  pauseFloatingPhoto();

  imageViewerImages =
    images;

  imageViewerIndex =
    index;

  imageViewerLocation.textContent =
    STORY[currentStoryIndex].location;

  renderImageViewerImage();

  imageViewer.classList.add(
    'visible'
  );

  imageViewer.setAttribute(
    'aria-hidden',
    'false'
  );

  document.body.classList.add(
    'image-viewer-open'
  );

  imageViewerClose.focus();

}


function closeImageViewer() {

  imageViewer.classList.remove(
    'visible'
  );

  imageViewer.setAttribute(
    'aria-hidden',
    'true'
  );

  document.body.classList.remove(
    'image-viewer-open'
  );

  resumeFloatingPhoto();

}


function moveImageViewer(
  direction
) {

  if (
    imageViewerImages.length < 2
  ) {
    return;
  }

  imageViewerIndex = (
    imageViewerIndex + direction + imageViewerImages.length
  ) % imageViewerImages.length;

  renderImageViewerImage(
    direction
  );

}


imageViewerClose.addEventListener(
  'click',
  closeImageViewer
);


imageViewer.querySelector(
  '.image-viewer-backdrop'
).addEventListener(
  'click',
  closeImageViewer
);


imageViewerPrevious.addEventListener(
  'click',
  () => moveImageViewer(-1)
);


imageViewerNext.addEventListener(
  'click',
  () => moveImageViewer(1)
);


imageViewer.addEventListener(
  'keydown',
  (event) => {
    if (event.key === 'Escape') {
      closeImageViewer();
    }

    if (event.key === 'ArrowLeft') {
      moveImageViewer(-1);
    }

    if (event.key === 'ArrowRight') {
      moveImageViewer(1);
    }
  }
);


imageViewer.addEventListener(
  'touchstart',
  (event) => {
    imageViewerTouchStartX =
      event.changedTouches[0].clientX;
  },
  {
    passive: true
  }
);


imageViewer.addEventListener(
  'touchend',
  (event) => {
    const distance =
      event.changedTouches[0].clientX
      - imageViewerTouchStartX;

    if (Math.abs(distance) > 45) {
      moveImageViewer(
        distance < 0 ? 1 : -1
      );
    }
  },
  {
    passive: true
  }
);


function bindStoryImages(
  chapter
) {

  const contentImages = HIMACHAL_LOCATIONS[chapter.id]?.images;
  const images = contentImages?.length
    ? contentImages.map((image, index) => ({
        ...image,
        src: image.gallerySrc || image.src,
        alt: image.alt || `${chapter.location} image ${index + 1}`
      }))
    : [chapter.image, chapter.secondImage].filter(Boolean).map(
        (src, index) => ({ src: imageDerivative(src, 'gallery'), alt: `${chapter.location} image ${index + 1}` })
      );

  mediaElement.querySelectorAll(
    '.story-image'
  ).forEach(
    (image, index) => {
      image.setAttribute(
        'role',
        'button'
      );

      image.setAttribute(
        'tabindex',
        '0'
      );

      const open = () => openImageViewer(
        images,
        index
      );

      image.addEventListener(
        'click',
        open
      );

      image.addEventListener(
        'keydown',
        (event) => {
          if (
            event.key === 'Enter'
            || event.key === ' '
          ) {
            event.preventDefault();
            open();
          }
        }
      );
    }
  );

}


// ============================================================
// EXHIBITION INTERFACE
// ============================================================

const exhibitionUI = document.createElement('div');
exhibitionUI.id = 'exhibition-ui';
exhibitionUI.innerHTML = `
  <header class="journey-identity">
    <h2 id="journey-identity-title">Gaddi pastoralist journey</h2>
    <div id="journey-identity-location">Himachal Pradesh</div>
    <section id="narration-controls" aria-label="Chapter narration">
      <div class="narration-heading">
        <label for="narration-language">Language</label>
        <select id="narration-language" aria-label="Narration language">
          <option value="english">English</option>
          <option value="hindi" selected>हिन्दी</option>
        </select>
      </div>
      <div class="narration-controls-row">
        <button id="narration-play" type="button">Play</button>
        <span id="narration-time">0:00 / 0:00</span>
      </div>
      <input id="narration-progress" type="range" min="0" max="100" value="0" step="0.1" aria-label="Narration progress">
      <div id="narration-status" role="status" aria-live="polite"></div>
    </section>
  </header>

  <aside class="journey-rail" aria-label="Journey information">
    <section class="mini-map-panel" aria-label="Route overview">
      <div id="mini-map" aria-label="Mini-map showing both seasonal routes"></div>
      <div class="elevation-heading"><span>Elevation profile</span></div>
       <svg id="elevation-profile" viewBox="0 0 320 90" role="img" aria-label="Elevation in feet along the Darcha, Bharmour and Ispur journey"><path class="profile-fill"/><path class="profile-line"/><circle id="profile-position" cx="0" cy="52" r="4"/></svg>
    </section>
  </aside>

  <section id="conclusion-screen" aria-hidden="true">
    <div class="conclusion-image-wrap">
      <img id="conclusion-portrait" alt="">
      <p id="conclusion-caption"></p>
    </div>
    <div class="conclusion-copy">
       <h2 id="conclusion-title"></h2>
       <div id="conclusion-narrative"></div>
       <section class="journey-credits" aria-label="Credits">
         <h3>Credits</h3>
         <dl>
           <dt>Cartography Team</dt><dd>Yash Ketkar · Shravya Omar</dd>
           <dt>Narrative</dt><dd>Gauri Subbaramu · Vasant Saberwal · Sushma Iyengar</dd>
           <dt>Illustrations</dt><dd>Bharat Bhandari</dd>
           <dt>English Narration</dt><dd>Vasant Saberwal</dd>
           <dt>Hindi Narration</dt><dd>M Prasad Babu</dd>
         </dl>
       </section>
       <div class="conclusion-actions">
         <button type="button" id="conclusion-restart">Restart journey</button>
      </div>
    </div>
  </section>

  <nav class="map-toolbox" aria-label="Map controls and scale">
    <button type="button" id="legend-toggle" aria-expanded="false">Legend</button>
    <button type="button" id="journey-help" aria-label="Open journey guide">Help</button>
    <div class="map-actions">
      <button type="button" id="map-zoom-in" aria-label="Zoom in">+</button>
      <button type="button" id="map-zoom-out" aria-label="Zoom out">−</button>
    </div>
    <button type="button" id="map-north" aria-label="Reset north"><img id="north-glyph" src="/data/images/Map Scale Control.svg" alt=""></button>
    <div id="custom-scale-bar" aria-label="Dynamic map scale"><span id="custom-scale-distance">—</span><span class="custom-scale-line" aria-hidden="true"></span></div>
    <div class="bottom-rail-spacer" aria-hidden="true"></div>
    <div class="map-attribution">
      <span id="map-attribution-label" hidden>Esri, Maxar, Earthstar Geographics | MapLibre</span>
      <button type="button" id="map-attribution-toggle" aria-label="Show map attribution" aria-expanded="false">i</button>
    </div>
     <button type="button" id="audio-toggle" aria-label="Play location ambience" hidden>▶</button>
    <div class="journey-step-controls" aria-label="Journey locations">
      <button type="button" id="journey-previous" aria-label="Previous location" title="Previous location">‹</button>
      <button type="button" id="journey-next" aria-label="Next location" title="Next location">›</button>
    </div>
    <div class="journey-menu-wrap">
      <button type="button" id="journey-menu-toggle" aria-label="Open journey menu" aria-expanded="false">☰</button>
      <div class="journey-menu" hidden>
        <button type="button" id="journey-explore">Explore map</button>
        <button type="button" id="journey-restart">Restart journey</button>
        <button type="button" id="conclusion-prompt" hidden>Continue beyond the route →</button>
      </div>
    </div>
  </nav>
  <div class="placement-switch" hidden>
    <label>Photograph placement <select id="photo-placement"><option value="screen">Screen anchored</option><option value="geographic">Geographic</option></select></label>
  </div>
`;
document.body.appendChild(exhibitionUI);

const guidePanel = document.createElement('aside');
guidePanel.id = 'journey-guide';
guidePanel.setAttribute('aria-hidden', 'true');
guidePanel.innerHTML = `
  <div class="journey-guide-panel" role="dialog" aria-modal="false" aria-labelledby="journey-guide-title">
    <div class="journey-guide-heading"><span>Guide</span><button type="button" id="journey-guide-close" aria-label="Close guide">×</button></div>
    <h2 id="journey-guide-title">How to explore</h2>
    <div class="journey-guide-item"><span aria-hidden="true">↕</span><p><strong>Scroll or swipe vertically</strong><br>Move between chapters.</p></div>
    <div class="journey-guide-item"><span aria-hidden="true">↔</span><p><strong>Drag the map</strong><br>Explore the landscape.</p></div>
    <div class="journey-guide-item"><span aria-hidden="true">▧</span><p><strong>Tap a photograph</strong><br>Open and explore the enlarged photographs.</p></div>
    <div class="journey-guide-item"><span class="guide-audio-button" aria-hidden="true">Play</span><p><strong>Use the audio controls</strong><br>Play, pause and switch English or Hindi narration.</p></div>
  </div>
`;
document.body.appendChild(guidePanel);
function closeGuide() {
  guidePanel.classList.remove('visible');
  guidePanel.setAttribute('aria-hidden', 'true');
}
document.querySelector('#journey-help').addEventListener('click', () => {
  guidePanel.classList.toggle('visible');
  guidePanel.setAttribute('aria-hidden', String(!guidePanel.classList.contains('visible')));
});
guidePanel.querySelector('#journey-guide-close').addEventListener('click', closeGuide);
const continuationPrompt = document.createElement('div');
continuationPrompt.id = 'journey-continuation-prompt';
continuationPrompt.setAttribute('aria-hidden', 'true');
continuationPrompt.innerHTML = '<strong>SCROLL TO CONTINUE</strong><span>Continue Mohan Lal\'s journey</span><i aria-hidden="true">↓</i>';
document.body.appendChild(continuationPrompt);
function hideContinuationPrompt() {
  continuationPrompt.classList.remove('visible');
  continuationPrompt.setAttribute('aria-hidden', 'true');
}
function showContinuationPrompt(chapterId, audio) {
  if (chapterId !== STORY[currentStoryIndex]?.id || audio !== narrationAudio || cameraAnimating || conclusionActive) return;
  continuationPrompt.classList.add('visible');
  continuationPrompt.setAttribute('aria-hidden', 'false');
}

elevationProfileRenderer = createElevationProfile(
  document.querySelector('#elevation-profile'),
  {
    onSelect: (locationId) => {
      if (!atlasMode) {
        const index = STORY.findIndex((chapter) => chapter.id === locationId);
        if (index >= 0) goToChapter(index);
      }
    }
  }
);
function updateExhibitionRail() {
  if (atlasMode) return;
  const chapter = STORY[currentStoryIndex];
  if (!chapter) return;
  prefetchChapterTiles(STORY[currentStoryIndex + 1]);
  document.body.classList.toggle('circle-chapter-active', chapter.id === 'circle');
  const content = HIMACHAL_LOCATIONS[chapter.id] || {
    name: chapter.location || '',
    title: chapter.title || '',
    subtitle: chapter.eyebrow || '',
    narrative: chapter.text || ''
  };
  // A late mini-map load may refresh the previous chapter while the camera is
  // travelling. Do not let that asynchronous refresh interrupt the scene.
  if (sceneState.phase === 'transition' && sceneState.locationId === chapter.id) return;
  const chapterProgress = getStoryRouteProgress(chapter);
  const progress = Number.isFinite(journeyProgress) ? journeyProgress : chapterProgress;
  const chapterSeason = getChapterSeason(chapter);
  exhibitionSeason = chapter.migrationPhase === 'autumn-return' || chapterSeason === 'winter' ? 'winter' : 'summer';
  const location = document.querySelector('#journey-identity-location');
  const text = document.querySelector('#journey-rail-text');
  const narrativeEyebrow = document.querySelector('#narrative-eyebrow');
  const identityTitle = document.querySelector('#journey-identity-title');
  const identitySubtitle = document.querySelector('#journey-identity-subtitle');
  const percent = document.querySelector('#journey-percent');
  if (location) location.textContent = content.name || 'Himachal Pradesh';
  if (identityTitle) identityTitle.textContent = content.title || 'Gaddi pastoralist journey';
  if (identitySubtitle) identitySubtitle.textContent = content.subtitle || 'Across the seasons, between Bharmour, Darcha and Ispur.';
  if (text) text.textContent = content.narrative || 'Follow the route through the seasons.';
  if (narrativeEyebrow) narrativeEyebrow.textContent = content.subtitle || '';
  loadNarrationForChapter(chapter, { autoplay: true });
  const audioStatus = document.querySelector('#audio-status');
  if (audioStatus) audioStatus.textContent = content.audio?.status || 'Narration available';
  syncAmbientAudioUI();
  const conclusionPrompt = document.querySelector('#conclusion-prompt');
  if (conclusionPrompt) conclusionPrompt.hidden = true;
  updateJourneyStepControls();
  scheduleLocationReveal(chapter);
  elevationProfileRenderer?.setJourneyState({ chapterId: chapter.id, season: exhibitionSeason });
  if (percent) percent.textContent = Number.isFinite(progress) ? `${Math.round(progress * 100)}% along route` : '—';
  const continuousCoordinate = getRouteCoordinate(journeyProgress);
  if (miniMapReady && miniPositionMarker && (continuousCoordinate || chapter.routeStop || chapter.center)) {
    miniPositionMarker.setLngLat(continuousCoordinate || chapter.routeStop || chapter.center);
  }
}

function updateJourneyStepControls() {
  const previous = document.querySelector('#journey-previous');
  const next = document.querySelector('#journey-next');
  if (previous) previous.disabled = atlasMode || cameraAnimating || currentStoryIndex <= 0;
  if (next) next.disabled = atlasMode || cameraAnimating || currentStoryIndex >= STORY.length - 1;
}

document.querySelector('#journey-menu-toggle').addEventListener('click', (event) => {
  const menu = document.querySelector('.journey-menu');
  const open = menu.hidden;
  if (open) {
    menu.hidden = false;
    requestAnimationFrame(() => menu.classList.add('open'));
  } else {
    menu.classList.remove('open');
    setTimeout(() => { menu.hidden = true; }, 180);
  }
  event.currentTarget.setAttribute('aria-expanded', String(open));
});
document.querySelector('#map-attribution-toggle').addEventListener('click', (event) => {
  const label = document.querySelector('#map-attribution-label');
  const open = label.hidden;
  label.hidden = !open;
  event.currentTarget.setAttribute('aria-expanded', String(open));
});
document.querySelector('#audio-toggle').addEventListener('click', () => {
  ambientAudioUserGesture = true;
  if (ambientAudio && !ambientAudio.paused) {
    ambientAudioMuted = true;
    stopAmbientForDeparture();
  } else {
    ambientAudioMuted = false;
    startAmbientForLocation(STORY[currentStoryIndex], { fade: false });
  }
  syncAmbientAudioUI();
});
document.querySelector('#journey-explore').addEventListener('click', () => {
  exhibitionMode = exhibitionMode === 'explore' ? 'guided' : 'explore';
  document.querySelector('#journey-explore').textContent = exhibitionMode === 'explore' ? 'Return to guided' : 'Explore map';
  scrollLocked = false;
  if (exhibitionMode === 'explore') {
    pauseFloatingPhoto();
    if (!cameraAnimating) setScenePhase('discovery', STORY[currentStoryIndex]?.id);
  } else {
    resumeFloatingPhoto();
  }
  exhibitionMode === 'explore' ? enableMapInteraction() : disableMapInteraction();
  document.body.classList.toggle('exploration-mode', exhibitionMode === 'explore');
});
document.querySelector('#journey-restart').addEventListener('click', () => {
  if (!atlasMode && currentStoryIndex !== 0) goToChapter(0);
});
document.querySelector('#journey-previous').addEventListener('click', () => {
  if (!atlasMode) goToChapter(Math.max(0, currentStoryIndex - 1));
});
document.querySelector('#journey-next').addEventListener('click', () => {
  if (!atlasMode) goToChapter(Math.min(STORY.length - 1, currentStoryIndex + 1));
});
document.querySelector('#conclusion-prompt').addEventListener('click', openConclusion);
document.querySelector('#map-zoom-in').addEventListener('click', () => map.zoomIn({ duration: 500 }));
document.querySelector('#map-zoom-out').addEventListener('click', () => map.zoomOut({ duration: 500 }));
document.querySelector('#map-north').addEventListener('click', () => map.easeTo({ bearing: 0, duration: 700 }));
document.querySelector('#legend-toggle').addEventListener('click', (event) => {
  const open = !legend.classList.contains('visible');
  legend.classList.toggle('visible', open);
  event.currentTarget.setAttribute('aria-expanded', String(open));
});
function haversineDistance(first, second) {
  const earthRadius = 6371008.8;
  const toRadians = (value) => value * Math.PI / 180;
  const latitudeDelta = toRadians(second.lat - first.lat);
  const longitudeDelta = toRadians(second.lng - first.lng);
  const latitudeOne = toRadians(first.lat);
  const latitudeTwo = toRadians(second.lat);
  const value = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(latitudeOne) * Math.cos(latitudeTwo) * Math.sin(longitudeDelta / 2) ** 2;
  return earthRadius * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

function readableScaleDistance(distance) {
  const exponent = 10 ** Math.floor(Math.log10(Math.max(1, distance)));
  const normalized = distance / exponent;
  const step = normalized >= 5 ? 5 : normalized >= 2 ? 2 : 1;
  return step * exponent;
}

function formatScaleDistance(distance) {
  return distance >= 1000
    ? `${Math.round(distance / 1000)} km`
    : `${Math.round(distance)} m`;
}

const standardScaleDistances = [1000, 10000, 50000, 100000];
let renderedScaleDistance = null;

function renderCustomScaleBar() {
  const scale = document.querySelector('#custom-scale-bar');
  const line = scale?.querySelector('.custom-scale-line');
  const label = document.querySelector('#custom-scale-distance');
  const canvas = map.getCanvas?.();
  if (!scale || !line || !label || !canvas) return;
  const bounds = canvas.getBoundingClientRect();
  const sampleWidth = 160;
  const sampleY = bounds.height * 0.68;
  const sampleX = Math.max(20, bounds.width / 2 - sampleWidth / 2);
  const first = map.unproject([sampleX, sampleY]);
  const second = map.unproject([sampleX + sampleWidth, sampleY]);
  const visibleDistance = haversineDistance(first, second);
  if (!Number.isFinite(visibleDistance) || visibleDistance <= 0) return;
  const metresPerPixel = visibleDistance / sampleWidth;
  const candidateWidths = standardScaleDistances.map((distance) => ({
    distance,
    width: distance / metresPerPixel
  }));
  const readableCandidates = candidateWidths.filter(({ width }) => width >= 72 && width <= sampleWidth);
  const selected = STORY[currentStoryIndex]?.id === 'circle'
    ? candidateWidths.find(({ distance }) => distance === 50000)
    : readableCandidates.length
      ? readableCandidates[readableCandidates.length - 1]
      : candidateWidths.reduce((closest, candidate) => {
          const score = candidate.width < 72
            ? 72 - candidate.width
            : candidate.width - sampleWidth;
          const closestScore = closest.width < 72
            ? 72 - closest.width
            : closest.width - sampleWidth;
          return score < closestScore ? candidate : closest;
        });
  const displayedDistance = selected.distance;
  const north = document.querySelector('#north-glyph');
  if (north) north.style.transform = `rotate(${-map.getBearing()}deg)`;
  if (displayedDistance === renderedScaleDistance) return;
  renderedScaleDistance = displayedDistance;
  const lineWidth = Math.max(24, Math.min(sampleWidth, selected.width));
  label.style.display = 'block';
  label.style.visibility = 'visible';
  label.style.opacity = '1';
  label.style.position = 'static';
  line.style.display = 'block';
  line.style.visibility = 'visible';
  line.style.opacity = '1';
  line.style.height = '2px';
  line.style.borderTop = '2px solid #fff';
  line.style.background = 'transparent';
  line.style.setProperty('width', `${lineWidth}px`, 'important');
  line.style.setProperty('flex', `0 0 ${lineWidth}px`, 'important');
  label.textContent = formatScaleDistance(displayedDistance);
}

let customScaleBarFrame = null;
function updateCustomScaleBar() {
  if (customScaleBarFrame) return;
  customScaleBarFrame = requestAnimationFrame(() => {
    customScaleBarFrame = null;
    renderCustomScaleBar();
  });
}
map.on('load', updateCustomScaleBar);
map.on('move', updateCustomScaleBar);
map.on('resize', updateCustomScaleBar);
map.on('zoom', updateCustomScaleBar);
map.on('pitch', updateCustomScaleBar);
map.on('rotate', updateCustomScaleBar);
map.on('idle', updateCustomScaleBar);
requestAnimationFrame(updateCustomScaleBar);

function syncAmbientAudioUI() {
  const button = document.querySelector('#audio-toggle');
  if (!button) return;
  const isPlaying = Boolean(ambientAudio && !ambientAudio.paused && !ambientAudioMuted);
  button.dataset.playing = String(isPlaying);
  button.textContent = isPlaying ? 'Ⅱ' : '▶';
  button.setAttribute('aria-label', isPlaying ? 'Pause location ambience' : 'Play location ambience');
}

let narrationLanguage = 'hindi';
let narrationAudio = null;
let narrationChapterId = null;
let narrationFadeFrame = null;
let narrationTransitionToken = 0;
const narrationAudioInstances = new Set();
let narrationFadingAudio = null;
const narrationLanguageSelect = document.querySelector('#narration-language');
const narrationPlayButton = document.querySelector('#narration-play');
const narrationProgress = document.querySelector('#narration-progress');
const narrationTime = document.querySelector('#narration-time');
const narrationStatus = document.querySelector('#narration-status');

function formatNarrationTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  return `${Math.floor(seconds / 60)}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`;
}

function updateNarrationTime() {
  const duration = narrationAudio?.duration || 0;
  const current = narrationAudio?.currentTime || 0;
  if (narrationProgress) narrationProgress.value = duration ? String((current / duration) * 100) : '0';
  if (narrationTime) narrationTime.textContent = `${formatNarrationTime(current)} / ${formatNarrationTime(duration)}`;
}

function updateNarrationControls() {
  const available = Boolean(NARRATION_AUDIO[narrationChapterId]?.[narrationLanguage]);
  if (narrationPlayButton) {
    narrationPlayButton.disabled = !available;
    narrationPlayButton.textContent = narrationAudio && !narrationAudio.paused ? 'Pause' : 'Play';
  }
  if (narrationProgress) narrationProgress.disabled = !available;
  if (narrationStatus && !available) narrationStatus.textContent = 'Narration unavailable in this language.';
}

function stopNarration() {
  narrationTransitionToken += 1;
  if (narrationFadeFrame) cancelAnimationFrame(narrationFadeFrame);
  narrationAudioInstances.forEach((audio) => {
    audio.pause();
    audio.currentTime = 0;
    audio.volume = 0;
  });
  narrationAudioInstances.clear();
  narrationFadingAudio = null;
  narrationAudio = null;
  narrationChapterId = null;
  updateNarrationTime();
  updateNarrationControls();
}

function fadeNarration(audio, targetVolume, duration, onComplete) {
  if (!audio) {
    onComplete?.();
    return;
  }
  const startVolume = audio.volume;
  const startedAt = performance.now();
  const animate = (now) => {
    const progress = Math.min(1, (now - startedAt) / Math.max(1, duration));
    const eased = progress * progress * (3 - 2 * progress);
    audio.volume = startVolume + (targetVolume - startVolume) * eased;
    if (progress < 1) {
      narrationFadeFrame = requestAnimationFrame(animate);
    } else {
      narrationFadeFrame = null;
      onComplete?.();
    }
  };
  narrationFadeFrame = requestAnimationFrame(animate);
}

function playNarrationWithFade(audio) {
  if (!audio) return;
  audio.volume = 0;
  audio.play().then(() => {
    if (audio !== narrationAudio || !narrationAudioInstances.has(audio)) {
      audio.pause();
      return;
    }
    fadeNarration(audio, 0.72, 650, updateNarrationControls);
  }).catch(() => {
    if (narrationStatus) narrationStatus.textContent = 'Press Play to start narration.';
    updateNarrationControls();
  });
}

function loadNarrationForChapter(chapter, { languageChanged = false, autoplay = false } = {}) {
  const chapterId = chapter?.id || null;
  if (!languageChanged && chapterId === narrationChapterId) {
    updateNarrationControls();
    return;
  }
  const previousAudio = narrationAudio || narrationFadingAudio;
  const previousWasPlaying = Boolean(previousAudio && !previousAudio.paused);
  const transitionToken = ++narrationTransitionToken;
  if (narrationFadeFrame) cancelAnimationFrame(narrationFadeFrame);
  narrationAudioInstances.forEach((audio) => {
    if (audio !== previousAudio) {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = 0;
    }
  });
  narrationAudio = null;
  narrationFadingAudio = previousWasPlaying ? previousAudio : null;
  narrationAudioInstances.clear();
  if (narrationFadingAudio) narrationAudioInstances.add(narrationFadingAudio);
  narrationChapterId = chapterId;
  const source = NARRATION_AUDIO[chapterId]?.[narrationLanguage];
  const startNewNarration = () => {
    if (transitionToken !== narrationTransitionToken) return;
    if (previousAudio) {
      previousAudio.pause();
      previousAudio.currentTime = 0;
      narrationAudioInstances.delete(previousAudio);
    }
    narrationFadingAudio = null;
    narrationAudio = source ? new Audio(source) : null;
    if (narrationAudio) {
      narrationAudioInstances.add(narrationAudio);
      narrationAudio.preload = 'metadata';
      narrationAudio.addEventListener('loadedmetadata', updateNarrationTime);
      narrationAudio.addEventListener('timeupdate', updateNarrationTime);
      narrationAudio.addEventListener('ended', () => {
        narrationAudioInstances.delete(narrationAudio);
        showContinuationPrompt(chapterId, narrationAudio);
        updateNarrationControls();
      });
      narrationAudio.addEventListener('error', () => {
        if (narrationStatus) narrationStatus.textContent = 'Narration unavailable.';
        updateNarrationControls();
      });
      narrationAudio.load();
      if (narrationStatus) narrationStatus.textContent = autoplay ? 'Starting narration…' : 'Ready to play';
      if (autoplay) playNarrationWithFade(narrationAudio);
    }
  };
  if (previousWasPlaying) {
    fadeNarration(previousAudio, 0, 280, startNewNarration);
  } else {
    startNewNarration();
  }
  updateNarrationTime();
  updateNarrationControls();
}

narrationLanguageSelect?.addEventListener('change', (event) => {
  narrationLanguage = event.target.value;
  loadNarrationForChapter(STORY[currentStoryIndex], { languageChanged: true });
});
narrationPlayButton?.addEventListener('click', () => {
  if (!narrationAudio) return;
  if (narrationAudio.paused) {
    playNarrationWithFade(narrationAudio);
  } else {
    narrationAudio.pause();
    updateNarrationControls();
  }
});
narrationProgress?.addEventListener('input', (event) => {
  if (narrationAudio?.duration) narrationAudio.currentTime = (Number(event.target.value) / 100) * narrationAudio.duration;
});

function fadeAmbientTo(targetVolume, duration = 900, pauseWhenSilent = false) {
  if (!ambientAudio) return;
  if (ambientAudioFadeFrame) cancelAnimationFrame(ambientAudioFadeFrame);
  const startVolume = ambientAudio.volume;
  const startedAt = performance.now();
  const animate = (now) => {
    const progress = Math.min(1, (now - startedAt) / Math.max(1, duration));
    const eased = progress * progress * (3 - 2 * progress);
    ambientAudio.volume = startVolume + (targetVolume - startVolume) * eased;
    if (progress < 1) {
      ambientAudioFadeFrame = requestAnimationFrame(animate);
    } else {
      ambientAudioFadeFrame = null;
      if (pauseWhenSilent && targetVolume === 0) ambientAudio.pause();
      syncAmbientAudioUI();
    }
  };
  ambientAudioFadeFrame = requestAnimationFrame(animate);
}

function startAmbientForLocation(chapter, { fade = true } = {}) {
  const audio = HIMACHAL_LOCATIONS[chapter?.id]?.audio;
  if (!audio?.src || !ambientAudioUserGesture || ambientAudioMuted) {
    syncAmbientAudioUI();
    return;
  }
  if (!ambientAudio || ambientAudio.src !== new URL(audio.src, window.location.href).href) {
    if (ambientAudio) ambientAudio.pause();
    ambientAudio = new Audio(audio.src);
    ambientAudio.preload = 'auto';
    ambientAudio.loop = audio.loop === true;
    ambientAudio.addEventListener('ended', syncAmbientAudioUI);
    ambientAudio.addEventListener('error', () => {
      const status = document.querySelector('#audio-status');
      if (status) status.textContent = 'Audio unavailable';
      syncAmbientAudioUI();
    });
  }
  ambientAudio.volume = fade ? 0 : 0.72;
  ambientAudio.play().then(() => {
    if (fade) fadeAmbientTo(0.72, audio.fadeIn || 900);
    syncAmbientAudioUI();
  }).catch(() => {
    const status = document.querySelector('#audio-status');
    if (status) status.textContent = 'Press audio to listen';
    syncAmbientAudioUI();
  });
}

function stopAmbientForDeparture() {
  if (!ambientAudio) return;
  const chapter = STORY[currentStoryIndex];
  const fadeOut = HIMACHAL_LOCATIONS[chapter?.id]?.audio?.fadeOut || 900;
  fadeAmbientTo(0, fadeOut, true);
}

function unlockAmbientAudio() {
  ambientAudioUserGesture = true;
}

const floatingPhoto = document.createElement('button');
floatingPhoto.id = 'floating-photo';
floatingPhoto.type = 'button';
floatingPhoto.innerHTML = '<span class="floating-images"><img class="floating-preview-image floating-preview-image-current" alt=""><img class="floating-preview-image floating-preview-image-next" alt=""></span><span class="floating-caption"></span>';
document.body.appendChild(floatingPhoto);
let floatingPhotoChapter = null;
let floatingPhotoImages = [];
let floatingPhotoIndex = 0;
let floatingPhotoTimer = null;
let floatingPhotoPaused = false;
let floatingPhotoTransitionToken = 0;
function clearFloatingPhotoTimer() {
  if (floatingPhotoTimer) clearTimeout(floatingPhotoTimer);
  floatingPhotoTimer = null;
}
function scheduleFloatingPhotoAdvance() {
  clearFloatingPhotoTimer();
  if (
    floatingPhotoPaused
    || floatingPhotoImages.length < 2
    || !floatingPhoto.classList.contains('visible')
    || imageViewer.classList.contains('visible')
  ) return;
  floatingPhotoTimer = setTimeout(() => {
    floatingPhotoTimer = null;
    if (floatingPhotoPaused || imageViewer.classList.contains('visible')) return;
    showFloatingPhotoImage((floatingPhotoIndex + 1) % floatingPhotoImages.length, { automatic: true });
  }, 5000);
}
function pauseFloatingPhoto() {
  floatingPhotoPaused = true;
  clearFloatingPhotoTimer();
}
function resumeFloatingPhoto() {
  floatingPhotoPaused = false;
  scheduleFloatingPhotoAdvance();
}
function updateFloatingPhoto(chapter) {
  clearFloatingPhotoTimer();
  floatingPhotoPaused = false;
  floatingPhotoTransitionToken += 1;
  floatingPhotoChapter = chapter;
  floatingPhotoImages = (HIMACHAL_LOCATIONS[chapter?.id]?.images || [])
    .map((image) => ({ ...image, alt: chapter.location || 'Story photograph' }));
  if (!floatingPhotoImages.length && chapter?.image) {
    floatingPhotoImages = [{ src: imageDerivative(chapter.image, 'display'), alt: chapter.location || 'Story photograph' }];
  }
  floatingPhotoIndex = 0;
  const source = floatingPhotoImages[0]?.src;
  floatingPhoto.classList.toggle('visible', Boolean(source));
  floatingPhoto.classList.toggle('has-multiple', floatingPhotoImages.length > 1);
  if (!source) return;
  const imageStrip = floatingPhoto.querySelector('.floating-images');
  const previewImage = imageStrip.querySelector('.floating-preview-image-current');
  const nextPreviewImage = imageStrip.querySelector('.floating-preview-image-next');
  previewImage.src = floatingPhotoImages[0].src;
  previewImage.alt = floatingPhotoImages[0].alt;
  previewImage.classList.toggle('floating-landscape-crop', floatingPhotoImages[0].originalSrc === IMAGES.passLandscape);
  nextPreviewImage.src = '';
  nextPreviewImage.alt = '';
  nextPreviewImage.classList.remove('visible', 'floating-landscape-crop');
  floatingPhoto.querySelector('.floating-caption').textContent = floatingPhotoImages[0].caption || `${chapter.location} · photograph`;
  positionFloatingPhoto();
  scheduleFloatingPhotoAdvance();
}
function showFloatingPhotoImage(index, { automatic = false } = {}) {
  if (!floatingPhotoImages[index]) return;
  const image = floatingPhotoImages[index];
  const currentPreviewImage = floatingPhoto.querySelector('.floating-preview-image-current');
  const nextPreviewImage = floatingPhoto.querySelector('.floating-preview-image-next');
  const transitionToken = ++floatingPhotoTransitionToken;
  const preload = new Image();
  preload.onload = () => {
    if (transitionToken !== floatingPhotoTransitionToken) return;
    nextPreviewImage.src = image.src;
    nextPreviewImage.alt = image.alt;
    nextPreviewImage.classList.toggle('floating-landscape-crop', image.originalSrc === IMAGES.passLandscape);
    requestAnimationFrame(() => nextPreviewImage.classList.add('visible'));
    setTimeout(() => {
      if (transitionToken !== floatingPhotoTransitionToken) return;
      floatingPhotoIndex = index;
      currentPreviewImage.src = image.src;
      currentPreviewImage.alt = image.alt;
      currentPreviewImage.classList.toggle('floating-landscape-crop', image.originalSrc === IMAGES.passLandscape);
      nextPreviewImage.classList.remove('visible');
      floatingPhoto.querySelector('.floating-caption').textContent = image.caption || `${floatingPhotoChapter.location} · photograph`;
      scheduleFloatingPhotoAdvance();
    }, 620);
  };
  preload.src = image.src;
  if (!automatic) scheduleFloatingPhotoAdvance();
}
let floatingPositionFrame = null;
function positionFloatingPhoto() {
  if (floatingPositionFrame) return;
  floatingPositionFrame = requestAnimationFrame(() => {
    floatingPositionFrame = null;
    positionFloatingPhotoNow();
  });
}
function positionFloatingPhotoNow() {
  const placement = HIMACHAL_LOCATIONS[floatingPhotoChapter?.id]?.placement
    || document.querySelector('#photo-placement')?.value;
  if (!floatingPhotoChapter || placement !== 'geographic') return;
  const point = floatingPhotoChapter.routeStop || floatingPhotoChapter.center;
  const screenPoint = map.project(point);
  const width = floatingPhoto.offsetWidth || 300;
  const height = floatingPhoto.offsetHeight || 210;
  const edgeGap = 150;
  const leftPosition = screenPoint.x - width - edgeGap;
  const rightPosition = screenPoint.x + edgeGap;
  const maxLeft = window.innerWidth - width - 16;
  const maxTop = Math.max(80, window.innerHeight - height - 90);
  const clampLeft = (value) => Math.max(16, Math.min(maxLeft, value));
  const clampTop = (value) => Math.max(80, Math.min(maxTop, value));
  const lowerRoutePreview = floatingPhotoChapter.id === 'sullah-dheeral-thural';
  const topOffset = lowerRoutePreview ? 170 : 0;
  const candidates = [
    { left: clampLeft(leftPosition), top: clampTop(screenPoint.y - height / 2 + topOffset) },
    { left: clampLeft(rightPosition), top: clampTop(screenPoint.y - height / 2 + topOffset) },
    { left: clampLeft(screenPoint.x - width / 2), top: clampTop(screenPoint.y - height - 48 + topOffset) },
    { left: clampLeft(screenPoint.x - width / 2), top: clampTop(screenPoint.y + 48 + topOffset) }
  ];
  const labelPoints = ['route-labels', 'route-point-circles']
    .filter((layerId) => map.getLayer(layerId))
    .flatMap((layerId) => map.queryRenderedFeatures({ layers: [layerId] }))
    .map((feature) => feature.geometry?.type === 'Point' ? map.project(feature.geometry.coordinates) : null)
    .filter(Boolean);
  const protectedRects = [
    document.querySelector('.journey-identity'),
    document.querySelector('.mini-map-panel'),
    document.querySelector('.map-toolbox'),
    flockMarker?.getElement()
  ].filter(Boolean).map((element) => element.getBoundingClientRect());
  const score = (candidate) => {
    const candidateRect = {
      left: candidate.left - 24,
      right: candidate.left + width + 24,
      top: candidate.top - 24,
      bottom: candidate.top + height + 24
    };
    const uiOverlap = protectedRects.reduce((total, rect) => total + (
      candidateRect.left < rect.right
      && candidateRect.right > rect.left
      && candidateRect.top < rect.bottom
      && candidateRect.bottom > rect.top ? 100 : 0
    ), 0);
    return labelPoints.reduce((total, point) => {
    const inside = point.x >= candidate.left - 24
      && point.x <= candidate.left + width + 24
      && point.y >= candidate.top - 24
      && point.y <= candidate.top + height + 24;
    return total + (inside ? 1 : 0);
    }, uiOverlap);
  };
  const chosen = candidates.reduce((best, candidate) => score(candidate) < score(best) ? candidate : best);
  floatingPhoto.style.left = `${chosen.left}px`;
  floatingPhoto.style.top = `${chosen.top}px`;
}
floatingPhoto.addEventListener('click', (event) => {
  if (floatingPhotoChapter && floatingPhotoImages.length) {
    openImageViewer(
      floatingPhotoImages.map((image) => ({ ...image, src: image.gallerySrc || image.src })),
      floatingPhotoIndex
    );
  }
});
floatingPhoto.addEventListener('pointerenter', pauseFloatingPhoto);
floatingPhoto.addEventListener('pointerdown', pauseFloatingPhoto);
floatingPhoto.addEventListener('pointerup', resumeFloatingPhoto);
floatingPhoto.addEventListener('pointermove', (event) => {
  if (event.pointerType === 'touch') return;
  const bounds = floatingPhoto.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - 0.5;
  const y = (event.clientY - bounds.top) / bounds.height - 0.5;
  floatingPhoto.style.setProperty('--photo-x', `${x * 8}px`);
  floatingPhoto.style.setProperty('--photo-y', `${y * 6}px`);
  floatingPhoto.style.setProperty('--photo-tilt-x', `${y * -2.2}deg`);
  floatingPhoto.style.setProperty('--photo-tilt-y', `${x * 2.2}deg`);
});
floatingPhoto.addEventListener('pointerleave', () => {
  resumeFloatingPhoto();
  floatingPhoto.style.setProperty('--photo-x', '0px');
  floatingPhoto.style.setProperty('--photo-y', '0px');
  floatingPhoto.style.setProperty('--photo-tilt-x', '0deg');
  floatingPhoto.style.setProperty('--photo-tilt-y', '0deg');
});
map.on('move', positionFloatingPhoto);
document.querySelector('#photo-placement').addEventListener('change', positionFloatingPhoto);
if (new URLSearchParams(window.location.search).has('composer') || new URLSearchParams(window.location.search).has('placement')) {
  document.querySelector('.placement-switch').hidden = false;
}

let revealToken = 0;
let revealedLocationId = null;
let revealTimers = [];
function setScenePhase(phase, locationId = sceneState.locationId) {
  sceneState.phase = phase;
  sceneState.locationId = locationId;
  document.body.classList.toggle('scene-transition', phase === 'transition');
  document.body.classList.toggle('scene-arrival', phase === 'arrival');
  document.body.classList.toggle('scene-discovery', phase === 'discovery');
}
function cancelLocationReveal() {
  revealToken += 1;
  sceneState.token = revealToken;
  stopAmbientForDeparture();
  setScenePhase('transition');
  revealedLocationId = null;
  revealTimers.forEach((timer) => clearTimeout(timer));
  revealTimers = [];
  legend?.classList.remove('visible');
  document.querySelector('.journey-rail')?.classList.remove('arrival-reveal');
  if (!bharmourIntroShown) document.querySelector('.journey-rail')?.classList.add('content-leaving');
  else document.querySelector('.journey-rail')?.classList.remove('content-leaving');
  document.querySelector('.narrative-panel')?.classList.remove('arrival-reveal');
  document.querySelector('.narrative-panel')?.classList.add('content-leaving');
  if (!bharmourIntroShown) document.querySelector('.journey-identity')?.classList.add('content-leaving');
  else document.querySelector('.journey-identity')?.classList.remove('content-leaving');
  floatingPhoto.classList.remove('visible');
}
function scheduleLocationReveal(chapter) {
  if (!chapter || chapter.id === revealedLocationId) return;
  revealedLocationId = chapter.id;
  const token = revealToken;
  const content = HIMACHAL_LOCATIONS[chapter.id];
  setScenePhase('arrival', chapter.id);
  if (content?.audio?.src) startAmbientForLocation(chapter);
  updateFloatingPhoto(chapter);
  floatingPhoto.classList.remove('visible');
  const images = content?.images || [];
    const narrativePanel = document.querySelector('.narrative-panel');
    const identity = document.querySelector('.journey-identity');
    narrativePanel?.classList.remove('content-leaving', 'arrival-reveal');
    identity?.classList.remove('content-leaving', 'arrival-reveal');
    const firstBharmourArrival = chapter.id === 'bharmour' && !bharmourIntroShown;
    document.querySelector('.journey-rail')?.classList.remove('content-leaving', 'arrival-reveal');
    identity?.classList.remove('content-leaving', 'arrival-reveal');
    if (firstBharmourArrival) {
      bharmourIntroShown = true;
    }
  if (images.length || chapter.image) {
    revealTimers.push(setTimeout(() => {
      if (token === revealToken) {
        updateFloatingPhoto(chapter);
        floatingPhoto.classList.add('visible');
      }
    }, 520));
  }
  revealTimers.push(setTimeout(() => {
    if (token === revealToken) setScenePhase('discovery', chapter.id);
  }, 720));
}

function renderConclusion() {
  const content = HIMACHAL_CONCLUSION;
  document.querySelector('#conclusion-portrait').src = imageDerivative(content.portrait.src, 'display');
  document.querySelector('#conclusion-portrait').alt = content.portrait.alt;
  document.querySelector('#conclusion-caption').textContent = content.portrait.credit;
  document.querySelector('#conclusion-title').textContent = content.title;
  document.querySelector('#conclusion-narrative').textContent = content.narrative;
}

function openConclusion() {
  if (conclusionActive || STORY[currentStoryIndex]?.id !== 'ispur' || cameraAnimating) return;
  conclusionActive = true;
  cancelLocationReveal();
  renderConclusion();
  loadNarrationForChapter({ id: 'ending' }, { autoplay: true });
  document.querySelector('#conclusion-prompt').hidden = true;
  document.body.classList.add('conclusion-active');
  document.querySelector('#conclusion-screen').setAttribute('aria-hidden', 'false');
  disableMapInteraction();
}

function closeConclusion() {
  stopNarration();
  conclusionActive = false;
  document.body.classList.remove('conclusion-active');
  document.querySelector('#conclusion-screen').setAttribute('aria-hidden', 'true');
  enableMapInteraction();
}

document.querySelector('#conclusion-restart').addEventListener('click', () => {
  closeConclusion();
  returnToAtlas({ instant: true });
});

// ============================================================
// LEGEND
// ============================================================

const legend =
  document.createElement('aside');


legend.id =
  'map-legend';


legend.innerHTML = `
  <div class="legend-heading">Route and destinations</div>
  <div class="legend-item"><span class="legend-home">△</span><span>Home Village</span></div>
  <div class="legend-item"><span class="legend-stop">●</span><span>Halt Locations</span></div>
  <div class="legend-item"><span class="legend-destination legend-summer-destination">●</span><span>Summer Grazing Destinations</span></div>
  <div class="legend-item"><span class="legend-destination legend-winter-destination">●</span><span>Winter Grazing Destinations</span></div>
  <div class="legend-item"><span class="legend-route legend-route-summer"></span><span>Summer Migratory Route</span></div>
  <div class="legend-item"><span class="legend-route legend-route-winter"></span><span>Winter Migratory Route</span></div>
  <div class="legend-item"><span class="legend-gadderan"></span><span>Gadderan Boundary</span></div>
  <div class="legend-item"><span class="legend-protected"></span><span>Kugti Wildlife Sanctuary</span></div>
`;


document.body.appendChild(
  legend
);


// ============================================================
// STORY ELEMENTS
// ============================================================

const eyebrowElement =
  document.querySelector(
    '#story-eyebrow'
  );


const titleElement =
  document.querySelector(
    '#story-title'
  );


const locationElement =
  document.querySelector(
    '#story-location'
  );


const seasonIndicator =
  document.querySelector(
    '#season-indicator'
  );


const seasonIndicatorLabel =
  document.querySelector(
    '#season-indicator-label'
  );


const seasonIndicatorTrack =
  document.querySelector(
    '#season-indicator-track'
  );


const elevationMeter =
  document.querySelector(
    '#elevation-meter'
  );


const elevationMeterValue =
  document.querySelector(
    '#elevation-meter-value'
  );


const elevationMeterFill =
  document.querySelector(
    '#elevation-meter-fill'
  );


const elevationMeterHigh =
  document.querySelector(
    '#elevation-meter-high'
  );


function getChapterSeason(chapter) {
  if (chapter?.season) {
    return chapter.season;
  }

  if (
    chapter?.migrationPhase === 'autumn-return'
  ) {
    return [
      'hadsar-autumn',
      'gadderan-belt'
    ].includes(chapter.id)
      ? 'transit'
      : 'winter';
  }

  if (
    activeStoryId === 'himachal'
    && chapter?.id !== 'himachal'
    && chapter?.id !== 'full-route'
  ) {
    return 'summer';
  }

  return null;
}


function updateSeasonIndicator() {
  const chapter = STORY[currentStoryIndex];
  const season = getChapterSeason(chapter);

  seasonIndicatorTrack.innerHTML =
    activeSeasonCycle.map(
      (item) => `
        <span
          class="season-indicator-segment${item.id === season ? ' active' : ''}"
          role="listitem"
          data-season="${item.id}"
          style="--season-color: ${SEASON_COLORS[item.id]}"
        >
          ${item.label}
        </span>
      `
    ).join('');

  seasonIndicator.hidden = !season;
  seasonIndicatorLabel.textContent =
    activeSeasonCycle.find(
      (item) => item.id === season
    )?.label || '';
}


function updateElevationMeter(chapter) {
  const coordinate = chapter?.routeStop;

  if (
    !Array.isArray(coordinate)
    || coordinate.length !== 2
    || !map
  ) {
    elevationMeter.hidden = true;
    return;
  }

  const elevation = map.queryTerrainElevation(
    coordinate,
    { exaggerated: false }
  );

  if (!Number.isFinite(elevation)) {
    elevationMeter.hidden = true;
    return;
  }

  const [minimum, maximum] = activeElevationRange;
  const percentage = Math.max(
    0,
    Math.min(
      100,
      ((elevation - minimum) / (maximum - minimum)) * 100
    )
  );

  elevationMeter.hidden = false;
  elevationMeterValue.textContent = `${Math.round(elevation).toLocaleString()} m`;
  elevationMeterHigh.textContent = `${maximum.toLocaleString()} m`;
  elevationMeterFill.style.width = `${percentage}%`;
}


const dialogueElement =
  document.querySelector(
    '#story-dialogue'
  );


const dialogueQuoteElement =
  document.querySelector(
    '#story-dialogue-quote'
  );


const dialogueAttributionElement =
  document.querySelector(
    '#story-dialogue-attribution'
  );


const dialogueToggle =
  document.querySelector(
    '#story-dialogue-toggle'
  );


const dialogueExpandedElement =
  document.querySelector(
    '#story-dialogue-expanded'
  );


const textElement =
  document.querySelector(
    '#story-text'
  );


const detailElement =
  document.querySelector(
    '#story-detail'
  );


const mediaElement =
  document.querySelector(
    '#story-media'
  );


const progressFill =
  document.querySelector(
    '#story-progress-fill'
  );


const progressStops = [
  ...document.querySelectorAll(
    '.story-progress-stop'
  )
];


function updateProgressStopsForStory() {
  progressStops.forEach(
    (stop, index) => {
      const chapter = STORY[index];
      stop.hidden = !chapter;
      if (chapter) {
        stop.setAttribute(
          'aria-label',
          `Go to ${chapter.location}`
        );
        stop.querySelector('span').textContent =
          String(index + 1).padStart(2, '0');
        const season = getChapterSeason(chapter);
        stop.dataset.season = season || '';
        stop.style.setProperty(
          '--stop-season-color',
          SEASON_COLORS[season] || '#171a15'
        );
      }
    }
  );
}


const scrollHint =
  document.querySelector(
    '#story-scroll-hint'
  );


const backToAtlasButton =
  document.querySelector(
    '#back-to-atlas'
  );


const storyPanelInner =
  storyPanel.querySelector(
    '.story-panel-inner'
  );


dialogueToggle.addEventListener(
  'click',
  () => {
    const expanded =
      !dialogueExpandedElement.hidden;
    dialogueExpandedElement.hidden = expanded;
    dialogueToggle.textContent = expanded
      ? 'Read conversation'
      : 'Close conversation';
  }
);


// ============================================================
// STORY PANEL UPDATE
// ============================================================

let storyRenderToken = 0;
function updateStoryPanel() {
  const renderToken = ++storyRenderToken;

  const chapter =
    STORY[
      currentStoryIndex
    ];


  storyPanel.classList.add(
    'changing'
  );


  setTimeout(
    () => {
      if (renderToken !== storyRenderToken) return;

      eyebrowElement.textContent =
        chapter.eyebrow || '';


      titleElement.textContent =
        chapter.title || '';


      locationElement.textContent =
        chapter.location || '';


      const dialogue =
        activeDialogues[chapter.id];

      dialogueElement.hidden = !dialogue;
      dialogueExpandedElement.hidden = true;
      dialogueToggle.textContent = 'Read conversation';

      if (dialogue) {
        dialogueQuoteElement.textContent =
          `“${dialogue.quote}”`;
        dialogueAttributionElement.textContent =
          `${dialogue.speaker} · ${dialogue.role}`;
        dialogueExpandedElement.textContent =
          dialogue.conversation.join('\n\n');
      }
      else {
        dialogueQuoteElement.textContent = '';
        dialogueAttributionElement.textContent = '';
        dialogueExpandedElement.textContent = '';
      }


      textElement.textContent =
        chapter.text || '';


      detailElement.textContent =
        chapter.detail || '';


      updateSeasonIndicator();
      updateElevationMeter(chapter);
      updateExhibitionRail();


      // ======================================================
      // IMAGES
      // ======================================================

      mediaElement.innerHTML =
        '';
      const chapterImages = HIMACHAL_LOCATIONS[chapter.id]?.images || [];


      if (
        chapter.image
      ) {

        const image =
          document.createElement(
            'img'
          );


        image.src = chapterImages[0]?.src || imageDerivative(chapter.image, 'display');


        image.alt =
          chapter.location;


        image.className =
          'story-image';


        mediaElement.appendChild(
          image
        );

      }


      if (
        chapter.secondImage
      ) {

        const image =
          document.createElement(
            'img'
          );


        image.src = chapterImages[1]?.src || imageDerivative(chapter.secondImage, 'display');


        image.alt =
          chapter.location;


        image.className =
          'story-image story-image-secondary';


        mediaElement.appendChild(
          image
        );

      }


      bindStoryImages(
        chapter
      );

      // ======================================================
      // PROGRESS
      // ======================================================

      const progress =
        (
          currentStoryIndex
          /
          (
            STORY.length - 1
          )
        )
        *
        100;


      progressFill.style.width =
        `${progress}%`;


      progressStops.forEach(
        (stop, index) => {
          const isCurrent =
            index === currentStoryIndex;

          stop.classList.toggle(
            'active',
            isCurrent
          );

          stop.classList.toggle(
            'visited',
            index <= currentStoryIndex
          );

          stop.setAttribute(
            'aria-selected',
            String(isCurrent)
          );

          if (isCurrent) {
            stop.setAttribute(
              'aria-current',
              'step'
            );
          }
          else {
            stop.removeAttribute(
              'aria-current'
            );
          }

        }
      );


      // ======================================================
      // LEGEND
      // ======================================================

      // Legend visibility is user-controlled and remains closed by default.


      // ======================================================
      // HINT
      // ======================================================

      if (
        currentStoryIndex ===
        STORY.length - 1
      ) {

        scrollHint.textContent =
          'The complete summer route';

      }

      else {

        scrollHint.textContent =
          'Scroll to continue';

      }


      storyPanel.classList.remove(
        'changing'
      );

    },
    170
  );

}


progressStops.forEach(
  (stop) => {
    stop.addEventListener(
      'click',
      () => {
        goToChapter(
          Number(
            stop.dataset.storyIndex
          )
        );
      }
    );
  }
);


// ============================================================
// ROUTE PROGRESS
// ============================================================

function getSeasonRouteColor(
  season = 'summer'
) {
  return SEASON_COLORS[season]
    || SEASON_COLORS.summer;
}

function lineProgressGradient(stops) {
  const ordered = [];
  stops.forEach(([input, color]) => {
    const value = Math.max(0, Math.min(1, input));
    const previous = ordered[ordered.length - 1];
    if (previous && previous[0] === value) previous[1] = color;
    else ordered.push([value, color]);
  });
  return ['interpolate', ['linear'], ['line-progress'], ...ordered.flat()];
}

const SUMMER_ROUTE_COLOR = '#f18700';
const WINTER_ROUTE_COLOR = '#55aadd';

function getJalsuRouteProgress() {
  const jalsu = STORY.find((chapter) => chapter.id === 'jalsu-pass');
  return jalsu ? getStoryRouteProgress(jalsu) : 0.5;
}

function getDeolRouteProgress() {
  const homeBelt = STORY.find((chapter) => chapter.id === 'home-village-belt');
  return homeBelt ? getRouteProgressForCoordinate(homeBelt.routeStop) : 0.56;
}

function fullRouteOverviewGradient() {
  const deol = getDeolRouteProgress();
  const blend = 0.035;
  return lineProgressGradient([
    [0, WINTER_ROUTE_COLOR],
    [Math.max(0, deol - blend), WINTER_ROUTE_COLOR],
    [Math.min(1, deol + blend), SUMMER_ROUTE_COLOR],
    [1, SUMMER_ROUTE_COLOR]
  ]);
}

function routeColorAtProgress(progress) {
  const transition = getJalsuRouteProgress();
  return progress <= transition ? WINTER_ROUTE_COLOR : SUMMER_ROUTE_COLOR;
}

function revealedRouteGradient(start, end, season = 'summer', winterOnly = false) {
  const from = Math.max(0, Math.min(1, start));
  const to = Math.max(from, Math.min(1, end));
  if (winterOnly) {
    const revealEdge = Math.max(0, from - 0.001);
    return lineProgressGradient([
      [0, 'rgba(91, 76, 56, 0)'],
      [revealEdge, 'rgba(91, 76, 56, 0)'],
      [from, WINTER_ROUTE_COLOR],
      [to, WINTER_ROUTE_COLOR],
      [1, WINTER_ROUTE_COLOR]
    ]);
  }
  if (season === 'summer') {
    const stops = [
      [0, 'rgba(91, 76, 56, 0)'],
      [from, 'rgba(91, 76, 56, 0)'],
      [to, SUMMER_ROUTE_COLOR]
    ];
    if (to < 0.999) {
      stops.push([Math.min(1, to + 0.001), 'rgba(91, 76, 56, 0)'], [1, 'rgba(91, 76, 56, 0)']);
    } else {
      stops.push([1, SUMMER_ROUTE_COLOR]);
    }
    return lineProgressGradient(stops);
  }

  const transition = getJalsuRouteProgress();
  const blend = 0.035;
  const winterStart = Math.min(transition, to);
  const revealEdge = Math.max(0, from - 0.001);
  const stops = [
    [0, 'rgba(91, 76, 56, 0)'],
    [revealEdge, 'rgba(91, 76, 56, 0)'],
    [from, routeColorAtProgress(from)]
  ];
  if (from < transition) {
    stops.push(
      [winterStart, WINTER_ROUTE_COLOR],
      [Math.min(to, transition + blend), SUMMER_ROUTE_COLOR]
    );
  } else {
    stops.push([from, SUMMER_ROUTE_COLOR]);
  }
  stops.push([to, SUMMER_ROUTE_COLOR], [1, SUMMER_ROUTE_COLOR]);
  return lineProgressGradient(stops);
}

function setMiniMapProgress(progress, season = 'summer') {
  if (!miniMapReady || !miniMap) return;
  if (showBothMiniRoutes) {
    ['mini-summer-travel', 'mini-winter-travel'].forEach((layerId) => {
      if (miniMap.getLayer(layerId)) {
        const color = layerId.includes('summer') ? '#f18700' : '#55aadd';
        miniMap.setPaintProperty(layerId, 'line-opacity', 1);
        miniMap.setPaintProperty(layerId, 'line-gradient', ['interpolate', ['linear'], ['line-progress'], 0, color, 1, color]);
      }
    });
    return;
  }
  const currentCoordinate = getRouteCoordinate(progress);
  const activeSeason = season === 'summer' ? 'summer' : 'winter';
  const routeProgress = progressOnMiniRoute(currentCoordinate, miniRouteMetrics[activeSeason]);
  const rawProgress = Math.max(0, Math.min(1, Number.isFinite(routeProgress) ? routeProgress : Number(progress) || 0));
  const activeLayer = activeSeason === 'winter' ? 'mini-winter-travel' : 'mini-summer-travel';
  const inactiveLayer = activeSeason === 'winter' ? 'mini-summer-travel' : 'mini-winter-travel';
  const color = getSeasonRouteColor(activeSeason);
  const p = suppressMiniMapFullHighlight ? Math.min(rawProgress, 0.985) : rawProgress;
  if (p <= 0) {
    if (miniMap.getLayer(activeLayer)) miniMap.setPaintProperty(activeLayer, 'line-opacity', 0);
    return;
  }
  if (miniMap.getLayer(activeLayer)) miniMap.setPaintProperty(activeLayer, 'line-opacity', 1);
  const gradient = p >= 0.999
    ? lineProgressGradient([[0, color], [1, color]])
    : p <= 0.002
      ? lineProgressGradient([[0, color], [p, color], [Math.min(1, p + 0.002), 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0)']])
      : lineProgressGradient([[0, 'rgba(0,0,0,0)'], [p - 0.002, 'rgba(0,0,0,0)'], [p, color], [Math.min(1, p + 0.002), 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0)']]);
  if (miniMap.getLayer(activeLayer)) miniMap.setPaintProperty(activeLayer, 'line-gradient', gradient);
  if (miniMap.getLayer(inactiveLayer)) miniMap.setPaintProperty(inactiveLayer, 'line-gradient', lineProgressGradient([[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0)']]));
}

function setRouteProgressPaint(
  progress,
  season = 'summer'
) {

  setMiniMapProgress(progress, season);

  const visibleProgress = fullRouteOverviewActive
    ? 1
    : Math.max(routeStartProgress, progress);

  if (
    visibleProgress <= routeStartProgress
  ) {
    map.setPaintProperty(
      'migration-route',
      'line-gradient',
      [
        'interpolate',
        ['linear'],
        ['line-progress'],
        0,
        'rgba(91, 76, 56, 0)',
        1,
        'rgba(91, 76, 56, 0)'
      ]
    );

    if (map.getLayer('migration-route-highlight')) {
      map.setPaintProperty(
        'migration-route-highlight',
        'line-gradient',
        [
          'interpolate',
          ['linear'],
          ['line-progress'],
          0,
          'rgba(91, 76, 56, 0)',
          1,
          'rgba(91, 76, 56, 0)'
        ]
      );
    }

    return;
  }

  const edge = Math.min(
    0.999,
    visibleProgress + 0.001
  );

  const gradient = fullRouteOverviewActive
    ? summerOverviewRouteActive
      ? lineProgressGradient([[0, SUMMER_ROUTE_COLOR], [1, SUMMER_ROUTE_COLOR]])
      : fullRouteOverviewGradient()
    : revealedRouteGradient(routeStartProgress, visibleProgress, 'summer');

  map.setPaintProperty(
    'migration-route',
    'line-gradient',
    gradient
  );

  if (
    map.getLayer(
      'migration-route-highlight'
    )
  ) {

    map.setPaintProperty(
      'migration-route-highlight',
      'line-gradient',
      gradient
    );

  }


  if (
    route3dLayer
  ) {
    route3dLayer.setProgress(
      progress
    );
  }

}

function setAutumnRouteProgressPaint(
  progress,
  season = 'transit'
) {

  if (!map.getLayer('migration-route')) {
    return;
  }

  if (!Number.isFinite(progress)) {
    return;
  }

  const p = Math.max(0, Math.min(1, progress));
  setMiniMapProgress(p, season);

  // Keep the gradient stops strictly increasing.
  const gradient = revealedRouteGradient(p, 1, 'winter', autumnRouteWinterOnly);

  map.setPaintProperty(
    'migration-route',
    'line-gradient',
    gradient
  );

  if (map.getLayer('migration-route-highlight')) {

    map.setPaintProperty(
      'migration-route-highlight',
      'line-gradient',
      gradient
    );

  }
}

function updateRouteProgress(
  progress,
  options = {}
) {

  if (
    !map.getLayer(
      'migration-route'
    )
  ) {

    return;

  }


  const p =
    Math.max(
      0,
      Math.min(
        1,
        progress
      )
    );

  if (
    flockAnimationFrame
  ) {

    cancelAnimationFrame(flockAnimationFrame);
    flockAnimationFrame = null;

  }

  const startProgress = journeyProgress;
  const isAutumnReturn =
  options.migrationPhase === 'autumn-return'
  && options.summerOverview !== true;
  flockTravelDirection = isAutumnReturn ? -1 : 1;
  const season =
    options.season || 'summer';
  const animateFlock = options.animateFlock !== false;
  suppressMiniMapFullHighlight = options.suppressFullRouteHighlight === true;
  showBothMiniRoutes = options.showBothRoutes === true;
  fullRouteOverviewActive = options.fullRouteOverview === true;
  summerOverviewRouteActive = options.summerOverview === true;
  autumnRouteWinterOnly = options.winterRouteOnly === true;

  if (!animateFlock) updateFlockPosition(p);

  if (
    options.animate !== false
    && Math.abs(p - startProgress) > 0.01
  ) {

    const startedAt = performance.now();
    const baseDuration = options.duration
      || Math.abs(p - startProgress) * 2600;
    const duration = Math.max(1, baseDuration);

      const animateFlockFrame = (now) => {
      const elapsed = Math.min(1, (now - startedAt) / duration);
      const eased = elapsed * elapsed * elapsed
        * (elapsed * (elapsed * 6 - 15) + 10);
      const value = startProgress + (p - startProgress) * eased;

      if (isAutumnReturn) {
  setAutumnRouteProgressPaint(value, season);
} else {
  setRouteProgressPaint(value, season);
}

journeyProgress = value;
if (animateFlock) updateFlockPosition(value);

      if (elapsed < 1) {
        flockAnimationFrame = requestAnimationFrame(animateFlockFrame);
      }
      else {
        flockAnimationFrame = null;
      }
    };

    flockAnimationFrame = requestAnimationFrame(animateFlockFrame);
    return;

  }


  if (
    isAutumnReturn
  ) {
    setAutumnRouteProgressPaint(
      p,
      season
    );
    journeyProgress = p;
    updateFlockPosition(p);
    return;
  }


  setRouteProgressPaint(
    p,
    season
  );

  journeyProgress = p;
  updateFlockPosition(p);

  if (
    route3dLayer
  ) {
    route3dLayer.setProgress(
      p
    );
  }

}


function getRouteCoordinate(
  progress
) {

  if (
    routeCoordinates.length < 2
    || routeLength === 0
  ) {

    return null;

  }

  const targetDistance = Math.max(
    0,
    Math.min(1, progress)
  ) * routeLength;

  let segment = 1;

  while (
    segment < routeDistances.length - 1
    && routeDistances[segment] < targetDistance
  ) {

    segment += 1;

  }

  const previousDistance = routeDistances[segment - 1];
  const segmentDistance = routeDistances[segment] - previousDistance;
  const ratio = segmentDistance === 0
    ? 0
    : (targetDistance - previousDistance) / segmentDistance;
  const previous = routeCoordinates[segment - 1];
  const current = routeCoordinates[segment];

  return [
    previous[0] + (current[0] - previous[0]) * ratio,
    previous[1] + (current[1] - previous[1]) * ratio
  ];

}


function getRouteProgressForCoordinate(
  coordinate,
  minProgress = 0,
  maxProgress = 1
) {

  if (
    routeCoordinates.length < 2
    || routeLength === 0
    || !coordinate
  ) {

    return null;

  }

  let closestDistance = Infinity;
  let closestProgress = 0;

  for (
    let index = 1;
    index < routeCoordinates.length;
    index += 1
  ) {

    const segmentStartProgress =
  routeDistances[index - 1] / routeLength;

const segmentEndProgress =
  routeDistances[index] / routeLength;

if (
  segmentEndProgress < minProgress ||
  segmentStartProgress > maxProgress
) {
  continue;
}

    const start = routeCoordinates[index - 1];
    const end = routeCoordinates[index];
    const latitudeScale = Math.cos(coordinate[1] * Math.PI / 180);
    const segmentX = (end[0] - start[0]) * latitudeScale;
    const segmentY = end[1] - start[1];
    const pointX = (coordinate[0] - start[0]) * latitudeScale;
    const pointY = coordinate[1] - start[1];
    const segmentLengthSquared = segmentX * segmentX + segmentY * segmentY;
    const ratio = segmentLengthSquared === 0
      ? 0
      : Math.max(
          0,
          Math.min(
            1,
            (pointX * segmentX + pointY * segmentY) / segmentLengthSquared
          )
        );
    const distanceX = pointX - segmentX * ratio;
    const distanceY = pointY - segmentY * ratio;
    const distance = distanceX * distanceX + distanceY * distanceY;

    if (
      distance < closestDistance
    ) {

      closestDistance = distance;
      closestProgress = (
        routeDistances[index - 1]
        + (routeDistances[index] - routeDistances[index - 1]) * ratio
      ) / routeLength;

    }

  }

  return closestProgress;

}


function inspectRouteProgress(coordinate) {

  if (!Array.isArray(coordinate) || coordinate.length !== 2) {
    console.warn('Invalid coordinate:', coordinate);
    return;
  }

  const matches = [];

  for (let i = 0; i < routeCoordinates.length; i++) {

    const point = routeCoordinates[i];

    const distance = Math.hypot(
      (point[0] - coordinate[0]) *
        Math.cos(coordinate[1] * Math.PI / 180),
      point[1] - coordinate[1]
    );

    matches.push({
      index: i,
      progress: routeDistances[i] / routeLength,
      distance
    });
  }

  matches.sort((a, b) => a.distance - b.distance);

  console.table(matches.slice(0, 15));
}


function getStoryRouteProgress(chapter) {

  // Summer overview uses exactly the same position as Darcha.
  if (chapter.id === 'full-route') {
    const ispur = STORY.find(
      item => item.id === 'ispur'
    );

    if (ispur) {
      return getStoryRouteProgress(ispur);
    }

    return null;
  }

  const coordinate = chapter.routeStop;

  const hasValidCoordinate =
    Array.isArray(coordinate) &&
    coordinate.length === 2 &&
    coordinate.every(Number.isFinite);

  const calculatedProgress = hasValidCoordinate
    ? getRouteProgressForCoordinate(
        coordinate,
        chapter.routeProgressMin ?? 0,
        chapter.routeProgressMax ?? 1
      )
    : null;

  if (Number.isFinite(calculatedProgress)) {
    return Math.max(0, Math.min(1, calculatedProgress));
  }

  if (Number.isFinite(chapter.routeProgress)) {
    return Math.max(0, Math.min(1, chapter.routeProgress));
  }

  console.warn(
    'No valid route progress for chapter:',
    chapter.id
  );

  return null;
}
window.inspectRouteProgress = inspectRouteProgress;


function updateFlockPosition(
  progress
) {

  if (!flockMarker && !miniPositionMarker) {
    return;
  }

  const markerMinimum = fullRouteOverviewActive
    ? 0
    : flockTravelDirection < 0 ? 0 : routeStartProgress;
  const ispurEndPoint = STORY[currentStoryIndex]?.id === 'ispur';
  const markerProgress = Math.max(
    markerMinimum,
    Math.min(
      1,
      progress + (ispurEndPoint ? 0 : flockTravelDirection * 0.00035)
    )
  );

  const coordinate =
    getRouteCoordinate(
      markerProgress
    );

  if (
    coordinate
  ) {

    if (flockMarker) {
      flockMarker.setOffset([0, 0]);
      flockMarker.setLngLat(coordinate);
    }
    if (miniMapReady && miniPositionMarker) miniPositionMarker.setLngLat(coordinate);

  }

}

function prepareRouteCoordinates(
  routeGeoJSON
) {

  const lines = [];

  routeGeoJSON.features.forEach(
    (feature) => {

      if (
        feature.geometry.type === 'LineString'
      ) {

        lines.push(feature.geometry.coordinates);

      }

      if (
        feature.geometry.type === 'MultiLineString'
      ) {

        lines.push(...feature.geometry.coordinates);

      }

    }
  );

  routeCoordinates = lines
    .sort((a, b) => b.length - a.length)[0]
    || [];

  routeDistances = [0];
  routeLength = 0;

  for (
    let index = 1;
    index < routeCoordinates.length;
    index += 1
  ) {

    const previous = routeCoordinates[index - 1];
    const current = routeCoordinates[index];
    const longitudeDistance = (current[0] - previous[0]) * Math.cos(
      ((current[1] + previous[1]) / 2) * Math.PI / 180
    );
    const latitudeDistance = current[1] - previous[1];

    routeLength += Math.sqrt(
      longitudeDistance * longitudeDistance
      + latitudeDistance * latitudeDistance
    );

    routeDistances.push(routeLength);

  }

  routeStartProgress =
    getRouteProgressForCoordinate(
      [76.5326151804133, 32.4444683599394]
    ) || 0;

}


// ============================================================
// RAISED 3D ROUTE
// ============================================================

function createRaisedRouteLayer() {

  const getRoutePoints = () => routeCoordinates.map(
    (coordinate, index) => {
      const elevation = map.queryTerrainElevation(
        coordinate,
        {
          exaggerated: true
        }
      ) || 0;

      const mercator =
        maplibregl.MercatorCoordinate.fromLngLat(
          coordinate,
          elevation + 28
        );

      const previous =
        routeCoordinates[Math.max(0, index - 1)];

      const next =
        routeCoordinates[Math.min(
          routeCoordinates.length - 1,
          index + 1
        )];

      const previousMercator =
        maplibregl.MercatorCoordinate.fromLngLat(
          previous,
          0
        );

      const nextMercator =
        maplibregl.MercatorCoordinate.fromLngLat(
          next,
          0
        );

      const tangentX =
        nextMercator.x - previousMercator.x;

      const tangentY =
        nextMercator.y - previousMercator.y;

      const tangentLength = Math.sqrt(
        tangentX * tangentX
        + tangentY * tangentY
      ) || 1;

      return {
        x: mercator.x,
        y: mercator.y,
        z: mercator.z,
        normalX: -tangentY / tangentLength,
        normalY: tangentX / tangentLength,
        meterScale:
          mercator.meterInMercatorCoordinateUnits(),
        progress:
          routeLength === 0
            ? 0
            : routeDistances[index] / routeLength
      };
    }
  );
  console.log('=== DARCHA ROUTE PROGRESS ===');

inspectRouteProgress([
  77.19755939568283,
  32.67493238488826
]);

console.log('=== HADSAR ROUTE PROGRESS ===');

inspectRouteProgress([
    76.61126,
    32.45489

]);


  let routePoints =
    getRoutePoints();


  const tubeData = [
    {
      radius: 11,
      color: [0.08, 0.055, 0.025],
      alpha: 0.28
    },
    {
      radius: 7,
      color: [0.23, 0.12, 0.035],
      alpha: 0.92
    },
    {
      radius: 3.5,
      color: [0.93, 0.57, 0.16],
      alpha: 1
    }
  ];


  const buildTube = (
    radius
  ) => {
    const vertices = [];
    const ringSegments = 8;

    const rings = routePoints.map(
      (point, index) => {
        const previous = routePoints[
          Math.max(0, index - 1)
        ];

        const next = routePoints[
          Math.min(
            routePoints.length - 1,
            index + 1
          )
        ];

        let tangentX = next.x - previous.x;
        let tangentY = next.y - previous.y;
        let tangentZ = next.z - previous.z;

        const tangentLength = Math.sqrt(
          tangentX * tangentX
          + tangentY * tangentY
          + tangentZ * tangentZ
        ) || 1;

        tangentX /= tangentLength;
        tangentY /= tangentLength;
        tangentZ /= tangentLength;

        let sideX = tangentY;
        let sideY = -tangentX;
        let sideZ = 0;

        const sideLength = Math.sqrt(
          sideX * sideX
          + sideY * sideY
        ) || 1;

        sideX /= sideLength;
        sideY /= sideLength;

        const normalX =
          sideY * tangentZ - sideZ * tangentY;
        const normalY =
          sideZ * tangentX - sideX * tangentZ;
        const normalZ =
          sideX * tangentY - sideY * tangentX;

        return Array.from(
          {
            length: ringSegments
          },
          (_, segment) => {
            const angle =
              segment / ringSegments * Math.PI * 2;
            const radialX =
              sideX * Math.cos(angle)
              + normalX * Math.sin(angle);
            const radialY =
              sideY * Math.cos(angle)
              + normalY * Math.sin(angle);
            const radialZ =
              sideZ * Math.cos(angle)
              + normalZ * Math.sin(angle);
            const offset =
              radius * point.meterScale;

            return {
              x: point.x + radialX * offset,
              y: point.y + radialY * offset,
              z: point.z + radialZ * offset,
              normalX: radialX,
              normalY: radialY,
              normalZ: radialZ,
              progress: point.progress
            };
          }
        );
      }
    );

    for (
      let index = 1;
      index < rings.length;
      index += 1
    ) {
      const previousRing = rings[index - 1];
      const currentRing = rings[index];

      for (
        let segment = 0;
        segment < ringSegments;
        segment += 1
      ) {
        const nextSegment =
          (segment + 1) % ringSegments;
        const corners = [
          previousRing[segment],
          currentRing[segment],
          currentRing[nextSegment],
          previousRing[nextSegment]
        ];

        [
          corners[0],
          corners[1],
          corners[2],
          corners[0],
          corners[2],
          corners[3]
        ].forEach(
          (vertex) => {
            vertices.push(
              vertex.x,
              vertex.y,
              vertex.z,
              vertex.normalX,
              vertex.normalY,
              vertex.normalZ,
              vertex.progress
            );
          }
        );
      }
    }

    return new Float32Array(
      vertices
    );
  };


  const layer = {
    id: 'gaddi-route-3d',

    type: 'custom',

    renderingMode: '3d',

    onAdd(mapInstance, gl) {
      this.map = mapInstance;
      this.gl = gl;

      const vertexShader = gl.createShader(
        gl.VERTEX_SHADER
      );

      gl.shaderSource(
        vertexShader,
        `
          attribute vec3 a_position;
          attribute vec3 a_normal;
          attribute float a_progress;
          uniform mat4 u_matrix;
          varying float v_progress;
          varying vec3 v_normal;

          void main() {
            gl_Position = u_matrix * vec4(a_position, 1.0);
            v_progress = a_progress;
            v_normal = a_normal;
          }
        `
      );

      gl.compileShader(
        vertexShader
      );

      const fragmentShader = gl.createShader(
        gl.FRAGMENT_SHADER
      );

      gl.shaderSource(
        fragmentShader,
        `
          precision highp float;

          uniform float u_progress;
          uniform vec3 u_color;
          uniform float u_alpha;

          varying float v_progress;
          varying vec3 v_normal;

          void main() {
            if (v_progress > u_progress) {
              discard;
            }

            float head = 1.0 - smoothstep(
              0.0,
              0.045,
              abs(v_progress - u_progress)
            );

            vec3 color = mix(
              u_color,
              vec3(1.0, 0.82, 0.42),
              head * 0.58
            );

            vec3 lightDirection = normalize(
              vec3(-0.45, -0.55, 0.9)
            );

            float lighting = 0.38 + 0.62 * max(
              dot(
                normalize(v_normal),
                lightDirection
              ),
              0.0
            );

            gl_FragColor = vec4(
              color * lighting,
              u_alpha + head * 0.16
            );
          }
        `
      );

      gl.compileShader(
        fragmentShader
      );

      this.program = gl.createProgram();

      gl.attachShader(
        this.program,
        vertexShader
      );

      gl.attachShader(
        this.program,
        fragmentShader
      );

      gl.linkProgram(
        this.program
      );

      this.positionLocation =
        gl.getAttribLocation(
          this.program,
          'a_position'
        );

      this.normalLocation =
        gl.getAttribLocation(
          this.program,
          'a_normal'
        );

      this.progressLocation =
        gl.getAttribLocation(
          this.program,
          'a_progress'
        );

      this.matrixLocation =
        gl.getUniformLocation(
          this.program,
          'u_matrix'
        );

      this.routeProgressLocation =
        gl.getUniformLocation(
          this.program,
          'u_progress'
        );

      this.colorLocation =
        gl.getUniformLocation(
          this.program,
          'u_color'
        );

      this.alphaLocation =
        gl.getUniformLocation(
          this.program,
          'u_alpha'
        );

      this.buffers = tubeData.map(
        (tube) => {
          const buffer = gl.createBuffer();
          const data = buildTube(
            tube.radius
          );

          gl.bindBuffer(
            gl.ARRAY_BUFFER,
            buffer
          );

          gl.bufferData(
            gl.ARRAY_BUFFER,
            data,
            gl.STATIC_DRAW
          );

          return {
            ...tube,
            buffer,
            vertexCount: data.length / 7
          };
        }
      );

      gl.bindBuffer(
        gl.ARRAY_BUFFER,
        null
      );
    },

    setProgress(progress) {
      this.progress = progress;
      map.triggerRepaint();
    },

    setVisible(visible) {
      this.visible = visible;
      map.triggerRepaint();
    },

    refreshTerrain() {
      routePoints =
        getRoutePoints();

      if (
        !this.buffers
      ) {
        return;
      }

      this.buffers.forEach(
        (tube) => {
          const data = buildTube(
            tube.radius
          );

          this.gl.bindBuffer(
            this.gl.ARRAY_BUFFER,
            tube.buffer
          );

          this.gl.bufferData(
            this.gl.ARRAY_BUFFER,
            data,
            this.gl.STATIC_DRAW
          );
        }
      );

      this.gl.bindBuffer(
        this.gl.ARRAY_BUFFER,
        null
      );

      map.triggerRepaint();
    },

    progress: 0,

    visible: false,

    render(gl, args) {
      if (
        !this.visible
        || !this.program
        || !routePoints.length
      ) {
        return;
      }

      const hadDepthTest =
        gl.isEnabled(
          gl.DEPTH_TEST
        );

      const hadCullFace =
        gl.isEnabled(
          gl.CULL_FACE
        );

      const hadBlend =
        gl.isEnabled(
          gl.BLEND
        );

      const hadDepthWrite =
        gl.getParameter(
          gl.DEPTH_WRITEMASK
        );

      const matrix =
        args.defaultProjectionData?.mainMatrix
        || args.mainMatrix
        || args.matrix;

      gl.useProgram(
        this.program
      );

      gl.uniformMatrix4fv(
        this.matrixLocation,
        false,
        matrix
      );

      gl.uniform1f(
        this.routeProgressLocation,
        this.progress
      );

      gl.enable(
        gl.BLEND
      );

      gl.blendFunc(
        gl.SRC_ALPHA,
        gl.ONE_MINUS_SRC_ALPHA
      );

      gl.disable(
        gl.CULL_FACE
      );

      gl.depthMask(
        false
      );

      this.buffers.forEach(
        (tube) => {
          gl.bindBuffer(
            gl.ARRAY_BUFFER,
            tube.buffer
          );

          gl.enableVertexAttribArray(
            this.positionLocation
          );

          gl.vertexAttribPointer(
            this.positionLocation,
            3,
            gl.FLOAT,
            false,
            28,
            0
          );

          gl.enableVertexAttribArray(
            this.normalLocation
          );

          gl.vertexAttribPointer(
            this.normalLocation,
            3,
            gl.FLOAT,
            false,
            28,
            12
          );

          gl.enableVertexAttribArray(
            this.progressLocation
          );

          gl.vertexAttribPointer(
            this.progressLocation,
            1,
            gl.FLOAT,
            false,
            28,
            24
          );

          gl.uniform3fv(
            this.colorLocation,
            tube.color
          );

          gl.uniform1f(
            this.alphaLocation,
            tube.alpha
          );

          gl.drawArrays(
            gl.TRIANGLES,
            0,
            tube.vertexCount
          );
        }
      );

      gl.bindBuffer(
        gl.ARRAY_BUFFER,
        null
      );

      gl.depthMask(
        hadDepthWrite
      );

      if (
        hadDepthTest
      ) {
        gl.enable(
          gl.DEPTH_TEST
        );
      }

      if (
        hadCullFace
      ) {
        gl.enable(
          gl.CULL_FACE
        );
      }

      if (
        hadBlend
      ) {
        gl.enable(
          gl.BLEND
        );
      }
      else {
        gl.disable(
          gl.BLEND
        );
      }
    }
  };


  return layer;

}


// ============================================================
// MAP LAYER VISIBILITY
// ============================================================

function updateMapVisibility() {

  // Route begins at Bharmour.
  //
  // STORY:
  // 0 Himachal
  // 1 Bharmour
  // 2 Kugti
  // ...

  const openingMapTransition = document.body.classList.contains('landing-active')
    || document.body.classList.contains('initial-journey-flyin');
  const showRoute =
    !openingMapTransition
    && !atlasMode
    &&
    activeStoryId === 'himachal'
    &&
    (currentStoryIndex >= 1 || STORY[currentStoryIndex]?.showFullRoute === true);

  const showHimachalBoundary =
    !openingMapTransition
    && (atlasMode || activeStoryId === 'himachal');
  const showGadderanBoundary =
    !openingMapTransition
    && !atlasMode
    && activeStoryId === 'himachal'
    && landscapeIntroductionActive;
  const showDistrictBoundaries = !openingMapTransition && atlasMode;

  const showKugtiContext =
    !openingMapTransition
    && !atlasMode
    && activeStoryId === 'himachal'
    &&
    STORY[
      currentStoryIndex
    ].showKugtiContext === true;

  const showTandiRiver = false;

  const visibility =
    showRoute
      ? 'visible'
      : 'none';

  if (
    !gadderanMapFadeStarted
    && showRoute
    && STORY[currentStoryIndex]?.showFullRoute === true
    && map.getLayer('migration-route')
    && map.getLayer('route-labels')
  ) {
    ['migration-route', 'migration-route-highlight'].forEach((layerId) => {
      if (map.getLayer(layerId)) map.setPaintProperty(layerId, 'line-opacity', 0);
    });
    ['route-labels', 'route-points'].forEach((layerId) => {
      if (map.getLayer(layerId)) map.setPaintProperty(layerId, 'text-opacity', 0);
    });
    if (map.getLayer('route-point-circles')) map.setPaintProperty('route-point-circles', 'circle-opacity', 0);
  }

  if (
    showRoute
    && !(STORY[currentStoryIndex]?.showFullRoute === true && !gadderanMapFadeStarted)
  ) {
    ['migration-route', 'migration-route-highlight'].forEach((layerId) => {
      if (map.getLayer(layerId)) map.setPaintProperty(layerId, 'line-opacity', 1);
    });
    ['route-labels', 'route-points'].forEach((layerId) => {
      if (map.getLayer(layerId)) map.setPaintProperty(layerId, 'text-opacity', 1);
    });
  }

  const activeRouteColor = getSeasonRouteColor(
    getChapterSeason(STORY[currentStoryIndex])
  );

  [
    'migration-route-base',
    'migration-route',
    'migration-route-highlight',
    'route-points',
  ].forEach(
    (layerId) => {
      if (map.getLayer(layerId)) {
        map.setPaintProperty(
          layerId,
            layerId === 'route-points'
            ? 'text-color'
            : 'line-color',
          layerId === 'route-points' ? '#ffffff' : activeRouteColor
        );
      }
    }
  );

  if (map.getLayer('himachal-district-boundaries')) {
    map.setLayoutProperty('himachal-district-boundaries', 'visibility', showDistrictBoundaries ? 'visible' : 'none');
  }
  if (map.getLayer('scale-spread-points')) {
    map.setLayoutProperty('scale-spread-points', 'visibility', atlasMode ? 'visible' : 'none');
  }

  const summerOverview = STORY[currentStoryIndex]?.id === 'return-journey';
  const summerPointFilter = ['any',
    ['==', ['get', '2_SEASONs'], 'SUMMER'],
    ['==', ['get', '2_SEASONs'], 'SUMMER_TRANSIT']
  ];
  const excludedRoutePointFilter = ['!', ['in', ['downcase', ['get', 'story_name']], ['literal', ['lagru', 'kalapani']]]];
  const routePointFilter = summerOverview
    ? ['all', summerPointFilter, excludedRoutePointFilter]
    : excludedRoutePointFilter;
  ['route-labels', 'route-points', 'route-point-circles'].forEach((layerId) => {
    if (map.getLayer(layerId)) map.setFilter(layerId, routePointFilter);
  });

  ['route-points', 'route-labels'].forEach((layerId) => {
    if (map.getLayer(layerId)) {
      map.setLayoutProperty(layerId, 'visibility', atlasMode ? 'visible' : visibility);
    }
  });
  if (map.getLayer('route-point-circles')) {
    map.setLayoutProperty('route-point-circles', 'visibility', atlasMode ? 'visible' : visibility);
  }
  ['migration-route', 'migration-route-highlight'].forEach((layerId) => {
    if (map.getLayer(layerId)) map.setLayoutProperty(layerId, 'visibility', visibility);
  });
  ['migration-route-base', 'migration-route-casing', 'ispur-darcha-route', 'ispur-darcha-route-casing'].forEach((layerId) => {
    if (map.getLayer(layerId)) map.setLayoutProperty(layerId, 'visibility', 'none');
  });


  if (
    route3dLayer
  ) {
    route3dLayer.setVisible(
      showRoute
    );
  }

  [
    'himachal-boundary-fill',
    'himachal-boundary-outline'
  ].forEach(
    (layerId) => {
      if (map.getLayer(layerId)) {
        map.setLayoutProperty(
          layerId,
          'visibility',
          showHimachalBoundary ? 'visible' : 'none'
        );
      }
    }
  );

  ['gadderan-boundary-fill', 'gadderan-boundary-outline'].forEach((layerId) => {
    if (map.getLayer(layerId)) {
      if (showGadderanBoundary) {
        const opacity = gadderanBoundaryRevealComplete ? (layerId.endsWith('fill') ? 0.12 : 0.9) : 0;
        map.setPaintProperty(layerId, layerId.endsWith('fill') ? 'fill-opacity' : 'line-opacity', opacity);
      }
      map.setLayoutProperty(layerId, 'visibility', showGadderanBoundary ? 'visible' : 'none');
    }
  });

  if (
    showGadderanBoundary
    && !gadderanBoundaryRevealStarted
    && map.getLayer('gadderan-boundary-fill')
    && map.getLayer('gadderan-boundary-outline')
  ) {
    gadderanBoundaryRevealStarted = true;
    revealGadderanBoundary();
  }


  [

      'route-points',
      'route-point-circles',
      'route-labels',
    'migration-route',
    'migration-route-highlight',
    'kugti-sanctuary-fill',
    'kugti-sanctuary-outline',
    'tandi-river-shadow',
    'tandi-river-water',
    'tandi-river-flow'

  ]

    .forEach(
      (layerId) => {

        if (
          map.getLayer(
            layerId
          )
        ) {

          map.setLayoutProperty(

            layerId,

            'visibility',

            visibility

          );

        }

      }
    );

  if (
    templeMarker
  ) {

    templeMarker.getElement().style.display = 'none';

  }

  ['temple-point', 'temple-label', 'kugti-sanctuary-fill', 'kugti-sanctuary-outline'].forEach((layerId) => {
    if (map.getLayer(layerId)) map.setLayoutProperty(layerId, 'visibility', showKugtiContext ? 'visible' : 'none');
  });


  if (
    sanctuaryLabelMarker
  ) {

    sanctuaryLabelMarker.getElement().style.display = showKugtiContext ? 'block' : 'none';

  }


  [
    'tandi-river-shadow',
    'tandi-river-water',
    'tandi-river-flow'
  ].forEach(
    (layerId) => {

      if (
        map.getLayer(layerId)
      ) {

        map.setPaintProperty(
          layerId,
          'line-opacity',
          showTandiRiver
            ? layerId === 'tandi-river-shadow'
              ? 0.9
              : layerId === 'tandi-river-water'
                ? 0.88
                : 0.9
            : 0
        );

      }

    }
  );


  if (
    flockMarker
  ) {

    flockMarker.getElement().style.display = showRoute && !STORY[currentStoryIndex]?.showFullRoute
      ? 'block'
      : 'none';

  }


  if (
    showRoute
  ) {

      updateRouteProgress(

        STORY[currentStoryIndex]?.showFullRoute
          ? 1
          : getStoryRouteProgress(STORY[currentStoryIndex]),
        {
          migrationPhase:
            STORY[currentStoryIndex]?.migrationPhase,
          season: getChapterSeason(STORY[currentStoryIndex]),
          suppressFullRouteHighlight: ['darcha', 'ispur'].includes(STORY[currentStoryIndex]?.id),
          showBothRoutes: STORY[currentStoryIndex]?.id === 'full-route',
          fullRouteOverview: STORY[currentStoryIndex]?.id === 'full-route'
            || STORY[currentStoryIndex]?.showFullRoute === true
            || STORY[currentStoryIndex]?.id === 'return-journey',
          summerOverview: STORY[currentStoryIndex]?.id === 'return-journey',
          winterRouteOnly: STORY[currentStoryIndex]?.id === 'ispur'
        }

      );

  }

  if (
    !atlasMode
    && showRoute
    && STORY[currentStoryIndex]?.showFullRoute === true
    && !gadderanMapFadeStarted
    && map.getLayer('migration-route')
    && map.getLayer('route-labels')
  ) {
    gadderanMapFadeStarted = true;
    const openingRouteLayers = [
      'route-points',
      'route-point-circles',
      'route-labels',
      'migration-route',
      'migration-route-highlight'
    ];
    openingRouteLayers.forEach((layerId) => {
      if (map.getLayer(layerId)) map.setLayoutProperty(layerId, 'visibility', 'none');
    });
    if (route3dLayer) route3dLayer.setVisible(false);
    requestAnimationFrame(() => {
      if (atlasMode || STORY[currentStoryIndex]?.showFullRoute !== true) return;
      openingRouteLayers.forEach((layerId) => {
        if (map.getLayer(layerId)) map.setLayoutProperty(layerId, 'visibility', 'visible');
      });
      if (route3dLayer) route3dLayer.setVisible(true);
      fadeGadderanMapLayers();
    });
  }

}

function fadeGadderanMapLayers() {
  if (gadderanMapFadeFrame) cancelAnimationFrame(gadderanMapFadeFrame);
  const startedAt = performance.now();
  const duration = 2800;
  const animate = (now) => {
    const progress = Math.min(1, (now - startedAt) / duration);
    const eased = progress * progress * (3 - 2 * progress);
    const labelReveal = (start) => Math.max(0, Math.min(1, (progress - start) / 0.18)) * eased;
    const staggeredLabelOpacity = [
      'match', ['downcase', ['get', 'story_name']],
      'bharmour', labelReveal(0.08),
      'holi', labelReveal(0.3),
      'kugti', labelReveal(0.5),
      'kugti jot', labelReveal(0.5),
      labelReveal(0.72)
    ];
    const staggeredPointOpacity = [
      'match', ['downcase', ['get', 'story_name']],
      'bharmour', labelReveal(0.08),
      'holi', labelReveal(0.3),
      'kugti', labelReveal(0.5),
      'kugti jot', labelReveal(0.5),
      labelReveal(0.72)
    ];
    ['migration-route', 'migration-route-highlight'].forEach((layerId) => {
      if (map.getLayer(layerId)) map.setPaintProperty(layerId, 'line-opacity', eased * (layerId.endsWith('highlight') ? 0.9 : 1));
    });
    if (map.getLayer('route-labels')) map.setPaintProperty('route-labels', 'text-opacity', staggeredLabelOpacity);
    if (map.getLayer('route-points')) map.setPaintProperty('route-points', 'text-opacity', eased);
    if (map.getLayer('route-point-circles')) {
      map.setPaintProperty('route-point-circles', 'circle-opacity', staggeredPointOpacity);
    }
    if (progress < 1) {
      gadderanMapFadeFrame = requestAnimationFrame(animate);
    } else {
      gadderanMapFadeFrame = null;
    }
  };
  gadderanMapFadeFrame = requestAnimationFrame(animate);
}

function fadeGadderanBoundary() {
  if (gadderanBoundaryFrame) cancelAnimationFrame(gadderanBoundaryFrame);
  gadderanBoundaryFrame = null;
  gadderanBoundaryRevealComplete = false;
  const startedAt = performance.now();
  const duration = 1800;
  const animate = (now) => {
    const progress = Math.min(1, (now - startedAt) / duration);
    const eased = 1 - (progress * progress * (3 - 2 * progress));
    if (map.getLayer('gadderan-boundary-fill')) map.setPaintProperty('gadderan-boundary-fill', 'fill-opacity', eased * 0.12);
    if (map.getLayer('gadderan-boundary-outline')) map.setPaintProperty('gadderan-boundary-outline', 'line-opacity', eased * 0.9);
    if (progress < 1) {
      gadderanBoundaryFrame = requestAnimationFrame(animate);
    } else {
      gadderanBoundaryFrame = null;
    }
  };
  gadderanBoundaryFrame = requestAnimationFrame(animate);
}

function revealGadderanBoundary() {
  if (gadderanBoundaryFrame) cancelAnimationFrame(gadderanBoundaryFrame);
  gadderanBoundaryRevealComplete = false;
  const startedAt = performance.now();
  const duration = 2200;
  const animate = (now) => {
    const progress = Math.min(1, (now - startedAt) / duration);
    const eased = progress * progress * (3 - 2 * progress);
    if (map.getLayer('gadderan-boundary-fill')) map.setPaintProperty('gadderan-boundary-fill', 'fill-opacity', eased * 0.12);
    if (map.getLayer('gadderan-boundary-outline')) map.setPaintProperty('gadderan-boundary-outline', 'line-opacity', eased * 0.9);
    if (progress < 1) {
      gadderanBoundaryFrame = requestAnimationFrame(animate);
    } else {
      gadderanBoundaryFrame = null;
      gadderanBoundaryRevealComplete = true;
    }
  };
  gadderanBoundaryFrame = requestAnimationFrame(animate);
}


// ============================================================
// MAP INTERACTION
// ============================================================

function disableMapInteraction() {

  map.dragPan.disable();

  map.dragRotate.disable();

  map.scrollZoom.disable();

  map.touchZoomRotate.disable();

  map.doubleClickZoom.disable();

  map.keyboard.disable();

}


function enableMapInteraction() {

  map.dragPan.enable();

  map.dragRotate.enable();

  map.scrollZoom.enable();

  map.touchZoomRotate.enable();

  map.doubleClickZoom.enable();

  map.keyboard.enable();

}


// ============================================================
// CAMERA PROMISE
// ============================================================

function easeCamera(
  options
)
{

  return new Promise(
    (resolve) => {

      let finished =
        false;


      const finish =
        () => {

          if (
            finished
          ) {

            return;

          }


          finished =
            true;


          map.off(
            'moveend',
            finish
          );


          resolve();

        };


      map.once(
        'moveend',
        finish
      );


      map.easeTo(
        options
      );


      setTimeout(

        finish,

        (options.duration || 0)
        +
        600

      );

    }
  );

}

// ============================================================
// CONTINUOUS CAMERA FLIGHT THROUGH WAYPOINTS
// ============================================================

function flyCameraThroughWaypoints(
  waypoints,
  duration = 9000
) {

  return new Promise((resolve) => {

    if (waypoints.length < 2) {
      resolve();
      return;
    }

    const startedAt = performance.now();




function interpolateCamera(progress) {

  const segments = waypoints.length - 1;
  const position = Math.min(
  Math.max(progress * segments, 0),
  segments
);

const index = Math.min(
  Math.floor(position),
  segments - 1
);

const t = Math.max(
  0,
  Math.min(1, position - index)
);

  const from = waypoints[index];
  const to = waypoints[index + 1];


  const lerp = (a, b, t) => a + (b - a) * t;

  const bearingDifference =
    ((to.bearing - from.bearing + 540) % 360) - 180;

  return {
    center: [
      lerp(from.center[0], to.center[0], t),
      lerp(from.center[1], to.center[1], t)
    ],

    zoom: lerp(from.zoom, to.zoom, t),

    pitch: lerp(from.pitch, to.pitch, t),

    bearing: from.bearing + bearingDifference * t
  };
}


    function animate(now) {

      const elapsed = now - startedAt;

      const rawProgress = Math.min(
        1,
        elapsed / duration
      );

      // Smooth acceleration at the beginning and
      // deceleration at the end of the complete flight.
      const progress = rawProgress;

      const camera = interpolateCamera(progress);

      map.jumpTo(camera);

      if (rawProgress < 1) {
        requestAnimationFrame(animate);
      } else {
        resolve();
      }
    }

    requestAnimationFrame(animate);

  });

}


// ============================================================
// SIMPLE CAMERA
// ============================================================

async function simpleCameraMove(
  destination,
  duration = 2600
) {

  await easeCamera({

    center:
      destination.center,

    zoom:
      destination.zoom,

    pitch:
      destination.pitch,

    bearing:
      destination.bearing,

    duration,

    easing:
      (t) =>
        t * t * t * (t * (t * 6 - 15) + 10)

  });

}


// ============================================================
// MIGRATION TRAVEL CAMERA
// ============================================================

function chapterDistanceKilometres(fromChapter, toChapter) {
  if (!fromChapter?.center || !toChapter?.center) return 0;
  const toRadians = (value) => value * Math.PI / 180;
  const latitudeOne = toRadians(fromChapter.center[1]);
  const latitudeTwo = toRadians(toChapter.center[1]);
  const latitudeDelta = latitudeTwo - latitudeOne;
  const longitudeDelta = toRadians(toChapter.center[0] - fromChapter.center[0]);
  const a = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(latitudeOne) * Math.cos(latitudeTwo) * Math.sin(longitudeDelta / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function adaptiveTravelDuration(fromChapter, toChapter, base = 2600) {
  const distance = chapterDistanceKilometres(fromChapter, toChapter);
  const zoomDelta = Math.abs((toChapter.zoom || 0) - (fromChapter.zoom || 0));
  const pitchDelta = Math.abs((toChapter.pitch || 0) - (fromChapter.pitch || 0));
  return Math.max(2800, Math.min(5600, Math.round(
    base + Math.min(2600, distance * 45) + zoomDelta * 450 + pitchDelta * 18
  )));
}

function getTravelCamera(

  fromIndex,
  toIndex
) {const fromId = STORY[fromIndex]?.id;
const toId = STORY[toIndex]?.id;
  const adaptiveDuration = adaptiveTravelDuration(STORY[fromIndex], STORY[toIndex]);

  // Bharmour → Kugti

  if (
    fromId === 'bharmour'
    &&
    toId === 'kugti'
  ) {

    return {

      zoom:
        12.4,

      pitch:
        57,

      duration1:
        1100,

      duration2:
        1900

    };

  }


  // Kugti → Kartik Swami Temple

  if (
    fromId === 'kugti'
    &&
    toId === 'kartik-swami-temple'
  ) {

    return {

      zoom:
        13.7,

      pitch:
        64,

      duration1:
        1200,

      duration2:
        1800

    };

  }


  // Kartik Swami Temple → Kugti - Jot

  if (
    fromId === 'kartik-swami-temple'
    &&
    toId === 'kugti-jot'
  ) {

    return {

      zoom:
        13.2,

      pitch:
        60,

      duration1:
        1000,

      duration2:
        2200

    };

  }
  // ======================================================
// Kugti Jot → Tandi
// ======================================================

if (
  fromId === 'kugti-jot'
  &&
  toId === 'tandi'
) {

  return {
    zoom: 12.2,
    pitch: 48,
    duration1: 1400,
    duration2: 2400
  };

}


  return {

    zoom:
      12.1,

    pitch:
      52,

    duration1:
      Math.round(adaptiveDuration * 0.42),

    duration2:
      adaptiveDuration - Math.round(adaptiveDuration * 0.42)

  };

}


// ============================================================
// MIGRATION CAMERA
// ============================================================

async function migrationCameraMove(
  fromIndex,
  toIndex
) {

  const destination = STORY[toIndex];
  const travel = getTravelCamera(fromIndex, toIndex);

  // Journey stops use the same straightforward camera treatment. The old
  // multi-waypoint flybys were tied to the previous chapter registry and made
  // the lower-route transitions especially abrupt.
  await easeCamera({
    center: destination.center,
    zoom: destination.zoom,
    pitch: destination.pitch,
    bearing: destination.bearing,
    duration: travel.duration1 + travel.duration2,
    easing: (t) => t * t * t * (t * (t * 6 - 15) + 10)
  });
  return;

  if (
    destination.migrationPhase === 'autumn-return'
  ) {
    const startCenter = map.getCenter().toArray();
    const approachCenter = [
      startCenter[0]
        + (destination.center[0] - startCenter[0]) * 0.55,
      startCenter[1]
        + (destination.center[1] - startCenter[1]) * 0.55
    ];

    await easeCamera({
      center: approachCenter,
      zoom: travel.zoom,
      pitch: travel.pitch,
      bearing: destination.bearing,
      duration: travel.duration1 + 500,
      easing: (t) => t * t * (3 - 2 * t)
    });

    await easeCamera({
      center: destination.center,
      zoom: destination.zoom,
      pitch: destination.pitch,
      bearing: destination.bearing,
      duration: travel.duration2 + 500,
      easing: (t) => t * t * (3 - 2 * t)
    });

    return;
  }

    // ======================================================
  // CINEMATIC MOUNTAIN PASS — KUGTI JOT
  // ======================================================

  if (
    STORY[fromIndex]?.id === 'kartik-swami-temple' &&
    destination.id === 'kugti-jot'
  ) {

    const startCenter = map.getCenter().toArray();

    // Temporary approach viewpoint between the temple
    // and the mountain pass.
    const approachCenter = [
      startCenter[0] +
        (destination.center[0] - startCenter[0]) * 0.55,

      startCenter[1] +
        (destination.center[1] - startCenter[1]) * 0.55
    ];

    // Stage 1 — Pull back and approach the mountains.
    await easeCamera({
      center: approachCenter,
      zoom: 11.8,
      pitch: 55,
      bearing: destination.bearing,
      duration: 2400,
      easing: (t) => t * t * (3 - 2 * t)
    });

    // Stage 2 — Move into the saved pass viewpoint.
    await easeCamera({
      center: destination.center,
      zoom: destination.zoom,
      pitch: destination.pitch,
      bearing: destination.bearing,
      duration: 2800,
      easing: (t) => t * t * (3 - 2 * t)
    });

    return;
  }

// ======================================================
// KUGTI JOT → TANDI — SMOOTH CAMERA TRANSITION
// ======================================================

if (
  STORY[fromIndex]?.id === 'kugti-jot' &&
  destination.id === 'tandi'
) {

  // Stage 1 — Pull back from a different direction
  await easeCamera({
    center: [76.894781, 32.602374],
    zoom: 12.96,
    pitch: 64.5,
    bearing: -108.39,
    duration: 2200,
    easing: t => t * t * (3 - 2 * t)
  });

  // Stage 2 — Move towards Tandi
  await easeCamera({
    center: destination.center,
    zoom: destination.zoom,
    pitch: destination.pitch,
    bearing: destination.bearing,
    duration: 2600,
    easing: t => t * t * (3 - 2 * t)
  });

  return;
}

if (
  STORY[fromIndex]?.id === 'kugti-jot' &&
  destination.id === 'tandi'
) {

  const cameraWaypoints = [

    // Start from the current camera position.
    {
      center: map.getCenter().toArray(),
      zoom: map.getZoom(),
      pitch: map.getPitch(),
      bearing: map.getBearing()
    },

    // Waypoint 1 — Leaving Kugti Jot.
    {
      center: [76.844651, 32.554483],
      zoom: 13.313,
      pitch: 66,
      bearing: -145.06
    },

    // Waypoint 2 — Mountain traverse.
    {
      center: [76.894781, 32.602374],
      zoom: 12.96,
      pitch: 64.5,
      bearing: -108.39
    },

    // Waypoint 3 — Turning towards Tandi.
    {
      center: [76.94738, 32.600003],
      zoom: 12.857,
      pitch: 53.52,
      bearing: 0
    },

    // Waypoint 4 — Above Tandi.
    {
      center: [76.980444, 32.554338],
      zoom: 13.741,
      pitch: 48.02,
      bearing: 43.21
    },

    // Finish at the existing Tandi chapter camera.
    {
      center: destination.center,
      zoom: destination.zoom,
      pitch: destination.pitch,
      bearing: destination.bearing
    }

  ];

  await flyCameraThroughWaypoints(
    cameraWaypoints,
    6500
  );

  return;
}




// This determines the camera transitions for all the routes and route points
  await easeCamera({
    center: destination.center,
    zoom: destination.zoom,
    pitch: destination.pitch,
    bearing: destination.bearing,
    duration: travel.duration1 + travel.duration2,
    easing: (t) =>
      t * t * t * (t * (t * 6 - 15) + 10)
  });

}


// ============================================================
// ENTER STATE STORY
// ============================================================

async function enterStateCaseStudy(caseStudy) {

  if (
    cameraAnimating
    ||
    !storyReady
  ) {

    return;

  }


  cameraAnimating =
    true;

  selectedOverviewState = null;

  const storyConfig =
    STORY_REGISTRY[caseStudy.storyId || caseStudy.id]
    || STORY_REGISTRY.himachal;

  STORY = storyConfig.chapters;
  activeDialogues = storyConfig.dialogues;
  activeStoryId = storyConfig.id;
  activeSeasonCycle =
    storyConfig.seasons || SEASON_CYCLES.himachal;
  activeElevationRange =
    storyConfig.elevationRange || ELEVATION_RANGES.himachal;
  updateProgressStopsForStory();
  prefetchChapterTiles(STORY[1]);


  disableMapInteraction();


  // Keep the illustration over the map while the opening crossfades into the
  // wider Himachal landscape. The map is already positioned underneath it.
  atlasHome.classList.remove('leaving');
  atlasHome.classList.add('landscape-fading');


  document.body.classList.add('initial-journey-flyin');
  document.body.classList.add(
    'case-study-active'
  );
  document.body.classList.remove('landing-active');
  document.body.classList.add('circle-chapter-active');
  const openingTitle = document.querySelector('#journey-identity-title');
  const openingLocation = document.querySelector('#journey-identity-location');
  if (openingTitle) openingTitle.textContent = 'The Circle of Gadderan';
  if (openingLocation) openingLocation.textContent = 'Gadderan, along the Ravi';


  // Hide marker labels during the flight.

  document
    .querySelectorAll(
      '.case-study-marker'
    )
    .forEach(
      (marker) => {

        marker.classList.add(
          'leaving'
        );

      }
    );


  try {

    currentStoryIndex =
      0;
    bharmourIntroShown = false;
    gadderanMapFadeStarted = false;
    gadderanBoundaryRevealStarted = false;
    gadderanBoundaryRevealComplete = false;
    landscapeIntroductionActive = true;
    document.body.classList.add('initial-journey-flyin');
    document.body.classList.add('landscape-introduction');

    setScenePhase('transition', STORY[0].id);
    journeyProgress = routeStartProgress;
    updateFlockPosition(routeStartProgress);


    // India → Himachal.

    await simpleCameraMove(

      STORY[0],

      3000

    );

    // Keep the fly-in free of exhibition chrome; reveal the opening scene
    // only after the camera reaches the Gadderan framing.
    setScenePhase('arrival', STORY[0].id);
    document.body.classList.remove('initial-journey-flyin');


    atlasMode =
      false;


    atlasHome.classList.add('hidden');
    atlasHome.classList.remove('landscape-fading');


    document
      .querySelectorAll(
        '.case-study-marker'
      )
      .forEach(
        (marker) => {

          marker.style.display =
            'none';

        }
      );


    updateMapVisibility();
    updateNarrationControls();
    scheduleLocationReveal(STORY[0]);

  }


  catch (
    error
  ) {

    console.error(
      'Could not enter Himachal case study:',
      error
    );

  }


  finally {

    document.body.classList.remove('initial-journey-flyin');

    cameraAnimating =
      false;


    enableMapInteraction();

  }

}


// ============================================================
// RETURN TO ATLAS
// ============================================================

async function returnToAtlas({ instant = false } = {}) {

  if (
    cameraAnimating
  ) {

    return;

  }


  cameraAnimating =
    true;

  closeGuide();
  hideContinuationPrompt();
  exhibitionMode = 'guided';
  scrollLocked = false;
  pendingCaseStudy = null;
  document.body.classList.remove('exploration-mode', 'landscape-introduction', 'landscape-to-bharmour');

  stopNarration();


  disableMapInteraction();


  legend.classList.remove(
    'visible'
  );


  storyPanel.classList.add(
    'hidden'
  );


  if (instant) {
    atlasMode = true;
    document.body.classList.add('landing-active');
    if (map.loaded()) map.jumpTo(ATLAS_CAMERA);
    updateMapVisibility();
  } else {
    updateMapVisibility();
  }


  try {

    if (instant) {
      if (map.loaded()) map.jumpTo(ATLAS_CAMERA);
    } else {
      await simpleCameraMove(

        ATLAS_CAMERA,

        3000

      );
    }


    atlasMode =
      true;


    document.body.classList.remove(
      'case-study-active'
    );
    document.body.classList.add('landing-active');
    document.body.classList.remove('circle-chapter-active');
    document.body.classList.remove('landscape-introduction');
    landscapeIntroductionActive = false;
    setScenePhase('overview');


    atlasHome.classList.remove(
      'hidden',
      'leaving'
    );
    atlasHome.classList.remove('landscape-fading');
    document.querySelector('#overview-begin')?.classList.remove('begin-journey-started');


    document
      .querySelectorAll(
        '.case-study-marker'
      )
      .forEach(
        (marker) => {

          marker.style.display =
            'flex';


          marker.classList.remove(
            'leaving'
          );

        }
      );


    currentStoryIndex =
      0;
    gadderanMapFadeStarted = false;
    gadderanBoundaryRevealStarted = false;
    gadderanBoundaryRevealComplete = false;
    summerOverviewRouteActive = false;

    STORY = HIMACHAL_STORY;
    activeDialogues = HIMACHAL_DIALOGUES;
    activeStoryId = 'himachal';
    activeSeasonCycle = SEASON_CYCLES.himachal;
    activeElevationRange = ELEVATION_RANGES.himachal;
    journeyProgress = routeStartProgress;
    cancelLocationReveal();
    updateProgressStopsForStory();
    updateSeasonIndicator();
    updateElevationMeter(STORY[0]);

    updateFlockPosition(routeStartProgress);


    updateMapVisibility();

  }


  catch (
    error
  ) {

    console.error(
      'Could not return to atlas:',
      error
    );

  }


  finally {

    document.body.classList.remove('landscape-to-bharmour');

    cameraAnimating =
      false;


    enableMapInteraction();

  }

}


// ============================================================
// BACK BUTTON
// ============================================================

backToAtlasButton.addEventListener(

  'click',

  () => {

    returnToAtlas();

  }

);


// ============================================================
// STORY CHAPTER CHANGE
// ============================================================

async function goToChapter(
  destinationIndex
) {

  if (
    atlasMode
    ||
    !storyReady
    ||
    cameraAnimating
  ) {

    return;

  }


  if (
    destinationIndex < 0
    ||
    destinationIndex >= STORY.length
    ||
    destinationIndex === currentStoryIndex
  ) {

    return;

  }


  const previousIndex =
    currentStoryIndex;


  const destination =
    STORY[
      destinationIndex
    ];
  prefetchTransitionPathTiles(STORY[previousIndex], destination);
  prefetchChapterTiles(destination);
  prefetchChapterTiles(STORY[destinationIndex + 1]);
  closeGuide();
  hideContinuationPrompt();
  if (destinationIndex >= 1) initializeMiniMap();
  const enteringBharmourFromLandscape = landscapeIntroductionActive && destination.id === 'bharmour';

  if (landscapeIntroductionActive) {
    if (enteringBharmourFromLandscape) document.body.classList.add('landscape-to-bharmour');
    fadeGadderanBoundary();
    landscapeIntroductionActive = false;
    document.body.classList.remove('landscape-introduction');
  }

  // Start the next chapter's narration from the same user gesture that
  // advanced the story. This keeps browser autoplay policies satisfied while
  // the camera and flock transition continue.
  loadNarrationForChapter(destination, { autoplay: true });

  cancelLocationReveal();


  cameraAnimating =
    true;


  disableMapInteraction();


  storyPanel.classList.add(
    'travelling'
  );


  scrollHint.textContent =
    'Following the journey…';

  const transitionDuration =
    previousIndex === 0
    || destinationIndex === 0
      ? 3300
      : destination.id === 'full-route'
        ? 3000
        : (() => {
            const travel = getTravelCamera(
              previousIndex,
              destinationIndex
            );

            return travel.duration1 + travel.duration2;
          })();

  if (
    flockMarker
  ) {

    flockMarker.getElement().style.display = activeStoryId === 'himachal'
      && destinationIndex >= 1
      ? 'block'
      : 'none';

  }

  if (
    activeStoryId === 'himachal'
    && destinationIndex >= 1
  ) {

  [
    'route-points',
    'route-point-circles',
    'route-labels',
      'migration-route',
      'migration-route-highlight',
      'temple-point',
      'temple-label',
      'kugti-sanctuary-fill',
      'kugti-sanctuary-outline'
    ].forEach(
      (layerId) => {

        if (
          map.getLayer(layerId)
        ) {

          map.setLayoutProperty(
            layerId,
            'visibility',
            'visible'
          );

        }

      }
    );
const isAutumnReturn =
  destination.migrationPhase === 'autumn-return';
const snapFlockToBharmour = destination.id === 'bharmour'
  && STORY[previousIndex]?.showFullRoute === true;

const targetProgress =
  getStoryRouteProgress(destination);
const snapToBharmour = destination.id === 'bharmour';

if (Number.isFinite(targetProgress)) {
  const isInitialBharmour =
  destination.id === 'bharmour' &&
  previousIndex === 0 &&
  STORY[previousIndex]?.showFullRoute !== true;

  if (isInitialBharmour) {

  updateRouteProgress(
    targetProgress,
    {
      duration: 0,
      animate: false,
      migrationPhase: 'summer',
      season: getChapterSeason(destination),
      suppressFullRouteHighlight: ['darcha', 'ispur'].includes(destination.id),
       showBothRoutes: destination.id === 'full-route',
       fullRouteOverview: destination.id === 'full-route' || destination.id === 'return-journey',
        summerOverview: destination.id === 'return-journey',
        winterRouteOnly: destination.id === 'ispur',
        animateFlock: !snapFlockToBharmour
    }
  );

} else {

  updateRouteProgress(
    targetProgress,
    {
     duration: snapToBharmour ? 0 : transitionDuration,
     animate: !snapToBharmour,
      migrationPhase: isAutumnReturn
        ? 'autumn-return'
        : 'summer',
      season: getChapterSeason(destination),
      suppressFullRouteHighlight: ['darcha', 'ispur'].includes(destination.id),
      showBothRoutes: destination.id === 'full-route',
          fullRouteOverview: destination.id === 'full-route' || destination.id === 'return-journey',
          summerOverview: destination.id === 'return-journey',
          winterRouteOnly: destination.id === 'ispur',
          animateFlock: !snapFlockToBharmour
    }
  );

}

} else {

  console.warn(
    'Skipping invalid route progress for:',
    destination.id
  );

}

  }
  else {

    updateRouteProgress(
      0,
      {
        duration: transitionDuration,
        season: getChapterSeason(destination),
        suppressFullRouteHighlight: ['darcha', 'ispur'].includes(destination.id),
        showBothRoutes: destination.id === 'full-route',
        fullRouteOverview: destination.id === 'full-route'
      }
    );

  }


  try {

    // Himachal → Bharmour.

    if (
      previousIndex === 0
      ||
      destinationIndex === 0
    ) {

      await simpleCameraMove(

        destination,

        3300

      );

    }


    // Final full route.

    else if (
      destination.id ===
      'full-route'
    ) {

      await simpleCameraMove(

        destination,

        3000

      );

    }


    // Route journey.

    else {

      await migrationCameraMove(

        previousIndex,

        destinationIndex

      );

      // At Dehra Gopipur the flock reaches the bridge before the narrative
      // advances. Keep the existing route animation running while the camera
      // arrives, then hold the scene long enough to see the crossing.
      if (destination.id === 'dehra-gopipur') {
        await new Promise((resolve) => setTimeout(resolve, 2200));
      }

    }


    currentStoryIndex =
      destinationIndex;


    updateMapVisibility();

    document.body.classList.remove('landscape-to-bharmour');
    updateStoryPanel();

  }


  catch (
    error
  ) {

    console.error(
      'Story transition error:',
      error
    );

  }


  finally {

    cameraAnimating =
      false;


    enableMapInteraction();


    storyPanel.classList.remove(
      'travelling'
    );

  }

}


// ============================================================
// SCROLL NAVIGATION
//
// IMPORTANT:
//
// Scroll does NOTHING on the India atlas home.
//
// The user must deliberately choose a case study first.
// ============================================================

function touchStartsOnControl(target) {
  return Boolean(target?.closest(
    '#journey-guide, #journey-continuation-prompt, button, select, input, .maplibregl-ctrl, .map-toolbox'
  ));
}

function handleTouchStart(event) {
  if (atlasMode || exhibitionMode === 'explore' || event.touches.length !== 1 || touchStartsOnControl(event.target)) return;
  const touch = event.touches[0];
  touchNavigationStart = { x: touch.clientX, y: touch.clientY };
  touchNavigationCamera = {
    center: map.getCenter().toArray(),
    zoom: map.getZoom(),
    pitch: map.getPitch(),
    bearing: map.getBearing()
  };
  touchNavigationAxis = null;
  touchNavigationHandled = false;
}

function handleTouchMove(event) {
  if (!touchNavigationStart || event.touches.length !== 1) return;
  const touch = event.touches[0];
  const deltaX = touch.clientX - touchNavigationStart.x;
  const deltaY = touch.clientY - touchNavigationStart.y;
  if (!touchNavigationAxis && Math.max(Math.abs(deltaX), Math.abs(deltaY)) > 18) {
    touchNavigationAxis = Math.abs(deltaY) > Math.abs(deltaX) * 1.15 ? 'vertical' : 'map';
    if (touchNavigationAxis === 'vertical') {
      hideContinuationPrompt();
      map.dragPan.disable();
      map.jumpTo(touchNavigationCamera);
    }
  }
  if (touchNavigationAxis === 'vertical') event.preventDefault();
}

function handleTouchEnd(event) {
  if (!touchNavigationStart) return;
  const touch = event.changedTouches[0];
  const deltaY = touch ? touch.clientY - touchNavigationStart.y : 0;
  const shouldNavigate = touchNavigationAxis === 'vertical'
    && Math.abs(deltaY) > 45
    && !touchNavigationHandled
    && !scrollLocked
    && !cameraAnimating;
  touchNavigationHandled = true;
  touchNavigationStart = null;
  touchNavigationAxis = null;
  if (shouldNavigate) {
    scrollLocked = true;
    const direction = deltaY < 0 ? 1 : -1;
    const nextIndex = Math.max(0, Math.min(STORY.length - 1, currentStoryIndex + direction));
    if (nextIndex !== currentStoryIndex) goToChapter(nextIndex);
    setTimeout(() => { scrollLocked = false; }, 750);
  } else if (!cameraAnimating) {
    map.dragPan.enable();
  }
}

window.addEventListener('touchstart', handleTouchStart, { passive: true, capture: true });
window.addEventListener('touchmove', handleTouchMove, { passive: false, capture: true });
window.addEventListener('touchend', handleTouchEnd, { passive: true, capture: true });

window.addEventListener(

  'wheel',

  (event) => {

    if (
      atlasMode
      || exhibitionMode === 'explore'
      ||
      !storyReady
      ||
      cameraAnimating
      ||
      scrollLocked
      || conclusionActive
    ) {

      return;

    }


    if (
      Math.abs(
        event.deltaY
      )
      <
      12
    ) {

      return;

    }


    if (event.deltaY > 0 && STORY[currentStoryIndex]?.id === 'ispur') {
      scrollLocked = true;
      openConclusion();
      setTimeout(() => { scrollLocked = false; }, 900);
      return;
    }

    hideContinuationPrompt();

    scrollLocked =
      true;


    if (
      event.deltaY > 0
    ) {

      const nextIndex =
        Math.min(

          currentStoryIndex + 1,

          STORY.length - 1

        );


      if (
        nextIndex !==
        currentStoryIndex
      ) {

        goToChapter(
          nextIndex
        );

      }

    }


    else {

      const previousIndex =
        Math.max(

          currentStoryIndex - 1,

          0

        );


      if (
        previousIndex !==
        currentStoryIndex
      ) {

        goToChapter(
          previousIndex
        );

      }

    }


    setTimeout(
      () => {

        scrollLocked =
          false;

      },
      750
    );

  },

  {
    passive: true
  }

);


// ============================================================
// MAP LOAD
// ============================================================

map.on(

  'load',

  async () => {

    storyReady = true;
    if (pendingCaseStudy) {
      const caseStudyToStart = pendingCaseStudy;
      pendingCaseStudy = null;
      enterStateCaseStudy(caseStudyToStart);
    }
    try {

      // ======================================================
      // TERRAIN
      // ======================================================

      map.setTerrain({

        source:
          'terrain',

        exaggeration:
          1.35

      });


      try {
        const himachalBoundaryResponse = await fetch(
          HIMACHAL_BOUNDARY_URL
        );

        if (!himachalBoundaryResponse.ok) {
          throw new Error(
            `Could not load Himachal boundary: ${himachalBoundaryResponse.status}`
          );
        }

        const himachalBoundaryGeoJSON =
          await himachalBoundaryResponse.json();

        map.addSource(
          'himachal-boundary',
          {
            type: 'geojson',
            data: himachalBoundaryGeoJSON
          }
        );

        map.addLayer({
          id: 'himachal-boundary-fill',
          type: 'fill',
          source: 'himachal-boundary',
          layout: {
            visibility: 'none'
          },
          paint: {
            'fill-color': '#8fa66f',
            'fill-opacity': 0.06
          }
        });

        map.addLayer({
          id: 'himachal-boundary-outline',
          type: 'line',
          source: 'himachal-boundary',
          layout: {
            visibility: 'none',
            'line-cap': 'round',
            'line-join': 'round'
          },
          paint: {
            'line-color': '#b7c995',
            'line-width': [
              'interpolate',
              ['linear'],
              ['zoom'],
              5,
              1.2,
              8,
              2,
              12,
              3
            ],
            'line-opacity': 0.78
          }
        });
      }
      catch (error) {
        console.warn(
          'Himachal boundary unavailable:',
          error
        );
      }

      try {
        const districtResponse = await fetch(HIMACHAL_DISTRICT_BOUNDARY_URL);
        if (!districtResponse.ok) throw new Error(`Could not load district boundaries: ${districtResponse.status}`);
        map.addSource('himachal-district-boundaries', { type: 'geojson', data: await districtResponse.json() });
        map.addLayer({
          id: 'himachal-district-boundaries',
          type: 'line',
          source: 'himachal-district-boundaries',
          layout: { visibility: 'visible', 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': '#c4cfad', 'line-width': 0.8, 'line-opacity': 0.42 }
        });
      } catch (error) {
        console.warn('Himachal district boundaries unavailable:', error);
      }

      try {
        const gadderanResponse = await fetch(GADDERAN_BOUNDARY_URL);
        if (!gadderanResponse.ok) throw new Error(`Could not load Gadderan boundary: ${gadderanResponse.status}`);
        map.addSource('gadderan-boundary', { type: 'geojson', data: await gadderanResponse.json() });
        map.addLayer({
          id: 'gadderan-boundary-fill', type: 'fill', source: 'gadderan-boundary',
          layout: { visibility: 'none' },
          paint: { 'fill-color': '#d2a55d', 'fill-opacity': 0 }
        });
        map.addLayer({
          id: 'gadderan-boundary-outline', type: 'line', source: 'gadderan-boundary',
          layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': '#e0b45d', 'line-width': 2, 'line-opacity': 0 }
        });
      } catch (error) {
        console.warn('Gadderan boundary unavailable:', error);
      }


      const routeResponse =
        await fetch(
          ISPUR_DARCHA_ROUTE_URL
        );


      if (
        !routeResponse.ok
      ) {

        throw new Error(
          `Could not load route: ${routeResponse.status}`
        );

      }


      const routeGeoJSON =
        await routeResponse.json();

      prepareRouteCoordinates(
        routeGeoJSON
      );


      map.addSource(

        'gaddi-route',

        {

          type:
            'geojson',

          data:
            routeGeoJSON,

          lineMetrics:
            true

        }

      );

      // ======================================================
      // ROUTE BASE
      // ======================================================

      map.addLayer({

        id:
          'migration-route-base',

        type:
          'line',

        source:
          'gaddi-route',

        layout: {

          'line-cap':
            'round',

          'line-join':
            'round',

          visibility:
            'none'

        },

        paint: {

          'line-color':
            'rgba(222, 190, 126, 0.48)',

          'line-width': [

            'interpolate',
            ['linear'],
            ['zoom'],

            8,
            1.2,

            11,
            2.2,

            14,
            3.5

          ],

          'line-opacity':
            0.72

        }

      });


      const flockElement = document.createElement('div');

      flockElement.className = 'flock-marker';
      flockElement.setAttribute('role', 'img');
      flockElement.setAttribute(
        'aria-label',
        'The moving flock on the Gaddi migration route'
      );
      flockElement.innerHTML = `
        <img class="flock-sheep flock-sheep-back" src="/data/images/sheep_icon.svg" alt="" aria-hidden="true">
        <img class="flock-sheep flock-sheep-middle" src="/data/images/sheep_icon.svg" alt="" aria-hidden="true">
        <img class="flock-sheep flock-sheep-front" src="/data/images/sheep_icon.svg" alt="" aria-hidden="true">
      `;

      flockMarker = new maplibregl.Marker({
        element: flockElement,
        anchor: 'center'
      })
        .setLngLat(
          getRouteCoordinate(routeStartProgress)
          || STORY[1].center
        )
        .addTo(map);

      flockMarker.getElement().style.display = 'none';


      // ======================================================
      // ROUTE CASING
      // ======================================================

      map.addLayer({

        id:
          'migration-route-casing',

        type:
          'line',

        source:
          'gaddi-route',

        layout: {

          'line-cap':
            'round',

          'line-join':
            'round',

          visibility:
            'none'

        },

        paint: {

          'line-color':
            'rgba(28, 22, 16, 0.72)',

          'line-width': [

            'interpolate',
            ['linear'],
            ['zoom'],

            8,
            2.5,

            11,
            4.5,

            14,
            7

          ],

          'line-opacity':
            0.78

        }

      });


      // ======================================================
      // ISPUR-DARCHA ROUTE (SUPPLEMENTAL)
      // ======================================================

      try {
        const ispurDarchaResponse = await fetch(
          ISPUR_DARCHA_ROUTE_URL
        );

        if (!ispurDarchaResponse.ok) {
          throw new Error(
            `Could not load Ispur-Darcha route: ${ispurDarchaResponse.status}`
          );
        }

        const ispurDarchaGeoJSON =
          await ispurDarchaResponse.json();

        map.addSource(
          'ispur-darcha-route',
          {
            type: 'geojson',
            data: ispurDarchaGeoJSON
          }
        );

        map.addLayer({
          id: 'ispur-darcha-route-casing',
          type: 'line',
          source: 'ispur-darcha-route',
          layout: {
            'line-cap': 'round',
            'line-join': 'round',
            visibility: 'none'
          },
          paint: {
            'line-color': 'rgba(28, 22, 16, 0.68)',
            'line-width': [
              'interpolate',
              ['linear'],
              ['zoom'],
              8,
              2.2,
              11,
              4,
              14,
              6.2
            ],
            'line-opacity': 0.75
          }
        });

        map.addLayer({
          id: 'ispur-darcha-route',
          type: 'line',
          source: 'ispur-darcha-route',
          layout: {
            'line-cap': 'round',
            'line-join': 'round',
            visibility: 'none'
          },
          paint: {
            'line-color': '#f18700',
            'line-width': [
              'interpolate',
              ['linear'],
              ['zoom'],
              8,
              1.3,
              11,
              2.5,
              14,
              4
            ],
            'line-opacity': 0.92
          }
        });
      }
      catch (error) {
        console.warn(
          'Supplemental Ispur-Darcha route unavailable:',
          error
        );
      }


      // ======================================================
      // ROUTE
      // ======================================================

      map.addLayer({

        id:
          'migration-route',

        type:
          'line',

        source:
          'gaddi-route',

        layout: {

          'line-cap':
            'round',

          'line-join':
            'round',

          visibility:
            'none'

        },

        paint: {

          'line-width': [

            'interpolate',
            ['linear'],
            ['zoom'],

            8,
            1.6,

            11,
            2.8,

            14,
            4.5

          ],

          'line-opacity':
             0,

          'line-gradient': [

            'interpolate',

            ['linear'],

            ['line-progress'],

            0,
            '#e8ad4f',

            1,
            'rgba(91, 76, 56, 0)'

          ]

        }

      });


      // ======================================================
      // ROUTE HIGHLIGHT
      // ======================================================

      map.addLayer({

        id:
          'migration-route-highlight',

        type:
          'line',

        source:
          'gaddi-route',

        layout: {

          'line-cap':
            'round',

          'line-join':
            'round',

          visibility:
            'none'

        },

        paint: {

          'line-width': [

            'interpolate',
            ['linear'],
            ['zoom'],

            8,
            0.7,

            11,
            1.1,

            14,
            1.7

          ],

          'line-opacity':
            0,

          'line-gradient': [

            'interpolate',
            ['linear'],
            ['line-progress'],
            0,
            'rgba(255, 238, 181, 0)',
            1,
            'rgba(255, 238, 181, 0)'

          ]

        }

      });


      // ======================================================
      // POINTS
      // ======================================================

      const riversResponse =
        await fetch(
          RIVERS_URL
        );

      if (
        !riversResponse.ok
      ) {

        throw new Error(
          `Could not load rivers: ${riversResponse.status}`
        );

      }

      const riversGeoJSON =
        await riversResponse.json();

      const tandiRivers = {
        type:
          'FeatureCollection',
        features:
          riversGeoJSON.features
            .filter(
              (feature) =>
                coordinatesTouchBounds(
                  feature.geometry.coordinates,
                  TANDI_RIVER_BOUNDS
                )
            )
            .map(
              (feature) => ({
                ...feature,
                geometry: {
                  ...feature.geometry,
                  coordinates:
                    stripRiverElevation(
                      feature.geometry.coordinates
                    )
                }
              })
            )
      };

      map.addSource(
        'tandi-rivers',
        {
          type:
            'geojson',
          data:
            tandiRivers,
          lineMetrics:
            true
        }
      );

      map.addLayer({

        id:
          'tandi-river-shadow',

        type:
          'line',

        source:
          'tandi-rivers',

        layout: {
          visibility:
            'none',
          'line-cap':
            'round',
          'line-join':
            'round'
        },

        paint: {
          'line-color':
            'rgba(20, 53, 66, 0.72)',
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            10,
            4,
            13,
            10,
            16,
            18
          ],
          'line-opacity':
            0.9,
          'line-opacity-transition': {
            duration:
              850
          }
        }

      });

      map.addLayer({

        id:
          'tandi-river-water',

        type:
          'line',

        source:
          'tandi-rivers',

        layout: {
          visibility:
            'none',
          'line-cap':
            'round',
          'line-join':
            'round'
        },

        paint: {
          'line-color':
            '#3d9bb2',
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            10,
            2,
            13,
            6,
            16,
            12
          ],
          'line-opacity':
            0.88,
          'line-opacity-transition': {
            duration:
              850
          }
        }

      });

      map.addLayer({

        id:
          'tandi-river-flow',

        type:
          'line',

        source:
          'tandi-rivers',

        layout: {
          visibility:
            'none',
          'line-cap':
            'round',
          'line-join':
            'round'
        },

        paint: {
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            10,
            0.7,
            13,
            1.5,
            16,
            3
          ],
          'line-opacity':
            0.9,
          'line-opacity-transition': {
            duration:
              850
          },
          'line-gradient': [
            'interpolate',
            ['linear'],
            ['line-progress'],
            0,
            'rgba(195, 245, 251, 0.1)',
            1,
            'rgba(195, 245, 251, 0.1)'
          ]
        }

      });

      const animateRiverFlow =
        (now) => {

          if (
            map.getLayer(
              'tandi-river-flow'
            )
          ) {

            const phase =
              (now % 2200)
              / 2200
              * 0.78;

            map.setPaintProperty(
              'tandi-river-flow',
              'line-gradient',
              lineProgressGradient([
                [0, 'rgba(195, 245, 251, 0.08)'],
                [phase, 'rgba(195, 245, 251, 0.08)'],
                [phase + 0.08, 'rgba(225, 255, 255, 0.88)'],
                [phase + 0.16, 'rgba(195, 245, 251, 0.08)'],
                [1, 'rgba(195, 245, 251, 0.08)']
              ])
            );

          }

          riverAnimationFrame =
            requestAnimationFrame(
              animateRiverFlow
            );

        };

      riverAnimationFrame =
        requestAnimationFrame(
          animateRiverFlow
        );

      const pointsResponse =
        await fetch(
          POINTS_URL
        );


      if (
        !pointsResponse.ok
      ) {

        throw new Error(
          `Could not load points: ${pointsResponse.status}`
        );

      }


      const pointsGeoJSON =
        await pointsResponse.json();


      pointsGeoJSON
        .features
        .forEach(
          (feature) => {

            feature.properties =
              feature.properties
              ||
              {};


            const name =
              feature.properties[
                'Local Na_1'
              ]
              ||
              'Route stop';


            const titleCase = (value) => String(value)
              .toLowerCase()
              .replace(/\b\w/g, (letter) => letter.toUpperCase());

            feature.properties.story_name = titleCase(name);

            if (feature.geometry?.type === 'Point') {
              const snappedProgress = getRouteProgressForCoordinate(feature.geometry.coordinates);
              const snappedCoordinate = Number.isFinite(snappedProgress)
                ? getRouteCoordinate(snappedProgress)
                : null;
              if (snappedCoordinate) feature.geometry.coordinates = snappedCoordinate;
            }


            const normalised =
              String(name)
                .trim()
                .toLowerCase();


            if (
              normalised ===
              'bharmour'
            ) {

              feature.properties.story_type =
                'home';

            }


            else if (
              normalised ===
              'darcha'
            ) {

              feature.properties.story_type =
                'destination';

            }


            else {

              feature.properties.story_type =
                'stop';

            }

          }
        );


      map.addSource(

        'story-points',

        {

          type:
            'geojson',

          data:
            pointsGeoJSON

        }

      );

      map.addLayer({
        id: 'route-point-circles',
        type: 'circle',
        source: 'story-points',
        layout: { visibility: 'none' },
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 2.5, 14, 4.5],
          'circle-opacity': 0,
          'circle-color': [
            'match', ['downcase', ['get', 'story_name']],
            'darcha', '#f18700',
            'ambota', '#55aadd',
            'shiv bari', '#55aadd',
            'ispur', '#55aadd',
            '#ffffff'
          ],
          'circle-stroke-width': 0
        }
      });

      // ======================================================
      // POINT SYMBOLS
      // ======================================================

      map.addLayer({

        id:
          'route-points',

        type:
          'symbol',

        source:
          'story-points',

        layout: {

          visibility:
            'none',

          'text-field': [
            'match', ['get', 'story_type'],
            'home', '△',
            ''
          ],

          'text-size': 14,

          'text-allow-overlap':
            true,

          'text-ignore-placement':
            true

        },

        paint: {

          'text-color': [

            'match',

            [
              'get',
              'story_type'
            ],

            'home',
            '#f3d47b',

            'destination',
            '#f3d47b',

            '#f2eee4'

          ],

          'text-halo-color':
            'rgba(20, 17, 13, 0.95)',

          'text-halo-width':
            2,

          'text-opacity': 0

        }

      });


      // ======================================================
      // SHEARING LOCATION
      // ======================================================

      const shearingResponse =
        await fetch(
          SHEARING_URL
        );

      if (
        !shearingResponse.ok
      ) {

        throw new Error(
          `Could not load shearing locations: ${shearingResponse.status}`
        );

      }

      const shearingGeoJSON =
        await shearingResponse.json();

      shearingGeoJSON.features =
        shearingGeoJSON.features
          .filter(
            (feature) =>
              feature.properties?.Name ===
              'Bharmour'
          )
          .map(
            (feature) => ({
              ...feature,
              geometry: {
                ...feature.geometry,
                coordinates:
                  utm43ToWgs84(
                    feature.geometry.coordinates[0],
                    feature.geometry.coordinates[1]
                  )
              }
            })
          );

      map.addSource(
        'shearing-sites',
        {
          type:
            'geojson',
          data:
            shearingGeoJSON
        }
      );

      map.addLayer({

        id:
          'shearing-location',

        type:
          'symbol',

        source:
          'shearing-sites',

        layout: {

          visibility:
            'none',

          'text-field':
            '✂  Shearing',

          'text-size':
            13,

          'text-offset': [
            2.2,
            0
          ],

          'text-anchor':
            'left',

          'text-allow-overlap':
            true,

          'text-ignore-placement':
            true

        },

        paint: {

          'text-color':
            '#f0b86b',

          'text-halo-color':
            'rgba(20, 17, 13, 0.95)',

          'text-halo-width':
            2,

          'text-opacity': 0

        }

      });


      // ======================================================
      // LABELS
      // ======================================================

      map.addLayer({

        id:
          'route-labels',

        type:
          'symbol',

        source:
          'story-points',

        layout: {

          visibility:
            'none',

          'text-field': [
            'get',
            'story_name'
          ],

          'text-size':
            14,

          'text-offset': [
            0,
            1.55
          ],

          'text-anchor':
            'top',

          'text-letter-spacing':
            0.02,

          'text-allow-overlap':
            false

        },

        paint: {

          'text-color':
            '#f5f1e8',

          'text-halo-color':
            'rgba(15, 15, 12, 0.92)',

          'text-halo-width':
            2

        }

      });


      // ======================================================
      // CULTURAL AND ECOLOGICAL CONTEXT
      // ======================================================

      const [
        templeResponse,
        sanctuaryResponse
      ] = await Promise.all([

        fetch(
          TEMPLE_URL
        ),

        fetch(
          SANCTUARY_URL
        )

      ]);


      if (
        !templeResponse.ok
        ||
        !sanctuaryResponse.ok
      ) {

        throw new Error(
          'Could not load cultural or ecological context data.'
        );

      }


      const templeGeoJSON =
        await templeResponse.json();

      const sanctuaryGeoJSON =
        await sanctuaryResponse.json();


      map.addSource(
        'cultural-site',
        {
          type:
            'geojson',
          data:
            templeGeoJSON
        }
      );


      map.addLayer({

        id:
          'temple-halo',

        type:
          'circle',

        source:
          'cultural-site',

        layout: {
          visibility:
            'none'
        },

        paint: {
          'circle-radius': 12,
          'circle-color':
            'rgba(244, 194, 91, 0.22)',
          'circle-stroke-width': 1,
          'circle-stroke-color':
            'rgba(244, 194, 91, 0.5)'
        }

      });


      map.addLayer({

        id:
          'temple-point',

        type:
          'circle',

        source:
          'cultural-site',

        layout: {
          visibility:
            'none'
        },

        paint: {
          'circle-radius': 5,
          'circle-color':
            '#ffffff',
          'circle-stroke-width': 0
        }

      });

      map.addLayer({
        id: 'temple-label',
        type: 'symbol',
        source: 'cultural-site',
        layout: {
          visibility: 'none',
          'text-field': 'Kartik Swami Temple',
          'text-size': 13,
          'text-offset': [0, 1.45],
          'text-anchor': 'top',
          'text-allow-overlap': true
        },
        paint: {
          'text-color': '#ffffff',
          'text-halo-color': 'rgba(15, 15, 12, 0.92)',
          'text-halo-width': 2
        }
      });


      map.addSource(
        'kugti-sanctuary',
        {
          type:
            'geojson',
          data:
            sanctuaryGeoJSON
        }
      );


      map.addLayer({

        id:
          'kugti-sanctuary-fill',

        type:
          'fill',

        source:
          'kugti-sanctuary',

        layout: {
          visibility:
            'none'
        },

        paint: {
          'fill-color':
            '#7c9b72',
          'fill-opacity':
            0.18
        }

      });


      map.addLayer({

        id:
          'kugti-sanctuary-outline',

        type:
          'line',

        source:
          'kugti-sanctuary',

        layout: {
          visibility:
            'none',
          'line-cap':
            'round',
          'line-join':
            'round'
        },

        paint: {
          'line-color':
            '#9ab88b',
          'line-width': 1.5,
          'line-opacity':
            0.8,
          'line-dasharray': [
            2,
            1.5
          ]
        }

      });


      map.addLayer({
        id: 'kugti-sanctuary-label',
        type: 'symbol',
        source: 'kugti-sanctuary',
        layout: {
          visibility: 'none',
          'text-field': 'Kugti Wildlife Sanctuary',
          'text-size': 13,
          'text-offset': [0, 1.45],
          'text-anchor': 'top',
          'text-allow-overlap': true
        },
        paint: {
          'text-color': '#ffffff',
          'text-halo-color': 'rgba(15, 15, 12, 0.92)',
          'text-halo-width': 2
        }
      });

      map.moveLayer(
        'kugti-sanctuary-fill',
        'migration-route-casing'
      );

      map.moveLayer(
        'kugti-sanctuary-outline',
        'migration-route-casing'
      );


      const templeElement =
        document.createElement('div');

      templeElement.className =
        'context-marker temple-marker';

      templeElement.innerHTML = `
        <span class="context-marker-symbol">✦</span>
        <span class="context-marker-label">Kartik Swami Temple</span>
      `;

      templeMarker = new maplibregl.Marker({
        element:
          templeElement,
        anchor:
          'bottom-left'
      })
        .setLngLat([
          76.73414143160518,
          32.4793322013462
        ])
        .addTo(map);


      const sanctuaryLabelElement =
        document.createElement('div');

      sanctuaryLabelElement.className =
        'context-marker sanctuary-label-marker';

      sanctuaryLabelElement.textContent =
        'Kugti Wildlife Sanctuary';

      sanctuaryLabelMarker = new maplibregl.Marker({
        element:
          sanctuaryLabelElement,
        anchor:
          'center'
      })
        .setLngLat([
          76.72,
          32.42
        ])
        .addTo(map);


      // ======================================================
      // ATLAS HOME
      // ======================================================

      map.jumpTo({

        center:
          ATLAS_CAMERA.center,

        zoom:
          ATLAS_CAMERA.zoom,

        pitch:
          ATLAS_CAMERA.pitch,

        bearing:
          ATLAS_CAMERA.bearing

      });


      createCaseStudyMarkers();


      updateMapVisibility();


      storyReady =
        true;


      console.log(
        'Pastoralism Atlas ready.'
      );

    }


    catch (
      error
    ) {

      console.error(
        'Error loading Pastoralism Atlas:',
        error
      );

    }

  }

);


// ============================================================
// MAP ERRORS
// ============================================================

map.on(

  'error',

  (event) => {

    console.error(
      'MapLibre error:',
      event.error
    );

  }

);
