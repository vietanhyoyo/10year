const world = document.getElementById("world");
const actorElements = [...document.querySelectorAll(".actor")];
const OFFSCREEN_BUFFER = 80;

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function randomSpeed(currentSpeed) {
  const magnitude = randomBetween(42, 84);
  return currentSpeed < 0 ? -magnitude : magnitude;
}

function sendActorBack(actor) {
  const enterFromLeft = Math.random() > 0.5;
  actor.x = enterFromLeft ? -actor.width - OFFSCREEN_BUFFER : worldBounds.width + OFFSCREEN_BUFFER;
  actor.vx = enterFromLeft ? randomBetween(42, 84) : -randomBetween(42, 84);
  actor.bobPhase = Math.random() * Math.PI * 2;
}

const actors = actorElements.map((element, index) => ({
  element,
  width: element.offsetWidth || 240,
  height: element.offsetHeight || 360,
  x: 40 + index * 240,
  scale: 0.67,
  groundY: Number(element.dataset.baseY || 0),
  liftY: 0,
  vx: randomSpeed(Number(element.dataset.speedX || 50)),
  vy: Number(element.dataset.speedY || 18),
  bobPhase: Math.random() * Math.PI * 2,
  dragging: false,
  dragPointerId: null,
  dragOffsetX: 0,
  dragOffsetY: 0,
}));

let worldBounds = null;
let previousTime = performance.now();
let activeDragActor = null;

function refreshBounds() {
  worldBounds = world.getBoundingClientRect();

  actors.forEach((actor) => {
    actor.width = actor.element.offsetWidth * actor.scale;
    actor.height = actor.element.offsetHeight * actor.scale;
    actor.x = Math.min(
      Math.max(actor.x, -actor.width - OFFSCREEN_BUFFER),
      worldBounds.width + OFFSCREEN_BUFFER
    );
  });
}

function placeActor(actor) {
  const facing = actor.vx >= 0 ? 1 : -1;
  const bob = actor.dragging ? 0 : Math.sin(actor.bobPhase) * 8;
  actor.element.style.left = `${actor.x}px`;
  actor.element.style.bottom = `${14 + actor.groundY + actor.liftY + bob}px`;
  actor.element.style.transform = `scaleX(${facing}) scale(${actor.scale})`;
}

function updateActors(deltaSeconds) {
  const rightLimit = worldBounds.width + OFFSCREEN_BUFFER;

  actors.forEach((actor) => {
    if (actor.dragging) {
      placeActor(actor);
      return;
    }

    actor.x += actor.vx * deltaSeconds;
    actor.bobPhase += actor.vy * deltaSeconds * 0.08;
    actor.liftY += (0 - actor.liftY) * Math.min(1, deltaSeconds * 4.2);

    if (actor.vx < 0 && actor.x <= -actor.width - OFFSCREEN_BUFFER) {
      sendActorBack(actor);
    } else if (actor.vx > 0 && actor.x >= rightLimit) {
      sendActorBack(actor);
    }

    placeActor(actor);
  });
}

function animate(currentTime) {
  const deltaSeconds = Math.min((currentTime - previousTime) / 1000, 0.033);
  previousTime = currentTime;
  updateActors(deltaSeconds);
  requestAnimationFrame(animate);
}

function findActorByElement(element) {
  return actors.find((actor) => actor.element === element) || null;
}

function beginDrag(actor, event) {
  refreshBounds();
  activeDragActor = actor;
  actor.dragging = true;
  actor.dragPointerId = event.pointerId;
  actor.dragOffsetX = event.clientX - worldBounds.left - actor.x;
  actor.dragOffsetY = worldBounds.bottom - event.clientY - (14 + actor.groundY + actor.liftY);
  actor.liftY = Math.max(actor.liftY, 18);
  actor.element.classList.add("dragging");
  actor.element.style.zIndex = "30";
  actor.element.setPointerCapture(event.pointerId);
}

function dragActor(actor, event) {
  refreshBounds();

  const minX = -actor.width * 0.35;
  const maxX = worldBounds.width - actor.width * 0.65;
  actor.x = Math.min(
    Math.max(event.clientX - worldBounds.left - actor.dragOffsetX, minX),
    maxX
  );

  const pointerBottom = worldBounds.bottom - event.clientY - actor.dragOffsetY;
  actor.liftY = Math.max(0, Math.min(pointerBottom - (14 + actor.groundY), worldBounds.height * 0.55));
  placeActor(actor);
}

function endDrag(actor) {
  if (actor.dragPointerId !== null && actor.element.hasPointerCapture(actor.dragPointerId)) {
    actor.element.releasePointerCapture(actor.dragPointerId);
  }
  actor.dragging = false;
  actor.dragPointerId = null;
  actor.element.classList.remove("dragging");
  actor.element.style.zIndex = "";
  activeDragActor = null;
}

actorElements.forEach((element) => {
  const actor = findActorByElement(element);
  if (!actor) {
    return;
  }

  element.addEventListener("pointerdown", (event) => {
    beginDrag(actor, event);
  });
});

window.addEventListener("pointermove", (event) => {
  if (!activeDragActor || event.pointerId !== activeDragActor.dragPointerId) {
    return;
  }

  dragActor(activeDragActor, event);
});

window.addEventListener("pointerup", (event) => {
  if (!activeDragActor || event.pointerId !== activeDragActor.dragPointerId) {
    return;
  }

  endDrag(activeDragActor);
});

window.addEventListener("pointercancel", (event) => {
  if (!activeDragActor || event.pointerId !== activeDragActor.dragPointerId) {
    return;
  }

  endDrag(activeDragActor);
});

window.addEventListener("resize", refreshBounds);

refreshBounds();
actors.forEach(placeActor);
requestAnimationFrame(animate);
