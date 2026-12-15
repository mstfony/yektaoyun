// Hedef fabrikası: gerçekçi insanlar (humans.js) ve araç/nesne hedefleri (props.js)
import { Human } from './humans.js';
import { Truck, Drone, Bomb, Steel } from './props.js';

export { loadHumans } from './humans.js';

export function createActor(game, spec) {
  switch (spec.type) {
    case 'drone': return new Drone(game, spec);
    case 'truck': return new Truck(game, spec);
    case 'bomb': return new Bomb(game, spec);
    case 'steel': return new Steel(game, spec);
    default: return new Human(game, spec);
  }
}
