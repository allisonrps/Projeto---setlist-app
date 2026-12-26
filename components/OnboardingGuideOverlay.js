import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';
import { useLanguage } from '../hooks/useLanguage';

const LANGUAGE_OPTIONS = [
  { code: 'pt', flag: '🇧🇷', title: 'Português', subtitle: 'Brasil, Portugal e CPLP' },
  { code: 'en', flag: '🇺🇸', title: 'English', subtitle: 'International' },
  { code: 'es', flag: '🇪🇸', title: 'Español', subtitle: 'Latinoamérica y España' },
];

const BASIC_TOUR = {
  pt: {
    welcomeTag: 'BEM-VINDO AO BANDLINK',
    langTitle: 'Escolha seu idioma',
    langSub: 'Como você prefere usar o aplicativo?',
    startBtn: 'Continuar',
    skipBtn: 'Pular',
    backBtn: 'Voltar',
    nextBtn: 'Próximo',
    doneBtn: 'Começar!',
    langPill: 'Idioma',
    helpTip: 'Sempre que tiver dúvidas, toque no botão (?) no topo de qualquer tela.',
    tabsBar: [
      { key: 'home', icon: 'home-outline', activeIcon: 'home', label: 'Home' },
      { key: 'bands', icon: 'people-outline', activeIcon: 'people', label: 'Projetos' },
      { key: 'social', icon: 'globe-outline', activeIcon: 'globe', label: 'Network', isCenter: true },
      { key: 'songs', icon: 'musical-notes-outline', activeIcon: 'musical-notes', label: 'Songbook' },
      { key: 'options', icon: 'settings-outline', activeIcon: 'settings', label: 'Opções' },
    ],
    steps: [
      {
        tab: 'home',
        col: 0,
        icon: 'calendar-outline',
        subtitle: 'AGENDA',
        title: 'Home & Perfil',
        desc: 'Veja seus próximos shows, ensaios e cachês do ano — ou acesse seu Perfil Musical quando estiver conectado.',
      },
      {
        tab: 'bands',
        col: 1,
        icon: 'people-outline',
        subtitle: 'BANDAS',
        title: 'Projetos',
        desc: 'Crie suas bandas ou equipes para organizar repertório, setlists de shows, integrantes e divisão de cachê.',
      },
      {
        tab: 'social',
        col: 2,
        icon: 'globe-outline',
        subtitle: 'COMUNIDADE & NUVEM',
        title: 'Network',
        desc: 'Entre gratuitamente para sincronizar seus dados na nuvem, encontrar músicos na sua região e ver vagas e equipamentos.',
      },
      {
        tab: 'songs',
        col: 3,
        icon: 'musical-notes-outline',
        subtitle: 'MÚSICAS OFFLINE',
        title: 'Songbook',
        desc: 'Cadastre suas letras, cifras e tablaturas para abrir 100% offline no palco com rolagem automática.',
      },
      {
        tab: 'options',
        col: 4,
        icon: 'settings-outline',
        subtitle: 'AJUSTES & PC',
        title: 'Opções',
        desc: 'Troque cores e idioma, faça backup dos seus dados ou conecte por QR Code para editar cifras no computador.',
      },
    ],
  },

  en: {
    welcomeTag: 'WELCOME TO BANDLINK',
    langTitle: 'Choose your language',
    langSub: 'Which language do you prefer to use?',
    startBtn: 'Continue',
    skipBtn: 'Skip',
    backBtn: 'Back',
    nextBtn: 'Next',
    doneBtn: 'Start!',
    langPill: 'Language',
    helpTip: 'Whenever you need help, tap the (?) button at the top of any screen.',
    tabsBar: [
      { key: 'home', icon: 'home-outline', activeIcon: 'home', label: 'Home' },
      { key: 'bands', icon: 'people-outline', activeIcon: 'people', label: 'Projects' },
      { key: 'social', icon: 'globe-outline', activeIcon: 'globe', label: 'Network', isCenter: true },
      { key: 'songs', icon: 'musical-notes-outline', activeIcon: 'musical-notes', label: 'Songbook' },
      { key: 'options', icon: 'settings-outline', activeIcon: 'settings', label: 'Options' },
    ],
    steps: [
      {
        tab: 'home',
        col: 0,
        icon: 'calendar-outline',
        subtitle: 'SCHEDULE',
        title: 'Home & Profile',
        desc: 'View your upcoming gigs, rehearsals, and yearly earnings — or your Musician Profile when signed in.',
      },
      {
        tab: 'bands',
        col: 1,
        icon: 'people-outline',
        subtitle: 'BANDS',
        title: 'Projects',
        desc: 'Create workspaces for your bands or teams to manage repertoire, gig setlists, members, and payouts.',
      },
      {
        tab: 'social',
        col: 2,
        icon: 'globe-outline',
        subtitle: 'COMMUNITY & CLOUD',
        title: 'Network',
        desc: 'Sign in free to sync your library to the cloud, discover local musicians, and browse auditions and gear.',
      },
      {
        tab: 'songs',
        col: 3,
        icon: 'musical-notes-outline',
        subtitle: 'OFFLINE SONGS',
        title: 'Songbook',
        desc: 'Save all your lyrics, chord charts, and tabs 100% offline for the stage with hands-free autoscroll.',
      },
      {
        tab: 'options',
        col: 4,
        icon: 'settings-outline',
        subtitle: 'SETTINGS & PC',
        title: 'Options',
        desc: 'Customize themes and language, export backups, or pair via QR Code to edit chords on your computer.',
      },
    ],
  },

  es: {
    welcomeTag: 'BIENVENIDO A BANDLINK',
    langTitle: 'Elige tu idioma',
    langSub: '¿En qué idioma prefieres usar la aplicación?',
    startBtn: 'Continuar',
    skipBtn: 'Saltar',
    backBtn: 'Atrás',
    nextBtn: 'Siguiente',
    doneBtn: '¡Empezar!',
    langPill: 'Idioma',
    helpTip: 'Cuando tengas dudas, toca el botón (?) en la parte superior de cualquier pantalla.',
    tabsBar: [
      { key: 'home', icon: 'home-outline', activeIcon: 'home', label: 'Inicio' },
      { key: 'bands', icon: 'people-outline', activeIcon: 'people', label: 'Proyectos' },
      { key: 'social', icon: 'globe-outline', activeIcon: 'globe', label: 'Network', isCenter: true },
      { key: 'songs', icon: 'musical-notes-outline', activeIcon: 'musical-notes', label: 'Songbook' },
      { key: 'options', icon: 'settings-outline', activeIcon: 'settings', label: 'Opciones' },
    ],
    steps: [
      {
        tab: 'home',
        col: 0,
        icon: 'calendar-outline',
        subtitle: 'AGENDA',
        title: 'Inicio y Perfil',
        desc: 'Consulta tus próximos shows, ensayos e ingresos del año — o tu Perfil Musical al iniciar sesión.',
      },
      {
        tab: 'bands',
        col: 1,
        icon: 'people-outline',
        subtitle: 'BANDAS',
        title: 'Proyectos',
        desc: 'Crea tus bandas o grupos para organizar repertorio, setlists de conciertos, integrantes y cachés.',
      },
      {
        tab: 'social',
        col: 2,
        icon: 'globe-outline',
        subtitle: 'COMUNIDAD Y NUBE',
        title: 'Network',
        desc: 'Conéctate gratis para sincronizar en la nube, encontrar músicos en tu ciudad y ver vacantes y equipos.',
      },
      {
        tab: 'songs',
        col: 3,
        icon: 'musical-notes-outline',
        subtitle: 'CANCIONES OFFLINE',
        title: 'Songbook',
        desc: 'Guarda tus letras, acordes y tablaturas 100% offline para el escenario con desplazamiento automático.',
      },
      {
        tab: 'options',
        col: 4,
        icon: 'settings-outline',
        subtitle: 'AJUSTES Y PC',
        title: 'Opciones',
        desc: 'Personaliza colores e idioma, guarda copias de seguridad o conecta por QR para editar en tu computadora.',
      },
    ],
  },
};

