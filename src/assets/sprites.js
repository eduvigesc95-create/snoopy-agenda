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
import letters from './snoopy-letters.png';
import studio from './snoopy-studio.png';
import curious from './snoopy-curious.png';
import glasses from './snoopy-glasses.png';
import sleepy from './snoopy-sleepy.png';
import spa from './snoopy-spa.png';
import water from './snoopy-water.png';
import soda from './snoopy-soda.png';
import fire from './snoopy-fire.png';
import walk from './snoopy-walk.png';
import matcha from './snoopy-matcha.png';
import cloud from './snoopy-cloud.png';
import peach from './snoopy-peach.png';
import lemon from './snoopy-lemon.png';
import stargazer from './snoopy-stargazer.png';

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
  letters,
  studio,
  curious,
  glasses,
  sleepy,
  spa,
  water,
  soda,
  fire,
  walk,
  matcha,
  cloud,
  peach,
  lemon,
  stargazer,
};

export function resolveSprite(val) {
  if (!val) return heart;
  if (SPRITES[val]) return SPRITES[val];
  // Backward compatibility with legacy '/assets/snoopy-*.png' stored in localStorage
  const match = String(val).match(/snoopy-([a-z]+)\.png/);
  if (match && SPRITES[match[1]]) return SPRITES[match[1]];
  return val;
}
