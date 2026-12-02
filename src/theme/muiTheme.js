import { createTheme } from '@mui/material/styles';

export function buildMuiTheme(mode = 'light') {
  const isDark = mode === 'dark';

  return createTheme({
    palette: {
      mode,
      primary: {
        main: '#0A5D5D',
        light: '#128282',
        dark: '#063F3F',
        contrastText: '#FFFFFF',
      },
      secondary: {
        main: '#FFB703',
        light: '#FFD15C',
        dark: '#D99B00',
        contrastText: '#0F172A',
      },
      warning: {
        main: '#FB8500',
      },
      background: {
        default: isDark ? '#0B1416' : '#F8F9FA',
        paper: isDark ? '#111E22' : '#FFFFFF',
      },
    },
    shape: {
      borderRadius: 12,
    },
    typography: {
      fontFamily: "'Inter', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
      button: {
        textTransform: 'none',
        fontWeight: 600,
      },
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 10,
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 14,
            backgroundImage: 'none',
          },
        },
      },
    },
  });
}
