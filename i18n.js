/* ==========================================================================
   SOMNÈVE: EN / FR / ES / PT / DE / AR
   Non-English copy is a machine draft and needs native review.
   English in the static HTML is the source of truth. Translation runs
   after paint and does not hide the page. No hreflang: there are no
   localized URLs. dir=rtl is set only while Arabic is selected.
   ========================================================================== */

(function initSomneveI18n() {
  const SUPPORTED_LANGS = ["en", "fr", "es", "pt", "de", "ar"];
  const RTL_LANGS = new Set(["ar"]);

  const SHOPIFY_LOCALE_MAP = {
    en: "en",
    fr: "fr",
    es: "es",
    pt: "pt-PT",
    de: "de",
    ar: "ar"
  };

  const DICT = {
    en: {
      announce_label: "Announcements",
      announce_founding: "Join by 2 February 2027 for 10% off your first order, once (Founding privilege).",
      announce_duties: "Duties and taxes included.",
      announce_trial: "A 60-night sleep trial on L'Arc and Solis.",
      partner_eyebrow: "03 · Hotels & Spas",
      partner_title: "Hospitality & Ateliers",
      partner_body: "We partner with boutique hotels, spas, and aesthetic clinics to place L'Arc pillows and 670nm bedside lamps in private suites.",
      menu: "Menu",
      nav_collection: "Collection",
      nav_by_need: "By Need",
      nav_materials: "Materials",
      nav_suite: "The Suite",
      nav_faq: "FAQ",
      nav_studio: "Studio",
      nav_compare: "Compare",
      bag: "Bag",
      your_bag: "Your Bag",
      currency_label: "Currency",
      language_label: "Language",
      mobile_nav_collection: "The Collection",
      mobile_nav_by_need: "Shop by Need",
      mobile_nav_materials: "Materials",
      mobile_nav_suite: "The Complete Suite",
      mobile_nav_footer_note: "Europe, the UK, the Middle East and South Africa, the United States, and Canada · Duties included",
      hero_kicker: "Lisbon · Edition I",
      hero_title_html: "Eight Hours of <em>Quiet</em> Care.",
      hero_lead: "Mulberry silk, side sleeper support and warm bedside light.",
      hero_cta_shop: "Shop Edition I",
      hero_cta_suite: "Explore the Complete Suite →",
      hero_sound_on: "Sound",
      hero_sound_off: "Mute",
      hero_sound_on_label: "Play sound",
      hero_sound_off_label: "Mute sound",
      need_eyebrow: "Shop by Need",
      need_title: "What Matters Most Tonight?",
      need_01_kicker: "01 · Side Sleepers",
      need_01_title: "L'Arc Anti-Wrinkle Pillow",
      need_02_kicker: "02 · Hair & Skincare",
      need_02_title: "Nuage 30-momme Silk",
      need_03_kicker: "03 · Lash Extensions",
      need_03_title: "Voile 3D Mask",
      need_04_kicker: "04 · Evening Light",
      need_04_title: "Solis 670nm Circadian Lamp",
      col_eyebrow: "Edition I · Four Essentials",
      col_title: "The Collection",
      col_save_prefix: "Save",
      col_save_suffix: "on the Complete Suite →",
      larc_tagline: "Contoured side-sleeper support · 30-momme silk cover",
      nuage_tagline: "130 GSM Grade-6A silk · French seams",
      voile_tagline: "12 mm soft domes · 4 mm slim sides",
      solis_tagline: "0% blue amber glow · Cordless USB-C",
      silk_bed_title: "Coming soon: The Silk Bed Set",
      silk_bed_line: "Silk sheets and a duvet cover to complete the set. Designed in Lisbon.",
      silk_bed_cta: "Tell me when it arrives",
      silk_robe_title: "Coming soon: The Silk Evening Robe",
      silk_robe_line: "A full-length washable silk and modal lounge robe for quiet evenings at home. Designed in Lisbon to rest beside Nuage and Solis.",
      silk_robe_cta: "Register Robe Interest",
      add_to_bag: "Add to Bag",
      read_more: "Read more",
      read_less: "Read less",
      reach_me: "Tell me when it reaches me",
      tax_incl_vat: "incl. VAT",
      tax_plus_local: "plus local sales tax, duties included",
      proof_eyebrow: "Our Lisbon Studio",
      proof_title: "Why You Feel the Difference.",
      proof_1_title: "36% Heavier Silk",
      proof_1_body: "Woven denser than standard 22-momme silk so it stays cooler and glides over hair and night cream.",
      proof_2_title: "Shaped For Side Sleepers",
      proof_2_body: "Soft lateral cradles cushion your cheek while breathable memory foam supports your neck.",
      proof_3_title: "True Evening Light",
      proof_3_body: "Hand-blown alabaster and travertine with a flicker-free cordless amber glow for 14 nights per charge.",
      compare_toggle: "Compare Full Material Specifications",
      suite_eyebrow: "Complete Edition I · Natural Linen Trunk",
      suite_title: "The Complete Night Ritual Suite",
      suite_copy: "All four Edition I pieces presented in our blind-debossed 1200 gsm natural linen trunk.",
      suite_cta_add: "Add Suite to Bag",
      suite_cta_explore: "Explore Suite",
      trust_1_title: "1 to 4 Day Express",
      trust_1_sub: "Europe, the UK, the Middle East and South Africa · United States · Canada",
      delivery_dispatch: "First dispatch planned for around 26 February 2027",
      trust_2_title: "Duties Included",
      trust_2_sub: "No surprise fees at delivery",
      trust_3_title: "60-Night Sleep Trial",
      trust_3_sub: "On L'Arc Pillow & Solis Lamp",
      trust_4_title: "2-Year Warranty",
      trust_4_sub: "On the Solis Lamp",
      faq_eyebrow: "Good to Know",
      faq_title: "Questions, Answered Simply",
      faq_q1: "Why does 30-momme silk matter compared to standard 22-momme silk?",
      faq_a1: "At 130 GSM, 30-momme Grade-6A mulberry silk holds 36% more silk fiber than standard 22-momme pillowcases. It feels cooler against your face, glides gently over hair and night cream, and lasts through years of gentle washing without thinning.",
      faq_q2: "Will the Voile 3D Mask touch eyelash extensions or feel bulky on your side?",
      faq_a2: "No. Voile uses 12 mm soft fabric domes so you can blink freely without touching your lashes, with slim 4 mm sides that lie flat when you sleep on your side.",
      faq_q3: "Does the Solis 670nm Bedside Lamp work in Europe, the US, Canada, and Dubai?",
      faq_a3: "Yes. Solis is completely cordless and charges with any standard 5V USB-C cable, lasting up to 14 evenings per charge. You never need a plug adapter. Solis ships to Europe, the UK, the Middle East and South Africa for now.",
      faq_q4: "How do international duties, shipping, and the 60-night trial work?",
      faq_a4: "Waitlist early access 1 February 2027. Public launch 2 February 2027. Duties and taxes are included. We ship across Europe, the UK, the Middle East and South Africa. Express courier takes 1 to 4 business days. Shipping is USD 59 to the United States and CAD 79 to Canada, free from USD 500 or CAD 650. Solis and the Complete Suite ship to Europe, the UK, the Middle East and South Africa for now.",
      waitlist_eyebrow: "Edition I · First Production Run",
      waitlist_title: "Private Early Access",
      waitlist_desc: "Waitlist early access 1 February 2027. Public launch 2 February 2027. Join by 2 February 2027 for 10% off your first order, once (Founding privilege). Complimentary gift presentation on Complete Suites.",
      waitlist_email_label: "Email Address",
      waitlist_region_label: "Shipping Region",
      waitlist_note: "Occasional notes only. Never spam.",
      waitlist_cta: "Request Early Access",
      footer_blurb: "Better sleep. Designed in Lisbon. 30-momme mulberry silk, ergonomic pillows, and warm 670nm bedside light.",
      footer_h_edition: "Edition I",
      footer_h_care: "Client Care",
      footer_h_standards: "Our Standards",
      footer_bottom_left: "© 2026 SOMNÈVE · Designed in Lisbon · Europe, the UK, the Middle East and South Africa, the United States, and Canada",
      bag_subtotal_label: "Estimated Subtotal",
      bag_subtotal_note: "Complimentary express shipping · Duties included · 60-night trial.",
      bag_ship_progress: "You are {amount} away from free shipping.",
      bag_ship_unlocked: "Free shipping unlocked.",
      bag_shipping_label: "Shipping",
      bag_shipping_complimentary: "Complimentary",
      bag_shipping_free: "Free shipping",
      bag_duties_included: "Duties included",
      bag_estimated_total: "Estimated total",
      bag_gift_label: "Add a gift note on the cotton card (complimentary)",
      bag_gift_placeholder: "Write a note for the cotton card.",
      bag_ship_else: "Ship to someone else",
      pdp_promise_60: "60-night trial. Free returns with a prepaid label in every box. Duties included.",
      pdp_promise_30: "30-day returns. Free returns with a prepaid label in every box. Duties included.",
      bag_checkout: "Reserve with email",
      bag_empty_title: "Your bag is empty.",
      bag_empty_body: "Explore Edition I to build your evening routine.",
      bag_remove: "Remove",
      bag_upsell_suite_eyebrow: "Complete Your Night · Save {save}",
      bag_upsell_suite_title: "Upgrade to Complete Suite",
      bag_upsell_suite_sub: "All 4 pieces in linen trunk · {price}",
      bag_upsell_suite_btn: "Upgrade",
      bag_upsell_pair_eyebrow: "Often Paired Together",
      bag_upsell_pair_sub: "12 mm zero-lash silk · {price}",
      bag_upsell_pair_btn: "+ Add",
      pdp_duties: "Duties & Express Delivery Included",
      ships_emea_now: "Ships to Europe, the UK, the Middle East and South Africa for now.",
      pdp_finish: "Finish",
      pdp_size: "Specification / Size",
      pdp_acc_specs: "Materials & Specifications",
      pdp_acc_care: "Care & Longevity",
      pdp_acc_shipping: "Shipping & 60-Night Trial",
      pdp_acc_shipping_plain: "Shipping & Returns",
      pdp_pair_eyebrow: "Complete Your Sanctuary",
      pdp_pair_title: "Pair With Edition I",
      pdp_view_details: "View Details",
      toast_lang: "Language updated to English",
      toast_currency: "Prices updated to {currency}",
      toast_added: "Added {name} to bag",
      toast_upgraded: "Upgraded to The Complete Night Ritual Suite",
      toast_empty_bag: "Add a piece to your bag first",
      preparing_checkout: "Preparing Express Checkout…",
      save_word: "Save",
      consent_label: "Your privacy choice",
      consent_title: "A small question before you look around.",
      consent_body: "Nothing is on until you say yes. You can change your mind any time from the footer.",
      consent_analytics: "Analytics",
      consent_analytics_note: "How people move through our pages. Google Analytics and PostHog (EU). No email.",
      consent_marketing: "Marketing",
      consent_marketing_note: "Ad measurement with Meta. No email or phone.",
      consent_decline: "Decline",
      consent_save: "Save",
      consent_accept: "Accept",
      consent_settings: "Cookie settings"
    },

    fr: {
      announce_label: "Annonces",
      announce_founding: "Inscrivez-vous d'ici le 2 février 2027 pour 10% sur votre première commande, une fois (privilège fondateur).",
      announce_duties: "Droits et taxes inclus.",
      announce_trial: "Un essai de 60 nuits sur L'Arc et Solis.",
      partner_eyebrow: "03 · Hôtels et spas",
      partner_title: "Programme partenaires boutiques",
      partner_body: "Nous travaillons avec des spas de luxe, des hôtels, des conciergeries beauté et des boutiques bien-être pour placer les oreillers L'Arc et les lampes de chevet 670 nm dans les chambres privées.",
      menu: "Menu",
      nav_collection: "Collection",
      nav_by_need: "Par Besoin",
      nav_materials: "Matières",
      nav_suite: "Le Coffret",
      nav_faq: "FAQ",
      nav_studio: "Atelier",
      nav_compare: "Comparer",
      bag: "Panier",
      your_bag: "Votre Panier",
      currency_label: "Devise",
      language_label: "Langue",
      mobile_nav_collection: "La Collection",
      mobile_nav_by_need: "Choisir par Besoin",
      mobile_nav_materials: "Matières",
      mobile_nav_suite: "Le Coffret Complet",
      mobile_nav_footer_note: "Europe, le Royaume-Uni, le Moyen-Orient et l'Afrique du Sud, États-Unis et Canada · Droits inclus",
      hero_kicker: "Lisbonne · Édition I",
      hero_title_html: "Huit Heures de Soin <em>Silencieux</em>.",
      hero_lead: "Soie de mûrier, soutien latéral et lumière de chevet chaude.",
      hero_cta_shop: "Découvrir l'Édition I",
      hero_cta_suite: "Explorer le Coffret Complet →",
      hero_sound_on: "Son",
      hero_sound_off: "Muet",
      hero_sound_on_label: "Activer le son",
      hero_sound_off_label: "Couper le son",
      need_eyebrow: "Choisir par Besoin",
      need_title: "Ce Qui Compte Cette Nuit",
      need_01_kicker: "01 · Sur le Côté",
      need_01_title: "L'Arc Anti-Wrinkle Pillow",
      need_02_kicker: "02 · Cheveux & Peau",
      need_02_title: "Taie Nuage 30-momme",
      need_03_kicker: "03 · Extensions de Cils",
      need_03_title: "Masque Voile 3D",
      need_04_kicker: "04 · Lumière du Soir",
      need_04_title: "Solis 670nm Circadian Lamp",
      col_eyebrow: "Édition I · Quatre Essentiels",
      col_title: "La Collection",
      col_save_prefix: "Économisez",
      col_save_suffix: "sur le Coffret Complet →",
      larc_tagline: "Soutien latéral ergonomique · Housse soie 30-momme",
      nuage_tagline: "Soie Grade 6A 130 GSM · Coutures anglaises",
      voile_tagline: "Dômes doux 12 mm · Bords fins 4 mm",
      solis_tagline: "Lueur ambrée 0% bleu · Sans fil USB-C",
      silk_bed_title: "Bientôt: La Parure de Lit en Soie",
      silk_bed_line: "Des draps de soie et une housse de couette pour compléter l'ensemble. Imaginé à Lisbonne.",
      silk_bed_cta: "Dites-moi quand il arrive",
      silk_robe_title: "Bientôt: Le Peignoir de Soie du Soir",
      silk_robe_line: "Un peignoir long en soie et modal, lavable, pour les soirées calmes à la maison. Imaginé à Lisbonne pour se poser près de Nuage et Solis.",
      silk_robe_cta: "Inscrire l'intérêt pour le peignoir",
      add_to_bag: "Ajouter au Panier",
      read_more: "Lire plus",
      read_less: "Lire moins",
      reach_me: "Prévenez-moi quand il arrive",
      tax_incl_vat: "TVA incluse",
      tax_plus_local: "plus taxes locales, droits inclus",
      proof_eyebrow: "Notre Atelier à Lisbonne",
      proof_title: "Pourquoi la Différence Se Sent Dès la Première Nuit.",
      proof_1_title: "36% Plus Dense en Soie",
      proof_1_body: "Tissée plus épaisse que la soie 22 mommes habituelle pour rester fraîche et glisser doucement sur vos soins de nuit.",
      proof_2_title: "Pensé Pour Dormir sur le Côté",
      proof_2_body: "Des courbes latérales souples protègent la joue tandis que la mousse respirante soutient la nuque.",
      proof_3_title: "Une Vraie Lumière du Soir",
      proof_3_body: "Albâtre soufflé à la bouche et travertin adouci avec une lumière ambrée sans scintillement jusqu'à 14 nuits.",
      compare_toggle: "Comparer les Caractéristiques Complètes",
      suite_eyebrow: "Édition I Complète · Coffret en Lin Naturel",
      suite_title: "Le Coffret Rituel de Nuit Complet",
      suite_copy: "Les quatre pièces de l'Édition I présentées dans notre coffret en lin naturel embossé à sec.",
      suite_cta_add: "Ajouter le Coffret",
      suite_cta_explore: "Voir le Coffret",
      trust_1_title: "Express 1 à 4 Jours",
      trust_1_sub: "Europe, le Royaume-Uni, le Moyen-Orient et l'Afrique du Sud · Etats-Unis · Canada",
      delivery_dispatch: "Premier envoi prévu autour du 26 février 2027",
      trust_2_title: "Douanes Incluses",
      trust_2_sub: "Aucun frais caché à la livraison",
      trust_3_title: "Essai 60 Nuits",
      trust_3_sub: "Sur l'Oreiller L'Arc & la Lampe Solis",
      trust_4_title: "Garantie 2 ans",
      trust_4_sub: "Sur la lampe Solis",
      faq_eyebrow: "Bon à Savoir",
      faq_title: "Vos Questions, Simplement",
      faq_q1: "Pourquoi la soie 30 mommes fait-elle la différence face au 22 mommes ?",
      faq_a1: "À 130 GSM, notre soie de mûrier Grade 6A 30 mommes contient 36% de fibres de soie en plus que le 22 mommes standard. Elle est plus fraîche, préserve vos crèmes de nuit et résiste à des années de lavage doux.",
      faq_q2: "Le masque Voile 3D touche-t-il les extensions de cils ?",
      faq_a2: "Non. Voile intègre des dômes souples de 12 mm pour cligner des yeux librement sans contact avec les cils, et des côtés fins de 4 mm pensés pour dormir sur le côté.",
      faq_q3: "La lampe Solis 670nm fonctionne-t-elle en Europe, en Amérique du Nord et à Dubaï ?",
      faq_a3: "Oui. Solis est sans fil et se recharge avec un câble USB-C 5V, jusqu'à 14 soirées par charge. Aucun adaptateur n'est nécessaire. Solis est livré uniquement en Europe, au Royaume-Uni, au Moyen-Orient et en Afrique du Sud pour le moment.",
      faq_q4: "Comment fonctionnent les frais de douane, la livraison et l'essai de 60 nuits ?",
      faq_a4: "Accès liste d'attente le 1 février 2027. Lancement public le 2 février 2027. Droits et taxes inclus. Livraison en Europe, au Royaume-Uni, au Moyen-Orient et en Afrique du Sud en 1 à 4 jours ouvrés. Livraison 59 USD vers les États-Unis et 79 CAD vers le Canada, offerte dès 500 USD ou 650 CAD. Solis et le Coffret Complet sont livrés uniquement en Europe, au Royaume-Uni, au Moyen-Orient et en Afrique du Sud pour le moment.",
      waitlist_eyebrow: "Édition I · Première Série",
      waitlist_title: "Accès Privé Prioritaire",
      waitlist_desc: "Accès anticipé le 1er février 2027. Lancement public le 2 février 2027. Inscrivez-vous d'ici le 2 février 2027 pour 10% sur votre première commande, une fois (privilège fondateur). Coffret cadeau offert sur les Coffrets Complets.",
      waitlist_email_label: "Adresse E-mail",
      waitlist_region_label: "Zone de Livraison",
      waitlist_note: "Quelques lettres choisies uniquement. Jamais de spam.",
      waitlist_cta: "Demander l'Accès Privé",
      footer_blurb: "Un sommeil plus doux, imaginé à Lisbonne. Soie de mûrier 30 mommes, oreiller ergonomique et lumière de chevet ambrée 670nm.",
      footer_h_edition: "Édition I",
      footer_h_care: "Service Client",
      footer_h_standards: "Nos Standards",
      footer_bottom_left: "© 2026 SOMNÈVE · Imaginé à Lisbonne · Europe, le Royaume-Uni, le Moyen-Orient et l'Afrique du Sud, États-Unis et Canada",
      bag_subtotal_label: "Sous-total Estimé",
      bag_subtotal_note: "Livraison express offerte · Douanes incluses · Essai 60 nuits.",
      bag_ship_progress: "Plus que {amount} pour la livraison offerte.",
      bag_ship_unlocked: "Livraison offerte atteinte.",
      bag_shipping_label: "Livraison",
      bag_shipping_complimentary: "Offerte",
      bag_shipping_free: "Livraison offerte",
      bag_duties_included: "Droits inclus",
      bag_estimated_total: "Total estimé",
      bag_gift_label: "Ajouter un mot sur la carte en coton (offert)",
      bag_gift_placeholder: "Écrivez un mot pour la carte en coton.",
      bag_ship_else: "Envoyer à quelqu'un d'autre",
      pdp_promise_60: "Essai de 60 nuits. Retours offerts avec une étiquette prépayée dans chaque boîte. Droits inclus.",
      pdp_promise_30: "Retours sous 30 jours. Retours offerts avec une étiquette prépayée dans chaque boîte. Droits inclus.",
      bag_checkout: "Réserver par e-mail",
      bag_empty_title: "Votre panier est vide.",
      bag_empty_body: "Découvrez l'Édition I pour composer votre rituel du soir.",
      bag_remove: "Retirer",
      bag_upsell_suite_eyebrow: "Complétez Votre Nuit · Économisez {save}",
      bag_upsell_suite_title: "Passer au Coffret Complet",
      bag_upsell_suite_sub: "Les 4 pièces en coffret lin · {price}",
      bag_upsell_suite_btn: "Choisir",
      bag_upsell_pair_eyebrow: "Souvent Associés",
      bag_upsell_pair_sub: "Soie 30-momme zéro pression cils · {price}",
      bag_upsell_pair_btn: "+ Ajouter",
      pdp_duties: "Droits de Douane & Livraison Express Inclus",
      ships_emea_now: "Livraison en Europe, au Royaume-Uni, au Moyen-Orient et en Afrique du Sud pour le moment.",
      pdp_finish: "Finition",
      pdp_size: "Format / Taille",
      pdp_acc_specs: "Matières & Caractéristiques",
      pdp_acc_care: "Entretien & Durabilité",
      pdp_acc_shipping: "Livraison & Essai 60 Nuits",
      pdp_acc_shipping_plain: "Livraison & Retours",
      pdp_pair_eyebrow: "Complétez Votre Chambre",
      pdp_pair_title: "Associer à l'Édition I",
      pdp_view_details: "Voir la Pièce",
      toast_lang: "Langue mise à jour en français",
      toast_currency: "Prix affichés en {currency}",
      toast_added: "{name} ajouté au panier",
      toast_upgraded: "Mis à jour vers Le Coffret Complet",
      toast_empty_bag: "Ajoutez d'abord une pièce à votre panier",
      preparing_checkout: "Préparation du paiement express…",
      save_word: "Économisez",
      consent_label: "Votre choix de confidentialité",
      consent_title: "Une petite question avant de regarder.",
      consent_body: "Rien n'est actif sans votre oui. Vous pouvez changer d'avis à tout moment depuis le pied de page.",
      consent_analytics: "Analytique",
      consent_analytics_note: "Comment on parcourt nos pages. Google Analytics et PostHog (UE). Aucun e-mail.",
      consent_marketing: "Marketing",
      consent_marketing_note: "Mesure des publicités Meta. Aucun e-mail ni téléphone.",
      consent_decline: "Refuser",
      consent_save: "Enregistrer",
      consent_accept: "Accepter",
      consent_settings: "Réglages des cookies"
    },

    es: {
      announce_label: "Anuncios",
      announce_founding: "Únete hasta el 2 de febrero de 2027 para un 10% en tu primer pedido, una vez (privilegio fundador).",
      announce_duties: "Impuestos y aranceles incluidos.",
      announce_trial: "Una prueba de 60 noches en L'Arc y Solis.",
      partner_eyebrow: "03 · Hoteles y spas",
      partner_title: "Programa de socios boutique",
      partner_body: "Trabajamos con spas de lujo, hoteles, concierges de belleza y boutiques de bienestar para colocar las almohadas L'Arc y las lámparas de mesilla de 670 nm en habitaciones privadas.",
      menu: "Menú",
      nav_collection: "Colección",
      nav_by_need: "Por Necesidad",
      nav_materials: "Materiales",
      nav_suite: "El Set",
      nav_faq: "FAQ",
      nav_studio: "Estudio",
      nav_compare: "Comparar",
      bag: "Bolsa",
      your_bag: "Tu Bolsa",
      currency_label: "Moneda",
      language_label: "Idioma",
      mobile_nav_collection: "La Colección",
      mobile_nav_by_need: "Comprar por Necesidad",
      mobile_nav_materials: "Materiales",
      mobile_nav_suite: "El Set Completo",
      mobile_nav_footer_note: "Europa, el Reino Unido, Oriente Medio y Sudáfrica, Estados Unidos y Canadá · Impuestos incluidos",
      hero_kicker: "Lisboa · Edición I",
      hero_title_html: "Ocho Horas de Cuidado <em>Sereno</em>.",
      hero_lead: "Seda de morera, apoyo lateral y luz de cabecera cálida.",
      hero_cta_shop: "Explorar Edición I",
      hero_cta_suite: "Ver el Set Completo →",
      hero_sound_on: "Sonido",
      hero_sound_off: "Silencio",
      hero_sound_on_label: "Activar el sonido",
      hero_sound_off_label: "Silenciar",
      need_eyebrow: "Comprar por Necesidad",
      need_title: "¿Qué Importa Más Esta Noche?",
      need_01_kicker: "01 · Dormir de Lado",
      need_01_title: "L'Arc Anti-Wrinkle Pillow",
      need_02_kicker: "02 · Cabello y Piel",
      need_02_title: "Funda Nuage 30-momme",
      need_03_kicker: "03 · Pestañas",
      need_03_title: "Antifaz Voile 3D",
      need_04_kicker: "04 · Luz Nocturna",
      need_04_title: "Solis 670nm Circadian Lamp",
      col_eyebrow: "Edición I · Cuatro Esenciales",
      col_title: "La Colección",
      col_save_prefix: "Ahorra",
      col_save_suffix: "con el Set Completo →",
      larc_tagline: "Soporte lateral ergonómico · Funda de seda 30-momme",
      nuage_tagline: "Seda Grado 6A 130 GSM · Costuras francesas",
      voile_tagline: "Cúpulas suaves de 12 mm · Laterales de 4 mm",
      solis_tagline: "Luz ámbar 0% azul · Sin cables USB-C",
      silk_bed_title: "Pronto: El Juego de Cama de Seda",
      silk_bed_line: "Sábanas de seda y una funda de edredón para completar el conjunto. Diseñado en Lisboa.",
      silk_bed_cta: "Avísenme cuando llegue",
      silk_robe_title: "Pronto: La Bata de Seda de Noche",
      silk_robe_line: "Una bata larga de seda y modal, lavable, para tardes tranquilas en casa. Diseñada en Lisboa para descansar junto a Nuage y Solis.",
      silk_robe_cta: "Registrar interés en la bata",
      add_to_bag: "Añadir a la Bolsa",
      read_more: "Leer más",
      read_less: "Leer menos",
      reach_me: "Avísenme cuando llegue",
      tax_incl_vat: "IVA incluido",
      tax_plus_local: "más impuestos locales, aranceles incluidos",
      proof_eyebrow: "Nuestro Estudio en Lisboa",
      proof_title: "Por Qué Se Nota la Diferencia.",
      proof_1_title: "36% Más Seda Pura",
      proof_1_body: "Tejida con mayor densidad que la seda estándar de 22 mommes para mantenerse fresca y respetar tu rutina de noche.",
      proof_2_title: "Diseñada Para Dormir de Lado",
      proof_2_body: "Sus curvas laterales suaves acogen la mejilla mientras la espuma viscoelástica sostiene el cuello.",
      proof_3_title: "Luz de Noche Real",
      proof_3_body: "Alabastro soplado a mano y travertino natural con brillo ámbar sin parpadeos hasta 14 noches por carga.",
      compare_toggle: "Comparar Especificaciones Completas",
      suite_eyebrow: "Edición I Completa · Baúl de Lino Natural",
      suite_title: "El Set Completo de Ritual Nocturno",
      suite_copy: "Las cuatro piezas de la Edición I presentadas en nuestro estuche de lino natural grabado en seco.",
      suite_cta_add: "Añadir Set Completo",
      suite_cta_explore: "Explorar el Set",
      trust_1_title: "Exprés 1 a 4 Días",
      trust_1_sub: "Europa, el Reino Unido, Oriente Medio y Sudáfrica · Estados Unidos · Canada",
      delivery_dispatch: "Primer envío previsto alrededor del 26 de febrero de 2027",
      trust_2_title: "Aduanas Incluidas",
      trust_2_sub: "Sin cargos sorpresa al recibir",
      trust_3_title: "Prueba de 60 Noches",
      trust_3_sub: "En Almohada L'Arc y Lámpara Solis",
      trust_4_title: "Garantía de 2 años",
      trust_4_sub: "En la lámpara Solis",
      faq_eyebrow: "Bueno Saber",
      faq_title: "Preguntas, Respuestas Claras",
      faq_q1: "¿Por qué importa la seda de 30 mommes frente a la de 22 mommes?",
      faq_a1: "Con 130 GSM, nuestra seda de morera Grado 6A de 30 mommes contiene un 36% más de fibra que una funda de 22 mommes. Es más fresca, suave con tus cremas nocturnas y resiste años de lavado delicado.",
      faq_q2: "¿El antifaz Voile 3D roza las extensiones de pestañas?",
      faq_a2: "No. Voile incorpora cúpulas suaves de 12 mm para parpadear libremente sin tocar las pestañas, y laterales finos de 4 mm para dormir de lado.",
      faq_q3: "¿Funciona la lámpara Solis 670nm en Europa, América y Dubái?",
      faq_a3: "Sí. Solis es inalámbrica y se recarga con cualquier cable USB-C de 5V, hasta 14 noches por carga. No hace falta un adaptador. Solis se envía solo a Europa, el Reino Unido, Oriente Medio y Sudáfrica por ahora.",
      faq_q4: "¿Cómo funcionan las aduanas, el envío y la prueba de 60 noches?",
      faq_a4: "Acceso anticipado el 1 de febrero de 2027. Lanzamiento público el 2 de febrero de 2027. Impuestos incluidos. Enviamos a Europa, el Reino Unido, Oriente Medio y Sudáfrica en 1 a 4 días laborables. El envío es 59 USD a Estados Unidos y 79 CAD a Canadá, gratis desde 500 USD o 650 CAD. Solis y el Conjunto Completo se envían solo a Europa, el Reino Unido, Oriente Medio y Sudáfrica por ahora.",
      waitlist_eyebrow: "Edición I · Primera Producción",
      waitlist_title: "Acceso Privado Anticipado",
      waitlist_desc: "Acceso anticipado el 1 de febrero de 2027. Lanzamiento público el 2 de febrero de 2027. Únete hasta el 2 de febrero de 2027 para un 10% en tu primer pedido, una vez (privilegio fundador). Presentación de regalo de cortesía en Sets Completos.",
      waitlist_email_label: "Correo Electrónico",
      waitlist_region_label: "Región de Envío",
      waitlist_note: "Solo avisos seleccionados. Nunca spam.",
      waitlist_cta: "Solicitar Acceso",
      footer_blurb: "Un descanso más sereno, diseñado en Lisboa. Seda de morera 30 mommes, almohadas ergonómicas y luz ámbar 670nm.",
      footer_h_edition: "Edición I",
      footer_h_care: "Atención al Cliente",
      footer_h_standards: "Nuestros Estándares",
      footer_bottom_left: "© 2026 SOMNÈVE · Diseñado en Lisboa · Europa, el Reino Unido, Oriente Medio y Sudáfrica, Estados Unidos y Canadá",
      bag_subtotal_label: "Subtotal Estimado",
      bag_subtotal_note: "Envío exprés gratuito · Aduanas incluidas · Prueba de 60 noches.",
      bag_ship_progress: "Te faltan {amount} para el envío gratuito.",
      bag_ship_unlocked: "Envío gratuito desbloqueado.",
      bag_shipping_label: "Envío",
      bag_shipping_complimentary: "De cortesía",
      bag_shipping_free: "Envío gratuito",
      bag_duties_included: "Aranceles incluidos",
      bag_estimated_total: "Total estimado",
      bag_gift_label: "Añadir una nota en la tarjeta de algodón (de cortesía)",
      bag_gift_placeholder: "Escribe una nota para la tarjeta de algodón.",
      bag_ship_else: "Enviar a otra persona",
      pdp_promise_60: "Prueba de 60 noches. Devoluciones gratuitas con una etiqueta prepagada en cada caja. Aranceles incluidos.",
      pdp_promise_30: "Devoluciones en 30 días. Devoluciones gratuitas con una etiqueta prepagada en cada caja. Aranceles incluidos.",
      bag_checkout: "Reservar con el correo",
      bag_empty_title: "Tu bolsa está vacía.",
      bag_empty_body: "Explora la Edición I para crear tu rutina nocturna.",
      bag_remove: "Quitar",
      bag_upsell_suite_eyebrow: "Completa Tu Noche · Ahorra {save}",
      bag_upsell_suite_title: "Cambiar al Set Completo",
      bag_upsell_suite_sub: "Las 4 piezas en estuche de lino · {price}",
      bag_upsell_suite_btn: "Mejorar",
      bag_upsell_pair_eyebrow: "Suelen Combinarse",
      bag_upsell_pair_sub: "Seda 30-momme sin presión en pestañas · {price}",
      bag_upsell_pair_btn: "+ Añadir",
      pdp_duties: "Aduanas y Envío Exprés Incluidos",
      ships_emea_now: "Envío a Europa, el Reino Unido, Oriente Medio y Sudáfrica por ahora.",
      pdp_finish: "Acabado",
      pdp_size: "Formato / Medida",
      pdp_acc_specs: "Materiales y Especificaciones",
      pdp_acc_care: "Cuidado y Durabilidad",
      pdp_acc_shipping: "Envío y Prueba de 60 Noches",
      pdp_acc_shipping_plain: "Envío y devoluciones",
      pdp_pair_eyebrow: "Completa Tu Descanso",
      pdp_pair_title: "Combina Con Edición I",
      pdp_view_details: "Ver Detalles",
      toast_lang: "Idioma actualizado a español",
      toast_currency: "Precios actualizados a {currency}",
      toast_added: "Añadido {name} a tu bolsa",
      toast_upgraded: "Actualizado al Set Completo",
      toast_empty_bag: "Añade una pieza a tu bolsa primero",
      preparing_checkout: "Preparando pago exprés…",
      save_word: "Ahorra",
      consent_label: "Tu elección de privacidad",
      consent_title: "Una pregunta breve antes de mirar.",
      consent_body: "Nada se activa si no dices que sí. Puedes cambiar de idea cuando quieras desde el pie de página.",
      consent_analytics: "Analítica",
      consent_analytics_note: "Cómo se mueven las personas por nuestras páginas. Google Analytics y PostHog (UE). Sin correo.",
      consent_marketing: "Marketing",
      consent_marketing_note: "Medición de anuncios de Meta. Sin correo ni teléfono.",
      consent_decline: "Rechazar",
      consent_save: "Guardar",
      consent_accept: "Aceptar",
      consent_settings: "Ajustes de cookies"
    },

    pt: {
      announce_label: "Anúncios",
      announce_founding: "Até 2 de fevereiro de 2027, 10% na primeira encomenda, uma vez (privilégio fundador).",
      announce_duties: "Impostos incluídos.",
      announce_trial: "Um teste de 60 noites em L'Arc e Solis.",
      partner_eyebrow: "03 · Hotéis e spas",
      partner_title: "Programa de parceiros boutique",
      partner_body: "Trabalhamos com spas de luxo, hotéis, concierges de beleza e boutiques de bem-estar para colocar as almofadas L'Arc e os candeeiros de cabeceira de 670 nm em quartos privados.",
      menu: "Menu",
      nav_collection: "Coleção",
      nav_by_need: "Por Objetivo",
      nav_materials: "Materiais",
      nav_suite: "O Conjunto",
      nav_faq: "FAQ",
      nav_studio: "Ateliê",
      nav_compare: "Comparar",
      bag: "Saco",
      your_bag: "O Seu Saco",
      currency_label: "Moeda",
      language_label: "Idioma",
      mobile_nav_collection: "A Coleção",
      mobile_nav_by_need: "Escolher por Objetivo",
      mobile_nav_materials: "Materiais",
      mobile_nav_suite: "O Conjunto Completo",
      mobile_nav_footer_note: "Europa, o Reino Unido, o Médio Oriente e a África do Sul, Estados Unidos e Canadá · Impostos incluídos",
      hero_kicker: "Lisboa · Edição I",
      hero_title_html: "Oito Horas de Cuidado <em>Sereno</em>.",
      hero_lead: "Seda de amoreira, apoio lateral e luz de cabeceira quente.",
      hero_cta_shop: "Explorar Edição I",
      hero_cta_suite: "Ver o Conjunto Completo →",
      hero_sound_on: "Som",
      hero_sound_off: "Mudo",
      hero_sound_on_label: "Ativar o som",
      hero_sound_off_label: "Silenciar",
      need_eyebrow: "Escolher por Objetivo",
      need_title: "O Que Importa Mais Esta Noite?",
      need_01_kicker: "01 · Dormir de Lado",
      need_01_title: "L'Arc Anti-Wrinkle Pillow",
      need_02_kicker: "02 · Cabelo e Pele",
      need_02_title: "Fronha Nuage 30-momme",
      need_03_kicker: "03 · Pestanas",
      need_03_title: "Máscara Voile 3D",
      need_04_kicker: "04 · Luz de Noite",
      need_04_title: "Solis 670nm Circadian Lamp",
      col_eyebrow: "Edição I · Quatro Essenciais",
      col_title: "A Coleção",
      col_save_prefix: "Poupe",
      col_save_suffix: "no Conjunto Completo →",
      larc_tagline: "Apoio lateral ergonómico · Fronha de seda 30-momme",
      nuage_tagline: "Seda Grau 6A 130 GSM · Costuras francesas",
      voile_tagline: "Cúpulas suaves de 12 mm · Laterais de 4 mm",
      solis_tagline: "Luz âmbar 0% azul · Sem fios USB-C",
      silk_bed_title: "Em breve: O Conjunto de Cama em Seda",
      silk_bed_line: "Lençóis de seda e uma capa de edredão para completar o conjunto. Desenhado em Lisboa.",
      silk_bed_cta: "Avisem-me quando chegar",
      silk_robe_title: "Em breve: O Robe de Noite em Seda",
      silk_robe_line: "Um robe comprido de seda e modal, lavável, para noites tranquilas em casa. Desenhado em Lisboa para ficar junto de Nuage e Solis.",
      silk_robe_cta: "Registar interesse no robe",
      add_to_bag: "Adicionar ao Saco",
      read_more: "Ler mais",
      read_less: "Ler menos",
      reach_me: "Avisem-me quando chegar",
      tax_incl_vat: "IVA incluído",
      tax_plus_local: "mais impostos locais, taxas incluídas",
      proof_eyebrow: "O Nosso Ateliê em Lisboa",
      proof_title: "Porque Sente a Diferença.",
      proof_1_title: "36% Mais Seda Pura",
      proof_1_body: "Tecida mais densa do que a seda comum de 22 mommes para manter o frescor e preservar os seus cuidados noturnos.",
      proof_2_title: "Pensada Para Dormir de Lado",
      proof_2_body: "Curvas laterais suaves acolhem o rosto enquanto a espuma respirável apoia o pescoço.",
      proof_3_title: "Luz Verdadeira de Final de Dia",
      proof_3_body: "Alabastro soprado à mão e travertino natural com luz âmbar sem cintilação até 14 noites por carga.",
      compare_toggle: "Comparar Especificações Completas",
      suite_eyebrow: "Edição I Completa · Caixa em Linho Natural",
      suite_title: "O Conjunto Completo de Ritual Noturno",
      suite_copy: "As quatro peças da Edição I apresentadas na nossa caixa em linho natural gravada a seco.",
      suite_cta_add: "Adicionar Conjunto",
      suite_cta_explore: "Explorar Conjunto",
      trust_1_title: "Expresso 1 a 4 Dias",
      trust_1_sub: "Europa, o Reino Unido, o Médio Oriente e a África do Sul · Estados Unidos · Canada",
      delivery_dispatch: "Primeiro envio previsto por volta de 26 de fevereiro de 2027",
      trust_2_title: "Taxas Incluídas",
      trust_2_sub: "Sem surpresas na entrega",
      trust_3_title: "Teste de 60 Noites",
      trust_3_sub: "Na Almofada L'Arc e Candeeiro Solis",
      trust_4_title: "Garantia de 2 anos",
      trust_4_sub: "Na lâmpada Solis",
      faq_eyebrow: "Bom Saber",
      faq_title: "Perguntas, Respostas Simples",
      faq_q1: "Porque importa a seda de 30 mommes face à de 22 mommes?",
      faq_a1: "Com 130 GSM, a nossa seda de amoreira Grau 6A de 30 mommes tem 36% mais fibra do que fronhas de 22 mommes. É mais fresca, protege o cabelo e os cremes noturnos e dura anos.",
      faq_q2: "A máscara Voile 3D toca em extensões de pestanas?",
      faq_a2: "Não. A Voile tem cúpulas suaves de 12 mm para pestanejar livremente sem tocar nas pestanas e laterais finas de 4 mm para dormir de lado.",
      faq_q3: "O candeeiro Solis 670nm funciona na Europa, América e Dubai?",
      faq_a3: "Sim. O Solis é sem fios e carrega com qualquer cabo USB-C 5V, até 14 noites por carga. Não precisa de adaptador. O Solis envia-se apenas para a Europa, o Reino Unido, o Médio Oriente e a África do Sul por agora.",
      faq_q4: "Como funcionam as taxas alfandegárias, o envio e o teste de 60 noites?",
      faq_a4: "Acesso antecipado a 1 de fevereiro de 2027. Lançamento público a 2 de fevereiro de 2027. Impostos incluídos. Enviamos para a Europa, o Reino Unido, o Médio Oriente e a África do Sul em 1 a 4 dias úteis. "
        + "O envio é 59 USD para os Estados Unidos e 79 CAD para o Canadá, grátis a partir de 500 USD ou 650 CAD. O Solis e o Conjunto Completo enviam-se apenas para a Europa, o Reino Unido, o Médio Oriente e a África do Sul por agora.",
      waitlist_eyebrow: "Edição I · Primeira Produção",
      waitlist_title: "Acesso Privado Antecipado",
      waitlist_desc: "Acesso antecipado a 1 de fevereiro de 2027. Lançamento público a 2 de fevereiro de 2027. Até 2 de fevereiro de 2027, 10% na primeira encomenda, uma vez (privilégio fundador). Embalagem de oferta nos Conjuntos Completos.",
      waitlist_email_label: "Endereço de Email",
      waitlist_region_label: "Região de Envio",
      waitlist_note: "Apenas notas escolhidas. Nunca spam.",
      waitlist_cta: "Pedir Acesso Privado",
      footer_blurb: "Dormir melhor, desenhado em Lisboa. Seda de amoreira 30 mommes, almofadas ergonómicas e luz âmbar 670nm.",
      footer_h_edition: "Edição I",
      footer_h_care: "Apoio ao Cliente",
      footer_h_standards: "Os Nossos Padrões",
      footer_bottom_left: "© 2026 SOMNÈVE · Desenhado em Lisboa · Europa, o Reino Unido, o Médio Oriente e a África do Sul, Estados Unidos e Canadá",
      bag_subtotal_label: "Subtotal Estimado",
      bag_subtotal_note: "Envio expresso gratuito · Taxas incluídas · Teste de 60 noites.",
      bag_ship_progress: "Faltam {amount} para o envio gratuito.",
      bag_ship_unlocked: "Envio gratuito desbloqueado.",
      bag_shipping_label: "Envio",
      bag_shipping_complimentary: "Oferta da casa",
      bag_shipping_free: "Envio gratuito",
      bag_duties_included: "Taxas incluídas",
      bag_estimated_total: "Total estimado",
      bag_gift_label: "Acrescentar uma nota no cartão de algodão (oferta)",
      bag_gift_placeholder: "Escreva uma nota para o cartão de algodão.",
      bag_ship_else: "Enviar para outra pessoa",
      pdp_promise_60: "Teste de 60 noites. Devoluções gratuitas com uma etiqueta pré-paga em cada caixa. Taxas incluídas.",
      pdp_promise_30: "Devoluções em 30 dias. Devoluções gratuitas com uma etiqueta pré-paga em cada caixa. Taxas incluídas.",
      bag_checkout: "Reservar por e-mail",
      bag_empty_title: "O seu saco está vazio.",
      bag_empty_body: "Explore a Edição I para criar o seu ritual noturno.",
      bag_remove: "Remover",
      bag_upsell_suite_eyebrow: "Complete a Sua Noite · Poupe {save}",
      bag_upsell_suite_title: "Mudar para Conjunto Completo",
      bag_upsell_suite_sub: "As 4 peças em caixa de linho · {price}",
      bag_upsell_suite_btn: "Atualizar",
      bag_upsell_pair_eyebrow: "Frequentemente Combinados",
      bag_upsell_pair_sub: "Seda 30-momme sem pressão nas pestanas · {price}",
      bag_upsell_pair_btn: "+ Juntar",
      pdp_duties: "Taxas e Envio Expresso Incluídos",
      ships_emea_now: "Envio para a Europa, o Reino Unido, o Médio Oriente e a África do Sul por agora.",
      pdp_finish: "Acabamento",
      pdp_size: "Formato / Tamanho",
      pdp_acc_specs: "Materiais e Especificações",
      pdp_acc_care: "Cuidados e Longevidade",
      pdp_acc_shipping: "Envio e Teste de 60 Noites",
      pdp_acc_shipping_plain: "Envio e devoluções",
      pdp_pair_eyebrow: "Complete o Seu Quarto",
      pdp_pair_title: "Combine Com a Edição I",
      pdp_view_details: "Ver Detalhes",
      toast_lang: "Idioma atualizado para português",
      toast_currency: "Preços atualizados para {currency}",
      toast_added: "{name} adicionado ao saco",
      toast_upgraded: "Atualizado para o Conjunto Completo",
      toast_empty_bag: "Adicione primeiro uma peça ao seu saco",
      preparing_checkout: "A preparar checkout expresso…",
      save_word: "Poupe",
      consent_label: "A sua escolha de privacidade",
      consent_title: "Uma pergunta breve antes de olhar.",
      consent_body: "Nada fica ativo sem o seu sim. Pode mudar de ideias quando quiser, no rodapé.",
      consent_analytics: "Analítica",
      consent_analytics_note: "Como as pessoas percorrem as nossas páginas. Google Analytics e PostHog (UE). Sem email.",
      consent_marketing: "Marketing",
      consent_marketing_note: "Medição de anúncios da Meta. Sem email nem telefone.",
      consent_decline: "Recusar",
      consent_save: "Guardar",
      consent_accept: "Aceitar",
      consent_settings: "Definições de cookies"
    },

    de: {
      announce_label: "Hinweise",
      announce_founding: "Melden Sie sich bis zum 2. Februar 2027 an und erhalten Sie 10% auf Ihre erste Bestellung, einmal (Gründerprivileg).",
      announce_duties: "Zölle und Steuern inklusive.",
      announce_trial: "Eine 60-Nächte-Probe für L'Arc und Solis.",
      partner_eyebrow: "03 · Hotels und Spas",
      partner_title: "Boutique-Partnerprogramm",
      partner_body: "Wir arbeiten mit Luxus-Spas, Hotels, Beauty-Concierges und Wellness-Boutiquen, um L'Arc-Kissen und 670-nm-Nachttischlampen in privaten Zimmern zu platzieren.",
      menu: "Menü",
      nav_collection: "Kollektion",
      nav_by_need: "Nach Bedarf",
      nav_materials: "Materialien",
      nav_suite: "Das Set",
      nav_faq: "FAQ",
      nav_studio: "Atelier",
      nav_compare: "Vergleich",
      bag: "Tasche",
      your_bag: "Ihre Tasche",
      currency_label: "Währung",
      language_label: "Sprache",
      mobile_nav_collection: "Die Kollektion",
      mobile_nav_by_need: "Nach Bedarf wählen",
      mobile_nav_materials: "Materialien",
      mobile_nav_suite: "Das Komplett-Set",
      mobile_nav_footer_note: "Europa, das Vereinigte Königreich, der Nahe Osten und Südafrika, Vereinigte Staaten und Kanada · Zölle inklusive",
      hero_kicker: "Lissabon · Edition I",
      hero_title_html: "Acht Stunden <em>stille</em> Pflege.",
      hero_lead: "Maulbeerseide, Seitenlage und warmes Licht am Bett.",
      hero_cta_shop: "Edition I entdecken",
      hero_cta_suite: "Komplett-Set ansehen →",
      hero_sound_on: "Ton",
      hero_sound_off: "Stumm",
      hero_sound_on_label: "Ton einschalten",
      hero_sound_off_label: "Ton stummschalten",
      need_eyebrow: "Nach Bedarf wählen",
      need_title: "Was Zählt Heute Nacht?",
      need_01_kicker: "01 · Seitenschläfer",
      need_01_title: "L'Arc Anti-Wrinkle Pillow",
      need_02_kicker: "02 · Haar & Haut",
      need_02_title: "Nuage 30-momme Seide",
      need_03_kicker: "03 · Wimpern",
      need_03_title: "Voile 3D Maske",
      need_04_kicker: "04 · Abendlicht",
      need_04_title: "Solis 670nm Circadian Lamp",
      col_eyebrow: "Edition I · Vier Essentials",
      col_title: "Die Kollektion",
      col_save_prefix: "Sparen Sie",
      col_save_suffix: "mit dem Komplett-Set →",
      larc_tagline: "Seitenschläfer-Kontur · 30-momme Seidenbezug",
      nuage_tagline: "130 GSM Grade-6A Seide · Französische Nähte",
      voile_tagline: "12 mm Augenkuppeln · 4 mm flache Seiten",
      solis_tagline: "0% Blaulicht Amber · Kabellos USB-C",
      silk_bed_title: "Demnächst: Das Seidenbettset",
      silk_bed_line: "Seidenlaken und ein Bettbezug, um das Set zu vervollständigen. Entworfen in Lissabon.",
      silk_bed_cta: "Sagen Sie mir, wenn es ankommt",
      silk_robe_title: "Demnächst: Der Seidene Hausmantel",
      silk_robe_line: "Ein langer waschbarer Hausmantel aus Seide und Modal für ruhige Abende zu Hause. Entworfen in Lissabon, um neben Nuage und Solis zu ruhen.",
      silk_robe_cta: "Interesse am Mantel vormerken",
      add_to_bag: "In die Tasche",
      read_more: "Mehr lesen",
      read_less: "Weniger anzeigen",
      reach_me: "Sagt mir Bescheid, wenn es ankommt",
      tax_incl_vat: "inkl. MwSt.",
      tax_plus_local: "zuzüglich lokaler Steuer, Zölle inklusive",
      proof_eyebrow: "Unser Studio in Lissabon",
      proof_title: "Warum Sie den Unterschied Spüren.",
      proof_1_title: "36% Schwerere Seide",
      proof_1_body: "Dichter gewebt als übliche 22-Momme-Seide, damit sie kühler bleibt und sanft über Haar und Nachtpflege gleitet.",
      proof_2_title: "Geformt Für Seitenschläfer",
      proof_2_body: "Weiche seitliche Mulden entlasten die Wange, während atmungsaktiver Schaum den Nacken stützt.",
      proof_3_title: "Echtes Abendlicht",
      proof_3_body: "Mundgeblasenes Alabasterglas und Travertin mit flimmerfreiem Amber-Licht für bis zu 14 Abende pro Ladung.",
      compare_toggle: "Alle Materialdaten vergleichen",
      suite_eyebrow: "Komplette Edition I · Naturleinen-Schatulle",
      suite_title: "Das Komplette Nacht-Ritual-Set",
      suite_copy: "Alle vier Stücke der Edition I in unserer blindgeprägten 1200-gsm-Naturleinenbox.",
      suite_cta_add: "Set in die Tasche",
      suite_cta_explore: "Set ansehen",
      trust_1_title: "1 bis 4 Tage Express",
      trust_1_sub: "Europa, Vereinigtes Königreich, Naher Osten und Südafrika · Vereinigte Staaten · Kanada",
      delivery_dispatch: "Erster Versand geplant um den 26. Februar 2027",
      trust_2_title: "Zölle Inklusive",
      trust_2_sub: "Keine unerwarteten Gebühren",
      trust_3_title: "60 Nächte testen",
      trust_3_sub: "Auf L'Arc Kissen & Solis Lampe",
      trust_4_title: "2 Jahre Garantie",
      trust_4_sub: "Für die Solis Lampe",
      faq_eyebrow: "Gut zu Wissen",
      faq_title: "Fragen, Klar Beantwortet",
      faq_q1: "Warum macht 30-Momme-Seide im Vergleich zu 22-Momme-Seide einen Unterschied?",
      faq_a1: "Mit 130 GSM enthält unsere Grade-6A-Maulbeerseide in 30 Momme 36% mehr reine Seidenfaser als Standard-22-Momme. Sie liegt kühler auf der Haut, schont Haar und Pflege und bleibt über Jahre dicht.",
      faq_q2: "Drückt die Voile 3D Maske auf Wimpernverlängerungen?",
      faq_a2: "Nein. Voile nutzt 12 mm tiefe weiche Kuppeln zum freien Blinzeln und flache 4 mm Seiten für Seitenschläfer.",
      faq_q3: "Funktioniert die Solis 670nm Lampe in Europa, Nordamerika und Dubai?",
      faq_a3: "Ja. Solis ist kabellos und lädt über jedes 5V-USB-C-Kabel, bis zu 14 Abende pro Ladung. Ein Adapter ist nicht nötig. Solis wird vorerst nur nach Europa, in das Vereinigte Königreich, in den Nahen Osten und nach Südafrika geliefert.",
      faq_q4: "Wie funktionieren Zölle, Versand und die 60-Nächte-Testphase?",
      faq_a4: "Warteliste ab dem 1. Februar 2027. Öffentlicher Start am 2. Februar 2027. Zölle und Steuern sind inklusive. Wir liefern nach Europa, in das Vereinigte Königreich, in den Nahen Osten und nach Südafrika in 1 bis 4 Werktagen. Versand 59 USD in die Vereinigten Staaten und 79 CAD nach Kanada, frei ab 500 USD oder 650 CAD. Solis und die Complete Suite werden vorerst nur nach Europa, in das Vereinigte Königreich, in den Nahen Osten und nach Südafrika geliefert.",
      waitlist_eyebrow: "Edition I · Erste Auflage",
      waitlist_title: "Privater Vorabzugang",
      waitlist_desc: "Vorabzugang am 1. Februar 2027. Öffentlicher Start am 2. Februar 2027. Melden Sie sich bis zum 2. Februar 2027 an und erhalten Sie 10% auf Ihre erste Bestellung, einmal (Gründerprivileg). Kostenlose Geschenkpräsentation bei Komplett-Sets.",
      waitlist_email_label: "E-Mail-Adresse",
      waitlist_region_label: "Lieferregion",
      waitlist_note: "Nur ausgewählte Nachrichten. Kein Spam.",
      waitlist_cta: "Vorabzugang anfordern",
      footer_blurb: "Besser schlafen, entworfen in Lissabon. 30-Momme-Maulbeerseide, ergonomische Kissen und warmes 670nm-Licht.",
      footer_h_edition: "Edition I",
      footer_h_care: "Kundenservice",
      footer_h_standards: "Unsere Standards",
      footer_bottom_left: "© 2026 SOMNÈVE · Entworfen in Lissabon · Europa, das Vereinigte Königreich, der Nahe Osten und Südafrika, Vereinigte Staaten und Kanada",
      bag_subtotal_label: "Geschätzte Zwischensumme",
      bag_subtotal_note: "Kostenloser Expressversand · Zölle inklusive · 60 Nächte testen.",
      bag_ship_progress: "Noch {amount} bis zum kostenlosen Versand.",
      bag_ship_unlocked: "Kostenloser Versand erreicht.",
      bag_shipping_label: "Versand",
      bag_shipping_complimentary: "Kostenlos",
      bag_shipping_free: "Kostenloser Versand",
      bag_duties_included: "Zölle inklusive",
      bag_estimated_total: "Geschätzte Summe",
      bag_gift_label: "Eine Notiz auf die Baumwollkarte setzen (kostenlos)",
      bag_gift_placeholder: "Schreiben Sie eine Notiz für die Baumwollkarte.",
      bag_ship_else: "An jemand anderen senden",
      pdp_promise_60: "60 Nächte zur Probe. Kostenlose Rücksendung mit einem vorfrankierten Etikett in jeder Schachtel. Zölle inklusive.",
      pdp_promise_30: "30 Tage Rückgabe. Kostenlose Rücksendung mit einem vorfrankierten Etikett in jeder Schachtel. Zölle inklusive.",
      bag_checkout: "Mit E-Mail reservieren",
      bag_empty_title: "Ihre Tasche ist leer.",
      bag_empty_body: "Entdecken Sie Edition I für Ihre Abendroutine.",
      bag_remove: "Entfernen",
      bag_upsell_suite_eyebrow: "Perfekt Ergänzt · Sparen Sie {save}",
      bag_upsell_suite_title: "Auf Komplett-Set wechseln",
      bag_upsell_suite_sub: "Alle 4 Stücke in Leinenbox · {price}",
      bag_upsell_suite_btn: "Wechseln",
      bag_upsell_pair_eyebrow: "Oft Kombiniert",
      bag_upsell_pair_sub: "12 mm Zero-Lash Seide · {price}",
      bag_upsell_pair_btn: "+ Hinzufügen",
      pdp_duties: "Zölle & Expressversand Inklusive",
      ships_emea_now: "Versand vorerst nach Europa, in das Vereinigte Königreich, in den Nahen Osten und nach Südafrika.",
      pdp_finish: "Ausführung",
      pdp_size: "Format / Größe",
      pdp_acc_specs: "Materialien & Spezifikationen",
      pdp_acc_care: "Pflege & Langlebigkeit",
      pdp_acc_shipping: "Versand & 60 Nächte Testen",
      pdp_acc_shipping_plain: "Versand & Rückgabe",
      pdp_pair_eyebrow: "Vervollständigen Sie Ihr Ritual",
      pdp_pair_title: "Passend aus Edition I",
      pdp_view_details: "Details ansehen",
      toast_lang: "Sprache auf Deutsch geändert",
      toast_currency: "Preise auf {currency} umgestellt",
      toast_added: "{name} hinzugefügt",
      toast_upgraded: "Auf Das Komplett-Set gewechselt",
      toast_empty_bag: "Fügen Sie zuerst ein Stück hinzu",
      preparing_checkout: "Express-Checkout wird vorbereitet…",
      save_word: "Sparen Sie",
      consent_label: "Ihre Entscheidung zum Datenschutz",
      consent_title: "Eine kleine Frage, bevor Sie sich umsehen.",
      consent_body: "Nichts ist an, bis Sie ja sagen. Sie können Ihre Entscheidung jederzeit in der Fußzeile ändern.",
      consent_analytics: "Analytik",
      consent_analytics_note: "Wie Menschen durch unsere Seiten gehen. Google Analytics und PostHog (EU). Keine E-Mail.",
      consent_marketing: "Marketing",
      consent_marketing_note: "Anzeigenmessung mit Meta. Keine E-Mail und kein Telefon.",
      consent_decline: "Ablehnen",
      consent_save: "Speichern",
      consent_accept: "Akzeptieren",
      consent_settings: "Cookie-Einstellungen"
    },

    ar: {
      announce_label: "إعلانات",
      announce_founding: "انضم بحلول 2 فبراير 2027 للحصول على خصم 10% على طلبك الأول، مرة واحدة (امتياز التأسيس).",
      announce_duties: "الرسوم والضرائب مشمولة.",
      announce_trial: "تجربة 60 ليلة على L'Arc وSolis.",
      partner_eyebrow: "03 · فنادق وسبا",
      partner_title: "برنامج شركاء البوتيك",
      partner_body: "نعمل مع المنتجعات الفاخرة والفنادق وكونسيرج الجمال ومتاجر العافية لنضع وسائد لارك ومصابيح السرير 670 نانومتر في الغرف الخاصة.",
      menu: "القائمة",
      nav_collection: "المجموعة",
      nav_by_need: "حسب الحاجة",
      nav_materials: "الخامات",
      nav_suite: "المجموعة الكاملة",
      nav_faq: "الأسئلة",
      nav_studio: "الاستوديو",
      nav_compare: "المقارنة",
      bag: "الحقيبة",
      your_bag: "حقيبة التسوق",
      currency_label: "العملة",
      language_label: "اللغة",
      mobile_nav_collection: "المجموعة",
      mobile_nav_by_need: "تسوق حسب الحاجة",
      mobile_nav_materials: "الخامات",
      mobile_nav_suite: "المجموعة الكاملة",
      mobile_nav_footer_note: "أوروبا والمملكة المتحدة والشرق الأوسط وجنوب أفريقيا وأمريكا وكندا · الرسوم مشمولة",
      hero_kicker: "لشبونة · الإصدار الأول",
      hero_title_html: "ثماني ساعات من العناية <em>الهادئة</em>.",
      hero_lead: "حرير التوت، دعم للنوم على الجانب وضوء دافئ بجانب السرير.",
      hero_cta_shop: "تسوق الإصدار الأول",
      hero_cta_suite: "استكشف المجموعة الكاملة ←",
      hero_sound_on: "صوت",
      hero_sound_off: "كتم",
      hero_sound_on_label: "تشغيل الصوت",
      hero_sound_off_label: "كتم الصوت",
      need_eyebrow: "تسوق حسب الحاجة",
      need_title: "ما الذي يهمك الليلة؟",
      need_01_kicker: "01 · النوم الجانبي",
      need_01_title: "L'Arc Anti-Wrinkle Pillow",
      need_02_kicker: "02 · الشعر والبشرة",
      need_02_title: "غطاء Nuage 30 موم",
      need_03_kicker: "03 · الرموش",
      need_03_title: "قناع Voile ثلاثي الأبعاد",
      need_04_kicker: "04 · إضاءة المساء",
      need_04_title: "Solis 670nm Circadian Lamp",
      col_eyebrow: "الإصدار الأول · أربع قطع أساسية",
      col_title: "المجموعة",
      col_save_prefix: "وفر",
      col_save_suffix: "مع المجموعة الكاملة ←",
      larc_tagline: "دعم مريح للنوم الجانبي · غطاء حرير 30 موم",
      nuage_tagline: "حرير درجة 6A بكثافة 130 GSM · خياطة فرنسية",
      voile_tagline: "قباب ناعمة 12 مم · جوانب نحيفة 4 مم",
      solis_tagline: "إضاءة كهرمانية 0% أزرق · لاسلكي USB-C",
      silk_bed_title: "قريباً: طقم السرير من الحرير",
      silk_bed_line: "ملاءات من الحرير وغطاء لحاف لإكمال الطقم. صُمم في لشبونة.",
      silk_bed_cta: "أخبروني عند الوصول",
      silk_robe_title: "قريباً: روب المساء الحريري",
      silk_robe_line: "روب طويل من الحرير والمودال قابل للغسل لأمسيات هادئة في المنزل. صُمم في لشبونة ليكون إلى جانب Nuage وSolis.",
      silk_robe_cta: "سجّلوا الاهتمام بالروب",
      add_to_bag: "أضف إلى الحقيبة",
      read_more: "اقرأ المزيد",
      read_less: "عرض أقل",
      reach_me: "أخبروني عندما يصل",
      tax_incl_vat: "شامل ضريبة القيمة المضافة",
      tax_plus_local: "بالإضافة إلى الضريبة المحلية، والرسوم مشمولة",
      proof_eyebrow: "استوديو لشبونة",
      proof_title: "لماذا تشعرين بالفرق من أول ليلة.",
      proof_1_title: "حرير أثقل بنسبة 36%",
      proof_1_body: "منسوج بكثافة أعلى من حرير 22 موم التقليدي ليبقى بارداً ولطيفاً على شعرك وكريماتك الليلية.",
      proof_2_title: "مصممة للنوم الجانبي",
      proof_2_body: "انحناءات جانبية ناعمة تريح الخد بينما يدعم الإسفنج المرن الرقبة بلطف.",
      proof_3_title: "إضاءة مسائية حقيقية",
      proof_3_body: "زجاج ألبستر وحجر الترافرتين بوهج كهرماني هادئ دون وميض حتى 14 ليلة للشحنة الواحدة.",
      compare_toggle: "مقارنة المواصفات الكاملة للخامات",
      suite_eyebrow: "الإصدار الأول الكامل · صندوق كتان طبيعي",
      suite_title: "مجموعة طقوس الليل الكاملة",
      suite_copy: "القطع الأربع من الإصدار الأول داخل صندوق الهدايا الفاخر المصنوع من الكتان الطبيعي.",
      suite_cta_add: "أضف المجموعة الكاملة",
      suite_cta_explore: "استكشف المجموعة",
      trust_1_title: "شحن سريع 1 إلى 4 أيام",
      trust_1_sub: "أوروبا والمملكة المتحدة والشرق الأوسط وجنوب أفريقيا · الولايات المتحدة · كندا",
      delivery_dispatch: "أول شحنة مخطط لها حوالي 26 فبراير 2027",
      trust_2_title: "شامل الجمارك",
      trust_2_sub: "لا رسوم إضافية عند الاستلام",
      trust_3_title: "تجربة 60 ليلة",
      trust_3_sub: "على وسادة L'Arc ومصباح Solis",
      trust_4_title: "ضمان سنتين",
      trust_4_sub: "على مصباح سوليس",
      faq_eyebrow: "معلومات مفيدة",
      faq_title: "أسئلتك بإجابات واضحة",
      faq_q1: "ما الفرق بين حرير 30 موم وحرير 22 موم التقليدي؟",
      faq_a1: "بكثافة 130 GSM، يحتوي حرير التوت درجة 6A بعيار 30 موم على 36% ألياف حرير أكثر من 22 موم. يمنح ملمساً أكثر برودة ونعومة ويحافظ على مستحضرات العناية الليلية.",
      faq_q2: "هل يضغط قناع Voile ثلاثي الأبعاد على الرموش؟",
      faq_a2: "لا. يتميز القناع بقباب ناعمة بعمق 12 مم تتيح لك الرمش بحرية تامة، مع جوانب نحيفة 4 مم مريحة للنوم على الجانب.",
      faq_q3: "هل يعمل مصباح Solis 670nm في الإمارات وأوروبا وأمريكا؟",
      faq_a3: "نعم. المصباح لاسلكي ويشحن بأي كابل USB-C قياسي حتى 14 ليلة لكل شحنة. لا حاجة لمحول. يُشحن Solis إلى أوروبا والمملكة المتحدة والشرق الأوسط وجنوب أفريقيا فقط في الوقت الحالي.",
      faq_q4: "كيف يعمل الشحن والرسوم الجمركية وتجربة 60 ليلة؟",
      faq_a4: "الوصول المبكر في 1 فبراير 2027. الإطلاق العام في 2 فبراير 2027. الرسوم والضرائب مشمولة. نشحن إلى أوروبا والمملكة المتحدة والشرق الأوسط وجنوب أفريقيا خلال 1 إلى 4 أيام عمل. الشحن 59 دولار إلى الولايات المتحدة و79 دولار كندي إلى كندا، مجاناً من 500 دولار أو 650 دولار كندي. Solis والمجموعة الكاملة يُشحنان إلى أوروبا والمملكة المتحدة والشرق الأوسط وجنوب أفريقيا فقط حالياً.",
      waitlist_eyebrow: "الإصدار الأول · الدفعة الأولى",
      waitlist_title: "دخول خاص مبكر",
      waitlist_desc: "دخول مبكر في 1 فبراير 2027. الإطلاق العام في 2 فبراير 2027. انضم بحلول 2 فبراير 2027 للحصول على خصم 10% على طلبك الأول، مرة واحدة (امتياز التأسيس). تغليف هدايا مجاني على المجموعات الكاملة.",
      waitlist_email_label: "البريد الإلكتروني",
      waitlist_region_label: "منطقة الشحن",
      waitlist_note: "رسائل مختارة فقط. لا رسائل مزعجة أبداً.",
      waitlist_cta: "طلب الدخول المبكر",
      footer_blurb: "ليال أهدأ. صُممت في لشبونة. حرير 30 موم، وسائد مريحة، وإضاءة 670nm دافئة.",
      footer_h_edition: "الإصدار الأول",
      footer_h_care: "خدمة العملاء",
      footer_h_standards: "معاييرنا",
      footer_bottom_left: "© 2026 SOMNÈVE · صُمم في لشبونة · أوروبا والمملكة المتحدة والشرق الأوسط وجنوب أفريقيا وأمريكا وكندا",
      bag_subtotal_label: "المجموع التقديري",
      bag_subtotal_note: "شحن سريع مجاني · شامل الجمارك · تجربة 60 ليلة.",
      bag_ship_progress: "يتبقى {amount} للشحن المجاني.",
      bag_ship_unlocked: "تم فتح الشحن المجاني.",
      bag_shipping_label: "الشحن",
      bag_shipping_complimentary: "مجاني",
      bag_shipping_free: "شحن مجاني",
      bag_duties_included: "الرسوم مشمولة",
      bag_estimated_total: "المجموع التقديري",
      bag_gift_label: "أضف ملاحظة على بطاقة القطن (مجاناً)",
      bag_gift_placeholder: "اكتب ملاحظة لبطاقة القطن.",
      bag_ship_else: "الشحن إلى شخص آخر",
      pdp_promise_60: "تجربة 60 ليلة. إرجاع مجاني مع ملصق مدفوع مسبقاً في كل صندوق. الرسوم مشمولة.",
      pdp_promise_30: "إرجاع خلال 30 يوماً. إرجاع مجاني مع ملصق مدفوع مسبقاً في كل صندوق. الرسوم مشمولة.",
      bag_checkout: "احجز بالبريد",
      bag_empty_title: "حقيبتك فارغة حالياً.",
      bag_empty_body: "استكشفي الإصدار الأول لبناء روتينك المسائي.",
      bag_remove: "حذف",
      bag_upsell_suite_eyebrow: "أكملي ليلتك · وفري {save}",
      bag_upsell_suite_title: "الترقية للمجموعة الكاملة",
      bag_upsell_suite_sub: "القطع الأربع في صندوق الكتان · {price}",
      bag_upsell_suite_btn: "ترقية",
      bag_upsell_pair_eyebrow: "غالباً ما يختار معاً",
      bag_upsell_pair_sub: "حرير 30 موم مريح للرموش · {price}",
      bag_upsell_pair_btn: "+ إضافة",
      pdp_duties: "شامل الجمارك والشحن السريع",
      ships_emea_now: "الشحن إلى أوروبا والمملكة المتحدة والشرق الأوسط وجنوب أفريقيا في الوقت الحالي.",
      pdp_finish: "اللون",
      pdp_size: "المقاس / المواصفات",
      pdp_acc_specs: "الخامات والمواصفات",
      pdp_acc_care: "العناية والمتانة",
      pdp_acc_shipping: "الشحن وتجربة 60 ليلة",
      pdp_acc_shipping_plain: "الشحن والإرجاع",
      pdp_pair_eyebrow: "أكملي غرفتك",
      pdp_pair_title: "ينسجم مع الإصدار الأول",
      pdp_view_details: "عرض التفاصيل",
      toast_lang: "تم تحديث اللغة إلى العربية",
      toast_currency: "تم تحديث الأسعار إلى {currency}",
      toast_added: "تمت إضافة {name} إلى الحقيبة",
      toast_upgraded: "تمت الترقية إلى المجموعة الكاملة",
      toast_empty_bag: "أضيفي قطعة إلى الحقيبة أولاً",
      preparing_checkout: "جاري تجهيز الدفع السريع…",
      save_word: "وفر",
      consent_label: "اختيارك للخصوصية",
      consent_title: "سؤال صغير قبل أن تتجول.",
      consent_body: "لا شيء يعمل إلا إذا قلت نعم. يمكنك تغيير رأيك في أي وقت من التذييل.",
      consent_analytics: "التحليلات",
      consent_analytics_note: "كيف يتحرك الناس في صفحاتنا. Google Analytics وPostHog (الاتحاد الأوروبي). بلا بريد.",
      consent_marketing: "التسويق",
      consent_marketing_note: "قياس إعلانات Meta. بلا بريد ولا هاتف.",
      consent_decline: "رفض",
      consent_save: "حفظ",
      consent_accept: "موافقة",
      consent_settings: "إعدادات ملفات الارتباط"
    }
  };

  function loadRaw(key) {
    try {
      const v = localStorage.getItem(key);
      return v ? JSON.parse(v) : null;
    } catch {
      return null;
    }
  }

  function saveRaw(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {}
  }

  function getQueryParam(name) {
    try {
      return new URLSearchParams(window.location.search).get(name);
    } catch {
      return null;
    }
  }

  function detectBrowserLang() {
    const q = (getQueryParam("lang") || "").toLowerCase().split("-")[0];
    if (SUPPORTED_LANGS.includes(q)) return q;

    const stored = loadRaw("somneve_lang_v1");
    if (stored && SUPPORTED_LANGS.includes(stored)) return stored;

    const geoLang = (document.documentElement.getAttribute("data-geo-lang") || "").toLowerCase().split("-")[0];
    if (SUPPORTED_LANGS.includes(geoLang)) return geoLang;

    const navLangs = Array.isArray(navigator.languages) && navigator.languages.length
      ? navigator.languages
      : [navigator.language || "en"];

    for (const raw of navLangs) {
      const code = String(raw || "").toLowerCase().split("-")[0];
      if (SUPPORTED_LANGS.includes(code)) return code;
    }
    return "en";
  }

  let currentLang = detectBrowserLang();

  function t(key, vars) {
    const dict = DICT[currentLang] || DICT.en;
    let str = dict[key] !== undefined ? dict[key] : (DICT.en[key] || key);
    if (vars) {
      Object.entries(vars).forEach(([k, v]) => {
        str = str.replaceAll(`{${k}}`, String(v));
      });
    }
    return str;
  }

  function remember(el) {
    if (!el.hasAttribute("data-i18n-original")) {
      el.setAttribute("data-i18n-original", el.innerHTML);
    }
  }

  function restoreOriginals() {
    document.querySelectorAll("[data-i18n-original]").forEach((el) => {
      el.innerHTML = el.getAttribute("data-i18n-original");
    });
  }

  function setText(selector, key) {
    document.querySelectorAll(selector).forEach((el) => {
      remember(el);
      el.textContent = t(key);
    });
  }

  function setHtml(selector, key) {
    document.querySelectorAll(selector).forEach((el) => {
      remember(el);
      el.innerHTML = t(key);
    });
  }

  function writeText(el, value) {
    if (!el) return;
    remember(el);
    el.textContent = value;
  }

  function writeHtml(el, value) {
    if (!el) return;
    remember(el);
    el.innerHTML = value;
  }

  function applyTranslations() {
    document.documentElement.lang = currentLang === "en" ? "en" : currentLang;
    document.documentElement.dir = currentLang === "ar" ? "rtl" : "ltr";

    const langSelect = document.getElementById("lang-select");
    if (langSelect) langSelect.value = currentLang;

    document.querySelectorAll("[data-lang-pill]").forEach((pill) => {
      pill.classList.toggle("active", pill.dataset.langPill === currentLang);
    });

    if (currentLang === "en") {
      restoreOriginals();
      document.querySelectorAll(".announcement-bar").forEach((bar) => {
        bar.setAttribute("aria-label", t("announce_label"));
      });
      refreshReadMore();
      syncHeroSoundToggle();
      return;
    }

    // Global chrome (homepage + PDPs + 404). Replace each line in place.
    // Never inject a second copy beside the original.
    document.querySelectorAll("[data-i18n-announce]").forEach((el) => {
      const key = el.getAttribute("data-i18n-announce");
      if (!key) return;
      remember(el);
      el.textContent = t(key);
    });
    document.querySelectorAll(".announcement-bar").forEach((bar) => {
      bar.setAttribute("aria-label", t("announce_label"));
    });
    setText(".mobile-menu-btn > span:last-child", "menu");
    setText("#bag-open-btn > span:first-child", "bag");
    setText("#bag-drawer .drawer-header h3", "your_bag");
    setText("#bag-subtotal-label", "bag_subtotal_label");
    setText("#bag-shipping-label", "bag_shipping_label");
    setText("#bag-total-label", "bag_estimated_total");
    setText("#bag-duties", "bag_duties_included");
    setText("#bag-drawer .subtotal-note", "bag_subtotal_note");
    setText("#reserve-btn", "bag_checkout");
    setText("[data-i18n-currency-label]", "currency_label");
    setText("[data-i18n-language-label]", "language_label");
    setText(".mobile-nav-footer > p.eyebrow", "mobile_nav_footer_note");

    // Primary nav links
    const navLinks = document.querySelectorAll(".nav-links a");
    navLinks.forEach((a) => {
      const href = a.getAttribute("href") || "";
      const original = a.getAttribute("data-i18n-original") || a.textContent;
      if (href.endsWith("#collection")) writeText(a, t("nav_collection"));
      else if (href.endsWith("#concierge") && /need/i.test(original)) writeText(a, t("nav_by_need"));
      else if (href.endsWith("#packaging") && /material/i.test(original)) writeText(a, t("nav_materials"));
      else if (href.endsWith("#suite")) writeText(a, t("nav_suite"));
      else if (href.endsWith("#specifications")) writeText(a, t("nav_compare"));
      else if (href.endsWith("#faq")) writeText(a, t("nav_faq"));
    });

    document.querySelectorAll(".mobile-nav-links a").forEach((a) => {
      const href = a.getAttribute("href") || "";
      if (href.endsWith("#collection")) writeText(a, t("mobile_nav_collection"));
      else if (href.endsWith("#concierge")) writeText(a, t("mobile_nav_by_need"));
      else if (href.endsWith("#packaging")) writeText(a, t("mobile_nav_materials"));
      else if (href.endsWith("#suite")) writeText(a, t("mobile_nav_suite"));
      else if (href.endsWith("#specifications")) writeText(a, t("nav_compare"));
      else if (href.endsWith("#faq")) writeText(a, t("nav_faq"));
    });

    // Homepage-specific translations. Other pages keep their own English copy.
    const isHome = /(?:^|\/)(?:index\.html)?$/.test(window.location.pathname);
    if (isHome) {
      setHtml(".hero-title", "hero_title_html");
      setText(".hero-lead", "hero_lead");
      setText("#hero-shop-btn", "hero_cta_shop");
      setText(".hero-text-link", "hero_cta_suite");

      setText("#concierge .eyebrow", "need_eyebrow");
      setText("#concierge .section-title", "need_title");
      const tiles = document.querySelectorAll(".visual-tile");
      if (tiles.length === 4) {
        writeText(tiles[0].querySelector(".visual-tile-kicker"), t("need_01_kicker"));
        writeText(tiles[0].querySelector("strong"), t("need_01_title"));
        writeText(tiles[1].querySelector(".visual-tile-kicker"), t("need_02_kicker"));
        writeText(tiles[1].querySelector("strong"), t("need_02_title"));
        writeText(tiles[2].querySelector(".visual-tile-kicker"), t("need_03_kicker"));
        writeText(tiles[2].querySelector("strong"), t("need_03_title"));
        writeText(tiles[3].querySelector(".visual-tile-kicker"), t("need_04_kicker"));
        writeText(tiles[3].querySelector("strong"), t("need_04_title"));
      }

      setText("#collection .eyebrow", "col_eyebrow");
      setText("#collection .section-title", "col_title");
      const saveLink = document.querySelector(".section-link-quiet");
      if (saveLink) {
        const priceSpan = saveLink.querySelector("[data-price-eur]");
        const priceText = priceSpan ? priceSpan.outerHTML : '<span data-suite-save="1">€165</span>';
        writeHtml(saveLink, `${t("col_save_prefix")} ${priceText} ${t("col_save_suffix")}`);
      }

      const tagMap = {
        "somneve-larc-pillow": "larc_tagline",
        "somneve-nuage-pillowcase": "nuage_tagline",
        "somneve-voile-mask": "voile_tagline",
        "somneve-solis-lamp": "solis_tagline"
      };
      Object.entries(tagMap).forEach(([pid, key]) => {
        const card = document.querySelector(`[data-product-id="${pid}"]`);
        if (card) {
          const tag = card.querySelector(".product-tagline");
          if (tag) writeText(tag, t(key));
          const btn = card.querySelector('[data-action="add-to-bag"]');
          if (btn) writeText(btn, t("add_to_bag"));
        }
      });

      setText("#packaging .section-header .eyebrow", "proof_eyebrow");
      setText("#packaging .section-header .section-title", "proof_title");
      const proofs = document.querySelectorAll(".proof-card");
      if (proofs.length === 3) {
        writeText(proofs[0].querySelector("h3"), t("proof_1_title"));
        writeText(proofs[0].querySelector("p"), t("proof_1_body"));
        writeText(proofs[1].querySelector("h3"), t("proof_2_title"));
        writeText(proofs[1].querySelector("p"), t("proof_2_body"));
        writeText(proofs[2].querySelector("h3"), t("proof_3_title"));
        writeText(proofs[2].querySelector("p"), t("proof_3_body"));
      }

      const specSummary = document.querySelector("#specifications summary span:first-child");
      if (specSummary) writeText(specSummary, t("compare_toggle"));

      setText("#suite .suite-content .eyebrow", "suite_eyebrow");
      setText("#suite .suite-title a", "suite_title");
      setText("#suite .suite-copy", "suite_copy");
      setText("#add-suite-btn", "suite_cta_add");
      setText("#suite .suite-actions a.btn", "suite_cta_explore");

      const trustCols = document.querySelectorAll(".luxury-trust-bar > div");
      if (trustCols.length === 4) {
        for (let i = 0; i < 4; i++) {
          writeText(trustCols[i].querySelector("strong"), t(`trust_${i + 1}_title`));
          writeText(trustCols[i].querySelector("span"), t(`trust_${i + 1}_sub`));
        }
      }

      setText("#faq .eyebrow", "faq_eyebrow");
      setText("#faq .section-title", "faq_title");
      const faqs = document.querySelectorAll(".faq-item");
      if (faqs.length === 4) {
        for (let i = 0; i < 4; i++) {
          const sum = faqs[i].querySelector("summary");
          const plus = sum?.querySelector(".faq-plus")?.outerHTML || '<span class="faq-plus">+</span>';
          if (sum) writeHtml(sum, `${t(`faq_q${i + 1}`)}${plus}`);
          const ans = faqs[i].querySelector(".faq-answer");
          if (ans) writeText(ans, t(`faq_a${i + 1}`));
        }
      }

      document.querySelectorAll("[data-i18n]").forEach((el) => {
        const key = el.getAttribute("data-i18n");
        if (!key) return;
        remember(el);
        el.textContent = t(key);
      });
      refreshReadMore();

      setText("#founding-edition .eyebrow", "waitlist_eyebrow");
      setText("#founding-edition .section-title", "waitlist_title");
      setText("#founding-edition .section-desc", "waitlist_desc");
      setText('label[for="waitlist-email"]', "waitlist_email_label");
      setText('label[for="waitlist-region"]', "waitlist_region_label");
      setText("#waitlist-form button[type='submit']", "waitlist_cta");
      const wlNote = document.querySelector("#waitlist-form span");
      if (wlNote) writeText(wlNote, t("waitlist_note"));

      const footerCols = document.querySelectorAll(".footer-col");
      if (footerCols.length >= 4) {
        const blurb = footerCols[0].querySelector("p");
        if (blurb) writeText(blurb, t("footer_blurb"));
        const h1 = footerCols[1].querySelector("h4");
        const h2 = footerCols[2].querySelector("h4");
        const h3 = footerCols[3].querySelector("h4");
        if (h1) writeText(h1, t("footer_h_edition"));
        if (h2) writeText(h2, t("footer_h_care"));
        if (h3) writeText(h3, t("footer_h_standards"));
      }
      const footerLeft = document.querySelector(".footer-bottom > span:first-child");
      if (footerLeft) writeText(footerLeft, t("footer_bottom_left"));
    } else if (document.getElementById("pdp-root")) {
      // PDP chrome & interactive labels
      setText(".pdp-price-bar .eyebrow", "pdp_duties");
      setText("#pdp-add-btn", "add_to_bag");
      setText("#mobile-sticky-add", "add_to_bag");
      const promiseKey = /larc-pillow|solis-lamp/.test(location.pathname || "") ? "pdp_promise_60" : "pdp_promise_30";
      document.querySelectorAll(".pdp-promise").forEach((el) => {
        remember(el);
        el.innerHTML = `<a href="/returns">${t(promiseKey)}</a>`;
      });
      const optBlocks = document.querySelectorAll(".pdp-option-block");
      if (optBlocks[0]) {
        const lbl = optBlocks[0].querySelector(".eyebrow");
        if (lbl) writeText(lbl, t("pdp_finish"));
      }
      if (optBlocks[1]) {
        const lbl = optBlocks[1].querySelector(".eyebrow");
        if (lbl) writeText(lbl, t("pdp_size"));
      }
      const accs = document.querySelectorAll(".pdp-accordion details summary");
      if (accs.length >= 3) {
        writeHtml(accs[0], `${t("pdp_acc_specs")} <span>+</span>`);
        writeHtml(accs[1], `${t("pdp_acc_care")} <span>+</span>`);
        const trialShipping = /larc-pillow|solis-lamp|complete-suite/.test(location.pathname || "");
        writeHtml(accs[2], `${t(trialShipping ? "pdp_acc_shipping" : "pdp_acc_shipping_plain")} <span>+</span>`);
      }
      const pairSec = document.querySelector("#pdp-root > section:last-of-type");
      if (pairSec) {
        const ey = pairSec.querySelector(".eyebrow");
        const ti = pairSec.querySelector(".section-title");
        if (ey) writeText(ey, t("pdp_pair_eyebrow"));
        if (ti) writeText(ti, t("pdp_pair_title"));
        pairSec.querySelectorAll(".product-card .btn").forEach((b) => {
          writeText(b, t("pdp_view_details"));
        });
      }
      const footerLeft = document.querySelector(".footer-bottom > span:first-child");
      if (footerLeft) writeText(footerLeft, t("footer_bottom_left"));
    }
    syncHeroSoundToggle();
  }

  function syncHeroSoundToggle() {
    const toggle = document.getElementById("hero-sound-toggle");
    if (!toggle) return;
    const on = toggle.getAttribute("aria-pressed") === "true";
    toggle.textContent = t(on ? "hero_sound_off" : "hero_sound_on");
    toggle.setAttribute("aria-label", t(on ? "hero_sound_off_label" : "hero_sound_on_label"));
  }

  function setLang(nextLang, announce = true) {
    const code = String(nextLang || "en").toLowerCase().split("-")[0];
    if (!SUPPORTED_LANGS.includes(code)) return;
    currentLang = code;
    saveRaw("somneve_lang_v1", currentLang);
    applyTranslations();
    if (typeof window.somneveOnLangChange === "function") {
      window.somneveOnLangChange(currentLang, announce);
    }
  }

  function geoUrl() {
    const country = (getQueryParam("country") || "").toUpperCase();
    if (/^[A-Z]{2}$/.test(country)) return `/api/geo?country=${country}`;
    return "/api/geo";
  }

  async function detectGeoOnFirstVisit(onGeoResolved) {
    const queryCur = (getQueryParam("currency") || "").toUpperCase();
    const manualCur = loadRaw("somneve_currency_v1");
    const manualLang = loadRaw("somneve_lang_v1");
    const queryLang = (getQueryParam("lang") || "").toLowerCase().split("-")[0];
    const supportedCur = ["EUR", "USD", "CAD", "GBP", "AED"];

    if (queryCur && supportedCur.includes(queryCur)) {
      onGeoResolved({ currency: queryCur, country: null, fromUser: true });
    }

    if ((manualCur || (queryCur && supportedCur.includes(queryCur))) && (manualLang || (queryLang && SUPPORTED_LANGS.includes(queryLang)))) {
      return;
    }

    try {
      const res = await fetch(geoUrl(), { headers: { Accept: "application/json" } });
      if (res.ok) {
        const data = await res.json();
        if (data.country && !getQueryParam("country")) saveRaw("somneve_country_v1", data.country);
        if (!manualCur && !(queryCur && supportedCur.includes(queryCur)) && data.currency) {
          onGeoResolved({ currency: data.currency, country: data.country, fromUser: false });
        } else if (data.country) {
          onGeoResolved({ currency: null, country: data.country, fromUser: false });
        }
        if (!manualLang && !queryLang && data.language && SUPPORTED_LANGS.includes(data.language) && currentLang !== data.language) {
          currentLang = data.language;
          applyTranslations();
          if (typeof window.somneveOnLangChange === "function") {
            window.somneveOnLangChange(currentLang, false);
          }
        }
      }
    } catch {
      // Leave the canonical EUR price in the HTML.
    }
  }


  const LANG_LABELS = { en: "EN", fr: "FR", es: "ES", pt: "PT", de: "DE", ar: "AR" };

  function mountLanguageControl() {
    const names = LANG_LABELS;
    const nav = document.querySelector(".nav-actions");
    if (nav && !document.getElementById("lang-select")) {
      const select = document.createElement("select");
      select.id = "lang-select";
      select.className = "currency-select lang-select";
      select.setAttribute("aria-label", "Language");
      Object.keys(names).forEach((code) => {
        const option = document.createElement("option");
        option.value = code;
        option.textContent = names[code];
        if (code === currentLang) option.selected = true;
        select.appendChild(option);
      });
      select.addEventListener("change", () => setLang(select.value, true));
      nav.insertBefore(select, nav.firstChild);
    }
    const mobile = document.querySelector(".mobile-nav-footer");
    if (mobile && !mobile.querySelector("[data-lang-pill]")) {
      const wrap = document.createElement("div");
      wrap.innerHTML = '<span class="eyebrow" data-i18n-language-label style="display:block;color:var(--ink-on-dark-muted);margin-bottom:0.55rem;">Language</span>';
      const row = document.createElement("div");
      row.className = "mobile-currency-pills";
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", "Language");
      Object.keys(names).forEach((code) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mobile-currency-pill" + (code === currentLang ? " active" : "");
        btn.dataset.langPill = code;
        btn.textContent = names[code];
        btn.addEventListener("click", () => setLang(code, true));
        row.appendChild(btn);
      });
      wrap.appendChild(row);
      mobile.insertBefore(wrap, mobile.firstChild);
    }
  }

  function syncReadMore(details) {
    const summary = details.querySelector(":scope > summary");
    if (!summary) return;
    summary.textContent = t(details.open ? "read_less" : "read_more");
  }

  function refreshReadMore() {
    document.querySelectorAll("details.read-more").forEach(syncReadMore);
  }

  function bindReadMore() {
    document.querySelectorAll("details.read-more").forEach((details) => {
      if (details.dataset.readMoreBound === "1") return;
      details.dataset.readMoreBound = "1";
      details.addEventListener("toggle", () => syncReadMore(details));
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    mountLanguageControl();
    bindReadMore();
    applyTranslations();
  });

  window.SOMNEVE_I18N = {
    SUPPORTED_LANGS,
    getLang: () => currentLang,
    getShopifyLocale: () => SHOPIFY_LOCALE_MAP[currentLang] || "en",
    getDetectedCountry: () => loadRaw("somneve_country_v1"),
    t,
    setLang,
    applyTranslations,
    detectGeoOnFirstVisit
  };
})();
