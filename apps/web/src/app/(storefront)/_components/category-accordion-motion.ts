// A critically damped spring. Carry both position and velocity into the next
// target so interrupted expansions never restart or bounce past their bounds.
const frequency = 9;

export type Expansion = { position: number; velocity: number };

export function advanceExpansion({ position, velocity }: Expansion, target: 0 | 1, seconds: number): Expansion {
  const distance = position - target;
  const slope = velocity + frequency * distance;
  const decay = Math.exp(-frequency * seconds);
  const next = target + (distance + slope * seconds) * decay;
  const speed = (velocity - frequency * slope * seconds) * decay;

  return Math.abs(next - target) < 0.00025 && Math.abs(speed) < 0.0025
    ? { position: target, velocity: 0 }
    : { position: next, velocity: speed };
}
