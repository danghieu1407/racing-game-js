import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import "./style.css";
import { Car } from "./car/Car";
import { InputManager } from "./input/InputManager";

// =====================================================
// SCENE
// =====================================================

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x87ceeb);

// =====================================================
// CAMERA
// =====================================================

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);

camera.position.set(60, 45, 60);

// =====================================================
// RENDERER
// =====================================================

const renderer = new THREE.WebGLRenderer({
  antialias: true,
});

renderer.setSize(
  window.innerWidth,
  window.innerHeight
);

renderer.setPixelRatio(
  Math.min(window.devicePixelRatio, 2)
);

renderer.shadowMap.enabled = true;

document.body.appendChild(renderer.domElement);

// =====================================================
// CAMERA CONTROLS
// =====================================================

const controls = new OrbitControls(
  camera,
  renderer.domElement
);

controls.enableDamping = true;
controls.dampingFactor = 0.05;

controls.target.set(0, 0, 0);

controls.minDistance = 10;
controls.maxDistance = 150;

controls.maxPolarAngle =
  Math.PI / 2.05;

// =====================================================
// LIGHT
// =====================================================

const hemisphereLight =
  new THREE.HemisphereLight(
    0xffffff,
    0x444444,
    2
  );

scene.add(hemisphereLight);

const sunLight =
  new THREE.DirectionalLight(
    0xffffff,
    3
  );

sunLight.position.set(
  50,
  100,
  50
);

sunLight.castShadow = true;

scene.add(sunLight);

// =====================================================
// TERRAIN
// =====================================================

const terrainSize = 200;
const terrainSegments = 100;



const terrainGeometry =
  new THREE.PlaneGeometry(
    terrainSize,
    terrainSize
  );

terrainGeometry.rotateX(
  -Math.PI / 2
);

const terrainMaterial =
  new THREE.MeshStandardMaterial({
    color: 0x4f8a3c,
    roughness: 0.9,
    metalness: 0,
  });

const terrain =
  new THREE.Mesh(
    terrainGeometry,
    terrainMaterial
  );

terrain.receiveShadow = true;

scene.add(terrain);

// =====================================================
// CAR
// =====================================================

const input = new InputManager();

const car = new Car(scene);
function spawnCarAtStart() {
  if (roadPoints.length < 2) {
    return;
  }

  const start =
    roadPoints[0];

  const next =
    roadPoints[1];

  const direction =
    next.clone().sub(start);

  const rotationY =
    Math.atan2(
      -direction.x,
      -direction.z
    );

  const spawnPosition =
    start.clone();

  spawnPosition.y += 0.2;

  car.reset(
    spawnPosition,
    rotationY
  );
}
const cameraOffset =
  new THREE.Vector3(
    0,
    12,
    18
  );

// =====================================================
// GRID
// =====================================================



// =====================================================
// ROAD EDITOR
// =====================================================

const raycaster =
  new THREE.Raycaster();

const mouse =
  new THREE.Vector2();

const roadPoints: THREE.Vector3[] = [];

let roadMesh:
  THREE.Mesh | null = null;
let roadCurve:
  THREE.CatmullRomCurve3 | null =
  null;

// Road width
let roadWidth = 6;
let roadClosed = false;

let roadDecorationGroup =
  new THREE.Group();

scene.add(roadDecorationGroup);

// =====================================================
// GET POINT ON TERRAIN
// =====================================================

function getTerrainPoint(
  event: PointerEvent
): THREE.Vector3 | null {
  const rect =
    renderer.domElement.getBoundingClientRect();

  mouse.x =
    ((event.clientX - rect.left) /
      rect.width) *
      2 -
    1;

  mouse.y =
    -(
      (event.clientY - rect.top) /
      rect.height
    ) *
      2 +
    1;

  raycaster.setFromCamera(
    mouse,
    camera
  );

  const intersections =
  raycaster.intersectObject(
    terrain
  );

  if (
    intersections.length === 0
  ) {
    return null;
  }

  return intersections[0].point.clone();
}

// =====================================================
// CREATE ROAD
// =====================================================

