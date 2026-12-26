import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState, useRef } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
  Alert,
  TextInput,
  Share,
  StatusBar as RNStatusBar,
  Image,
  Linking,
  Modal,
  LayoutAnimation,
  RefreshControl,
  ActivityIndicator,
  Animated,
  Easing,
} from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { createTables, db } from './database/database';
import { ThemeProvider, useTheme } from './hooks/useTheme';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, secureToken } from './services/api';
import { bandService } from './services/bandService';
import { songService } from './services/songService';
import { setlistService } from './services/setlistService';
import { musiciansService } from './services/musiciansService';
import { settingsService } from './services/settingsService';

// Componentes
import SongListItem from './components/SongListItem';
import SetlistCard from './components/SetlistCard';
import LoginScreen from './components/LoginScreen';
import ProfileScreen from './components/ProfileScreen';
import NetworkScreen from './components/NetworkScreen';
import NetworkComingSoon from './components/NetworkComingSoon';
import SettingsModal from './components/SettingsModal';
import SyncModal from './components/SyncModal';
import ShareQrModal from './components/ShareQrModal';
import ShareOptionsModal from './components/ShareOptionsModal';
import ImportOptionsModal from './components/ImportOptionsModal';
import BandModal from './components/BandModal';
import PublishBandModal from './components/PublishBandModal';
import SongModal from './components/SongModal';
import SongDetailScreen from './components/SongDetailScreen';
import SetlistDetailScreen from './components/SetlistDetailScreen';
import BandDetailScreen from './components/BandDetailScreen';
import SetlistModal from './components/SetlistModal';
import SetlistDetailModal from './components/SetlistDetailModal';
import PerformanceMode from './components/PerformanceMode';
import ImportModal from './components/ImportModal';
import FeatureTutorialModal from './components/FeatureTutorialModal';
import OnboardingGuideOverlay from './components/OnboardingGuideOverlay';
import ContextualHelpModal, { HelpIconButton, TourSpot } from './components/ContextualHelpModal';
import SplashScreen from './components/SplashScreen';
import MusicianProfileModal from './components/MusicianProfileModal';
import BandProfileModal from './components/BandProfileModal';
import ShareAgendaModal from './components/ShareAgendaModal';
import YearPickerModal from './components/YearPickerModal';
import { LanguageProvider, useLanguage } from './hooks/useLanguage';

const THEME_COLORS = [
  '#0ea5e9', '#8b5cf6', '#3b82f6', '#10b981', '#ec4899', '#ef4444',
  '#f97316', '#06b6d4', '#0d9488', '#f59e0b', '#6366f1', '#d946ef',
  '#84cc16', '#475569', '#38bdf8', '#0284c7', '#14b8a6', '#f43f5e',
  '#a855f7', '#e11d48', '#fbbf24', '#22c55e', '#1e293b', '#a1a1aa'
];


function SyncLoadingSpinner({ percent, colors, isDark }) {
  const spinAnim = React.useRef(new Animated.Value(0)).current;
  const pulseAnim = React.useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    const spin = Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 1300,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.96,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    spin.start();
    pulse.start();
    return () => {
      spin.stop();
      pulse.stop();
    };
  }, []);

  const spinInterpolation = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const reverseSpinInterpolation = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['360deg', '0deg'],
  });

  return (
    <View style={{ width: 130, height: 130, justifyContent: 'center', alignItems: 'center', marginBottom: 22 }}>
      {/* Soft glowing aura behind the spinner */}
      <Animated.View
        style={{
          position: 'absolute',
          width: 126,
          height: 126,
          borderRadius: 63,
          backgroundColor: colors.primary + '15',
          transform: [{ scale: pulseAnim }],
        }}
      />

      {/* Counter-rotating subtle dashed ring */}
      <Animated.View
        style={{
          position: 'absolute',
          width: 126,
          height: 126,
          borderRadius: 63,
          borderWidth: 1.5,
          borderColor: colors.primary + '35',
          borderStyle: 'dashed',
          transform: [{ rotate: reverseSpinInterpolation }],
        }}
      />

      {/* Main spinning ring with styled gradient-fade arcs */}
      <Animated.View
        style={{
          position: 'absolute',
          width: 114,
          height: 114,
          borderRadius: 57,
          borderWidth: 3.5,
          borderTopColor: colors.primary,
          borderRightColor: colors.primary + '99',
          borderBottomColor: colors.primary + '20',
          borderLeftColor: 'transparent',
          transform: [{ rotate: spinInterpolation }],
        }}
      />

      {/* Center circle with percentage */}
      <View
        style={{
          width: 86,
          height: 86,
          borderRadius: 43,
          backgroundColor: isDark ? '#141419' : '#ffffff',
          borderWidth: 1.5,
          borderColor: colors.primary + '40',
          justifyContent: 'center',
          alignItems: 'center',
          shadowColor: colors.primary,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.18,
          shadowRadius: 10,
          elevation: 4,
        }}
      >
        <Text style={{ fontSize: 22, fontWeight: '900', color: colors.primary, letterSpacing: -0.5 }}>
          {percent || 0}%
        </Text>
        <Text style={{ fontSize: 9, fontWeight: '800', color: colors.primary + 'b0', letterSpacing: 1.2, marginTop: -1 }}>
          SYNC
        </Text>
      </View>
    </View>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <ThemeProvider>
        <MainApp />
      </ThemeProvider>
    </LanguageProvider>
  );
}

const isFutureDate = (dateStr) => {
  if (!dateStr) return false;
  const clean = dateStr.trim();
  
  // Format: DD/MM/YYYY or DD/MM/YY
  const dmyRegex = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/;
  const match = clean.match(dmyRegex);
  if (match) {
    const day = parseInt(match[1], 10);
    const month = parseInt(match[2], 10) - 1;
    let year = parseInt(match[3], 10);
    if (year < 100) {
      year += 2000;
    }
    const parsedDate = new Date(year, month, day, 23, 59, 59);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return parsedDate >= today;
  }

  // Format: YYYY-MM-DD
  const ymdRegex = /^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/;
  const matchYmd = clean.match(ymdRegex);
  if (matchYmd) {
    const year = parseInt(matchYmd[1], 10);
    const month = parseInt(matchYmd[2], 10) - 1;
    const day = parseInt(matchYmd[3], 10);
    const parsedDate = new Date(year, month, day, 23, 59, 59);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return parsedDate >= today;
  }

  try {
    const d = new Date(clean);
    if (!isNaN(d.getTime())) {
      d.setHours(23, 59, 59);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return d >= today;
    }
  } catch (e) {}

  return false;
};

const getFormattedDateBadge = (dateStr, lang) => {
  if (!dateStr || !dateStr.trim()) return { day: '--', month: '---' };
  const clean = dateStr.trim();
  let day = '';
  let monthNum = 0;
  
  if (clean.includes('-')) {
    const parts = clean.split('-');
    if (parts.length === 3) {
      day = parseInt(parts[2], 10);
      monthNum = parseInt(parts[1], 10) - 1;
    }
  }
  
  if (clean.includes('/')) {
    const parts = clean.split('/');
    if (parts.length === 3) {
      day = parseInt(parts[0], 10);
      monthNum = parseInt(parts[1], 10) - 1;
    }
  }
  
  if (!day) return { day: '--', month: '---' };
  
  const monthsPT = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
  const monthsEN = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const monthsES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
  
  let months = monthsPT;
  if (lang === 'en') months = monthsEN;
  if (lang === 'es') months = monthsES;
  
  return { day: String(day).padStart(2, '0'), month: months[monthNum] || '---' };
};

const getMonthYearHeader = (dateStr, lang = 'pt') => {
  if (!dateStr || !dateStr.trim()) return lang === 'en' ? 'OTHER' : lang === 'es' ? 'OTROS' : 'OUTROS';
  const clean = dateStr.trim();
  let year = '';
  let monthNum = -1;

  if (clean.includes('-')) {
    const parts = clean.split('-');
    if (parts.length === 3) {
      year = parts[0];
      monthNum = parseInt(parts[1], 10) - 1;
    }
  } else if (clean.includes('/')) {
    const parts = clean.split('/');
    if (parts.length === 3) {
      year = parts[2].length === 2 ? `20${parts[2]}` : parts[2];
      monthNum = parseInt(parts[1], 10) - 1;
    }
  }

  const monthsPt = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
  const monthsEn = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
  const monthsEs = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];

  const months = lang === 'en' ? monthsEn : lang === 'es' ? monthsEs : monthsPt;

  if (monthNum >= 0 && monthNum < 12 && year) {
    return `${months[monthNum]} ${year}`;
  }
  return lang === 'en' ? 'EVENTS' : lang === 'es' ? 'EVENTOS' : 'EVENTOS';
};

const getMonthInfo = (dateStr, lang = 'pt') => {
  if (!dateStr || !dateStr.trim()) return { name: lang === 'en' ? 'OTHER' : lang === 'es' ? 'OTROS' : 'OUTROS', year: 0, index: -1 };
  const clean = dateStr.trim();
  let year = 0;
  let monthNum = -1;

  if (clean.includes('-')) {
    const parts = clean.split('-');
    if (parts.length === 3) {
      year = parseInt(parts[0], 10);
      monthNum = parseInt(parts[1], 10) - 1;
    }
  } else if (clean.includes('/')) {
    const parts = clean.split('/');
    if (parts.length === 3) {
      let yStr = parts[2];
      if (yStr.length === 2) yStr = `20${yStr}`;
      year = parseInt(yStr, 10);
      monthNum = parseInt(parts[1], 10) - 1;
    }
  }

  const monthsPt = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
  const monthsEn = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
  const monthsEs = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];

  const months = lang === 'en' ? monthsEn : lang === 'es' ? monthsEs : monthsPt;

  if (monthNum >= 0 && monthNum < 12 && year) {
    return { name: `${months[monthNum]} ${year}`, year, index: monthNum };
  }
  return { name: lang === 'en' ? 'OTHER' : lang === 'es' ? 'OTROS' : 'OUTROS', year: 0, index: -1 };
};

const getBandInitials = (name) => {
  if (!name || !name.trim()) return '?';
  const words = name.trim().split(/\s+/);
  const initials = words.map(w => w[0]).join('').toUpperCase();
  return initials.slice(0, 3);
};

const getFeaturesList = (lang) => {
  if (lang === 'en') {
    return [
      {
        id: 'multiband',
        icon: 'people-outline',
        title: 'Multi-Band Management',
        subtitle: 'Register your bands with photo/logo and manage setlists and repertoires for each project.',
        steps: [
          'On the Home screen, tap "NEW BAND" to register a new band or music project.',
          'Enter the band name and choose a custom photo/logo from your device gallery.',
          'Tap on any band card in the top carousel to select it as the active band.',
          'Selecting a band automatically filters only the setlists and songs linked to it.'
        ],
        proTip: 'You can quickly switch between active bands anytime by tapping their logo in the top carousel.'
      },
      {
        id: 'repertoire',
        icon: 'musical-notes-outline',
        title: 'Structured Song Repertoire',
        subtitle: 'Store lyrics, chords, tabs, duration, and reference links neatly organized.',
        steps: [
          'In the "Songs" tab, tap the "+" button to add a new song to your collection.',
          'Fill in Song Title, Original Artist, Duration, and comma-separated tags/styles.',
          'Paste or write Lyrics, Chords, and Guitar Tabs in their dedicated tabs.',
          'Add quick reference links (YouTube, Spotify, etc.) for fast lookup while practicing.'
        ],
        proTip: 'Use smart search by title, artist, or combined tags to find any song in milliseconds.'
      },
      {
        id: 'performance',
        icon: 'desktop-outline',
        title: 'Live Performance Stage Mode',
        subtitle: 'Full-screen stage prompter with autoscroll, chords/lyrics viewer, and marquee header.',
        steps: [
          'On any Setlist card, tap the "STAGE MODE" button.',
          'The screen will stay awake and enter a distraction-free high-contrast view.',
          'Switch between Lyrics, Chords, and Tabs with the top square toggle buttons.',
          'Activate Autoscroll (speed button) for automatic chord scrolling while you play.',
          'Use the large bottom arrows (◀ ▶) to move to the next or previous song with a quick tap.'
        ],
        proTip: 'Tap the center counter (e.g. 01 / 15) to open the entire song list and jump directly to any song.'
      },
      {
        id: 'rehearsal',
        icon: 'clipboard-outline',
        title: 'Smart Rehearsal Evaluation',
        subtitle: 'Evaluate rehearsal song performance with colors (green/yellow/red) and custom notes.',
        steps: [
          'Create a setlist with type "REHEARSAL".',
          'On the expanded card or in the rehearsal screen, tap the song number (01, 02...) to set its status:',
          '🟢 Green: Ready / Approved for live shows.',
          '🟡 Yellow: Review specific passages or transitions.',
          '🔴 Red: Needs more practice and adjustments.',
          'For Yellow and Red, enter inline rehearsal notes to remember what to fix.'
        ],
        proTip: 'Evaluation statuses update in real time with haptic feedback and persist in your setlist history.'
      },
      {
        id: 'export_share',
        icon: 'share-social-outline',
        title: 'Sharing, Exporting & Backup',
        subtitle: 'Generate formatted Word (.doc) files, share setlist codes, and backup all your data safely.',
        steps: [
          'On any Setlist card, tap "Export .DOC" to generate a clean 2-column Word document with band header.',
          'Tap "Share" to send the setlist JSON code so another band member can import it into their app.',
          'In the About tab, tap "BACKUP ALL" to save your entire database (bands, songs, and setlists) into a secure file.',
          'Use "RESTORE BACKUP" to recover all your data instantly when changing devices or reinstalling the app.'
        ],
        proTip: 'The generated .doc file opens cleanly on MS Word, Google Docs, and mobile office apps.'
      },
      {
        id: 'customization',
        icon: 'globe-outline',
        title: 'Themes, Colors & Languages',
        subtitle: 'Customize light/dark modes, premium primary/secondary color palettes, and languages.',
        steps: [
          'Tap the gear / palette icon on the top header.',
          'Switch between Dark Mode and Light Mode.',
          'Pick your favorite primary color (Blue, Purple, Red, Green, Orange, etc.) and secondary accent.',
          'Change language between Portuguese, English, and Spanish instantly.'
        ],
        proTip: 'Dark mode saves battery during live performances and reduces stage glare.'
      },
      {
        id: 'favorites',
        icon: 'star-outline',
        title: 'Pinned Favorites',
        subtitle: 'Star your most important setlists and songs to pin them automatically to the top.',
        steps: [
          'Tap the star icon (★) on any Setlist card or Song row.',
          'Favorited items jump straight to the "Favorites" section at the top of the list.',
          'Easily unstar items anytime by tapping the star again.'
        ],
        proTip: 'Pin your upcoming gig setlist so you never have to scroll to find it on show night.'
      },
      {
        id: 'tags_filters',
        icon: 'pricetag-outline',
        title: 'Multi-Tag Smart Filters',
        subtitle: 'Tag songs by genre, mood, or decade and filter by combining up to 3 tags simultaneously.',
        steps: [
          'When editing a song, type multiple tags separated by commas (e.g. "rock, 80s, acoustic").',
          'In the Songs tab or Setlist screen, tap tag chips in the carousel to filter.',
          'Combine up to 3 tags at once (e.g. "rock" + "80s") to narrow down your search.'
        ],
        proTip: 'Tap an active tag chip again to deselect it.'
      },
      {
        id: 'drag_reorder',
        icon: 'move-outline',
        title: 'Drag & Drop Reordering',
        subtitle: 'Reorder songs smoothly with spring physics, haptics, and 1-tap nudge arrows.',
        steps: [
          'Open Setlist editor (REPERTOIRE tab).',
          'Press and hold the drag handle (☰) to drag any song to a new position.',
          'Or tap the compact arrow buttons (▲ ▼) for precise 1-tap moving.',
          'Song numbers (01, 02, 03...) update in real time dynamically.'
        ],
        proTip: 'The reordered order is saved automatically when you save the setlist.'
      },
      {
        id: 'pauses_notes',
        icon: 'create-outline',
        title: 'Pauses & Stage Note Slides',
        subtitle: 'Insert countdown intermission pauses and full-screen stage notes into your setlist.',
        steps: [
          'In Setlist editor, tap "+ PAUSE" or "+ NOTE".',
          'Pause: Set an intermission break with countdown timer (e.g. 15 min break).',
          'Note: Add transition reminders, spoken cues, or instrument change notes.',
          'In Stage Mode, pauses and notes appear as dedicated highlight screens.'
        ],
        proTip: 'Pauses do not disrupt the contiguous numbering of your actual songs (e.g. 01, 02, [PAUSE], 03).'
      },
    ];
  }

  if (lang === 'es') {
    return [
      {
        id: 'multiband',
        icon: 'people-outline',
        title: 'Gestión Multibandas',
        subtitle: 'Registre sus bandas con foto/logo y gestione los setlists y repertorios de cada proyecto.',
        steps: [
          'En la pantalla de Inicio, toca en "NUEVA BANDA" para registrar tu grupo o proyecto musical.',
          'Agrega el nombre de la banda y elige una foto/logo personalizado de tu galería.',
          'Toca la tarjeta de la banda en el carrusel superior para seleccionarla como activa.',
          'Al seleccionar una banda, la app filtra automáticamente solo los setlists y canciones vinculados a ella.'
        ],
        proTip: 'Puedes cambiar de banda activa en cualquier momento tocando su logo en el carrusel superior.'
      },
      {
        id: 'repertoire',
        icon: 'musical-notes-outline',
        title: 'Repertorio y Canciones Estructuradas',
        subtitle: 'Guarde letras, acordes, tablaturas, duración y enlaces de apoyo organizadamente.',
        steps: [
          'En la pestaña "Canciones", toca el botón "+" para registrar una nueva canción.',
          'Completa Nombre de la canción, Banda Original, Duración y etiquetas/estilos separados por comas.',
          'Agrega Letras, Acordes y Tablaturas en sus pestañas dedicadas.',
          'Inserta enlaces útiles (YouTube, Spotify, etc.) para consulta y estudio rápido.'
        ],
        proTip: 'Usa la búsqueda inteligente por título, artista o etiquetas combinadas para encontrar cualquier canción en milisegundos.'
      },
      {
        id: 'performance',
        icon: 'desktop-outline',
        title: 'Modo Escenario (En Vivo)',
        subtitle: 'Visualizador de escenario en pantalla completa con desplazamiento automático y acordes/letras.',
        steps: [
          'En la tarjeta del setlist, toca el botón "MODO ESCENARIO".',
          'La pantalla se mantendrá encendida sin apagarse durante la presentación.',
          'Alterna entre Letra, Acordes o Tablatura con los botones superiores.',
          'Activa el Autoscroll (botón de velocidad) para desplazamiento automático de acordes mientras tocas.',
          'Usa las flechas inferiores grandes (◀ ▶) para avanzar o retroceder canciones con un toque rápido.'
        ],
        proTip: 'Toca el contador central (ej: 01 / 15) para abrir la lista del repertorio y saltar a cualquier canción.'
      },
      {
        id: 'rehearsal',
        icon: 'clipboard-outline',
        title: 'Ensayos Inteligentes con Colores',
        subtitle: 'Evalúa el desempeño de las canciones en el ensayo con colores (verde/amarillo/rojo) y notas.',
        steps: [
          'Crea un setlist con tipo "ENSAYO".',
          'En la tarjeta expandida o en la pantalla de ensayo, toca el número de la canción (01, 02...) para evaluar el status:',
          '🟢 Verde: Canción lista/aprobada para el show.',
          '🟡 Amarillo: Revisar pasajes o partes específicas.',
          '🔴 Rojo: Necesita más ensayo y ajustes.',
          'Para amarillo y rojo, ingresa notas de ensayo para registrar lo que debe corregirse.'
        ],
        proTip: 'Las evaluaciones se guardan en el historial del setlist para el próximo ensayo.'
      },
      {
        id: 'export_share',
        icon: 'share-social-outline',
        title: 'Compartir, Exportar y Respaldo',
        subtitle: 'Genere archivos Word (.doc) formateados, comparta setlists y haga copia de seguridad completa.',
        steps: [
          'En la tarjeta del setlist, toca "Exportar .DOC" para generar un archivo Word en 2 columnas con encabezado.',
          'Toca el botón "Compartir" para enviar el código JSON del setlist y permitir que otro músico lo importe en su app.',
          'En la pestaña Acerca de, toca "RESPALDO TOTAL" para guardar toda la base de datos (bandas, canciones y setlists) en un archivo seguro.',
          'Usa el botón "RESTAURAR RESPALDO" para recuperar todos tus datos al cambiar de teléfono o reinstalar la app.'
        ],
        proTip: 'El archivo .doc se abre limpiamente en MS Word, Google Docs y apps de móvil.'
      },
      {
        id: 'customization',
        icon: 'globe-outline',
        title: 'Temas, Colores e Idiomas',
        subtitle: 'Personaliza modo claro/oscuro, paletas de colores premium e idiomas.',
        steps: [
          'Toca el ícono de engranaje / paleta en el encabezado superior.',
          'Elige entre Modo Oscuro y Modo Claro.',
          'Selecciona tu color primario favorito y color secundario.',
          'Alterna el idioma entre Portugués, Inglés y Español al instante.'
        ],
        proTip: 'El modo oscuro ahorra batería en el escenario y mejora el contraste con poca luz.'
      },
      {
        id: 'favorites',
        icon: 'star-outline',
        title: 'Fijados y Favoritos',
        subtitle: 'Marca tus setlists y canciones con estrella para fijarlos en la parte superior.',
        steps: [
          'Toca el ícono de estrella (★) en cualquier tarjeta de setlist o fila de canción.',
          'Los elementos favoritos suben automáticamente a la sección superior.',
          'Desmarca tocando la estrella nuevamente cuando desees.'
        ],
        proTip: 'Fija el setlist del próximo show para tenerlo siempre a mano.'
      },
      {
        id: 'tags_filters',
        icon: 'pricetag-outline',
        title: 'Filtros por Múltiples Etiquetas',
        subtitle: 'Categoriza canciones por etiquetas y filtra combinando hasta 3 simultáneamente.',
        steps: [
          'Al registrar canciones, escribe etiquetas/estilos separados por comas (ej: "rock, 80s, acustico").',
          'En la pestaña de Canciones o en la pantalla de Setlist, toca las etiquetas para filtrar.',
          'Combina hasta 3 etiquetas a la vez para afinar tu búsqueda.'
        ],
        proTip: 'Toca una etiqueta seleccionada nuevamente para desmarcarla.'
      },
      {
        id: 'drag_reorder',
        icon: 'move-outline',
        title: 'Reordenación por Arrastre',
        subtitle: 'Reorganiza canciones arrastrando suavemente o con botones de flecha de 1 toque.',
        steps: [
          'Abre la edición del setlist (pestaña REPERTORIO).',
          'Mantén presionado y arrastra el ícono (☰) a la nueva posición.',
          'O toca las flechas (▲ ▼) para mover la canción 1 posición arriba o abajo.',
          'La numeración (01, 02, 03...) se actualiza en tiempo real.'
        ],
        proTip: 'El nuevo orden se guarda automáticamente al guardar el setlist.'
      },
      {
        id: 'pauses_notes',
        icon: 'create-outline',
        title: 'Pausas y Notas en el Roteiro',
        subtitle: 'Inserta descansos con temporizador y avisos de escenario en tu setlist.',
        steps: [
          'En el editor del setlist, toca "+ PAUSA" o "+ NOTA".',
          'Pausa: Define un intervalo con cuenta regresiva (ej: 15 min de descanso).',
          'Nota: Inserta avisos de voz, cambios de afinación o transiciones en el show.',
          'En el Modo Escenario, las pausas y notas aparecen como pantallas destacadas.'
        ],
        proTip: 'Las pausas no alteran la numeración consecutiva de tus canciones (ej: 01, 02, [PAUSA], 03).'
      },
    ];
  }

  // Padrão: Português (PT)
  return [
    {
      id: 'multiband',
      icon: 'people-outline',
      title: 'Gestão Multibandas',
      subtitle: 'Cadastre suas bandas com foto/logo e gerencie os roteiros e repertórios de cada projeto.',
      steps: [
        'Na tela inicial (Início), toque em "NOVA BANDA" para cadastrar seu grupo ou projeto musical.',
        'Adicione o nome da banda e escolha uma foto/logo personalizada da sua galeria.',
        'Toque no card da banda no carrossel do topo para selecioná-la como ativa.',
        'Ao selecionar uma banda, o app filtra automaticamente apenas os setlists e músicas vinculados a ela.'
      ],
      proTip: 'Você pode alternar entre seus diferentes projetos musicais a qualquer momento tocando na foto da banda no topo.'
    },
    {
      id: 'repertoire',
      icon: 'musical-notes-outline',
      title: 'Repertório e Músicas Estruturadas',
      subtitle: 'Guarde letras, cifras, tablaturas, duração e links de apoio de forma organizada.',
      steps: [
        'Na aba "Músicas", toque no botão "+" para cadastrar uma nova música no acervo.',
        'Preencha Nome da música, Banda Original, Duração e tags/estilos separados por vírgula.',
        'Cole ou digite Letra, Cifra e Tablatura nas abas correspondentes.',
        'Insira links úteis (YouTube, Spotify, etc.) para consulta e estudo rápido da banda.'
      ],
      proTip: 'Use o campo de busca inteligente por título, artista ou tags combinadas para encontrar qualquer música em milissegundos.'
    },
    {
      id: 'performance',
      icon: 'desktop-outline',
      title: 'Modo Palco (Live Performance)',
      subtitle: 'Visualizador de palco em tela cheia com rolagem automática, cifras/letras e letreiro dinâmico.',
      steps: [
        'No card da setlist, toque no botão "MODO PALCO".',
        'A tela entrará em visualização cheia e não apagará durante o show.',
        'Alterne entre Letra, Cifra ou Tablatura nos botões superiores.',
        'Ative o Autoscroll (botão de velocidade) para rolagem automática das cifras enquanto você toca.',
        'Use as setas inferiores grandes (◀ ▶) para avançar ou retroceder as músicas com um toque rápido.'
      ],
      proTip: 'Toque no contador central inferior (ex: 01 / 15) para abrir a lista completa do roteiro e pular diretamente para qualquer música.'
    },
    {
      id: 'rehearsal',
      icon: 'clipboard-outline',
      title: 'Ensaios Inteligentes com Cores',
      subtitle: 'Avalie o desempenho das músicas no ensaio com cores (verde/amarelo/vermelho) e observações.',
      steps: [
        'Crie uma setlist escolhendo o tipo "ENSAIO".',
        'No card expandido ou na tela de ensaio, toque no número da música (01, 02...) para avaliar o status:',
        '🟢 Verde: Música pronta/aprovada para o show.',
        '🟡 Amarelo: Revisar passagens ou partes específicas.',
        '🔴 Vermelho: Precisa de mais ensaio e ajustes.',
        'Ao selecionar amarelo ou vermelho, um campo de anotação de ensaio aparecerá para registrar o que precisa ser corrigido.'
      ],
      proTip: 'Essas avaliações ficam salvas no histórico do setlist para acompanhamento no próximo ensaio da banda.'
    },
    {
      id: 'export_share',
      icon: 'share-social-outline',
      title: 'Compartilhamento, Exportação e Backup',
      subtitle: 'Gere arquivos Word (.doc) formatados, compartilhe setlists e faça backup total dos seus dados.',
      steps: [
        'No card da setlist, toque no botão "Exportar .DOC" para gerar um arquivo Word pronto em 2 colunas com o cabeçalho da banda.',
        'Toque no botão de "Compartilhar" para enviar o código JSON da setlist e permitir que outro músico importe no app dele.',
        'Na aba Sobre, toque em "BACKUP TOTAL" para salvar todo o banco de dados (bandas, músicas e setlists) em um arquivo seguro.',
        'Use o botão "RESTAURAR BACKUP" para recuperar seus dados instantaneamente ao trocar de aparelho ou reinstalar o app.'
      ],
      proTip: 'O arquivo .doc gerado abre perfeitamente no Word, Google Docs e aplicativos de celular sem corrupção.'
    },
    {
      id: 'customization',
      icon: 'globe-outline',
      title: 'Temas, Cores e Idiomas',
      subtitle: 'Alterne entre Modo Escuro/Claro, escolha paletas de cores primárias e secundárias e idiomas.',
      steps: [
        'Toque no ícone de engrenagem / paleta no cabeçalho superior.',
        'Escolha entre Modo Escuro (Dark) e Modo Claro (Light).',
        'Selecione sua cor primária favorita (Azul, Roxo, Vermelho, Verde, Laranja, etc.) e cor secundária.',
        'Alterne o idioma do aplicativo entre Português, Inglês ou Espanhol.'
      ],
      proTip: 'O tema escuro economiza bateria no palco e melhora o contraste sob iluminação de show.'
    },
    {
      id: 'favorites',
      icon: 'star-outline',
      title: 'Fixados e Favoritos',
      subtitle: 'Marque setlists e músicas com estrela para mantê-los sempre fixados no topo.',
      steps: [
        'Toque no ícone de estrela (★) no card de qualquer setlist ou linha de música.',
        'Os itens favoritados sobem automaticamente para a seção do topo "Favoritas".',
        'Músicas e setlists com estrela têm prioridade na visualização.'
      ],
      proTip: 'Use favoritos para manter a setlist do próximo show sempre à mão no topo da tela.'
    },
    {
      id: 'tags_filters',
      icon: 'pricetag-outline',
      title: 'Filtros Avançados por Múltiplas Tags',
      subtitle: 'Cadastre músicas com múltiplas tags por vírgula e filtre combinando até 3 tags simultâneas.',
      steps: [
        'Ao cadastrar músicas, digite tags/estilos separados por vírgula (ex: "rock, nacional, 80s").',
        'Na aba de Músicas ou na tela de Setlist, toque nas tags do carrossel para filtrar.',
        'Você pode combinar até 3 tags simultâneas para encontrar exatamente o que precisa (ex: "rock" + "nacional").'
      ],
      proTip: 'Toque novamente em uma tag selecionada para desmarcá-la.'
    },
    {
      id: 'drag_reorder',
      icon: 'move-outline',
      title: 'Reordenação por Arraste (Drag & Drop)',
      subtitle: 'Organize a ordem das músicas no setlist arrastando suavemente ou com botões de 1 toque.',
      steps: [
        'Abra a edição de uma setlist (aba ROTEIRO).',
        'Segure e arraste qualquer música pelo ícone de três barras (☰) para a nova posição.',
        'Ou toque nas setas compactas (▲ ▼) para mover a música 1 posição acima ou abaixo com precisão de 1 toque.',
        'A numeração (01, 02, 03...) se reorganiza automaticamente em tempo real.'
      ],
      proTip: 'Arraste suavemente para cima ou para baixo; a reordenação é salva automaticamente ao salvar a setlist.'
    },
    {
      id: 'pauses_notes',
      icon: 'create-outline',
      title: 'Pausas e Linhas de Anotação no Roteiro',
      subtitle: 'Adicione intervalos com contagem regressiva e avisos especiais de palco diretamente no setlist.',
      steps: [
        'No editor da setlist, toque em "+ PAUSA" ou "+ ANOTAÇÃO".',
        'Pausa: Define um intervalo com cronômetro regressivo (ex: 15 min de intervalo no show).',
        'Anotação: Insere um recado, aviso de fala ou lembrete de transição (ex: "Fala do Vocalista", "Trocar Guitarra").',
        'No Modo Palco, pausas e anotações aparecem como telas especiais de destaque.'
      ],
      proTip: 'Pausas não alteram a contagem contígua das músicas (ex: 01, 02, [PAUSA], 03).'
    },
  ];
};

