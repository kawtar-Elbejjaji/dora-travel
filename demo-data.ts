// DONNÉES FICTIVES DE DÉMONSTRATION — aucune offre, aucun partenaire, aucun prix ni aucune disponibilité ici n'est réel.
// Les traductions AR/DE sont des brouillons à faire relire avant tout usage public.

export const DEMO_PASSWORD = 'DemoDora#2026'; // dev uniquement
export const L = ['fr', 'en', 'ar', 'de'] as const;
export const names = (a: string[]) => Object.fromEntries(L.map((l, i) => [l, a[i]]));

export const DESTINATIONS = [
  { slug: 'agadir', name: ['Agadir', 'Agadir', 'أكادير', 'Agadir'], lat: 30.4278, lng: -9.5981 },
  { slug: 'taghazout', name: ['Taghazout', 'Taghazout', 'تاغازوت', 'Taghazout'], lat: 30.5446, lng: -9.7096 },
  { slug: 'tafraout', name: ['Tafraout', 'Tafraout', 'تافراوت', 'Tafraout'], lat: 29.7226, lng: -8.9753 }
];
export const CATEGORIES = [
  { slug: 'surf', icon: 'waves', name: ['Surf', 'Surf', 'ركوب الأمواج', 'Surfen'] },
  { slug: 'nature', icon: 'mountain', name: ['Nature & randonnée', 'Nature & hiking', 'طبيعة ومشي', 'Natur & Wandern'] },
  { slug: 'culture', icon: 'landmark', name: ['Culture & artisanat', 'Culture & crafts', 'ثقافة وحرف', 'Kultur & Handwerk'] },
  { slug: 'gastronomie', icon: 'utensils', name: ['Gastronomie', 'Food', 'مأكولات', 'Kulinarik'] },
  { slug: 'bien-etre', icon: 'leaf', name: ['Bien-être', 'Wellness', 'عافية', 'Wellness'] },
  { slug: 'aventure', icon: 'compass', name: ['Aventure', 'Adventure', 'مغامرة', 'Abenteuer'] }
];
export const DESC: Record<string, string[]> = {
  surf: ['Session encadrée sur un spot adapté à votre niveau.', 'Guided session on a spot suited to your level.', 'حصة بإشراف على موقع يناسب مستواك.', 'Betreute Session an einem zu Ihrem Niveau passenden Spot.'],
  nature: ['Sortie guidée dans les paysages du Souss-Massa.', 'Guided outing in the Souss-Massa landscapes.', 'خرجة مؤطرة في مناظر سوس ماسة.', 'Geführte Tour durch die Landschaften des Souss-Massa.'],
  culture: ['Découverte d’un savoir-faire et d’un patrimoine locaux.', 'Discover a local craft and heritage.', 'اكتشاف حرفة وتراث محليين.', 'Entdeckung lokalen Handwerks und Kulturerbes.'],
  gastronomie: ['Atelier culinaire autour des saveurs marocaines.', 'Culinary workshop around Moroccan flavours.', 'ورشة طبخ حول النكهات المغربية.', 'Kochworkshop rund um marokkanische Aromen.'],
  'bien-etre': ['Moment de détente et de ressourcement.', 'A moment of relaxation and renewal.', 'لحظة استرخاء وتجدد.', 'Ein Moment der Entspannung und Erholung.'],
  aventure: ['Activité à sensations avec équipement et briefing sécurité.', 'Thrilling activity with equipment and safety briefing.', 'نشاط مثير مع المعدات وإرشادات السلامة.', 'Actionreiche Aktivität mit Ausrüstung und Sicherheitsbriefing.']
};
export const DEMO_NOTE = ['[DONNÉES FICTIVES — offre de démonstration, non réservable en réel]', '[FICTITIOUS DATA — demo offer, not bookable in real life]', '[بيانات وهمية — عرض تجريبي غير قابل للحجز فعليا]', '[FIKTIVE DATEN — Demo-Angebot, real nicht buchbar]'];
export const INCL = [['Encadrement par un guide', 'Briefing sécurité'], ['Guide supervision', 'Safety briefing'], ['مرافقة مرشد', 'إرشادات السلامة'], ['Begleitung durch Guide', 'Sicherheitsbriefing']];
export const EXCL = [['Transport depuis l’hébergement', 'Pourboires'], ['Transport from accommodation', 'Tips'], ['النقل من مكان الإقامة', 'الإكراميات'], ['Transfer von der Unterkunft', 'Trinkgelder']];
export const POLICY = ['POLITIQUE DÉMO — à définir et valider juridiquement avant lancement.', 'DEMO POLICY — to be defined and legally validated before launch.', 'سياسة تجريبية — يجب تحديدها ومراجعتها قانونيا قبل الإطلاق.', 'DEMO-RICHTLINIE — vor dem Start festzulegen und rechtlich zu prüfen.'];

