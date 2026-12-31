import classic from './snoopy-classic.png';
import heart from './snoopy-heart.png';
import headphones from './snoopy-headphones.png';
import balloon from './snoopy-balloon.png';
import coffee from './snoopy-coffee.png';
import laptop from './snoopy-laptop.png';
import painter from './snoopy-painter.png';
import reading from './snoopy-reading.png';
import moon from './snoopy-moon.png';
import cape from './snoopy-cape.png';
import surfer from './snoopy-surfer.png';

export const SPRITES = {
  classic,
  heart,
  headphones,
  balloon,
  coffee,
  laptop,
  painter,
  reading,
  moon,
  cape,
  surfer,
};

export function resolveSprite(val) {
  if (!val) return heart;
  if (SPRITES[val]) return SPRITES[val];
  // Backward compatibility with legacy '/assets/snoopy-*.png' stored in localStorage
  const match = String(val).match(/snoopy-([a-z]+)\.png/);
  if (match && SPRITES[match[1]]) return SPRITES[match[1]];
  return val;
}
