import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TurboModuleRegistry,
  View,
} from 'react-native';

const IS_ANDROID_EDGE_TO_EDGE =
  Platform.OS === 'android' &&
  Boolean(TurboModuleRegistry?.get?.('DeviceInfo')?.getConstants?.()?.isEdgeToEdge);
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../hooks/useTheme';
import { useLanguage } from '../hooks/useLanguage';

// Global live registry mapping targetId -> mounted native View instance
const TARGET_REGISTRY = new Map();

export function TourSpot({ id, style, children }) {
  const nodeRef = useRef(null);

  useEffect(() => {
    if (id && nodeRef.current) {
      TARGET_REGISTRY.set(id, nodeRef.current);
    }
    return () => {
      if (id && TARGET_REGISTRY.get(id) === nodeRef.current) {
        TARGET_REGISTRY.delete(id);
      }
    };
  });

  return (
    <View
      ref={(el) => {
        nodeRef.current = el;
        if (id && el) {
          TARGET_REGISTRY.set(id, el);
        }
      }}
      collapsable={false}
      style={style}
    >
      {children}
    </View>
  );
}

export function HelpIconButton({ onPress, variant = 'default', style }) {
  const { colors } = useTheme();
  const isDark = colors.isDark;

  if (variant === 'glass') {
    return (
      <Pressable
        onPress={onPress}
        hitSlop={8}
        accessibilityLabel="Ajuda"
        style={({ pressed }) => [
          styles.helpBtnBase,
          {
            backgroundColor: 'rgba(0,0,0,0.38)',
            borderColor: 'rgba(255,255,255,0.24)',
            opacity: pressed ? 0.72 : 1,
          },
          style,
        ]}
      >
        <Ionicons name="help" size={17} color="#ffffff" />
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityLabel="Ajuda"
      style={({ pressed }) => [
        styles.helpBtnBase,
        {
          backgroundColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.05)',
          borderColor: colors.primary + '48',
          opacity: pressed ? 0.72 : 1,
        },
        style,
      ]}
    >
      <Ionicons name="help" size={17} color={colors.primary} />
    </Pressable>
  );
}

