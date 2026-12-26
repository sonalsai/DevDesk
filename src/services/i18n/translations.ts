export type SupportedLocale = 'en' | 'es' | 'ja' | 'de' | 'fr' | 'zh' | 'hi';

export interface LocaleMeta {
  code: SupportedLocale;
  name: string;
  nativeName: string;
  flag: string;
  direction: 'ltr' | 'rtl';
}

export const SUPPORTED_LOCALES: LocaleMeta[] = [
  { code: 'en', name: 'English', nativeName: 'English (US)', flag: '🇺🇸', direction: 'ltr' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸', direction: 'ltr' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', flag: '🇯🇵', direction: 'ltr' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪', direction: 'ltr' },
  { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷', direction: 'ltr' },
  { code: 'zh', name: 'Chinese', nativeName: '简体中文', flag: '🇨🇳', direction: 'ltr' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳', direction: 'ltr' },
];

export interface TranslationDictionary {
  // Navigation & Shell
  nav: {
    home: string;
    scratchpad: string;
    tasks: string;
    projects: string;
    apiClient: string;
    graphql: string;
    realtime: string;
    collections: string;
    environments: string;
    mockServer: string;
    openapi: string;
    allTools: string;
    favorites: string;
    recent: string;
    snippets: string;
    settings: string;
    docs: string;
  };
  // TopBar
  topbar: {
    searchPlaceholder: string;
    toggleTheme: string;
    settings: string;
    guide: string;
    back: string;
  };
  // Dashboard
  dashboard: {
    greetingMorning: string;
    greetingAfternoon: string;
    greetingEvening: string;
    pendingTasks: string;
    activeProjects: string;
    savedSnippets: string;
    favorites: string;
  };
  // Settings
  settings: {
    title: string;
    appearance: string;
    language: string;
    theme: string;
    themeDark: string;
    themeLight: string;
    themeSystem: string;
    exportBackup: string;
    importBackup: string;
    resetWorkspace: string;
  };
}

export const translations: Record<SupportedLocale, TranslationDictionary> = {
  en: {
    nav: {
      home: 'Home',
      scratchpad: 'Scratchpad',
      tasks: 'Tasks',
      projects: 'Projects',
      apiClient: 'API Client',
      graphql: 'GraphQL',
      realtime: 'Realtime',
      collections: 'Collections',
      environments: 'Environments',
      mockServer: 'Mock Server',
      openapi: 'OpenAPI',
      allTools: 'All Tools',
      favorites: 'Favorites',
      recent: 'Recent',
      snippets: 'Snippets',
      settings: 'Settings',
      docs: 'Guide',
    },
    topbar: {
      searchPlaceholder: 'Search or jump to...',
      toggleTheme: 'Toggle theme',
      settings: 'Settings',
      guide: 'Guide',
      back: 'Back',
    },
    dashboard: {
      greetingMorning: 'Good morning',
      greetingAfternoon: 'Good afternoon',
      greetingEvening: 'Good evening',
      pendingTasks: 'Pending tasks',
      activeProjects: 'Active projects',
      savedSnippets: 'Saved snippets',
      favorites: 'Favorites',
    },
    settings: {
      title: 'Settings',
      appearance: 'Appearance',
      language: 'Language',
      theme: 'Interface Theme',
      themeDark: 'Dark',
      themeLight: 'Light',
      themeSystem: 'System',
      exportBackup: 'Export a backup',
      importBackup: 'Import a backup',
      resetWorkspace: 'Reset DevDesk',
    },
  },
  es: {
    nav: {
      home: 'Inicio',
      scratchpad: 'Notas rápidas',
      tasks: 'Tareas',
      projects: 'Proyectos',
      apiClient: 'Cliente API',
      graphql: 'GraphQL',
      realtime: 'Tiempo real',
      collections: 'Colecciones',
      environments: 'Entornos',
      mockServer: 'Servidor Mock',
      openapi: 'OpenAPI',
      allTools: 'Todas las herramientas',
      favorites: 'Favoritos',
      recent: 'Reciente',
      snippets: 'Fragmentos',
      settings: 'Configuración',
      docs: 'Documentación',
    },
    topbar: {
      searchPlaceholder: 'Buscar herramientas, fragmentos, proyectos...',
      toggleTheme: 'Cambiar tema',
      settings: 'Configuración',
      guide: 'Guía y resumen',
      back: 'Volver',
    },
    dashboard: {
      greetingMorning: 'Buenos días',
      greetingAfternoon: 'Buenas tardes',
      greetingEvening: 'Buenas noches',
      pendingTasks: 'Tareas pendientes',
      activeProjects: 'Proyectos activos',
      savedSnippets: 'Fragmentos guardados',
      favorites: 'Favoritos',
    },
    settings: {
      title: 'Configuración',
      appearance: 'Apariencia e Idioma',
      language: 'Idioma',
      theme: 'Tema de la interfaz',
      themeDark: 'Oscuro',
      themeLight: 'Claro',
      themeSystem: 'Sistema',
      exportBackup: 'Exportar JSON del espacio',
      importBackup: 'Importar copia de seguridad',
      resetWorkspace: 'Restablecer datos',
    },
  },
  ja: {
    nav: {
      home: 'ホーム',
      scratchpad: 'スクラッチパッド',
      tasks: 'タスク',
      projects: 'プロジェクト',
      apiClient: 'APIクライアント',
      graphql: 'GraphQL',
      realtime: 'リアルタイム',
      collections: 'コレクション',
      environments: '環境変数',
      mockServer: 'モックサーバー',
      openapi: 'OpenAPI',
      allTools: '全ツール',
      favorites: 'お気に入り',
      recent: '最近の履歴',
      snippets: 'スニペット',
      settings: '設定',
      docs: 'ドキュメント',
    },
    topbar: {
      searchPlaceholder: 'ツール、スニペット、プロジェクトを検索...',
      toggleTheme: 'テーマ切り替え',
      settings: '設定',
      guide: 'アプリ概要とガイド',
      back: '戻る',
    },
    dashboard: {
      greetingMorning: 'おはようございます',
      greetingAfternoon: 'こんにちは',
      greetingEvening: 'こんばんは',
      pendingTasks: '未完了タスク',
      activeProjects: 'アクティブなプロジェクト',
      savedSnippets: '保存済みスニペット',
      favorites: 'お気に入り',
    },
    settings: {
      title: '設定',
      appearance: '外観と言語',
      language: '表示言語',
      theme: 'インターフェーステーマ',
      themeDark: 'ダーク',
      themeLight: 'ライト',
      themeSystem: 'システム',
      exportBackup: 'ワークスペースJSONのエクスポート',
      importBackup: 'バックアップのインポート',
      resetWorkspace: 'ワークスペースの初期化',
    },
  },
  de: {
    nav: {
      home: 'Startseite',
      scratchpad: 'Notizblock',
      tasks: 'Aufgaben',
      projects: 'Projekte',
      apiClient: 'API-Client',
      graphql: 'GraphQL',
      realtime: 'Echtzeit',
      collections: 'Sammlungen',
      environments: 'Umgebungen',
      mockServer: 'Mock-Server',
      openapi: 'OpenAPI',
      allTools: 'Alle Werkzeuge',
      favorites: 'Favoriten',
      recent: 'Verlauf',
      snippets: 'Snippets',
      settings: 'Einstellungen',
      docs: 'Dokumentation',
    },
    topbar: {
      searchPlaceholder: 'Werkzeuge, Snippets, Projekte suchen...',
      toggleTheme: 'Design umschalten',
      settings: 'Einstellungen',
      guide: 'Übersicht & Anleitung',
      back: 'Zurück',
    },
    dashboard: {
      greetingMorning: 'Guten Morgen',
      greetingAfternoon: 'Guten Tag',
      greetingEvening: 'Guten Abend',
      pendingTasks: 'Offene Aufgaben',
      activeProjects: 'Aktive Projekte',
      savedSnippets: 'Gespeicherte Snippets',
      favorites: 'Favoriten',
    },
    settings: {
      title: 'Einstellungen',
      appearance: 'Erscheinungsbild & Sprache',
      language: 'Sprache',
      theme: 'Oberflächendesign',
      themeDark: 'Dunkel',
      themeLight: 'Hell',
      themeSystem: 'System',
      exportBackup: 'Arbeitsbereich-JSON exportieren',
      importBackup: 'Sicherung importieren',
      resetWorkspace: 'Arbeitsbereich zurücksetzen',
    },
  },
  fr: {
    nav: {
      home: 'Accueil',
      scratchpad: 'Bloc-notes',
      tasks: 'Tâches',
      projects: 'Projets',
      apiClient: 'Client API',
      graphql: 'GraphQL',
      realtime: 'Temps réel',
      collections: 'Collections',
      environments: 'Environnements',
      mockServer: 'Serveur simulé',
      openapi: 'OpenAPI',
      allTools: 'Tous les outils',
      favorites: 'Favoris',
      recent: 'Récents',
      snippets: 'Extraits',
      settings: 'Paramètres',
      docs: 'Guide',
    },
    topbar: {
      searchPlaceholder: 'Rechercher des outils, extraits, projets...',
      toggleTheme: 'Changer de thème',
      settings: 'Paramètres',
      guide: 'Guide et aperçu',
      back: 'Retour',
    },
    dashboard: {
      greetingMorning: 'Bonjour',
      greetingAfternoon: 'Bon après-midi',
      greetingEvening: 'Bonsoir',
      pendingTasks: 'Tâches en attente',
      activeProjects: 'Projets actifs',
      savedSnippets: 'Extraits sauvegardés',
      favorites: 'Favoris',
    },
    settings: {
      title: 'Paramètres',
      appearance: 'Apparence et langue',
      language: 'Langue',
      theme: 'Thème d’interface',
      themeDark: 'Sombre',
      themeLight: 'Clair',
      themeSystem: 'Système',
      exportBackup: 'Exporter le JSON d’espace',
      importBackup: 'Importer une sauvegarde',
      resetWorkspace: 'Réinitialiser l’espace',
    },
  },
  zh: {
    nav: {
      home: '首页',
      scratchpad: '便签本',
      tasks: '任务清单',
      projects: '工程项目',
      apiClient: 'API客户端',
      graphql: 'GraphQL',
      realtime: '实时',
      collections: '集合管理',
      environments: '环境变量',
      mockServer: 'Mock服务',
      openapi: 'OpenAPI',
      allTools: '全部工具',
      favorites: '我的收藏',
      recent: '历史记录',
      snippets: '代码片段',
      settings: '系统设置',
      docs: '帮助文档',
    },
    topbar: {
      searchPlaceholder: '搜索工具、代码片段、项目...',
      toggleTheme: '切换主题',
      settings: '设置',
      guide: '全局功能指南',
      back: '返回',
    },
    dashboard: {
      greetingMorning: '早上好',
      greetingAfternoon: '下午好',
      greetingEvening: '晚上好',
      pendingTasks: '待办任务',
      activeProjects: '活跃项目',
      savedSnippets: '已存片段',
      favorites: '收藏夹',
    },
    settings: {
      title: '系统设置',
      appearance: '外观与多语言',
      language: '语言',
      theme: '主题配色',
      themeDark: '深色模式',
      themeLight: '浅色模式',
      themeSystem: '跟随系统',
      exportBackup: '导出工作区 JSON',
      importBackup: '导入备份文件',
      resetWorkspace: '重置所有工作区数据',
    },
  },
  hi: {
    nav: {
      home: 'होम',
      scratchpad: 'नोटपैड',
      tasks: 'कार्य',
      projects: 'प्रोजेक्ट्स',
      apiClient: 'एपीआई क्लाइंट',
      graphql: 'ग्राफ़क्यूएल',
      realtime: 'रीयल-टाइम',
      collections: 'कलेक्शंस',
      environments: 'एन्वायरनमेंट',
      mockServer: 'मॉक सर्वर',
      openapi: 'ओपनएपीआई',
      allTools: 'सभी टूल्स',
      favorites: 'पसंदीदा',
      recent: 'हालिया',
      snippets: 'स्निपेट्स',
      settings: 'सेटिंग्स',
      docs: 'दस्तावेज़ीकरण',
    },
    topbar: {
      searchPlaceholder: 'टूल्स, स्निपेट्स, प्रोजेक्ट्स खोजें...',
      toggleTheme: 'थीम बदलें',
      settings: 'सेटिंग्स',
      guide: 'मार्गदर्शिका',
      back: 'वापस जाएं',
    },
    dashboard: {
      greetingMorning: 'शुभ प्रभात',
      greetingAfternoon: 'शुभ दोपहर',
      greetingEvening: 'शुभ संध्या',
      pendingTasks: 'लंबित कार्य',
      activeProjects: 'सक्रिय प्रोजेक्ट्स',
      savedSnippets: 'सहेजे गए स्निपेट्स',
      favorites: 'पसंदीदा',
    },
    settings: {
      title: 'सेटिंग्स',
      appearance: 'दिखावट और भाषा',
      language: 'भाषा',
      theme: 'इंटरफ़ेस थीम',
      themeDark: 'डार्क',
      themeLight: 'लाइट',
      themeSystem: 'सिस्टम',
      exportBackup: 'वर्कस्पेस JSON एक्सपोर्ट करें',
      importBackup: 'बैकअप फ़ाइल इंपोर्ट करें',
      resetWorkspace: 'वर्कस्पेस डेटा रीसेट करें',
    },
  },
};
