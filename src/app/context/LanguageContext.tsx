import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type Language = 'en-US' | 'en-GB' | 'es' | 'fr' | 'de' | 'zh' | 'ja' | 'ar' | 'pt' | 'ru' | 'hi';

interface LanguageContextType {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

interface LanguageProviderProps {
  children: ReactNode;
}

// Basic translations object - can be expanded as needed
const translations: Record<Language, Record<string, string>> = {
  'en-US': {
    // Dashboard
    'dashboard.title': 'Dashboard',
    'dashboard.welcome': 'Welcome back',
    'dashboard.myProgress': 'My Progress',
    'dashboard.todaysPractice': "Today's Practice",
    'dashboard.schedule': 'Schedule',
    'dashboard.upcomingExams': 'Upcoming Exams',
    
    // Common
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.close': 'Close',
    'common.loading': 'Loading...',
    'common.error': 'Error',
    'common.success': 'Success',
    
    // Courses (Renamed to Lectures for US English)
    'courses.title': 'Lectures',
    'courses.addCourse': 'Add Lecture',
    'courses.noCourses': 'No lectures yet',
    'Courses': 'Lectures', // Sidebar label
    
    // Subjects (Renamed to Courses for US English)
    'Subjects': 'Courses', // Sidebar/Header label
    
    // Practice
    'practice.title': 'Practice',
    'practice.start': 'Start Practice',
    'practice.continue': 'Continue',
    'practice.completed': 'Completed',

    // Settings
    'Customize your learning journey methodology': 'Customize your learning journey methodology',
  },
  'en-GB': {
    // Dashboard
    'dashboard.title': 'Dashboard',
    'dashboard.welcome': 'Welcome back',
    'dashboard.myProgress': 'My Progress',
    'dashboard.todaysPractice': "Today's Practice",
    'dashboard.schedule': 'Schedule',
    'dashboard.upcomingExams': 'Upcoming Exams',
    
    // Common
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.close': 'Close',
    'common.loading': 'Loading...',
    'common.error': 'Error',
    'common.success': 'Success',
    
    // Courses (Standard naming for UK)
    'courses.title': 'Courses',
    'courses.addCourse': 'Add Course',
    'courses.noCourses': 'No courses yet',
    'Courses': 'Courses', // Sidebar label
    
    // Subjects
    'Subjects': 'Subjects', // Sidebar label
    
    // Practice
    'practice.title': 'Practice',
    'practice.start': 'Start Practice',
    'practice.continue': 'Continue',
    'practice.completed': 'Completed',

    // Settings
    'Customize your learning journey methodology': 'Customise your learning journey methodology',
    'Profile': 'Profile',
    'Account & Security': 'Account & Security',
    'Study Preferences': 'Study Preferences',
    'Notifications': 'Notifications',
    'Appearance': 'Appearance',
    'Privacy': 'Privacy',
    'About': 'About',
    'Logout': 'Log Out',
    'Profile Information': 'Profile Information',
    'Profile Photo': 'Profile Photo',
    'First Name': 'First Name',
    'Last Name': 'Last Name',
    'Email Address': 'Email Address',
    'University': 'University',
    'Country': 'Country',
    'Field of Study': 'Field of Study',
    'Year of Study': 'Year of Study',
    'Save Changes': 'Save Changes',
    'Cancel': 'Cancel',
    'Change Password': 'Change Password',
    'Two-Factor Authentication': 'Two-Factor Authentication',
    'Delete Account': 'Delete Account',
    'Learning Path': 'Learning Path',
    'Configure Path': 'Configure Path',
    'Practice Mode': 'Practice Mode',
    'Choose between interleaved or subject-based practice': 'Choose between interleaved or subject-based practice',
    'Email Notifications': 'Email Notifications',
    'Push Notifications': 'Push Notifications',
    'Study Reminders': 'Study Reminders',
    'Theme': 'Theme',
    'Language': 'Language',
  },
  es: {
    // Dashboard
    'dashboard.title': 'Panel',
    'dashboard.welcome': 'Bienvenido de nuevo',
    'dashboard.myProgress': 'Mi Progreso',
    'dashboard.todaysPractice': 'Práctica de Hoy',
    'dashboard.schedule': 'Horario',
    'dashboard.upcomingExams': 'Próximos Exámenes',
    
    // Common
    'common.save': 'Guardar',
    'common.cancel': 'Cancelar',
    'common.delete': 'Eliminar',
    'common.edit': 'Editar',
    'common.close': 'Cerrar',
    'common.loading': 'Cargando...',
    'common.error': 'Error',
    'common.success': 'Éxito',
    
    // Courses
    'courses.title': 'Cursos',
    'courses.addCourse': 'Agregar Curso',
    'courses.noCourses': 'No hay cursos todavía',
    
    // Practice
    'practice.title': 'Práctica',
    'practice.start': 'Iniciar Práctica',
    'practice.continue': 'Continuar',
    'practice.completed': 'Completado',
  },
  fr: {
    // Dashboard
    'dashboard.title': 'Tableau de bord',
    'dashboard.welcome': 'Bon retour',
    'dashboard.myProgress': 'Mes Progrès',
    'dashboard.todaysPractice': "Pratique d'Aujourd'hui",
    'dashboard.schedule': 'Horaire',
    'dashboard.upcomingExams': 'Examens à Venir',
    
    // Common
    'common.save': 'Enregistrer',
    'common.cancel': 'Annuler',
    'common.delete': 'Supprimer',
    'common.edit': 'Modifier',
    'common.close': 'Fermer',
    'common.loading': 'Chargement...',
    'common.error': 'Erreur',
    'common.success': 'Succès',
    
    // Courses
    'courses.title': 'Cours',
    'courses.addCourse': 'Ajouter un Cours',
    'courses.noCourses': 'Pas encore de cours',
    
    // Practice
    'practice.title': 'Pratique',
    'practice.start': 'Commencer la Pratique',
    'practice.continue': 'Continuer',
    'practice.completed': 'Terminé',
  },
  de: {
    // Dashboard
    'dashboard.title': 'Dashboard',
    'dashboard.welcome': 'Willkommen zurück',
    'dashboard.myProgress': 'Mein Fortschritt',
    'dashboard.todaysPractice': 'Heutige Übung',
    'dashboard.schedule': 'Zeitplan',
    'dashboard.upcomingExams': 'Bevorstehende Prüfungen',
    
    // Common
    'common.save': 'Speichern',
    'common.cancel': 'Abbrechen',
    'common.delete': 'Löschen',
    'common.edit': 'Bearbeiten',
    'common.close': 'Schließen',
    'common.loading': 'Wird geladen...',
    'common.error': 'Fehler',
    'common.success': 'Erfolg',
    
    // Courses
    'courses.title': 'Kurse',
    'courses.addCourse': 'Kurs Hinzufügen',
    'courses.noCourses': 'Noch keine Kurse',
    
    // Practice
    'practice.title': 'Übung',
    'practice.start': 'Übung Starten',
    'practice.continue': 'Fortsetzen',
    'practice.completed': 'Abgeschlossen',
  },
  zh: {
    // Dashboard
    'dashboard.title': '仪表板',
    'dashboard.welcome': '欢迎回来',
    'dashboard.myProgress': '我的进度',
    'dashboard.todaysPractice': '今日练习',
    'dashboard.schedule': '日程',
    'dashboard.upcomingExams': '即将到来的考试',
    
    // Common
    'common.save': '保存',
    'common.cancel': '取消',
    'common.delete': '删除',
    'common.edit': '编辑',
    'common.close': '关闭',
    'common.loading': '加载中...',
    'common.error': '错误',
    'common.success': '成功',
    
    // Courses
    'courses.title': '课程',
    'courses.addCourse': '添加课程',
    'courses.noCourses': '还没有课程',
    
    // Practice
    'practice.title': '练习',
    'practice.start': '开始练习',
    'practice.continue': '继续',
    'practice.completed': '已完成',
  },
  ja: {
    // Dashboard
    'dashboard.title': 'ダッシュボード',
    'dashboard.welcome': 'おかえりなさい',
    'dashboard.myProgress': '私の進捗',
    'dashboard.todaysPractice': '今日の練習',
    'dashboard.schedule': 'スケジュール',
    'dashboard.upcomingExams': '今後の試験',
    
    // Common
    'common.save': '保存',
    'common.cancel': 'キャンセル',
    'common.delete': '削除',
    'common.edit': '編集',
    'common.close': '閉じる',
    'common.loading': '読み込み中...',
    'common.error': 'エラー',
    'common.success': '成功',
    
    // Courses
    'courses.title': 'コース',
    'courses.addCourse': 'コースを追加',
    'courses.noCourses': 'まだコースがありません',
    
    // Practice
    'practice.title': '練習',
    'practice.start': '練習を始める',
    'practice.continue': '続ける',
    'practice.completed': '完了',
  },
  ar: {
    // Dashboard
    'dashboard.title': 'لوحة التحكم',
    'dashboard.welcome': 'مرحبا بعودتك',
    'dashboard.myProgress': 'تقدمي',
    'dashboard.todaysPractice': 'ممارسة اليوم',
    'dashboard.schedule': 'الجدول الزمني',
    'dashboard.upcomingExams': 'الامتحانات القادمة',
    
    // Common
    'common.save': 'حفظ',
    'common.cancel': 'إلغاء',
    'common.delete': 'حذف',
    'common.edit': 'تحرير',
    'common.close': 'إغلاق',
    'common.loading': 'جار التحميل...',
    'common.error': 'خطأ',
    'common.success': 'نجاح',
    
    // Courses
    'courses.title': 'الدورات',
    'courses.addCourse': 'إضافة دورة',
    'courses.noCourses': 'لا توجد دورات حتى الآن',
    
    // Practice
    'practice.title': 'ممارسة',
    'practice.start': 'بدء الممارسة',
    'practice.continue': 'متابعة',
    'practice.completed': 'مكتمل',
  },
  pt: {
    // Dashboard
    'dashboard.title': 'Painel',
    'dashboard.welcome': 'Bem-vindo de volta',
    'dashboard.myProgress': 'Meu Progresso',
    'dashboard.todaysPractice': 'Prática de Hoje',
    'dashboard.schedule': 'Agenda',
    'dashboard.upcomingExams': 'Próximos Exames',
    
    // Common
    'common.save': 'Salvar',
    'common.cancel': 'Cancelar',
    'common.delete': 'Excluir',
    'common.edit': 'Editar',
    'common.close': 'Fechar',
    'common.loading': 'Carregando...',
    'common.error': 'Erro',
    'common.success': 'Sucesso',
    
    // Courses
    'courses.title': 'Cursos',
    'courses.addCourse': 'Adicionar Curso',
    'courses.noCourses': 'Ainda não há cursos',
    
    // Practice
    'practice.title': 'Prática',
    'practice.start': 'Iniciar Prática',
    'practice.continue': 'Continuar',
    'practice.completed': 'Concluído',
  },
  ru: {
    // Dashboard
    'dashboard.title': 'Панель управления',
    'dashboard.welcome': 'С возвращением',
    'dashboard.myProgress': 'Мой прогресс',
    'dashboard.todaysPractice': 'Сегодняшняя практика',
    'dashboard.schedule': 'Расписание',
    'dashboard.upcomingExams': 'Предстоящие экзамены',
    
    // Common
    'common.save': 'Сохранить',
    'common.cancel': 'Отмена',
    'common.delete': 'Удалить',
    'common.edit': 'Редактировать',
    'common.close': 'Закрыть',
    'common.loading': 'Загрузка...',
    'common.error': 'Ошибка',
    'common.success': 'Успех',
    
    // Courses
    'courses.title': 'Курсы',
    'courses.addCourse': 'Добавить курс',
    'courses.noCourses': 'Курсов пока нет',
    
    // Practice
    'practice.title': 'Практика',
    'practice.start': 'Начать практику',
    'practice.continue': 'Продолжить',
    'practice.completed': 'Завершено',
  },
  hi: {
    // Dashboard
    'dashboard.title': 'डैशबोर्ड',
    'dashboard.welcome': 'वापसी पर स्वागत है',
    'dashboard.myProgress': 'मेरी प्रगति',
    'dashboard.todaysPractice': 'आज का अभ्यास',
    'dashboard.schedule': 'अनुसूची',
    'dashboard.upcomingExams': 'आगामी परीक्षाएं',
    
    // Common
    'common.save': 'सहेजें',
    'common.cancel': 'रद्द करें',
    'common.delete': 'हटाएं',
    'common.edit': 'संपादित करें',
    'common.close': 'बंद करें',
    'common.loading': 'लोड हो रहा है...',
    'common.error': 'त्रुटि',
    'common.success': 'सफलता',
    
    // Courses
    'courses.title': 'पाठ्यक्रम',
    'courses.addCourse': 'पाठ्यक्रम जोड़ें',
    'courses.noCourses': 'अभी तक कोई पाठ्यक्रम नहीं',
    
    // Practice
    'practice.title': 'अभ्यास',
    'practice.start': 'अभ्यास शुरू करें',
    'practice.continue': 'जारी रखें',
    'practice.completed': 'पूर्ण',
  },
};

export function LanguageProvider({ children }: LanguageProviderProps) {
  const [language, setLanguageState] = useState<Language>(() => {
    // Try to get language from localStorage
    const saved = localStorage.getItem('preferredLanguage');
    if (saved === 'en') return 'en-US';
    
    // Check if the saved language is valid in our new type
    // We can't easily check against the type at runtime without a list, 
    // but we can check if it exists in translations keys if we had them available here.
    // For now, let's assume if it's not 'en', it might be valid.
    if (saved) {
      return saved as Language;
    }
    // Default to US English
    return 'en-US';
  });

  // Persist language changes to localStorage
  useEffect(() => {
    localStorage.setItem('preferredLanguage', language);
  }, [language]);

  const setLanguage = (newLanguage: Language) => {
    setLanguageState(newLanguage);
  };

  const t = (key: string): string => {
    const translation = translations[language]?.[key];
    if (translation) {
      return translation;
    }
    // Fallback to US English if translation not found
    const fallback = translations['en-US']?.[key];
    if (fallback) {
      return fallback;
    }
    // Return the key itself if no translation found
    return key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