const TOUR_DATA = {
  pt: {
    next: 'Próximo',
    prev: 'Voltar',
    done: 'Concluir',
    home: [
      {
        targetId: 'home_add',
        icon: 'add-circle-outline',
        title: 'Novo Evento (+ Evento)',
        desc: 'Toque aqui para agendar rapidamente um show ou ensaio com data, horário, local e repertório.',
      },
      {
        targetId: 'home_summary',
        icon: 'stats-chart-outline',
        title: 'Resumo de Shows & Cachês',
        desc: 'Acompanhe o total de shows e ensaios do período. Toque no ícone de olho para abrir o gráfico mensal de faturamento.',
      },
      {
        targetId: 'home_year',
        icon: 'time-outline',
        title: 'Histórico Geral do Ano',
        desc: 'Toque no círculo do Ano para alternar entre anos e consultar todo o histórico anual de shows, ensaios, cachês e eventos passados.',
      },
      {
        targetId: 'home_list',
        icon: 'calendar-outline',
        title: 'Próximos Compromissos',
        desc: 'Seus próximos eventos organizados por mês, com botão ao lado para gerar arte da agenda para redes sociais.',
      },
      {
        targetId: 'home_history',
        icon: 'archive-outline',
        title: 'Eventos Anteriores do Ano',
        desc: 'Todos os shows e ensaios já realizados no ano selecionado ficam guardados aqui por mês — toque no mês para expandir e revisar.',
      },
    ],
    profile: [
      {
        targetId: 'prof_edit',
        icon: 'pencil',
        title: 'Editar Seu Perfil',
        desc: 'Atualize sua foto, biografia, cidade/país, redes sociais, instrumentos e influências musicais.',
      },
      {
        targetId: 'prof_public',
        icon: 'globe-outline',
        title: 'Sua Página Pública Web',
        desc: 'Visualize e compartilhe o link público do seu perfil musical na internet (bandlink.pro).',
      },
      {
        targetId: 'prof_identity',
        icon: 'person-outline',
        title: 'Cartão do Músico',
        desc: 'Sua apresentação na Rede BandLink. Toque na foto para trocar seu avatar a qualquer momento.',
      },
      {
        targetId: 'prof_tabs',
        icon: 'layers-outline',
        title: 'Seções do Perfil',
        desc: 'Navegue entre Bio, Habilidades, Equipamentos (marque "Negociável" para anunciar nos Classificados), Projetos e Agenda.',
      },
    ],
    projects: [
      {
        targetId: 'proj_create',
        icon: 'add-circle-outline',
        title: 'Criar Nova Banda',
        desc: 'Crie o espaço de uma banda, grupo ou ministério para separar repertório, shows, integrantes e caixa.',
      },
      {
        targetId: 'proj_status',
        icon: 'cloud-done-outline',
        title: 'Modo Offline ou Nuvem',
        desc: 'Indica se seus projetos estão locais ou sincronizados na nuvem com os demais integrantes.',
      },
      {
        targetId: 'proj_list',
        icon: 'people-outline',
        title: 'Suas Bandas & Convites',
        desc: 'Toque em qualquer banda para abrir setlists, repertório e cachês — ou aceite convites recebidos no topo.',
      },
    ],
    network: [
      {
        targetId: 'net_search',
        icon: 'search-outline',
        title: 'Busca & Filtro Regional',
        desc: 'Pesquise músicos, instrumentos ou bandas e filtre por cidade, estado ou país.',
      },
      {
        targetId: 'net_tabs',
        icon: 'compass-outline',
        title: 'Abas da Comunidade',
        desc: 'Alterne entre Músicos, Mural de Vagas (freelas e audições), Bandas e Classificados de Equipamentos.',
      },
      {
        targetId: 'net_feed',
        icon: 'globe-outline',
        title: 'Explorar & Conectar',
        desc: 'Toque em qualquer card para ver o perfil completo, candidatar-se a uma vaga ou publicar um anúncio.',
      },
    ],
    songbook: [
      {
        targetId: 'sb_add',
        icon: 'add',
        title: 'Cadastrar Nova Música (+)',
        desc: 'Adicione uma nova música ao seu catálogo com letra, cifra, tablatura, BPM e anotações.',
      },
      {
        targetId: 'sb_import',
        icon: 'download-outline',
        title: 'Importar Música',
        desc: 'Toque neste ícone circular para importar músicas de outro celular ou do PC via QR Code, PIN ou arquivo JSON.',
      },
      {
        targetId: 'sb_cloud',
        icon: 'cloud-upload-outline',
        title: 'Levar Músicas para a Nuvem',
        desc: 'Toque no ícone de nuvem no topo para conectar sua conta e sincronizar seu Songbook na nuvem.',
      },
      {
        targetId: 'sb_search',
        icon: 'pricetags-outline',
        title: 'Busca & Filtro por Estilo',
        desc: 'Pesquise por música/artista ou toque no ícone de etiqueta ao lado para filtrar por gênero musical.',
      },
      {
        targetId: 'sb_sort',
        icon: 'star',
        title: 'Favoritos no Topo & Ordem A-Z',
        desc: 'Suas músicas ficam separadas por Letra (A-Z). Toque na estrela (★) de qualquer música para fixá-la na categoria Favoritos no topo.',
      },
      {
        targetId: 'sb_cards_area',
        icon: 'ellipse',
        title: 'Pontinhos Coloridos do Card',
        desc: 'Os 3 pontinhos na lateral direita de cada música mostram o que já está preenchido: Azul = Letra, Verde = Cifra e Roxo = Tablatura.',
      },
    ],
    options: [
      {
        targetId: 'opt_theme',
        icon: 'color-palette-outline',
        title: 'Tema & Cores',
        desc: 'Personalize o aplicativo alternando entre Modo Escuro/Claro e escolhendo suas cores favoritas.',
      },
      {
        targetId: 'opt_lang',
        icon: 'language-outline',
        title: 'Idioma do Aplicativo',
        desc: 'Troque o idioma entre Português, Inglês e Espanhol a qualquer momento.',
      },
      {
        targetId: 'opt_pc_backup',
        icon: 'qr-code-outline',
        title: 'Web Editor no PC & Backup',
        desc: 'Pareie por QR Code com bandlink.pro para editar cifras no computador e salve backups completos em JSON.',
      },
    ],
    bandDetail: [
      {
        targetId: 'band_actions',
        icon: 'ellipsis-vertical',
        title: 'Links & Opções da Banda',
        desc: 'Acesse as redes sociais da banda ou abra o menu (⋮) para editar dados, ver a página pública ou publicar na nuvem.',
      },
      {
        targetId: 'band_info',
        icon: 'shield-checkmark-outline',
        title: 'Status & Estilo da Banda',
        desc: 'Mostra se o projeto está sincronizado Online com os membros ou salvo apenas Offline neste aparelho.',
      },
      {
        targetId: 'band_tabs',
        icon: 'apps-outline',
        title: 'Ferramentas da Banda',
        desc: 'Navegue entre Lembretes, Repertório da Banda, Agenda/Setlists de Shows, Integrantes, Estatísticas e Financeiro/Cachês.',
      },
    ],
    songEditor: [
      {
        targetId: 'song_save',
        icon: 'save-outline',
        title: 'Salvar Alterações',
        desc: 'Toque no disquete verde para gravar todas as edições feitas na letra, cifra ou detalhes da música.',
      },
      {
        targetId: 'song_share',
        icon: 'share-social-outline',
        title: 'Compartilhar Música',
        desc: 'Envie esta cifra instantaneamente para outro músico via QR Code, arquivo JSON ou texto.',
      },
      {
        targetId: 'song_stage',
        icon: 'mic-outline',
        title: 'Modo Palco (Ao Vivo)',
        desc: 'Abre a música em tela cheia de alto contraste com rolagem automática (autoscroll) ajustável para o palco.',
      },
      {
        targetId: 'song_meta',
        icon: 'create-outline',
        title: 'Título & Artista',
        desc: 'Edite rapidamente o nome da música e banda/artista original no topo, com resumo das tags e duração.',
      },
      {
        targetId: 'song_main_tabs',
        icon: 'swap-horizontal-outline',
        title: 'Abas: Detalhes & Editor',
        desc: 'Toque ou deslize para o lado para alternar entre os Detalhes da Música (estilo, duração, autoscroll, links) e o Editor.',
      },
      {
        targetId: 'song_tabs',
        icon: 'musical-notes-outline',
        title: 'Cifra, Letra & Tablatura',
        desc: 'Alterne entre a cifra com acordes destacados automaticamente, apenas a letra limpa ou tablatura.',
      },
    ],
    setlistEditor: [
      {
        targetId: 'set_save',
        icon: 'save-outline',
        title: 'Salvar & Duplicar',
        desc: 'Salve as alterações do evento no disquete verde ou duplique este roteiro inteiro para um novo show.',
      },
      {
        targetId: 'set_share_doc',
        icon: 'document-text-outline',
        title: 'Compartilhar & Word (.doc)',
        desc: 'Envie o setlist por QR Code para a banda ou gere um documento em 2 colunas pronto para imprimir no palco.',
      },
      {
        targetId: 'set_stage',
        icon: 'mic-outline',
        title: 'Iniciar Modo Palco',
        desc: 'Abre o show completo em tela cheia para passar música por música com rolagem automática.',
      },
      {
        targetId: 'set_header',
        icon: 'calendar-outline',
        title: 'Resumo do Evento',
        desc: 'Mostra o nome, tipo, banda vinculada, duração estimada, data, horário e local do evento.',
      },
      {
        targetId: 'set_tabs',
        icon: 'swap-horizontal-outline',
        title: 'Abas: Dados & Editar Setlist',
        desc: 'Toque ou deslize para o lado para alternar entre os Dados do Evento e a aba Editar Setlist.',
      },
    ],
    setlistPlaylist: [
      {
        targetId: 'set_btn_song',
        icon: 'musical-notes-outline',
        title: 'Adicionar Músicas (+ Música)',
        desc: 'Selecione uma ou várias músicas do seu catálogo para incluir na playlist deste evento.',
      },
      {
        targetId: 'set_btn_pause',
        icon: 'pause-circle-outline',
        title: 'Intervalo Cronometrado (+ Pausa)',
        desc: 'Insira uma pausa com cronômetro regressivo no meio do show (ex.: 10 min de intervalo).',
      },
      {
        targetId: 'set_btn_note',
        icon: 'document-text-outline',
        title: 'Aviso de Palco (+ Anotação)',
        desc: 'Adicione lembretes, falas com o público ou trocas de instrumento entre as músicas.',
      },
      {
        targetId: 'set_playlist_area',
        icon: 'reorder-three-outline',
        title: 'Reordenar & Editar Playlist',
        desc: 'Segure e arraste pelo ícone (☰) para mudar a ordem das músicas, ou toque em qualquer música para abrir sua cifra/letra.',
      },
    ],
  },

  en: {
    next: 'Next',
    prev: 'Back',
    done: 'Done',
    home: [
      {
        targetId: 'home_add',
        icon: 'add-circle-outline',
        title: 'New Event (+ Event)',
        desc: 'Tap here to quickly schedule a gig or rehearsal with date, time, venue, and setlist.',
      },
      {
        targetId: 'home_summary',
        icon: 'stats-chart-outline',
        title: 'Gigs & Earnings Summary',
        desc: 'Track your total gigs and rehearsals. Tap the eye icon to reveal your monthly revenue chart.',
      },
      {
        targetId: 'home_year',
        icon: 'time-outline',
        title: 'Yearly General History',
        desc: 'Tap the Year circle to switch years and review your complete annual history of gigs, rehearsals, earnings, and past events.',
      },
      {
        targetId: 'home_list',
        icon: 'calendar-outline',
        title: 'Upcoming Schedule',
        desc: 'Your upcoming events grouped by month, with 1-tap tour poster generation for social media.',
      },
      {
        targetId: 'home_history',
        icon: 'archive-outline',
        title: 'Past Events History',
        desc: 'All completed gigs and rehearsals for the selected year are archived here month by month — tap any month to expand.',
      },
    ],
    profile: [
      {
        targetId: 'prof_edit',
        icon: 'pencil',
        title: 'Edit Your Profile',
        desc: 'Update your photo, bio, city/country, social links, instruments, and musical influences.',
      },
      {
        targetId: 'prof_public',
        icon: 'globe-outline',
        title: 'Public Web Profile',
        desc: 'Preview and share your public musician profile link on bandlink.pro.',
      },
      {
        targetId: 'prof_identity',
        icon: 'person-outline',
        title: 'Musician Card',
        desc: 'Your identity on BandLink Network. Tap your avatar anytime to update your photo.',
      },
      {
        targetId: 'prof_tabs',
        icon: 'layers-outline',
        title: 'Profile Sections',
        desc: 'Switch between Bio, Skills, Gear (mark items "Negotiable" to list in Classifieds), Projects, and Schedule.',
      },
    ],
    projects: [
      {
        targetId: 'proj_create',
        icon: 'add-circle-outline',
        title: 'Create New Band',
        desc: 'Create a workspace for your band or worship team to organize songs, gigs, members, and payouts.',
      },
      {
        targetId: 'proj_status',
        icon: 'cloud-done-outline',
        title: 'Offline or Cloud Status',
        desc: 'Shows whether your projects are stored locally or cloud-synced with your bandmates.',
      },
      {
        targetId: 'proj_list',
        icon: 'people-outline',
        title: 'Your Bands & Invites',
        desc: 'Tap any band to manage setlists, repertoire, and payouts — or accept pending band invites at the top.',
      },
    ],
    network: [
      {
        targetId: 'net_search',
        icon: 'search-outline',
        title: 'Search & Location Filter',
        desc: 'Search musicians, instruments, or bands and filter by city, state, or country.',
      },
      {
        targetId: 'net_tabs',
        icon: 'compass-outline',
        title: 'Community Tabs',
        desc: 'Switch between Musicians, Auditions Board (open band spots & subs), Bands, and Gear Classifieds.',
      },
      {
        targetId: 'net_feed',
        icon: 'globe-outline',
        title: 'Explore & Connect',
        desc: 'Tap any card to view full profiles, apply to band auditions, or post your own listing.',
      },
    ],
    songbook: [
      {
        targetId: 'sb_add',
        icon: 'add',
        title: 'Add New Song (+)',
        desc: 'Create a new song in your catalog with lyrics, chord chart, tablature, BPM, and notes.',
      },
      {
        targetId: 'sb_import',
        icon: 'download-outline',
        title: 'Import Song',
        desc: 'Tap this circular icon to import songs from another phone or PC via QR Code, 6-digit PIN, or JSON file.',
      },
      {
        targetId: 'sb_cloud',
        icon: 'cloud-upload-outline',
        title: 'Sync Songs to the Cloud',
        desc: 'Tap the cloud icon at the top to sign in and sync your Songbook library to the cloud.',
      },
      {
        targetId: 'sb_search',
        icon: 'pricetags-outline',
        title: 'Search & Genre Filter',
        desc: 'Search by title/artist or tap the tag icon next to search to filter by musical style.',
      },
      {
        targetId: 'sb_sort',
        icon: 'star',
        title: 'Favorites on Top & A-Z Groups',
        desc: 'Songs are organized with A-Z letter dividers. Tap the star (★) on any song to pin it to the Favorites section at the top.',
      },
      {
        targetId: 'sb_cards_area',
        icon: 'ellipse',
        title: 'Colored Content Dots',
        desc: 'The 3 colored dots on the right side of each card show what is filled in: Blue = Lyrics, Green = Chords, and Purple = Tablature.',
      },
    ],
    options: [
      {
        targetId: 'opt_theme',
        icon: 'color-palette-outline',
        title: 'Theme & Colors',
        desc: 'Customize the app by switching Dark/Light mode and picking your accent colors.',
      },
      {
        targetId: 'opt_lang',
        icon: 'language-outline',
        title: 'App Language',
        desc: 'Switch between English, Portuguese, and Spanish at any time.',
      },
      {
        targetId: 'opt_pc_backup',
        icon: 'qr-code-outline',
        title: 'PC Web Editor & Backup',
        desc: 'Pair via QR Code with bandlink.pro to edit chords on PC and export full JSON backups.',
      },
    ],
    bandDetail: [
      {
        targetId: 'band_actions',
        icon: 'ellipsis-vertical',
        title: 'Social Links & Band Menu',
        desc: 'Open band social links or tap (⋮) to edit band details, view the public web page, or publish to cloud.',
      },
      {
        targetId: 'band_info',
        icon: 'shield-checkmark-outline',
        title: 'Sync Status & Genre Tags',
        desc: 'Shows whether this band is synced Online with members or saved Offline on this device.',
      },
      {
        targetId: 'band_tabs',
        icon: 'apps-outline',
        title: 'Band Workspace Tabs',
        desc: 'Navigate Reminders, Band Repertoire, Gig Schedule/Setlists, Members, Stats, and Finances/Payout Splits.',
      },
    ],
    songEditor: [
      {
        targetId: 'song_save',
        icon: 'save-outline',
        title: 'Save Changes',
        desc: 'Tap the green disk to save all changes to lyrics, chords, and song metadata.',
      },
      {
        targetId: 'song_share',
        icon: 'share-social-outline',
        title: 'Share Song',
        desc: 'Send this chord chart to bandmates via QR Code, JSON file, or formatted text.',
      },
      {
        targetId: 'song_stage',
        icon: 'mic-outline',
        title: 'Live Stage Mode',
        desc: 'Launch full-screen high-contrast view with hands-free autoscroll and zoom controls for live performance.',
      },
      {
        targetId: 'song_meta',
        icon: 'create-outline',
        title: 'Title & Artist',
        desc: 'Quickly edit the song title and original artist at the top, with genre tags and duration preview.',
      },
      {
        targetId: 'song_main_tabs',
        icon: 'swap-horizontal-outline',
        title: 'Details & Editor Tabs',
        desc: 'Tap or swipe sideways to switch between Song Details (genre, duration, autoscroll, links) and the Editor.',
      },
      {
        targetId: 'song_tabs',
        icon: 'musical-notes-outline',
        title: 'Chords, Lyrics & Tabs',
        desc: 'Switch between auto-highlighted chords, clean lyrics view, or guitar/bass tablature.',
      },
    ],
    setlistEditor: [
      {
        targetId: 'set_save',
        icon: 'save-outline',
        title: 'Save & Duplicate',
        desc: 'Save event changes with the green disk or duplicate this entire setlist for another gig.',
      },
      {
        targetId: 'set_share_doc',
        icon: 'document-text-outline',
        title: 'Share & Word (.doc) Print',
        desc: 'Beam via QR Code or export a clean 2-column Word document ready to print for the stage floor.',
      },
      {
        targetId: 'set_stage',
        icon: 'mic-outline',
        title: 'Launch Stage Mode',
        desc: 'Start the live show stepping song-by-song in full screen with autoscroll.',
      },
      {
        targetId: 'set_header',
        icon: 'calendar-outline',
        title: 'Event Summary',
        desc: 'Displays event title, type, linked band, estimated total duration, date, time, and venue.',
      },
      {
        targetId: 'set_tabs',
        icon: 'swap-horizontal-outline',
        title: 'Event Details & Edit Setlist Tabs',
        desc: 'Tap or swipe sideways to switch between Event Details and the Edit Setlist tab.',
      },
    ],
    setlistPlaylist: [
      {
        targetId: 'set_btn_song',
        icon: 'musical-notes-outline',
        title: 'Add Songs (+ Song)',
        desc: 'Pick one or multiple songs from your library to add to this event setlist.',
      },
      {
        targetId: 'set_btn_pause',
        icon: 'pause-circle-outline',
        title: 'Timed Break (+ Pause)',
        desc: 'Insert a break with a live countdown timer during the gig (e.g. 10 min intermission).',
      },
      {
        targetId: 'set_btn_note',
        icon: 'document-text-outline',
        title: 'Stage Cue (+ Note)',
        desc: 'Insert stage reminders, crowd talk cues, or tuning/gear changes between songs.',
      },
      {
        targetId: 'set_playlist_area',
        icon: 'reorder-three-outline',
        title: 'Reorder & Edit Setlist',
        desc: 'Hold and drag by (☰) to reorder songs, or tap any song to open and edit its chord chart or lyrics.',
      },
    ],
  },

  es: {
    next: 'Siguiente',
    prev: 'Atrás',
    done: 'Listo',
    home: [
      {
        targetId: 'home_add',
        icon: 'add-circle-outline',
        title: 'Nuevo Evento (+ Evento)',
        desc: 'Toca aquí para agendar un concierto o ensayo con fecha, hora, lugar y repertorio.',
      },
      {
        targetId: 'home_summary',
        icon: 'stats-chart-outline',
        title: 'Resumen de Shows y Cachés',
        desc: 'Consulta el total de shows y ensayos. Toca el ícono del ojo para ver el gráfico mensual de ingresos.',
      },
      {
        targetId: 'home_year',
        icon: 'time-outline',
        title: 'Historial General del Año',
        desc: 'Toca el círculo del Año para cambiar de período y consultar todo el historial anual de conciertos, ensayos, ingresos y eventos pasados.',
      },
      {
        targetId: 'home_list',
        icon: 'calendar-outline',
        title: 'Próximos Eventos',
        desc: 'Tus fechas organizadas por mes, con opción de generar un cartel para redes sociales.',
      },
      {
        targetId: 'home_history',
        icon: 'archive-outline',
        title: 'Eventos Anteriores del Año',
        desc: 'Todos los shows y ensayos realizados en el año quedan archivados aquí por mes — toca cualquier mes para desplegar.',
      },
    ],
    profile: [
      {
        targetId: 'prof_edit',
        icon: 'pencil',
        title: 'Editar Perfil',
        desc: 'Actualiza tu foto, biografía, ciudad/país, redes sociales, instrumentos e influencias.',
      },
      {
        targetId: 'prof_public',
        icon: 'globe-outline',
        title: 'Página Pública Web',
        desc: 'Mira y comparte el enlace público de tu perfil musical en bandlink.pro.',
      },
      {
        targetId: 'prof_identity',
        icon: 'person-outline',
        title: 'Tarjeta del Músico',
        desc: 'Tu identidad en la Red BandLink. Toca tu foto cuando quieras cambiarla.',
      },
      {
        targetId: 'prof_tabs',
        icon: 'layers-outline',
        title: 'Secciones del Perfil',
        desc: 'Navega entre Bio, Habilidades, Equipos (marca "Negociable" para Clasificados), Proyectos y Agenda.',
      },
    ],
    projects: [
      {
        targetId: 'proj_create',
        icon: 'add-circle-outline',
        title: 'Crear Nueva Banda',
        desc: 'Crea el espacio de tu banda o grupo para organizar repertorio, shows, miembros y finanzas.',
      },
      {
        targetId: 'proj_status',
        icon: 'cloud-done-outline',
        title: 'Estado Offline o Nube',
        desc: 'Muestra si tus proyectos están locales o sincronizados en la nube con los integrantes.',
      },
      {
        targetId: 'proj_list',
        icon: 'people-outline',
        title: 'Tus Bandas e Invitaciones',
        desc: 'Toca una banda para abrir setlists y cachés, o acepta invitaciones pendientes arriba.',
      },
    ],
    network: [
      {
        targetId: 'net_search',
        icon: 'search-outline',
        title: 'Búsqueda y Ubicación',
        desc: 'Busca músicos, instrumentos o bandas y filtra por ciudad, estado o país.',
      },
      {
        targetId: 'net_tabs',
        icon: 'compass-outline',
        title: 'Pestañas de la Red',
        desc: 'Alterna entre Músicos, Mural de Vacantes, Bandas y Clasificados de Equipos.',
      },
      {
        targetId: 'net_feed',
        icon: 'globe-outline',
        title: 'Explorar y Conectar',
        desc: 'Toca cualquier tarjeta para ver perfiles, postularte a vacantes o publicar anuncios.',
      },
    ],
    songbook: [
      {
        targetId: 'sb_add',
        icon: 'add',
        title: 'Nueva Canción (+)',
        desc: 'Añade una canción con letra, acordes, tablatura, BPM y notas.',
      },
      {
        targetId: 'sb_import',
        icon: 'download-outline',
        title: 'Importar Canción',
        desc: 'Toca este ícono circular para importar canciones desde otro móvil o PC por código QR, PIN o archivo JSON.',
      },
      {
        targetId: 'sb_cloud',
        icon: 'cloud-upload-outline',
        title: 'Llevar Canciones a la Nube',
        desc: 'Toca el ícono de nube arriba para iniciar sesión y sincronizar tu Songbook en la nube.',
      },
      {
        targetId: 'sb_search',
        icon: 'pricetags-outline',
        title: 'Búsqueda y Filtro de Estilo',
        desc: 'Busca rápido o toca el ícono de etiqueta para filtrar por género musical.',
      },
      {
        targetId: 'sb_sort',
        icon: 'star',
        title: 'Favoritos Arriba y Orden A-Z',
        desc: 'Tus canciones se organizan por Letra (A-Z). Toca la estrella (★) para fijar cualquier canción en Favoritos arriba.',
      },
      {
        targetId: 'sb_cards_area',
        icon: 'ellipse',
        title: 'Puntos de Colores en la Tarjeta',
        desc: 'Los 3 puntos a la derecha de cada canción indican su contenido: Azul = Letra, Verde = Acordes y Morado = Tablatura.',
      },
    ],
    options: [
      {
        targetId: 'opt_theme',
        icon: 'color-palette-outline',
        title: 'Tema y Colores',
        desc: 'Personaliza la app cambiando entre Modo Oscuro/Claro y eligiendo tus colores.',
      },
      {
        targetId: 'opt_lang',
        icon: 'language-outline',
        title: 'Idioma de la App',
        desc: 'Cambia entre Español, Portugués e Inglés en cualquier momento.',
      },
      {
        targetId: 'opt_pc_backup',
        icon: 'qr-code-outline',
        title: 'Web Editor en PC y Backup',
        desc: 'Conecta por QR con bandlink.pro para editar en PC y guarda copias en JSON.',
      },
    ],
    bandDetail: [
      {
        targetId: 'band_actions',
        icon: 'ellipsis-vertical',
        title: 'Redes y Opciones de Banda',
        desc: 'Abre las redes sociales o toca (⋮) para editar datos, ver la página pública o subir a la nube.',
      },
      {
        targetId: 'band_info',
        icon: 'shield-checkmark-outline',
        title: 'Estado y Géneros',
        desc: 'Indica si la banda está sincronizada Online o guardada Offline en este dispositivo.',
      },
      {
        targetId: 'band_tabs',
        icon: 'apps-outline',
        title: 'Herramientas de la Banda',
        desc: 'Accede a Recordatorios, Repertorio, Agenda/Setlists, Integrantes, Estadísticas y Finanzas/Cachés.',
      },
    ],
    songEditor: [
      {
        targetId: 'song_save',
        icon: 'save-outline',
        title: 'Guardar Cambios',
        desc: 'Toca el disco verde para guardar los cambios en letra, acordes y datos.',
      },
      {
        targetId: 'song_share',
        icon: 'share-social-outline',
        title: 'Compartir Canción',
        desc: 'Envía esta canción por código QR, archivo JSON o texto formateado.',
      },
      {
        targetId: 'song_stage',
        icon: 'mic-outline',
        title: 'Modo Escenario',
        desc: 'Pantalla completa de alto contraste con desplazamiento automático (autoscroll) para tocar en vivo.',
      },
      {
        targetId: 'song_meta',
        icon: 'create-outline',
        title: 'Título y Artista',
        desc: 'Edita rápido el nombre de la canción y artista original arriba, con vista previa de etiquetas y duración.',
      },
      {
        targetId: 'song_main_tabs',
        icon: 'swap-horizontal-outline',
        title: 'Pestañas: Detalles y Editor',
        desc: 'Toca o desliza hacia el lado para alternar entre Detalles de la Canción (estilo, duración, autoscroll, enlaces) y el Editor.',
      },
      {
        targetId: 'song_tabs',
        icon: 'musical-notes-outline',
        title: 'Acordes, Letra y Tab',
        desc: 'Alterna entre acordes resaltados, solo letra limpia o tablatura.',
      },
    ],
    setlistEditor: [
      {
        targetId: 'set_save',
        icon: 'save-outline',
        title: 'Guardar y Duplicar',
        desc: 'Guarda el evento en el disco verde o duplica este setlist para otro concierto.',
      },
      {
        targetId: 'set_share_doc',
        icon: 'document-text-outline',
        title: 'Compartir y Word (.doc)',
        desc: 'Comparte por QR o exporta un documento en 2 columnas listo para imprimir.',
      },
      {
        targetId: 'set_stage',
        icon: 'mic-outline',
        title: 'Iniciar Modo Escenario',
        desc: 'Inicia el show pasando canción por canción en pantalla completa con autoscroll.',
      },
      {
        targetId: 'set_header',
        icon: 'calendar-outline',
        title: 'Resumen del Evento',
        desc: 'Muestra nombre, tipo, banda vinculada, duración total, fecha, hora y lugar del evento.',
      },
      {
        targetId: 'set_tabs',
        icon: 'swap-horizontal-outline',
        title: 'Pestañas: Datos y Editar Setlist',
        desc: 'Toca o desliza hacia el lado para alternar entre los Datos del Evento y Editar Setlist.',
      },
    ],
    setlistPlaylist: [
      {
        targetId: 'set_btn_song',
        icon: 'musical-notes-outline',
        title: 'Añadir Canciones (+ Canción)',
        desc: 'Selecciona una o varias canciones de tu catálogo para incluirlas en el setlist.',
      },
      {
        targetId: 'set_btn_pause',
        icon: 'pause-circle-outline',
        title: 'Intervalo con Timer (+ Pausa)',
        desc: 'Inserta una pausa con cuenta regresiva durante el concierto (ej.: 10 min).',
      },
      {
        targetId: 'set_btn_note',
        icon: 'document-text-outline',
        title: 'Aviso de Escenario (+ Anotación)',
        desc: 'Añade recordatorios, avisos o cambios de instrumento entre canciones.',
      },
      {
        targetId: 'set_playlist_area',
        icon: 'reorder-three-outline',
        title: 'Reordenar y Editar Setlist',
        desc: 'Mantén y arrastra por (☰) para cambiar el orden, o toca una canción para abrir sus acordes o letra.',
      },
    ],
  },
};