function createRoad() {
    roadDecorationGroup.clear();
  // Remove old road
  if (roadMesh) {
    scene.remove(roadMesh);

    roadMesh.geometry.dispose();

    if (
      Array.isArray(
        roadMesh.material
      )
    ) {
      roadMesh.material.forEach(
        (material) =>
          material.dispose()
      );
    } else {
      roadMesh.material.dispose();
    }

    roadMesh = null;
  }

  // Need at least 2 points
  if (roadPoints.length < 2) {
    return;
  }

  // Smooth curve
  const curve =
  new THREE.CatmullRomCurve3(
    roadPoints,
    roadClosed,
    "catmullrom",
    0.5
  );
  roadCurve = curve;

  const segments = Math.max(
    roadPoints.length * 20,
    50
  );

  const centerPoints =
    curve.getPoints(segments);

  const vertices: number[] = [];

  const indices: number[] = [];

  // ===================================================
  // CREATE LEFT / RIGHT SIDE OF ROAD
  // ===================================================

  for (
    let i = 0;
    i < centerPoints.length;
    i++
  ) {
    const current =
      centerPoints[i];

    let direction: THREE.Vector3;

    if (i === 0) {
      direction =
        centerPoints[1]
          .clone()
          .sub(centerPoints[0])
          .normalize();
    } else if (
      i ===
      centerPoints.length - 1
    ) {
      direction =
        centerPoints[i]
          .clone()
          .sub(
            centerPoints[i - 1]
          )
          .normalize();
    } else {
      direction =
        centerPoints[i + 1]
          .clone()
          .sub(
            centerPoints[i - 1]
          )
          .normalize();
    }

    // Direction on XZ plane
    direction.y = 0;

    direction.normalize();

    // Perpendicular vector
    const side =
      new THREE.Vector3(
        -direction.z,
        0,
        direction.x
      ).normalize();

    const halfWidth =
      roadWidth / 2;

    const left =
      current
        .clone()
        .add(
          side
            .clone()
            .multiplyScalar(
              halfWidth
            )
        );

    const right =
      current
        .clone()
        .sub(
          side
            .clone()
            .multiplyScalar(
              halfWidth
            )
        );

    // Slightly above terrain
    left.y += 0.15;
    right.y += 0.15;

    vertices.push(
      left.x,
      left.y,
      left.z
    );

    vertices.push(
      right.x,
      right.y,
      right.z
    );
  }

  // ===================================================
  // TRIANGLES
  // ===================================================

  for (
    let i = 0;
    i <
    centerPoints.length - 1;
    i++
  ) {
    const current =
      i * 2;

    const next =
      (i + 1) * 2;

    indices.push(
      current,
      next,
      current + 1
    );

    indices.push(
      current + 1,
      next,
      next + 1
    );
  }

  // ===================================================
  // GEOMETRY
  // ===================================================

  const geometry =
    new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      vertices,
      3
    )
  );

  geometry.setIndex(indices);

  geometry.computeVertexNormals();

  // ===================================================
  // MATERIAL
  // ===================================================

  const material =
    new THREE.MeshStandardMaterial({
      color: 0x333333,
      roughness: 0.85,
      metalness: 0,
      side: THREE.DoubleSide,
    });

  // ===================================================
  // ROAD
  // ===================================================

  roadMesh =
    new THREE.Mesh(
      geometry,
      material
    );

  roadMesh.receiveShadow = true;

  scene.add(roadMesh);
  createRoadLine(curve);
  function createRoadLine(
  curve: THREE.CatmullRomCurve3
) {
  const points =
    curve.getPoints(100);

  const geometry =
    new THREE.BufferGeometry().setFromPoints(
      points.map((point) =>
        point.clone().setY(
          point.y + 0.08
        )
      )
    );

  const material =
    new THREE.LineBasicMaterial({
      color: 0xffffff,
    });

  const line =
    new THREE.Line(
      geometry,
      material
    );

  roadDecorationGroup.add(
    line
  );
}
}

// =====================================================
// ADD ROAD POINT
// =====================================================

renderer.domElement.addEventListener(
  "pointerdown",
  (event) => {
    // Only left mouse
    if (event.button !== 0) {
      return;
    }

    // Don't create road while clicking UI
    if (
      (event.target as HTMLElement)
        .closest(".editor-panel")
    ) {
      return;
    }

    const point =
      getTerrainPoint(event);

    if (!point) {
      return;
    }

    // Don't place points too close
    if (
      roadPoints.length > 0
    ) {
      const lastPoint =
        roadPoints[
          roadPoints.length - 1
        ];

      if (
        point.distanceTo(
          lastPoint
        ) < 2
      ) {
        return;
      }
    }

    roadPoints.push(point);

    createRoad();

    updatePointMarkers();
  }
);

function isCarOnRoad(): boolean {
  if (!roadCurve) {
    return false;
  }

  const carPosition =
    car.mesh.position;

  const samples =
    roadCurve.getPoints(200);

  let closestDistance =
    Infinity;

  for (const point of samples) {
    const dx =
      carPosition.x -
      point.x;

    const dz =
      carPosition.z -
      point.z;

    const distance =
      Math.sqrt(
        dx * dx +
          dz * dz
      );

    closestDistance =
      Math.min(
        closestDistance,
        distance
      );
  }

  return (
    closestDistance <=
    roadWidth / 2 + 1
  );
}

// =====================================================
// ROAD POINT MARKERS
// =====================================================