export const ALL = [0, 1, 2, 3, 4, 5, 6];
export const EXPS = [
  { slug: 'demo-initiation-surf-taghazout', partner: 0, dest: 'taghazout', cat: 'surf', mad: 350, min: 120, cap: 8, lat: 30.5446, lng: -9.7096, t: ['Initiation au surf à Taghazout', 'Surf lesson in Taghazout', 'درس تعلم ركوب الأمواج في تاغازوت', 'Surfkurs in Taghazout'], days: ALL, times: ['09:00', '15:00'] },
  { slug: 'demo-yoga-plage-taghazout', partner: 0, dest: 'taghazout', cat: 'bien-etre', mad: 200, min: 75, cap: 12, lat: 30.5489, lng: -9.7123, t: ['Yoga au lever du soleil sur la plage', 'Sunrise beach yoga', 'يوغا عند شروق الشمس على الشاطئ', 'Sonnenaufgangs-Yoga am Strand'], days: ALL, times: ['07:30'] },
  { slug: 'demo-quad-taghazout', partner: 0, dest: 'taghazout', cat: 'aventure', mad: 600, min: 150, cap: 8, lat: 30.5301, lng: -9.6902, t: ['Balade en quad côtière', 'Coastal quad ride', 'جولة بالكواد على الساحل', 'Küsten-Quadtour'], days: [1, 2, 3, 4, 5, 6], times: ['14:00'] },
  { slug: 'demo-randonnee-paradise-valley', partner: 1, dest: 'agadir', cat: 'nature', mad: 280, min: 240, cap: 10, lat: 30.6012, lng: -9.4355, t: ['Randonnée dans une vallée verdoyante', 'Hike in a green valley', 'مشي في وادٍ أخضر', 'Wanderung in einem grünen Tal'], days: [1, 2, 3, 4, 5, 6], times: ['08:30'] },
  { slug: 'demo-balade-dromadaire', partner: 1, dest: 'agadir', cat: 'aventure', mad: 250, min: 90, cap: 12, lat: 30.3512, lng: -9.6403, t: ['Balade en dromadaire au coucher du soleil', 'Sunset camel ride', 'جولة على الجمال عند الغروب', 'Kamelritt bei Sonnenuntergang'], days: ALL, times: ['17:00'] },
  { slug: 'demo-atelier-argan', partner: 1, dest: 'agadir', cat: 'culture', mad: 180, min: 120, cap: 10, lat: 30.4561, lng: -9.5712, t: ['Atelier de l’argan en coopérative', 'Argan workshop at a cooperative', 'ورشة الأركان في تعاونية', 'Argan-Workshop in einer Kooperative'], days: [1, 2, 3, 4, 5], times: ['10:00'] },
  { slug: 'demo-cours-tajine', partner: 2, dest: 'agadir', cat: 'gastronomie', mad: 420, min: 180, cap: 6, lat: 30.4202, lng: -9.5903, t: ['Cours de cuisine : le tajine', 'Cooking class: tagine', 'درس طبخ: الطاجين', 'Kochkurs: Tajine'], days: [2, 4, 6], times: ['10:00'] },
  { slug: 'demo-hammam-gommage', partner: 2, dest: 'agadir', cat: 'bien-etre', mad: 300, min: 90, cap: 6, lat: 30.4231, lng: -9.5987, t: ['Hammam traditionnel et gommage', 'Traditional hammam & scrub', 'حمام تقليدي مع التقشير', 'Traditionelles Hammam mit Peeling'], days: ALL, times: ['11:00', '16:00'] },
  { slug: 'demo-visite-kasbah', partner: 2, dest: 'agadir', cat: 'culture', mad: 150, min: 120, cap: 15, lat: 30.4437, lng: -9.6372, t: ['Visite guidée de la Kasbah et du front de mer', 'Guided tour of the Kasbah and seafront', 'جولة مرشدة في القصبة والواجهة البحرية', 'Geführte Tour durch Kasbah und Strandpromenade'], days: ALL, times: ['10:00'] },
  { slug: 'demo-randonnee-tafraout', partner: 2, dest: 'tafraout', cat: 'nature', mad: 320, min: 300, cap: 8, lat: 29.7226, lng: -8.9753, t: ['Randonnée dans les paysages rocheux', 'Hike through rocky landscapes', 'مشي وسط المناظر الصخرية', 'Wanderung durch Felslandschaften'], days: [5, 6, 0], times: ['09:00'] }
];
export const PARTNERS = ['Partenaire démo — Surf & Côte (fictif)', 'Partenaire démo — Nature & Terroir (fictif)', 'Partenaire démo — Culture & Saveurs (fictif)'];

