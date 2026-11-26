export type LocaleCode = 'en' | 'fr' | 'ar';

export interface Translations {
  appName: string;
  welcomeBack: string;
  signInSubtitle: string;
  email: string;
  password: string;
  confirmPassword: string;
  fullName: string;
  phone: string;
  signIn: string;
  signUp: string;
  orContinueWith: string;
  googleSignIn: string;
  forgotPassword: string;
  forgotPasswordTitle: string;
  forgotPasswordSubtitle: string;
  sendResetLink: string;
  resetLinkSent: string;
  dontHaveAccount: string;
  alreadyHaveAccount: string;
  signOut: string;
  signOutConfirm: string;
  profile: string;
  editProfile: string;
  save: string;
  cancel: string;
  delete: string;
  retry: string;
  loading: string;
  empty: string;
  errorOccurred: string;
  success: string;
  birthDate: string;
  height: string;
  fitnessGoal: string;
  loseFat: string;
  buildMuscle: string;
  maintainWeight: string;
  role: string;
  member: string;
  staff: string;
  admin: string;
  profileUpdated: string;
  navHome: string;
  navMachines: string;
  navWorkouts: string;
  navClasses: string;
  navMore: string;
  language: string;
  themeMode: string;
  dark: string;
  light: string;
  system: string;
  membership: string;
  membershipActive: string;
  membershipExpired: string;
  membershipFrozen: string;
  daysRemaining: (days: number) => string;
  noActiveMembership: string;
  planName: string;
  startDate: string;
  endDate: string;
  scanQrEntry: string;
  paymentHistory: string;
  noPaymentsFound: string;
  tndCurrency: (amount: number | string) => string;
  referenceNumber: (ref: string) => string;
  paid: string;
  pending: string;
  refunded: string;
  methodCash: string;
  methodCard: string;
  methodD17: string;
  methodFlouci: string;
  methodOther: string;
  viewPaymentHistory: string;
  machinesCatalog: string;
  searchMachines: string;
  allCategories: string;
  categoryChest: string;
  categoryBack: string;
  categoryLegs: string;
  categoryShoulders: string;
  categoryArms: string;
  categoryCore: string;
  categoryCardio: string;
  machineAvailable: string;
  machineOutOfOrder: string;
  howToUse: string;
  targetMuscles: string;
  machineDescription: string;
  listView: string;
  gridView: string;
  noMachinesFound: string;
  machineDetails: string;
  validationRequired: string;
  validationEmail: string;
  validationPasswordLength: string;
  validationPasswordMatch: string;
  workouts: string;
  routines: string;
  history: string;
  records: string;
  activeRoutine: string;
  allRoutines: string;
  createRoutine: string;
  suggestRoutine: string;
  startWorkout: string;
  resumeWorkout: string;
  workoutInProgress: string;
  restTime: string;
  workoutComplete: string;
  newPersonalRecord: string;
  totalVolume: string;
  setsCompleted: string;
  estimated1Rm: string;
  maxWeight: string;
  saveAndFinish: string;
  studioClasses: string;
  classSchedule: string;
  myBookings: string;
  confirmSpot: string;
  bookedStatus: string;
  waitlistStatus: string;
  joinWaitlist: string;
  cancelBooking: string;
  leaveWaitlist: string;
  freeCancellationNotice: string;
  liveOccupancy: string;
  bestTimesToCome: string;
  receptionTurnstile: string;
  checkIn: string;
  checkOut: string;
  currentlyInGym: string;
  notCheckedIn: string;
  turnstileUnlocked: string;
  reportIssue: string;
  reportNote: string;
  submitReport: string;
  reportSubmitted: string;
  jukeboxPlaylist: string;
  nowPlaying: string;
  songRequests: string;
  requestSong: string;
  songTitle: string;
  songArtist: string;
  votes: string;
  streaksAndBadges: string;
  currentStreak: string;
  daysStreak: string;
  graceDaysLeft: string;
  monthlyVisits: string;
  bodyMeasurements: string;
  logMeasurement: string;
  weight: string;
  bodyFat: string;
  chest: string;
  waist: string;
  arm: string;
  announcements: string;
  markAllRead: string;
}

