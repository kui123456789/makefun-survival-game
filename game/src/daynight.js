// Emberwild — the clock: a 150-second day, daylight then night, and the
// light level every other system reads (rendering, wolves, warmth).
import { CONFIG } from './config.js';
import { clampNumber } from './random.js';

export function createDayNight() {
  return {
    timeOfDay: 0.12, // 0..1 across one full day; 0 = dawn
    dayCount: 1,
    raining: false,
    rainAmount: 0,
  };
}

// Advance the clock by dt seconds. Returns 'dawn' / 'dusk' on phase change.
export function advanceDayNight(clock, dt) {
  const cycle = CONFIG.dayLengthSeconds + CONFIG.nightLengthSeconds;
  const before = clock.timeOfDay;
  clock.timeOfDay += dt / cycle;
  let event = null;
  if (clock.timeOfDay >= 1) {
    clock.timeOfDay -= 1;
    clock.dayCount += 1;
    event = 'dawn';
    clock.raining = Math.random() < CONFIG.rainChancePerDay;
    clock.rainAmount = clock.raining ? 0.5 + Math.random() * 0.5 : 0;
  }
  const dayFraction = CONFIG.dayLengthSeconds / cycle;
  if (before < dayFraction && clock.timeOfDay >= dayFraction) event = 'dusk';
  return event;
}

export function isNight(clock) {
  const dayFraction = CONFIG.dayLengthSeconds / cycleLength();
  return clock.timeOfDay >= dayFraction;
}

export function cycleLength() {
  return CONFIG.dayLengthSeconds + CONFIG.nightLengthSeconds;
}

// 1 = full noon sun, 0 = deep night. Smooth ramps at dawn and dusk.
export function daylightLevel(clock) {
  const dayFraction = CONFIG.dayLengthSeconds / cycleLength();
  const t = clock.timeOfDay;
  if (t < 0.06) return clampNumber(t / 0.06, 0.15, 1); // dawn ramp
  if (t < dayFraction - 0.06) return 1;
  if (t < dayFraction) return clampNumber(1 - (t - (dayFraction - 0.06)) / 0.06, 0.12, 1);
  if (t < dayFraction + 0.05) return 0.12; // dusk settles into night
  if (t > 0.96) return clampNumber(0.12 + ((t - 0.96) / 0.04) * 0.25, 0.12, 0.4);
  return 0.12;
}

export function phaseName(clock) {
  const dayFraction = CONFIG.dayLengthSeconds / cycleLength();
  const t = clock.timeOfDay;
  if (t < 0.06) return 'Dawn';
  if (t < dayFraction - 0.08) return 'Day';
  if (t < dayFraction) return 'Dusk';
  if (t < dayFraction + 0.1) return 'Night falls';
  return 'Night';
}

// Clock-hand angle for the HUD sun/moon dial: 0 = top (dawn), clockwise.
export function clockDialAngle(clock) {
  return -Math.PI / 2 + clock.timeOfDay * Math.PI * 2;
}