const pointMarkers: THREE.Mesh[] =
  [];

function updatePointMarkers() {
  // Remove old markers
  pointMarkers.forEach(
    (marker) => {
      scene.remove(marker);

      marker.geometry.dispose();

      (
        marker.material as THREE.Material
      ).dispose();
    }
  );

  pointMarkers.length = 0;

  // Create markers
  roadPoints.forEach(
    (point, index) => {
      const geometry =
        new THREE.SphereGeometry(
          index === 0 ||
            index ===
              roadPoints.length - 1
            ? 0.8
            : 0.5,
          16,
          16
        );

      const material =
        new THREE.MeshStandardMaterial({
          color:
            index === 0
              ? 0x00ff00
              : index ===
                roadPoints.length - 1
              ? 0xff0000
              : 0xffff00,
        });

      const marker =
        new THREE.Mesh(
          geometry,
          material
        );

      marker.position.copy(
        point
      );

      marker.position.y +=
        0.5;

      scene.add(marker);

      pointMarkers.push(
        marker
      );
    }
  );

  const closeRoadButton =
  document.querySelector(
    "#closeRoad"
  ) as HTMLButtonElement;

closeRoadButton.addEventListener(
  "click",
  () => {
    if (roadPoints.length < 3) {
      return;
    }

    roadClosed = true;

    createRoad();

    updatePointMarkers();

    spawnCarAtStart();
  }
);


}


// =====================================================
// UI
// =====================================================

const ui =
  document.createElement(
    "div"
  );

ui.className =
  "editor-panel";

ui.innerHTML = `
  <h2>🏁 Road Editor</h2>

  <div class="status">
    Points:
    <strong id="pointCount">0</strong>
  </div>

  <label>
    Road Width
    <input
      id="roadWidth"
      type="range"
      min="3"
      max="15"
      step="0.5"
      value="6"
    />
    <span id="roadWidthValue">6</span>
  </label>

  <button id="undo">
    ↩ Undo Point
  </button>

  <button id="clear">
    🗑 Clear Road
  </button>

  <button id="closeRoad">
  🏁 Close Track
</button>

  <div class="help">
    <p>🖱️ Click = Add Point</p>
    <p>🖱️ Right Drag = Camera</p>
    <p>🔄 Scroll = Zoom</p>
    <p>🟢 Start</p>
    <p>🔴 Finish</p>
    <p>🟡 Waypoint</p>
  </div>
`;

document.body.appendChild(ui);

// =====================================================
// POINT COUNT
// =====================================================

const pointCount =
  document.querySelector(
    "#pointCount"
  ) as HTMLElement;

function updateUI() {
  pointCount.textContent =
    roadPoints.length.toString();
}

// =====================================================
// ROAD WIDTH
// =====================================================

const roadWidthInput =
  document.querySelector(
    "#roadWidth"
  ) as HTMLInputElement;

const roadWidthValue =
  document.querySelector(
    "#roadWidthValue"
  ) as HTMLElement;

roadWidthInput.addEventListener(
  "input",
  () => {
    roadWidth =
      Number(
        roadWidthInput.value
      );

    roadWidthValue.textContent =
      roadWidth.toString();

    createRoad();
  }
);

// =====================================================
// UNDO
// =====================================================

const undoButton =
  document.querySelector(
    "#undo"
  ) as HTMLButtonElement;

undoButton.addEventListener(
  "click",
  () => {
    if (
      roadPoints.length === 0
    ) {
      return;
    }

    roadPoints.pop();

    createRoad();

    updatePointMarkers();

    updateUI();
  }
);

// =====================================================
// CLEAR
// =====================================================

const clearButton =
  document.querySelector(
    "#clear"
  ) as HTMLButtonElement;

clearButton.addEventListener(
  "click",
  () => {
    roadPoints.length = 0;

    createRoad();

    updatePointMarkers();

    updateUI();
  }
);

// =====================================================
// ANIMATION
// =====================================================

let lastTime = performance.now();

function animate() {
  requestAnimationFrame(
    animate
  );

  const currentTime =
    performance.now();

  const delta =
    Math.min(
      (currentTime - lastTime) /
        1000,
      0.05
    );

  lastTime = currentTime;

  // Car
  car.update(
    delta,
    input.getKeys()
  );

  // Check road
  if (
    roadCurve &&
    roadPoints.length >= 3
  ) {
    if (!isCarOnRoad()) {
      spawnCarAtStart();
    }
  }

  controls.update();

  renderer.render(
    scene,
    camera
  );
}

animate();

// =====================================================
// RESIZE
// =====================================================

window.addEventListener(
  "resize",
  () => {
    camera.aspect =
      window.innerWidth /
      window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
      window.innerWidth,
      window.innerHeight
    );
  }
);