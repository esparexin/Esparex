import { durations } from './durations';

export const motion = {
  keyframes: {
    shake: {
      '0%, 100%': { transform: 'translateX(0)' },
      '25%': { transform: 'translateX(-4px)' },
      '50%': { transform: 'translateX(4px)' },
      '75%': { transform: 'translateX(-4px)' },
    },
    'reveal-up': {
      from: { opacity: '0', transform: 'translateY(10px)' },
      to: { opacity: '1', transform: 'translateY(0)' },
    }
  },
  animation: {
    shake: `shake ${durations.slow} ease-in-out`,
    'reveal-up': `reveal-up ${durations.slowPlus} ease-out forwards`,
  }
};

// Motion / Animation duration tokens

export const nativeMotion = {
  duration: {
    75: 75,
    100: Number.parseInt(durations.fast, 10),
    150: Number.parseInt(durations.fastPlus, 10),
    200: Number.parseInt(durations.normal, 10),
    300: Number.parseInt(durations.keyboard, 10),
    500: Number.parseInt(durations.slowPlus, 10),
    700: Number.parseInt(durations.spinFast, 10),
    1000: 1000,
  },
  easing: {
    linear: 'linear',
    easeIn: 'ease-in',
    easeOut: 'ease-out',
    easeInOut: 'ease-in-out',
  },
};