function MainApp() {
  const { colors, themeMode, primaryColor, secondaryColor, setThemePreferences } = useTheme();
  const { t, language, setLanguage, reloadStoredLanguage } = useLanguage();
  const isDark = colors.isDark;

  // Estados de navegação e abas
  const [currentTab, setCurrentTab] = useState('home');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [socialView, setSocialView] = useState('feed'); // 'feed' | 'profile'
  const [userProfile, setUserProfile] = useState(null); // 'home' | 'songs' | 'setlists'
  const [selectedBandId, setSelectedBandId] = useState(null);
  const [showStats, setShowStats] = useState(false);
  const [statsBandId, setStatsBandId] = useState(null);
  const [showOfflineSocialModal, setShowOfflineSocialModal] = useState(false);
  const [showMigrationAuthModal, setShowMigrationAuthModal] = useState(false);
  const [showMigrationProgressModal, setShowMigrationProgressModal] = useState(false);
  const [migrationProgress, setMigrationProgress] = useState({
    current: 0,
    total: 0,
    percent: 0,
    songName: '',
    completed: false,
    count: 0,
    error: null,
  });

  // Estados dos dados
  const [bands, setBands] = useState([]);
  const [songs, setSongs] = useState([]);
  const [allSongsUnfiltered, setAllSongsUnfiltered] = useState([]);
  const [showPastSetlists, setShowPastSetlists] = useState(false);
  const [expandedPastMonths, setExpandedPastMonths] = useState([]);
  const [selectedHomeEventYear, setSelectedHomeEventYear] = useState(new Date().getFullYear());
  const [showHomeYearPicker, setShowHomeYearPicker] = useState(false);
  const [showHomeRevenue, setShowHomeRevenue] = useState(false);
  const [showWebEditorCard, setShowWebEditorCard] = useState(false);
  const [showBackupCard, setShowBackupCard] = useState(false);
  const [showAboutCard, setShowAboutCard] = useState(false);
  const [showThemeCard, setShowThemeCard] = useState(false);
  const [showLanguageCard, setShowLanguageCard] = useState(false);
  const [setlists, setSetlists] = useState([]);
  const [songStyles, setSongStyles] = useState([]); // Lista de gêneros/estilos existentes para filtros
  const [dbReady, setDbReady] = useState(false);
  const [splashFinished, setSplashFinished] = useState(false);
  const [refreshingBands, setRefreshingBands] = useState(false);
  const [refreshingSongs, setRefreshingSongs] = useState(false);
  const [onlineSongs, setOnlineSongs] = useState([]);

  const mapCloudSong = (cs) => {
    let parsedLinks = [];
    if (cs.linksJson) {
      try {
        parsedLinks = typeof cs.linksJson === 'string' ? JSON.parse(cs.linksJson) : cs.linksJson;
        if (!Array.isArray(parsedLinks)) parsedLinks = [];
      } catch (e) {
        parsedLinks = [];
      }
    } else if (Array.isArray(cs.links)) {
      parsedLinks = cs.links;
    }
    return {
      ...cs,
      id: cs.id,
      cloudSongId: cs.id,
      isOnlineSong: true,
      name: cs.name || '',
      originalBand: cs.originalBand || '',
      style: cs.style || '',
      duration: cs.duration || '',
      lyrics: cs.lyrics || '',
      chords: cs.chords || '',
      tabs: cs.tabs || '',
      defaultView: cs.defaultView || 'chords',
      scrollSpeed: cs.scrollSpeed || 'none',
      isFavorite: Boolean(cs.isFavorite),
      links: parsedLinks
    };
  };

  const filterAndSortSongList = (list, query, styles, sortBy, sortOrder) => {
    let result = Array.isArray(list) ? [...list] : [];
    const q = (query || '').trim().toLowerCase();
    if (q) {
      result = result.filter(s =>
        (s.name || '').toLowerCase().includes(q) ||
        (s.originalBand || '').toLowerCase().includes(q) ||
        (s.style || '').toLowerCase().includes(q)
      );
    }
    if (Array.isArray(styles) && styles.length > 0) {
      result = result.filter(s => {
        const sStyle = (s.style || '').toLowerCase();
        return styles.some(tag => sStyle.includes(String(tag).toLowerCase()));
      });
    }
    const dir = sortOrder === 'desc' ? -1 : 1;
    result.sort((a, b) => {
      const favA = a.isFavorite ? 1 : 0;
      const favB = b.isFavorite ? 1 : 0;
      if (favA !== favB) return favB - favA;
      const fieldA = ((sortBy === 'band' ? a.originalBand : a.name) || '').toLowerCase();
      const fieldB = ((sortBy === 'band' ? b.originalBand : b.name) || '').toLowerCase();
      if (fieldA < fieldB) return -1 * dir;
      if (fieldA > fieldB) return 1 * dir;
      return ((a.name || '').toLowerCase()).localeCompare((b.name || '').toLowerCase());
    });
    return result;
  };

  const handleRefreshSongs = async () => {
    setRefreshingSongs(true);
    try {
      await reloadAllData(isLoggedIn);
    } catch (e) {
      console.log('Error refreshing songs:', e);
    } finally {
      setRefreshingSongs(false);
    }
  };
  const [cloudBandsMap, setCloudBandsMap] = useState({});
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);
  const [bandLastViewedMap, setBandLastViewedMap] = useState({});

  // Convites Recebidos de Bandas / Projetos
  const [receivedInvites, setReceivedInvites] = useState([]);
  const [inviteReplies, setInviteReplies] = useState({});

  // Estados de busca e filtros
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStyles, setSelectedStyles] = useState([]); // Array de tags selecionadas (máx 3)
  const [showStyleFilters, setShowStyleFilters] = useState(false); // Olho de exibição dos filtros de tags
  const [selectedSetlistType, setSelectedSetlistType] = useState(''); // '' | 'show' | 'ensaio'
  const [songSortBy, setSongSortBy] = useState('band'); // 'name' | 'band'
  const [songSortOrder, setSongSortOrder] = useState('asc'); // 'asc' | 'desc'

  // Modais de visibilidade
  const [showBandModal, setShowBandModal] = useState(false);
  const [showSongModal, setShowSongModal] = useState(false);
  const [showSetlistModal, setShowSetlistModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showPerformanceMode, setShowPerformanceMode] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showImportSongModal, setShowImportSongModal] = useState(false);
  const [showImportBackupModal, setShowImportBackupModal] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [showShareQrModal, setShowShareQrModal] = useState(false);
  const [showShareOptionsModal, setShowShareOptionsModal] = useState(false);
  const [showImportOptionsModal, setShowImportOptionsModal] = useState(false);
  const [importOptionsType, setImportOptionsType] = useState('song');
  const [shareOptionsItem, setShareOptionsItem] = useState(null);
  const [shareQrItem, setShareQrItem] = useState(null);
  const [selectedTutorialFeature, setSelectedTutorialFeature] = useState(null);
  const [showOnboardingGuide, setShowOnboardingGuide] = useState(false);
  const [onboardingInitialStage, setOnboardingInitialStage] = useState('language');
  const [helpTopic, setHelpTopic] = useState(null);
  const [hideFinancialValues, setHideFinancialValues] = useState(true);
  const [showHomeFinances, setShowHomeFinances] = useState(false);
  const [selectedMusicianProfile, setSelectedMusicianProfile] = useState(null);
  const [showMusicianProfileModal, setShowMusicianProfileModal] = useState(false);
  const [selectedBandProfile, setSelectedBandProfile] = useState(null);
  const [showBandProfileModal, setShowBandProfileModal] = useState(false);
  const [showShareHomeAgendaModal, setShowShareHomeAgendaModal] = useState(false);
  const [showPublishBandModal, setShowPublishBandModal] = useState(false);
  const [selectedBandForPublish, setSelectedBandForPublish] = useState(null);
  const [onlineEvents, setOnlineEvents] = useState([]);
  const [syncingBandsMap, setSyncingBandsMap] = useState({});
  const [failedBandImages, setFailedBandImages] = useState({});
  const [syncProgress, setSyncProgress] = useState({ current: 0, total: 0, percent: 0, bandName: '' });

  // Estados de edição / item ativo
  const [editingBand, setEditingBand] = useState(null);
  const [editingSong, setEditingSong] = useState(null);
  const [activeSongDetail, setActiveSongDetail] = useState(null);
  const [editingFromPerformance, setEditingFromPerformance] = useState(false);
  const [editingSetlist, setEditingSetlist] = useState(null);
  const [activeSetlist, setActiveSetlist] = useState(null);
  const [activeSetlistDetail, setActiveSetlistDetail] = useState(null);
  const [activeBandDetail, setActiveBandDetail] = useState(null);
  const [editingSongFromBandDetail, setEditingSongFromBandDetail] = useState(null);
  const [editingSetlistFromBandDetail, setEditingSetlistFromBandDetail] = useState(null);
  const [editingSongFromSetlistDetail, setEditingSongFromSetlistDetail] = useState(null);

  const [expandedSongIds, setExpandedSongIds] = useState([]);
  const [expandedSetlistIds, setExpandedSetlistIds] = useState([]);
  const [showPrimaryColorSheet, setShowPrimaryColorSheet] = useState(false);
  const [showSecondaryColorSheet, setShowSecondaryColorSheet] = useState(false);

  const handleToggleExpandSong = (songId) => {
    if (expandedSongIds.includes(songId)) {
      setExpandedSongIds(expandedSongIds.filter(id => id !== songId));
    } else {
      if (expandedSongIds.length >= 2) {
        setExpandedSongIds([...expandedSongIds.slice(1), songId]);
      } else {
        setExpandedSongIds([...expandedSongIds, songId]);
      }
    }
  };

  const handleToggleExpandSetlist = (setlistId) => {
    if (expandedSetlistIds.includes(setlistId)) {
      setExpandedSetlistIds(expandedSetlistIds.filter(id => id !== setlistId));
    } else {
      if (expandedSetlistIds.length >= 2) {
        setExpandedSetlistIds([...expandedSetlistIds.slice(1), setlistId]);
      } else {
        setExpandedSetlistIds([...expandedSetlistIds, setlistId]);
      }
    }
  };

  useEffect(() => {
    initializeApp();
  }, []);

  // Logado: a API é a referência. Avisa quando uma alteração não pôde ser salva na nuvem.
  const reloadAllDataRef = useRef(null);
  useEffect(() => {
    const unsubscribe = bandService.onCloudCommit((evt) => {
      if (!evt.ok) {
        Alert.alert(
          t('cloudSaveFailedTitle'),
          evt.reverted ? t('cloudSaveRevertedMsg') : t('cloudSavePendingMsg')
        );
      }
      if (evt.reverted && reloadAllDataRef.current) {
        reloadAllDataRef.current(true);
      }
    });
    return unsubscribe;
  }, [t]);

  const initializeApp = async () => {
    try {
      console.log('Inicializando banco de dados...');
      await createTables();
      console.log('Banco de dados inicializado com sucesso.');

      if (typeof reloadStoredLanguage === 'function') {
        await reloadStoredLanguage();
      }

      // Verifica se é o primeiro acesso do usuário para abrir a escolha de idioma + tour guiado
      try {
        const doneSql = await settingsService.getSetting('onboardingCompletedV1', null);
        const doneAsync = await AsyncStorage.getItem('bandlink_onboarding_v1');
        if (doneSql !== 'true' && doneAsync !== 'true') {
          setOnboardingInitialStage('language');
          setShowOnboardingGuide(true);
        }
      } catch (onbErr) {}

      let userIsAuthenticated = false;
      try {
        const token = await secureToken.get('jwt_token');
        if (token) {
          try {
            let b64 = (token.split('.')[1] || '').replace(/-/g, '+').replace(/_/g, '/');
            while (b64.length % 4 !== 0) b64 += '=';
            const payload = JSON.parse(atob(b64));
            if (payload.exp && payload.exp * 1000 > Date.now()) {
              userIsAuthenticated = true;
              setIsLoggedIn(true);
            } else {
              await secureToken.remove('jwt_token');
              await AsyncStorage.removeItem('user_info');
              setIsLoggedIn(false);
            }
          } catch (decodeErr) {
            await secureToken.remove('jwt_token');
            await AsyncStorage.removeItem('user_info');
            setIsLoggedIn(false);
          }
        } else {
          setIsLoggedIn(false);
        }
      } catch (authErr) {
        setIsLoggedIn(false);
      }

      // Se deslogado, recarrega estritamente conteúdo offline (SQLite) sem upar ou buscar nada na nuvem
      await reloadAllData(userIsAuthenticated);

      // Auto-sync de bandas apenas se expressamente autenticado
      if (userIsAuthenticated) {
        setIsCloudSyncing(true);
        setSyncProgress({ current: 0, total: 0, percent: 0, bandName: '' });
        bandService.syncAllUserBandsFromCloud(false, (progressInfo) => {
          if (typeof progressInfo === 'object') {
            const { bandId, isSyncing, current, total, percent, bandName } = progressInfo;
            setSyncProgress({ current, total, percent, bandName: bandName || '' });
            setSyncingBandsMap(prev => {
              const next = { ...prev };
              if (isSyncing) next[String(bandId)] = true;
              else delete next[String(bandId)];
              return next;
            });
          }
        }).then(() => {
          reloadAllData(true);
        }).catch(e => {
          console.log('Error auto-syncing bands on startup:', e);
          reloadAllData(true);
        }).finally(() => {
          setIsCloudSyncing(false);
          setSyncProgress({ current: 0, total: 0, percent: 100, bandName: '' });
        });

        try {
          const isComp = await AsyncStorage.getItem('user_profile_completed');
          if (isComp !== 'true') {
            const cached = await AsyncStorage.getItem('user_profile_cache');
            if (cached) {
              const parsed = JSON.parse(cached);
              if (parsed.city && parsed.city.trim()) {
                await AsyncStorage.setItem('user_profile_completed', 'true');
              } else {
                await AsyncStorage.removeItem('user_profile_completed');
                setSocialView('profile');
              }
            } else {
              setSocialView('profile');
            }
          }
        } catch (e) {}
      }

      // Inicialização concluída: libera a splash de forma suave e rápida
      setTimeout(() => setDbReady(true), 350);
    } catch (error) {
      console.error('Erro na inicialização do aplicativo:', error);
      setDbReady(true);
    }
  };

  const reloadSeqRef = useRef(0);
  const reloadAllData = async (forceOnline = null) => {
    const mySeq = ++reloadSeqRef.current;
    reloadAllDataRef.current = reloadAllData;
    try {
      // Limpeza de duplicadas em background sem bloquear o carregamento principal da tela
      setTimeout(() => {
        if (typeof songService.cleanDuplicateSongs === 'function') {
          Promise.resolve(songService.cleanDuplicateSongs()).catch(() => {});
        }
      }, 1500);
      const hasValidToken = await api.isLoggedIn();
      const isOnline = forceOnline !== null ? (forceOnline && hasValidToken) : (isLoggedIn && hasValidToken);
      let rawBands = await bandService.getAll();

      let allSongs = [];
      let allSongsUnfilteredData = [];
      let allStyles = [];

      // Se logado, atualiza bandas da nuvem, eventos e songbook online da API
      if (isOnline) {
        try {
          const cloudBands = await api.getMyCloudBands();
          if (Array.isArray(cloudBands)) {
            const cbMap = {};
            for (const cb of cloudBands) {
              if (cb && cb.id) cbMap[cb.id] = cb;
            }
            setCloudBandsMap(cbMap);

            for (const cb of cloudBands) {
              const localMatch = (rawBands || []).find(b =>
                (b.cloudId && String(b.cloudId) === String(cb.id)) ||
                (b.name && cb.name && b.name.trim().toLowerCase() === cb.name.trim().toLowerCase())
              );
              if (localMatch) {
                await bandService.updateCloudInfo(localMatch.id, cb.id, localMatch.hasLocalChanges ? (localMatch.cloudVersion || 0) : (cb.version || 1), cb.updatedAt || new Date().toISOString(), cb.isNetworkVisible, false);
                if (cb.syncDataJson) {
                  await bandService.updateBandSyncDataJson(localMatch.id, cb.syncDataJson);
                  localMatch.syncDataJson = cb.syncDataJson;
                }
                localMatch.name = cb.name || localMatch.name;
                localMatch.cloudId = cb.id;
                localMatch.isLeader = cb.isLeader;
                localMatch.membersCount = cb.membersCount || localMatch.membersCount;
                localMatch.city = cb.city || localMatch.city;
                localMatch.state = cb.state || localMatch.state;
                localMatch.country = cb.country || localMatch.country;
                localMatch.genres = cb.genresJson || cb.genre || localMatch.genres;
                const cloudImg = cb.imageUri || (cb.syncDataJson ? (() => { try { return JSON.parse(cb.syncDataJson)?.band?.imageUri; } catch(e){ return null; } })() : null);
                if (cloudImg) {
                  let needsCloudImg = !localMatch.imageUri;
                  if (!needsCloudImg && localMatch.imageUri.startsWith('file://')) {
                    try {
                      if (Platform.OS !== 'web' && FileSystem) {
                        const check = await FileSystem.getInfoAsync(localMatch.imageUri);
                        if (!check.exists) needsCloudImg = true;
                      }
                    } catch {
                      needsCloudImg = true;
                    }
                  }
                  if (needsCloudImg) {
                    localMatch.imageUri = cloudImg;
                    try {
                      await db.runAsync('UPDATE my_bands SET imageUri = ? WHERE id = ?;', [cloudImg, localMatch.id]);
                    } catch (imgErr) {}
                  }
                }
              } else {
                try {
                  const cloudImg = cb.imageUri || (cb.syncDataJson ? (() => { try { return JSON.parse(cb.syncDataJson)?.band?.imageUri; } catch(e){ return null; } })() : null);
                  const createdId = await bandService.insert(
                    cb.name || 'Minha Banda',
                    cloudImg || null,
                    '',
                    '',
                    cb.bandType || 'cover',
                    cb.bandType === 'autoral' ? 0 : 1,
                    cb.bandType === 'autoral' ? 1 : 0,
                    cb.city || '',
                    cb.state || '',
                    cb.country || 'Brasil',
                    cb.genresJson || cb.genre || '[]',
                    '{}',
                    cb.instagram || '',
                    cb.youtube || '',
                    cb.spotify || '',
                    '',
                    '',
                    cb.publicSlug || cb.username || '',
                    true // skipLog = true to avoid fake activity logs on reload
                  );
                  await bandService.updateCloudInfo(
                    createdId,
                    cb.id,
                    cb.version || 1,
                    cb.updatedAt || new Date().toISOString(),
                    cb.isNetworkVisible ? 1 : 0
                  );
                  if (cb.syncDataJson) {
                    await bandService.updateBandSyncDataJson(createdId, cb.syncDataJson);
                  }
                  rawBands.push({
                    id: createdId,
                    name: cb.name,
                    imageUri: cloudImg || null,
                    city: cb.city || '',
                    state: cb.state || '',
                    country: cb.country || 'Brasil',
                    bandType: cb.bandType || 'cover',
                    genres: cb.genresJson || cb.genre || '[]',
                    cloudId: cb.id,
                    cloudVersion: cb.version || 1,
                    syncDataJson: cb.syncDataJson || null,
                    isLeader: cb.isLeader,
                    membersCount: cb.membersCount || 0
                  });
                } catch (createErr) {
                  console.log('Error creating cloud band in reloadAllData:', createErr);
                }
              }
            }
            // Re-leitura garantida do SQLite após inserções/atualizações
            try {
              const refreshedBands = await bandService.getAll();
              if (Array.isArray(refreshedBands) && refreshedBands.length > 0) {
                rawBands = refreshedBands;
              }
            } catch (reReadErr) {}

            // Auto-sync em segundo plano de qualquer banda online que ainda não tenha dados locais completos
            const bandsNeedingPull = (rawBands || []).filter(b => b && b.cloudId && (!b.syncDataJson || b.cloudVersion === 0));
            if (bandsNeedingPull.length > 0) {
              setTimeout(async () => {
                for (const b of bandsNeedingPull) {
                  setSyncingBandsMap(prev => ({ ...prev, [String(b.id)]: true }));
                  try {
                    await bandService.pullBandFromCloud(b.id, cbMap[b.cloudId]);
                  } catch (e) {
                    console.log('Auto-pull band err:', e);
                  } finally {
                    setSyncingBandsMap(prev => {
                      const n = { ...prev };
                      delete n[String(b.id)];
                      return n;
                    });
                  }
                }
                await reloadAllData(true);
              }, 400);
            }
          }
        } catch (cloudBandErr) {
          console.log('Error refreshing cloud bands in App.js:', cloudBandErr);
        }

        try {
          const myOnlineEvents = await api.getEvents();
          if (Array.isArray(myOnlineEvents)) {
            setOnlineEvents(myOnlineEvents);
          }
        } catch (evErr) {
          console.log('Error refreshing online events in App.js:', evErr);
        }

        // Quando logado, o Songbook exibe exclusivamente o Songbook Online da conta
        let mappedOnlineSongs = [];
        try {
          const cloudSongs = await api.getSongs();
          if (Array.isArray(cloudSongs)) {
            mappedOnlineSongs = cloudSongs.map(mapCloudSong);
            await AsyncStorage.setItem('online_songs_cache', JSON.stringify(mappedOnlineSongs));
          }
        } catch (songErr) {
          console.log('Error refreshing cloud songs in App.js:', songErr);
          try {
            const cachedSongsStr = await AsyncStorage.getItem('online_songs_cache');
            if (cachedSongsStr) {
              mappedOnlineSongs = JSON.parse(cachedSongsStr);
            }
          } catch (cacheErr) {}
        }

        setOnlineSongs(mappedOnlineSongs);
        // Combina o Songbook Online com músicas do banco local para garantir resolução de músicas em setlists e repertórios de bandas
        let localSqliteSongs = [];
        try {
          localSqliteSongs = await songService.getAll();
        } catch (localSongErr) {}
        const combinedSongsList = [...mappedOnlineSongs];
        const existingSongKeys = new Set(
          mappedOnlineSongs.map(s => `${String(s.name || '').trim().toLowerCase()}|${String(s.originalBand || '').trim().toLowerCase()}`)
        );
        (localSqliteSongs || []).forEach(ls => {
          const key = `${String(ls.name || '').trim().toLowerCase()}|${String(ls.originalBand || '').trim().toLowerCase()}`;
          if (!existingSongKeys.has(key)) {
            existingSongKeys.add(key);
            combinedSongsList.push(ls);
          }
        });
        allSongsUnfilteredData = combinedSongsList;
        allSongs = filterAndSortSongList(mappedOnlineSongs, searchQuery, selectedStyles, songSortBy, songSortOrder);

        const styleSet = new Set();
        mappedOnlineSongs.forEach(s => {
          if (s.style) {
            s.style.split(',').forEach(tag => {
              const trimmed = tag.trim();
              if (trimmed) styleSet.add(trimmed);
            });
          }
        });
        allStyles = Array.from(styleSet).sort((a, b) => a.localeCompare(b));
      } else {
        // Quando deslogado, o Songbook exibe exclusivamente as músicas locais (SQLite)
        allSongs = await songService.getAll(searchQuery, selectedStyles, songSortBy, songSortOrder);
        allSongsUnfilteredData = await songService.getAll();
        allStyles = await songService.getStyles();
      }

      // Todas as bandas salvas no banco local SQLite devem sempre ser visíveis (tanto online quanto offline no palco)
      const visibleRawBands = rawBands || [];
      let rawSetlists = [];
      try {
        rawSetlists = await setlistService.getAll();
      } catch (slGetAllErr) {
        console.log('Error in setlistService.getAll:', slGetAllErr);
      }

      // Enriquecer bandas com estatísticas resumidas (repertório, integrantes, finanças)
      const allBands = await Promise.all(
        (visibleRawBands || []).map(async (b) => {
          try {
            const bSongs = await bandService.getBandSongs(b.id);
            const bMembers = await bandService.getBandMembers(b.id);
            const bFinances = await bandService.getBandFinances(b.id);
            let snap = null;
            if (b.syncDataJson) {
              try {
                snap = typeof b.syncDataJson === 'string' ? JSON.parse(b.syncDataJson) : b.syncDataJson;
              } catch (e) {}
            }
            const effSongs = (bSongs && bSongs.length > 0) ? bSongs : (Array.isArray(snap?.songs) ? snap.songs : []);
            const effMembers = (bMembers && bMembers.length > 0) ? bMembers : (Array.isArray(snap?.members) ? snap.members : []);
            const effFinances = (bFinances && bFinances.length > 0) ? bFinances : (Array.isArray(snap?.finances) ? snap.finances : []);
            const activeMembersCount = (effMembers || []).filter(m => {
              const st = String(m.status || '').toLowerCase();
              return st === 'active' || st === 'accepted' || (!st && st !== 'inactive' && st !== 'pending' && st !== 'rejected');
            }).length;
            return {
              ...b,
              imageUri: b.imageUri || snap?.band?.imageUri || null,
              city: b.city || snap?.band?.city || '',
              state: b.state || snap?.band?.state || '',
              country: b.country || snap?.band?.country || 'Brasil',
              genres: (b.genres && b.genres !== '[]') ? b.genres : (snap?.band?.genres || b.genres || '[]'),
              songsCount: effSongs ? effSongs.length : 0,
              membersCount: activeMembersCount || b.membersCount || 0,
              styles: Array.from(new Set((effSongs || []).flatMap(s => (s.style || '').split(',').map(tag => tag.trim()).filter(Boolean)))).slice(0, 3),
              finances: effFinances || [],
              songsList: effSongs || [],
              members: effMembers || []
            };
          } catch (e) {
            return b;
          }
        })
      );

      // Mapear cada setlist para carregar suas músicas associadas na ordem correta
      const fullSetlists = await Promise.all(
        (rawSetlists || []).map(async (sl) => {
          try {
            const slSongs = await setlistService.getSongsForSetlist(sl.id);
            return { ...sl, songs: slSongs };
          } catch (slSongErr) {
            return { ...sl, songs: [] };
          }
        })
      );

      // Função auxiliar para analisar datas de forma tolerante (DD/MM/YYYY, YYYY-MM-DD, DD/MM/YY)
      const parseToTimestamp = (dateStr) => {
        const clean = String(dateStr || '').trim();
        if (!clean) return 0;
        
        if (clean.includes('-')) {
          const parts = clean.split('-');
          if (parts.length === 3) {
            const yr = parseInt(parts[0], 10);
            const mo = parseInt(parts[1], 10) - 1;
            const dy = parseInt(parts[2], 10);
            const t = new Date(yr, mo, dy).getTime();
            return isNaN(t) ? 0 : t;
          }
        }
        
        if (clean.includes('/')) {
          const parts = clean.split('/');
          if (parts.length === 3) {
            const dy = parseInt(parts[0], 10);
            const mo = parseInt(parts[1], 10) - 1;
            let yr = parseInt(parts[2], 10);
            if (yr < 100) {
              yr += yr < 50 ? 2000 : 1900;
            }
            const t = new Date(yr, mo, dy).getTime();
            return isNaN(t) ? 0 : t;
          }
        }
        return 0;
      };

      // Ordenar setlists: Favoritos no topo, depois data decrescente (mais recente para mais antigo)
      fullSetlists.sort((a, b) => {
        const favA = a.isFavorite ? 1 : 0;
        const favB = b.isFavorite ? 1 : 0;
        if (favA !== favB) return favB - favA;

        const timeA = parseToTimestamp(a.date);
        const timeB = parseToTimestamp(b.date);
        if (timeA !== timeB) return timeB - timeA;

        return (b.id || 0) - (a.id || 0);
      });

      const validBandIds = new Set((visibleRawBands || []).map(b => b.id));
      const filteredSetlists = fullSetlists.filter(sl => {
        if (!isOnline) {
          return sl.myBandId && validBandIds.has(sl.myBandId);
        }
        return true;
      });

      // Evita que um recarregamento antigo (iniciado antes do sync) sobrescreva dados mais novos
      if (mySeq !== reloadSeqRef.current) return;
      setBands(allBands);
      setSongs(allSongs);
      setAllSongsUnfiltered(allSongsUnfilteredData);
      setSetlists(filteredSetlists);
      setSongStyles(allStyles);

      try {
        const cachedProfile = await AsyncStorage.getItem('user_profile_cache');
        const userInfo = await AsyncStorage.getItem('user_info');
        const savedDisplayName = await AsyncStorage.getItem('user_display_name');
        let profileObj = null;
        if (cachedProfile) {
          try { profileObj = JSON.parse(cachedProfile); } catch (e) {}
        } else if (userInfo) {
          try { profileObj = JSON.parse(userInfo); } catch (e) {}
        }
        if (savedDisplayName && profileObj) {
          profileObj.displayName = savedDisplayName;
        }
        if (profileObj) setUserProfile(profileObj);
      } catch (e) {}

      // Sincronizar activeSetlist para que mudanças feitas no Modo Palco reflitam na tela sem reiniciá-lo
      if (activeSetlist) {
        const updated = fullSetlists.find(s => s.id === activeSetlist.id);
        if (updated) {
          setActiveSetlist(updated);
        } else if (activeSetlist.id === undefined && activeSetlist.songs && activeSetlist.songs.length > 0) {
          // Caso seja uma música individual aberta em modo palco
          const updatedSong = allSongs.find(s => s.id === activeSetlist.songs[0].id);
          if (updatedSong) {
            setActiveSetlist({
              name: updatedSong.name,
              songs: [updatedSong]
            });
          }
        }
      }
      if (isOnline) {
        await loadReceivedInvites();
      } else {
        setReceivedInvites([]);
        setOnlineEvents([]);
        setCloudBandsMap({});
      }
    } catch (error) {
      console.error('Erro ao recarregar dados:', error);
    }
  };

  useEffect(() => {
    AsyncStorage.getItem('band_last_viewed_map').then(val => {
      if (val) {
        try {
          setBandLastViewedMap(JSON.parse(val));
        } catch (e) {}
      }
    }).catch(() => {});
  }, []);

  const markBandViewed = (bandId) => {
    if (!bandId) return;
    const now = Date.now();
    setBandLastViewedMap(prev => {
      const updated = { ...prev, [String(bandId)]: now };
      AsyncStorage.setItem('band_last_viewed_map', JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  };

  const handleOpenBand = (band) => {
    if (band && band.id) {
      markBandViewed(band.id);
    }
    setActiveBandDetail(band);
  };

  const hasBandTimelineNews = (band) => {
    if (!band) return false;
    try {
      const lastViewed = bandLastViewedMap[String(band.id)] || 0;

      // 1. Candidatos interessados que chegaram após a última visualização
      const candidateInterests = (receivedInvites || []).filter(ci => {
        const bId = ci.bandId || ci.band_id;
        const bName = ci.bandName || ci.band_name;
        return (bId && String(bId) === String(band.id)) ||
               (bName && band.name && bName.toLowerCase() === band.name.toLowerCase());
      });
      if (candidateInterests.length > 0) {
        if (!lastViewed) return true;
        const hasNewCandidates = candidateInterests.some(ci => {
          const t = ci.createdAt ? new Date(ci.createdAt).getTime() : 0;
          return t > lastViewed;
        });
        if (hasNewCandidates) return true;
      }

      // 2. Registros de atividades ou alterações recentes na banda
      let logs = [];
      if (band.syncDataJson) {
        try {
          const parsed = JSON.parse(band.syncDataJson);
          if (Array.isArray(parsed?.activityLogs)) logs = parsed.activityLogs;
        } catch (e) {}
      }
      // Filtrar logs irrelevantes para notificações (criação da banda e ações feitas pelo próprio usuário)
      const relevantLogs = (logs || []).filter(l => {
        if (!l) return false;
        if (l.actionType === 'created_band' || l.actionType === 'band_created') return false;
        if (l.authorName === 'Você') return false;
        return true;
      });

      if (relevantLogs.length > 0) {
        const lastLog = relevantLogs[0] || relevantLogs[relevantLogs.length - 1];
        if (lastLog?.createdAt) {
          const logTime = new Date(lastLog.createdAt).getTime();
          if (lastViewed && logTime > lastViewed) {
            return true;
          }
        }
      }

      // 3. Atualização pendente da nuvem
      const cloudBand = cloudBandsMap[band.cloudId] || cloudBandsMap[Number(band.cloudId)];
      const remoteVer = cloudBand ? (cloudBand.version || 0) : 0;
      const localVer = band.cloudVersion || 0;
      if (remoteVer > localVer) return true;
    } catch (e) {
      return false;
    }
    return false;
  };

  const getBandSyncStatus = (band) => {
    if (!band || !band.cloudId) {
      return {
        key: 'offline',
        label: t('offline') || 'Offline',
        color: colors.textMuted,
        bg: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
        icon: 'cloud-offline-outline'
      };
    }
    const cloudBand = cloudBandsMap[band.cloudId] || cloudBandsMap[Number(band.cloudId)];
    const remoteVer = cloudBand ? (cloudBand.version || 0) : 0;
    const localVer = band.cloudVersion || 0;

    if (remoteVer > localVer) {
      return {
        key: 'updateAvailable',
        label: t('updateAvailable') || 'Recebeu Atualização',
        color: colors.secondary || '#3b82f6',
        bg: (colors.secondary || '#3b82f6') + '20',
        icon: 'cloud-download-outline'
      };
    }

    if (band.hasLocalChanges === 1 || !band.lastSyncedAt) {
      return {
        key: 'pushPending',
        label: t('pushPending') || 'Enviar p/ Nuvem',
        color: '#f59e0b',
        bg: 'rgba(245, 158, 11, 0.18)',
        icon: 'cloud-upload-outline'
      };
    }

    return {
      key: 'synced',
      label: t('synced') || 'Sincronizada',
      color: colors.success || '#10b981',
      bg: (colors.success || '#10b981') + '20',
      icon: 'checkmark-circle-outline'
    };
  };

  const handleRefreshBands = async () => {
    setRefreshingBands(true);
    setIsCloudSyncing(true);
    setSyncProgress({ current: 0, total: 0, percent: 0, bandName: '' });
    try {
      const syncRes = await bandService.syncAllUserBandsFromCloud(true, (progressInfo) => {
        if (typeof progressInfo === 'object') {
          const { bandId, isSyncing, current, total, percent, bandName } = progressInfo;
          setSyncProgress({ current, total, percent, bandName: bandName || '' });
          setSyncingBandsMap(prev => {
            const next = { ...prev };
            if (isSyncing) next[String(bandId)] = true;
            else delete next[String(bandId)];
            return next;
          });
        }
      });
      await reloadAllData(true);
      if (syncRes && syncRes.count > 0) {
        Alert.alert(t('syncedTitle') || 'Sincronizado', `${syncRes.count} ${t('bands') || 'bandas'} sincronizadas com a nuvem!`);
      }
    } catch (e) {
      console.log('Error refreshing bands:', e);
    } finally {
      setRefreshingBands(false);
      setIsCloudSyncing(false);
      setSyncProgress({ current: 0, total: 0, percent: 100, bandName: '' });
    }
  };

  const loadReceivedInvites = async () => {
    try {
      const invs = await musiciansService.getInvitations();
      const userCachedStr = await AsyncStorage.getItem('user_profile_cache');
      const userInfoStr = await AsyncStorage.getItem('user_info');
      let currentUsername = (userProfile?.username || '').toLowerCase().replace(/^@+/, '').trim();
      if (!currentUsername && userCachedStr) {
        try { currentUsername = (JSON.parse(userCachedStr).username || '').toLowerCase().replace(/^@+/, '').trim(); } catch (e) {}
      }
      if (!currentUsername && userInfoStr) {
        try { currentUsername = (JSON.parse(userInfoStr).username || '').toLowerCase().replace(/^@+/, '').trim(); } catch (e) {}
      }

      // Filtrar: exibir SOMENTE convites direcionados ao usuário logado!
      // Se o usuário foi quem enviou o convite para outro músico, o convite NÃO deve aparecer para ele aceitar/recusar.
      const userInvites = (invs || []).filter(inv => {
        const invitedUser = String(inv.invitedUsername || '').toLowerCase().replace(/^@+/, '').trim();
        if (invitedUser === 'me' || invitedUser === 'you' || invitedUser === 'você' || invitedUser === 'voce') return true;
        if (currentUsername && invitedUser === currentUsername) return true;
        return false;
      });

      setReceivedInvites(userInvites);
    } catch (e) {
      console.error('Error loading received invites:', e);
    }
  };

  const handleAcceptInvite = async (invitation) => {
    try {
      const replyMsg = inviteReplies[invitation.id] || '';

      // Check if band already exists in user's bands
      const allBands = await bandService.getAll();
      let targetBand = allBands.find(b => 
        (invitation.bandId && b.id === invitation.bandId) ||
        (b.name && b.name.toLowerCase() === (invitation.bandName || '').toLowerCase())
      );

      let targetBandId;

      if (targetBand) {
        targetBandId = targetBand.id;
      } else {
        // Create the band in my_bands so user has full access
        targetBandId = await bandService.insert(
          invitation.bandName || 'Nova Banda',
          invitation.bandImage || '',
          new Date().getFullYear().toString(),
          '',
          'cover',
          1,
          0,
          invitation.city || 'São Paulo',
          invitation.state || 'SP',
          invitation.country || 'Brasil',
          JSON.stringify(invitation.genres || ['Rock', 'Indie', 'Pop'])
        );

        // Add band members:
        if (Array.isArray(invitation.members) && invitation.members.length > 0) {
          // Add all members specified in the invitation
          for (const m of invitation.members) {
            const isUser = m.status === 'pending' || m.username === 'me' || m.id === 'm4' || (m.name || '').toLowerCase() === 'você';
            const memberStatus = isUser ? 'active' : (m.status || 'active');
            const memberRole = isUser ? (invitation.role || m.role || 'Músico') : (m.role || 'Integrante');
            const memberName = isUser ? (invitation.invitedName || m.name || 'Você') : m.name;
            const memberUser = isUser ? (invitation.invitedUsername || m.username || 'me') : (m.username || '');
            const memberSince = (m.since && m.since !== 'Pendente') ? m.since : new Date().getFullYear().toString();
            await bandService.addBandMember(
              targetBandId,
              memberName,
              memberRole,
              m.phone || '',
              memberSince,
              '',
              memberStatus,
              '[]',
              memberUser
            );
          }
        } else {
          // 1. Inviter / Band Leader
          await bandService.addBandMember(
            targetBandId,
            invitation.senderName || 'Líder da Banda',
            'Líder / Guitarrista',
            '',
            new Date().getFullYear().toString(),
            '',
            'active',
            '[]',
            invitation.senderUsername || 'lider_banda'
          );

          // 2. Current User (You)
          await bandService.addBandMember(
            targetBandId,
            invitation.invitedName || 'Você',
            invitation.role || 'Músico',
            '',
            new Date().getFullYear().toString(),
            '',
            'active',
            '[]',
            invitation.invitedUsername || 'me'
          );
        }

        // Add initial repertoire from songs database
        const existingSongs = await songService.getAll();
        if (existingSongs && existingSongs.length > 0) {
          const songIds = existingSongs.slice(0, 4).map(s => s.id);
          await bandService.addSongsToBand(targetBandId, songIds);
        }

        // Add initial agenda item (show/setlist)
        try {
          const futureDate = new Date();
          futureDate.setDate(futureDate.getDate() + 14);
          const showDateStr = futureDate.toISOString().split('T')[0];
          await setlistService.insert(
            `Show de Estreia - ${invitation.bandName}`,
            'show',
            targetBandId,
            showDateStr,
            'Bar & Pub Rock',
            '1200',
            'Primeiro show oficial com a nova formação da banda!'
          );
        } catch (e) {}

        // Add initial financial entry
        try {
          await bandService.addFinancialEntry(
            targetBandId,
            'Cachê Show de Estreia',
            1200,
            'income',
            new Date().toISOString().split('T')[0],
            'pending',
            'Cachê previsto para o show de estreia'
          );
        } catch (e) {}
      }

      const now = new Date();
      const todayFormatted = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;

      // If invitation had a bandMemberId associated in database, activate it
      if (invitation.bandMemberId) {
        await bandService.updateMemberStatusAndReply(invitation.bandMemberId, 'active', replyMsg, todayFormatted);
      } else if (targetBandId) {
        // Fallback: locate member in band by username or name to ensure they are set to active
        try {
          const bMembers = await bandService.getBandMembers(targetBandId);
          const targetMember = bMembers.find(m => 
            (invitation.invitedUsername && m.username && m.username.toLowerCase() === invitation.invitedUsername.toLowerCase()) ||
            (invitation.invitedName && m.name && m.name.toLowerCase() === invitation.invitedName.toLowerCase()) ||
            (m.status === 'pending')
          );
          if (targetMember) {
            await bandService.updateMemberStatusAndReply(targetMember.id, 'active', replyMsg, todayFormatted);
          }
        } catch (err) {}
      }

      // Mark invitation as accepted
      await musiciansService.respondToInvitation(invitation.id, 'accepted', replyMsg);
      await reloadAllData();
      await loadReceivedInvites();

      // Find the accepted band to offer direct access
      const updatedBands = await bandService.getAll();
      const acceptedBand = updatedBands.find(b => b.id === targetBandId || (b.name && b.name.toLowerCase() === (invitation.bandName || '').toLowerCase()));

      Alert.alert(
        '🎉 Convite Aceito!',
        `Você agora faz parte da banda "${invitation.bandName}"! Você tem acesso completo ao repertório, integrantes, agenda e financeiro.`,
        [
          {
            text: 'Acessar Banda',
            onPress: () => {
              if (acceptedBand) {
                setActiveBandDetail(acceptedBand);
              }
            }
          }
        ]
      );
    } catch (err) {
      console.error('Erro ao aceitar convite:', err);
      Alert.alert('Erro', 'Não foi possível aceitar o convite.');
    }
  };

  const handleRejectInvite = (invitation) => {
    Alert.alert(
      'Recusar Convite',
      `Deseja realmente recusar o convite para a banda "${invitation.bandName}"? O card de convite será removido.`,
      [
        { text: 'Voltar', style: 'cancel' },
        {
          text: 'Recusar',
          style: 'destructive',
          onPress: async () => {
            try {
              // Delete the invitation so the card disappears ("some")
              await musiciansService.deleteInvitation(invitation.id);
              if (invitation.bandMemberId) {
                try {
                  await bandService.deleteBandMember(invitation.bandMemberId);
                } catch (e) {}
              }
              await loadReceivedInvites();
              await reloadAllData();
              Alert.alert('Convite Cancelado', `Você recusou o convite para a banda "${invitation.bandName}". O card foi removido.`);
            } catch (err) {
              console.error('Erro ao recusar convite:', err);
            }
          }
        }
      ]
    );
  };

  const handleDeleteInvite = async (inviteId) => {
    await musiciansService.deleteInvitation(inviteId);
    await loadReceivedInvites();
  };

  const handleOpenBandPublicProfile = (bandOrProject) => {
    if (!bandOrProject) return;
    if (showMusicianProfileModal) {
      setShowMusicianProfileModal(false);
    }
    const bName = bandOrProject.bandName || bandOrProject.name || '';
    
    // Check if it's already in user's bands
    const match = (bands || []).find(b =>
      (bandOrProject.bandId && b.id === bandOrProject.bandId) ||
      (bandOrProject.id && b.id === bandOrProject.id) ||
      (b.name && bName && b.name.toLowerCase() === bName.toLowerCase())
    );

    let bandData;
    if (match) {
      bandData = { ...match, ...bandOrProject, id: match.id, name: match.name, bandName: match.name };
    } else {
      bandData = {
        id: bandOrProject.bandId || bandOrProject.id,
        name: bName,
        bandName: bName,
        imageUri: bandOrProject.imageUri || bandOrProject.logo || bandOrProject.bandImage || '',
        bandImage: bandOrProject.imageUri || bandOrProject.logo || bandOrProject.bandImage || '',
        city: bandOrProject.city,
        state: bandOrProject.state,
        country: bandOrProject.country,
        genres: bandOrProject.genres || bandOrProject.styles || [],
        description: bandOrProject.description || '',
        members: bandOrProject.members || [],
        songs: bandOrProject.songs || [],
        schedule: bandOrProject.schedule || bandOrProject.agenda || []
      };
    }

    setSelectedBandProfile(bandData);
    setShowBandProfileModal(true);
  };

  // Recarregar músicas sempre que a busca, tags ou ordenação mudarem
  useEffect(() => {
    if (dbReady) {
      if (isLoggedIn) {
        setSongs(filterAndSortSongList(onlineSongs, searchQuery, selectedStyles, songSortBy, songSortOrder));
      } else {
        songService.getAll(searchQuery, selectedStyles, songSortBy, songSortOrder)
          .then(setSongs)
          .catch(console.error);
      }
    }
  }, [searchQuery, selectedStyles, songSortBy, songSortOrder, dbReady, isLoggedIn, onlineSongs]);

  // ===== AÇÕES BANDAS =====
  const handleSaveBand = async (bandData) => {
    try {
      let savedBandId = null;
      if (editingBand) {
        await bandService.update(
          editingBand.id,
          bandData.name,
          bandData.imageUri,
          bandData.startDate,
          bandData.endDate,
          bandData.bandType,
          bandData.isCover,
          bandData.isAutoral,
          bandData.city,
          bandData.state,
          bandData.country,
          bandData.genres,
          bandData.links,
          bandData.instagram,
          bandData.youtube,
          bandData.spotify,
          bandData.tiktok,
          bandData.facebook,
          bandData.publicSlug
        );
        savedBandId = editingBand.id;
      } else {
        savedBandId = await bandService.insert(
          bandData.name,
          bandData.imageUri,
          bandData.startDate,
          bandData.endDate,
          bandData.bandType,
          bandData.isCover,
          bandData.isAutoral,
          bandData.city,
          bandData.state,
          bandData.country,
          bandData.genres,
          bandData.links,
          bandData.instagram,
          bandData.youtube,
          bandData.spotify,
          bandData.tiktok,
          bandData.facebook,
          bandData.publicSlug
        );
      }
      await reloadAllData();
      setShowBandModal(false);
      setEditingBand(null);

      // Sincronizar na nuvem se a modalidade for online ou se já for banda online
      try {
        const logged = await api.isLoggedIn();
        if ((bandData.isOnline || editingBand?.cloudId) && logged && savedBandId) {
          bandService.syncBandToCloud(savedBandId, true).then(() => reloadAllData()).catch(() => {});
        }
      } catch (syncErr) {
        console.log('Auto-sync on save error:', syncErr);
      }
    } catch (error) {
      Alert.alert(t('error') || 'Erro', t('errorSavingBand') || 'Não foi possível salvar a banda.');
    }
  };

  const handleRequestPublishBand = (band) => {
    Alert.alert(
      t('syncBand') || 'Sincronizar Banda',
      `Deseja sincronizar a banda "${band.name}" para a nuvem?`,
      [
        { text: t('cancel') || 'Cancelar', style: 'cancel' },
        {
          text: t('syncBtn') || 'Sincronizar',
          onPress: async () => {
            const logged = await api.isLoggedIn();
            if (!logged) {
              Alert.alert(
                t('attention') || 'Atenção',
                'Você precisa estar conectado a uma conta para sincronizar esta banda com a nuvem.',
                [
                  { text: 'Cancelar', style: 'cancel' },
                  {
                    text: 'Fazer Login',
                    onPress: () => {
                      setCurrentTab('social');
                    }
                  }
                ]
              );
              return;
            }
            setSelectedBandForPublish(band);
            setShowPublishBandModal(true);
          }
        }
      ]
    );
  };

  const handleEditBand = (band) => {
    setEditingBand(band);
    setShowBandModal(true);
  };

  const handleDeleteBand = (bandTarget) => {
    const bandId = typeof bandTarget === 'object' ? bandTarget.id : bandTarget;
    const bandName = typeof bandTarget === 'object' ? bandTarget.name : 'esta banda';
    Alert.alert(
      t('confirmDeleteBandTitle') || 'Confirmar Exclusão',
      (t('confirmDeleteBandMsg') || 'Deseja realmente excluir a banda "{name}"? Todos os membros e lançamentos financeiros desta banda serão excluídos.').replace('{name}', bandName),
      [
        { text: t('cancel') || 'Cancelar', style: 'cancel' },
        {
          text: t('delete') || 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              await bandService.delete(bandId);
              if (activeBandDetail && activeBandDetail.id === bandId) {
                setActiveBandDetail(null);
              }
              if (selectedBandId === bandId) {
                setSelectedBandId(null);
              }
              await reloadAllData();
            } catch (err) {
              console.error('Error deleting band:', err);
              Alert.alert(t('error') || 'Erro', t('errorDeletingBand') || 'Não foi possível excluir a banda.');
            }
          },
        },
      ]
    );
  };

  // ===== AÇÕES MÚSICAS =====
  const handleSaveSong = async (songData) => {
    try {
      let songId;
      const targetId = songData.id || (editingSong && editingSong.id);
      let localId = null;

      // ── PRIORIDADE 1: SE LOGADO, PERSISTE DIRETO NA API (NUVEM) PRIMEIRO ──
      if (isLoggedIn) {
        const cloudPayload = {
          name: songData.name,
          originalBand: songData.originalBand || '',
          duration: songData.duration ? String(songData.duration) : '',
          style: songData.style || '',
          key: songData.key || null,
          bpm: songData.bpm ? parseInt(songData.bpm) : null,
          lyrics: songData.lyrics || '',
          chords: songData.chords || '',
          tabs: songData.tabs || '',
          linksJson: JSON.stringify(songData.links || []),
          isFavorite: Boolean(songData.isFavorite !== undefined ? songData.isFavorite : activeSongDetail?.isFavorite)
        };

        const isOnlineTarget = Boolean(songData.isOnlineSong || (targetId && (onlineSongs || []).some(os => String(os.id) === String(targetId))));
        const onlineIdToSync = isOnlineTarget ? targetId : null;

        if (api.syncSong) {
          const synced = await api.syncSong(cloudPayload, onlineIdToSync);
          songId = synced?.id || targetId;
        } else if (onlineIdToSync) {
          await api.updateSong(onlineIdToSync, cloudPayload);
          songId = onlineIdToSync;
        } else {
          const created = await api.createSong(cloudPayload);
          songId = created?.id;
        }
      }

      // ── PRIORIDADE 2: CÓPIA OFFLINE NO SQLITE (DEPOIS DA API) ──
      try {
        let existingLocal = null;
        if (targetId && typeof targetId === 'number') {
          existingLocal = await songService.getById(targetId);
        }
        if (!existingLocal && songData.name) {
          const allLocal = await songService.getAll();
          existingLocal = (allLocal || []).find(s => 
            s.name.trim().toLowerCase() === songData.name.trim().toLowerCase() &&
            (s.originalBand || '').trim().toLowerCase() === (songData.originalBand || '').trim().toLowerCase()
          );
        }

        if (existingLocal && existingLocal.id) {
          localId = existingLocal.id;
          await songService.update(
            localId,
            songData.name,
            songData.originalBand,
            songData.style,
            songData.lyrics,
            songData.chords,
            songData.tabs,
            songData.defaultView || existingLocal.defaultView || 'chords',
            songData.duration,
            songData.scrollSpeed || existingLocal.scrollSpeed || 'none'
          );
        } else {
          localId = await songService.insert(
            songData.name,
            songData.originalBand,
            songData.style,
            songData.lyrics,
            songData.chords,
            songData.tabs,
            songData.defaultView || 'chords',
            songData.duration,
            songData.scrollSpeed || 'none'
          );
        }
        if (localId && songData.links) {
          await songService.syncLinks(localId, songData.links);
        }
        if (!songId) songId = localId || targetId;
      } catch (localErr) {
        console.warn('Erro ao atualizar cópia local offline da música no SQLite:', localErr);
        if (!songId) songId = targetId;
      }

      // 3. Se a música pertence ou está sendo editada no contexto de uma banda, sincroniza com a banda
      const targetBand = editingSongFromBandDetail || activeBandDetail;
      if (targetBand && targetBand.id) {
        try {
          if (localId) {
            await bandService.addSongToBand(targetBand.id, localId);
          }
          if (targetBand.cloudId && isLoggedIn) {
            bandService.syncBandToCloud(targetBand.id, false).catch(err => console.warn('Sync band repertoire on song save:', err));
          }
        } catch (bandSongErr) {
          console.warn('Erro ao vincular música na banda:', bandSongErr);
        }
      }

      if (activeSetlist) {
        setActiveSetlist(prev => {
          if (!prev || !prev.songs) return prev;
          return {
            ...prev,
            songs: prev.songs.map(s => (s.id === songId ? { ...s, ...songData, id: songId } : s))
          };
        });
      }
      await reloadAllData();
      setShowSongModal(false);
      setEditingSong(null);
      setActiveSongDetail(null);
      if (editingFromPerformance) {
        setEditingFromPerformance(false);
        setShowPerformanceMode(true);
      } else if (editingSongFromSetlistDetail) {
        setActiveSetlistDetail(editingSongFromSetlistDetail);
        setEditingSongFromSetlistDetail(null);
      } else if (editingSongFromBandDetail) {
        setActiveBandDetail(editingSongFromBandDetail);
        setEditingSongFromBandDetail(null);
      }
    } catch (error) {
      Alert.alert(t('error') || 'Erro', t('errorSavingSong') || 'Não foi possível salvar a música.');
    }
  };

  const handleEditSong = (song) => {
    setActiveSongDetail(song);
  };

  const handleCloseSongDetail = () => {
    setActiveSongDetail(null);
    if (editingFromPerformance) {
      setEditingFromPerformance(false);
      setShowPerformanceMode(true);
    } else if (editingSongFromSetlistDetail) {
      setActiveSetlistDetail(editingSongFromSetlistDetail);
      setEditingSongFromSetlistDetail(null);
    } else if (editingSongFromBandDetail) {
      setActiveBandDetail(editingSongFromBandDetail);
      setEditingSongFromBandDetail(null);
    }
  };

  const handleDeleteSong = (id) => {
    Alert.alert(
      t('deleteSongConfirmTitle'),
      t('deleteSongConfirmMsg'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('delete'),
          style: 'destructive',
          onPress: async () => {
            try {
              if (isLoggedIn) {
                await api.deleteSong(id);
              } else {
                await songService.delete(id);
              }
              await reloadAllData();
              setActiveSongDetail(null);
              if (editingFromPerformance) {
                setEditingFromPerformance(false);
                setShowPerformanceMode(true);
              } else if (editingSongFromSetlistDetail) {
                setActiveSetlistDetail(editingSongFromSetlistDetail);
                setEditingSongFromSetlistDetail(null);
              } else if (editingSongFromBandDetail) {
                setActiveBandDetail(editingSongFromBandDetail);
                setEditingSongFromBandDetail(null);
              }
            } catch (error) {
              Alert.alert(t('importErrorTitle'), t('deleteSongError'));
            }
          },
        },
      ]
    );
  };

  // ===== AÇÕES SETLISTS =====
  const handleSaveSetlist = async (setlistData) => {
    try {
      const norm = v => String(v || '').trim().toLowerCase();
      const setlistId = setlistData?.id || editingSetlist?.id;
      const originalName = setlistData?.originalName || editingSetlist?.name || setlistData?.name;
      const originalDate = setlistData?.originalDate || editingSetlist?.date || setlistData?.date;
      const originalCloudEventId = setlistData?.originalCloudEventId || setlistData?.cloudEventId || editingSetlist?.cloudEventId;
      const cleanCache = setlistData?.cachê || setlistData?.cache || setlistData?.cacheê || '';
      const cacheStatus = setlistData?.cacheStatus || 'paid';

      const existingSetlist = (setlists || []).find(s => String(s.id) === String(setlistId)) ||
        (setlists || []).find(s => originalName && norm(s.name) === norm(originalName) && String(s.date || '').trim() === String(originalDate || '').trim());
      const rawTargetBand = setlistData?.myBandId || existingSetlist?.myBandId || editingSetlist?.myBandId || (editingSetlistFromBandDetail?.id || editingSetlistFromBandDetail) || activeBandDetail?.id;
      const targetBandId = typeof rawTargetBand === 'object' && rawTargetBand !== null ? rawTargetBand.id : rawTargetBand;
      const bandObj = targetBandId
        ? bands.find(b => String(b.id) === String(targetBandId) || String(b.cloudId) === String(targetBandId) || (b.name && setlistData?.bandName && b.name.trim().toLowerCase() === setlistData.bandName.trim().toLowerCase()))
        : (setlistData?.bandName ? bands.find(b => b.name && b.name.trim().toLowerCase() === setlistData.bandName.trim().toLowerCase()) : null);
      const isOnlineBand = Boolean(bandObj && bandObj.cloudId && isLoggedIn);

      let savedCloudEventId = originalCloudEventId || setlistData?.cloudEventId;

      // ── PRIORIDADE 1: SE LOGADO E BANDA ONLINE, PERSISTE DIRETO NA API PRIMEIRO ──
      if (isOnlineBand) {
        const eventPayload = {
          bandId: bandObj.cloudId,
          title: setlistData.name || 'Evento',
          date: setlistData.date || new Date().toISOString().split('T')[0],
          time: setlistData.time || '20:00',
          location: setlistData.local || '',
          cacheValue: parseFloat(String(cleanCache).replace(',', '.')) || null,
          notes: setlistData.notes || '',
          eventType: (setlistData.type === 'ensaio' || (setlistData.name || '').toLowerCase().includes('ensaio')) ? 'Rehearsal' : 'Show',
          status: cacheStatus === 'paid' ? 'Confirmed' : 'Pending'
        };

        if (!savedCloudEventId && originalName) {
          const matchEv = (onlineEvents || []).find(ev =>
            String(ev.bandId) === String(bandObj.cloudId) &&
            norm(ev.title) === norm(originalName) &&
            String(ev.date || '').trim() === String(originalDate || '').trim()
          );
          if (matchEv) savedCloudEventId = matchEv.id;
        }

        if (savedCloudEventId) {
          await api.updateEvent(savedCloudEventId, eventPayload);
        } else {
          const createdEv = await api.createEvent(eventPayload);
          if (createdEv && createdEv.id) {
            savedCloudEventId = createdEv.id;
          }
        }
      }

      // ── PRIORIDADE 2: CÓPIA OFFLINE NO SQLITE (ANTES DO COMMIT DO SNAPSHOT DA BANDA) ──
      let savedSetlistId = existingSetlist?.id || setlistId;
      try {
        if (savedSetlistId) {
          savedSetlistId = await setlistService.update(
            savedSetlistId,
            setlistData.name,
            setlistData.type,
            targetBandId,
            setlistData.date,
            setlistData.local,
            cleanCache,
            setlistData.notes,
            setlistData.songIds,
            setlistData.time || '',
            cacheStatus,
            originalName,
            originalDate
          );
        } else {
          savedSetlistId = await setlistService.insert(
            setlistData.name,
            setlistData.type,
            targetBandId,
            setlistData.date,
            setlistData.local,
            cleanCache,
            setlistData.notes,
            setlistData.songIds,
            setlistData.time || '',
            cacheStatus
          );
        }
        if (savedCloudEventId && savedSetlistId) {
          try {
            await db.runAsync('UPDATE setlists SET cloudEventId = ? WHERE id = ?;', [savedCloudEventId, savedSetlistId]);
          } catch (e) {}
        }
      } catch (offlineErr) {
        console.warn('Cópia offline no SQLite avisou erro não fatal:', offlineErr);
      }

      // ── PRIORIDADE 3: ATUALIZA SNAPSHOT DA BANDA E COMMITA NA API ──
      if (isOnlineBand) {
        try {
          const freshBand = (await bandService.getBandById(bandObj.id)) || bandObj;
          const snap = typeof freshBand.syncDataJson === 'string' ? JSON.parse(freshBand.syncDataJson) : (freshBand.syncDataJson || {});
          if (!Array.isArray(snap.setlists)) snap.setlists = [];

          // Remove versão anterior se renomeada ou com data alterada
          snap.setlists = snap.setlists.filter(sl => {
            if (setlistId && String(sl.id) === String(setlistId)) return false;
            if (savedSetlistId && String(sl.id) === String(savedSetlistId)) return false;
            if (savedCloudEventId && (sl.cloudEventId === savedCloudEventId || sl.id === `cloud_ev_${savedCloudEventId}`)) return false;
            if (originalName && norm(sl.name) === norm(originalName) && String(sl.date || '').trim() === String(originalDate || '').trim()) return false;
            if (norm(sl.name) === norm(setlistData.name) && String(sl.date || '').trim() === String(setlistData.date || '').trim()) return false;
            return true;
          });

          // Insere a versão atualizada
          snap.setlists.push({
            id: savedCloudEventId ? `cloud_ev_${savedCloudEventId}` : (savedSetlistId || setlistId || `cloud_sl_${Date.now()}`),
            cloudEventId: savedCloudEventId || null,
            name: setlistData.name,
            title: setlistData.name,
            type: setlistData.type || 'show',
            date: setlistData.date || '',
            time: setlistData.time || '',
            local: setlistData.local || '',
            cachê: cleanCache,
            cache: cleanCache,
            notes: setlistData.notes || '',
            cacheStatus: cacheStatus,
            songs: setlistData.songIds || []
          });

          await bandService.updateBandSyncDataJson(bandObj.id, snap);
        } catch (snapErr) {
          console.warn('Erro ao atualizar snapshot em memória da banda:', snapErr);
        }

        // Commit direto na API da nuvem (fonte da verdade)
        await bandService.commitBandToCloud(bandObj.id);
      }

      await reloadAllData();
      setShowSetlistModal(false);
      setEditingSetlist(null);
      setActiveSetlistDetail(null);
      if (editingSetlistFromBandDetail) {
        const restoredBand = typeof editingSetlistFromBandDetail === 'object'
          ? editingSetlistFromBandDetail
          : (bands.find(b => String(b.id) === String(editingSetlistFromBandDetail)) || null);
        setActiveBandDetail(restoredBand || editingSetlistFromBandDetail);
        setEditingSetlistFromBandDetail(null);
      }
    } catch (error) {
      console.error('Error in handleSaveSetlist:', error);
      Alert.alert(t('error') || 'Erro', t('errorSavingSetlist') || 'Não foi possível salvar o setlist.');
    }
  };

  const handleEditSetlist = (setlist) => {
    setActiveSetlistDetail(setlist);
  };

  const handleCloseSetlistDetail = () => {
    setActiveSetlistDetail(null);
    if (editingSetlistFromBandDetail) {
      setActiveBandDetail(editingSetlistFromBandDetail);
      setEditingSetlistFromBandDetail(null);
    }
  };

  const handleDeleteSetlist = (idOrSetlist) => {
    const id = (idOrSetlist && typeof idOrSetlist === 'object') ? idOrSetlist.id : idOrSetlist;
    // O evento pode vir do SQLite, do snapshot da API (syncDataJson) ou da Agenda da API
    let toDelete = (idOrSetlist && typeof idOrSetlist === 'object') ? idOrSetlist : null;
    if (!toDelete) toDelete = setlists.find(s => String(s.id) === String(id)) || null;
    if (!toDelete) {
      for (const b of bands) {
        if (!b.syncDataJson) continue;
        try {
          const snap = typeof b.syncDataJson === 'string' ? JSON.parse(b.syncDataJson) : b.syncDataJson;
          const found = (snap?.setlists || []).find(sl => String(sl.id) === String(id));
          if (found) { toDelete = { ...found, myBandId: b.id }; break; }
        } catch (e) {}
      }
    }
    if (!toDelete) {
      const ev = (onlineEvents || []).find(e => String(e.id) === String(id) || `api_${e.id}` === String(id));
      if (ev) toDelete = { name: ev.title, date: ev.date, cloudEventId: ev.id, myBandId: (bands.find(b => String(b.cloudId) === String(ev.bandId)) || {}).id };
    }

    Alert.alert(
      t('deleteSetlistConfirmTitle'),
      t('deleteSetlistConfirmMsg'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('delete'),
          style: 'destructive',
          onPress: async () => {
            try {
              const norm = v => String(v || '').trim().toLowerCase();
              const bandObj = toDelete?.myBandId ? bands.find(b => String(b.id) === String(toDelete.myBandId)) : null;

              const localMatches = setlists.filter(s =>
                String(s.id) === String(id) ||
                (toDelete && s.myBandId && String(s.myBandId) === String(toDelete.myBandId) &&
                  norm(s.name) === norm(toDelete.name) && norm(s.date) === norm(toDelete.date))
              );

              // ── PRIORIDADE 1: SE LOGADO E BANDA ONLINE, APAGA DIRETO NA API PRIMEIRO ──
              if (bandObj && bandObj.cloudId && await api.isLoggedIn()) {
                const eventIds = new Set();
                if (toDelete?.cloudEventId) eventIds.add(toDelete.cloudEventId);
                localMatches.forEach(sl => { if (sl.cloudEventId) eventIds.add(sl.cloudEventId); });
                (onlineEvents || []).forEach(ev => {
                  if (String(ev.bandId) === String(bandObj.cloudId) && norm(ev.title) === norm(toDelete?.name) && norm(ev.date) === norm(toDelete?.date)) {
                    eventIds.add(ev.id);
                  }
                });
                for (const evId of eventIds) {
                  try { await api.deleteEvent(evId); } catch (e) { console.log('deleteEvent error:', e?.message); }
                }
                // Remove do snapshot da banda na API
                try {
                  const snap = typeof bandObj.syncDataJson === 'string' ? JSON.parse(bandObj.syncDataJson) : bandObj.syncDataJson;
                  if (snap && Array.isArray(snap.setlists)) {
                    snap.setlists = snap.setlists.filter(sl => !(String(sl.id) === String(id) ||
                      (norm(sl.name) === norm(toDelete?.name) && norm(sl.date) === norm(toDelete?.date))));
                    await bandService.updateBandSyncDataJson(bandObj.id, snap);
                  }
                } catch (e) {}
                const res = await bandService.commitBandToCloud(bandObj.id);
                if (res && res.ok === false) {
                  await reloadAllData(true);
                  return;
                }
              }

              // ── PRIORIDADE 2: CÓPIA LOCAL OFFLINE (DELETA DO SQLITE APÓS SUCESSO DA API) ──
              for (const sl of localMatches) {
                await setlistService.delete(sl.id);
              }

              await reloadAllData();
              setActiveSetlistDetail(null);
              if (editingSetlistFromBandDetail) {
                setActiveBandDetail(editingSetlistFromBandDetail);
                setEditingSetlistFromBandDetail(null);
              }
            } catch (error) {
              Alert.alert(t('importErrorTitle'), t('deleteSetlistError'));
            }
          },
        },
      ]
    );
  };

  const handleDuplicateSetlist = async (idOrSetlist) => {
    try {
      const newId = await setlistService.duplicate(idOrSetlist, language);
      const targetBandId = (typeof idOrSetlist === 'object' && idOrSetlist !== null)
        ? (idOrSetlist.myBandId || (activeBandDetail ? activeBandDetail.id : null))
        : null;
      const allSets = await setlistService.getAll();
      const targetSet = (allSets || []).find(s => s.id === newId);
      const finalBandId = targetBandId || (targetSet ? targetSet.myBandId : null);

      if (finalBandId) {
        const bandObj = (bands || []).find(b => b.id === finalBandId);
        if (bandObj && bandObj.cloudId) {
          try {
            await bandService.syncBandToCloud(bandObj.id);
          } catch (syncErr) {
            console.log('Erro ao sincronizar banda com a nuvem após duplicar setlist:', syncErr);
          }
        }
      }
      await reloadAllData();
      Alert.alert(
        t('success') || 'Sucesso',
        t('setlistCopiedMsg') || 'Setlist copiado com sucesso!'
      );
    } catch (error) {
      console.error('Erro ao duplicar setlist:', error);
      Alert.alert(
        t('attention') || 'Atenção',
        t('setlistCopyError') || 'Não foi possível duplicar o setlist.'
      );
    }
  };

      const handleShareSetlist = (setlist) => {
    if (!setlist) return;
    try {
      const exportData = {
        app: 'SetlistsApp',
        version: 1,
        name: setlist.name,
        type: setlist.type,
        bandName: setlist.bandName,
        date: setlist.date,
        local: setlist.local,
        cacheê: setlist.cacheê,
        notes: setlist.notes,
        songs: (setlist.songs || []).map(song => ({
          name: song.name,
          originalBand: song.originalBand,
          style: song.style,
          lyrics: song.lyrics,
          chords: song.chords,
          tabs: song.tabs,
          defaultView: song.defaultView,
          duration: song.duration,
          customNotes: song.customNotes || '',
          customDuration: song.customDuration || '',
          scrollSpeed: song.scrollSpeed || 'none',
          links: (song.links || []).map(link => ({
            type: link.type,
            url: link.url
          }))
        }))
      };

      setShareOptionsItem({
        type: 'setlist',
        title: setlist.name || 'Setlist',
        subtitle: setlist.bandName || '',
        data: exportData,
      });
      setShowShareOptionsModal(true);
    } catch (error) {
      console.error('Erro ao abrir opções de compartilhamento do setlist:', error);
      Alert.alert(t('error') || 'Erro', t('errorPreparingShare') || 'Não foi possível preparar o compartilhamento.');
    }
  };

  const handleOpenImportOptions = (type) => {
    setImportOptionsType(type);
    setShowImportOptionsModal(true);
  };

  const handleSelectImportOption = async (option) => {
    const currentType = importOptionsType;
    setShowImportOptionsModal(false);

    if (option === 'qr') {
      setTimeout(() => {
        setShowSyncModal(true);
      }, 100);
    } else if (option === 'file') {
      try {
        const result = await DocumentPicker.getDocumentAsync({
          type: 'application/json',
          copyToCacheDirectory: true,
        });

        if (result.canceled || !result.assets || result.assets.length === 0) {
          return;
        }

        const fileUri = result.assets[0].uri;
        let fileContent = '';

        if (Platform.OS === 'web') {
          const file = result.assets[0].file;
          if (file) {
            fileContent = await new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = (e) => resolve(e.target.result);
              reader.onerror = (err) => reject(err);
              reader.readAsText(file);
            });
          }
        } else {
          fileContent = await FileSystem.readAsStringAsync(fileUri, {
            encoding: FileSystem.EncodingType.UTF8,
          });
        }

        if (fileContent && fileContent.trim()) {
          if (currentType === 'song') {
            await handleImportSong(fileContent);
          } else if (currentType === 'setlist') {
            await handleImportSetlist(fileContent);
          } else if (currentType === 'backup') {
            await handleRestoreBackup(fileContent);
          }
        }
      } catch (err) {
        console.error('Erro ao ler arquivo selecionado:', err);
        Alert.alert(t('importErrorTitle') || 'Erro', t('fileReadError') || 'Não foi possível ler o arquivo.');
      }
    } else if (option === 'text') {
      setTimeout(() => {
        if (currentType === 'song') {
          setShowImportSongModal(true);
        } else if (currentType === 'setlist') {
          setShowImportModal(true);
        } else if (currentType === 'backup') {
          setShowImportBackupModal(true);
        }
      }, 100);
    }
  };

  const handleShareSong = (song) => {
    if (!song) return;
    try {
      const exportData = {
        app: 'SetlistsAppSong',
        version: 1,
        name: song.name,
        originalBand: song.originalBand,
        style: song.style,
        lyrics: song.lyrics,
        chords: song.chords,
        tabs: song.tabs,
        defaultView: song.defaultView,
        duration: song.duration,
        scrollSpeed: song.scrollSpeed || 'none',
        links: (song.links || []).map(link => ({
          type: link.type,
          url: link.url
        }))
      };

      setShareOptionsItem({
        type: 'song',
        title: song.name || 'Música',
        subtitle: song.originalBand || '',
        data: exportData,
      });
      setShowShareOptionsModal(true);
    } catch (error) {
      console.error('Erro ao abrir opções de compartilhamento da música:', error);
      Alert.alert(t('error') || 'Erro', t('errorPreparingShare') || 'Não foi possível preparar o compartilhamento.');
    }
  };

  const handleSelectShareOption = async (option) => {
    if (!shareOptionsItem) return;
    const currentItem = { ...shareOptionsItem };
    setShowShareOptionsModal(false);

    if (option === 'qr') {
      setShareQrItem(currentItem);
      setTimeout(() => {
        setShowShareQrModal(true);
      }, 100);
    } else if (option === 'json') {
      try {
        const jsonStr = JSON.stringify(currentItem.data, null, 2);
        const formatString = (str) => {
          if (!str) return '';
          return str
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-zA-Z0-9]/g, '')
            .toLowerCase()
            .trim();
        };

        let fileName = 'item.json';
        if (currentItem.type === 'song') {
          const fileBand = formatString(currentItem.data.originalBand) || 'sembanda';
          const fileSong = formatString(currentItem.data.name) || 'semnome';
          fileName = `musica-${fileBand}-${fileSong}.json`;
        } else {
          const fileDate = (currentItem.data.date || new Date().toISOString().split('T')[0]).replace(/[\/\s]/g, '-').toLowerCase();
          const fileBand = formatString(currentItem.data.bandName) || 'sembanda';
          const fileEvent = formatString(currentItem.data.name) || 'semnome';
          fileName = `${fileDate}-${fileBand}-${fileEvent}.json`;
        }

        if (Platform.OS === 'web') {
          const blob = new Blob([jsonStr], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
          URL.revokeObjectURL(url);

          if (navigator.clipboard) {
            await navigator.clipboard.writeText(JSON.stringify(currentItem.data));
            Alert.alert(t('success') || 'Sucesso', `Arquivo "${fileName}" baixado e código copiado!`);
          } else {
            Alert.alert(t('success') || 'Sucesso', `Arquivo "${fileName}" baixado com sucesso!`);
          }
        } else {
          const fileUri = `${FileSystem.cacheeDirectory}${fileName}`;
          await FileSystem.writeAsStringAsync(fileUri, jsonStr, { encoding: 'utf8' });

          if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(fileUri, {
              mimeType: 'application/json',
              dialogTitle: `${t('shareTitle')}: ${currentItem.title}`,
              UTI: 'public.json',
            });
          } else {
            throw new Error('Serviço de compartilhamento de arquivos não disponível');
          }
        }
      } catch (err) {
        console.error('Erro ao compartilhar arquivo JSON:', err);
        Alert.alert(t('error') || 'Erro', t('errorSharingFile') || 'Não foi possível compartilhar o arquivo.');
      }
    } else if (option === 'text') {
      try {
        let readableText = '';
        if (currentItem.type === 'song') {
          const song = currentItem.data;
          readableText = `🎵 MÚSICA: ${song.name || 'Sem Nome'}\n`;
          readableText += `🎸 Banda: ${song.originalBand || 'Sem Banda'}\n`;
          if (song.style) readableText += `🏷️ Tags: ${song.style}\n`;
          if (song.duration) readableText += `⏱ Duração: ${song.duration}\n`;
        } else {
          const setlist = currentItem.data;
          readableText = `📋 SETLIST: ${setlist.name || 'Sem Nome'}\n`;
          readableText += `🎸 Banda: ${setlist.bandName || 'Sem Banda'}\n`;
          if (setlist.date) readableText += `📅 Data: ${setlist.date}\n`;
          if (setlist.local) readableText += `📍 Local: ${setlist.local}\n`;
          if (setlist.notes) readableText += `📝 Obs: ${setlist.notes}\n`;
        }

        readableText += `\n--------------------------------------------\n`;
        readableText += `CÓDIGO DE IMPORTAÇÃO:\n`;
        readableText += JSON.stringify(currentItem.data);

        await Share.share({
          title: `Compartilhar: ${currentItem.title}`,
          message: readableText,
        });
      } catch (err) {
        console.error('Erro ao compartilhar texto:', err);
      }
    }
  };

  const handleImportSong = async (importCode) => {
    try {
      if (!importCode || !importCode.trim()) {
        Alert.alert(t('error') || 'Erro', t('invalidImportCode') || 'Código de importação inválido ou vazio.');
        return false;
      }

      let jsonData = null;
      const jsonStartIndex = importCode.indexOf('{');
      const jsonEndIndex = importCode.lastIndexOf('}');

      if (jsonStartIndex !== -1 && jsonEndIndex !== -1 && jsonEndIndex > jsonStartIndex) {
        const cleanJson = importCode.substring(jsonStartIndex, jsonEndIndex + 1);
        jsonData = JSON.parse(cleanJson);
      } else {
        jsonData = JSON.parse(importCode.trim());
      }

      if (!jsonData || jsonData.app !== 'SetlistsAppSong') {
        Alert.alert(t('error') || 'Erro', t('invalidSongCode') || 'Código ou arquivo não corresponde a uma música válida do Setlist Band Manager.');
        return false;
      }

      const newSong = {
        name: jsonData.name,
        originalBand: jsonData.originalBand,
        style: jsonData.style || '',
        duration: jsonData.duration || '',
        lyrics: jsonData.lyrics || '',
        chords: jsonData.chords || '',
        tabs: jsonData.tabs || '',
        defaultView: jsonData.defaultView || 'lyrics',
        scrollSpeed: jsonData.scrollSpeed || 'none',
        links: jsonData.links || []
      };

      // Verificar se a música já existe
      const cleanName = newSong.name?.trim().toLowerCase();
      const cleanBand = (newSong.originalBand || '').trim().toLowerCase();

      if (isLoggedIn) {
        const foundCloudDuplicate = onlineSongs.find(s =>
          (s.name || '').trim().toLowerCase() === cleanName &&
          (s.originalBand || '').trim().toLowerCase() === cleanBand
        );
        const cloudPayload = {
          name: newSong.name,
          originalBand: newSong.originalBand || '',
          duration: newSong.duration ? String(newSong.duration) : '',
          style: newSong.style || '',
          lyrics: newSong.lyrics || '',
          chords: newSong.chords || '',
          tabs: newSong.tabs || '',
          linksJson: JSON.stringify(newSong.links || []),
          isFavorite: foundCloudDuplicate ? Boolean(foundCloudDuplicate.isFavorite) : false
        };
        if (foundCloudDuplicate) {
          await api.updateSong(foundCloudDuplicate.id, cloudPayload);
          await reloadAllData();
          Alert.alert(
            t('success') || 'Sucesso',
            `A música "${newSong.name}" foi atualizada no Songbook online!`
          );
          return true;
        } else {
          await api.createSong(cloudPayload);
          await reloadAllData();
          Alert.alert(t('success') || 'Sucesso', (t('songImportedSuccess') || 'Música "{name}" importada com sucesso!').replace('{name}', newSong.name));
          return true;
        }
      }

      const allExistingSongs = await songService.getAll();
      const foundDuplicate = allExistingSongs.find(s => 
        s.name?.trim().toLowerCase() === cleanName && 
        (s.originalBand || '').trim().toLowerCase() === cleanBand
      );

      if (foundDuplicate) {
        // Atualiza a música existente com as alterações feitas online
        try {
          await songService.update(
            foundDuplicate.id,
            newSong.name,
            newSong.originalBand || foundDuplicate.originalBand || '',
            newSong.style || foundDuplicate.style || '',
            newSong.lyrics || foundDuplicate.lyrics || '',
            newSong.chords || foundDuplicate.chords || '',
            newSong.tabs || foundDuplicate.tabs || '',
            newSong.defaultView || foundDuplicate.defaultView || 'chords',
            newSong.duration || foundDuplicate.duration || null,
            newSong.scrollSpeed || foundDuplicate.scrollSpeed || 'none'
          );
          if (newSong.links && Array.isArray(newSong.links)) {
            await songService.syncLinks(foundDuplicate.id, newSong.links);
          }
          await reloadAllData();
          Alert.alert(
            t('success') || 'Sucesso', 
            `A música "${newSong.name}" foi atualizada com as alterações importadas!`
          );
          return true;
        } catch (updateErr) {
          console.error('Erro ao atualizar música duplicada:', updateErr);
        }
      }

      // Inserir música
      const songId = await songService.insert(
        newSong.name,
        newSong.originalBand,
        newSong.style,
        newSong.lyrics,
        newSong.chords,
        newSong.tabs,
        newSong.defaultView,
        newSong.duration,
        newSong.scrollSpeed
      );

      // Sincronizar links
      if (newSong.links && Array.isArray(newSong.links)) {
        await songService.syncLinks(songId, newSong.links);
      }

      Alert.alert(t('success') || 'Sucesso', (t('songImportedSuccess') || 'Música "{name}" importada com sucesso!').replace('{name}', newSong.name));
      await reloadAllData();
      return true;
    } catch (error) {
      console.error('Erro ao importar música:', error);
      Alert.alert(t('error') || 'Erro', t('errorDecodingSongFile') || 'Não foi possível decodificar o arquivo de música. Verifique a integridade dos dados.');
      return false;
    }
  };

  
  const getAllDataForBackup = async () => {
    const allBands = await bandService.getAll();
    const allSongs = await songService.getAll();
    const rawSetlists = await setlistService.getAll();
    const allSetlists = await Promise.all(
      rawSetlists.map(async (st) => {
        const songs = await setlistService.getSongsForSetlist(st.id);
        return { ...st, songs };
      })
    );
    return {
      app: 'SetlistsAppBackup',
      version: 1,
      exportedAt: new Date().toISOString(),
      summary: {
        totalBands: allBands.length,
        totalSongs: allSongs.length,
        totalSetlists: allSetlists.length
      },
      bands: allBands,
      songs: allSongs,
      setlists: allSetlists
    };
  };

  const handleBackupAll = async () => {
    try {
      const allBands = await bandService.getAll();
      const allSongs = await songService.getAll();
      const rawSetlists = await setlistService.getAll();

      const allSetlists = await Promise.all(
        rawSetlists.map(async (sl) => {
          const slSongs = await setlistService.getSongsForSetlist(sl.id);
          return { ...sl, songs: slSongs };
        })
      );

      const performBackup = async () => {
        try {
          const backupData = {
            app: 'SetlistsAppBackup',
            version: 1,
            exportedAt: new Date().toISOString(),
            summary: {
              totalBands: allBands.length,
              totalSongs: allSongs.length,
              totalSetlists: allSetlists.length
            },
            bands: allBands,
            songs: allSongs,
            setlists: allSetlists
          };

          const jsonStr = JSON.stringify(backupData, null, 2);
          const fileName = `backup-setlists-manager-${new Date().toISOString().split('T')[0]}.json`;

          if (Platform.OS === 'web') {
            const blob = new Blob([jsonStr], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
            URL.revokeObjectURL(url);

            if (navigator.clipboard) {
              await navigator.clipboard.writeText(jsonStr);
              Alert.alert(t('success') || 'Sucesso', `${t('backupCreatedAlert') || 'Backup criado com sucesso!'} (${fileName}) ${t('codeCopied') || 'e copiado para a área de transferência!'}`);
            } else {
              Alert.alert(t('success') || 'Sucesso', `${t('backupCreatedAlert') || 'Backup criado com sucesso!'} (${fileName})`);
            }
          } else {
            const fileUri = `${FileSystem.cacheeDirectory}${fileName}`;
            await FileSystem.writeAsStringAsync(fileUri, jsonStr, { encoding: FileSystem.EncodingType.UTF8 });

            if (await Sharing.isAvailableAsync()) {
              await Sharing.shareAsync(fileUri, {
                mimeType: 'application/json',
                dialogTitle: `Backup Total de Dados`,
                UTI: 'public.json',
              });
            } else {
              throw new Error('Serviço de compartilhamento de arquivos não disponível');
            }
          }
        } catch (backupErr) {
          console.error('Erro ao salvar arquivo de backup:', backupErr);
          Alert.alert(t('error') || 'Erro', t('errorSavingBackupFile') || 'Não foi possível salvar o arquivo de backup.');
        }
      };

      // Mostrar resumo antes de gerar/exportar
      Alert.alert(
        t('confirmBackupTitle') || 'Confirmar Backup',
        (t('confirmBackupSummary') || `Deseja gerar o backup de seus dados?\n\nItens a serem salvos:\n• {bands} Bandas\n• {songs} Músicas\n• {setlists} Setlists/Playlists`).replace('{bands}', allBands.length).replace('{songs}', allSongs.length).replace('{setlists}', allSetlists.length),
        [
          { text: t('cancel') || 'Cancelar', style: 'cancel' },
          { text: t('generateBackupBtn') || 'Gerar Backup', style: 'default', onPress: performBackup }
        ]
      );
    } catch (error) {
      console.error('Erro ao preparar backup total:', error);
      Alert.alert(t('error') || 'Erro', t('errorPreparingBackup') || 'Não foi possível preparar o backup dos dados.');
    }
  };

  const handleRestoreBackup = async (backupJsonString, autoConfirm = false) => {
    try {
      if (!backupJsonString || !String(backupJsonString).trim()) {
        Alert.alert(t('error') || 'Erro', t('invalidImportCode') || 'Código de backup inválido ou vazio.');
        return false;
      }

      let backupData = null;
      try {
        backupData = JSON.parse(String(backupJsonString).trim());
      } catch (e) {
        const startIdx = backupJsonString.indexOf('{');
        if (startIdx !== -1) {
          const endIdx = backupJsonString.lastIndexOf('}');
          if (endIdx > startIdx) {
            try {
              backupData = JSON.parse(backupJsonString.substring(startIdx, endIdx + 1));
            } catch (err) {}
          }
        }
      }

      // Desembrulhar caso tenha sido serializado mais de uma vez
      if (typeof backupData === 'string') {
        try {
          backupData = JSON.parse(backupData);
        } catch (e) {}
      }

      if (!backupData) {
        Alert.alert(t('error') || 'Erro', t('invalidBackupData') || 'Os dados fornecidos não correspondem a um backup válido do Setlist Band Manager.');
        return false;
      }

      // Suporte flexível: se for array direto de músicas [ { name: "...", ... } ]
      if (Array.isArray(backupData)) {
        backupData = {
          app: 'SetlistsAppBackup',
          version: 1,
          bands: [],
          songs: backupData,
          setlists: []
        };
      }

      // Suporte flexível: se contiver songs ou setlists mas app não for SetlistsAppBackup
      if ((Array.isArray(backupData.songs) || Array.isArray(backupData.setlists)) && backupData.app !== 'SetlistsAppBackup') {
        backupData.app = 'SetlistsAppBackup';
      }

      if (backupData.app !== 'SetlistsAppBackup') {
        Alert.alert(t('error') || 'Erro', t('invalidBackupData') || 'Os dados fornecidos não correspondem a um backup válido do Setlist Band Manager.');
        return false;
      }

      // Contabilizar itens do cabeçalho de metadados do backup
      const numBands = backupData.bands ? backupData.bands.length : 0;
      const numSongs = backupData.songs ? backupData.songs.length : 0;
      const numSetlists = backupData.setlists ? backupData.setlists.length : 0;

      const performRestore = async () => {
        try {
          // 1. Restaurar Bandas
          const existingBands = await bandService.getAll();
          const bandIdMap = {};

          if (backupData.bands && Array.isArray(backupData.bands)) {
            for (const band of backupData.bands) {
              const bName = (band.name || '').trim();
              if (!bName) continue;
              const foundBand = existingBands.find(b => (b.name || '').trim().toLowerCase() === bName.toLowerCase());
              if (foundBand) {
                bandIdMap[band.id] = foundBand.id;
              } else {
                const newBandId = await bandService.insert(bName, band.imageUri || null);
                bandIdMap[band.id] = newBandId;
              }
            }
          }

          // 2. Restaurar Músicas
          const existingSongs = await songService.getAll();
          const songIdMap = {};

          if (backupData.songs && Array.isArray(backupData.songs)) {
            for (const song of backupData.songs) {
              const sName = (song.name || song.title || '').trim();
              const sBand = (song.originalBand || song.band || '').trim();
              if (!sName) continue;

              const foundSong = existingSongs.find(s => 
                (s.name || '').trim().toLowerCase() === sName.toLowerCase() && 
                (s.originalBand || '').trim().toLowerCase() === sBand.toLowerCase()
              );

              if (foundSong) {
                songIdMap[song.id] = foundSong.id;
                // Atualiza a música existente com as alterações feitas online no Web Editor / Songbook
                try {
                  await songService.update(
                    foundSong.id,
                    sName,
                    sBand,
                    song.style !== undefined ? song.style : (foundSong.style || ''),
                    song.lyrics !== undefined ? song.lyrics : (foundSong.lyrics || ''),
                    song.chords !== undefined ? song.chords : (foundSong.chords || ''),
                    song.tabs !== undefined ? song.tabs : (foundSong.tabs || ''),
                    song.defaultView || foundSong.defaultView || 'chords',
                    song.duration !== undefined ? song.duration : (foundSong.duration || null),
                    song.scrollSpeed || foundSong.scrollSpeed || 'none'
                  );
                  if (song.links && Array.isArray(song.links)) {
                    await songService.syncLinks(foundSong.id, song.links);
                  }
                } catch (e) {}
              } else {
                const newSongId = await songService.insert(
                  sName,
                  sBand,
                  song.style || song.tags || '',
                  song.lyrics || '',
                  song.chords || '',
                  song.tabs || '',
                  song.defaultView || 'chords',
                  song.duration || null,
                  song.scrollSpeed || 'none'
                );
                songIdMap[song.id] = newSongId;

                if (song.links && Array.isArray(song.links)) {
                  await songService.syncLinks(newSongId, song.links);
                }
              }
            }
          }

          // 3. Restaurar Setlists
          const existingSetlists = await setlistService.getAll();

          if (backupData.setlists && Array.isArray(backupData.setlists)) {
            for (const sl of backupData.setlists) {
              let finalName = (sl.name || 'Setlist').trim();
              const nameExists = existingSetlists.some(eSl => (eSl.name || '').trim().toLowerCase() === finalName.toLowerCase());
              if (nameExists) {
                finalName = `${finalName} - Restaurado`;
              }

              const newBandId = bandIdMap[sl.myBandId] || null;

              const newSongIds = (sl.songs || []).map(song => {
                const mappedId = song.id === -1 ? -1 : songIdMap[song.id];
                return {
                  id: mappedId,
                  customNotes: song.customNotes || '',
                  customDuration: song.customDuration || '',
                  rehearsalStatus: song.rehearsalStatus || 'none',
                  rehearsalNotes: song.rehearsalNotes || ''
                };
              }).filter(s => s.id !== undefined);

              await setlistService.insert(
                finalName,
                sl.type || 'show',
                newBandId,
                sl.date || '',
                sl.local || '',
                sl.cacheê || null,
                sl.notes || '',
                newSongIds
              );
            }
          }

          if (!autoConfirm) {
            Alert.alert(t('success') || 'Sucesso', t('backupImportSuccess') || 'Backup restaurado com sucesso!');
          }
          await reloadAllData();
          return true;
        } catch (restoreErr) {
          console.error('Erro na gravação do backup:', restoreErr);
          Alert.alert(t('error') || 'Erro', t('errorSavingToDb') || 'Falha ao gravar os dados no banco.');
          return false;
        }
      };

      if (autoConfirm) {
        return await performRestore();
      }

      // Exibir alerta de confirmação detalhado com os contadores de metadados
      Alert.alert(
        t('confirmRestoreTitle') || 'Confirmar Restauração',
        (t('confirmRestoreMsg') || `Deseja restaurar este backup?\n\nEste arquivo contém:\n• {bands} Bandas\n• {songs} Músicas\n• {setlists} Setlists/Playlists\n\n(Músicas e bandas já cadastradas não serão duplicadas)`).replace('{bands}', numBands).replace('{songs}', numSongs).replace('{setlists}', numSetlists),
        [
          { text: t('cancel') || 'Cancelar', style: 'cancel' },
          { text: t('restoreBtn') || 'Restaurar', style: 'default', onPress: performRestore }
        ]
      );
      return true;
    } catch (error) {
      console.error('Erro ao restaurar backup:', error);
      Alert.alert(t('error') || 'Erro', t('errorRestoringBackup') || 'Não foi possível restaurar o backup de dados. Verifique a integridade do arquivo.');
      return false;
    }
  };

    const handleExportDoc = async (setlist) => {
    try {
      if (!setlist) return;

      const parseDuration = (durStr) => {
        if (!durStr) return 0;
        const clean = String(durStr).toLowerCase().replace(/min/g, '').trim();
        if (clean.includes(':')) {
          const parts = clean.split(':').map(p => parseInt(p, 10) || 0);
          if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
          if (parts.length === 2) return parts[0] * 60 + parts[1];
          return 0;
        }
        const num = parseInt(clean, 10);
        return isNaN(num) ? 0 : num * 60;
      };

      let totalSeconds = 0;
      let hasDuration = false;
      const songsList = Array.isArray(setlist.songs) ? setlist.songs : [];

      songsList.forEach(song => {
        if (!song) return;
        if (String(song.id) === '-1') {
          if (song.customDuration && String(song.customDuration).trim()) {
            totalSeconds += parseDuration(song.customDuration);
            hasDuration = true;
          }
        } else if (song.duration && String(song.duration).trim()) {
          totalSeconds += parseDuration(song.duration);
          hasDuration = true;
        }
      });

      let totalDur = '';
      if (hasDuration) {
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
        if (hours > 0) {
          totalDur = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        } else {
          totalDur = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        }
      }

      // Pré-calcular numeração contígua pulando pausas e anotações
      let songCounter = 0;
      const processedSongs = songsList.map((song) => {
        if (!song) return { song: {}, numStr: '' };
        const isPause = String(song.id) === '-1';
        const isNote = String(song.id) === '-2';
        let numStr = '';
        if (!isPause && !isNote) {
          songCounter++;
          numStr = String(songCounter).padStart(2, '0');
        }
        return { song, numStr };
      });

      // Dividir músicas em duas colunas
      const half = Math.ceil(processedSongs.length / 2);
      const col1Songs = processedSongs.slice(0, half);
      const col2Songs = processedSongs.slice(half);

      const currentBand = (bands || []).find(b => b.id === setlist.bandId || b.name === setlist.bandName);
      const bandLogo = (currentBand && currentBand.imageUri) || (currentBand && currentBand.logo) || setlist.bandLogo || '';

      const renderSongHtml = (song, numStr) => {
        if (!song) return '';
        const isPause = String(song.id) === '-1';
        const isNote = String(song.id) === '-2';
        const sName = String(song.name || song.title || '').trim();
        const sBand = String(song.originalBand || song.band || '').trim();
        const sCustDur = String(song.customDuration || '').trim();
        const sNotes = String(song.customNotes || '').trim();

        if (isPause) {
          let html = `<div style="font-size: 9pt; font-weight: bold; color: #b91c1c; margin-bottom: 3.5pt; padding: 2pt 4pt; background-color: #fef2f2; border-left: 2pt solid #ef4444;">⏸️ ${sName || t('pauseTitle') || 'PAUSE / BREAK'}${sCustDur ? ` (${sCustDur})` : ''}</div>`;
          if (sNotes) {
            html += `<div style="font-size: 7.5pt; color: #dc2626; font-style: italic; margin-left: 10pt; margin-top: 1pt; margin-bottom: 3pt;">Obs: ${sNotes}</div>`;
          }
          return html;
        } else if (isNote) {
          return `<div style="font-size: 9pt; font-weight: bold; color: #b45309; margin-bottom: 3.5pt; padding: 2pt 4pt; background-color: #fffbeb; border-left: 2pt solid #f59e0b;">📢 ${sNotes || sName || t('noteTitle') || 'NOTE / ANNOTATION'}</div>`;
        } else {
          let html = `<div style="font-size: 9.5pt; line-height: 1.35; margin-bottom: 3.5pt;"><strong>${numStr}. ${sName.toUpperCase()}</strong>`;
          if (sBand) {
            html += ` <span style="font-size: 7.5pt; font-weight: normal; color: #555555;">(${sBand})</span>`;
          }
          html += `</div>`;
          if (sNotes) {
            html += `<div style="font-size: 7.5pt; color: #666666; font-style: italic; margin-left: 14pt; margin-top: 1pt; margin-bottom: 3pt;">Obs: ${sNotes}</div>`;
          }
          return html;
        }
      };

      const col1Html = col1Songs.map((item) => renderSongHtml(item.song, item.numStr)).join('\n');
      const col2Html = col2Songs.map((item) => renderSongHtml(item.song, item.numStr)).join('\n');

      const totalSongsCount = songsList.filter(s => s && String(s.id) !== '-1' && String(s.id) !== '-2').length;

      // Gerar documento HTML compatível 100% com MS Word (.doc)
      let docContent = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta http-equiv="Content-Type" content="text/html; charset=utf-8">
<meta name="ProgId" content="Word.Document">
<meta name="Generator" content="Microsoft Word 15">
<meta name="Originator" content="Microsoft Word 15">
<!--[if gte mso 9]>
<xml>
<w:WordDocument>
  <w:View>Print</w:View>
  <w:Zoom>100</w:Zoom>
  <w:DoNotOptimizeForBrowser/>
</w:WordDocument>
</xml>
<![endif]-->
<style>
  @page {
    size: 21.0cm 29.7cm;
    margin: 1.2cm 1.2cm 1.2cm 1.2cm;
    mso-page-orientation: portrait;
  }
  body {
    font-family: Calibri, Arial, Helvetica, sans-serif;
    font-size: 9.5pt;
    color: #000000;
    background-color: #ffffff;
    margin: 0;
    padding: 0;
  }
  table {
    border-collapse: collapse;
    mso-table-lspace: 0pt;
    mso-table-rspace: 0pt;
  }
</style>
</head>
<body>
  <table style="width: 100%; border-collapse: collapse; margin-bottom: 14pt; border: none;">
    <tr>
      ${bandLogo ? `
      <td style="width: 60px; vertical-align: middle; padding-right: 12px;">
        <img src="${bandLogo}" width="52" height="52" style="border-radius: 50%; object-fit: cover; border: 1.5pt solid #000000; display: block;" />
      </td>` : ''}
      <td style="vertical-align: middle;">
        <div style="font-size: 15pt; font-weight: 800; color: #000000; text-transform: uppercase; margin: 0 0 2pt 0; letter-spacing: 0.5px;">
          ${String(setlist.name || 'SETLIST').toUpperCase()}
        </div>
        <div style="font-size: 9pt; color: #4b5563; font-weight: 500; margin: 0;">
          ${setlist.date ? `🗓️ ${setlist.date} &nbsp;|&nbsp; ` : ''}
          ${setlist.local ? `📍 ${setlist.local} &nbsp;|&nbsp; ` : ''}
          🎤 ${totalSongsCount} ${totalSongsCount === 1 ? 'Música' : 'Músicas'} &nbsp;|&nbsp;
          ⏱️ ${totalDur || '00:00'}
          ${setlist.notes ? ` &nbsp;|&nbsp; 📝 ${setlist.notes}` : ''}
        </div>
      </td>
    </tr>
  </table>

  <table style="width: 100%; border-collapse: collapse; border: 1.5pt solid #000000;">
    <tr>
      <td style="width: 50%; vertical-align: top; padding: 6pt 10pt; border-right: 1.5pt solid #000000;">
        ${col1Html}
      </td>
      <td style="width: 50%; vertical-align: top; padding: 6pt 10pt;">
        ${col2Html}
      </td>
    </tr>
  </table>
</body>
</html>`;

      // Formatar nome do arquivo ASCII seguro
      const sanitizeFileName = (str) => {
        if (!str) return '';
        return String(str)
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-zA-Z0-9_-]/g, '_')
          .replace(/_+/g, '_')
          .trim();
      };

      const safeBand = sanitizeFileName(setlist.bandName) || 'banda';
      const safeEvent = sanitizeFileName(setlist.name) || 'setlist';
      const safeDate = sanitizeFileName(setlist.date) || 'data';
      const safeFileName = `${safeBand}_${safeEvent}_${safeDate}.doc`;

      const fileContentWithBom = '\ufeff' + docContent;

      if (Platform.OS === 'web') {
        const blob = new Blob([fileContentWithBom], { type: 'application/msword;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = safeFileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        Alert.alert(t('success') || 'Sucesso', `Arquivo "${safeFileName}" baixado com sucesso!`);
      } else {
        const fileUri = `${FileSystem.cacheeDirectory}${safeFileName}`;
        
        await FileSystem.writeAsStringAsync(fileUri, fileContentWithBom, { encoding: 'utf8' });

        if (await Sharing.isAvailableAsync()) {
          try {
            await Sharing.shareAsync(fileUri, {
              mimeType: 'application/msword',
              dialogTitle: `Exportar Roteiro: ${setlist.name || 'Setlist'}`,
              UTI: 'com.microsoft.word.doc',
            });
          } catch (shareErr) {
            console.warn('Tentativa com mimeType falhou, tentando sem parâmetros:', shareErr);
            await Sharing.shareAsync(fileUri);
          }
        } else {
          Alert.alert(t('error') || 'Erro', t('shareServiceUnavailable') || 'Serviço de compartilhamento de arquivos não disponível.');
        }
      }
    } catch (error) {
      console.error('Erro ao exportar arquivo .doc:', error);
      Alert.alert(t('error') || 'Erro', t('errorGeneratingDoc') || 'Não foi possível gerar ou exportar o arquivo .doc.');
    }
  };

  const handleToggleFavoriteSong = async (id, currentStatus) => {
    try {
      if (isLoggedIn) {
        const target = onlineSongs.find(s => s.id === id);
        if (target) {
          const newFav = !currentStatus;
          setOnlineSongs(prev => prev.map(s => s.id === id ? { ...s, isFavorite: newFav } : s));
          await api.updateSong(id, {
            name: target.name,
            originalBand: target.originalBand || '',
            duration: target.duration ? String(target.duration) : '',
            style: target.style || '',
            lyrics: target.lyrics || '',
            chords: target.chords || '',
            tabs: target.tabs || '',
            linksJson: JSON.stringify(target.links || []),
            isFavorite: newFav
          });
        }
      } else {
        await songService.toggleFavorite(id, currentStatus);
      }
      await reloadAllData();
    } catch (error) {
      console.error('Erro ao favoritar música:', error);
    }
  };

  const handleToggleFavoriteSetlist = async (id, currentStatus) => {
    try {
      await setlistService.toggleFavorite(id, currentStatus);
      await reloadAllData();
    } catch (error) {
      console.error('Erro ao favoritar setlist:', error);
    }
  };

  const handleToggleRehearsalStatus = async (setlistId, songId, index, currentOrTargetStatus) => {
    try {
      const nextStatusMap = {
        'none': 'green',
        'green': 'yellow',
        'yellow': 'red',
        'red': 'none'
      };
      const nextStatus = nextStatusMap[currentOrTargetStatus || 'none'] || 'green';

      setSetlists(prevSetlists => 
        prevSetlists.map(s => {
          if (s.id === setlistId) {
            const updatedSongs = [...(s.songs || [])];
            if (updatedSongs[index]) {
              updatedSongs[index] = { ...updatedSongs[index], rehearsalStatus: nextStatus };
            }
            return { ...s, songs: updatedSongs };
          }
          return s;
        })
      );

      setActiveSetlist(prev => {
        if (!prev || prev.id !== setlistId) return prev;
        const updatedSongs = [...(prev.songs || [])];
        if (updatedSongs[index]) {
          updatedSongs[index] = { ...updatedSongs[index], rehearsalStatus: nextStatus };
        }
        return { ...prev, songs: updatedSongs };
      });

      if (typeof Vibration !== 'undefined') Vibration.vibrate(10);
      const setlist = setlists.find(s => s.id === setlistId);
      const currentNotes = (setlist && setlist.songs && setlist.songs[index] && setlist.songs[index].rehearsalNotes) || '';

      await setlistService.updateSongRehearsal(setlistId, songId, index, nextStatus, currentNotes);
    } catch (error) {
      console.error('Erro ao atualizar status de ensaio:', error);
    }
  };

  const handleUpdateSongRehearsalNotes = async (setlistId, songId, index, text) => {
    try {
      const setlist = setlists.find(s => s.id === setlistId);
      if (!setlist) return;
      const song = setlist.songs[index];
      if (!song) return;

      const currentStatus = song.rehearsalStatus || 'none';

      setSetlists(prevSetlists => 
        prevSetlists.map(s => {
          if (s.id === setlistId) {
            const updatedSongs = [...s.songs];
            updatedSongs[index] = { ...updatedSongs[index], rehearsalNotes: text };
            return { ...s, songs: updatedSongs };
          }
          return s;
        })
      );

      setActiveSetlist(prev => {
        if (!prev || prev.id !== setlistId) return prev;
        const updatedSongs = [...(prev.songs || [])];
        if (updatedSongs[index]) {
          updatedSongs[index] = { ...updatedSongs[index], rehearsalNotes: text };
        }
        return { ...prev, songs: updatedSongs };
      });

      await setlistService.updateSongRehearsal(setlistId, songId, index, currentStatus, text);
    } catch (error) {
      console.error('Erro ao atualizar notas de ensaio:', error);
    }
  };

  const handleImportSetlist = async (jsonString) => {
    try {
      if (!jsonString || !jsonString.trim()) {
        Alert.alert(t('error') || 'Erro', t('enterSetlistCode') || 'Por favor, insira o código do setlist.');
        return false;
      }

      const cleanInput = jsonString.trim();
      let importData;
      
      try {
        importData = JSON.parse(cleanInput);
      } catch (e) {
        // Se falhar o parse direto (por causa de texto ao redor), tenta encontrar e extrair o bloco JSON
        const startIdx = cleanInput.indexOf('{"app":"SetlistsApp"');
        if (startIdx !== -1) {
          const endIdx = cleanInput.lastIndexOf('}');
          if (endIdx > startIdx) {
            const extracted = cleanInput.substring(startIdx, endIdx + 1);
            try {
              importData = JSON.parse(extracted);
            } catch (innerError) {
              Alert.alert(t('error') || 'Erro', t('invalidSetlistCode') || 'Não foi possível ler um código de setlist válido na mensagem colada.');
              return false;
            }
          }
        }
        
        if (!importData) {
          Alert.alert(t('error') || 'Erro', t('invalidDataCode') || 'O código fornecido não contém dados válidos. Verifique se copiou a mensagem inteira.');
          return false;
        }
      }

      if (importData.app !== 'SetlistsApp') {
        Alert.alert(t('error') || 'Erro', t('notSetlistCode') || 'Este código não pertence a um setlist deste aplicativo.');
        return false;
      }

      if (!importData.name || !importData.songs || !Array.isArray(importData.songs)) {
        Alert.alert(t('error') || 'Erro', t('incompleteSetlistData') || 'O setlist importado possui dados incompletos ou inválidos.');
        return false;
      }

      // 1. Resolver Banda
      let bandId = null;
      if (importData.bandName) {
        const existingBands = await bandService.getAll();
        const foundBand = existingBands.find(b => b.name.toLowerCase() === importData.bandName.toLowerCase());
        if (foundBand) {
          bandId = foundBand.id;
        } else {
          bandId = await bandService.insert(importData.bandName, null);
        }
      }

      // 2. Resolver Músicas
      const songIds = [];
      const allExistingSongs = await songService.getAll();

      for (const songData of importData.songs) {
        // Se for PAUSA, o ID fictício especial é -1
        if (songData.name === 'PAUSA' && (songData.originalBand === 'INTERVALO' || !songData.originalBand)) {
          songIds.push({
            id: -1,
            customNotes: songData.customNotes || '',
            customDuration: songData.customDuration || ''
          });
          continue;
        }

        // Buscar se a música já existe
        const foundSong = allExistingSongs.find(
          s => s.name.toLowerCase() === songData.name.toLowerCase() && 
               s.originalBand.toLowerCase() === songData.originalBand.toLowerCase()
        );

        let songId;
        if (foundSong) {
          songId = foundSong.id;
        } else {
          // Inserir música
          songId = await songService.insert(
            songData.name,
            songData.originalBand,
            songData.style,
            songData.lyrics,
            songData.chords || '',
            songData.tabs || '',
            songData.defaultView || 'lyrics',
            songData.duration,
            songData.scrollSpeed || 'none'
          );

          // Sincronizar links da música
          if (songData.links && Array.isArray(songData.links)) {
            await songService.syncLinks(songId, songData.links);
          }
        }
        songIds.push({
          id: songId,
          customNotes: songData.customNotes || '',
          customDuration: songData.customDuration || ''
        });
      }

      // 3. Inserir Setlist
      let finalName = importData.name;
      const existingSetlists = await setlistService.getAll();
      const nameExists = existingSetlists.some(sl => sl.name.toLowerCase() === finalName.toLowerCase());
      if (nameExists) {
        finalName = `${finalName} - Importado`;
      }

      await setlistService.insert(
        finalName,
        importData.type || 'show',
        bandId,
        importData.date || '',
        importData.local || '',
        importData.cacheê || null,
        importData.notes || '',
        songIds
      );

      await reloadAllData();
      Alert.alert(t('success') || 'Sucesso', (t('setlistImportedWithSongs') || 'Setlist "{name}" importado com sucesso com {count} músicas!').replace('{name}', finalName).replace('{count}', songIds.length));
      return true;
    } catch (error) {
      console.error('Erro ao importar setlist:', error);
      Alert.alert(t('error') || 'Erro', t('errorImportingSetlist') || 'Ocorreu um erro ao importar o setlist.');
      return false;
    }
  };

  const handleViewSetlistDetails = (setlist) => {
    setActiveSetlist(setlist);
    setShowDetailModal(true);
  };

  const handleStartPerformance = (setlist) => {
    setActiveSetlist(setlist);
    setShowPerformanceMode(true);
  };

  const handleStartSongPerformance = (song) => {
    const mockSetlist = {
      name: song.name,
      songs: [song],
    };
    setActiveSetlist(mockSetlist);
    setShowPerformanceMode(true);
  };

  const calculateStats = (targetBandId) => {
    const targetSetlists = targetBandId 
      ? setlists.filter((sl) => sl.myBandId === targetBandId)
      : setlists;

    const uniqueSongIds = new Set();
    targetSetlists.forEach((sl) => {
      if (sl.songs) {
        sl.songs.forEach((s) => {
          if (s.id >= 0) {
            uniqueSongIds.add(s.id);
          }
        });
      }
    });

    let totalCachê = 0;
    let totalShows = 0;
    let totalEnsaios = 0;

    targetSetlists.forEach((sl) => {
      if (sl.type === 'show') {
        totalShows++;
        if (sl.cacheê) {
          const cleanVal = String(sl.cacheê)
            .replace(/[^\d.,]/g, '')
            .replace(/\./g, '')
            .replace(',', '.');
          const val = parseFloat(cleanVal) || 0;
          totalCachê += val;
        }
      } else if (sl.type === 'ensaio') {
        totalEnsaios++;
      }
    });

    const formattedCachê = `$ ${totalCachê.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

    return {
      songsCount: uniqueSongIds.size,
      formattedCachê,
      totalShows,
      totalEnsaios,
    };
  };

    // ===== LOGIN E SINCRONIZAÇÃO / MIGRAÇÃO =====
  const handleUserLogin = async () => {
    setIsLoggedIn(true);
    setIsCloudSyncing(true);
    setSyncProgress({ current: 0, total: 0, percent: 0, bandName: '' });
    try {
      await bandService.syncAllUserBandsFromCloud(true, (progressInfo) => {
        if (typeof progressInfo === 'object') {
          const { bandId, isSyncing, current, total, percent, bandName } = progressInfo;
          setSyncProgress({ current, total, percent, bandName: bandName || '' });
          setSyncingBandsMap(prev => {
            const next = { ...prev };
            if (isSyncing) next[String(bandId)] = true;
            else delete next[String(bandId)];
            return next;
          });
        }
      });
    } catch (syncErr) {
      console.log('Error syncing user cloud bands on login:', syncErr);
    }
    try {
      await reloadAllData(true);
    } catch (reloadErr) {
      console.log('Error reloading all data on login:', reloadErr);
    }
    setIsCloudSyncing(false);
    setSyncProgress({ current: 0, total: 0, percent: 100, bandName: '' });
    try {
      const isCompleted = await AsyncStorage.getItem('user_profile_completed');
      if (isCompleted === 'true') {
        setSocialView('feed');
      } else {
        const cached = await AsyncStorage.getItem('user_profile_cache');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed.city && parsed.city.trim()) {
            await AsyncStorage.setItem('user_profile_completed', 'true');
            setSocialView('feed');
            return;
          }
        }
        setSocialView('profile');
      }
    } catch (e) {
      setSocialView('profile');
    }
  };

  const runSongbookMigration = async () => {
    setShowMigrationProgressModal(true);
    setMigrationProgress({
      current: 0,
      total: 0,
      percent: 0,
      songName: '',
      completed: false,
      count: 0,
      error: null,
    });

    try {
      const localSongs = await songService.getAll();
      const validSongs = (localSongs || []).filter(s => s && s.name && s.id >= 0);

      if (!validSongs || validSongs.length === 0) {
        setMigrationProgress({
          current: 0,
          total: 0,
          percent: 100,
          songName: '',
          completed: true,
          count: 0,
          error: null,
        });
        Alert.alert(
          t('offlineSongbookTitle') || 'Songbook',
          t('noOfflineSongsToMigrate') || 'Você não possui músicas offline salvas para migrar.'
        );
        await reloadAllData(true);
        return;
      }

      const total = validSongs.length;
      let migratedCount = 0;

      for (let i = 0; i < total; i++) {
        const song = validSongs[i];
        const current = i + 1;
        const percent = Math.round((current / total) * 100);

        setMigrationProgress({
          current,
          total,
          percent,
          songName: song.name,
          completed: false,
          count: migratedCount,
          error: null,
        });

        const cloudPayload = {
          name: song.name,
          originalBand: song.originalBand || song.artist || '',
          duration: song.duration ? String(song.duration) : '',
          style: song.style || '',
          key: song.key || null,
          bpm: song.bpm ? parseInt(song.bpm) : null,
          lyrics: song.lyrics || '',
          chords: song.chords || '',
          tabs: song.tabs || '',
          linksJson: typeof song.linksJson === 'string' ? song.linksJson : JSON.stringify(song.links || []),
          isFavorite: Boolean(song.isFavorite),
        };

        try {
          if (api.syncSong) {
            await api.syncSong(cloudPayload);
          } else {
            await api.createSong(cloudPayload);
          }
          migratedCount++;
        } catch (songErr) {
          console.warn('[SongbookMigration] Falha ao enviar música ' + song.name + ':', songErr);
        }
      }

      setMigrationProgress({
        current: total,
        total,
        percent: 100,
        songName: '',
        completed: true,
        count: migratedCount,
        error: null,
      });

      await reloadAllData(true);
    } catch (err) {
      console.error('[SongbookMigration] Erro geral na migração:', err);
      setMigrationProgress(prev => ({
        ...prev,
        error: t('migrationError') || 'Não foi possível concluir a migração do Songbook.',
      }));
    }
  };

  const handleOpenMigrationPrompt = () => {
    Alert.alert(
      t('offlineSongbookTitle') || 'Levar Songbook para a Nuvem',
      t('offlineSongbookDesc') || 'Você está no modo offline com dados locais (SQLite).\n\nDeseja entrar ou criar sua conta BandLink para migrar suas músicas e sincronizar tudo na nuvem?',
      [
        { text: t('continueOffline') || 'Continuar Offline', style: 'cancel' },
        {
          text: t('connectAndSync') || 'Entrar e Migrar Songbook',
          onPress: () => setShowMigrationAuthModal(true),
        },
      ]
    );
  };

  // ===== INDICADOR DE STATUS ONLINE/OFFLINE =====
  const renderOnlineStatusIndicator = () => {
    return (
      <Pressable
        onPress={() => {
          if (isLoggedIn) {
            Alert.alert(
              t('onlineModeTitle') || 'Modo Online',
              t('onlineModeDesc') || 'Você está conectado à nuvem! As informações desta tela estão sincronizadas diretamente com a API online.',
              [
                { text: 'OK', style: 'cancel' },
                {
                  text: t('syncNow') || 'Sincronizar Agora',
                  onPress: () => runSongbookMigration(),
                },
              ]
            );
          } else {
            handleOpenMigrationPrompt();
          }
        }}
        hitSlop={8}
        style={({ pressed }) => [
          styles.onlineStatusCircle,
          {
            backgroundColor: isLoggedIn ? '#10B98118' : (isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'),
            borderColor: isLoggedIn ? '#10B981' : (isDark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.18)'),
            opacity: pressed ? 0.7 : 1,
          },
        ]}
        accessibilityLabel={isLoggedIn ? 'Status: Online' : 'Status: Offline'}
      >
        <Ionicons
          name={isLoggedIn ? 'cloud-done' : 'cloud-offline-outline'}
          size={14}
          color={isLoggedIn ? '#10B981' : (isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.4)')}
        />
      </Pressable>
    );
  };

  // ===== RENDERS DAS ABAS =====
  const renderHomeTab = () => {
    if (isLoggedIn) {
      return (
        <View style={{
          flex: 1,
          marginHorizontal: -20,
          marginTop: -(Platform.OS === 'android' ? (RNStatusBar.currentHeight || 24) + 16 : 50),
        }}>
          <ProfileScreen 
            bands={bands}
            onOpenHelp={() => setHelpTopic('profile')}
            onLogout={async () => {
              await api.logout();
              try {
                await db.runAsync('DELETE FROM my_bands WHERE cloudId IS NOT NULL;');
                await db.runAsync('DELETE FROM setlists WHERE myBandId NOT IN (SELECT id FROM my_bands);');
                await db.runAsync('DELETE FROM band_songs WHERE bandId NOT IN (SELECT id FROM my_bands);');
                await db.runAsync('DELETE FROM band_members WHERE bandId NOT IN (SELECT id FROM my_bands);');
                await db.runAsync('DELETE FROM band_finances WHERE bandId NOT IN (SELECT id FROM my_bands);');
              } catch (e) {}
              try { await AsyncStorage.removeItem('online_songs_cache'); } catch (e) {}
              setOnlineEvents([]);
              setOnlineSongs([]);
              setIsLoggedIn(false);
              setCurrentTab('home');
              await reloadAllData(false);
            }} 
            onOpenBandProfile={handleOpenBandPublicProfile}
            onOpenSetlist={async (setlist) => {
              if (!setlist) return;
              let targetSetlist = setlist;
              if (setlist.id) {
                const found = setlists.find(s => s.id === setlist.id);
                if (found) targetSetlist = found;
                else {
                  try {
                    const loaded = await setlistService.getById(setlist.id);
                    if (loaded) targetSetlist = loaded;
                  } catch (e) {}
                }
              }
              setActiveSetlistDetail(targetSetlist);
            }}
          />
        </View>
      );
    }
    
    const parseCurrency = (valStr) => {
      if (!valStr) return 0;
      if (typeof valStr === 'number') return valStr;
      let s = String(valStr);
      if (s.includes(',') && s.includes('.')) {
        if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
          s = s.replace(/\./g, '').replace(',', '.');
        } else {
          s = s.replace(/,/g, '');
        }
      } else if (s.includes(',')) {
        s = s.replace(',', '.');
      }
      return parseFloat(s.replace(/[^\d.-]/g, '')) || 0;
    };

    const parseDate = (dStr) => {
      if (!dStr) return new Date(8640000000000000);
      const clean = dStr.trim();
      const dmy = clean.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
      if (dmy) return new Date(parseInt(dmy[3], 10), parseInt(dmy[2], 10) - 1, parseInt(dmy[1], 10));
      const ymd = clean.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
      if (ymd) return new Date(parseInt(ymd[1], 10), parseInt(ymd[2], 10) - 1, parseInt(ymd[3], 10));
      const d = new Date(clean);
      return isNaN(d.getTime()) ? new Date(8640000000000000) : d;
    };

    const didUserParticipateInSetlist = (setlist, allBands, profile) => {
      if (!setlist) return false;
      const bandId = setlist.myBandId || setlist.bandId;
      if (!bandId) return true; // Evento avulso do usuário

      const band = (allBands || []).find(b => b.id === bandId);
      if (!band) return true;

      const eventDate = parseDate(setlist.date);
      if (!eventDate || eventDate.getTime() === 8640000000000000) return true;

      const members = band.members || [];
      let userMember = null;
      if (band.myMemberId) {
        userMember = members.find(m => m.id === band.myMemberId);
      }
      if (!userMember) {
        userMember = members.find(m => 
          m.username === 'me' || 
          (m.name || '').toLowerCase() === 'você' || 
          (profile && profile.username && m.username && m.username.toLowerCase() === profile.username.toLowerCase()) ||
          (profile && profile.displayName && m.name && m.name.toLowerCase() === profile.displayName.toLowerCase())
        );
      }

      // Ciclos de atividade
      if (userMember && userMember.cycles) {
        try {
          const parsedCycles = typeof userMember.cycles === 'string' ? JSON.parse(userMember.cycles) : userMember.cycles;
          if (Array.isArray(parsedCycles) && parsedCycles.length > 0) {
            return parsedCycles.some(c => {
              const cStart = parseDate(c.startDate);
              const cEnd = parseDate(c.endDate);
              if (cStart && cStart.getTime() !== 8640000000000000 && eventDate < cStart) return false;
              if (cEnd && cEnd.getTime() !== 8640000000000000 && eventDate > cEnd) return false;
              return true;
            });
          }
        } catch (e) {}
      }

      // Data de início do integrante na banda
      const memberStartStr = userMember ? (userMember.startDate || userMember.since) : (band.startDate || '');
      if (memberStartStr) {
        const memberStartDate = parseDate(memberStartStr);
        if (memberStartDate && memberStartDate.getTime() !== 8640000000000000 && eventDate < memberStartDate) {
          return false;
        }
      }

      // Data de saída do integrante da banda
      const memberEndStr = userMember ? userMember.endDate : (band.endDate || '');
      if (memberEndStr) {
        const memberEndDate = parseDate(memberEndStr);
        if (memberEndDate && memberEndDate.getTime() !== 8640000000000000 && eventDate > memberEndDate) {
          return false;
        }
      }

      return true;
    };

    const activeBandIds = new Set((bands || []).map(b => b.id));
    const visibleHomeSetlists = (setlists || []).filter(s => {
      if (!isLoggedIn) {
        return s.myBandId && activeBandIds.has(s.myBandId);
      }
      return true;
    });

    const upcomingSetlists = visibleHomeSetlists
      .filter(s => isFutureDate(s.date))
      .sort((a, b) => parseDate(a.date) - parseDate(b.date));

    const pastSetlists = visibleHomeSetlists
      .filter(s => !isFutureDate(s.date))
      .sort((a, b) => parseDate(b.date) - parseDate(a.date));

    // Eventos do ano selecionado em que o usuário participou
    const yearParticipatedEvents = visibleHomeSetlists.filter(s => {
      const mInfo = getMonthInfo(s.date, language);
      return mInfo.year === selectedHomeEventYear && didUserParticipateInSetlist(s, bands, userProfile);
    });
    const homeShowCount = yearParticipatedEvents.filter(s => s.type === 'show').length;
    const homeRehearsalCount = yearParticipatedEvents.filter(s => s.type !== 'show').length;

    // Total Faturamento de todos os projetos do músico no ano selecionado (somente a parte recebida do músico)
    const calculateMusicianYearRevenue = () => {
      let total = 0;
      const countedAutoShows = new Set();

      // 1. Cachê dos eventos em que o músico participou no ano (apenas recebidos / pagos)
      yearParticipatedEvents.forEach((s) => {
        const isPaid = (s.cacheStatus || 'paid') === 'paid';
        if (!isPaid) return;

        const rawCache = s.cachê || s.cache || s.cacheê || s.valCache || s.value;
        const amt = parseCurrency(rawCache);
        if (amt > 0) {
          const bandId = s.myBandId || s.bandId;
          const b = (bands || []).find(band => band.id === bandId);
          const myMemId = b?.myMemberId;

          let userShare = null;
          if (s.notes) {
            try {
              const parsed = typeof s.notes === 'string' && s.notes.startsWith('{') ? JSON.parse(s.notes) : null;
              if (parsed && parsed._memberSplits) {
                if (myMemId && parsed._memberSplits[myMemId] !== undefined) {
                  userShare = parseCurrency(parsed._memberSplits[myMemId]);
                } else {
                  for (const [k, v] of Object.entries(parsed._memberSplits)) {
                    const m = (b?.members || []).find(mem => String(mem.id) === String(k));
                    if (m && (m.username === 'me' || (userProfile?.username && m.username?.toLowerCase() === userProfile.username.toLowerCase()) || (userProfile?.displayName && m.name?.toLowerCase() === userProfile.displayName.toLowerCase()))) {
                      userShare = parseCurrency(v);
                      break;
                    }
                  }
                }
              }
            } catch (e) {}
          }

          if (userShare === null) {
            if (b) {
              const activeCount = (b.members || []).filter(m => m.status === 'active' || !m.status).length || 1;
              userShare = amt / activeCount;
            } else {
              userShare = amt;
            }
          }

          total += userShare;
          countedAutoShows.add(s.id);
        }
      });

      // 2. Lançamentos financeiros de todas as bandas do usuário no ano (apenas recebidos)
      (bands || []).forEach((band) => {
        const myMemId = band.myMemberId;
        (band.finances || []).forEach((fin) => {
          if (fin.type === 'income' && (fin.status || 'paid') === 'paid') {
            const mInfo = getMonthInfo(fin.date, language);
            if (mInfo.year === selectedHomeEventYear) {
              if (fin.id && String(fin.id).startsWith('auto_show_')) {
                const sId = parseInt(String(fin.id).replace('auto_show_', ''), 10);
                if (countedAutoShows.has(sId)) return;
              }

              let userShare = null;
              if (fin.notes) {
                try {
                  const parsed = typeof fin.notes === 'string' && fin.notes.startsWith('{') ? JSON.parse(fin.notes) : null;
                  if (parsed && parsed._memberSplits && myMemId && parsed._memberSplits[myMemId] !== undefined) {
                    userShare = parseCurrency(parsed._memberSplits[myMemId]);
                  }
                } catch (e) {}
              }

              if (userShare !== null) {
                total += userShare;
              } else if (!fin.isAutoShow && myMemId) {
                const activeCount = (band.members || []).filter(m => m.status === 'active' || !m.status).length || 1;
                total += (fin.amount || 0) / activeCount;
              }
            }
          }
        });
      });

      return total;
    };

    const musicianYearRevenue = calculateMusicianYearRevenue();
    const formattedRevenue = `$ ${musicianYearRevenue.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

    const calculateMusicianMonthlyRevenues = () => {
      const monthTotals = Array(12).fill(0);
      const countedAutoShows = new Set();

      yearParticipatedEvents.forEach((s) => {
        const isPaid = (s.cacheStatus || 'paid') === 'paid';
        if (!isPaid) return;

        const rawCache = s.cachê || s.cache || s.cacheê || s.valCache || s.value;
        const amt = parseCurrency(rawCache);
        if (amt > 0) {
          const d = parseDate(s.date);
          const mIdx = d.getMonth();
          if (mIdx >= 0 && mIdx < 12) {
            const bandId = s.myBandId || s.bandId;
            const b = (bands || []).find(band => band.id === bandId);
            const myMemId = b?.myMemberId;

            let userShare = null;
            if (s.notes) {
              try {
                const parsed = typeof s.notes === 'string' && s.notes.startsWith('{') ? JSON.parse(s.notes) : null;
                if (parsed && parsed._memberSplits) {
                  if (myMemId && parsed._memberSplits[myMemId] !== undefined) {
                    userShare = parseCurrency(parsed._memberSplits[myMemId]);
                  } else {
                    for (const [k, v] of Object.entries(parsed._memberSplits)) {
                      const m = (b?.members || []).find(mem => String(mem.id) === String(k));
                      if (m && (m.username === 'me' || (userProfile?.username && m.username?.toLowerCase() === userProfile.username.toLowerCase()) || (userProfile?.displayName && m.name?.toLowerCase() === userProfile.displayName.toLowerCase()))) {
                        userShare = parseCurrency(v);
                        break;
                      }
                    }
                  }
                }
              } catch (e) {}
            }

            if (userShare === null) {
              if (b) {
                const activeCount = (b.members || []).filter(m => m.status === 'active' || !m.status).length || 1;
                userShare = amt / activeCount;
              } else {
                userShare = amt;
              }
            }

            monthTotals[mIdx] += userShare;
          }
          countedAutoShows.add(s.id);
        }
      });

      (bands || []).forEach((band) => {
        const myMemId = band.myMemberId;
        (band.finances || []).forEach((fin) => {
          if (fin.type === 'income' && (fin.status || 'paid') === 'paid') {
            const mInfo = getMonthInfo(fin.date, language);
            if (mInfo.year === selectedHomeEventYear) {
              if (fin.id && String(fin.id).startsWith('auto_show_')) {
                const sId = parseInt(String(fin.id).replace('auto_show_', ''), 10);
                if (countedAutoShows.has(sId)) return;
              }

              const finDate = parseDate(fin.date);
              const mIdx = finDate.getMonth();
              if (mIdx >= 0 && mIdx < 12) {
                let userShare = null;
                if (fin.notes) {
                  try {
                    const parsed = typeof fin.notes === 'string' && fin.notes.startsWith('{') ? JSON.parse(fin.notes) : null;
                    if (parsed && parsed._memberSplits && myMemId && parsed._memberSplits[myMemId] !== undefined) {
                      userShare = parseCurrency(parsed._memberSplits[myMemId]);
                    }
                  } catch (e) {}
                }

                if (userShare !== null) {
                  monthTotals[mIdx] += userShare;
                } else if (!fin.isAutoShow && myMemId) {
                  const activeCount = (band.members || []).filter(m => m.status === 'active' || !m.status).length || 1;
                  monthTotals[mIdx] += (fin.amount || 0) / activeCount;
                }
              }
            }
          }
        });
      });

      return monthTotals;
    };

    const monthNames = language === 'en'
      ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
      : language === 'es'
      ? ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
      : ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

    const formatCompactCurrency = (num) => {
      if (!num || num === 0) return '0';
      if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace('.0', '')}M`;
      if (num >= 1000) return `${(num / 1000).toFixed(1).replace('.0', '')}k`;
      return String(Math.round(num));
    };

    return (
      <View style={{ flex: 1 }}>
        <View style={styles.tabHeaderRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('home') || 'Home'}</Text>
            {renderOnlineStatusIndicator()}
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <HelpIconButton onPress={() => setHelpTopic('home')} />
            <TourSpot id="home_add">
              <Pressable 
                style={({ pressed }) => [
                  styles.quickAddButton,
                  { backgroundColor: colors.primary, transform: [{ scale: pressed ? 0.95 : 1 }] }
                ]}
                onPress={() => { setActiveSetlistDetail({}); }}
              >
                <Text style={styles.quickAddText}>{t('createEventBtn')}</Text>
              </Pressable>
            </TourSpot>
          </View>
        </View>

        <ScrollView 
          style={{ flex: 1 }} 
          contentContainerStyle={{ paddingTop: 10, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* CONTADOR TOTAL NO TOPO DA PÁGINA (CIRCULARES IGUAL DA AGENDA DA BANDA) */}
          <TourSpot id="home_summary" style={[styles.agendaSummaryCard, { backgroundColor: colors.cardBackground, borderColor: colors.border, marginBottom: 16 }]}>
            <View style={styles.agendaSummaryRow}>
              
              {/* CÍRCULO 1: ANO (CLICÁVEL PARA ESCOLHER ANO) */}
              <TourSpot id="home_year" style={styles.summaryCircleCol}>
                <Pressable
                  onPress={() => setShowHomeYearPicker(true)}
                  hitSlop={6}
                  style={({ pressed }) => [
                    styles.summaryCircle,
                    {
                      backgroundColor: colors.primary + '15',
                      borderColor: colors.primary + '35',
                      opacity: pressed ? 0.7 : 1,
                    }
                  ]}
                  accessibilityLabel="Selecionar ano no calendário"
                >
                  <Text style={[styles.summaryCircleValue, { color: colors.primary, fontSize: 16 }]}>
                    {selectedHomeEventYear}
                  </Text>
                </Pressable>
                <Text style={[styles.summaryCircleLabel, { color: colors.textMuted }]}>
                  {t('year') || 'Ano'}
                </Text>
              </TourSpot>

              {/* CÍRCULO 2: SHOWS (COM ÍCONE EM CÍRCULO MENOR SOBREPONDO) */}
              <View style={styles.summaryCircleCol}>
                <View style={styles.summaryOverlapWrapper}>
                  <View style={[styles.summaryCircle, { backgroundColor: colors.primary + '15', borderColor: colors.primary + '35' }]}>
                    <Text style={[styles.summaryCircleValue, { color: colors.text, fontSize: 17, paddingLeft: 4 }]}>
                      {homeShowCount}
                    </Text>
                  </View>
                  <View style={[styles.summaryOverlapIconCircle, { backgroundColor: colors.cardBackground, borderColor: colors.primary }]}>
                    <Ionicons name="calendar-outline" size={13} color={colors.primary} />
                  </View>
                </View>
                <Text style={[styles.summaryCircleLabel, { color: colors.textMuted }]}>
                  {homeShowCount === 1 ? (t('show') || 'Show') : (t('shows') || 'Shows')}
                </Text>
              </View>

              {/* CÍRCULO 3: ENSAIOS (COM ÍCONE EM CÍRCULO MENOR SOBREPONDO) */}
              <View style={styles.summaryCircleCol}>
                <View style={styles.summaryOverlapWrapper}>
                  <View style={[styles.summaryCircle, { backgroundColor: colors.primary + '15', borderColor: colors.primary + '35' }]}>
                    <Text style={[styles.summaryCircleValue, { color: colors.text, fontSize: 17, paddingLeft: 4 }]}>
                      {homeRehearsalCount}
                    </Text>
                  </View>
                  <View style={[styles.summaryOverlapIconCircle, { backgroundColor: colors.cardBackground, borderColor: colors.primary }]}>
                    <Ionicons name="headset-outline" size={13} color={colors.primary} />
                  </View>
                </View>
                <Text style={[styles.summaryCircleLabel, { color: colors.textMuted }]}>
                  {homeRehearsalCount === 1 ? (t('rehearsal') || 'Ensaio') : (t('rehearsals') || 'Ensaios')}
                </Text>
              </View>

              {/* CÍRCULO 4: FATURAMENTO (OCULTO POR PADRÃO, CLIQUE PARA EXIBIR GRÁFICO) */}
              <View style={styles.summaryCircleCol}>
                <Pressable
                  onPress={() => {
                    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                    setShowHomeRevenue(prev => !prev);
                  }}
                  hitSlop={6}
                  style={({ pressed }) => [
                    styles.summaryOverlapWrapper,
                    pressed && { opacity: 0.75 }
                  ]}
                  accessibilityLabel="Alternar visibilidade do gráfico de faturamento"
                >
                  <View style={[styles.summaryCircle, { backgroundColor: colors.primary + '15', borderColor: colors.primary + '35' }]}>
                    {showHomeRevenue ? (
                      <Text style={[styles.summaryCircleValue, { color: colors.text, fontSize: musicianYearRevenue >= 1000 ? 13 : 15, paddingLeft: 4 }]}>
                        {formatCompactCurrency(musicianYearRevenue)}
                      </Text>
                    ) : (
                      <Ionicons name="eye-off-outline" size={17} color={colors.textMuted} style={{ paddingLeft: 3 }} />
                    )}
                  </View>
                  <View style={[styles.summaryOverlapIconCircle, { backgroundColor: colors.cardBackground, borderColor: colors.primary }]}>
                    <Ionicons name={showHomeRevenue ? "cash" : "cash-outline"} size={13} color={colors.primary} />
                  </View>
                </Pressable>
                <Text style={[styles.summaryCircleLabel, { color: colors.textMuted }]}>
                  {t('cachet') || 'Cachê'}
                </Text>
              </View>

            </View>

            {/* GRÁFICO MÊS A MÊS DO FATURAMENTO (QUANDO EXIBIDO) */}
            {showHomeRevenue && (
              <View
                style={{
                  marginTop: 14,
                  padding: 12,
                  borderRadius: 14,
                  backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                  borderColor: colors.primary + '30',
                  borderWidth: 1,
                }}
              >
                {/* Cabeçalho do Gráfico */}
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Ionicons name="bar-chart-outline" size={15} color={colors.primary} />
                    <Text style={{ fontSize: 12, fontWeight: '800', color: colors.text }}>
                      {t('totalRevenue') || 'Faturamento'} ({selectedHomeEventYear})
                    </Text>
                  </View>
                  <Text style={{ fontSize: 13, fontWeight: '900', color: colors.primary }}>
                    {formattedRevenue}
                  </Text>
                </View>

                {/* Gráfico de Barras dos 12 Meses */}
                {(() => {
                  const monthlyRevenues = calculateMusicianMonthlyRevenues();
                  const maxVal = Math.max(...monthlyRevenues, 10);
                  const currentMonthIndex = new Date().getMonth();
                  const isCurrentYear = selectedHomeEventYear === new Date().getFullYear();

                  return (
                    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 105, paddingTop: 10 }}>
                      {monthlyRevenues.map((rev, mIdx) => {
                        const barHeight = Math.max(4, Math.round((rev / maxVal) * 65));
                        const hasRev = rev > 0;
                        const isCurrentMonth = isCurrentYear && mIdx === currentMonthIndex;

                        return (
                          <View key={mIdx} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
                            {hasRev ? (
                              <Text style={{ fontSize: 7.5, fontWeight: '800', color: colors.primary, marginBottom: 2 }}>
                                {formatCompactCurrency(rev)}
                              </Text>
                            ) : (
                              <View style={{ height: 10 }} />
                            )}

                            <View style={{
                              width: '65%',
                              maxWidth: 16,
                              height: barHeight,
                              backgroundColor: hasRev 
                                ? colors.primary 
                                : (isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'),
                              borderRadius: 4,
                              borderWidth: isCurrentMonth ? 1.5 : 0,
                              borderColor: isCurrentMonth ? (isDark ? '#ffffff' : colors.text) : 'transparent',
                            }} />

                            <Text style={{
                              fontSize: 8.5,
                              fontWeight: isCurrentMonth ? '900' : '700',
                              color: isCurrentMonth ? colors.primary : colors.textMuted,
                              marginTop: 4,
                            }}>
                              {monthNames[mIdx]}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  );
                })()}
              </View>
            )}

            {/* SELETOR EXCLUSIVO DE ANOS */}
            <YearPickerModal
              visible={showHomeYearPicker}
              selectedYear={selectedHomeEventYear}
              onSelectYear={(year) => setSelectedHomeEventYear(year)}
              onClose={() => setShowHomeYearPicker(false)}
            />
          </TourSpot>
          
          {/* LISTA DE EVENTOS PRÓXIMOS COM SEPARADORES POR MÊS */}
          <TourSpot id="home_list" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={[styles.headerCountBadge, { backgroundColor: colors.primary + '15', borderColor: colors.primary + '35' }]}>
                <Text style={[styles.headerCountText, { color: colors.primary }]}>{upcomingSetlists.length}</Text>
              </View>
              <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 0 }]}>
                {t('upcomingEvents')}
              </Text>
            </View>

            {/* BOTÃO COMPARTILHAR AGENDA NA HOME (CIRCULAR, SOMENTE ÍCONE) */}
            <Pressable
              onPress={() => {
                const homeShows = upcomingSetlists.filter(s => s.type === 'show' || !s.type);
                if (homeShows.length === 0 && upcomingSetlists.length === 0) {
                  Alert.alert(
                    t('emptyAgendaShareTitle') || 'Agenda vazia',
                    t('noUpcomingEvents') || 'Nenhum show agendado para compartilhar.'
                  );
                  return;
                }
                setShowShareHomeAgendaModal(true);
              }}
              style={({ pressed }) => [
                {
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: colors.primary + '18',
                  borderWidth: 1.2,
                  borderColor: colors.primary,
                  opacity: pressed ? 0.75 : 1,
                }
              ]}
              hitSlop={8}
              accessibilityLabel={t('shareAgenda') || 'Compartilhar Agenda'}
            >
              <Ionicons name="share-social" size={17} color={colors.primary} />
            </Pressable>
          </TourSpot>

          {upcomingSetlists.length === 0 ? (
            <View style={{ padding: 24, alignItems: 'center', backgroundColor: colors.cardBackground, borderRadius: 16, borderWidth: 1, borderColor: colors.border }}>
              <Ionicons name="calendar-outline" size={42} color={colors.textMuted} />
              <Text style={{ color: colors.textMuted, marginTop: 10, fontSize: 13, fontWeight: '500' }}>{t('noUpcomingEvents') || 'Nenhum evento próximo agendado.'}</Text>
            </View>
          ) : (
            (() => {
              let lastUpcomingHeader = null;
              return upcomingSetlists.map((setlist, idx) => {
                const badge = getFormattedDateBadge(setlist.date, language);
                const header = getMonthYearHeader(setlist.date, language);
                const showHeader = header !== lastUpcomingHeader;
                if (showHeader) lastUpcomingHeader = header;
                const isHeroNext = idx === 0;

                return (
                  <View key={setlist.id}>
                    {showHeader && (() => {
                      const mUpcoming = upcomingSetlists.filter(s => getMonthYearHeader(s.date, language) === header);
                      const mShows = mUpcoming.filter(s => s.type === 'show').length;
                      const mRehearsals = mUpcoming.filter(s => s.type !== 'show').length;
                      return (
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16, marginBottom: 10, gap: 8 }}>
                          <Text style={{ fontSize: 11, fontWeight: '900', color: colors.primary, letterSpacing: 0.8 }}>
                            {header}
                          </Text>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: 2 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                              <Ionicons name="calendar-outline" size={13} color={colors.primary} />
                              <Text style={{ fontSize: 11, fontWeight: '900', color: colors.primary }}>{mShows}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                              <Ionicons name="headset-outline" size={13} color={colors.primary} />
                              <Text style={{ fontSize: 11, fontWeight: '900', color: colors.primary }}>{mRehearsals}</Text>
                            </View>
                          </View>
                          <View style={{ flex: 1, height: 1, backgroundColor: colors.border, opacity: 0.5 }} />
                        </View>
                      );
                    })()}

                    <Pressable
                      style={({ pressed }) => [
                        {
                          backgroundColor: colors.cardBackground,
                          borderWidth: 0,
                          borderColor: 'transparent',
                          borderRadius: 16,
                          marginBottom: 12,
                          padding: 14,
                          shadowColor: colors.shadowColor,
                          shadowOffset: { width: 0, height: 3 },
                          shadowOpacity: 0.08,
                          shadowRadius: 6,
                          elevation: 3,
                          transform: [{ scale: pressed ? 0.98 : 1 }],
                        }
                      ]}
                      onPress={() => {
                        setActiveSetlistDetail(setlist);
                      }}
                    >

                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        {/* Square Date Badge Arredondado (ESQUERDA) */}
                        <View style={{
                          width: 52,
                          height: 52,
                          borderRadius: 14,
                          borderWidth: 1.5,
                          borderColor: isHeroNext ? colors.primary + '50' : colors.border,
                          backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
                          justifyContent: 'center',
                          alignItems: 'center',
                          marginRight: 12
                        }}>
                          <Text style={{ fontSize: 17, fontWeight: '900', color: colors.text, lineHeight: 18 }}>{badge.day}</Text>
                          <Text style={{ fontSize: 9, fontWeight: '800', color: colors.primary, marginTop: 2, letterSpacing: 0.5 }}>{badge.month}</Text>
                        </View>

                        {/* Setlist Info (CENTRO) */}
                        <View style={{ flex: 1, justifyContent: 'center', marginRight: 10 }}>
                          <Text style={{ fontSize: 15, fontWeight: '900', color: colors.text }} numberOfLines={1}>
                            {setlist.name || 'Sem Nome'}
                          </Text>
                          
                          {/* Subtítulo: Tipo, Banda e Local */}
                          {(() => {
                            const eventLocation = (setlist.local || setlist.venue || setlist.location || setlist.place || '').trim();
                            const isShow = !setlist.type || setlist.type === 'show';
                            const isRehearsal = setlist.type === 'ensaio' || setlist.type === 'rehearsal';
                            const typeLabel = isShow ? (t('show') || 'SHOW') : isRehearsal ? (t('rehearsal') || 'ENSAIO') : (setlist.type || 'EVENTO');
                            const typeColor = isShow ? colors.danger : isRehearsal ? colors.primary : colors.success;

                            return (
                              <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                                <View style={{
                                  backgroundColor: typeColor + '15',
                                  borderColor: typeColor + '30',
                                  borderWidth: 1,
                                  borderRadius: 6,
                                  paddingHorizontal: 7,
                                  paddingVertical: 2,
                                  flexDirection: 'row',
                                  alignItems: 'center',
                                  gap: 4
                                }}>
                                  <Ionicons 
                                    name={isShow ? 'mic-outline' : isRehearsal ? 'musical-notes-outline' : 'clipboard-outline'} 
                                    size={10} 
                                    color={typeColor} 
                                  />
                                  <Text style={{ 
                                    fontSize: 9.5, 
                                    fontWeight: '900', 
                                    color: typeColor 
                                  }}>
                                    {typeLabel.toUpperCase()}
                                  </Text>
                                </View>

                                {eventLocation ? (
                                  <View style={{
                                    backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
                                    borderColor: colors.border,
                                    borderWidth: 1,
                                    borderRadius: 6,
                                    paddingHorizontal: 7,
                                    paddingVertical: 2,
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    gap: 4,
                                    maxWidth: 170,
                                  }}>
                                    <Ionicons name="location-outline" size={11} color={colors.textMuted} />
                                    <Text style={{ fontSize: 10.5, fontWeight: '600', color: colors.textMuted }} numberOfLines={1}>
                                      {eventLocation}
                                    </Text>
                                  </View>
                                ) : null}

                                {setlist.time ? (
                                  <View style={{
                                    backgroundColor: colors.primary + '12',
                                    borderColor: colors.primary + '30',
                                    borderWidth: 1,
                                    borderRadius: 6,
                                    paddingHorizontal: 6,
                                    paddingVertical: 2,
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    gap: 3
                                  }}>
                                    <Ionicons name="time-outline" size={10} color={colors.primary} />
                                    <Text style={{ fontSize: 9.5, fontWeight: '700', color: colors.primary }}>
                                      {setlist.time}
                                    </Text>
                                  </View>
                                ) : null}
                              </View>
                            );
                          })()}
                        </View>

                        {/* Band Logo Avatar (DIREITA) */}
                        <View style={{ marginLeft: 4 }}>
                          {setlist.bandImageUri ? (
                            <Image source={{ uri: setlist.bandImageUri }} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.border }} />
                          ) : (
                            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary + '18', borderWidth: 1, borderColor: colors.primary + '35', justifyContent: 'center', alignItems: 'center' }}>
                              <Text style={{ fontSize: 14, fontWeight: '900', color: colors.primary }}>
                                {getBandInitials(setlist.bandName || '')}
                              </Text>
                            </View>
                          )}
                        </View>

                      </View>
                    </Pressable>
                  </View>
                );
              });
            })()
          )}

          {/* SEÇÃO DE EVENTOS ANTERIORES COM SEPARADORES POR MÊS (RECOLHIDOS POR PADRÃO) */}
          {pastSetlists.length > 0 && (
            <View style={{ marginTop: 24 }}>
              <TourSpot id="home_history" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <View style={[styles.headerCountBadge, { backgroundColor: colors.primary + '15', borderColor: colors.primary + '35' }]}>
                  <Text style={[styles.headerCountText, { color: colors.primary }]}>{pastSetlists.length}</Text>
                </View>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  {t('pastEvents') || 'Eventos Anteriores'}
                </Text>
              </TourSpot>

              <View style={{ marginTop: 4 }}>
                {(() => {
                    const pastMonthsMap = pastSetlists.reduce((acc, setlist) => {
                      const header = getMonthYearHeader(setlist.date, language);
                      if (!acc[header]) {
                        acc[header] = [];
                      }
                      acc[header].push(setlist);
                      return acc;
                    }, {});

                    return Object.keys(pastMonthsMap).map((header) => {
                      const monthSetlists = pastMonthsMap[header];
                      const isExpanded = expandedPastMonths.includes(header);
                      const mShows = monthSetlists.filter(s => s.type === 'show').length;
                      const mRehearsals = monthSetlists.filter(s => s.type !== 'show').length;

                      return (
                        <View key={header} style={{ marginBottom: 4 }}>
                          <Pressable
                            onPress={() => {
                              LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                              setExpandedPastMonths(prev =>
                                prev.includes(header) ? prev.filter(h => h !== header) : [...prev, header]
                              );
                            }}
                            style={({ pressed }) => [{
                              flexDirection: 'row',
                              alignItems: 'center',
                              marginTop: 16,
                              marginBottom: 10,
                              gap: 8,
                              opacity: pressed ? 0.75 : 1,
                            }]}
                          >
                            <Text style={{ fontSize: 11, fontWeight: '900', color: colors.primary, letterSpacing: 0.8 }}>
                              {header}
                            </Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: 2 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                                <Ionicons name="calendar-outline" size={13} color={colors.primary} />
                                <Text style={{ fontSize: 11, fontWeight: '900', color: colors.primary }}>{mShows}</Text>
                              </View>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                                <Ionicons name="headset-outline" size={13} color={colors.primary} />
                                <Text style={{ fontSize: 11, fontWeight: '900', color: colors.primary }}>{mRehearsals}</Text>
                              </View>
                            </View>
                            <View style={{ flex: 1, height: 1, backgroundColor: colors.border, opacity: 0.5 }} />
                            <Ionicons name={isExpanded ? "chevron-up" : "chevron-down"} size={14} color={colors.primary} />
                          </Pressable>

                          {isExpanded && (
                            <View style={{ marginTop: 8 }}>
                              {monthSetlists.map((setlist) => {
                                const badge = getFormattedDateBadge(setlist.date, language);
                                return (
                                  <Pressable
                                    key={setlist.id}
                                    style={({ pressed }) => [
                                      styles.bandCard,
                                      {
                                        backgroundColor: colors.cardBackground,
                                        borderColor: colors.border,
                                        borderWidth: 1,
                                        marginBottom: 10,
                                        opacity: 0.85,
                                        transform: [{ scale: pressed ? 0.98 : 1 }],
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        padding: 12
                                      }
                                    ]}
                                    onPress={() => {
                                      setActiveSetlistDetail(setlist);
                                    }}
                                  >
                                    {/* Date Badge (ESQUERDA) */}
                                    <View style={{
                                      width: 50,
                                      height: 50,
                                      borderRadius: 12,
                                      borderWidth: 1,
                                      borderColor: colors.border,
                                      backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)',
                                      justifyContent: 'center',
                                      alignItems: 'center',
                                      marginRight: 12
                                    }}>
                                      <Text style={{ fontSize: 16, fontWeight: '900', color: colors.textMuted, lineHeight: 18 }}>{badge.day}</Text>
                                      <Text style={{ fontSize: 9, fontWeight: '800', color: colors.textMuted, marginTop: 2, letterSpacing: 0.5 }}>{badge.month}</Text>
                                    </View>

                                    {/* Setlist Info (CENTRO) */}
                                    <View style={{ flex: 1, justifyContent: 'center', marginRight: 10 }}>
                                      <Text style={{ fontSize: 14, fontWeight: '900', color: colors.textMuted }} numberOfLines={1}>
                                        {setlist.name || 'Sem Nome'}
                                      </Text>
                                      {(() => {
                                        const eventLocation = (setlist.local || setlist.venue || setlist.location || setlist.place || '').trim();
                                        const isShow = !setlist.type || setlist.type === 'show';
                                        const isRehearsal = setlist.type === 'ensaio' || setlist.type === 'rehearsal';
                                        const typeLabel = isShow ? (t('show') || 'SHOW') : isRehearsal ? (t('rehearsal') || 'ENSAIO') : (setlist.type || 'EVENTO');
                                        const typeColor = isShow ? colors.danger : isRehearsal ? colors.primary : colors.success;

                                        return (
                                          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                                            <View style={{
                                              backgroundColor: typeColor + '15',
                                              borderColor: typeColor + '30',
                                              borderWidth: 1,
                                              borderRadius: 6,
                                              paddingHorizontal: 7,
                                              paddingVertical: 2,
                                              flexDirection: 'row',
                                              alignItems: 'center',
                                              gap: 4
                                            }}>
                                              <Ionicons 
                                                name={isShow ? 'mic-outline' : isRehearsal ? 'musical-notes-outline' : 'clipboard-outline'} 
                                                size={10} 
                                                color={typeColor} 
                                              />
                                              <Text style={{ 
                                                fontSize: 9.5, 
                                                fontWeight: '900', 
                                                color: typeColor 
                                              }}>
                                                {typeLabel.toUpperCase()}
                                              </Text>
                                            </View>

                                            {eventLocation ? (
                                              <View style={{
                                                backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
                                                borderColor: colors.border,
                                                borderWidth: 1,
                                                borderRadius: 6,
                                                paddingHorizontal: 7,
                                                paddingVertical: 2,
                                                flexDirection: 'row',
                                                alignItems: 'center',
                                                gap: 4,
                                                maxWidth: 170,
                                              }}>
                                                <Ionicons name="location-outline" size={11} color={colors.textMuted} />
                                                <Text style={{ fontSize: 10.5, fontWeight: '600', color: colors.textMuted }} numberOfLines={1}>
                                                  {eventLocation}
                                                </Text>
                                              </View>
                                            ) : null}

                                            {setlist.time ? (
                                              <View style={{
                                                backgroundColor: colors.primary + '12',
                                                borderColor: colors.primary + '30',
                                                borderWidth: 1,
                                                borderRadius: 6,
                                                paddingHorizontal: 6,
                                                paddingVertical: 2,
                                                flexDirection: 'row',
                                                alignItems: 'center',
                                                gap: 3
                                              }}>
                                                <Ionicons name="time-outline" size={10} color={colors.primary} />
                                                <Text style={{ fontSize: 9.5, fontWeight: '700', color: colors.primary }}>
                                                  {setlist.time}
                                                </Text>
                                              </View>
                                            ) : null}
                                          </View>
                                        );
                                      })()}
                                    </View>

                                    {/* Band Logo Avatar (DIREITA) */}
                                    <View style={{ marginLeft: 4 }}>
                                      {setlist.bandImageUri ? (
                                        <Image source={{ uri: setlist.bandImageUri }} style={{ width: 40, height: 40, borderRadius: 20, opacity: 0.8 }} />
                                      ) : (
                                        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.border, justifyContent: 'center', alignItems: 'center' }}>
                                          <Text style={{ fontSize: 13, fontWeight: '900', color: colors.textMuted }}>
                                            {getBandInitials(setlist.bandName || '')}
                                          </Text>
                                        </View>
                                      )}
                                    </View>
                                  </Pressable>
                                );
                              })}
                            </View>
                          )}
                        </View>
                      );
                    });
                  })()}
                </View>
            </View>
          )}

        </ScrollView>

        {isCloudSyncing && (
          <View 
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              justifyContent: 'center',
              alignItems: 'center',
              backgroundColor: isDark ? 'rgba(0,0,0,0.5)' : 'rgba(255,255,255,0.6)',
              zIndex: 999,
            }}
            pointerEvents="none"
          >
            <View style={{
              paddingVertical: 22,
              paddingHorizontal: 28,
              borderRadius: 20,
              backgroundColor: colors.cardBackground,
              borderWidth: 1.5,
              borderColor: colors.primary + '50',
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: isDark ? 0.4 : 0.15,
              shadowRadius: 16,
              elevation: 8,
            }}>
              <ActivityIndicator size="large" color={colors.primary} style={{ marginBottom: 12 }} />
              <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text, textAlign: 'center' }}>
                {t('syncingWithCloud') || 'Sincronizando dados com a nuvem...'}
              </Text>
              <Text style={{ fontSize: 12, color: colors.textMuted, textAlign: 'center', marginTop: 4 }}>
                {t('pleaseWait') || 'Aguarde um momento...'}
              </Text>
            </View>
          </View>
        )}
      </View>
    );
  };

  // ABA BANDAS / PROJETOS
  const renderBandsTab = () => {
    // A aba Bandas não possui busca própria: não filtrar pelo searchQuery do Songbook
    const filteredBands = bands || [];

    return (
      <View style={{ flex: 1 }}>
        <View style={styles.tabHeaderRow}>
          <TourSpot id="proj_status" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={[styles.headerCountBadge, { backgroundColor: colors.primary + '15', borderColor: colors.primary + '35' }]}>
              <Text style={[styles.headerCountText, { color: colors.primary }]}>{bands.length}</Text>
            </View>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('projectsTab') || t('bands') || 'Projetos'}</Text>
            {renderOnlineStatusIndicator()}
          </TourSpot>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <HelpIconButton onPress={() => setHelpTopic('projects')} />
            <TourSpot id="proj_create">
              <Pressable 
                style={({ pressed }) => [
                  styles.quickAddButton,
                  { backgroundColor: colors.primary, transform: [{ scale: pressed ? 0.95 : 1 }] }
                ]}
                onPress={() => {
                  setEditingBand(null);
                  setShowBandModal(true);
                }}
              >
                <Text style={styles.quickAddText}>{t('createBandBtn')}</Text>
              </Pressable>
            </TourSpot>
          </View>
        </View>

        <TourSpot id="proj_list" style={{ flex: 1 }}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingTop: 10, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshingBands && !isCloudSyncing}
              onRefresh={handleRefreshBands}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
        >
          {(() => {
            const pendingInvites = (receivedInvites || []).filter(i => i.status === 'pending');
            const hasNoContent = filteredBands.length === 0 && pendingInvites.length === 0;

            if (isCloudSyncing) {
              return (
                <View style={{
                  flex: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingVertical: 90,
                  paddingHorizontal: 24,
                  minHeight: 340
                }}>
                  <SyncLoadingSpinner percent={syncProgress.percent || 0} colors={colors} isDark={isDark} />
                  <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text, textAlign: 'center', marginBottom: 6 }}>
                    {t('syncingBandsTitle') || 'Sincronizando Bandas...'}
                  </Text>
                  <Text style={{ fontSize: 13, color: colors.textMuted, textAlign: 'center' }}>
                    {syncProgress.bandName 
                      ? `${t('syncingBandItem') || 'Carregando'} ${syncProgress.bandName}... (${syncProgress.current}/${syncProgress.total})`
                      : (t('loadingCloudBandsSub') || 'Carregando repertório, eventos e membros...')}
                  </Text>
                  {/* Barra de progresso visual */}
                  <View style={{
                    width: 220,
                    height: 6,
                    backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                    borderRadius: 3,
                    marginTop: 18,
                    overflow: 'hidden'
                  }}>
                    <View style={{
                      width: `${Math.max(5, syncProgress.percent || 0)}%`,
                      height: '100%',
                      backgroundColor: colors.primary,
                      borderRadius: 3
                    }} />
                  </View>
                </View>
              );
            }

            if (hasNoContent) {
              return (
                <View style={[styles.emptyContainer, { marginTop: 20 }]}>
                  <Ionicons name="people-outline" size={48} color={colors.textMuted} />
                  <Text style={[styles.emptyTitle, { color: colors.text }]}>{t('noBandsRegistered') || 'Nenhuma banda cadastrada'}</Text>
                  <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
                    {t('clickToAddBand') || 'Clique em "+ Criar Banda" para adicionar seu projeto musical.'}
                  </Text>
                  {isLoggedIn && (
                    <Pressable
                      style={({ pressed }) => [
                        styles.quickAddButton,
                        {
                          backgroundColor: colors.primary,
                          marginTop: 16,
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                          paddingHorizontal: 16,
                          transform: [{ scale: pressed ? 0.95 : 1 }]
                        }
                      ]}
                      onPress={handleRefreshBands}
                    >
                      <Ionicons name="cloud-download-outline" size={16} color="#FFF" />
                      <Text style={[styles.quickAddText, { color: '#FFF' }]}>{t('syncBtn') || 'Sincronizar da Nuvem'}</Text>
                    </Pressable>
                  )}
                </View>
              );
            }

            return (
              <>
                {/* CARDS DE CONVITES RECEBIDOS (Apresentados como cards de banda com texto e botões de aceitar/recusar) */}
                {pendingInvites.map(inv => {
                  let inviteTags = [];
                  if (inv.genres) {
                    try {
                      inviteTags = typeof inv.genres === 'string' && inv.genres.startsWith('[')
                        ? JSON.parse(inv.genres)
                        : (Array.isArray(inv.genres) ? inv.genres : String(inv.genres).split(',').map(s => s.trim()).filter(Boolean));
                    } catch (e) {
                      inviteTags = Array.isArray(inv.genres) ? inv.genres : String(inv.genres).split(',').map(s => s.trim()).filter(Boolean);
                    }
                  }
                  if (!inviteTags || inviteTags.length === 0) {
                    inviteTags = ['Rock', 'Indie', 'Post-Punk'];
                  }
                  inviteTags = inviteTags.map(t => String(t).replace(/^#+/, '').trim()).filter(Boolean).slice(0, 4);

                  return (
                    <Pressable
                      key={`invite-band-${inv.id}`}
                      style={({ pressed }) => [
                        {
                          backgroundColor: colors.cardBackground,
                          borderRadius: 20,
                          padding: 18,
                          marginBottom: 16,
                          elevation: 4,
                          shadowColor: '#000',
                          shadowOffset: { width: 0, height: 4 },
                          shadowOpacity: 0.12,
                          shadowRadius: 8,
                          borderWidth: 2,
                          borderColor: isDark ? 'rgba(245, 158, 11, 0.45)' : 'rgba(245, 158, 11, 0.35)',
                          transform: [{ scale: pressed ? 0.98 : 1 }]
                        }
                      ]}
                      onPress={() => handleOpenBandPublicProfile(inv)}
                    >
                      {/* Cabeçalho do Card (Logo + Nome + Vaga + Local) */}
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                        <View style={{
                          width: 60,
                          height: 60,
                          borderRadius: 30,
                          borderWidth: 2,
                          borderColor: '#f59e0b',
                          backgroundColor: isDark ? 'rgba(245, 158, 11, 0.18)' : 'rgba(245, 158, 11, 0.12)',
                          justifyContent: 'center',
                          alignItems: 'center',
                          marginRight: 14,
                        }}>
                          {inv.bandImage ? (
                            <Image source={{ uri: inv.bandImage }} style={{ width: 54, height: 54, borderRadius: 27 }} />
                          ) : (
                            <Text style={{ fontSize: 22, fontWeight: '900', color: '#f59e0b' }}>
                              {getBandInitials(inv.bandName)}
                            </Text>
                          )}
                        </View>

                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 18, fontWeight: '900', color: colors.text, letterSpacing: -0.2 }} numberOfLines={1}>
                            {inv.bandName}
                          </Text>

                          <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.primary, marginTop: 2 }}>
                            Vaga: {inv.role || 'Músico'}
                          </Text>

                          {(inv.city || inv.state) && (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 3 }}>
                              <Ionicons name="location-outline" size={11} color={colors.primary} />
                              <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textMuted }} numberOfLines={1}>
                                {[inv.city, inv.state].filter(Boolean).join(', ')}
                              </Text>
                            </View>
                          )}
                        </View>
                      </View>

                      {/* Mostradores: Somente Ícones com os Números */}
                      <View style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-around',
                        backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
                        borderRadius: 12,
                        paddingHorizontal: 12,
                        paddingVertical: 10,
                        marginBottom: 10
                      }}>
                        {/* Músicas (Nota Musical) */}
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Ionicons name="musical-notes" size={18} color={colors.primary} />
                          <Text style={{ fontSize: 14, fontWeight: '900', color: colors.text }}>{inv.songsCount || 14}</Text>
                        </View>

                        {/* Integrantes */}
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Ionicons name="people-outline" size={18} color={colors.primary} />
                          <Text style={{ fontSize: 14, fontWeight: '900', color: colors.text }}>{inv.membersCount || 4}</Text>
                        </View>

                        {/* Shows */}
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Ionicons name="calendar-outline" size={18} color={colors.primary} />
                          <Text style={{ fontSize: 14, fontWeight: '900', color: colors.text }}>{inv.showsCount || 3}</Text>
                        </View>

                        {/* Ensaios (Fone de Ouvido) */}
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Ionicons name="headset-outline" size={18} color={colors.primary} />
                          <Text style={{ fontSize: 14, fontWeight: '900', color: colors.text }}>{inv.rehearsalsCount || 8}</Text>
                        </View>
                      </View>

                      {/* Até 4 Tags de Estilo da Banda (Pílulas) */}
                      {inviteTags.length > 0 && (
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 5, marginBottom: 12, paddingHorizontal: 2 }}>
                          {inviteTags.map((tag, idx) => (
                            <View key={idx} style={{ backgroundColor: colors.primary + '18', borderColor: colors.primary + '30', borderWidth: 1, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 }}>
                              <Text style={{ fontSize: 10, fontWeight: '800', color: colors.primary }}>
                                {tag}
                              </Text>
                            </View>
                          ))}
                        </View>
                      )}

                      {/* TEXTO DE CONVITE ABAIXO DAS PÍLULAS DE ESTILO + BOTÕES CIRCULARES VERDE E VERMELHO */}
                      <View style={{
                        paddingTop: 12,
                        borderTopWidth: 1,
                        borderTopColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                      }}>
                        {/* Texto de Convite */}
                        <View style={{
                          backgroundColor: isDark ? 'rgba(245, 158, 11, 0.08)' : 'rgba(245, 158, 11, 0.06)',
                          borderColor: isDark ? 'rgba(245, 158, 11, 0.25)' : 'rgba(245, 158, 11, 0.2)',
                          borderWidth: 1,
                          borderRadius: 14,
                          padding: 12,
                          marginBottom: 12
                        }}>
                          <Text style={{ fontSize: 12.5, color: colors.text, fontStyle: 'italic', lineHeight: 18 }}>
                            "{inv.message || `Convidamos você para integrar nossa banda como ${inv.role || 'músico(a)'}!`}"
                          </Text>
                        </View>

                        {/* Linha com texto explicativo e botões circulares verde/vermelho */}
                        <View style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          paddingHorizontal: 2
                        }}>
                          <View style={{ flex: 1, marginRight: 12 }}>
                            <Text style={{ fontSize: 12.5, fontWeight: '800', color: colors.text }}>
                              Aceitar convite da banda?
                            </Text>
                            <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 1 }}>
                              Liberará repertório, membros e finanças
                            </Text>
                          </View>

                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                            {/* Botão Circular Vermelho (Recusar) */}
                            <Pressable
                              style={({ pressed }) => [{
                                width: 44,
                                height: 44,
                                borderRadius: 22,
                                backgroundColor: '#ef4444',
                                justifyContent: 'center',
                                alignItems: 'center',
                                elevation: 4,
                                shadowColor: '#ef4444',
                                shadowOffset: { width: 0, height: 2 },
                                shadowOpacity: 0.35,
                                shadowRadius: 4,
                                transform: [{ scale: pressed ? 0.90 : 1 }]
                              }]}
                              onPress={() => handleRejectInvite(inv)}
                              hitSlop={8}
                            >
                              <Ionicons name="close" size={24} color="#ffffff" />
                            </Pressable>

                            {/* Botão Circular Verde (Aceitar) */}
                            <Pressable
                              style={({ pressed }) => [{
                                width: 44,
                                height: 44,
                                borderRadius: 22,
                                backgroundColor: '#10b981',
                                justifyContent: 'center',
                                alignItems: 'center',
                                elevation: 4,
                                shadowColor: '#10b981',
                                shadowOffset: { width: 0, height: 2 },
                                shadowOpacity: 0.35,
                                shadowRadius: 4,
                                transform: [{ scale: pressed ? 0.90 : 1 }]
                              }]}
                              onPress={() => handleAcceptInvite(inv)}
                              hitSlop={8}
                            >
                              <Ionicons name="checkmark" size={24} color="#ffffff" />
                            </Pressable>
                          </View>
                        </View>
                      </View>
                    </Pressable>
                  );
                })}

                {/* DEMAIS BANDAS */}
                {filteredBands.map(band => {
              // Deslogado: mesmo bandas vinculadas à nuvem exibem a cópia local (SQLite)
              const isOnline = Boolean(band.cloudId) && isLoggedIn;
              let onlineSync = null;
              if (isOnline && band.syncDataJson) {
                try {
                  onlineSync = typeof band.syncDataJson === 'string' ? JSON.parse(band.syncDataJson) : band.syncDataJson;
                } catch (e) {}
              }

              const isSyncingThisBand = Boolean(syncingBandsMap[String(band.id)] || (band.cloudId && syncingBandsMap[String(band.cloudId)]));

              // MODO ONLINE: consulta dados da API (syncDataJson), com fallback para o SQLite
              // MODO OFFLINE: consulta dados do SQLite (setlists, songs, etc)
              const localSetlists = setlists.filter(s => s && s.myBandId === band.id);
              const bSetlists = isOnline
                ? ((onlineSync?.setlists && onlineSync.setlists.length > 0) ? onlineSync.setlists : localSetlists)
                : localSetlists;
              const showsCount = bSetlists.filter(s => s.type === 'show').length;
              const rehearsalsCount = bSetlists.filter(s => s.type !== 'show').length;

              const localSongs = (band.songsList && band.songsList.length > 0)
                ? band.songsList
                : songs.filter(s => s && (s.myBandId === band.id || (s.originalBand && band.name && s.originalBand.toLowerCase().includes(band.name.toLowerCase()))));
              const songsCount = isOnline 
                ? ((onlineSync?.songs && onlineSync.songs.length > 0) ? onlineSync.songs.length : (band.songsCount || localSongs.length))
                : (band.songsCount || localSongs.length);
              const membersCount = isOnline 
                ? (band.membersCount || onlineSync?.members?.length || 0) 
                : (band.membersCount || 0);

              // Top 4 style tags by percentage
              const tagCounts = {};
              let totalTagsCount = 0;
              const bSongs = isOnline
                ? ((onlineSync?.songs && onlineSync.songs.length > 0) ? onlineSync.songs : localSongs)
                : localSongs;
              
              bSongs.forEach(s => {
                if (s.style && s.style.trim()) {
                  s.style.split(',').forEach(st => {
                    const cleanTag = st.trim();
                    if (cleanTag) {
                      tagCounts[cleanTag] = (tagCounts[cleanTag] || 0) + 1;
                      totalTagsCount += 1;
                    }
                  });
                }
              });

              const sortedTags = Object.keys(tagCounts)
                .map(tag => ({
                  tag,
                  count: tagCounts[tag],
                  percentage: totalTagsCount > 0 ? Math.round((tagCounts[tag] / totalTagsCount) * 100) : 0
                }))
                .sort((a, b) => b.count - a.count)
                .slice(0, 4);

              // Tags do estilo da banda (até 4 tags cadastradas ou fallback das músicas)
              let bandTags = [];
              if (band.genres) {
                try {
                  bandTags = typeof band.genres === 'string' && band.genres.startsWith('[')
                    ? JSON.parse(band.genres)
                    : String(band.genres).split(',').map(s => s.trim()).filter(Boolean);
                } catch (e) {
                  bandTags = String(band.genres).split(',').map(s => s.trim()).filter(Boolean);
                }
              }
              if (bandTags.length === 0 && sortedTags.length > 0) {
                bandTags = sortedTags.map(st => st.tag);
              }
              bandTags = bandTags.slice(0, 4);

              // Financial cacheets per year
              const currentYear = new Date().getFullYear();
              const prevYear = currentYear - 1;
              let currentYearCache = 0;
              let prevYearCache = 0;

              bSetlists.forEach(sl => {
                const rawCache = sl.cacheê || sl.cache || sl.valCache || sl.value;
                const amt = parseFloat(String(rawCache || 0).replace(/[^\d.,]/g, '').replace(',', '.')) || 0;
                if (amt > 0 && sl.date) {
                  const cleanDate = String(sl.date).trim();
                  let yr = 0;
                  if (cleanDate.includes('-')) {
                    yr = parseInt(cleanDate.split('-')[0], 10);
                  } else if (cleanDate.includes('/')) {
                    const parts = cleanDate.split('/');
                    if (parts.length === 3) {
                      yr = parseInt(parts[2], 10);
                      if (yr < 100) yr += 2000;
                    }
                  }
                  if (yr === currentYear) currentYearCache += amt;
                  else if (yr === prevYear) prevYearCache += amt;
                }
              });

              (band.finances || []).forEach(fin => {
                if (fin.type === 'income' && fin.amount > 0) {
                  const cleanDate = String(fin.date || '').trim();
                  let yr = 0;
                  if (cleanDate.includes('-')) {
                    yr = parseInt(cleanDate.split('-')[0], 10);
                  } else if (cleanDate.includes('/')) {
                    const parts = cleanDate.split('/');
                    if (parts.length === 3) {
                      yr = parseInt(parts[2], 10);
                      if (yr < 100) yr += 2000;
                    }
                  }
                  if (yr === currentYear) currentYearCache += fin.amount;
                  else if (yr === prevYear) prevYearCache += fin.amount;
                }
              });

              return (
                <Pressable
                  key={band.id}
                  style={({ pressed }) => [
                    {
                      backgroundColor: colors.cardBackground,
                      borderRadius: 20,
                      padding: 18,
                      marginBottom: 16,
                      elevation: 4,
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: 0.12,
                      shadowRadius: 8,
                      transform: [{ scale: pressed ? 0.98 : 1 }]
                    }
                  ]}
                  onPress={() => handleOpenBand(band)}
                >
                  {/* Cabeçalho do Card (Logo + Nome + Data Desde) */}
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                    <View style={{
                      width: 60,
                      height: 60,
                      borderRadius: 30,
                      borderWidth: 2,
                      borderColor: colors.primary,
                      backgroundColor: colors.primary + '18',
                      justifyContent: 'center',
                      alignItems: 'center',
                      marginRight: 14,
                    }}>
                      {band.imageUri && !failedBandImages[band.id] ? (
                        <Image
                          source={{ uri: band.imageUri }}
                          style={{ width: 54, height: 54, borderRadius: 27 }}
                          onError={() => {
                            if (band.cloudId && api.getBandLogoUrl) {
                              const apiLogo = api.getBandLogoUrl(band.cloudId);
                              if (band.imageUri !== apiLogo) {
                                band.imageUri = apiLogo;
                                return;
                              }
                            }
                            setFailedBandImages(prev => ({ ...prev, [band.id]: true }));
                          }}
                        />
                      ) : (
                        <Text style={{ fontSize: 22, fontWeight: '900', color: colors.primary }}>
                          {getBandInitials(band.name)}
                        </Text>
                      )}
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 18, fontWeight: '900', color: colors.text, letterSpacing: -0.2 }} numberOfLines={1}>
                        {band.name}
                      </Text>

                      <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textMuted, marginTop: 2 }}>
                        {t('since')}: {band.startDate ? band.startDate : (currentYear - 1)}{band.endDate ? ` ${t('until')} ${band.endDate}` : ''}
                      </Text>

                      {(band.city || band.state) && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 3 }}>
                          <Ionicons name="location-outline" size={11} color={colors.primary} />
                          <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textMuted }} numberOfLines={1}>
                            {[band.city, band.state].filter(Boolean).join(', ')}{band.country && band.country !== 'Brasil' ? ` • ${band.country}` : ''}
                          </Text>
                        </View>
                      )}
                    </View>

                    {/* SINO DE NOVIDADES / NOTIFICAÇÃO DA BANDA (PADRÃO WEB) + CHEVRON */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 8 }}>
                      {(() => {
                        const hasNews = hasBandTimelineNews(band);
                        return (
                          <Pressable
                            style={({ pressed }) => [
                              {
                                width: 34,
                                height: 34,
                                borderRadius: 17,
                                alignItems: 'center',
                                justifyContent: 'center',
                                backgroundColor: hasNews ? 'rgba(34, 197, 94, 0.18)' : (isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.04)'),
                                borderWidth: 1,
                                borderColor: hasNews ? 'rgba(34, 197, 94, 0.45)' : (isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'),
                              },
                              pressed && { opacity: 0.7, transform: [{ scale: 0.92 }] },
                            ]}
                            onPress={() => handleOpenBand(band)}
                            hitSlop={6}
                            accessibilityLabel={hasNews ? (t('bandTimelineNewsTitle') || 'Novidades na banda') : (t('bandAllUpdated') || 'Tudo atualizado')}
                          >
                            <Ionicons
                              name={hasNews ? "notifications" : "notifications-outline"}
                              size={17}
                              color={hasNews ? "#22c55e" : colors.textMuted}
                            />
                          </Pressable>
                        );
                      })()}

                      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                    </View>
                  </View>

                  {/* Mostradores: Somente Ícones com os Números */}
                  <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-around',
                    backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
                    borderRadius: 12,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    marginBottom: 10
                  }}>
                    {/* Músicas (Nota Musical) */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons name="musical-notes" size={18} color={colors.primary} />
                      <Text style={{ fontSize: 14, fontWeight: '900', color: colors.text }}>{songsCount}</Text>
                    </View>

                    {/* Integrantes */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons name="people-outline" size={18} color={colors.primary} />
                      <Text style={{ fontSize: 14, fontWeight: '900', color: colors.text }}>{membersCount}</Text>
                    </View>

                    {/* Shows */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons name="calendar-outline" size={18} color={colors.primary} />
                      <Text style={{ fontSize: 14, fontWeight: '900', color: colors.text }}>{showsCount}</Text>
                    </View>

                    {/* Ensaios (Fone de Ouvido) */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons name="headset-outline" size={18} color={colors.primary} />
                      <Text style={{ fontSize: 14, fontWeight: '900', color: colors.text }}>{rehearsalsCount}</Text>
                    </View>

                    {/* Modalidade da Banda: Online ou Offline */}
                    {band.cloudId && isLoggedIn ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Ionicons name="cloud-done" size={17} color="#10b981" />
                        <Text style={{ fontSize: 12, fontWeight: '900', color: '#10b981' }}>Online</Text>
                      </View>
                    ) : band.cloudId ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Ionicons name="cloud-offline-outline" size={16} color="#f59e0b" />
                        <Text style={{ fontSize: 11, fontWeight: '900', color: '#f59e0b' }}>{t('offlineCopy')}</Text>
                      </View>
                    ) : (
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          handleRequestPublishBand(band);
                        }}
                        hitSlop={8}
                        style={({ pressed }) => [{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 4,
                          paddingHorizontal: 7,
                          paddingVertical: 3,
                          borderRadius: 8,
                          backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
                          borderWidth: 1,
                          borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)',
                          opacity: pressed ? 0.7 : 1
                        }]}
                      >
                        <Ionicons name="cloud-offline-outline" size={15} color={colors.textMuted} />
                        <Text style={{ fontSize: 11, fontWeight: '800', color: colors.textMuted }}>Offline</Text>
                      </Pressable>
                    )}
                  </View>

                  {/* Até 4 Tags de Estilo da Banda */}
                  {bandTags.length > 0 && (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 5, marginBottom: 10, paddingHorizontal: 2 }}>
                      {bandTags.map((tag, idx) => (
                        <View key={idx} style={{ backgroundColor: colors.primary + '18', borderColor: colors.primary + '30', borderWidth: 1, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 }}>
                          <Text style={{ fontSize: 10, fontWeight: '800', color: colors.primary }}>
                            {tag}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Cache section removed as requested */}
                </Pressable>
              );
            })}
          </>
        );
      })()}
        </ScrollView>
        </TourSpot>
      </View>
    );
  };

  const renderSongsTab = () => {
    const favoritesHeaderLabel =
      language === 'en' ? 'FAVORITES' : 'FAVORITOS';

    // Pure alphabetical ordering for A-Z letter sections (matching Web Songbook)
    const dir = songSortOrder === 'desc' ? -1 : 1;
    const alphaSongs = [...songs].sort((a, b) => {
      const valA = ((songSortBy === 'band' ? (a.originalBand || a.name) : (a.name || a.originalBand)) || '').trim();
      const valB = ((songSortBy === 'band' ? (b.originalBand || b.name) : (b.name || b.originalBand)) || '').trim();
      const cmp = valA.localeCompare(valB, undefined, { sensitivity: 'base' });
      if (cmp !== 0) return cmp * dir;
      return ((a.name || '').trim()).localeCompare((b.name || '').trim(), undefined, { sensitivity: 'base' });
    });

    const favSongs = alphaSongs.filter((s) => Boolean(s.isFavorite));
    const letterGroups = {};
    const letterOrder = [];

    alphaSongs.forEach((song) => {
      const raw = ((songSortBy === 'band' ? (song.originalBand || song.name) : (song.name || song.originalBand)) || '').trim();
      let letter = '#';
      if (raw) {
        const firstChar = raw
          .charAt(0)
          .toUpperCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        letter = /[A-Z]/.test(firstChar) ? firstChar : '#';
      }
      if (!letterGroups[letter]) {
        letterGroups[letter] = [];
        letterOrder.push(letter);
      }
      letterGroups[letter].push(song);
    });

    let firstSongCardSpotTaken = false;
    const renderSongCardWithSpot = (song, reactKey) => {
      const card = (
        <SongListItem
          key={reactKey}
          song={song}
          onSelect={(selectedSong) => setActiveSongDetail(selectedSong)}
          onToggleFavorite={handleToggleFavoriteSong}
          sortBy={songSortBy}
        />
      );
      if (!firstSongCardSpotTaken) {
        firstSongCardSpotTaken = true;
        return (
          <TourSpot key={reactKey} id="sb_cards_area">
            <SongListItem
              song={song}
              onSelect={(selectedSong) => setActiveSongDetail(selectedSong)}
              onToggleFavorite={handleToggleFavoriteSong}
              sortBy={songSortBy}
            />
          </TourSpot>
        );
      }
      return card;
    };

    return (
      <View style={{ flex: 1 }}>
        <View style={styles.tabHeaderRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={[styles.headerCountBadge, { backgroundColor: colors.primary + '15', borderColor: colors.primary + '35' }]}>
              <Text style={[styles.headerCountText, { color: colors.primary }]}>{songs.length}</Text>
            </View>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('songbookTab') || t('songs') || 'Songbook'}</Text>
            <TourSpot id="sb_cloud">
              {renderOnlineStatusIndicator()}
            </TourSpot>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <HelpIconButton
              onPress={() => setHelpTopic('songbook')}
              style={{ width: 36, height: 36, borderRadius: 18 }}
            />
            <TourSpot id="sb_import">
              <Pressable
                style={({ pressed }) => [
                  styles.circleAddButton,
                  {
                    backgroundColor: colors.secondary + '1A',
                    borderColor: colors.secondary + '65',
                    borderWidth: 1.3,
                    shadowOpacity: 0,
                    elevation: 0,
                    transform: [{ scale: pressed ? 0.92 : 1 }],
                  },
                ]}
                onPress={() => handleOpenImportOptions('song')}
                accessibilityLabel={t('importBtnText') || 'Importar Música'}
              >
                <Ionicons name="download-outline" size={19} color={colors.secondary} />
              </Pressable>
            </TourSpot>
            <TourSpot id="sb_add">
              <Pressable 
                style={({ pressed }) => [
                  styles.circleAddButton,
                  { backgroundColor: colors.primary, transform: [{ scale: pressed ? 0.92 : 1 }] }
                ]}
                onPress={() => setActiveSongDetail({})}
                accessibilityLabel={t('addSong') || "Adicionar Música"}
              >
                <Ionicons name="add" size={24} color="#ffffff" />
              </Pressable>
            </TourSpot>
          </View>
        </View>

        <TourSpot id="sb_search" style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16, gap: 8 }}>
          <TextInput
            style={[styles.searchInput, { 
              flex: 1,
              backgroundColor: colors.cardBackground, 
              color: colors.inputText,
              borderColor: colors.border,
              marginBottom: 0
            }]}
            placeholder={t('searchPlaceholderDesc')}
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            maxLength={100}
          />
          <Pressable 
            style={({ pressed }) => [
              styles.eyeButtonNextToSearch,
              { 
                backgroundColor: colors.cardBackground,
                borderColor: colors.border,
                borderWidth: 1.5,
                opacity: pressed ? 0.7 : 1
              }
            ]}
            onPress={() => setShowStyleFilters(!showStyleFilters)}
          >
            <Ionicons 
              name={showStyleFilters ? "pricetags" : "pricetags-outline"} 
              size={18} 
              color={showStyleFilters ? colors.primary : colors.textMuted} 
            />
          </Pressable>
        </TourSpot>

        {showStyleFilters && songStyles.length > 0 && (
          <View style={styles.tagFilterContainer}>
            {/* Chip "Todos" */}
            <Pressable
              style={({ pressed }) => [
                styles.smallFilterChip,
                { 
                  backgroundColor: colors.cardBackground, 
                  borderColor: colors.border,
                  transform: [{ scale: pressed ? 0.95 : 1 }]
                },
                selectedStyles.length === 0 && { borderColor: colors.primary, borderWidth: 1.5 }
              ]}
              onPress={() => setSelectedStyles([])}
            >
              <Text style={[
                styles.smallFilterChipText, 
                { color: selectedStyles.length === 0 ? colors.primary : colors.text }
              ]}>
                {t('allLabel') || 'todos'}
              </Text>
            </Pressable>

            {/* Outras Tags */}
            {songStyles.map((style) => {
              const isSelected = selectedStyles.includes(style);
              return (
                <Pressable
                  key={style}
                  style={({ pressed }) => [
                    styles.smallFilterChip,
                    { 
                      backgroundColor: colors.cardBackground, 
                      borderColor: colors.border,
                      transform: [{ scale: pressed ? 0.95 : 1 }]
                    },
                    isSelected && { borderColor: colors.primary, borderWidth: 1.5 }
                  ]}
                  onPress={() => {
                    if (isSelected) {
                      setSelectedStyles(selectedStyles.filter(s => s !== style));
                    } else {
                      if (selectedStyles.length < 4) {
                        setSelectedStyles([...selectedStyles, style]);
                      } else {
                        Alert.alert(t('tagLimitReached') || 'Limite atingido', t('tagLimitMsg') || 'Você pode selecionar no máximo 4 tags ao mesmo tempo.');
                      }
                    }
                  }}
                >
                  <Text style={[
                    styles.smallFilterChipText, 
                    { color: isSelected ? colors.primary : colors.text }
                  ]}>
                    {style}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Linha de Ordenação */}
        <TourSpot id="sb_sort" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, marginTop: 2, paddingHorizontal: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="funnel-outline" size={14} color={colors.textMuted} />
            <Text style={{ fontSize: 11, fontWeight: '800', color: colors.textMuted, letterSpacing: 0.5 }}>
              {t('sortBy')}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable
              style={({ pressed }) => [
                styles.sortChipButton,
                { 
                  backgroundColor: colors.cardBackground, 
                  borderColor: songSortBy === 'band' ? colors.primary : colors.border,
                  borderWidth: songSortBy === 'band' ? 1.5 : 1,
                  opacity: pressed ? 0.8 : 1
                }
              ]}
              onPress={() => {
                if (songSortBy === 'band') {
                  setSongSortOrder(songSortOrder === 'asc' ? 'desc' : 'asc');
                } else {
                  setSongSortBy('band');
                  setSongSortOrder('asc');
                }
              }}
            >
              <Text style={{ 
                fontSize: 11, 
                fontWeight: '800', 
                color: songSortBy === 'band' ? colors.primary : colors.textMuted 
              }}>
                {t('band')} {songSortBy === 'band' ? (songSortOrder === 'asc' ? '▲ A-Z' : '▼ Z-A') : ''}
              </Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.sortChipButton,
                { 
                  backgroundColor: colors.cardBackground, 
                  borderColor: songSortBy === 'name' ? colors.primary : colors.border,
                  borderWidth: songSortBy === 'name' ? 1.5 : 1,
                  opacity: pressed ? 0.8 : 1
                }
              ]}
              onPress={() => {
                if (songSortBy === 'name') {
                  setSongSortOrder(songSortOrder === 'asc' ? 'desc' : 'asc');
                } else {
                  setSongSortBy('name');
                  setSongSortOrder('asc');
                }
              }}
            >
              <Text style={{ 
                fontSize: 11, 
                fontWeight: '800', 
                color: songSortBy === 'name' ? colors.primary : colors.textMuted 
              }}>
                {t('song')} {songSortBy === 'name' ? (songSortOrder === 'asc' ? '▲ A-Z' : '▼ Z-A') : ''}
              </Text>
            </Pressable>
          </View>
        </TourSpot>

        <ScrollView 
          style={{ flex: 1, marginTop: 0 }} 
          contentContainerStyle={{ paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshingSongs}
              onRefresh={handleRefreshSongs}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
        >
          {songs.length === 0 ? (
            <TourSpot id="sb_cards_area">
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                {t('noSongs')}
              </Text>
            </TourSpot>
          ) : (
            <>
              {/* CATEGORIA FAVORITOS FIXADA NO TOPO (IGUAL AO WEB) */}
              {favSongs.length > 0 && (
                <View style={{ marginBottom: 4 }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                      paddingTop: 8,
                      paddingBottom: 8,
                      paddingHorizontal: 2,
                    }}
                  >
                    <View
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: 'rgba(251, 191, 36, 0.2)',
                        borderColor: 'rgba(251, 191, 36, 0.48)',
                        borderWidth: 1.6,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Ionicons name="star" size={15} color="#fbbf24" />
                    </View>
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '900',
                        color: '#fbbf24',
                        letterSpacing: 0.7,
                      }}
                    >
                      {favoritesHeaderLabel}
                    </Text>
                    <View
                      style={{
                        flex: 1,
                        height: 1,
                        backgroundColor: 'rgba(251, 191, 36, 0.32)',
                      }}
                    />
                    <View
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 2,
                        borderRadius: 10,
                        backgroundColor: 'rgba(251, 191, 36, 0.14)',
                        borderWidth: 1,
                        borderColor: 'rgba(251, 191, 36, 0.3)',
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '800', color: '#fbbf24' }}>
                        {favSongs.length}
                      </Text>
                    </View>
                  </View>

                  {favSongs.map((song) => renderSongCardWithSpot(song, `fav_${song.id}`))}
                </View>
              )}

              {/* SEPARADORES POR LETRA (A, B, C... #) IGUAL AO WEB */}
              {letterOrder.map((letter) => (
                <View key={`letter_group_${letter}`} style={{ marginBottom: 4 }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                      paddingTop: 10,
                      paddingBottom: 8,
                      paddingHorizontal: 2,
                    }}
                  >
                    <View
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: colors.primary + '22',
                        borderColor: colors.primary,
                        borderWidth: 1.8,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: '900',
                          color: isDark ? '#ffffff' : colors.primary,
                        }}
                      >
                        {letter}
                      </Text>
                    </View>
                    <View
                      style={{
                        flex: 1,
                        height: 1,
                        backgroundColor: colors.primary + '38',
                      }}
                    />
                    <View
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 2,
                        borderRadius: 10,
                        backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
                        borderWidth: 1,
                        borderColor: isDark ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.08)',
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '800', color: colors.textMuted }}>
                        {letterGroups[letter].length}
                      </Text>
                    </View>
                  </View>

                  {letterGroups[letter].map((song) =>
                    renderSongCardWithSpot(song, `alpha_${letter}_${song.id}`)
                  )}
                </View>
              ))}
            </>
          )}
        </ScrollView>
      </View>
    );
  };

  const renderSetlistsTab = () => {
    const activeBand = bands.find(b => String(b.id) === String(selectedBandId));

    // Mapear eventos globais da API (/Events)
    const mappedApiEvents = (onlineEvents || []).map(ev => {
      const matchBand = bands.find(b => b.cloudId && String(b.cloudId) === String(ev.bandId));
      return {
        id: `apiev_${ev.id}`,
        cloudEventId: ev.id,
        name: ev.title || 'Show',
        title: ev.title || 'Show',
        type: (ev.eventType || 'show').toLowerCase() === 'rehearsal' ? 'ensaio' : 'show',
        date: ev.date || '',
        time: ev.time || '',
        local: ev.location || ev.city || '',
        venue: ev.location || '',
        city: ev.city || '',
        state: ev.state || '',
        cachê: ev.cacheValue != null ? String(ev.cacheValue) : '',
        cache: ev.cacheValue != null ? String(ev.cacheValue) : '',
        notes: ev.notes || '',
        status: ev.status || 'Confirmed',
        myBandId: matchBand ? matchBand.id : (ev.bandId ? String(ev.bandId) : null),
        bandName: ev.bandName || (matchBand ? matchBand.name : ''),
        bandImageUri: matchBand?.imageUri || null,
        isOnline: true
      };
    });

    // MODO ONLINE: se uma banda online foi selecionada no filtro, usa ESTRITAMENTE a API (syncDataJson + apiEvents)
    let bandOnlineSetlists = null;
    if (activeBand && activeBand.cloudId) {
      bandOnlineSetlists = [];
      if (activeBand.syncDataJson) {
        try {
          const sync = typeof activeBand.syncDataJson === 'string' ? JSON.parse(activeBand.syncDataJson) : activeBand.syncDataJson;
          if (sync && Array.isArray(sync.setlists)) {
            sync.setlists.forEach(sl => {
              bandOnlineSetlists.push({
                ...sl,
                myBandId: activeBand.id,
                bandName: activeBand.name,
                bandImageUri: activeBand.imageUri,
                id: sl.id || `cloud_${sl.name}`,
                isOnline: true
              });
            });
          }
        } catch (e) {}
      }
      mappedApiEvents.forEach(ev => {
        if (ev.myBandId && String(ev.myBandId) === String(activeBand.id)) {
          const exists = bandOnlineSetlists.some(s => 
            (s.cloudEventId && s.cloudEventId === ev.cloudEventId) ||
            (s.name?.toLowerCase().trim() === ev.name?.toLowerCase().trim() && (s.date || '').trim() === (ev.date || '').trim())
          );
          if (!exists) bandOnlineSetlists.push(ev);
        }
      });
    }

    // 1. Filtrar setlists pela banda selecionada ou mesclar tudo no modo "Todas as Bandas"
    let filteredSetlists = [];
    if (selectedBandId) {
      filteredSetlists = activeBand?.cloudId 
        ? (bandOnlineSetlists || []) 
        : setlists.filter(s => String(s.myBandId) === String(selectedBandId));
    } else {
      // 1. Setlists offline do SQLite
      const offlineSetlists = setlists.filter(s => {
        const b = bands.find(x => x.id === s.myBandId);
        return !b || !b.cloudId;
      });

      // 2. Setlists de todas as bandas online
      const allOnlineBandSetlists = [];
      bands.forEach(b => {
        if (b.cloudId && b.syncDataJson) {
          try {
            const sync = typeof b.syncDataJson === 'string' ? JSON.parse(b.syncDataJson) : b.syncDataJson;
            if (sync && Array.isArray(sync.setlists)) {
              sync.setlists.forEach(sl => {
                allOnlineBandSetlists.push({
                  ...sl,
                  myBandId: b.id,
                  bandName: b.name,
                  bandImageUri: b.imageUri,
                  id: sl.id || `cloud_${b.id}_${sl.name}`,
                  isOnline: true
                });
              });
            }
          } catch (e) {}
        }
      });

      // Mescla tudo deduplicando
      const seenKeys = new Set();
      const combined = [...offlineSetlists, ...allOnlineBandSetlists, ...mappedApiEvents];
      for (const item of combined) {
        const key = `${(item.name || item.title || '').trim().toLowerCase()}_${(item.date || '').trim()}_${(item.myBandId || '')}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          filteredSetlists.push(item);
        }
      }
    }

    // 2. Filtrar setlists pelo tipo selecionado
    if (selectedSetlistType !== '') {
      filteredSetlists = filteredSetlists.filter(s => s.type === selectedSetlistType);
    }

    const favoriteSetlists = filteredSetlists.filter(s => s.isFavorite);
    const nonFavoriteSetlists = filteredSetlists.filter(s => !s.isFavorite);
    const upcomingSetlists = nonFavoriteSetlists.filter(s => isFutureDate(s.date));
    const pastSetlists = nonFavoriteSetlists.filter(s => !isFutureDate(s.date));

    const setlistTypes = [
      { key: '', label: language === 'en' ? 'All' : language === 'es' ? 'Todos' : 'Todos' },
      { key: 'show', label: `🎤 ${t('show').toUpperCase()}S` },
      { key: 'ensaio', label: `🎸 ${t('rehearsal').toUpperCase()}S` },
      { key: 'repertório', label: `📋 ${t('repertoire').toUpperCase()}` },
    ];

    return (
      <View style={{ flex: 1 }}>
        <View style={styles.tabHeaderRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={[styles.headerCountBadge, { backgroundColor: colors.primary + '15', borderColor: colors.primary + '35' }]}>
              <Text style={[styles.headerCountText, { color: colors.primary }]}>{filteredSetlists.length}</Text>
            </View>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t('setlists')}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable 
              style={({ pressed }) => [
                styles.quickAddButton,
                { backgroundColor: colors.secondary + '20', borderColor: colors.secondary + '60', borderWidth: 1, transform: [{ scale: pressed ? 0.95 : 1 }] }
              ]}
              onPress={() => handleOpenImportOptions('setlist')}
            >
              <Text style={[styles.quickAddText, { color: colors.secondary }]}>{t('importBtnText')}</Text>
            </Pressable>
            <Pressable 
              style={({ pressed }) => [
                styles.quickAddButton,
                { backgroundColor: colors.primary, transform: [{ scale: pressed ? 0.95 : 1 }] }
              ]}
              onPress={() => { setActiveSetlistDetail({}); }}
            >
              <Text style={styles.quickAddText}>{t('addSetlist')}</Text>
            </Pressable>
          </View>
        </View>

        {/* Barra de Filtros Consolidada (Tipo e Banda) */}
        <View style={{ 
          flexDirection: 'row', 
          alignItems: 'center', 
          gap: 10, 
          paddingHorizontal: 4, 
          marginBottom: 12 
        }}>
          {/* Botão Único de Ciclo de Tipo */}
          <Pressable
            style={({ pressed }) => [
              {
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                backgroundColor: colors.cardBackground,
                borderColor: selectedSetlistType !== '' ? colors.primary : colors.border,
                borderWidth: 1.5,
                borderRadius: 8,
                paddingVertical: 10,
                height: 48,
                transform: [{ scale: pressed ? 0.98 : 1 }]
              }
            ]}
            onPress={() => {
              if (typeof Vibration !== 'undefined') Vibration.vibrate(10);
              if (selectedSetlistType === '') {
                setSelectedSetlistType('show');
              } else if (selectedSetlistType === 'show') {
                setSelectedSetlistType('ensaio');
              } else {
                setSelectedSetlistType('');
              }
            }}
          >
            <Ionicons 
              name={
                selectedSetlistType === 'show' ? 'mic' : 
                selectedSetlistType === 'ensaio' ? 'musical-notes' : 
                selectedSetlistType === 'repertório' ? 'clipboard' : 
                'funnel-outline'
              } 
              size={15} 
              color={selectedSetlistType !== '' ? colors.primary : colors.text} 
            />
            <Text style={{ 
              fontSize: 12, 
              fontWeight: '900', 
              color: selectedSetlistType !== '' ? colors.primary : colors.text 
            }}>
              {selectedSetlistType === 'show' ? `🎤 ${t('filterShows')}` :
               selectedSetlistType === 'ensaio' ? `🎸 ${t('filterRehearsals')}` :
               selectedSetlistType === 'repertório' ? `📋 ${t('filterRepertoire')}` :
               `${t('filterPrefix')} ${t('filterAll')}`}
            </Text>
          </Pressable>

          {/* Botão de Ciclo de Filtro de Banda */}
          <Pressable
            style={({ pressed }) => [
              {
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                backgroundColor: colors.cardBackground,
                borderColor: selectedBandId ? colors.primary : colors.border,
                borderWidth: 1.5,
                borderRadius: 8,
                paddingVertical: 10,
                height: 48,
                transform: [{ scale: pressed ? 0.98 : 1 }]
              }
            ]}
            onPress={() => {
              if (typeof Vibration !== 'undefined') Vibration.vibrate(10);
              if (bands.length === 0) {
                setSelectedBandId(null);
                return;
              }
              if (!selectedBandId) {
                setSelectedBandId(bands[0].id);
              } else {
                const idx = bands.findIndex(b => String(b.id) === String(selectedBandId));
                if (idx === -1 || idx === bands.length - 1) {
                  setSelectedBandId(null);
                } else {
                  setSelectedBandId(bands[idx + 1].id);
                }
              }
            }}
          >
            {/* Círculo da Banda / Icone de Todas */}
            <View style={{
              width: 24,
              height: 24,
              borderRadius: 12,
              backgroundColor: selectedBandId ? colors.primary + '15' : colors.border,
              borderWidth: 1.5,
              borderColor: selectedBandId ? colors.primary : 'rgba(0,0,0,0.1)',
              justifyContent: 'center',
              alignItems: 'center',
              overflow: 'hidden'
            }}>
              {selectedBandId && activeBand ? (
                activeBand.imageUri ? (
                  <Image source={{ uri: activeBand.imageUri }} style={{ width: 24, height: 24, borderRadius: 12 }} />
                ) : (
                  <Text style={{ fontSize: 9, fontWeight: '950', color: colors.primary }}>
                    {getBandInitials(activeBand.name || '')}
                  </Text>
                )
              ) : (
                <Ionicons name="briefcase-outline" size={12} color={colors.textMuted} />
              )}
            </View>

            <Text 
              style={{ 
                fontSize: 12, 
                fontWeight: '900', 
                color: selectedBandId ? colors.primary : colors.text,
                flexShrink: 1 
              }}
              numberOfLines={1}
            >
              {selectedBandId && activeBand ? activeBand.name.toUpperCase() : (language === 'en' ? 'ALL BANDS' : language === 'es' ? 'TODAS' : 'TODAS')}
            </Text>
          </Pressable>
        </View>



        <ScrollView 
          style={{ flex: 1 }} 
          contentContainerStyle={{ paddingBottom: 20 }}
          showsVerticalScrollIndicator={false}
        >
          {filteredSetlists.length === 0 ? (
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              {t('noSongsInCard')}
            </Text>
          ) : (
            <>
              {/* 1. Favoritas (Sempre no topo) */}
              {favoriteSetlists.map((setlist) => (
                <SetlistCard
                  key={setlist.id}
                  setlist={setlist}
                  onEdit={handleEditSetlist}
                  onDelete={handleDeleteSetlist}
                  onCopy={handleDuplicateSetlist}
                  onShare={handleShareSetlist}
                  onStartPerformance={handleStartPerformance}
                  onExportDoc={handleExportDoc}
                  onToggleFavorite={handleToggleFavoriteSetlist}
                  expanded={expandedSetlistIds.includes(setlist.id)}
                  onToggleExpand={() => handleToggleExpandSetlist(setlist.id)}
                  onToggleRehearsalStatus={handleToggleRehearsalStatus}
                  onUpdateSongRehearsalNotes={handleUpdateSongRehearsalNotes}
                  onEditSong={handleEditSong}
                />
              ))}

              {/* 2. Próximas */}
              {upcomingSetlists.map((setlist) => (
                <SetlistCard
                  key={setlist.id}
                  setlist={setlist}
                  onEdit={handleEditSetlist}
                  onDelete={handleDeleteSetlist}
                  onCopy={handleDuplicateSetlist}
                  onShare={handleShareSetlist}
                  onStartPerformance={handleStartPerformance}
                  onExportDoc={handleExportDoc}
                  onToggleFavorite={handleToggleFavoriteSetlist}
                  expanded={expandedSetlistIds.includes(setlist.id)}
                  onToggleExpand={() => handleToggleExpandSetlist(setlist.id)}
                  onToggleRehearsalStatus={handleToggleRehearsalStatus}
                  onUpdateSongRehearsalNotes={handleUpdateSongRehearsalNotes}
                  onEditSong={handleEditSong}
                />
              ))}

              {/* 3. Antigas (com botão olho de toggle) */}
              {pastSetlists.length > 0 && (
                <View style={{ marginTop: 20 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, paddingHorizontal: 4 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View style={[styles.headerCountBadge, { backgroundColor: colors.primary + '15', borderColor: colors.primary + '35' }]}>
                        <Text style={[styles.headerCountText, { color: colors.primary }]}>{pastSetlists.length}</Text>
                      </View>
                      <Text style={[styles.sectionTitle, { color: colors.text, fontSize: 15, marginBottom: 0 }]}>
                        {t('pastEvents')}
                      </Text>
                    </View>
                    <Pressable 
                      style={({ pressed }) => [
                        {
                          width: 32,
                          height: 32,
                          borderRadius: 6,
                          backgroundColor: colors.border,
                          alignItems: 'center',
                          justifyContent: 'center',
                          opacity: pressed ? 0.7 : 1
                        }
                      ]}
                      onPress={() => setShowPastSetlists(!showPastSetlists)}
                    >
                      <Ionicons 
                        name={showPastSetlists ? "eye-outline" : "eye-off-outline"} 
                        size={16} 
                        color={colors.text} 
                      />
                    </Pressable>
                  </View>

                  {showPastSetlists && pastSetlists.map((setlist) => (
                    <SetlistCard
                      key={setlist.id}
                      setlist={setlist}
                      onEdit={handleEditSetlist}
                      onDelete={handleDeleteSetlist}
                      onCopy={handleDuplicateSetlist}
                      onShare={handleShareSetlist}
                      onStartPerformance={handleStartPerformance}
                      onExportDoc={handleExportDoc}
                      onToggleFavorite={handleToggleFavoriteSetlist}
                      expanded={expandedSetlistIds.includes(setlist.id)}
                      onToggleExpand={() => handleToggleExpandSetlist(setlist.id)}
                      onToggleRehearsalStatus={handleToggleRehearsalStatus}
                      onUpdateSongRehearsalNotes={handleUpdateSongRehearsalNotes}
                      onEditSong={handleEditSong}
                    />
                  ))}
                </View>
              )}
            </>
          )}
        </ScrollView>
      </View>
    );
  };

  const renderOptionsTab = () => {
    return (
      <View style={{ flex: 1 }}>
        <View style={styles.tabHeaderRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={[styles.headerCountBadge, { backgroundColor: colors.primary + '18' }]}>
              <Ionicons name="settings-outline" size={16} color={colors.primary} />
            </View>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t('options') || 'Opções'}
            </Text>
          </View>
          <HelpIconButton onPress={() => setHelpTopic('options')} />
        </View>

        <ScrollView 
          style={{ flex: 1 }} 
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* CARD 1: TEMA E APARÊNCIA */}
          <TourSpot id="opt_theme" style={[styles.aboutCard, { backgroundColor: isDark ? 'rgba(23, 30, 46, 0.75)' : 'rgba(255, 255, 255, 0.9)' }]}>
            <Pressable
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
              onPress={() => {
                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                setShowThemeCard(!showThemeCard);
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: colors.primary + '18', justifyContent: 'center', alignItems: 'center' }}>
                  <Ionicons name="color-palette-outline" size={18} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '900', color: colors.text, letterSpacing: 0.3 }}>
                    {t('themeAppearance')}
                  </Text>
                  <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 1 }} numberOfLines={1}>
                    {themeMode === 'dark' ? t('dark') : t('light')} • {t('tapToChange')}
                  </Text>
                </View>
              </View>
              <Ionicons
                name={showThemeCard ? "chevron-up" : "chevron-down"}
                size={18}
                color={colors.primary}
              />
            </Pressable>

            {showThemeCard && (
              <View style={{ marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}>
                {/* Modo Claro / Escuro (CHAVINHA TOGGLE EXCLUSIVA) */}
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>{t('themeMode')}</Text>
                    <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 2 }}>
                      {themeMode === 'dark' ? t('dark') : t('light')}
                    </Text>
                  </View>

                  <View style={{ flexDirection: 'row', backgroundColor: isDark ? '#18181b' : '#e4e4e7', borderRadius: 20, padding: 3, gap: 2 }}>
                    <Pressable
                      style={[
                        {
                          paddingHorizontal: 14,
                          paddingVertical: 8,
                          borderRadius: 18,
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                          backgroundColor: themeMode === 'dark' ? colors.primary : 'transparent',
                        }
                      ]}
                      onPress={() => setThemePreferences('dark', primaryColor, secondaryColor)}
                    >
                      <Ionicons name="moon" size={14} color={themeMode === 'dark' ? '#ffffff' : colors.textMuted} />
                      <Text style={{ fontSize: 12, fontWeight: '800', color: themeMode === 'dark' ? '#ffffff' : colors.textMuted }}>
                        {t('dark')}
                      </Text>
                    </Pressable>

                    <Pressable
                      style={[
                        {
                          paddingHorizontal: 14,
                          paddingVertical: 8,
                          borderRadius: 18,
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                          backgroundColor: themeMode === 'light' ? colors.primary : 'transparent',
                        }
                      ]}
                      onPress={() => setThemePreferences('light', primaryColor, secondaryColor)}
                    >
                      <Ionicons name="sunny" size={14} color={themeMode === 'light' ? '#ffffff' : colors.textMuted} />
                      <Text style={{ fontSize: 12, fontWeight: '800', color: themeMode === 'light' ? '#ffffff' : colors.textMuted }}>
                        {t('light')}
                      </Text>
                    </Pressable>
                  </View>
                </View>

                {/* Cor Primária */}
                <Pressable
                  style={({ pressed }) => [
                    {
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingVertical: 12,
                      borderTopWidth: 1,
                      borderTopColor: colors.border,
                      opacity: pressed ? 0.8 : 1
                    }
                  ]}
                  onPress={() => setShowPrimaryColorSheet(true)}
                >
                  <View>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>{t('primaryColor')}</Text>
                    <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 2 }}>
                      {t('tapToChange')}
                    </Text>
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{
                      width: 38,
                      height: 38,
                      borderRadius: 19,
                      backgroundColor: primaryColor,
                      borderWidth: 3,
                      borderColor: isDark ? '#ffffff' : colors.text,
                      justifyContent: 'center',
                      alignItems: 'center',
                      elevation: 4
                    }}>
                      <Ionicons name="color-palette" size={16} color="#ffffff" />
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                  </View>
                </Pressable>

                {/* Cor Secundária */}
                <Pressable
                  style={({ pressed }) => [
                    {
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingVertical: 12,
                      borderTopWidth: 1,
                      borderTopColor: colors.border,
                      opacity: pressed ? 0.8 : 1
                    }
                  ]}
                  onPress={() => setShowSecondaryColorSheet(true)}
                >
                  <View>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>{t('secondaryColor')}</Text>
                    <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 2 }}>
                      {t('tapToChange')}
                    </Text>
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{
                      width: 38,
                      height: 38,
                      borderRadius: 19,
                      backgroundColor: secondaryColor,
                      borderWidth: 3,
                      borderColor: isDark ? '#ffffff' : colors.text,
                      justifyContent: 'center',
                      alignItems: 'center',
                      elevation: 4
                    }}>
                      <Ionicons name="color-palette" size={16} color="#ffffff" />
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                  </View>
                </Pressable>
              </View>
            )}
          </TourSpot>

          {/* CARD 2: IDIOMA DO APLICATIVO */}
          <TourSpot id="opt_lang" style={[styles.aboutCard, { backgroundColor: isDark ? 'rgba(23, 30, 46, 0.75)' : 'rgba(255, 255, 255, 0.9)' }]}>
            <Pressable
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
              onPress={() => {
                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                setShowLanguageCard(!showLanguageCard);
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: colors.secondary + '18', justifyContent: 'center', alignItems: 'center' }}>
                  <Ionicons name="globe-outline" size={18} color={colors.secondary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '900', color: colors.text, letterSpacing: 0.3 }}>
                    {t('appLanguage')}
                  </Text>
                  <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 1 }} numberOfLines={1}>
                    {language === 'pt' ? 'Português 🇧🇷' : language === 'en' ? 'English 🇺🇸' : 'Español 🇪🇸'}
                  </Text>
                </View>
              </View>
              <Ionicons
                name={showLanguageCard ? "chevron-up" : "chevron-down"}
                size={18}
                color={colors.secondary}
              />
            </Pressable>

            {showLanguageCard && (
              <View style={{ marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}>
                <View style={{ flexDirection: 'row', backgroundColor: isDark ? '#18181b' : '#e4e4e7', borderRadius: 20, padding: 4, gap: 4 }}>
                  <Pressable
                    style={[
                      {
                        flex: 1,
                        paddingVertical: 10,
                        borderRadius: 16,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: language === 'pt' ? colors.secondary : 'transparent',
                      }
                    ]}
                    onPress={() => setLanguage('pt')}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '800', color: language === 'pt' ? '#ffffff' : colors.textMuted }}>
                      Português 🇧🇷
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[
                      {
                        flex: 1,
                        paddingVertical: 10,
                        borderRadius: 16,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: language === 'en' ? colors.secondary : 'transparent',
                      }
                    ]}
                    onPress={() => setLanguage('en')}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '800', color: language === 'en' ? '#ffffff' : colors.textMuted }}>
                      English 🇺🇸
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[
                      {
                        flex: 1,
                        paddingVertical: 10,
                        borderRadius: 16,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: language === 'es' ? colors.secondary : 'transparent',
                      }
                    ]}
                    onPress={() => setLanguage('es')}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '800', color: language === 'es' ? '#ffffff' : colors.textMuted }}>
                      Español 🇪🇸
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}
          </TourSpot>

          {/* CARD 3: QR-PIN SHARE */}
          <TourSpot id="opt_pc_backup" style={[styles.aboutCard, { backgroundColor: isDark ? 'rgba(23, 30, 46, 0.75)' : 'rgba(255, 255, 255, 0.9)' }]}>
            <Pressable
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
              onPress={() => {
                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                setShowWebEditorCard(!showWebEditorCard);
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: colors.primary + '18', justifyContent: 'center', alignItems: 'center' }}>
                  <Ionicons name="qr-code-outline" size={18} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '900', color: colors.text, letterSpacing: 0.3, textTransform: 'uppercase' }}>
                    {t('webEditorTitle')}
                  </Text>
                  <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 1 }} numberOfLines={1}>
                    {t('webSyncSubtitle')}
                  </Text>
                </View>
              </View>
              <Ionicons
                name={showWebEditorCard ? "chevron-up" : "chevron-down"}
                size={18}
                color={colors.primary}
              />
            </Pressable>

            {showWebEditorCard && (
              <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}>
                <Text style={{ fontSize: 12, color: colors.textMuted, lineHeight: 18, marginBottom: 14 }}>
                  {t('webSyncDesc')}
                </Text>

                <Pressable
                  style={({ pressed }) => [
                    {
                      backgroundColor: colors.primary,
                      paddingVertical: 12,
                      borderRadius: 12,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      opacity: pressed ? 0.85 : 1,
                    }
                  ]}
                  onPress={() => setShowSyncModal(true)}
                >
                  <Ionicons name="scan-outline" size={17} color="#fff" />
                  <Text style={{ color: '#fff', fontSize: 13, fontWeight: '900' }}>
                    {t('openSyncQrBtn')}
                  </Text>
                </Pressable>
              </View>
            )}
          </TourSpot>

          {/* CARD 4: BACKUP E RESTAURAÇÃO DE DADOS */}
          <View style={[styles.aboutCard, { backgroundColor: isDark ? 'rgba(23, 30, 46, 0.75)' : 'rgba(255, 255, 255, 0.9)' }]}>
            <Pressable
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
              onPress={() => {
                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                setShowBackupCard(!showBackupCard);
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: colors.secondary + '18', justifyContent: 'center', alignItems: 'center' }}>
                  <Ionicons name="shield-checkmark-outline" size={18} color={colors.secondary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '900', color: colors.text, letterSpacing: 0.3, textTransform: 'uppercase' }}>
                    {t('backupTipsTitle')}
                  </Text>
                  <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 1 }} numberOfLines={1}>
                    {t('protectDataLabel')}
                  </Text>
                </View>
              </View>
              <Ionicons
                name={showBackupCard ? "chevron-up" : "chevron-down"}
                size={18}
                color={colors.secondary}
              />
            </Pressable>

            {showBackupCard && (
              <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}>
                <View style={{ gap: 6, marginBottom: 16 }}>
                  {[t('tip2'), t('tip3')].map((tip, idx) => (
                    <View key={idx} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                      <Ionicons name="checkmark-circle" size={13} color={colors.secondary} style={{ marginTop: 2 }} />
                      <Text style={{ fontSize: 11.5, color: colors.textMuted, lineHeight: 16, flex: 1 }}>
                        {tip}
                      </Text>
                    </View>
                  ))}
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Pressable
                    style={({ pressed }) => [
                      {
                        flex: 1,
                        backgroundColor: colors.secondary,
                        paddingVertical: 12,
                        borderRadius: 12,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        opacity: pressed ? 0.8 : 1,
                      }
                    ]}
                    onPress={handleBackupAll}
                  >
                    <Ionicons name="save-outline" size={15} color="#fff" />
                    <Text style={{ color: '#fff', fontSize: 11, fontWeight: '900' }}>
                      {t('backupAllBtn')}
                    </Text>
                  </Pressable>

                  <Pressable
                    style={({ pressed }) => [
                      {
                        flex: 1,
                        backgroundColor: colors.secondary + '18',
                        paddingVertical: 12,
                        borderRadius: 12,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        opacity: pressed ? 0.8 : 1,
                      }
                    ]}
                    onPress={() => handleOpenImportOptions('backup')}
                  >
                    <Ionicons name="download-outline" size={15} color={colors.secondary} />
                    <Text style={{ color: colors.secondary, fontSize: 11, fontWeight: '900' }}>
                      {t('restoreBackupBtn')}
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>

          {/* CARD 5: GUIA INTERATIVO (CAIXA ALTA & INTERCALANDO COR PRIMÁRIA) */}
          <View style={[styles.aboutCard, { backgroundColor: isDark ? 'rgba(23, 30, 46, 0.75)' : 'rgba(255, 255, 255, 0.9)' }]}>
            <Pressable
              style={({ pressed }) => [
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  opacity: pressed ? 0.8 : 1,
                }
              ]}
              onPress={() => {
                setOnboardingInitialStage('tour');
                setShowOnboardingGuide(true);
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: colors.primary + '18', justifyContent: 'center', alignItems: 'center' }}>
                  <Ionicons name="school-outline" size={18} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '900', color: colors.text, letterSpacing: 0.3, textTransform: 'uppercase' }}>
                    {language === 'en' ? 'INTERACTIVE GUIDE' : language === 'es' ? 'GUÍA INTERACTIVA' : 'GUIA INTERATIVO'}
                  </Text>
                  <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 1 }} numberOfLines={1}>
                    {language === 'en' ? 'Step-by-step tour pointing to every screen & icon' : language === 'es' ? 'Tour paso a paso señalando cada pantalla e ícono' : 'Tour passo a passo apontando cada tela e ícone'}
                  </Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primary + '18', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8 }}>
                <Ionicons name="play" size={11} color={colors.primary} />
                <Text style={{ fontSize: 10.5, fontWeight: '900', color: colors.primary }}>
                  {language === 'en' ? 'START' : language === 'es' ? 'VER' : 'INICIAR'}
                </Text>
              </View>
            </Pressable>
          </View>

          {/* CARD 6: SOBRE O APLICATIVO (INTERCALANDO COR SECUNDÁRIA) */}
          <View style={[styles.aboutCard, { backgroundColor: isDark ? 'rgba(23, 30, 46, 0.75)' : 'rgba(255, 255, 255, 0.9)' }]}>
            <Pressable
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
              onPress={() => {
                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                setShowAboutCard(!showAboutCard);
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: colors.secondary + '18', justifyContent: 'center', alignItems: 'center' }}>
                  <Ionicons name="information-circle-outline" size={18} color={colors.secondary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '900', color: colors.text, letterSpacing: 0.3, textTransform: 'uppercase' }}>
                    {t('aboutHeader')}
                  </Text>
                  <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 1 }}>
                    BandLink • v1.4.5
                  </Text>
                </View>
              </View>
              <Ionicons
                name={showAboutCard ? "chevron-up" : "chevron-down"}
                size={18}
                color={colors.secondary}
              />
            </Pressable>

            {showAboutCard && (
              <View style={{ marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}>
                {/* Logo & Versão */}
                <View style={{ alignItems: 'center', paddingVertical: 12 }}>
                  <Pressable onPress={() => Linking.openURL('https://play.google.com/store/apps/details?id=com.setlistbandmanager.com').catch(err => console.error("Couldn't open Play Store", err))}>
                    <Image source={require('./assets/logo.png')} style={styles.aboutLogo} resizeMode="contain" />
                  </Pressable>
                  <Text style={[styles.aboutAppTitle, { color: colors.primary, marginTop: 8 }]}>BANDLINK</Text>
                  <View style={{ backgroundColor: colors.primary + '18', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 8, marginTop: 4, marginBottom: 8 }}>
                    <Text style={{ fontSize: 11, fontWeight: '800', color: colors.primary }}>{t('versionText')} 1.4.5 (Build 24)</Text>
                  </View>
                  
                  <Pressable 
                    onPress={() => Linking.openURL('https://www.bandlink.pro').catch(err => console.error("Couldn't open URL", err))}
                    style={({ pressed }) => [{ marginTop: 4, marginBottom: 2 }, pressed && { opacity: 0.7 }]}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <Ionicons name="globe-outline" size={13} color={colors.primary} />
                      <Text style={{ fontSize: 12, fontWeight: '800', color: colors.primary, textDecorationLine: 'underline' }}>
                        www.bandlink.pro
                      </Text>
                    </View>
                  </Pressable>

                  <View style={{ height: 1, backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)', width: '85%', marginVertical: 12 }} />
                  
                  <Text style={[styles.aboutDeveloperLabel, { color: colors.textMuted }]}>{t('aboutDev')}</Text>
                  <Pressable 
                    onPress={() => Linking.openURL('https://instagram.com/allison_rps').catch(err => console.error("Couldn't open URL", err))}
                    style={({ pressed }) => [pressed && { opacity: 0.7 }]}
                  >
                    <Text style={[styles.aboutDeveloperName, { color: colors.primary, textDecorationLine: 'underline' }]}>
                      Allison Rodrigues
                    </Text>
                  </Pressable>
                </View>

                {/* Descrição */}
                <View style={{ marginTop: 12, padding: 12, borderRadius: 12, backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <Ionicons name="document-text-outline" size={16} color={colors.primary} />
                    <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text }}>{t('aboutTheApp')}</Text>
                  </View>
                  <Text style={[styles.aboutDescriptionText, { color: colors.textMuted, fontSize: 12, lineHeight: 17 }]}>
                    {t('aboutAppDesc')}
                  </Text>
                </View>

                {/* Funcionalidades com Tutoriais */}
                <View style={{ marginTop: 14 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <Ionicons name="sparkles-outline" size={16} color={colors.primary} />
                    <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text }}>{t('aboutFeatures')}</Text>
                  </View>

                  {getFeaturesList(language).map((feature) => (
                    <Pressable
                      key={feature.id}
                      onPress={() => setSelectedTutorialFeature(feature)}
                      style={({ pressed }) => [
                        styles.aboutFeatureRow,
                        {
                          backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                          padding: 10,
                          borderRadius: 10,
                          borderWidth: 0,
                          marginBottom: 8,
                          flexDirection: 'column',
                          alignItems: 'stretch',
                        },
                        pressed && { opacity: 0.7, transform: [{ scale: 0.99 }] }
                      ]}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <View style={{ width: 26, height: 26, borderRadius: 7, backgroundColor: colors.primary + '18', justifyContent: 'center', alignItems: 'center' }}>
                          <Ionicons name={feature.icon} size={14} color={colors.primary} />
                        </View>
                        <Text style={[styles.aboutFeatureTitle, { color: colors.text, fontSize: 12.5, fontWeight: '800', flex: 1 }]}>
                          {feature.title}
                        </Text>
                      </View>

                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 5, gap: 8 }}>
                        <Text style={[styles.aboutFeatureDesc, { color: colors.textMuted, fontSize: 11, flex: 1, lineHeight: 15 }]} numberOfLines={2}>
                          {feature.subtitle}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.primary + '18', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 5, flexShrink: 0 }}>
                          <Text style={{ fontSize: 9, fontWeight: '900', color: colors.primary }}>
                            TUTORIAL
                          </Text>
                          <Ionicons name="chevron-forward" size={10} color={colors.primary} />
                        </View>
                      </View>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}
          </View>

        </ScrollView>
      </View>
    );
  };

  // Flag de controle da Rede BandLink:
  // API na nuvem implantada e operacional no Azure App Service
  const IS_NETWORK_LIVE = true;

  const renderSocialTab = () => {
    if (!IS_NETWORK_LIVE) {
      return (
        <View style={{
          flex: 1,
          marginHorizontal: -20,
          marginTop: -(Platform.OS === 'android' ? (RNStatusBar.currentHeight || 24) + 16 : 50),
        }}>
          <NetworkComingSoon />
        </View>
      );
    }

    return (
      <View style={{ flex: 1 }}>
        {isLoggedIn ? (
          <View style={{
            flex: 1,
            marginHorizontal: -20,
            marginTop: -(Platform.OS === 'android' ? (RNStatusBar.currentHeight || 24) + 16 : 50),
          }}>
            <NetworkScreen 
              isLoggedIn={isLoggedIn}
              onOpenHelp={() => setHelpTopic('network')}
              onNavigateToProfile={() => setCurrentTab('home')}
              onLogout={async () => {
                await api.logout();
                try {
                  await db.runAsync('DELETE FROM my_bands WHERE cloudId IS NOT NULL;');
                  await db.runAsync('DELETE FROM setlists WHERE myBandId NOT IN (SELECT id FROM my_bands);');
                  await db.runAsync('DELETE FROM band_songs WHERE bandId NOT IN (SELECT id FROM my_bands);');
                  await db.runAsync('DELETE FROM band_members WHERE bandId NOT IN (SELECT id FROM my_bands);');
                  await db.runAsync('DELETE FROM band_finances WHERE bandId NOT IN (SELECT id FROM my_bands);');
                } catch (e) {}
                try { await AsyncStorage.removeItem('online_songs_cache'); } catch (e) {}
                setOnlineEvents([]);
                setOnlineSongs([]);
                setIsLoggedIn(false);
                setCurrentTab('home');
                await reloadAllData(false);
              }} 
            />
          </View>
        ) : (
          <LoginScreen onLogin={handleUserLogin} />
        )}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />

      {!splashFinished && (
        <SplashScreen
          isReady={dbReady}
          onFinish={() => setSplashFinished(true)}
        />
      )}

      {dbReady && (
        <View style={styles.container}>
          {/* Área de conteúdo da aba ativa */}
          <View style={{ flex: 1 }}>
            {currentTab === 'home' && renderHomeTab()}
            {currentTab === 'songs' && renderSongsTab()}
            {currentTab === 'bands' && renderBandsTab()}
            {currentTab === 'options' && renderOptionsTab()}
            {currentTab === 'social' && renderSocialTab()}
          </View>

          {/* Barra de Navegação Inferior (Ordem: Home -> Projetos -> Social (Central) -> Songbook -> Opções) */}
          <View style={[styles.bottomNav, { backgroundColor: colors.cardBackground, borderTopColor: colors.border }]}>
            <Pressable style={styles.tabItem} onPress={() => setCurrentTab('home')}>
              <Ionicons 
                name={isLoggedIn ? (currentTab === 'home' ? 'person' : 'person-outline') : (currentTab === 'home' ? 'home' : 'home-outline')} 
                size={23} 
                color={currentTab === 'home' ? colors.primary : colors.textMuted} 
              />
              <Text style={[styles.tabText, { color: currentTab === 'home' ? colors.primary : colors.textMuted }]}>
                {isLoggedIn ? (t('profile') || 'Perfil') : t('home')}
              </Text>
            </Pressable>
            
            <Pressable style={styles.tabItem} onPress={() => { setCurrentTab('bands'); reloadAllData(isLoggedIn).catch(() => {}); }}>
              <Ionicons name={currentTab === 'bands' ? 'people' : 'people-outline'} size={23} color={currentTab === 'bands' ? colors.primary : colors.textMuted} />
              <Text style={[styles.tabText, { color: currentTab === 'bands' ? colors.primary : colors.textMuted }]}>{t('projectsTab') || t('bandsTab') || 'Projetos'}</Text>
            </Pressable>

            {/* ABA CENTRAL DESTACADA: SOCIAL (Vivo quando logado, Morto/Muted quando offline) */}
            <Pressable
              style={styles.tabItemRaised}
              onPress={() => {
                if (isLoggedIn) {
                  setCurrentTab('social');
                } else {
                  setShowOfflineSocialModal(true);
                }
              }}
            >
              <View style={[
                styles.tabRaisedCircle,
                isLoggedIn ? {
                  backgroundColor: currentTab === 'social' ? colors.primary : colors.cardBackground,
                  borderColor: currentTab === 'social' ? colors.cardBackground : (isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.08)'),
                  shadowColor: colors.primary,
                  elevation: 5,
                } : {
                  backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
                  borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
                  shadowOpacity: 0,
                  elevation: 0,
                  opacity: 0.55,
                }
              ]}>
                <Ionicons
                  name={isLoggedIn ? (currentTab === 'social' ? 'globe' : 'globe-outline') : 'cloud-offline-outline'}
                  size={24}
                  color={isLoggedIn ? (currentTab === 'social' ? '#ffffff' : colors.primary) : colors.textMuted}
                />
              </View>
              <Text style={[
                styles.tabText,
                {
                  color: currentTab === 'social' ? colors.primary : colors.textMuted,
                  fontWeight: currentTab === 'social' ? '900' : '700',
                  marginTop: 1,
                  opacity: isLoggedIn ? 1 : 0.6,
                }
              ]}>
                {t('networkTab') || 'Network'}
              </Text>
            </Pressable>

            <Pressable style={styles.tabItem} onPress={() => { setCurrentTab('songs'); reloadAllData(isLoggedIn).catch(() => {}); }}>
              <Ionicons name={currentTab === 'songs' ? 'musical-notes' : 'musical-notes-outline'} size={23} color={currentTab === 'songs' ? colors.primary : colors.textMuted} />
              <Text style={[styles.tabText, { color: currentTab === 'songs' ? colors.primary : colors.textMuted }]}>{t('songbookTab') || 'Songbook'}</Text>
            </Pressable>

            <Pressable style={styles.tabItem} onPress={() => setCurrentTab('options')}>
              <Ionicons name={currentTab === 'options' ? 'settings' : 'settings-outline'} size={23} color={currentTab === 'options' ? colors.primary : colors.textMuted} />
              <Text style={[styles.tabText, { color: currentTab === 'options' ? colors.primary : colors.textMuted }]}>{t('options') || 'Opções'}</Text>
            </Pressable>
          </View>

          {/* Guia de Primeiro Acesso (Escolha de Idioma + Tour Interativo Página por Página) */}
          {splashFinished && showOnboardingGuide && (
            <OnboardingGuideOverlay
              visible={showOnboardingGuide}
              initialStage={onboardingInitialStage}
              onNavigateTab={(tabName) => {
                if (tabName) setCurrentTab(tabName);
              }}
              onComplete={async () => {
                setShowOnboardingGuide(false);
                try {
                  await settingsService.setSetting('onboardingCompletedV1', 'true');
                } catch (e) {}
                try {
                  await AsyncStorage.setItem('bandlink_onboarding_v1', 'true');
                } catch (e) {}
              }}
            />
          )}
        </View>
      )}

      {/* Modais do Aplicativo */}

      {/* Modal de Conexão Social / Nuvem quando está Offline */}
      <Modal
        visible={showOfflineSocialModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowOfflineSocialModal(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.65)',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20
        }}>
          <View style={{
            width: '100%',
            maxWidth: 400,
            backgroundColor: colors.cardBackground,
            borderRadius: 20,
            padding: 24,
            borderWidth: 1,
            borderColor: isDark ? 'rgba(255,255,255,0.1)' : colors.border,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.25,
            shadowRadius: 16,
            elevation: 10,
            alignItems: 'center'
          }}>
            <View style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: colors.primary + '18',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16
            }}>
              <Ionicons name="globe-outline" size={32} color={colors.primary} />
            </View>

            <Text style={{
              fontSize: 20,
              fontWeight: '800',
              color: colors.text,
              textAlign: 'center',
              marginBottom: 8
            }}>
              {t('socialModalTitle') || 'Modo Social & Nuvem'}
            </Text>

            <Text style={{
              fontSize: 14,
              color: colors.textMuted,
              textAlign: 'center',
              lineHeight: 20,
              marginBottom: 24
            }}>
              {t('socialModalDesc') || 'Você está atualmente no Modo Offline Local. Conecte-se para interagir na rede social, publicar anúncios de músicos ou bandas e sincronizar seu repertório na nuvem.'}
            </Text>

            <View style={{ width: '100%', gap: 10 }}>
              <Pressable
                style={({ pressed }) => [{
                  backgroundColor: colors.primary,
                  paddingVertical: 14,
                  borderRadius: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  opacity: pressed ? 0.9 : 1
                }]}
                onPress={() => {
                  setShowOfflineSocialModal(false);
                  setCurrentTab('social');
                }}
              >
                <Ionicons name="log-in-outline" size={18} color="#ffffff" />
                <Text style={{ color: '#ffffff', fontWeight: 'bold', fontSize: 15 }}>
                  {t('connectCloudAccount') || 'Entrar ou Criar Conta'}
                </Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [{
                  backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
                  paddingVertical: 13,
                  borderRadius: 12,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: isDark ? 'rgba(255,255,255,0.1)' : colors.border,
                  opacity: pressed ? 0.7 : 1
                }]}
                onPress={() => setShowOfflineSocialModal(false)}
              >
                <Text style={{ color: colors.text, fontWeight: '600', fontSize: 14 }}>
                  {t('stayOffline') || 'Continuar no Modo Offline'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal de Autenticação para Migração do Songbook */}
      <Modal
        visible={showMigrationAuthModal}
        animationType="slide"
        onRequestClose={() => setShowMigrationAuthModal(false)}
      >
        <LoginScreen
          onLogin={async () => {
            setShowMigrationAuthModal(false);
            await handleUserLogin();
            setTimeout(() => {
              runSongbookMigration();
            }, 300);
          }}
          onClose={() => setShowMigrationAuthModal(false)}
        />
      </Modal>

      {/* Modal de Progresso da Migração do Songbook para a Nuvem */}
      <Modal
        visible={showMigrationProgressModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {
          if (migrationProgress.completed || migrationProgress.error) {
            setShowMigrationProgressModal(false);
          }
        }}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.7)',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24
        }}>
          <View style={{
            width: '100%',
            maxWidth: 420,
            backgroundColor: colors.cardBackground,
            borderRadius: 24,
            padding: 24,
            borderWidth: 1,
            borderColor: isDark ? 'rgba(255,255,255,0.12)' : colors.border,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 10 },
            shadowOpacity: 0.3,
            shadowRadius: 20,
            elevation: 12,
            alignItems: 'center'
          }}>
            {/* Ícone de Estado */}
            <View style={{
              width: 72,
              height: 72,
              borderRadius: 36,
              backgroundColor: migrationProgress.completed ? '#10B98118' : (migrationProgress.error ? '#EF444418' : colors.primary + '18'),
              borderWidth: 2,
              borderColor: migrationProgress.completed ? '#10B981' : (migrationProgress.error ? '#EF4444' : colors.primary),
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16
            }}>
              {migrationProgress.completed ? (
                <Ionicons name="checkmark-circle" size={42} color="#10B981" />
              ) : migrationProgress.error ? (
                <Ionicons name="alert-circle" size={42} color="#EF4444" />
              ) : (
                <Ionicons name="cloud-upload" size={38} color={colors.primary} />
              )}
            </View>

            {/* Título */}
            <Text style={{
              fontSize: 20,
              fontWeight: '800',
              color: colors.text,
              textAlign: 'center',
              marginBottom: 8
            }}>
              {migrationProgress.completed
                ? (t('migrationCompleteTitle') || 'Songbook Migrado com Sucesso!')
                : migrationProgress.error
                ? (t('migrationError') || 'Falha na Migração')
                : (t('migratingSongbookTitle') || 'Migrando Songbook para a Nuvem')}
            </Text>

            {/* Descrição */}
            <Text style={{
              fontSize: 14,
              color: colors.textSecondary,
              textAlign: 'center',
              lineHeight: 20,
              marginBottom: 20
            }}>
              {migrationProgress.completed
                ? `${migrationProgress.count} ${t('migrationCompleteDesc') || 'músicas foram sincronizadas na sua conta online.'}`
                : migrationProgress.error
                ? migrationProgress.error
                : (t('migratingSongbookSubtitle') || 'Enviando suas músicas e cifras locais para a sua conta online...')}
            </Text>

            {/* Progresso (se em andamento) */}
            {!migrationProgress.completed && !migrationProgress.error && (
              <View style={{ width: '100%', marginBottom: 16 }}>
                {/* Barra de Progresso */}
                <View style={{
                  height: 10,
                  width: '100%',
                  backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
                  borderRadius: 5,
                  overflow: 'hidden',
                  marginBottom: 10
                }}>
                  <View style={{
                    height: '100%',
                    width: `${migrationProgress.percent}%`,
                    backgroundColor: colors.primary,
                    borderRadius: 5
                  }} />
                </View>

                {/* Porcentagem e Contagem */}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: colors.primary }}>
                    {migrationProgress.percent}%
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>
                    {migrationProgress.current} / {migrationProgress.total}
                  </Text>
                </View>

                {/* Card da Música Atual */}
                {migrationProgress.songName ? (
                  <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
                    paddingVertical: 8,
                    paddingHorizontal: 12,
                    borderRadius: 10,
                    marginTop: 12,
                    gap: 8
                  }}>
                    <Ionicons name="musical-note" size={16} color={colors.primary} />
                    <Text style={{ fontSize: 13, color: colors.text, flex: 1, fontWeight: '600' }} numberOfLines={1}>
                      {migrationProgress.songName}
                    </Text>
                  </View>
                ) : null}

                {/* Aviso para não fechar o app */}
                <Text style={{
                  fontSize: 11,
                  color: colors.textMuted,
                  textAlign: 'center',
                  marginTop: 12,
                  fontStyle: 'italic'
                }}>
                  {t('dontCloseAppDuringSync') || 'Não feche o aplicativo durante o envio.'}
                </Text>
              </View>
            )}

            {/* Botão de Fechar / Concluir */}
            {(migrationProgress.completed || migrationProgress.error) && (
              <Pressable
                onPress={() => setShowMigrationProgressModal(false)}
                style={({ pressed }) => [{
                  backgroundColor: migrationProgress.error ? colors.cardBackground : colors.primary,
                  borderColor: migrationProgress.error ? '#EF4444' : colors.primary,
                  borderWidth: 1,
                  paddingVertical: 14,
                  paddingHorizontal: 32,
                  borderRadius: 14,
                  width: '100%',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.9 : 1
                }]}
              >
                <Text style={{
                  color: migrationProgress.error ? '#EF4444' : '#ffffff',
                  fontWeight: '700',
                  fontSize: 15
                }}>
                  {t('conclude') || 'Concluir'}
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </Modal>
      
      <SyncModal
        visible={showSyncModal}
        onClose={() => setShowSyncModal(false)}
        getAllDataForBackup={getAllDataForBackup}
        onRestoreBackupData={handleRestoreBackup}
        onImportSong={handleImportSong}
        onImportSetlist={handleImportSetlist}
        onSyncSuccess={async () => {
          await reloadAllData();
        }}
      />

      <SettingsModal 
        visible={showSettingsModal} 
        onClose={() => setShowSettingsModal(false)} 
      />

      <BandModal
        visible={showBandModal}
        onClose={() => { setShowBandModal(false); setEditingBand(null); }}
        onSave={handleSaveBand}
        band={editingBand}
        isLoggedIn={isLoggedIn}
        onOpenLogin={() => {
          setShowBandModal(false);
          setEditingBand(null);
          setCurrentTab('social');
        }}
      />

      <PublishBandModal
        visible={showPublishBandModal}
        band={selectedBandForPublish}
        onClose={() => {
          setShowPublishBandModal(false);
          setSelectedBandForPublish(null);
        }}
        onSuccess={async () => {
          await reloadAllData();
        }}
      />



      <SetlistModal
        visible={showSetlistModal}
        onClose={() => { setShowSetlistModal(false); setEditingSetlist(null); }}
        onSave={handleSaveSetlist}
        setlist={editingSetlist}
        bands={bands}
        songs={allSongsUnfiltered}
        onEditSong={handleEditSong}
        onCopy={handleDuplicateSetlist}
      />

      <SetlistDetailModal
        visible={showDetailModal}
        onClose={() => { setShowDetailModal(false); setActiveSetlist(null); }}
        setlist={activeSetlist ? (setlists.find(s => s.id === activeSetlist.id) || activeSetlist) : null}
        onStartPerformance={handleStartPerformance}
        onCopy={handleDuplicateSetlist}
        onToggleRehearsalStatus={handleToggleRehearsalStatus}
        onUpdateSongRehearsalNotes={handleUpdateSongRehearsalNotes}
        onEditSong={handleEditSong}
      />

      <BandDetailScreen
        visible={!!activeBandDetail}
        band={activeBandDetail && activeBandDetail.id ? (bands.find(b => b.id === activeBandDetail.id) || activeBandDetail) : activeBandDetail}
        allGeneralSongs={allSongsUnfiltered}
        allSetlists={setlists}
        onBack={() => setActiveBandDetail(null)}
        onEditBand={(b) => {
          setEditingBand(b);
          setShowBandModal(true);
        }}
        onDeleteBand={(bandId) => handleDeleteBand(bandId)}
        onSelectSong={(song) => {
          setEditingSongFromBandDetail(activeBandDetail);
          setActiveBandDetail(null);
          setActiveSongDetail(song);
        }}
        onSelectSetlist={(setlist) => {
          setEditingSetlistFromBandDetail(activeBandDetail);
          setActiveBandDetail(null);
          setActiveSetlistDetail(setlist);
        }}
        onOpenNewSongForBand={(b) => {
          setEditingSongFromBandDetail(b);
          setActiveBandDetail(null);
          setActiveSongDetail({ originalBand: b.name });
        }}
        onOpenNewSetlistForBand={(b, setlist) => {
          const bandObj = typeof b === 'object' && b !== null ? b : (bands.find(bandItem => String(bandItem.id) === String(b) || String(bandItem.cloudId) === String(b)) || null);
          const targetBandId = bandObj ? bandObj.id : (typeof b === 'number' ? b : null);
          setEditingSetlistFromBandDetail(bandObj || b);
          setActiveBandDetail(null);
          setActiveSetlistDetail(setlist || { myBandId: targetBandId });
        }}
        onStartPerformance={handleStartPerformance}
        onExportDoc={handleExportDoc}
        onCopy={handleDuplicateSetlist}
        onShareSetlist={handleShareSetlist}
        onToggleFavoriteSetlist={handleToggleFavoriteSetlist}
        onToggleFavoriteSong={handleToggleFavoriteSong}
        onToggleRehearsalStatus={handleToggleRehearsalStatus}
        onUpdateSongRehearsalNotes={handleUpdateSongRehearsalNotes}
        onReloadAll={reloadAllData}
        onOpenPublicProfile={handleOpenBandPublicProfile}
      />

      {/* PÁGINA PÚBLICA DO MÚSICO */}
      <MusicianProfileModal
        visible={showMusicianProfileModal}
        musician={selectedMusicianProfile}
        onClose={() => {
          setShowMusicianProfileModal(false);
          setSelectedMusicianProfile(null);
        }}
        onOpenBandProfile={handleOpenBandPublicProfile}
        onOpenSetlist={async (setlist) => {
          setShowMusicianProfileModal(false);
          setSelectedMusicianProfile(null);
          if (!setlist) return;
          let targetSetlist = setlist;
          if (setlist.id) {
            const found = setlists.find(s => s.id === setlist.id);
            if (found) targetSetlist = found;
            else {
              try {
                const loaded = await setlistService.getById(setlist.id);
                if (loaded) targetSetlist = loaded;
              } catch (e) {}
            }
          }
          setActiveSetlistDetail(targetSetlist);
        }}
      />

      {/* PÁGINA PÚBLICA DA BANDA */}
      <BandProfileModal
        visible={showBandProfileModal}
        band={selectedBandProfile}
        onClose={() => {
          setShowBandProfileModal(false);
          setSelectedBandProfile(null);
        }}
        onAcceptInvite={handleAcceptInvite}
        onRejectInvite={handleRejectInvite}
        onOpenBandProfile={handleOpenBandPublicProfile}
        onOpenSetlist={async (setlist) => {
          setShowBandProfileModal(false);
          setSelectedBandProfile(null);
          if (!setlist) return;
          let targetSetlist = setlist;
          if (setlist.id) {
            const found = setlists.find(s => s.id === setlist.id);
            if (found) targetSetlist = found;
            else {
              try {
                const loaded = await setlistService.getById(setlist.id);
                if (loaded) targetSetlist = loaded;
              } catch (e) {}
            }
          }
          setActiveSetlistDetail(targetSetlist);
        }}
      />

      {/* MODAL COMPARTILHAR AGENDA NA HOME */}
      <ShareAgendaModal
        visible={showShareHomeAgendaModal}
        onClose={() => setShowShareHomeAgendaModal(false)}
        events={(setlists || [])
          .filter(s => (s.type === 'show' || !s.type) && s.date)
          .sort((a, b) => {
            const da = a.date ? new Date(a.date) : new Date(0);
            const db = b.date ? new Date(b.date) : new Date(0);
            return da - db;
          })
          .map(s => {
            const b = (bands || []).find(band => band.id === (s.myBandId || s.bandId));
            return {
              id: s.id,
              name: s.name || b?.name || 'Show',
              local: s.local || '',
              date: s.date || '',
              band: b?.name || s.name || '',
              logo: s.bandImageUri || b?.imageUri || null,
            };
          })}
        displayName={userProfile?.displayName || userProfile?.name || 'Agenda de Shows'}
        headerLogo={userProfile?.imageUri || null}
        qrValue={userProfile?.username ? `https://bandlink.pro/u/${userProfile.username}` : 'https://bandlink.pro'}
      />

      <SetlistDetailScreen
        visible={!!activeSetlistDetail}
        setlist={(() => {
          if (!activeSetlistDetail) return null;
          if (!activeSetlistDetail.id && !activeSetlistDetail.name) return activeSetlistDetail;
          const localMatch = setlists.find(s =>
            (activeSetlistDetail.id && String(s.id) === String(activeSetlistDetail.id)) ||
            (s.name && activeSetlistDetail.name &&
             String(s.myBandId) === String(activeSetlistDetail.myBandId) &&
             s.name.trim().toLowerCase() === activeSetlistDetail.name.trim().toLowerCase() &&
             String(s.date || '').trim() === String(activeSetlistDetail.date || '').trim())
          );
          if (!localMatch) return activeSetlistDetail;
          const activeHasSongs = Array.isArray(activeSetlistDetail.songs) && activeSetlistDetail.songs.length > 0;
          const localHasSongs = Array.isArray(localMatch.songs) && localMatch.songs.length > 0;
          return {
            ...localMatch,
            ...activeSetlistDetail,
            id: localMatch.id || activeSetlistDetail.id,
            songs: activeHasSongs ? activeSetlistDetail.songs : (localHasSongs ? localMatch.songs : [])
          };
        })()}
        bands={bands}
        songs={allSongsUnfiltered}
        onBack={handleCloseSetlistDetail}
        onSave={handleSaveSetlist}
        onDelete={handleDeleteSetlist}
        onCopy={handleDuplicateSetlist}
        onShare={handleShareSetlist}
        onStartPerformance={handleStartPerformance}
        onExportDoc={handleExportDoc}
        onToggleFavorite={handleToggleFavoriteSetlist}
        onToggleRehearsalStatus={handleToggleRehearsalStatus}
        onUpdateSongRehearsalNotes={handleUpdateSongRehearsalNotes}
        onEditSong={(song) => {
          setEditingSongFromSetlistDetail(activeSetlistDetail);
          setActiveSetlistDetail(null);
          setActiveSongDetail(song);
        }}
      />

      {/* Modo Performance em Tela Cheia */}
      <PerformanceMode
        visible={showPerformanceMode}
        onClose={() => { setShowPerformanceMode(false); setActiveSetlist(null); }}
        setlist={(() => {
          if (!activeSetlist) return null;
          const localMatch = setlists.find(s => String(s.id) === String(activeSetlist.id));
          const activeHasSongs = Array.isArray(activeSetlist.songs) && activeSetlist.songs.length > 0;
          const localHasSongs = localMatch && Array.isArray(localMatch.songs) && localMatch.songs.length > 0;
          const rawSongs = activeHasSongs
            ? activeSetlist.songs
            : localHasSongs
            ? localMatch.songs
            : [];

          // Enriquecer cada música com dados completos do catálogo local (letra, cifra, tablatura) caso o item salvo no setlist esteja parcial
          const hydratedSongs = rawSongs.map((item) => {
            if (!item || item.id === -1 || item.id === -2) return item;
            const catalogMatch = (allSongsUnfiltered || []).find(
              (cs) =>
                (item.id != null && String(cs.id) === String(item.id)) ||
                (item.cloudSongId != null && cs.cloudSongId != null && String(cs.cloudSongId) === String(item.cloudSongId))
            );
            if (!catalogMatch) return item;
            return {
              ...catalogMatch,
              ...item,
              lyrics: item.lyrics && item.lyrics.trim() ? item.lyrics : (catalogMatch.lyrics || ''),
              chords: item.chords && item.chords.trim() ? item.chords : (catalogMatch.chords || ''),
              tabs: item.tabs && item.tabs.trim() ? item.tabs : (catalogMatch.tabs || ''),
              links: Array.isArray(item.links) && item.links.length > 0 ? item.links : (catalogMatch.links || []),
            };
          });

          return {
            ...(localMatch || {}),
            ...activeSetlist,
            songs: hydratedSongs,
          };
        })()}
        onEditSong={(song) => {
          setEditingFromPerformance(true);
          setShowPerformanceMode(false);
          setActiveSongDetail(song);
        }}
        onToggleRehearsalStatus={handleToggleRehearsalStatus}
        onUpdateSongRehearsalNotes={handleUpdateSongRehearsalNotes}
      />

      <SongDetailScreen
        visible={!!activeSongDetail}
        song={activeSongDetail}
        onBack={handleCloseSongDetail}
        onSave={handleSaveSong}
        onDelete={handleDeleteSong}
        onShare={handleShareSong}
        onStartPerformance={handleStartSongPerformance}
        onToggleFavorite={handleToggleFavoriteSong}
      />

      <ImportModal
        visible={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImport={handleImportSetlist}
        title={t('importTitleSetlist')}
        description={t('importDescSetlist')}
        fileTypeLabel={t('fileTypeLabelSetlist')}
      />

      <ImportModal
        visible={showImportSongModal}
        onClose={() => setShowImportSongModal(false)}
        onImport={handleImportSong}
        title={t('importTitleSong')}
        description={t('importDescSong')}
        fileTypeLabel={t('fileTypeLabelSong')}
      />

      <ImportModal
        visible={showImportBackupModal}
        onClose={() => setShowImportBackupModal(false)}
        onImport={handleRestoreBackup}
        title={t('restoreBackupTitle') || 'RESTAURAR BACKUP'}
        description={t('restoreBackupDesc') || 'Selecione o arquivo de backup (.json) ou cole o código no editor abaixo para restaurar todos os dados.'}
        fileTypeLabel={t('fileTypeLabelBackup') || 'de backup'}
      />

      <FeatureTutorialModal
        visible={!!selectedTutorialFeature}
        onClose={() => setSelectedTutorialFeature(null)}
        feature={selectedTutorialFeature}
      />

      <ImportOptionsModal
        visible={showImportOptionsModal}
        onClose={() => setShowImportOptionsModal(false)}
        type={importOptionsType}
        onSelectOption={handleSelectImportOption}
      />

      <ShareOptionsModal
        visible={showShareOptionsModal}
        onClose={() => {
          setShowShareOptionsModal(false);
          setShareOptionsItem(null);
        }}
        item={shareOptionsItem}
        onSelectOption={handleSelectShareOption}
      />

      {/* MODAL BOTTOM SHEET SELEÇÃO COR PRIMÁRIA */}
      <Modal
        visible={showPrimaryColorSheet}
        animationType="slide"
        transparent
        onRequestClose={() => setShowPrimaryColorSheet(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowPrimaryColorSheet(false)}>
          <View style={[styles.bottomSheetContainer, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
            <View style={styles.modalHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: primaryColor }} />
                <Text style={[styles.modalTitleText, { color: colors.text }]}>{t('primaryColor')}</Text>
              </View>
              <Pressable onPress={() => setShowPrimaryColorSheet(false)}>
                <Ionicons name="close-circle" size={24} color={colors.textMuted} />
              </Pressable>
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, justifyContent: 'center', paddingVertical: 18 }}>
              {THEME_COLORS.map((color) => {
                const isSelected = primaryColor === color;
                return (
                  <Pressable
                    key={color}
                    style={({ pressed }) => [
                      {
                        padding: 3,
                        borderRadius: 25,
                        borderWidth: isSelected ? 3 : 0,
                        borderColor: isSelected ? color : 'transparent',
                        opacity: pressed ? 0.8 : 1
                      }
                    ]}
                    onPress={() => {
                      setThemePreferences(themeMode, color, secondaryColor);
                      setShowPrimaryColorSheet(false);
                    }}
                  >
                    <View style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      backgroundColor: color,
                      justifyContent: 'center',
                      alignItems: 'center',
                      elevation: 3,
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.2,
                      shadowRadius: 3
                    }}>
                      {isSelected && <Ionicons name="checkmark" size={22} color="#ffffff" />}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </Pressable>
      </Modal>

      {/* MODAL BOTTOM SHEET SELEÇÃO COR SECUNDÁRIA */}
      <Modal
        visible={showSecondaryColorSheet}
        animationType="slide"
        transparent
        onRequestClose={() => setShowSecondaryColorSheet(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowSecondaryColorSheet(false)}>
          <View style={[styles.bottomSheetContainer, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
            <View style={styles.modalHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: secondaryColor }} />
                <Text style={[styles.modalTitleText, { color: colors.text }]}>{t('secondaryColor')}</Text>
              </View>
              <Pressable onPress={() => setShowSecondaryColorSheet(false)}>
                <Ionicons name="close-circle" size={24} color={colors.textMuted} />
              </Pressable>
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, justifyContent: 'center', paddingVertical: 18 }}>
              {THEME_COLORS.map((color) => {
                const isSelected = secondaryColor === color;
                return (
                  <Pressable
                    key={color}
                    style={({ pressed }) => [
                      {
                        padding: 3,
                        borderRadius: 25,
                        borderWidth: isSelected ? 3 : 0,
                        borderColor: isSelected ? color : 'transparent',
                        opacity: pressed ? 0.8 : 1
                      }
                    ]}
                    onPress={() => {
                      setThemePreferences(themeMode, primaryColor, color);
                      setShowSecondaryColorSheet(false);
                    }}
                  >
                    <View style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      backgroundColor: color,
                      justifyContent: 'center',
                      alignItems: 'center',
                      elevation: 3,
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.2,
                      shadowRadius: 3
                    }}>
                      {isSelected && <Ionicons name="checkmark" size={22} color="#ffffff" />}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </Pressable>
      </Modal>

      <ShareQrModal
        visible={showShareQrModal}
        onClose={() => {
          setShowShareQrModal(false);
          setShareQrItem(null);
        }}
        item={shareQrItem}
      />

      <ContextualHelpModal
        visible={!!helpTopic}
        topic={helpTopic}
        onClose={() => setHelpTopic(null)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '700',
  },

  // Convites de Projetos e Bandas
  invitesSectionContainer: {
    marginBottom: 16,
    paddingHorizontal: 2,
  },
  invitesSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  invitesSectionTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  inviteCountBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
    marginLeft: 4,
  },
  inviteCountText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
  },
  inviteCard: {
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
  },
  inviteCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  inviteBandAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteBandName: {
    fontSize: 15,
    fontWeight: '800',
  },
  inviteRoleText: {
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 1,
  },
  inviteStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  deleteInviteXBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteDescription: {
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 8,
  },
  replyInputLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    marginBottom: 4,
  },
  replyTextInput: {
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 12.5,
    minHeight: 44,
  },
  inviteActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 10,
  },
  rejectInviteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  rejectInviteText: {
    color: '#ef4444',
    fontSize: 12.5,
    fontWeight: '700',
  },
  acceptInviteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  acceptInviteText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
  },
  sentReplyBox: {
    marginTop: 8,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  sentReplyLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 2,
  },
  sentReplyText: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? (RNStatusBar.currentHeight || 24) + 16 : 50,
    paddingBottom: Platform.OS === 'ios' ? 112 : 104,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerLogo: {
    width: 28,
    height: 28,
    borderRadius: 4,
    resizeMode: 'contain',
  },
  appTitle: {
    fontSize: 16,
    fontWeight: '950',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  settingsButton: {
    width: 36,
    height: 36,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  emptyText: {
    fontSize: 13,
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 32,
    lineHeight: 20,
  },
  searchInput: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 0,
    fontSize: 15,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 4,
  },
  tagFilterContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  smallFilterChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sortChipButton: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallFilterChipText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'lowercase',
  },
  eyeBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eyeButtonNextToSearch: {
    width: 48,
    height: 48,
    borderRadius: 14,
    borderWidth: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCountBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCountText: {
    fontSize: 12,
    fontWeight: '900',
  },
  onlineStatusCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  tabHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    marginTop: 4,
  },
  circleAddButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 3,
  },
  quickAddButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 0,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickAddText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  bandCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 1.5,
  },
  bandCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    flex: 1,
  },
  bandCardImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
    resizeMode: 'cover',
    borderWidth: 1.5,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  bandCardPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  bandCardPlaceholderIcon: {
    fontSize: 26,
  },
  bandCardName: {
    fontSize: 18,
    fontWeight: '950',
    flex: 1,
  },
  bandCardActions: {
    flexDirection: 'row',
    gap: 8,
    marginLeft: 8,
  },
  actionButton: {
    width: 38,
    height: 38,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
  },
  statsToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 8,
    marginBottom: 12,
  },
  statsToggleText: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  statsCard: {
    flex: 1,
    minWidth: '45%',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  statsValue: {
    fontSize: 22,
    fontWeight: '950',
    marginBottom: 4,
    textAlign: 'center',
  },
  statsLabel: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  statsTabBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1.0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsTabText: {
    fontSize: 11,
    fontWeight: '800',
  },
  filterBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1.5,
    marginBottom: 16,
  },
  filterBannerLabel: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  filterBannerText: {
    fontSize: 14,
    fontWeight: '900',
    marginTop: 2,
  },
  clearFilterButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1.5,
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 4,
    paddingBottom: Platform.OS === 'ios' ? 36 : 46,
    borderTopWidth: 0,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 99,
    elevation: 10,
  },
  optionsSectionLabel: {
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.8,
    marginBottom: 8,
    marginTop: 4,
  },
  optionsSegmentedContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 8,
  },
  optionsSegmentButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionsSegmentText: {
    fontWeight: '800',
    fontSize: 12,
  },
  optionColorCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 2,
  },
  optionColorInnerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.2)',
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingTop: 1,
    paddingBottom: 2,
  },
  tabItemRaised: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    marginTop: -16,
  },
  tabRaisedCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 8,
  },
  tabIcon: {
    fontSize: 22,
  },
  tabText: {
    fontSize: 9.5,
    fontWeight: '800',
    marginTop: 2,
    letterSpacing: 0.2,
  },
  aboutCard: {
    padding: 16,
    borderRadius: 18,
    borderWidth: 0,
    marginBottom: 12,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  aboutAppTitle: {
    fontSize: 20,
    fontWeight: '950',
    letterSpacing: 1,
    textAlign: 'center',
    marginTop: 4,
  },
  aboutAppVersion: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 4,
  },
  divider: {
    height: 1.5,
    marginVertical: 16,
    opacity: 0.5,
  },
  aboutDeveloperLabel: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
    textAlign: 'center',
  },
  aboutDeveloperName: {
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 4,
    letterSpacing: 0.5,
  },
  aboutSectionTitle: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.5,
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  aboutDescriptionText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  aboutFeatureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 14,
  },
  aboutFeatureIcon: {
    fontSize: 18,
    width: 24,
    textAlign: 'center',
    marginTop: 2,
  },
  aboutFeatureTitle: {
    fontSize: 13,
    fontWeight: '900',
  },
  aboutFeatureDesc: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  aboutLogo: {
    width: 64,
    height: 64,
    borderRadius: 8,
    marginBottom: 12,
    resizeMode: 'contain',
  },
  filterGridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  filterGridChip: {
    width: '48.8%',
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    borderWidth: 1.5,
    marginBottom: 8,
  },
  filterGridChipText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingLogo: {
    width: 110,
    height: 110,
    marginBottom: 16,
  },
  loadingText: {
    color: '#38bdf8',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  bottomSheetContainer: {
    width: '100%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitleText: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  agendaSummaryCard: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 8,
  },
  agendaSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  summaryCircleCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryOverlapWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    width: 54,
    height: 54,
  },
  summaryOverlapIconCircle: {
    position: 'absolute',
    left: -10,
    top: 14,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 2,
  },
  summaryCircleValue: {
    fontWeight: '900',
  },
  summaryCircleLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 6,
    letterSpacing: 0.2,
  },
});
