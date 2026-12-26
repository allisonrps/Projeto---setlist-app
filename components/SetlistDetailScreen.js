import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Vibration,
  Animated,
  PanResponder,
  Image,
  Dimensions,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { useLanguage } from '../hooks/useLanguage';
import { Ionicons } from '@expo/vector-icons';
import { DraggableSortableList } from './SetlistModal';
import PulsingStageButton from './PulsingStageButton';
import ContextualHelpModal, { HelpIconButton, TourSpot } from './ContextualHelpModal';
import DateTimePicker from '@react-native-community/datetimepicker';

const { width } = Dimensions.get('window');

function CircleHeaderActionBtn({ iconName, onPress, style }) {
  return (
    <View style={styles.actionCircleWrapper}>
      <Pressable
        style={({ pressed }) => [
          styles.circleActionBtn,
          style,
          pressed && { opacity: 0.7, transform: [{ scale: 0.92 }] },
        ]}
        onPress={onPress}
        hitSlop={6}
      >
        <Ionicons name={iconName} size={18} color="#ffffff" />
      </Pressable>
    </View>
  );
}

export default function SetlistDetailScreen({
  visible,
  setlist,
  bands = [],
  songs = [],
  onBack,
  onSave,
  onDelete,
  onCopy,
  onShare,
  onStartPerformance,
  onExportDoc,
  onToggleFavorite,
  onToggleRehearsalStatus,
  onUpdateSongRehearsalNotes,
  onEditSong,
}) {
  const { colors } = useTheme();
  const { t, language } = useLanguage();
  const isDark = colors.isDark;
  const [setlistHelpTopic, setSetlistHelpTopic] = useState(null);

  // Form states
  const [name, setName] = useState('');
  const [type, setType] = useState('show'); // 'show' | 'ensaio' | 'repertório'
  const [bandId, setBandId] = useState(null);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [local, setLocal] = useState('');
  const [cachê, setCachê] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedSongs, setSelectedSongs] = useState([]);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // UI Tabs ('details' = Dados do Evento | 'setlist' = Editar Setlist)
  const SETLIST_TABS = ['details', 'setlist'];
  const [activeTab, setActiveTab] = useState('setlist');
  const activeTabRef = useRef('setlist');
  activeTabRef.current = activeTab;
  const tabTranslateX = useRef(new Animated.Value(0)).current;
  const tabOpacity = useRef(new Animated.Value(1)).current;

  const [showSongSelectorModal, setShowSongSelectorModal] = useState(false);
  const [selectedPickerSongIds, setSelectedPickerSongIds] = useState(new Set());
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerSelectedStyle, setPickerSelectedStyle] = useState('');

  // Pause / Note Custom Editor
  const [editingCustomIndex, setEditingCustomIndex] = useState(null);
  const [tempCustomNotes, setTempCustomNotes] = useState('');
  const [tempCustomDuration, setTempCustomDuration] = useState('');
  const [isDraggingActive, setIsDraggingActive] = useState(false);
  const isDraggingActiveRef = useRef(false);
  isDraggingActiveRef.current = isDraggingActive;
  const isTouchingBandCarouselRef = useRef(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const handleTabChange = useCallback((nextTabId) => {
    if (nextTabId === activeTabRef.current) return;
    const oldIdx = SETLIST_TABS.indexOf(activeTabRef.current);
    const newIdx = SETLIST_TABS.indexOf(nextTabId);
    const direction = newIdx > oldIdx ? -1 : 1;

    Animated.parallel([
      Animated.timing(tabTranslateX, {
        toValue: direction * 32,
        duration: 85,
        useNativeDriver: true,
      }),
      Animated.timing(tabOpacity, {
        toValue: 0.18,
        duration: 85,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setActiveTab(nextTabId);
      tabTranslateX.setValue(-direction * 32);
      Animated.parallel([
        Animated.spring(tabTranslateX, {
          toValue: 0,
          tension: 80,
          friction: 11,
          useNativeDriver: true,
        }),
        Animated.timing(tabOpacity, {
          toValue: 1,
          duration: 140,
          useNativeDriver: true,
        }),
      ]).start();
    });
  }, [tabTranslateX, tabOpacity]);

  const tabSwipePanResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        if (isDraggingActiveRef.current || isTouchingBandCarouselRef.current) return false;
        return Math.abs(gestureState.dx) > 14 && Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.3;
      },
      onMoveShouldSetPanResponderCapture: (_, gestureState) => {
        if (isDraggingActiveRef.current || isTouchingBandCarouselRef.current) return false;
        return Math.abs(gestureState.dx) > 18 && Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.35;
      },
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: () => {
        tabTranslateX.stopAnimation();
        tabOpacity.stopAnimation();
      },
      onPanResponderMove: (_, gestureState) => {
        const curIdx = SETLIST_TABS.indexOf(activeTabRef.current);
        const isFirst = curIdx === 0 && gestureState.dx > 0;
        const isLast = curIdx === SETLIST_TABS.length - 1 && gestureState.dx < 0;
        const damped = isFirst || isLast ? gestureState.dx * 0.22 : gestureState.dx;
        tabTranslateX.setValue(damped);
        const dragProgress = Math.min(1, Math.abs(damped) / (width * 0.45));
        tabOpacity.setValue(Math.max(0.25, 1 - dragProgress * 0.75));
      },
      onPanResponderRelease: (_, gestureState) => {
        const curIdx = SETLIST_TABS.indexOf(activeTabRef.current);
        const swipeThreshold = 30;
        const speedThreshold = 0.2;

        if ((gestureState.dx < -swipeThreshold || gestureState.vx < -speedThreshold) && curIdx < SETLIST_TABS.length - 1) {
          const nextTab = SETLIST_TABS[curIdx + 1];
          Animated.parallel([
            Animated.timing(tabTranslateX, {
              toValue: -width * 0.32,
              duration: 85,
              useNativeDriver: true,
            }),
            Animated.timing(tabOpacity, {
              toValue: 0.12,
              duration: 85,
              useNativeDriver: true,
            }),
          ]).start(() => {
            setActiveTab(nextTab);
            tabTranslateX.setValue(width * 0.32);
            Animated.parallel([
              Animated.spring(tabTranslateX, {
                toValue: 0,
                tension: 85,
                friction: 12,
                useNativeDriver: true,
              }),
              Animated.timing(tabOpacity, {
                toValue: 1,
                duration: 145,
                useNativeDriver: true,
              }),
            ]).start();
          });
        } else if ((gestureState.dx > swipeThreshold || gestureState.vx > speedThreshold) && curIdx > 0) {
          const prevTab = SETLIST_TABS[curIdx - 1];
          Animated.parallel([
            Animated.timing(tabTranslateX, {
              toValue: width * 0.32,
              duration: 85,
              useNativeDriver: true,
            }),
            Animated.timing(tabOpacity, {
              toValue: 0.12,
              duration: 85,
              useNativeDriver: true,
            }),
          ]).start(() => {
            setActiveTab(prevTab);
            tabTranslateX.setValue(-width * 0.32);
            Animated.parallel([
              Animated.spring(tabTranslateX, {
                toValue: 0,
                tension: 85,
                friction: 12,
                useNativeDriver: true,
              }),
              Animated.timing(tabOpacity, {
                toValue: 1,
                duration: 145,
                useNativeDriver: true,
              }),
            ]).start();
          });
        } else {
          Animated.parallel([
            Animated.spring(tabTranslateX, {
              toValue: 0,
              tension: 85,
              friction: 12,
              useNativeDriver: true,
            }),
            Animated.timing(tabOpacity, {
              toValue: 1,
              duration: 130,
              useNativeDriver: true,
            }),
          ]).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.parallel([
          Animated.spring(tabTranslateX, {
            toValue: 0,
            tension: 85,
            friction: 12,
            useNativeDriver: true,
          }),
          Animated.timing(tabOpacity, {
            toValue: 1,
            duration: 130,
            useNativeDriver: true,
          }),
        ]).start();
      },
    })
  ).current;

  const initialDataRef = useRef(null);

  // Initialize or reset form data when setlist changes or modal opens
  useEffect(() => {
    if (visible) {
      if (setlist && setlist.id) {
        const sName = setlist.name || '';
        const sType = setlist.type || 'show';
        const sBandId = setlist.myBandId || (bands.length > 0 ? bands[0].id : null);
        const sDate = setlist.date || '';
        const sTime = setlist.time || '';
        const sLocal = setlist.local || '';
        const sCachê = setlist.cachê || '';
        const sNotes = setlist.notes || '';
        const sFav = Boolean(setlist.isFavorite);
        const seenInitIds = new Set();
        const sSongs = [];
        for (const s of (Array.isArray(setlist.songs) ? setlist.songs : [])) {
          const sId = (s.id === -1 || s.id === -2) ? s.id : (s.songId !== undefined && s.songId !== null ? s.songId : s.id);
          if (sId >= 0) {
            if (seenInitIds.has(sId)) continue;
            seenInitIds.add(sId);
          }
          sSongs.push({
            ...s,
            id: sId,
            songId: sId,
            customNotes: s.customNotes || '',
            customDuration: s.customDuration || '',
            rehearsalStatus: s.rehearsalStatus || 'none',
            rehearsalNotes: s.rehearsalNotes || '',
          });
        }

        setName(sName);
        setType(sType);
        setBandId(sBandId);
        setDate(sDate);
        setTime(sTime);
        setLocal(sLocal);
        setCachê(sCachê);
        setNotes(sNotes);
        setIsFavorite(sFav);
        setSelectedSongs(sSongs);
        tabTranslateX.setValue(0);
        tabOpacity.setValue(1);
        setActiveTab('setlist');

        initialDataRef.current = {
          name: sName,
          type: sType,
          bandId: sBandId,
          date: sDate,
          time: sTime,
          local: sLocal,
          cachê: sCachê,
          notes: sNotes,
          songs: JSON.stringify(sSongs),
        };
      } else {
        // New setlist
        const defaultBandId = bands.length > 0 ? bands[0].id : null;
        setName('');
        setType('show');
        setBandId(defaultBandId);
        setDate('');
        setTime('');
        setLocal('');
        setCachê('');
        setNotes('');
        setIsFavorite(false);
        setSelectedSongs([]);
        tabTranslateX.setValue(0);
        tabOpacity.setValue(1);
        setActiveTab('details');

        initialDataRef.current = {
          name: '',
          type: 'show',
          bandId: defaultBandId,
          date: '',
          time: '',
          local: '',
          cachê: '',
          notes: '',
          songs: JSON.stringify([]),
        };
      }
      setShowSongSelectorModal(false);
      setSelectedPickerSongIds(new Set());
      setPickerSearch('');
      setPickerSelectedStyle('');
      setEditingCustomIndex(null);
    }
  }, [visible, setlist, bands]);

  const hasUnsavedChanges = () => {
    const init = initialDataRef.current;
    if (!init) return false;

    return (
      name !== init.name ||
      type !== init.type ||
      bandId !== init.bandId ||
      date !== init.date ||
      local !== init.local ||
      cachê !== init.cachê ||
      notes !== init.notes ||
      JSON.stringify(selectedSongs) !== init.songs
    );
  };

  const handleBackWithCheck = () => {
    if (hasUnsavedChanges()) {
      Alert.alert(
        t('attention'),
        t('unsavedChangesMsg'),
        [
          { text: t('cancel'), style: 'cancel' },
          {
            text: t('leaveWithoutSaving'),
            style: 'destructive',
            onPress: () => {
              onBack();
            },
          },
          {
            text: t('saveAndLeave'),
            onPress: () => {
              handleSaveInternal();
            },
          },
        ]
      );
    } else {
      onBack();
    }
  };

  const handleSaveInternal = async () => {
    if (!name.trim()) {
      Alert.alert(t('attention'), t('alertSetlistName'));
      handleTabChange('details');
      return;
    }
    if (!bandId && bands.length > 0) {
      Alert.alert(t('attention'), t('alertSelectBand'));
      handleTabChange('details');
      return;
    }
    if (selectedSongs.length === 0) {
      Alert.alert(t('attention'), t('alertSelectSong'));
      handleTabChange('setlist');
      return;
    }

    const payload = {
      ...(setlist || {}),
      originalId: setlist?.id,
      originalName: setlist?.name,
      originalDate: setlist?.date,
      originalCloudEventId: setlist?.cloudEventId,
      name: name.trim(),
      type,
      myBandId: bandId,
      date: date.trim(),
      time: time.trim(),
      local: local.trim(),
      cachê: type === 'show' ? cachê.trim() : null,
      notes: notes.trim(),
      songIds: orderedSongs.length > 0 ? orderedSongs : selectedSongs,
    };

    try {
      setIsSaving(true);
      await onSave(payload);
    } catch (err) {
      console.error('Error saving setlist in detail screen:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteWithConfirm = () => {
    if (!setlist || !setlist.id) return;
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
              setIsDeleting(true);
              await onDelete(setlist.id);
            } catch (err) {
              console.error('Error deleting setlist in detail screen:', err);
            } finally {
              setIsDeleting(false);
            }
          },
        },
      ]
    );
  };

  // Song list actions
  const removeSongByIndex = (index) => {
    if (typeof Vibration !== 'undefined') Vibration.vibrate(10);
    const updated = selectedSongs.filter((_, idx) => idx !== index);
    setSelectedSongs(updated);
  };

  const handleReorderSongs = useCallback((newOrderIndices) => {
    setSelectedSongs((prev) => newOrderIndices.map((originalIdx) => prev[originalIdx]));
  }, []);

  const updateSongItem = (index, updatedProps) => {
    const updated = [...selectedSongs];
    updated[index] = { ...updated[index], ...updatedProps };
    setSelectedSongs(updated);
  };

  const handleAddPause = () => {
    if (selectedSongs.length >= 100) {
      Alert.alert(t('attention'), t('setlistSongLimitReached') || 'O setlist atingiu o limite máximo de 100 itens.');
      return;
    }
    if (typeof Vibration !== 'undefined') Vibration.vibrate(10);
    const newIdx = selectedSongs.length;
    setSelectedSongs(prev => [...prev, { id: -1, customNotes: '', customDuration: '10 min' }]);
    setEditingCustomIndex(newIdx);
    setTempCustomNotes('');
    setTempCustomDuration('10 min');
  };

  const handleAddNote = () => {
    if (selectedSongs.length >= 100) {
      Alert.alert(t('attention'), t('setlistSongLimitReached') || 'O setlist atingiu o limite máximo de 100 itens.');
      return;
    }
    if (typeof Vibration !== 'undefined') Vibration.vibrate(10);
    const newIdx = selectedSongs.length;
    setSelectedSongs(prev => [...prev, { id: -2, customNotes: '', customDuration: '' }]);
    setEditingCustomIndex(newIdx);
    setTempCustomNotes('');
    setTempCustomDuration('');
  };

  const handleOpenCustomItemEditor = (index, song) => {
    setEditingCustomIndex(index);
    setTempCustomNotes(song.customNotes || '');
    setTempCustomDuration(song.customDuration || '');
  };

  const handleCloseCustomItemEditor = () => {
    if (editingCustomIndex !== null) {
      const item = selectedSongs[editingCustomIndex];
      // If closing an empty note that was just added, remove it
      if (item && item.id === -2 && !item.customNotes && !tempCustomNotes.trim()) {
        setSelectedSongs(prev => prev.filter((_, idx) => idx !== editingCustomIndex));
      }
      setEditingCustomIndex(null);
    }
  };

  const handleSaveCustomItem = () => {
    if (editingCustomIndex !== null) {
      updateSongItem(editingCustomIndex, {
        customNotes: tempCustomNotes.trim(),
        customDuration: tempCustomDuration.trim()
      });
      setEditingCustomIndex(null);
    }
  };

  // Song Picker
  const handleOpenPicker = () => {
    setSelectedPickerSongIds(new Set());
    setPickerSearch('');
    setPickerSelectedStyle('');
    setShowSongSelectorModal(true);
  };

  const handleTogglePickerSong = (songId) => {
    if (typeof Vibration !== 'undefined') Vibration.vibrate(6);
    const updated = new Set(selectedPickerSongIds);
    if (updated.has(songId)) {
      updated.delete(songId);
    } else {
      updated.add(songId);
    }
    setSelectedPickerSongIds(updated);
  };

  // Filter songs for picker
  const filteredPickerSongs = songs.filter(s => {
    if (s.id < 0) return false;
    const matchesSearch = !pickerSearch.trim() || (
      (s.name && s.name.toLowerCase().includes(pickerSearch.toLowerCase())) ||
      (s.originalBand && s.originalBand.toLowerCase().includes(pickerSearch.toLowerCase())) ||
      (s.style && s.style.toLowerCase().includes(pickerSearch.toLowerCase()))
    );
    const matchesStyle = !pickerSelectedStyle || (
      s.style && s.style.toLowerCase().includes(pickerSelectedStyle.toLowerCase())
    );
    return matchesSearch && matchesStyle;
  });

  const isAllFilteredSelected = filteredPickerSongs.length > 0 && filteredPickerSongs.every(s => selectedPickerSongIds.has(s.id));

  const handleToggleSelectAllFiltered = () => {
    const updated = new Set(selectedPickerSongIds);
    if (isAllFilteredSelected) {
      filteredPickerSongs.forEach(s => updated.delete(s.id));
    } else {
      filteredPickerSongs.forEach(s => updated.add(s.id));
    }
    setSelectedPickerSongIds(updated);
  };

  const handleAddSelectedPickerSongs = () => {
    if (selectedPickerSongIds.size === 0) return;
    if (typeof Vibration !== 'undefined') Vibration.vibrate(15);
    const availableSlots = 100 - selectedSongs.length;
    if (availableSlots <= 0) {
      Alert.alert(t('attention'), t('setlistSongLimitReached') || 'O setlist atingiu o limite máximo de 100 músicas.');
      return;
    }
    const selectedArray = Array.from(selectedPickerSongIds);
    let toAdd = selectedArray;
    if (selectedArray.length > availableSlots) {
      Alert.alert(
        t('attention'),
        (t('setlistSongLimitTrimmed') || 'Foram adicionadas apenas {n} músicas devido ao limite máximo de 100.').replace('{n}', availableSlots)
      );
      toAdd = selectedArray.slice(0, availableSlots);
    }
    const newItems = toAdd.map(id => {
      const found = songs.find(s => String(s.id) === String(id));
      return {
        ...(found || {}),
        id,
        customNotes: '',
        customDuration: ''
      };
    });
    setSelectedSongs([...selectedSongs, ...newItems]);
    setShowSongSelectorModal(false);
  };

  // Map selected songs with full song details from repository
  const orderedSongs = selectedSongs
    .map((item) => {
      if (item.id === -1 || item.songId === -1) {
        return {
          id: -1,
          name: t('pauseItem'),
          originalBand: '',
          style: t('pauseItem'),
          customNotes: item.customNotes,
          customDuration: item.customDuration,
          rehearsalStatus: item.rehearsalStatus,
          rehearsalNotes: item.rehearsalNotes,
        };
      }
      if (item.id === -2 || item.songId === -2) {
        return {
          id: -2,
          name: t('noteItem'),
          originalBand: '',
          style: t('noteItem'),
          customNotes: item.customNotes,
          customDuration: item.customDuration,
          rehearsalStatus: item.rehearsalStatus,
          rehearsalNotes: item.rehearsalNotes,
        };
      }

      const byId = songs.find(
        (s) =>
          (item.songId !== undefined && item.songId !== null && String(s.id) === String(item.songId) && (!item.name || !s.name || s.name.trim().toLowerCase() === item.name.trim().toLowerCase())) ||
          (String(s.id) === String(item.id) && (!item.name || !s.name || s.name.trim().toLowerCase() === item.name.trim().toLowerCase()))
      );
      const byNameAndBand = !byId && item.name
        ? songs.find(
            (s) =>
              s.name &&
              s.name.trim().toLowerCase() === item.name.trim().toLowerCase() &&
              (!item.originalBand || !s.originalBand || s.originalBand.trim().toLowerCase() === item.originalBand.trim().toLowerCase())
          ) ||
          songs.find((s) => s.name && s.name.trim().toLowerCase() === item.name.trim().toLowerCase())
        : null;
      const byIdFallback = !byId && !byNameAndBand
        ? songs.find((s) => String(s.id) === String(item.id) || (item.songId !== undefined && item.songId !== null && String(s.id) === String(item.songId)))
        : null;

      const songInfo = byId || byNameAndBand || byIdFallback || (item.name ? item : null);

      if (!songInfo) return null;
      return {
        ...item,
        ...songInfo,
        id: songInfo.id ?? item.songId ?? item.id,
        customNotes: item.customNotes,
        customDuration: item.customDuration,
        rehearsalStatus: item.rehearsalStatus,
        rehearsalNotes: item.rehearsalNotes,
      };
    })
    .filter(Boolean);

  // Total Estimated Duration calculation
  const calculateTotalDuration = (songItems) => {
    if (!songItems || songItems.length === 0) return '';
    let totalSeconds = 0;
    let hasDuration = false;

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

    for (const song of songItems) {
      if (song.id === -1) {
        if (song.customDuration && String(song.customDuration).trim()) {
          totalSeconds += parseDuration(song.customDuration);
          hasDuration = true;
        }
      } else if (song.duration && String(song.duration).trim()) {
        totalSeconds += parseDuration(song.duration);
        hasDuration = true;
      }
    }

    if (!hasDuration || totalSeconds === 0) return '';

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (hours > 0) {
      return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  };

  const totalDurationStr = calculateTotalDuration(orderedSongs);
  const totalRealSongsCount = selectedSongs.filter(s => s.id !== -1 && s.id !== -2).length;

  const currentBand = bands.find(b => String(b.id) === String(bandId));
  const bandDisplayName = currentBand ? currentBand.name : (bands.length === 0 ? '' : t('noBand'));

  const getBandInitials = (bName) => {
    if (!bName) return 'B';
    const words = bName.trim().split(/\s+/);
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase();
    }
    return bName.slice(0, 2).toUpperCase();
  };

  const getCompactDate = (dStr) => {
    if (!dStr) return '';
    const clean = dStr.trim();
    if (clean.includes('-')) {
      const parts = clean.split('-');
      if (parts.length === 3) return `${parts[2]}/${parts[1]}`;
    }
    if (clean.includes('/')) {
      const parts = clean.split('/');
      if (parts.length >= 2) return `${parts[0]}/${parts[1]}`;
    }
    return clean;
  };

  // 3 Layers Color Scheme:
  // Layer 1 (Header): Darkest
  const headerBg = isDark ? '#060911' : '#e2e8f0';
  // Layer 2 (Details): Medium Dark
  const detailsBg = isDark ? '#0f172a' : '#f1f5f9';
  // Layer 3 (Roteiro): Lighter
  const editorBg = isDark ? '#172033' : '#ffffff';

  const getTypeColor = (tVal) => {
    switch (tVal) {
      case 'show':
        return colors.primary;
      case 'ensaio':
      case 'rehearsal':
        return colors.secondary;
      case 'repertório':
      case 'repertoire':
        return colors.warning;
      default:
        return colors.success;
    }
  };

  const typeColor = getTypeColor(type);

  // Setlist payload helper for Stage / Share / Export
  const getFullSetlistPayload = () => ({
    ...(setlist || {}),
    id: setlist?.id || 'temp_' + Date.now(),
    name: name.trim() || t('setlistDefaultName'),
    type,
    myBandId: bandId,
    bandName: bandDisplayName,
    date: date.trim(),
    local: local.trim(),
    cachê: type === 'show' ? cachê.trim() : null,
    notes: notes.trim(),
    songs: orderedSongs,
  });

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={handleBackWithCheck}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        {/* ========================================================
            CAMADA 1: HEADER (COR MAIS ESCURA)
            Ações Rápidas circulares, Título, Banda e Badges de Metadados
           ======================================================== */}
        <View style={[styles.headerLayer, { backgroundColor: headerBg }]}>
          {/* Top Controls Row */}
          <View style={styles.headerControlsRow}>
            {/* Back Button + Help (?) */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Pressable
                style={({ pressed }) => [
                  styles.circleActionBtn,
                  { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' },
                  pressed && { opacity: 0.7, transform: [{ scale: 0.92 }] },
                ]}
                onPress={handleBackWithCheck}
                hitSlop={8}
              >
                <Ionicons name="arrow-back" size={20} color={colors.text} />
              </Pressable>
              <HelpIconButton onPress={() => setSetlistHelpTopic('setlistEditor')} />
            </View>

            {/* Right Action Buttons: Save, Share, Word, Delete, Mic (Stage) */}
            <View style={styles.headerActionsRight}>
              <TourSpot id="set_save" style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {/* Save */}
              <Pressable
                style={({ pressed }) => [
                  styles.circleActionBtn,
                  { backgroundColor: colors.success + '25' },
                  (pressed || isSaving) && { opacity: 0.7, transform: [{ scale: 0.92 }] },
                ]}
                onPress={handleSaveInternal}
                disabled={isSaving || isDeleting}
                hitSlop={6}
              >
                {isSaving ? (
                  <ActivityIndicator size="small" color={colors.success} />
                ) : (
                  <Ionicons name="save-outline" size={18} color={colors.success} />
                )}
              </Pressable>

              {/* Duplicate / Copy Setlist */}
              {onCopy ? (
                <Pressable
                  style={({ pressed }) => [
                    styles.circleActionBtn,
                    { backgroundColor: colors.primary + '25' },
                    pressed && { opacity: 0.7, transform: [{ scale: 0.92 }] },
                  ]}
                  onPress={() => {
                    if (setlist && setlist.id) {
                      onCopy(setlist.id);
                    } else {
                      Alert.alert(t('info'), t('alertSaveBeforeDuplicate'));
                    }
                  }}
                  hitSlop={6}
                >
                  <Ionicons name="copy-outline" size={18} color={colors.primary} />
                </Pressable>
              ) : null}
              </TourSpot>

              <TourSpot id="set_share_doc" style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {/* Share */}
              <Pressable
                style={({ pressed }) => [
                  styles.circleActionBtn,
                  { backgroundColor: colors.secondary + '20' },
                  pressed && { opacity: 0.7, transform: [{ scale: 0.92 }] },
                ]}
                onPress={() => onShare && onShare(getFullSetlistPayload())}
                hitSlop={6}
              >
                <Ionicons name="share-social-outline" size={18} color={colors.secondary} />
              </Pressable>

              {/* Export Word / Doc */}
              <Pressable
                style={({ pressed }) => [
                  styles.circleActionBtn,
                  { backgroundColor: '#2563eb20' },
                  pressed && { opacity: 0.7, transform: [{ scale: 0.92 }] },
                ]}
                onPress={() => onExportDoc && onExportDoc(getFullSetlistPayload(), 'word')}
                hitSlop={6}
              >
                <Ionicons name="document-text-outline" size={18} color="#3b82f6" />
              </Pressable>
              </TourSpot>

              {/* Delete (if existing setlist) */}
              {setlist && setlist.id ? (
                <Pressable
                  style={({ pressed }) => [
                    styles.circleActionBtn,
                    { backgroundColor: colors.danger + '20' },
                    (pressed || isDeleting) && { opacity: 0.7, transform: [{ scale: 0.92 }] },
                  ]}
                  onPress={handleDeleteWithConfirm}
                  disabled={isSaving || isDeleting}
                  hitSlop={6}
                >
                  {isDeleting ? (
                    <ActivityIndicator size="small" color={colors.danger} />
                  ) : (
                    <Ionicons name="trash-outline" size={18} color={colors.danger} />
                  )}
                </Pressable>
              ) : null}

              {/* MODO PALCO COM EFEITO PULSANTE */}
              <TourSpot id="set_stage">
                <PulsingStageButton
                  variant="icon"
                  onPress={() => onStartPerformance && onStartPerformance(getFullSetlistPayload())}
                  color={colors.primary}
                  iconName="mic"
                />
              </TourSpot>
            </View>
          </View>

          {/* Header Event Container: Avatar maior da banda à esquerda + Linha 1 (Nome completo) + Linha 2 (Pílula Show/Ensaio + Metadados) */}
          <TourSpot id="set_header" style={styles.headerEventContainer}>
            {/* Logo da Banda à esquerda (Círculo Ampliado 60x60) */}
            <Pressable
              onPress={() => handleTabChange('details')}
              style={({ pressed }) => [
                styles.headerBandLogoBox,
                {
                  backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
                  borderColor: isDark ? colors.primary + '55' : colors.primary + '40',
                  opacity: pressed ? 0.8 : 1,
                }
              ]}
              hitSlop={6}
              accessibilityLabel={`Banda: ${bandDisplayName || 'Selecionar banda'}`}
            >
              {currentBand?.imageUri ? (
                <Image source={{ uri: currentBand.imageUri }} style={styles.headerBandLogoImg} />
              ) : (
                <View style={[styles.headerBandLogoPlaceholder, { backgroundColor: colors.primary + '18' }]}>
                  <Text style={[styles.headerBandLogoInitial, { color: colors.primary }]}>
                    {getBandInitials(currentBand?.name)}
                  </Text>
                </View>
              )}
            </Pressable>

            {/* Coluna com as 2 linhas */}
            <View style={styles.headerEventInfoCol}>
              {/* Linha 1: Espaço total dedicado ao Nome do Evento */}
              <View style={styles.headerEventNameRow}>
                <TextInput
                  style={[
                    styles.headerTitleInlineInput,
                    { color: colors.text, fontSize: 17.5 }
                  ]}
                  value={name}
                  onChangeText={setName}
                  placeholder={t('setlistNamePlaceholder') || 'Nome do Evento'}
                  placeholderTextColor={colors.textMuted}
                  maxLength={200}
                  autoComplete="off"
                  importantForAutofill="no"
                  textAlign="left"
                />
              </View>

              {/* Linha 2: Pílula SHOW/ENSAIO junto com as demais pílulas de metadados */}
              <View style={styles.headerBadgesRow}>
                <Pressable
                  onPress={() => handleTabChange('details')}
                  style={[
                    styles.headerTypePill,
                    {
                      backgroundColor: typeColor + '20',
                      borderColor: typeColor + '45',
                    }
                  ]}
                  hitSlop={4}
                >
                  <Ionicons 
                    name={type === 'show' ? 'mic' : type === 'ensaio' ? 'musical-notes' : 'clipboard'} 
                    size={10.5} 
                    color={typeColor} 
                  />
                  <Text style={[styles.headerTypePillText, { color: typeColor }]}>
                    {type.toUpperCase()}
                  </Text>
                </Pressable>

                {/* Tag de Músicas: SÓ O ÍCONE E O NÚMERO (Cor Primária) */}
                <View style={[styles.headerMetaBadge, { backgroundColor: colors.primary + '18', borderColor: colors.primary + '35' }]}>
                  <Ionicons name="musical-notes" size={11} color={colors.primary} />
                  <Text style={[styles.headerMetaBadgeText, { color: colors.primary }]}>
                    {totalRealSongsCount}
                  </Text>
                </View>

                {/* Tag de Duração (Cor Secundária) */}
                {totalDurationStr ? (
                  <View style={[styles.headerMetaBadge, { backgroundColor: colors.secondary + '18', borderColor: colors.secondary + '35' }]}>
                    <Ionicons name="time-outline" size={11} color={colors.secondary} />
                    <Text style={[styles.headerMetaBadgeText, { color: colors.secondary }]}>
                      {totalDurationStr}
                    </Text>
                  </View>
                ) : null}

                {/* Tag de Data Simplificada (Cor Primária) */}
                {date ? (
                  <View style={[styles.headerMetaBadge, { backgroundColor: colors.primary + '18', borderColor: colors.primary + '35' }]}>
                    <Ionicons name="calendar-outline" size={11} color={colors.primary} />
                    <Text style={[styles.headerMetaBadgeText, { color: colors.primary }]}>
                      {getCompactDate(date)}
                    </Text>
                  </View>
                ) : null}

                {/* Tag de Horário (Cor Secundária) */}
                {time ? (
                  <View style={[styles.headerMetaBadge, { backgroundColor: colors.secondary + '18', borderColor: colors.secondary + '35' }]}>
                    <Ionicons name="alarm-outline" size={11} color={colors.secondary} />
                    <Text style={[styles.headerMetaBadgeText, { color: colors.secondary, fontWeight: '800' }]}>
                      {time}
                    </Text>
                  </View>
                ) : null}

                {/* Tag de Local (Cor Primária) */}
                {local ? (
                  <View style={[styles.headerMetaBadge, { backgroundColor: colors.primary + '18', borderColor: colors.primary + '35', maxWidth: 110 }]}>
                    <Ionicons name="location-outline" size={11} color={colors.primary} />
                    <Text style={[styles.headerMetaBadgeText, { color: colors.primary }]} numberOfLines={1}>
                      {local}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          </TourSpot>
        </View>

        {/* ========================================================
            BARRA DE 2 ABAS LADO A LADO (ESTILO PÁGINA DA BANDA COM SWIPE)
            Aba 1: Dados do Evento | Aba 2: Editar Setlist
           ======================================================== */}
        <TourSpot
          id="set_tabs"
          style={[
            styles.setlistTabBarContainer,
            {
              backgroundColor: isDark ? '#0b101d' : '#f1f5f9',
              borderBottomColor: colors.border,
            },
          ]}
        >
          <Pressable
            onPress={() => handleTabChange('details')}
            style={[
              styles.setlistTabItem,
              activeTab === 'details' && [styles.setlistTabItemActive, { borderBottomColor: colors.primary }],
            ]}
          >
            <Ionicons
              name={activeTab === 'details' ? 'calendar' : 'calendar-outline'}
              size={16}
              color={activeTab === 'details' ? colors.primary : colors.textMuted}
            />
            <Text
              style={[
                styles.setlistTabLabel,
                {
                  color: activeTab === 'details' ? colors.primary : colors.textMuted,
                  fontWeight: activeTab === 'details' ? '900' : '700',
                },
              ]}
              numberOfLines={1}
            >
              {t('setlistTabDetails') || 'DADOS DO EVENTO'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => handleTabChange('setlist')}
            style={[
              styles.setlistTabItem,
              activeTab === 'setlist' && [styles.setlistTabItemActive, { borderBottomColor: colors.primary }],
            ]}
          >
            <Ionicons
              name={activeTab === 'setlist' ? 'musical-notes' : 'musical-notes-outline'}
              size={16}
              color={activeTab === 'setlist' ? colors.primary : colors.textMuted}
            />
            <Text
              style={[
                styles.setlistTabLabel,
                {
                  color: activeTab === 'setlist' ? colors.primary : colors.textMuted,
                  fontWeight: activeTab === 'setlist' ? '900' : '700',
                },
              ]}
              numberOfLines={1}
            >
              {language === 'en' ? 'EDIT SETLIST' : 'EDITAR SETLIST'}
            </Text>
            <View
              style={[
                styles.setlistTabBadge,
                {
                  backgroundColor:
                    activeTab === 'setlist'
                      ? colors.primary
                      : isDark
                      ? 'rgba(255,255,255,0.1)'
                      : 'rgba(0,0,0,0.08)',
                },
              ]}
            >
              <Text
                style={[
                  styles.setlistTabBadgeText,
                  { color: activeTab === 'setlist' ? '#ffffff' : colors.textMuted },
                ]}
              >
                {totalRealSongsCount}
              </Text>
            </View>
          </Pressable>
        </TourSpot>

        {/* ========================================================
            CONTEÚDO DESLIZÁVEL DAS ABAS (PUXAR PRO LADO PARA ALTERNAR)
           ======================================================== */}
        <Animated.View
          style={{
            flex: 1,
            opacity: tabOpacity,
            transform: [{ translateX: tabTranslateX }],
          }}
          {...tabSwipePanResponder.panHandlers}
        >
          {activeTab === 'details' ? (
            /* ABA 1: FORMULÁRIO COMPLETO DE DADOS DO EVENTO */
            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={styles.detailsTabScrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={[styles.detailsCardPanel, { backgroundColor: editorBg }]}>
                {/* Nome do Evento */}
                <View style={styles.formFieldGroup}>
                  <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                    {language === 'en' ? 'EVENT NAME' : language === 'es' ? 'NOMBRE DEL EVENTO' : 'NOME DO EVENTO'}
                  </Text>
                  <TextInput
                    style={[
                      styles.spaciousInput,
                      {
                        backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.035)',
                        borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                        color: colors.inputText,
                      },
                    ]}
                    value={name}
                    onChangeText={setName}
                    placeholder={t('setlistNamePlaceholder') || 'Nome do Evento'}
                    placeholderTextColor={colors.textMuted}
                    maxLength={200}
                    autoComplete="off"
                    importantForAutofill="no"
                  />
                </View>

                {/* Tipo do Evento */}
                <View style={styles.formFieldGroup}>
                  <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                    {t('typeText')}
                  </Text>
                  <View style={styles.pillSelectorRow}>
                    {[
                      { key: 'show', label: t('show'), icon: 'mic-outline' },
                      { key: 'ensaio', label: t('rehearsal'), icon: 'musical-notes-outline' },
                    ].map((item) => {
                      const isSelected = type === item.key;
                      const itemColor = getTypeColor(item.key);
                      return (
                        <Pressable
                          key={item.key}
                          style={({ pressed }) => [
                            styles.pillOptionBtnWide,
                            {
                              backgroundColor: isSelected
                                ? itemColor
                                : isDark
                                ? 'rgba(255,255,255,0.05)'
                                : 'rgba(0,0,0,0.04)',
                              borderColor: isSelected
                                ? itemColor
                                : isDark
                                ? 'rgba(255,255,255,0.1)'
                                : 'rgba(0,0,0,0.08)',
                            },
                            pressed && { opacity: 0.8 },
                          ]}
                          onPress={() => setType(item.key)}
                        >
                          <Ionicons
                            name={item.icon}
                            size={15}
                            color={isSelected ? '#ffffff' : colors.textMuted}
                          />
                          <Text
                            style={[
                              styles.pillOptionText,
                              {
                                color: isSelected ? '#ffffff' : colors.textMuted,
                                fontWeight: isSelected ? '900' : '700',
                              },
                            ]}
                          >
                            {item.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* Banda Vinculada: Carrossel Horizontal somente com Círculos + Nome Menor Embaixo */}
                {bands.length > 0 && (
                  <View
                    style={styles.formFieldGroup}
                    onTouchStart={() => {
                      isTouchingBandCarouselRef.current = true;
                    }}
                    onTouchEnd={() => {
                      isTouchingBandCarouselRef.current = false;
                    }}
                    onTouchCancel={() => {
                      isTouchingBandCarouselRef.current = false;
                    }}
                  >
                    <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                      {t('band')}
                    </Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      nestedScrollEnabled={true}
                      contentContainerStyle={styles.bandCarouselContent}
                      onScrollBeginDrag={() => {
                        isTouchingBandCarouselRef.current = true;
                      }}
                      onScrollEndDrag={() => {
                        isTouchingBandCarouselRef.current = false;
                      }}
                      onMomentumScrollEnd={() => {
                        isTouchingBandCarouselRef.current = false;
                      }}
                    >
                      {bands.map((b) => {
                        const isSelected = String(bandId) === String(b.id);
                        return (
                          <Pressable
                            key={b.id}
                            style={({ pressed }) => [
                              styles.bandAvatarOnlyItem,
                              { opacity: pressed ? 0.78 : isSelected ? 1 : 0.65 },
                            ]}
                            onPress={() => setBandId(b.id)}
                          >
                            <View style={styles.bandAvatarCircleWrap}>
                              <View
                                style={[
                                  styles.bandAvatarCircle,
                                  {
                                    borderColor: isSelected
                                      ? colors.primary
                                      : isDark
                                      ? 'rgba(255,255,255,0.18)'
                                      : 'rgba(0,0,0,0.12)',
                                    borderWidth: isSelected ? 2.5 : 1.3,
                                    backgroundColor: colors.primary + '18',
                                  },
                                ]}
                              >
                                {b.imageUri ? (
                                  <Image source={{ uri: b.imageUri }} style={styles.bandAvatarImg} />
                                ) : (
                                  <Text style={[styles.bandAvatarInitials, { color: colors.primary }]}>
                                    {getBandInitials(b.name)}
                                  </Text>
                                )}
                              </View>
                              {isSelected && (
                                <View style={[styles.bandAvatarCheckBadge, { backgroundColor: colors.primary, borderColor: editorBg }]}>
                                  <Ionicons name="checkmark" size={10} color="#ffffff" />
                                </View>
                              )}
                            </View>
                            <Text
                              style={[
                                styles.bandAvatarName,
                                {
                                  color: isSelected ? colors.primary : colors.textMuted,
                                  fontWeight: isSelected ? '900' : '700',
                                },
                              ]}
                              numberOfLines={1}
                            >
                              {b.name}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  </View>
                )}

                {/* Data & Horário */}
                <View style={[styles.formTwoColumns, styles.formFieldGroup]}>
                  <View style={{ flex: 1.1 }}>
                    <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                      {t('dateLabel')}
                    </Text>
                    <Pressable
                      onPress={() => setShowDatePicker(true)}
                      style={({ pressed }) => [
                        styles.spaciousInput,
                        {
                          backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.035)',
                          borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          opacity: pressed ? 0.75 : 1,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: date ? colors.inputText : colors.textMuted,
                          fontSize: 13.5,
                          fontWeight: date ? '700' : '500',
                        }}
                      >
                        {date || (language === 'en' ? 'Select date' : 'Selecionar')}
                      </Text>
                      <Ionicons name="calendar-outline" size={16} color={colors.primary} />
                    </Pressable>

                    {showDatePicker && (
                      <DateTimePicker
                        value={(() => {
                          if (date && date.includes('-')) {
                            const [y, m, d] = date.split('-').map((n) => parseInt(n, 10));
                            if (y && m && d) return new Date(y, m - 1, d);
                          } else if (date && date.includes('/')) {
                            const parts = date.split('/').map((n) => parseInt(n, 10));
                            if (parts.length === 3) {
                              const [d, m, y] = parts;
                              const fullY = y < 100 ? 2000 + y : y;
                              return new Date(fullY, m - 1, d);
                            }
                          }
                          return new Date();
                        })()}
                        mode="date"
                        display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                        onChange={(event, selectedDate) => {
                          setShowDatePicker(Platform.OS === 'ios');
                          if (selectedDate && event.type !== 'dismissed') {
                            const yyyy = selectedDate.getFullYear();
                            const mm = String(selectedDate.getMonth() + 1).padStart(2, '0');
                            const dd = String(selectedDate.getDate()).padStart(2, '0');
                            setDate(`${yyyy}-${mm}-${dd}`);
                          }
                        }}
                      />
                    )}
                  </View>

                  <View style={{ flex: 0.9 }}>
                    <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                      {t('timeLabel') || 'HORÁRIO'}
                    </Text>
                    <Pressable
                      onPress={() => setShowTimePicker(true)}
                      style={({ pressed }) => [
                        styles.spaciousInput,
                        {
                          backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.035)',
                          borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          opacity: pressed ? 0.75 : 1,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: time ? colors.inputText : colors.textMuted,
                          fontSize: 13.5,
                          fontWeight: time ? '700' : '500',
                        }}
                      >
                        {time || (t('timePlaceholder') || '--:--')}
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        {time ? (
                          <Pressable hitSlop={6} onPress={(e) => { e.stopPropagation(); setTime(''); }}>
                            <Ionicons name="close-circle" size={15} color={colors.textMuted} />
                          </Pressable>
                        ) : null}
                        <Ionicons name="time-outline" size={16} color={colors.primary} />
                      </View>
                    </Pressable>

                    {showTimePicker && (
                      <DateTimePicker
                        value={(() => {
                          if (time && time.includes(':')) {
                            const [h, m] = time.split(':').map((n) => parseInt(n, 10));
                            const d = new Date();
                            d.setHours(h || 0, m || 0, 0, 0);
                            return d;
                          }
                          const d = new Date();
                          d.setHours(20, 0, 0, 0);
                          return d;
                        })()}
                        mode="time"
                        is24Hour={true}
                        display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                        onChange={(event, selectedDate) => {
                          setShowTimePicker(Platform.OS === 'ios');
                          if (selectedDate && event.type !== 'dismissed') {
                            const hh = String(selectedDate.getHours()).padStart(2, '0');
                            const mm = String(selectedDate.getMinutes()).padStart(2, '0');
                            setTime(`${hh}:${mm}`);
                          }
                        }}
                      />
                    )}
                  </View>
                </View>

                {/* Local */}
                <View style={styles.formFieldGroup}>
                  <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                    {t('localLabel')}
                  </Text>
                  <TextInput
                    style={[
                      styles.spaciousInput,
                      {
                        backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.035)',
                        borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                        color: colors.inputText,
                      },
                    ]}
                    value={local}
                    onChangeText={setLocal}
                    placeholder=""
                    placeholderTextColor={colors.textMuted}
                    maxLength={200}
                    autoComplete="off"
                    importantForAutofill="no"
                  />
                </View>

                {/* Cachê (apenas Show) */}
                {type === 'show' && (
                  <View style={styles.formFieldGroup}>
                    <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                      {t('cacheLabel') || t('cachêLabel') || 'CACHÊ'}
                    </Text>
                    <TextInput
                      style={[
                        styles.spaciousInput,
                        {
                          backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.035)',
                          borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                          color: colors.inputText,
                        },
                      ]}
                      value={cachê}
                      onChangeText={setCachê}
                      placeholder=""
                      placeholderTextColor={colors.textMuted}
                      keyboardType="numeric"
                      maxLength={20}
                      autoComplete="off"
                      importantForAutofill="no"
                    />
                  </View>
                )}

                {/* Observações */}
                <View style={styles.formFieldGroup}>
                  <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                    {t('notesLabel')}
                  </Text>
                  <TextInput
                    style={[
                      styles.spaciousInput,
                      {
                        backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.035)',
                        borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                        color: colors.inputText,
                        minHeight: 82,
                        textAlignVertical: 'top',
                        paddingTop: 10,
                      },
                    ]}
                    value={notes}
                    onChangeText={setNotes}
                    placeholder=""
                    placeholderTextColor={colors.textMuted}
                    multiline
                    maxLength={1000}
                    autoComplete="off"
                    importantForAutofill="no"
                  />
                </View>

                {/* Atalho para ir para a aba Editar Setlist */}
                <Pressable
                  onPress={() => handleTabChange('setlist')}
                  style={({ pressed }) => [
                    styles.goToSetlistTabBtn,
                    {
                      backgroundColor: colors.primary + '18',
                      borderColor: colors.primary + '45',
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Ionicons name="musical-notes-outline" size={16} color={colors.primary} />
                  <Text style={{ fontSize: 13, fontWeight: '900', color: colors.primary }}>
                    {language === 'en'
                      ? 'Go to Edit Setlist'
                      : language === 'es'
                      ? 'Ir a Editar Setlist'
                      : 'Ir para Editar Setlist'}
                  </Text>
                  <Ionicons name="arrow-forward" size={15} color={colors.primary} />
                </Pressable>
              </View>
            </ScrollView>
          ) : (
            /* ABA 2: ROTEIRO & MÚSICAS (+ Música, + Pausa, + Anotação + Ajuda (?)) */
            <View style={[styles.editorLayer, { backgroundColor: editorBg }]}>
              {/* Roteiro Action Bar: + Música, + Pausa, + Anotação, (?) */}
              <View style={styles.roteiroActionBar}>
                <TourSpot id="set_btn_song" style={{ flex: 1 }}>
                  <Pressable
                    style={({ pressed }) => [
                      styles.roteiroBtn,
                      { backgroundColor: colors.primary },
                      pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
                    ]}
                    onPress={handleOpenPicker}
                  >
                    <Text style={styles.roteiroBtnText} numberOfLines={1}>
                      {`+ ${t('song') || 'Música'}`}
                    </Text>
                  </Pressable>
                </TourSpot>

                <TourSpot id="set_btn_pause" style={{ flex: 1 }}>
                  <Pressable
                    style={({ pressed }) => [
                      styles.roteiroBtn,
                      {
                        backgroundColor: colors.primary + '18',
                        borderColor: colors.primary + '38',
                        borderWidth: 1,
                      },
                      pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
                    ]}
                    onPress={handleAddPause}
                  >
                    <Text style={[styles.roteiroBtnText, { color: colors.primary }]} numberOfLines={1}>
                      {language === 'en' ? '+ Pause' : '+ Pausa'}
                    </Text>
                  </Pressable>
                </TourSpot>

                <TourSpot id="set_btn_note" style={{ flex: 1 }}>
                  <Pressable
                    style={({ pressed }) => [
                      styles.roteiroBtn,
                      {
                        backgroundColor: colors.secondary + '18',
                        borderColor: colors.secondary + '38',
                        borderWidth: 1,
                      },
                      pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
                    ]}
                    onPress={handleAddNote}
                  >
                    <Text style={[styles.roteiroBtnText, { color: colors.secondary }]} numberOfLines={1}>
                      {language === 'en' ? '+ Note' : language === 'es' ? '+ Anotación' : '+ Anotação'}
                    </Text>
                  </Pressable>
                </TourSpot>

                <HelpIconButton
                  onPress={() => setSetlistHelpTopic('setlistPlaylist')}
                  style={{ width: 38, height: 38, borderRadius: 12 }}
                />
              </View>

              {/* List of Sortable Songs / Pauses / Notes */}
              <TourSpot id="set_playlist_area" style={{ flex: 1 }}>
              <ScrollView
                style={styles.roteiroScrollView}
                contentContainerStyle={styles.roteiroContentContainer}
                scrollEnabled={!isDraggingActive}
                showsVerticalScrollIndicator={!isDraggingActive}
                keyboardShouldPersistTaps="handled"
              >
                {orderedSongs.length === 0 ? (
                  <View style={styles.emptyRoteiroContainer}>
                    <Ionicons
                      name="musical-notes-outline"
                      size={38}
                      color={colors.textMuted}
                      style={{ opacity: 0.5, marginBottom: 8 }}
                    />
                    <Text style={[styles.emptyRoteiroText, { color: colors.textMuted }]}>
                      {t('noSongsInSetlistYet')}
                    </Text>
                    <Pressable
                      style={({ pressed }) => [
                        styles.emptyAddBtn,
                        { backgroundColor: colors.primary + '18' },
                        pressed && { opacity: 0.7 },
                      ]}
                      onPress={handleOpenPicker}
                    >
                      <Text style={{ fontSize: 12.5, fontWeight: '900', color: colors.primary }}>
                        {`+ ${t('song') || 'Música'}`}
                      </Text>
                    </Pressable>
                  </View>
                ) : (
                  <DraggableSortableList
                    songs={orderedSongs}
                    onReorder={handleReorderSongs}
                    onRemove={removeSongByIndex}
                    onEditCustomItem={handleOpenCustomItemEditor}
                    onEditSong={onEditSong}
                    colors={colors}
                    t={t}
                    onDragStateChange={setIsDraggingActive}
                  />
                )}
              </ScrollView>
              </TourSpot>
            </View>
          )}
        </Animated.View>

        {/* Modal: Song Picker (Multi-seleção com Busca e Filtros) */}
        <Modal
          visible={showSongSelectorModal}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowSongSelectorModal(false)}
        >
          <View style={[styles.pickerOverlay, { backgroundColor: 'rgba(0,0,0,0.7)' }]}>
            <View style={[styles.pickerModalBox, { backgroundColor: colors.cardBackground }]}>
              {/* Header do Picker */}
              <View style={styles.pickerHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.pickerTitle, { color: colors.text }]}>
                    {t('selectSongsForSetlist')}
                  </Text>
                  <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 2 }}>
                    {selectedPickerSongIds.size} {t('selectedCount')}
                  </Text>
                </View>
                <Pressable
                  style={({ pressed }) => [styles.pickerCloseBtn, pressed && { opacity: 0.7 }]}
                  onPress={() => setShowSongSelectorModal(false)}
                >
                  <Ionicons name="close" size={20} color={colors.danger} />
                </Pressable>
              </View>

              {/* Search Bar */}
              <View style={styles.pickerSearchRow}>
                <Ionicons name="search" size={16} color={colors.textMuted} style={{ marginRight: 6 }} />
                <TextInput
                  style={[styles.pickerSearchInput, { color: colors.inputText }]}
                  value={pickerSearch}
                  onChangeText={setPickerSearch}
                  placeholder=""
                  placeholderTextColor={colors.textMuted}
                  maxLength={100}
                  autoComplete="off"
                  importantForAutofill="no"
                />
                {pickerSearch ? (
                  <Pressable onPress={() => setPickerSearch('')}>
                    <Ionicons name="close-circle" size={16} color={colors.textMuted} />
                  </Pressable>
                ) : null}
              </View>

              {/* Select All Toggle Bar */}
              <View style={styles.pickerActionBar}>
                <Pressable
                  style={({ pressed }) => [
                    styles.pickerSelectAllBtn,
                    { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' },
                    pressed && { opacity: 0.7 }
                  ]}
                  onPress={handleToggleSelectAllFiltered}
                >
                  <Ionicons 
                    name={isAllFilteredSelected ? "checkbox" : "square-outline"} 
                    size={16} 
                    color={isAllFilteredSelected ? colors.primary : colors.textMuted} 
                  />
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.text }}>
                    {isAllFilteredSelected ? t('deselectAll') : t('selectAllFiltered')}
                  </Text>
                </Pressable>
              </View>

              {/* Song List */}
              <ScrollView style={styles.pickerSongList} keyboardShouldPersistTaps="handled">
                {filteredPickerSongs.length === 0 ? (
                  <Text style={{ textAlign: 'center', color: colors.textMuted, paddingVertical: 24, fontStyle: 'italic' }}>
                    {t('noSongsFoundInPicker')}
                  </Text>
                ) : (
                  filteredPickerSongs.map((song) => {
                    const isSelected = selectedPickerSongIds.has(song.id);
                    return (
                      <Pressable
                        key={song.id}
                        style={({ pressed }) => [
                          styles.pickerSongRow,
                          {
                            backgroundColor: isSelected
                              ? colors.primary + '18'
                              : (isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.01)'),
                          },
                          pressed && { opacity: 0.8 }
                        ]}
                        onPress={() => handleTogglePickerSong(song.id)}
                      >
                        <Ionicons
                          name={isSelected ? "checkbox" : "square-outline"}
                          size={20}
                          color={isSelected ? colors.primary : colors.textMuted}
                          style={{ marginRight: 10 }}
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.pickerSongName, { color: colors.text }]} numberOfLines={1}>
                            {song.name}
                            {song.originalBand ? (
                              <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textMuted }}>
                                {` (${song.originalBand})`}
                              </Text>
                            ) : null}
                          </Text>
                          <Text style={{ fontSize: 10.5, color: colors.textMuted, marginTop: 1 }} numberOfLines={1}>
                            {song.style || ''} {song.duration ? `• ${song.duration}` : ''}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })
                )}
              </ScrollView>

              {/* Confirm Add Button */}
              <Pressable
                style={({ pressed }) => [
                  styles.pickerConfirmBtn,
                  { backgroundColor: colors.primary, opacity: selectedPickerSongIds.size === 0 ? 0.4 : (pressed ? 0.85 : 1) }
                ]}
                disabled={selectedPickerSongIds.size === 0}
                onPress={handleAddSelectedPickerSongs}
              >
                <Ionicons name="checkmark-circle" size={17} color="#fff" />
                <Text style={styles.pickerConfirmBtnText}>
                  {`${t('addSelectedCount')} (${selectedPickerSongIds.size})`}
                </Text>
              </Pressable>
            </View>
          </View>
        </Modal>

        {/* Modal: Custom Item Editor (Pausas e Anotações) como BOTTOM SHEET */}
        {editingCustomIndex !== null && (
          <Modal
            visible={true}
            transparent={true}
            animationType="slide"
            onRequestClose={handleCloseCustomItemEditor}
          >
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={styles.customBottomSheetOverlay}
            >
              <Pressable style={styles.customBottomSheetBackdrop} onPress={handleCloseCustomItemEditor} />
              <View style={[styles.customBottomSheetContent, { backgroundColor: colors.cardBackground, borderTopColor: colors.border }]}>
                {/* Drag handle */}
                <View style={[styles.bottomSheetDragHandle, { backgroundColor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.15)' }]} />

                <View style={styles.bottomSheetHeader}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Ionicons
                      name={selectedSongs[editingCustomIndex]?.id === -1 ? "pause-circle" : "document-text"}
                      size={20}
                      color={selectedSongs[editingCustomIndex]?.id === -1 ? colors.primary : colors.secondary}
                    />
                    <Text style={[styles.bottomSheetTitle, { color: colors.text }]}>
                      {selectedSongs[editingCustomIndex]?.id === -1 ? (t('editPauseTitle') || 'Configurar Pausa') : (t('editNoteTitle') || 'Configurar Anotação')}
                    </Text>
                  </View>
                  <Pressable onPress={handleCloseCustomItemEditor} hitSlop={8}>
                    <Ionicons name="close" size={20} color={colors.textMuted} />
                  </Pressable>
                </View>

                {selectedSongs[editingCustomIndex]?.id === -1 ? (
                  <View style={{ marginBottom: 18, marginTop: 4 }}>
                    <Text style={[styles.fieldLabel, { color: colors.primary }]}>
                      {t('pauseDurationLabel') || 'DURAÇÃO DA PAUSA (Ex: 10 min, 05:00)'}
                    </Text>
                    <TextInput
                      style={[
                        styles.cleanInput,
                        {
                          backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
                          color: colors.inputText,
                          borderColor: colors.primary + '40',
                          borderWidth: 1,
                        }
                      ]}
                      value={tempCustomDuration}
                      onChangeText={setTempCustomDuration}
                      placeholder="10 min"
                      placeholderTextColor={colors.textMuted}
                      maxLength={10}
                      autoFocus
                    />
                  </View>
                ) : (
                  <View style={{ marginBottom: 18, marginTop: 4 }}>
                    <Text style={[styles.fieldLabel, { color: colors.secondary }]}>
                      {t('noteTextLabel') || 'TEXTO DA ANOTAÇÃO / RECADOS DE PALCO'}
                    </Text>
                    <TextInput
                      style={[
                        styles.cleanInput,
                        {
                          backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
                          color: colors.inputText,
                          borderColor: colors.secondary + '40',
                          borderWidth: 1,
                          minHeight: 80,
                          textAlignVertical: 'top',
                          paddingTop: 10,
                        }
                      ]}
                      value={tempCustomNotes}
                      onChangeText={setTempCustomNotes}
                      placeholder={t('notePlaceholder') || 'Digite sua anotação ou aviso...'}
                      placeholderTextColor={colors.textMuted}
                      multiline
                      maxLength={1000}
                      autoFocus
                    />
                  </View>
                )}

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Pressable
                    style={[styles.bottomSheetCancelBtn, { borderColor: colors.border }]}
                    onPress={handleCloseCustomItemEditor}
                  >
                    <Text style={{ color: colors.text, fontWeight: '700' }}>{t('cancel') || 'Cancelar'}</Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.bottomSheetSaveBtn,
                      {
                        backgroundColor: selectedSongs[editingCustomIndex]?.id === -1 ? colors.primary : colors.secondary
                      }
                    ]}
                    onPress={handleSaveCustomItem}
                  >
                    <Ionicons name="checkmark" size={17} color="#fff" />
                    <Text style={{ color: '#fff', fontWeight: 'bold' }}>
                      {t('confirm') || 'Salvar'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            </KeyboardAvoidingView>
          </Modal>
        )}
        <ContextualHelpModal
          visible={!!setlistHelpTopic}
          topic={setlistHelpTopic}
          onClose={() => setSetlistHelpTopic(null)}
        />
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  // ===== LAYER 1: HEADER =====
  headerLayer: {
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 12 : (Platform.OS === 'ios' ? 56 : 12),
    paddingHorizontal: 16,
    paddingBottom: 10,
    zIndex: 10,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
  },
  headerControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  circleActionBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerActionsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerEventContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    gap: 13,
  },
  headerBandLogoBox: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerBandLogoImg: {
    width: '100%',
    height: '100%',
    borderRadius: 36,
  },
  headerBandLogoPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 36,
  },
  headerBandLogoInitial: {
    fontSize: 25,
    fontWeight: '900',
  },
  headerEventInfoCol: {
    flex: 1,
    justifyContent: 'center',
    gap: 5,
  },
  headerEventNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTypePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 1,
  },
  headerTypePillText: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  headerTitleInlineInput: {
    flex: 1,
    fontWeight: '900',
    letterSpacing: -0.2,
    paddingVertical: 0,
    paddingHorizontal: 0,
    margin: 0,
    textAlign: 'left',
  },
  headerBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    flexWrap: 'wrap',
    gap: 5,
  },
  headerMetaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 8,
  },
  headerMetaBadgeText: {
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.2,
  },

  // ===== 2-TAB BAR & DETAILS TAB =====
  setlistTabBarContainer: {
    flexDirection: 'row',
    height: 46,
    borderBottomWidth: 1,
    zIndex: 9,
  },
  setlistTabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 46,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
    paddingHorizontal: 8,
  },
  setlistTabItemActive: {
    borderBottomWidth: 3,
  },
  setlistTabLabel: {
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  setlistTabBadge: {
    minWidth: 20,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setlistTabBadgeText: {
    fontSize: 10.5,
    fontWeight: '900',
  },
  detailsTabScrollContent: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 54 : 64,
  },
  detailsCardPanel: {
    borderRadius: 18,
    padding: 16,
  },
  formFieldGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.8,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  pillSelectorRow: {
    flexDirection: 'row',
    gap: 10,
  },
  pillOptionBtnWide: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  bandCarouselContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  bandAvatarOnlyItem: {
    width: 64,
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 5,
  },
  bandAvatarCircleWrap: {
    position: 'relative',
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bandAvatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bandAvatarImg: {
    width: '100%',
    height: '100%',
    borderRadius: 26,
  },
  bandAvatarInitials: {
    fontSize: 17,
    fontWeight: '900',
  },
  bandAvatarCheckBadge: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bandAvatarName: {
    fontSize: 9,
    textAlign: 'center',
    width: '100%',
    letterSpacing: 0.1,
  },
  pillOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    paddingHorizontal: 13,
    borderRadius: 10,
  },
  pillOptionText: {
    fontSize: 12,
  },
  formTwoColumns: {
    flexDirection: 'row',
    gap: 10,
  },
  spaciousInput: {
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 13.5,
    fontWeight: '600',
  },
  cleanInput: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    fontSize: 13,
    fontWeight: '600',
  },
  goToSetlistTabBtn: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1.2,
  },

  // ===== LAYER 3: ROTEIRO & EDITOR =====
  editorLayer: {
    flex: 1,
    marginHorizontal: 10,
    marginTop: 10,
    marginBottom: Platform.OS === 'ios' ? 36 : 48,
    borderRadius: 18,
    overflow: 'hidden',
  },
  roteiroActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    gap: 6,
  },
  roteiroBtn: {
    width: '100%',
    height: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 6,
    borderRadius: 12,
  },
  roteiroBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  roteiroScrollView: {
    flex: 1,
    paddingHorizontal: 6,
  },
  roteiroContentContainer: {
    paddingVertical: 6,
    paddingBottom: 30,
  },
  emptyRoteiroContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptyRoteiroText: {
    fontSize: 13,
    fontStyle: 'italic',
    textAlign: 'center',
    marginBottom: 12,
  },
  emptyAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },

  // ===== SONG PICKER MODAL =====
  pickerOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  pickerModalBox: {
    height: '82%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  pickerTitle: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  pickerCloseBtn: {
    padding: 4,
  },
  pickerSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.05)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 13,
    padding: 0,
  },
  pickerActionBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  pickerSelectAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  pickerSongList: {
    flex: 1,
  },
  pickerSongRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 6,
  },
  pickerSongName: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  pickerConfirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 10,
  },
  pickerConfirmBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  // Custom Item Bottom Sheet (Pausa & Anotação)
  customBottomSheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  customBottomSheetBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  customBottomSheetContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 12,
  },
  bottomSheetDragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  bottomSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  bottomSheetTitle: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  bottomSheetCancelBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  bottomSheetSaveBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
});