export default function OnboardingGuideOverlay({
  visible,
  initialStage = 'language',
  onNavigateTab,
  onComplete,
}) {
  const { colors } = useTheme();
  const { language, setLanguage } = useLanguage();

  const [stage, setStage] = useState(initialStage);
  const [stepIndex, setStepIndex] = useState(0);

  const arrowAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const wasVisibleRef = useRef(false);

  useEffect(() => {
    if (visible && !wasVisibleRef.current) {
      wasVisibleRef.current = true;
      setStage(initialStage);
      setStepIndex(0);
      fadeAnim.setValue(1);
      if (initialStage === 'tour' && typeof onNavigateTab === 'function') {
        onNavigateTab('home');
      }
    } else if (!visible) {
      wasVisibleRef.current = false;
    }
  }, [visible, initialStage]);

  useEffect(() => {
    if (!visible) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(arrowAnim, {
          toValue: -6,
          duration: 520,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(arrowAnim, {
          toValue: 0,
          duration: 520,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [visible]);

  if (!visible) return null;

  const langKey = BASIC_TOUR[language] ? language : 'pt';
  const copy = BASIC_TOUR[langKey];
  const steps = copy.steps;
  const safeIndex = Math.min(Math.max(stepIndex, 0), steps.length - 1);
  const step = steps[safeIndex];
  const accent = colors.primary || '#0ea5e9';

  const goToStep = (nextIdx) => {
    fadeAnim.setValue(0.4);
    setStepIndex(nextIdx);
    const targetTab = steps[nextIdx] && steps[nextIdx].tab;
    if (targetTab && typeof onNavigateTab === 'function') {
      onNavigateTab(targetTab);
    }
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  const handleFinish = () => {
    if (typeof onNavigateTab === 'function') {
      onNavigateTab('home');
    }
    if (typeof onComplete === 'function') {
      onComplete();
    }
  };

  const handleNext = () => {
    if (safeIndex + 1 < steps.length) {
      goToStep(safeIndex + 1);
    } else {
      handleFinish();
    }
  };

  const handlePrev = () => {
    if (safeIndex > 0) {
      goToStep(safeIndex - 1);
    } else {
      setStage('language');
    }
  };

  const topPad = Platform.OS === 'android' ? (RNStatusBar.currentHeight || 24) + 12 : 50;
  const bottomPad = Platform.OS === 'ios' ? 36 : 48;

  return (
    <Modal
      visible={visible}
      transparent={true}
      statusBarTranslucent={true}
      animationType="fade"
      onRequestClose={handleFinish}
    >
      <View style={[styles.backdrop, { paddingTop: topPad }]}>
        {stage === 'language' ? (
          /* ========================================================
             STAGE 1: MINIMALIST LANGUAGE PICKER
          ======================================================== */
          <View style={styles.centerWrap}>
            <View style={styles.card}>
              <View style={[styles.heroCircle, { backgroundColor: accent + '1F', borderColor: accent + '45' }]}>
                <Ionicons name="globe-outline" size={28} color={accent} />
              </View>

              <Text style={[styles.tagText, { color: accent }]}>{copy.welcomeTag}</Text>
              <Text style={styles.titleText}>{copy.langTitle}</Text>
              <Text style={styles.subText}>{copy.langSub}</Text>

              <View style={styles.langList}>
                {LANGUAGE_OPTIONS.map((opt) => {
                  const active = langKey === opt.code;
                  return (
                    <Pressable
                      key={opt.code}
                      onPress={() => setLanguage(opt.code)}
                      style={({ pressed }) => [
                        styles.langRow,
                        {
                          backgroundColor: active ? accent + '1F' : 'rgba(255,255,255,0.04)',
                          borderColor: active ? accent : 'rgba(255,255,255,0.09)',
                          opacity: pressed ? 0.85 : 1,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 22 }}>{opt.flag}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.langRowTitle}>{opt.title}</Text>
                        <Text style={styles.langRowSub}>{opt.subtitle}</Text>
                      </View>
                      <View
                        style={[
                          styles.radioDot,
                          {
                            borderColor: active ? accent : 'rgba(255,255,255,0.28)',
                            backgroundColor: active ? accent : 'transparent',
                          },
                        ]}
                      >
                        {active && <Ionicons name="checkmark" size={13} color="#fff" />}
                      </View>
                    </Pressable>
                  );
                })}
              </View>

              <Pressable
                onPress={() => {
                  setStage('tour');
                  goToStep(0);
                }}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  { backgroundColor: accent, opacity: pressed ? 0.88 : 1 },
                ]}
              >
                <Text style={styles.primaryBtnText}>{copy.startBtn}</Text>
                <Ionicons name="arrow-forward" size={17} color="#ffffff" />
              </Pressable>

              <Pressable onPress={handleFinish} hitSlop={12} style={{ marginTop: 14, paddingVertical: 4 }}>
                <Text style={styles.skipLinkText}>{copy.skipBtn}</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          /* ========================================================
             STAGE 2: ULTRA-CLEAN 5-TAB INTRO + BOTTOM SPOTLIGHT
          ======================================================== */
          <View style={styles.tourColumn}>
            {/* Top Skip Pill */}
            <View style={styles.topSkipRow}>
              <Pressable
                onPress={handleFinish}
                hitSlop={14}
                style={({ pressed }) => [styles.topSkipBtn, pressed && { opacity: 0.65 }]}
              >
                <Text style={styles.topSkipText}>{copy.skipBtn}</Text>
              </Pressable>
            </View>

            {/* Minimalist Center Card */}
            <Animated.View style={[styles.centerWrap, { opacity: fadeAnim }]}>
              <View style={[styles.card, { borderColor: accent + '50' }]}>
                {/* Progress Dots */}
                <View style={styles.dotsRow}>
                  {steps.map((_, idx) => (
                    <View
                      key={idx}
                      style={[
                        styles.dot,
                        {
                          width: idx === safeIndex ? 22 : 7,
                          backgroundColor: idx <= safeIndex ? accent : 'rgba(255,255,255,0.16)',
                        },
                      ]}
                    />
                  ))}
                </View>

                {/* Header Row: Icon on Left + Title & Subtitle Symmetrically Split on Right */}
                <View style={styles.stepHeaderRow}>
                  <View style={[styles.stepIconBox, { backgroundColor: accent + '1C', borderColor: accent + '42' }]}>
                    <Ionicons name={step.icon} size={25} color={accent} />
                  </View>
                  <View style={styles.stepTitleCol}>
                    <Text style={styles.stepTitleLeft} numberOfLines={1}>
                      {step.title}
                    </Text>
                    <Text style={[styles.stepSubtitleLeft, { color: accent }]} numberOfLines={1}>
                      {step.subtitle}
                    </Text>
                  </View>
                </View>

                <Text style={styles.descText}>{step.desc}</Text>

                {/* Hint pointing out the (?) Help Button */}
                <View style={styles.helpTipBox}>
                  <View style={[styles.helpMiniIcon, { borderColor: accent + '60', backgroundColor: accent + '1A' }]}>
                    <Ionicons name="help" size={12} color={accent} />
                  </View>
                  <Text style={styles.helpTipText}>{copy.helpTip}</Text>
                </View>

                {/* Navigation Footer */}
                <View style={styles.footerRow}>
                  <Pressable
                    onPress={handlePrev}
                    hitSlop={8}
                    style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
                  >
                    <Ionicons
                      name={safeIndex === 0 ? 'globe-outline' : 'chevron-back'}
                      size={16}
                      color="#cbd5e1"
                    />
                    <Text style={styles.backBtnText}>
                      {safeIndex === 0 ? copy.langPill : copy.backBtn}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={handleNext}
                    hitSlop={8}
                    style={({ pressed }) => [
                      styles.nextBtn,
                      { backgroundColor: accent, opacity: pressed ? 0.9 : 1 },
                    ]}
                  >
                    <Text style={styles.nextBtnText}>
                      {safeIndex === steps.length - 1 ? copy.doneBtn : copy.nextBtn}
                    </Text>
                    <Ionicons
                      name={safeIndex === steps.length - 1 ? 'checkmark-circle' : 'arrow-forward'}
                      size={17}
                      color="#ffffff"
                    />
                  </Pressable>
                </View>
              </View>
            </Animated.View>

            {/* Bottom 5-Tab Bar Spotlight */}
            <View style={[styles.dockWrap, { paddingBottom: bottomPad }]}>
              <View style={styles.dockRow}>
                {copy.tabsBar.map((tItem, idx) => {
                  const isActive = step.col === idx;
                  return (
                    <Pressable
                      key={tItem.key}
                      onPress={() => goToStep(idx)}
                      hitSlop={8}
                      style={styles.dockCol}
                    >
                      <View style={styles.arrowSlot} pointerEvents="none">
                        {isActive && (
                          <Animated.View style={{ transform: [{ translateY: arrowAnim }] }}>
                            <Ionicons name="caret-down" size={22} color={accent} />
                          </Animated.View>
                        )}
                      </View>

                      <View
                        style={[
                          styles.dockIcon,
                          tItem.isCenter && styles.dockIconCenter,
                          isActive
                            ? {
                                backgroundColor: accent,
                                borderColor: '#ffffff',
                                borderWidth: 2,
                                shadowColor: accent,
                                shadowOpacity: 0.65,
                                shadowRadius: 12,
                                elevation: 10,
                              }
                            : {
                                backgroundColor: 'rgba(255,255,255,0.04)',
                                borderColor: 'rgba(255,255,255,0.08)',
                                borderWidth: 1,
                                opacity: 0.3,
                              },
                        ]}
                      >
                        <Ionicons
                          name={isActive ? tItem.activeIcon : tItem.icon}
                          size={21}
                          color={isActive ? '#ffffff' : '#94a3b8'}
                        />
                      </View>

                      <Text
                        numberOfLines={1}
                        style={[
                          styles.dockLabel,
                          {
                            color: isActive ? '#ffffff' : '#64748b',
                            fontWeight: isActive ? '900' : '600',
                            opacity: isActive ? 1 : 0.4,
                          },
                        ]}
                      >
                        {tItem.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(4, 7, 15, 0.91)',
  },
  tourColumn: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topSkipRow: {
    paddingHorizontal: 20,
    alignItems: 'flex-end',
  },
  topSkipBtn: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  topSkipText: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '800',
  },
  centerWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#0f1626',
    borderRadius: 24,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.12)',
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.65,
    shadowRadius: 22,
    elevation: 18,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 18,
  },
  dot: {
    height: 5,
    borderRadius: 2.5,
  },
  heroCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  stepHeaderRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 16,
  },
  stepIconBox: {
    width: 50,
    height: 50,
    borderRadius: 15,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTitleCol: {
    flex: 1,
    height: 50,
    justifyContent: 'center',
    gap: 3,
  },
  stepTitleLeft: {
    fontSize: 20,
    fontWeight: '900',
    color: '#f8fafc',
    textAlign: 'left',
    lineHeight: 24,
  },
  stepSubtitleLeft: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.9,
    textAlign: 'left',
    lineHeight: 15,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 6,
  },
  titleText: {
    fontSize: 22,
    fontWeight: '900',
    color: '#f8fafc',
    textAlign: 'center',
    marginBottom: 8,
  },
  subText: {
    fontSize: 13.5,
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 18,
  },
  descText: {
    width: '100%',
    fontSize: 14,
    lineHeight: 21,
    color: '#cbd5e1',
    textAlign: 'left',
    marginBottom: 16,
  },
  helpTipBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 18,
    width: '100%',
  },
  helpMiniIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpTipText: {
    flex: 1,
    fontSize: 11.5,
    lineHeight: 16,
    color: '#94a3b8',
  },
  langList: {
    width: '100%',
    gap: 10,
    marginBottom: 20,
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  langRowTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#f8fafc',
  },
  langRowSub: {
    fontSize: 11.5,
    color: '#94a3b8',
  },
  radioDot: {
    width: 21,
    height: 21,
    borderRadius: 10.5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    width: '100%',
    minHeight: 48,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '900',
  },
  skipLinkText: {
    color: '#64748b',
    fontSize: 12.5,
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  backBtn: {
    flex: 1,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.05)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  backBtnText: {
    color: '#e2e8f0',
    fontSize: 13.5,
    fontWeight: '900',
  },
  nextBtn: {
    flex: 1,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  nextBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '900',
  },
  dockWrap: {
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  dockRow: {
    flexDirection: 'row',
    width: '100%',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
  },
  dockCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  arrowSlot: {
    height: 22,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  dockIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dockIconCenter: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  dockLabel: {
    fontSize: 10,
    marginTop: 4,
  },
});
