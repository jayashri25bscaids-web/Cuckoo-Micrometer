const InputManager = (() => {
  const LOGICAL_WIDTH = 960;
  const LOGICAL_HEIGHT = 540;

  const state = {
    pointerX: 0,
    pointerY: 0,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    hoveredStation: -1,
    selectedStation: 0,
    stationCount: 4,
    isVenting: false,
    fineStep: false,
  };

  const keysDown = new Set();
  const listeners = {
    step: [],
    drag: [],
    wheel: [],
    stationChange: [],
    hoverChange: [],
    ventChange: [],
  };

  let canvas = null;

  function on(event, handler) {
    if (listeners[event] && typeof handler === 'function') {
      listeners[event].push(handler);
    }
  }

  function emit(event, payload) {
    if (!listeners[event]) return;
    listeners[event].forEach((fn) => fn(payload));
  }

  function toLogicalCoords(clientX, clientY) {
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * LOGICAL_WIDTH;
    const y = ((clientY - rect.top) / rect.height) * LOGICAL_HEIGHT;
    return { x, y };
  }

  function setStationCount(count) {
    state.stationCount = Math.max(1, count);
    if (state.selectedStation >= state.stationCount) {
      state.selectedStation = 0;
    }
  }

  function setHoveredStation(index) {
    if (state.hoveredStation === index) return;
    state.hoveredStation = index;
    emit('hoverChange', { hoveredStation: index });
  }

  function selectStation(index) {
    if (index < 0 || index >= state.stationCount) return;
    if (state.selectedStation === index) return;
    state.selectedStation = index;
    emit('stationChange', { selectedStation: index });
  }

  function cycleStation(direction = 1) {
    const next = (state.selectedStation + direction + state.stationCount) % state.stationCount;
    selectStation(next);
  }

  function handlePointerDown(e) {
    const { x, y } = toLogicalCoords(e.clientX, e.clientY);
    state.pointerX = x;
    state.pointerY = y;
    state.isDragging = true;
    state.dragStartX = x;
    state.dragStartY = y;
    if (canvas.setPointerCapture) {
      canvas.setPointerCapture(e.pointerId);
    }
  }

  function handlePointerMove(e) {
    const { x, y } = toLogicalCoords(e.clientX, e.clientY);
    const dx = x - state.pointerX;
    const dy = y - state.pointerY;
    state.pointerX = x;
    state.pointerY = y;

    if (state.isDragging) {
      emit('drag', {
        x,
        y,
        dx,
        dy,
        fine: e.shiftKey || state.fineStep,
        station: state.selectedStation,
      });
    }
  }

  function handlePointerUp(e) {
    if (!state.isDragging) return;
    state.isDragging = false;
    if (canvas.releasePointerCapture) {
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch (_) {
        // Ignore if not captured
      }
    }
  }

  function handleWheel(e) {
    e.preventDefault();
    const step = e.shiftKey || state.fineStep ? 0.2 : 1.0;
    const direction = Math.sign(e.deltaY);
    emit('wheel', {
      deltaY: e.deltaY,
      direction,
      step,
      fine: e.shiftKey || state.fineStep,
      station: state.selectedStation,
    });
  }

  function handleKeyDown(e) {
    state.fineStep = e.shiftKey;

    if (e.code === 'Tab') {
      e.preventDefault();
      if (!e.repeat) {
        cycleStation(e.shiftKey ? -1 : 1);
      }
      return;
    }

    if (e.code === 'KeyV') {
      if (!state.isVenting) {
        state.isVenting = true;
        emit('ventChange', { isVenting: true });
      }
      return;
    }

    // Prevent key-repeat flooding for directional adjustments
    if (e.repeat) return;
    if (keysDown.has(e.code)) return;
    keysDown.add(e.code);

    const fine = e.shiftKey;
    const magnitude = fine ? 0.2 : 1.0;

    let dx = 0;
    let dy = 0;

    if (e.code === 'ArrowLeft' || e.code === 'KeyA') dx = -1;
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') dx = 1;
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') dy = -1;
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') dy = 1;

    if (dx !== 0 || dy !== 0) {
      emit('step', {
        dx: dx * magnitude,
        dy: dy * magnitude,
        fine,
        station: state.selectedStation,
      });
    }
  }

  function handleKeyUp(e) {
    state.fineStep = e.shiftKey;
    keysDown.delete(e.code);

    if (e.code === 'KeyV' && state.isVenting) {
      state.isVenting = false;
      emit('ventChange', { isVenting: false });
    }
  }

  function init(canvasElement) {
    canvas = canvasElement || document.getElementById('stage');
    if (!canvas) return false;

    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return true;
  }

  function destroy() {
    if (canvas) {
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('wheel', handleWheel);
    }
    window.removeEventListener('pointerup', handlePointerUp);
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('keyup', handleKeyUp);
    keysDown.clear();
  }

  return {
    state,
    init,
    destroy,
    on,
    setStationCount,
    setHoveredStation,
    selectStation,
    cycleStation,
  };
})();