export default function ContextualHelpModal({
  visible,
  topic,
  onClose,
}) {
  const { colors } = useTheme();
  const { language } = useLanguage();
  const isDark = colors.isDark;

  const hostProbeRef = useRef(null);
  const overlayRootRef = useRef(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [spotRect, setSpotRect] = useState(null);
  const [overlaySize, setOverlaySize] = useState(() => Dimensions.get('window'));

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const bubbleFade = useRef(new Animated.Value(0)).current;

  const langKey = TOUR_DATA[language] ? language : 'pt';
  const dict = TOUR_DATA[langKey];
  const rawSteps = (topic && dict[topic]) || [];

  // Filter steps whose target is currently mounted (fallback to all steps if none registered)
  const activeSteps = React.useMemo(() => {
    if (!visible || !rawSteps.length) return [];
    const mounted = rawSteps.filter((s) => TARGET_REGISTRY.has(s.targetId));
    return mounted.length > 0 ? mounted : rawSteps;
  }, [visible, topic, langKey]);

  const safeIdx = Math.min(Math.max(stepIdx, 0), Math.max(0, activeSteps.length - 1));
  const currentStep = activeSteps[safeIdx] || null;

  const measureCurrentTarget = useCallback(
    (step) => {
      if (!step) {
        setSpotRect(null);
        return;
      }
      const targetNode = TARGET_REGISTRY.get(step.targetId);
      if (!targetNode || typeof targetNode.measureInWindow !== 'function') {
        setSpotRect(null);
        return;
      }

      const resolveMeasurement = (hx, hy, hh, ow, oh) => {
        targetNode.measureInWindow((tx, ty, tw, th) => {
          if (!tw || !th || tw <= 0 || th <= 0) {
            setSpotRect(null);
            return;
          }
          const win = Dimensions.get('window');
          const containerW = ow > 0 ? ow : overlaySize.width || win.width;
          const containerH = oh > 0 ? oh : overlaySize.height || win.height;

          // Empirical host-to-modal top calibration:
          // - targetNode and hostProbeRef live in the SAME host window, so (tx - hx, ty - hy)
          //   cancels any RootView viewportOffset / inset subtraction identically in both Expo Go
          //   and standalone Edge-to-Edge Android AAB.
          // - If the host window starts below the status bar while this translucent Modal starts
          //   at physical Y=0, (oh - hh) equals that exact top bar delta (24..64dp).
          // - In standalone Edge-to-Edge Android AAB (and translucent Modals), oh === hh so delta is 0.
          const heightDiff = oh > 0 && hh > 0 ? oh - hh : 0;
          const hostToModalTopShift =
            Platform.OS === 'android' &&
            !IS_ANDROID_EDGE_TO_EDGE &&
            heightDiff >= 16 &&
            heightDiff <= 64
              ? heightDiff
              : 0;

          const relX = tx - hx;
          const relY = ty - hy + hostToModalTopShift;

          // Clamp tall sections (e.g. long lists) so cutout highlights the visible top card area cleanly
          const clampedH = Math.min(th, containerH * 0.32);
          // Flush fit (0 inner padding on sections/cards so interior is 100% uniform; 2px on small circular buttons)
          const isCompactIcon = tw <= 58 && clampedH <= 58;
          const pad = isCompactIcon ? 2 : 0;
          const left = Math.max(2, Math.round(relX - pad));
          const top = Math.max(2, Math.round(relY - pad));
          const right = Math.min(containerW - 2, Math.round(relX + tw + pad));
          const bottom = Math.min(containerH - 2, Math.round(relY + clampedH + pad));
          const width = Math.max(0, right - left);
          const height = Math.max(0, bottom - top);

          if (width <= 4 || height <= 4) {
            setSpotRect(null);
            return;
          }

          const isCircleShape = Math.abs(width - height) <= 8 && width <= 68;
          const radius = isCircleShape
            ? Math.round(Math.min(width, height) / 2)
            : Math.min(12, Math.floor(Math.min(width, height) / 2));

          setSpotRect({
            left,
            top,
            width,
            height,
            right: left + width,
            bottom: top + height,
            radius,
          });
        });
      };

      const measureOverlayThenTarget = (hx, hy, hh) => {
        if (overlayRootRef.current && typeof overlayRootRef.current.measureInWindow === 'function') {
          overlayRootRef.current.measureInWindow((_ox, _oy, ow, oh) => {
            resolveMeasurement(hx, hy, hh, ow || 0, oh || 0);
          });
        } else {
          resolveMeasurement(hx, hy, hh, 0, 0);
        }
      };

      if (hostProbeRef.current && typeof hostProbeRef.current.measureInWindow === 'function') {
        hostProbeRef.current.measureInWindow((hx, hy, _hw, hh) => {
          measureOverlayThenTarget(hx || 0, hy || 0, hh || 0);
        });
      } else {
        measureOverlayThenTarget(0, 0, 0);
      }
    },
    [overlaySize.width, overlaySize.height]
  );

  useEffect(() => {
    if (visible) {
      setStepIdx(0);
    } else {
      setSpotRect(null);
    }
  }, [visible, topic]);

  useEffect(() => {
    if (!visible || !currentStep) return;
    bubbleFade.setValue(0);

    let rafId = requestAnimationFrame(() => {
      measureCurrentTarget(currentStep);
    });
    const timer = setTimeout(() => {
      measureCurrentTarget(currentStep);
      Animated.timing(bubbleFade, {
        toValue: 1,
        duration: 170,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }, 55);
    const settleTimer = setTimeout(() => {
      measureCurrentTarget(currentStep);
    }, 160);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timer);
      clearTimeout(settleTimer);
    };
  }, [visible, safeIdx, currentStep, measureCurrentTarget]);

  useEffect(() => {
    if (!visible) return;
    pulseAnim.setValue(1);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.42,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [visible]);

  if (!visible || !topic || !currentStep) {
    return (
      <View
        ref={hostProbeRef}
        collapsable={false}
        pointerEvents="none"
        style={styles.hostOriginProbe}
      />
    );
  }

  const accent = colors.primary || '#0ea5e9';
  const screenW = overlaySize.width || Dimensions.get('window').width;
  const screenH = overlaySize.height || Dimensions.get('window').height;

  // Darker backdrop opacity hiding the background screen clearly
  const MASK_COLOR = 'rgba(0, 0, 0, 0.80)';
  const bubbleBg = isDark ? '#101726' : '#ffffff';
  const bubbleBorder = isDark ? accent + '70' : accent + '55';

  // Calculate Speech Bubble placement & directional beak arrow
  const bubbleWidth = Math.min(screenW - 28, 336);
  let bubbleLeft = (screenW - bubbleWidth) / 2;
  let placeBelow = true;
  let bubblePositionStyle = { top: screenH * 0.34 };
  let arrowLeft = bubbleWidth / 2 - 7;

  if (spotRect) {
    const targetCenterX = spotRect.left + spotRect.width / 2;
    bubbleLeft = Math.min(
      Math.max(14, targetCenterX - bubbleWidth / 2),
      screenW - bubbleWidth - 14
    );
    arrowLeft = Math.min(Math.max(20, targetCenterX - bubbleLeft - 7), bubbleWidth - 34);

    const spaceBelow = screenH - spotRect.bottom;
    const spaceAbove = spotRect.top;
    placeBelow = spaceBelow >= 200 || spaceBelow >= spaceAbove;

    if (placeBelow) {
      bubblePositionStyle = { top: Math.min(spotRect.bottom + 14, screenH - 200) };
    } else {
      bubblePositionStyle = { bottom: Math.max(screenH - spotRect.top + 14, 24) };
    }
  }

  const handleNext = () => {
    if (safeIdx + 1 < activeSteps.length) {
      setStepIdx(safeIdx + 1);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    if (safeIdx > 0) {
      setStepIdx(safeIdx - 1);
    }
  };

  return (
    <>
      <View
        ref={hostProbeRef}
        collapsable={false}
        pointerEvents="none"
        style={styles.hostOriginProbe}
      />
      <Modal
        visible={Boolean(visible && topic && currentStep)}
        transparent={true}
        statusBarTranslucent={true}
        animationType="fade"
        onRequestClose={onClose}
      >
        <View
          ref={overlayRootRef}
          collapsable={false}
          style={styles.modalRootFill}
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            if (width && height && (width !== overlaySize.width || height !== overlaySize.height)) {
              setOverlaySize({ width, height });
            }
            measureCurrentTarget(currentStep);
          }}
        >
      {/* ============================================================
          80% DARK SVG EVEN-ODD ROUNDED CUTOUT MASK
          100% uniform empty interior with zero Android elevation shadow artifact
      ============================================================ */}
      {spotRect ? (
        <>
          <Svg
            width={screenW}
            height={screenH}
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
          >
            <Path
              fill={MASK_COLOR}
              fillRule="evenodd"
              d={(() => {
                const x = spotRect.left;
                const y = spotRect.top;
                const w = spotRect.width;
                const h = spotRect.height;
                const r = Math.max(0, Math.min(spotRect.radius || 12, w / 2, h / 2));
                const outer = `M 0 0 H ${screenW} V ${screenH} H 0 Z`;
                const inner = [
                  `M ${x + r} ${y}`,
                  `H ${x + w - r}`,
                  `A ${r} ${r} 0 0 1 ${x + w} ${y + r}`,
                  `V ${y + h - r}`,
                  `A ${r} ${r} 0 0 1 ${x + w - r} ${y + h}`,
                  `H ${x + r}`,
                  `A ${r} ${r} 0 0 1 ${x} ${y + h - r}`,
                  `V ${y + r}`,
                  `A ${r} ${r} 0 0 1 ${x + r} ${y}`,
                  'Z',
                ].join(' ');
                return `${outer} ${inner}`;
              })()}
            />
          </Svg>

          {/* Invisible tap-outside hit regions to close tour */}
          <Pressable
            onPress={onClose}
            style={[styles.maskPiece, { top: 0, left: 0, right: 0, height: spotRect.top }]}
          />
          <Pressable
            onPress={onClose}
            style={[styles.maskPiece, { top: spotRect.bottom, left: 0, right: 0, bottom: 0 }]}
          />
          <Pressable
            onPress={onClose}
            style={[
              styles.maskPiece,
              { top: spotRect.top, left: 0, width: spotRect.left, height: spotRect.height },
            ]}
          />
          <Pressable
            onPress={onClose}
            style={[
              styles.maskPiece,
              { top: spotRect.top, left: spotRect.right, right: 0, height: spotRect.height },
            ]}
          />

          {/* Clean Pulsing Border Flush With Cutout (NO Android elevation/shadow box inside!) */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.spotlightRing,
              {
                left: spotRect.left,
                top: spotRect.top,
                width: spotRect.width,
                height: spotRect.height,
                borderRadius: spotRect.radius || 12,
                borderColor: accent,
                opacity: pulseAnim,
              },
            ]}
          />
        </>
      ) : (
        <Pressable
          onPress={onClose}
          style={[styles.maskPiece, { backgroundColor: MASK_COLOR, top: 0, bottom: 0, left: 0, right: 0 }]}
        />
      )}

      {/* ============================================================
          FLOATING SPEECH BUBBLE WITH POINTER ARROW & DISCREET (X)
      ============================================================ */}
      <Animated.View
        style={[
          styles.bubbleWrap,
          bubblePositionStyle,
          {
            left: bubbleLeft,
            width: bubbleWidth,
            opacity: bubbleFade,
          },
        ]}
      >
        {/* Upward Pointer Beak (when bubble sits below target) */}
        {spotRect && placeBelow && (
          <View
            pointerEvents="none"
            style={[
              styles.beakDiamond,
              styles.beakTop,
              {
                left: arrowLeft,
                backgroundColor: bubbleBg,
                borderTopColor: bubbleBorder,
                borderLeftColor: bubbleBorder,
              },
            ]}
          />
        )}

        {/* Speech Bubble Card */}
        <View
          style={[
            styles.bubbleCard,
            {
              backgroundColor: bubbleBg,
              borderColor: bubbleBorder,
            },
          ]}
        >
          {/* Top Row: Icon + Title + Step Counter + Discreet X Close Button */}
          <View style={styles.bubbleHeader}>
            <View style={[styles.toolIconBadge, { backgroundColor: accent + '1E' }]}>
              <Ionicons name={currentStep.icon || 'sparkles-outline'} size={17} color={accent} />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={[styles.bubbleTitle, { color: colors.text }]} numberOfLines={1}>
                {currentStep.title}
              </Text>
            </View>

            {/* Discreet X button in corner to stop tour anytime */}
            <Pressable
              onPress={onClose}
              hitSlop={14}
              accessibilityLabel="Fechar tour"
              style={({ pressed }) => [
                styles.discreetCloseBtn,
                {
                  backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
                  opacity: pressed ? 0.6 : 0.85,
                },
              ]}
            >
              <Ionicons name="close" size={15} color={colors.textMuted} />
            </Pressable>
          </View>

          {/* Colored Dots Visual Legend Pill (shown specifically on Songbook colored dots step) */}
          {currentStep.targetId === 'sb_cards_area' && (
            <View
              style={[
                styles.dotsLegendRow,
                {
                  backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.035)',
                  borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)',
                },
              ]}
            >
              <View style={styles.dotLegendItem}>
                <View style={[styles.legendDotCircle, { backgroundColor: '#3b82f6' }]} />
                <Text style={[styles.dotLegendLabel, { color: colors.text }]}>
                  {langKey === 'en' ? 'Lyrics' : 'Letra'}
                </Text>
              </View>
              <View style={styles.dotLegendItem}>
                <View style={[styles.legendDotCircle, { backgroundColor: '#10b981' }]} />
                <Text style={[styles.dotLegendLabel, { color: colors.text }]}>
                  {langKey === 'en' ? 'Chords' : langKey === 'es' ? 'Acordes' : 'Cifra'}
                </Text>
              </View>
              <View style={styles.dotLegendItem}>
                <View style={[styles.legendDotCircle, { backgroundColor: '#8b5cf6' }]} />
                <Text style={[styles.dotLegendLabel, { color: colors.text }]}>
                  {langKey === 'en' ? 'Tab' : 'Tablatura'}
                </Text>
              </View>
            </View>
          )}

          {/* Explanation Body */}
          <Text style={[styles.bubbleDesc, { color: isDark ? '#cbd5e1' : '#475569' }]}>
            {currentStep.desc}
          </Text>

          {/* Footer Controls: Progress Dots + Back / Next */}
          <View style={styles.bubbleFooter}>
            <View style={styles.miniDotsRow}>
              {activeSteps.map((_, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.miniDot,
                    {
                      width: idx === safeIdx ? 16 : 5,
                      backgroundColor:
                        idx === safeIdx
                          ? accent
                          : isDark
                          ? 'rgba(255,255,255,0.18)'
                          : 'rgba(0,0,0,0.15)',
                    },
                  ]}
                />
              ))}
            </View>

            <View style={styles.navBtnsRow}>
              {safeIdx > 0 && (
                <Pressable
                  onPress={handlePrev}
                  hitSlop={8}
                  style={({ pressed }) => [
                    styles.prevSmallBtn,
                    {
                      borderColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)',
                      opacity: pressed ? 0.7 : 1,
                    },
                  ]}
                >
                  <Ionicons name="chevron-back" size={15} color={colors.textMuted} />
                </Pressable>
              )}

              <Pressable
                onPress={handleNext}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.nextSmallBtn,
                  { backgroundColor: accent, opacity: pressed ? 0.88 : 1 },
                ]}
              >
                <Text style={styles.nextSmallBtnText}>
                  {safeIdx === activeSteps.length - 1 ? dict.done : dict.next}
                </Text>
                <Ionicons
                  name={safeIdx === activeSteps.length - 1 ? 'checkmark' : 'arrow-forward'}
                  size={14}
                  color="#ffffff"
                />
              </Pressable>
            </View>
          </View>
        </View>

        {/* Downward Pointer Beak (when bubble sits above target) */}
        {spotRect && !placeBelow && (
          <View
            pointerEvents="none"
            style={[
              styles.beakDiamond,
              styles.beakBottom,
              {
                left: arrowLeft,
                backgroundColor: bubbleBg,
                borderBottomColor: bubbleBorder,
                borderRightColor: bubbleBorder,
              },
            ]}
          />
        )}
      </Animated.View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  helpBtnBase: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hostOriginProbe: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: 1,
    opacity: 0,
  },
  modalRootFill: {
    flex: 1,
  },
  maskPiece: {
    position: 'absolute',
  },
  spotlightRing: {
    position: 'absolute',
    borderWidth: 2,
    backgroundColor: 'transparent',
  },
  bubbleWrap: {
    position: 'absolute',
    zIndex: 30,
  },
  bubbleCard: {
    borderRadius: 18,
    borderWidth: 1.2,
    padding: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 16,
  },
  beakDiamond: {
    position: 'absolute',
    width: 14,
    height: 14,
    transform: [{ rotate: '45deg' }],
    zIndex: 32,
  },
  beakTop: {
    top: -7,
    borderTopWidth: 1.2,
    borderLeftWidth: 1.2,
  },
  beakBottom: {
    bottom: -7,
    borderBottomWidth: 1.2,
    borderRightWidth: 1.2,
  },
  bubbleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  toolIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCounterText: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  bubbleTitle: {
    fontSize: 15,
    fontWeight: '900',
  },
  discreetCloseBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  dotsLegendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 9,
  },
  dotLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDotCircle: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotLegendLabel: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  bubbleDesc: {
    fontSize: 12.8,
    lineHeight: 18.5,
    marginBottom: 13,
  },
  bubbleFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  miniDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  miniDot: {
    height: 5,
    borderRadius: 2.5,
  },
  navBtnsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  prevSmallBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextSmallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    height: 32,
    borderRadius: 9,
  },
  nextSmallBtnText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '900',
  },
});
