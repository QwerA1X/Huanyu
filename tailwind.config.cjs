const withOpacity = (variableName) => ({ opacityValue }) => {
  if (opacityValue !== undefined) {
    return `rgb(var(${variableName}) / ${opacityValue})`;
  }
  return `rgb(var(${variableName}))`;
};

module.exports = {
  content: [
    './index.html',
    './index.tsx',
    './App.tsx',
    './components/**/*.{ts,tsx}',
    './hooks/**/*.{ts,tsx}',
    './ui/**/*.{ts,tsx}'
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // 极简现代 UI 颜色 (--ui-* 变量)
        'ui-base':          withOpacity('--ui-bg-base'),
        'ui-elevated':      withOpacity('--ui-bg-elevated'),
        'ui-overlay':       withOpacity('--ui-bg-overlay'),
        'ui-border':        withOpacity('--ui-border-default'),
        'ui-border-light':  withOpacity('--ui-border-subtle'),
        'ui-border-strong': withOpacity('--ui-border-strong'),
        'ui-text':          withOpacity('--ui-text-primary'),
        'ui-text-secondary':withOpacity('--ui-text-secondary'),
        'ui-text-muted':    withOpacity('--ui-text-tertiary'),
        'ui-accent':        withOpacity('--ui-accent'),
        'ui-accent-hover':  withOpacity('--ui-accent-hover'),
        'ui-accent-muted':  withOpacity('--ui-accent-muted'),
        // 语义色
        'ui-success': withOpacity('--ui-success'),
        'ui-warning': withOpacity('--ui-warning'),
        'ui-danger':  withOpacity('--ui-danger'),
        'ui-info':    withOpacity('--ui-info')
      },
      fontFamily: {
        sans: ['"Noto Sans SC"', 'Microsoft YaHei', 'sans-serif'],
        display: ['"LXGW WenKai"', 'cursive'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'Liberation Mono', 'Courier New', 'monospace']
      },
      animation: {
        glitch: 'glitch 1s linear infinite',
        'slide-in': 'slideIn 0.3s ease-out forwards',
        fadeIn: 'fadeIn 0.3s ease-out forwards',
        marquee: 'marquee 60s linear infinite',
        'marquee-linear': 'marqueeLinear var(--marquee-duration, 36s) linear infinite'
      },
      keyframes: {
        slideIn: {
          '0%': { transform: 'translateX(-20px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' }
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' }
        },
        marquee: {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(-100%)' }
        },
        marqueeLinear: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' }
        },
        glitch: {
          '0%': { transform: 'translate(0)' },
          '20%': { transform: 'translate(-2px, 2px)' },
          '40%': { transform: 'translate(-2px, -2px)' },
          '60%': { transform: 'translate(2px, 2px)' },
          '80%': { transform: 'translate(2px, -2px)' },
          '100%': { transform: 'translate(0)' }
        }
      }
    }
  }
};