export const translations: Record<LocaleCode, Translations> = {
  en: {
    appName: "GYM'agine Center",
    welcomeBack: "Welcome Back",
    signInSubtitle: "Sign in to continue your fitness journey",
    email: "Email Address",
    password: "Password",
    confirmPassword: "Confirm Password",
    fullName: "Full Name",
    phone: "Phone Number",
    signIn: "Sign In",
    signUp: "Create Account",
    orContinueWith: "Or continue with",
    googleSignIn: "Continue with Google",
    forgotPassword: "Forgot Password?",
    forgotPasswordTitle: "Reset Password",
    forgotPasswordSubtitle: "Enter your email address and we will send you a password reset link.",
    sendResetLink: "Send Reset Link",
    resetLinkSent: "Password reset email sent! Check your inbox.",
    dontHaveAccount: "Don't have an account? Sign Up",
    alreadyHaveAccount: "Already have an account? Sign In",
    signOut: "Sign Out",
    signOutConfirm: "Are you sure you want to sign out?",
    profile: "Profile",
    editProfile: "Edit Profile",
    save: "Save Changes",
    cancel: "Cancel",
    delete: "Delete",
    retry: "Retry",
    loading: "Loading...",
    empty: "No data found",
    errorOccurred: "An unexpected error occurred",
    success: "Success",
    birthDate: "Date of Birth",
    height: "Height (cm)",
    fitnessGoal: "Fitness Goal",
    loseFat: "Lose Fat",
    buildMuscle: "Build Muscle",
    maintainWeight: "Maintain",
    role: "Role",
    member: "Member",
    staff: "Staff",
    admin: "Admin",
    profileUpdated: "Profile successfully updated",
    navHome: "Home",
    navMachines: "Machines",
    navWorkouts: "Workouts",
    navClasses: "Classes",
    navMore: "More",
    language: "Language",
    themeMode: "Theme",
    dark: "Dark",
    light: "Light",
    system: "System",
    membership: "Membership",
    membershipActive: "Active",
    membershipExpired: "Expired",
    membershipFrozen: "Frozen",
    daysRemaining: (days: number) => `${days} days left`,
    noActiveMembership: "No active membership found",
    planName: "Plan Name",
    startDate: "Start Date",
    endDate: "End Date",
    scanQrEntry: "Scan at the entrance",
    paymentHistory: "Payment History",
    noPaymentsFound: "No payment records found",
    tndCurrency: (amount: number | string) => `${amount} TND`,
    referenceNumber: (ref: string) => `Ref #${ref}`,
    paid: "Paid",
    pending: "Pending",
    refunded: "Refunded",
    methodCash: "Cash",
    methodCard: "Card",
    methodD17: "D17",
    methodFlouci: "Flouci",
    methodOther: "Other",
    viewPaymentHistory: "View Payment History",
    machinesCatalog: "Machines Catalog",
    searchMachines: "Search machines...",
    allCategories: "All",
    categoryChest: "Chest",
    categoryBack: "Back",
    categoryLegs: "Legs",
    categoryShoulders: "Shoulders",
    categoryArms: "Arms",
    categoryCore: "Core",
    categoryCardio: "Cardio",
    machineAvailable: "Available",
    machineOutOfOrder: "Out of Order",
    howToUse: "How to Use",
    targetMuscles: "Target Muscle Groups",
    machineDescription: "Description",
    listView: "List",
    gridView: "Grid",
    noMachinesFound: "No machines found matching your criteria",
    machineDetails: "Machine Details",
    validationRequired: "This field is required",
    validationEmail: "Please enter a valid email address",
    validationPasswordLength: "Password must be at least 6 characters",
    validationPasswordMatch: "Passwords do not match",
    workouts: "Workouts",
    routines: "Routines",
    history: "History",
    records: "Records",
    activeRoutine: "Active Routine",
    allRoutines: "All Routines",
    createRoutine: "Create Routine",
    suggestRoutine: "Suggest Routine",
    startWorkout: "Start Workout",
    resumeWorkout: "Resume",
    workoutInProgress: "Workout in Progress",
    restTime: "Rest Time",
    workoutComplete: "Workout Complete!",
    newPersonalRecord: "New Personal Record",
    totalVolume: "Total Volume",
    setsCompleted: "Sets Completed",
    estimated1Rm: "Estimated 1RM",
    maxWeight: "Max Weight",
    saveAndFinish: "Save & Finish",
    studioClasses: "Studio Classes",
    classSchedule: "Class Schedule",
    myBookings: "My Bookings",
    confirmSpot: "Confirm Spot",
    bookedStatus: "Confirmed",
    waitlistStatus: "Waitlist",
    joinWaitlist: "Join Waitlist",
    cancelBooking: "Cancel Booking",
    leaveWaitlist: "Leave Waitlist",
    freeCancellationNotice: "Free cancel up to 2h before",
    liveOccupancy: "Live Gym Occupancy",
    bestTimesToCome: "Best Times to Come",
    receptionTurnstile: "Reception Turnstile",
    checkIn: "Check In",
    checkOut: "Check Out",
    currentlyInGym: "Currently in Gym",
    notCheckedIn: "Not Checked In",
    turnstileUnlocked: "Turnstile Unlocked",
    reportIssue: "Report Issue",
    reportNote: "Describe the issue or maintenance need...",
    submitReport: "Submit Report",
    reportSubmitted: "Issue reported to the gym staff.",
    jukeboxPlaylist: "Gym Floor Jukebox",
    nowPlaying: "Now Playing",
    songRequests: "Community Song Queue",
    requestSong: "Request Song",
    songTitle: "Song Title",
    songArtist: "Artist Name",
    votes: "Votes",
    streaksAndBadges: "Streaks & Badges",
    currentStreak: "Current Streak",
    daysStreak: "Days",
    graceDaysLeft: "grace day left",
    monthlyVisits: "Monthly Visits",
    bodyMeasurements: "Body Measurements",
    logMeasurement: "Log Measurement",
    weight: "Weight",
    bodyFat: "Body Fat",
    chest: "Chest",
    waist: "Waist",
    arm: "Arm",
    announcements: "Announcements",
    markAllRead: "Mark all as read",
  },
  fr: {
    appName: "GYM'agine Center",
    welcomeBack: "Bon retour",
    signInSubtitle: "Connectez-vous pour poursuivre votre entraînement",
    email: "Adresse e-mail",
    password: "Mot de passe",
    confirmPassword: "Confirmer le mot de passe",
    fullName: "Nom complet",
    phone: "Numéro de téléphone",
    signIn: "Se connecter",
    signUp: "Créer un compte",
    orContinueWith: "Ou continuer avec",
    googleSignIn: "Continuer avec Google",
    forgotPassword: "Mot de passe oublié ?",
    forgotPasswordTitle: "Réinitialiser le mot de passe",
    forgotPasswordSubtitle: "Entrez votre e-mail et nous vous enverrons un lien de réinitialisation.",
    sendResetLink: "Envoyer le lien",
    resetLinkSent: "E-mail de réinitialisation envoyé ! Vérifiez votre boîte de réception.",
    dontHaveAccount: "Vous n'avez pas de compte ? S'inscrire",
    alreadyHaveAccount: "Vous avez déjà un compte ? Se connecter",
    signOut: "Se déconnecter",
    signOutConfirm: "Êtes-vous sûr de vouloir vous déconnecter ?",
    profile: "Profil",
    editProfile: "Modifier le profil",
    save: "Enregistrer",
    cancel: "Annuler",
    delete: "Supprimer",
    retry: "Réessayer",
    loading: "Chargement...",
    empty: "Aucune donnée disponible",
    errorOccurred: "Une erreur inattendue est survenue",
    success: "Succès",
    birthDate: "Date de naissance",
    height: "Taille (cm)",
    fitnessGoal: "Objectif forme",
    loseFat: "Perdre du gras",
    buildMuscle: "Prendre du muscle",
    maintainWeight: "Maintien",
    role: "Rôle",
    member: "Membre",
    staff: "Équipe",
    admin: "Administrateur",
    profileUpdated: "Profil mis à jour avec succès",
    navHome: "Accueil",
    navMachines: "Machines",
    navWorkouts: "Séances",
    navClasses: "Cours",
    navMore: "Plus",
    language: "Langue",
    themeMode: "Thème",
    dark: "Sombre",
    light: "Clair",
    system: "Système",
    membership: "Abonnement",
    membershipActive: "Actif",
    membershipExpired: "Expiré",
    membershipFrozen: "Suspendu",
    daysRemaining: (days: number) => `${days} jours restants`,
    noActiveMembership: "Aucun abonnement actif trouvé",
    planName: "Formule",
    startDate: "Date de début",
    endDate: "Date de fin",
    scanQrEntry: "Scannez à l'entrée de la salle",
    paymentHistory: "Historique des paiements",
    noPaymentsFound: "Aucun paiement enregistré",
    tndCurrency: (amount: number | string) => `${amount} DT`,
    referenceNumber: (ref: string) => `Réf. #${ref}`,
    paid: "Payé",
    pending: "En attente",
    refunded: "Remboursé",
    methodCash: "Espèces",
    methodCard: "Carte bancaire",
    methodD17: "D17",
    methodFlouci: "Flouci",
    methodOther: "Autre",
    viewPaymentHistory: "Voir l'historique des paiements",
    machinesCatalog: "Catalogue des machines",
    searchMachines: "Rechercher une machine...",
    allCategories: "Toutes",
    categoryChest: "Pectoraux",
    categoryBack: "Dos",
    categoryLegs: "Jambes",
    categoryShoulders: "Épaules",
    categoryArms: "Bras",
    categoryCore: "Abdos",
    categoryCardio: "Cardio",
    machineAvailable: "Disponible",
    machineOutOfOrder: "Hors service",
    howToUse: "Instructions d'utilisation",
    targetMuscles: "Groupes musculaires ciblés",
    machineDescription: "Description",
    listView: "Liste",
    gridView: "Grille",
    noMachinesFound: "Aucune machine trouvée pour vos critères",
    machineDetails: "Détails de la machine",
    validationRequired: "Ce champ est obligatoire",
    validationEmail: "Veuillez entrer une adresse e-mail valide",
    validationPasswordLength: "Le mot de passe doit comporter au moins 6 caractères",
    validationPasswordMatch: "Les mots de passe ne correspondent pas",
    workouts: "Séances",
    routines: "Programmes",
    history: "Historique",
    records: "Records",
    activeRoutine: "Programme actif",
    allRoutines: "Tous les programmes",
    createRoutine: "Créer un programme",
    suggestRoutine: "Générer un programme",
    startWorkout: "Démarrer la séance",
    resumeWorkout: "Reprendre",
    workoutInProgress: "Séance en cours",
    restTime: "Temps de repos",
    workoutComplete: "Séance terminée !",
    newPersonalRecord: "Nouveau record personnel",
    totalVolume: "Volume total",
    setsCompleted: "Séries terminées",
    estimated1Rm: "1RM estimé",
    maxWeight: "Charge maximale",
    saveAndFinish: "Enregistrer et terminer",
    studioClasses: "Cours collectifs",
    classSchedule: "Planning des cours",
    myBookings: "Mes réservations",
    confirmSpot: "Confirmer ma place",
    bookedStatus: "Confirmé",
    waitlistStatus: "Liste d'attente",
    joinWaitlist: "Rejoindre la liste d'attente",
    cancelBooking: "Annuler la réservation",
    leaveWaitlist: "Quitter la liste d'attente",
    freeCancellationNotice: "Annulation gratuite jusqu'à 2h avant",
    liveOccupancy: "Affluence en direct",
    bestTimesToCome: "Meilleurs créneaux",
    receptionTurnstile: "Tourniquet d'entrée",
    checkIn: "Entrer (Check-in)",
    checkOut: "Sortir (Check-out)",
    currentlyInGym: "Actuellement à la salle",
    notCheckedIn: "Non enregistré",
    turnstileUnlocked: "Tourniquet déverrouillé",
    reportIssue: "Signaler un problème",
    reportNote: "Décrivez le problème constaté...",
    submitReport: "Envoyer le signalement",
    reportSubmitted: "Signalement transmis à l'équipe.",
    jukeboxPlaylist: "Jukebox de la salle",
    nowPlaying: "En cours de lecture",
    songRequests: "File des morceaux",
    requestSong: "Proposer un morceau",
    songTitle: "Titre du morceau",
    songArtist: "Nom de l'artiste",
    votes: "Votes",
    streaksAndBadges: "Séries & Badges",
    currentStreak: "Série en cours",
    daysStreak: "Jours",
    graceDaysLeft: "jour de grâce restant",
    monthlyVisits: "Visites du mois",
    bodyMeasurements: "Mensurations",
    logMeasurement: "Nouvelle mesure",
    weight: "Poids",
    bodyFat: "Masse grasse",
    chest: "Poitrine",
    waist: "Taille",
    arm: "Bras",
    announcements: "Annonces",
    markAllRead: "Tout marquer comme lu",
  },
  ar: {
    appName: "GYM'agine Center",
    welcomeBack: "مرحباً بعودتك",
    signInSubtitle: "سجّل الدخول لمواصلة رحلتك الرياضية",
    email: "البريد الإلكتروني",
    password: "كلمة المرور",
    confirmPassword: "تأكيد كلمة المرور",
    fullName: "الاسم الكامل",
    phone: "رقم الهاتف",
    signIn: "تسجيل الدخول",
    signUp: "إنشاء حساب جديد",
    orContinueWith: "أو المتابعة عبر",
    googleSignIn: "المتابعة باستخدام Google",
    forgotPassword: "هل نسيت كلمة المرور؟",
    forgotPasswordTitle: "إعادة تعيين كلمة المرور",
    forgotPasswordSubtitle: "أدخل بريدك الإلكتروني وسنرسل لك رابطاً لإعادة تعيين كلمة المرور.",
    sendResetLink: "إرسال الرابط",
    resetLinkSent: "تم إرسال الرابط بنجاح! تفقد بريدك الإلكتروني.",
    dontHaveAccount: "ليس لديك حساب؟ اشترك الآن",
    alreadyHaveAccount: "لديك حساب بالفعل؟ تسجيل الدخول",
    signOut: "تسجيل الخروج",
    signOutConfirm: "هل أنت متأكد من رغبتك في تسجيل الخروج؟",
    profile: "الملف الشخصي",
    editProfile: "تعديل الملف الشخصي",
    save: "حفظ التغييرات",
    cancel: "إلغاء",
    delete: "حذف",
    retry: "إعادة المحاولة",
    loading: "جارِ التحميل...",
    empty: "لا توجد بيانات متاحة",
    errorOccurred: "حدث خطأ غير متوقع",
    success: "تمت العملية بنجاح",
    birthDate: "تاريخ الميلاد",
    height: "الطول (سم)",
    fitnessGoal: "الهدف الرياضي",
    loseFat: "خسارة الدهون",
    buildMuscle: "بناء العضلات",
    maintainWeight: "المحافظة على الوزن",
    role: "الصفة",
    member: "عضو",
    staff: "فريق العمل",
    admin: "مسؤول",
    profileUpdated: "تم تحديث الملف الشخصي بنجاح",
    navHome: "الرئيسية",
    navMachines: "الأجهزة",
    navWorkouts: "التمارين",
    navClasses: "الحصص",
    navMore: "المزيد",
    language: "اللغة",
    themeMode: "المظهر",
    dark: "داكن",
    light: "فاتح",
    system: "تلقائي",
    membership: "الاشتراك",
    membershipActive: "ساري",
    membershipExpired: "منتهي",
    membershipFrozen: "مجمّد",
    daysRemaining: (days: number) => `متبقي ${days} يوم`,
    noActiveMembership: "لا يوجد اشتراك سارٍ حالياً",
    planName: "نوع الاشتراك",
    startDate: "تاريخ البدء",
    endDate: "تاريخ الانتهاء",
    scanQrEntry: "امسح الرمز عند مدخل الصالة",
    paymentHistory: "سجل المدفوعات",
    noPaymentsFound: "لا توجد مدفوعات مسجلة",
    tndCurrency: (amount: number | string) => `${amount} د.ت`,
    referenceNumber: (ref: string) => `المرجع #${ref}`,
    paid: "مدفوع",
    pending: "قيد المعالجة",
    refunded: "مسترجع",
    methodCash: "نقداً",
    methodCard: "بطاقة بنكية",
    methodD17: "D17",
    methodFlouci: "فلوسي",
    methodOther: "أخرى",
    viewPaymentHistory: "عرض سجل المدفوعات",
    machinesCatalog: "دليل الأجهزة الرياضية",
    searchMachines: "البحث عن جهاز...",
    allCategories: "الكل",
    categoryChest: "الصدر",
    categoryBack: "الظهر",
    categoryLegs: "الأرجل",
    categoryShoulders: "الأكتاف",
    categoryArms: "الذراعين",
    categoryCore: "البطن والوسط",
    categoryCardio: "كارديو",
    machineAvailable: "متاح",
    machineOutOfOrder: "خارج الخدمة",
    howToUse: "طريقة الاستخدام",
    targetMuscles: "العضلات المستهدفة",
    machineDescription: "الوصف",
    listView: "قائمة",
    gridView: "شبكة",
    noMachinesFound: "لم يتم العثور على أجهزة مطابقة للبحث",
    machineDetails: "تفاصيل الجهاز",
    validationRequired: "هذا الحقل مطلوب",
    validationEmail: "يرجى إدخال بريد إلكتروني صحيح",
    validationPasswordLength: "كلمة المرور يجب أن لا تقل عن 6 أحرف",
    validationPasswordMatch: "كلمات المرور غير متطابقة",
    workouts: "التمارين",
    routines: "البرامج",
    history: "السجل",
    records: "الأرقام القياسية",
    activeRoutine: "البرنامج الحالي",
    allRoutines: "كل البرامج",
    createRoutine: "إنشاء برنامج جديد",
    suggestRoutine: "اقتراح برنامج مخصص",
    startWorkout: "بدء التمرين",
    resumeWorkout: "متابعة التمرين",
    workoutInProgress: "تمرين جارٍ حالياً",
    restTime: "وقت الراحة",
    workoutComplete: "تم إكمال التمرين بنجاح!",
    newPersonalRecord: "رقم قياسي جديد!",
    totalVolume: "الحجم الإجمالي",
    setsCompleted: "المجموعات المكتملة",
    estimated1Rm: "أقصى وزن تقديري (1RM)",
    maxWeight: "أقصى وزن",
    saveAndFinish: "حفظ وإنهاء",
    studioClasses: "الحصص الجماعية",
    classSchedule: "جدول الحصص",
    myBookings: "حجوزاتي",
    confirmSpot: "تأكيد الحجز",
    bookedStatus: "مؤكد",
    waitlistStatus: "قائمة الانتظار",
    joinWaitlist: "الانضمام للانتظار",
    cancelBooking: "إلغاء الحجز",
    leaveWaitlist: "مغادرة قائمة الانتظار",
    freeCancellationNotice: "الإلغاء مجاني حتى ساعتين قبل الحصة",
    liveOccupancy: "نسبة الامتلاء الحالية",
    bestTimesToCome: "أفضل أوقات الزيارة",
    receptionTurnstile: "بوابة الدخول",
    checkIn: "تسجيل الدخول للصالة",
    checkOut: "تسجيل الخروج",
    currentlyInGym: "متواجد حالياً بالصالة",
    notCheckedIn: "غير مسجل حالياً",
    turnstileUnlocked: "تم فتح البوابة",
    reportIssue: "الإبلاغ عن عطل",
    reportNote: "صف العطل أو الصيانة المطلوبة...",
    submitReport: "إرسال البلاغ",
    reportSubmitted: "تم إرسال البلاغ لإدارة الصالة.",
    jukeboxPlaylist: "الموسيقى الحية بالصالة",
    nowPlaying: "يتم تشغيله الآن",
    songRequests: "قائمة الأغاني المقترحة",
    requestSong: "اقتراح أغنية",
    songTitle: "اسم الأغنية",
    songArtist: "اسم الفنان",
    votes: "الأصوات",
    streaksAndBadges: "الاستمرارية والشارات",
    currentStreak: "أيام الاستمرارية",
    daysStreak: "أيام",
    graceDaysLeft: "يوم سماح متبقي",
    monthlyVisits: "زيارات هذا الشهر",
    bodyMeasurements: "قياسات الجسم",
    logMeasurement: "تسجيل قياس جديد",
    weight: "الوزن",
    bodyFat: "نسبة الدهون",
    chest: "محيط الصدر",
    waist: "محيط الخصر",
    arm: "محيط الذراع",
    announcements: "الإعلانات والتنبيهات",
    markAllRead: "تحديد الكل كمقروء",
  },
};
