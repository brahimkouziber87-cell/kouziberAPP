/**
 * البرنامج المفصل لدفتر النصوص: عناصر كل درس بنصها الرياضي ونوعها (تعريف، خاصية، مبرهنة…)
 * والقدرات المنتظرة، بالعربية والفرنسية. مصدره تطبيق «دفتر النصوص التفاعلي v2» للأستاذ.
 * ملف مولَّد بالسكربت scripts/build-cahier-detailed-content.mjs — لا يُعدَّل يدويا.
 * المستويات: 1BLSH_S1، 1BSE_S1، 1BSE_S2، 1BSM_S1، 1BSM_S2، 2BECO_S1، 2BECO_S2، 2BSE_S1، 2BSE_S2، 2BSM_S1، 2BSM_S2، TCLSH_S1، TCLSH_S2، TCS_S1، TCS_S2، TCT_S1، TCT_S2 · عدد العناصر: 456
 */
window.CAHIER_DETAILED_CONTENT = {
 "1BLSH_S1": {
  "key": "1BLSH_S1",
  "trackCode": "1BLSH",
  "semester": 1,
  "weeklyHours": 2,
  "chapters": [
   {
    "id": "L1",
    "ar": "مبادئ في المنطق",
    "fr": "Notions de logique",
    "h": 5,
    "w": "1 – 3",
    "capacities": [
     "التمييز بين العبارة والدالة العبارية واستعمال المكممات والروابط المنطقية",
     "توظيف أنواع الاستدلال المناسبة في وضعيات بسيطة"
    ],
    "capacitiesFR": [
     "Utiliser propositions, quantificateurs et connecteurs logiques",
     "Utiliser le type de raisonnement adapté"
    ],
    "sections": [
     {
      "ar": "I. العبارات والاستدلال",
      "fr": "I. Propositions et raisonnement",
      "items": [
       {
        "badge": "تعريف",
        "ar": "العبارة، الدالة العبارية والمكممات",
        "fr": "Proposition, quantificateurs $\\forall,\\exists$"
       },
       {
        "badge": "تعريف",
        "ar": "النفي، العطف والفصل المنطقيان",
        "fr": "Négation, conjonction, disjonction"
       },
       {
        "badge": "تعريف",
        "ar": "الاستلزام والتكافؤ المنطقي",
        "fr": "Implication et équivalence"
       },
       {
        "badge": "طريقة",
        "ar": "أنواع الاستدلال: المثال المضاد، الخلف، فصل الحالات، الاستلزام المضاد للعكس",
        "fr": "Types de raisonnement"
       }
      ]
     }
    ]
   },
   {
    "id": "L2",
    "ar": "الحساب العددي",
    "fr": "Calcul numérique",
    "h": 6,
    "w": "3 – 6",
    "capacities": [
     "توظيف التناسبية والنسب المئوية في وضعيات من الحياة اليومية والاقتصاد",
     "حل معادلات ومتراجحات ونظمات وترييض مسائل"
    ],
    "capacitiesFR": [
     "Utiliser proportionnalité et pourcentages en contexte",
     "Résoudre équations, inéquations, systèmes et modéliser"
    ],
    "sections": [
     {
      "ar": "I. النسب المئوية والتناسبية",
      "fr": "I. Pourcentages et proportionnalité",
      "items": [
       {
        "badge": "تعريف",
        "ar": "التناسبية والنسب المئوية",
        "fr": "Proportionnalité, pourcentages"
       },
       {
        "badge": "طريقة",
        "ar": "نسب الارتفاع والانخفاض والتغيرات المتتالية",
        "fr": "Évolutions en pourcentage"
       }
      ]
     },
     {
      "ar": "II. المعادلات والمتراجحات",
      "fr": "II. Équations et inéquations",
      "items": [
       {
        "badge": "طريقة",
        "ar": "المعادلات والمتراجحات من الدرجة الأولى والثانية",
        "fr": "Équations et inéquations"
       },
       {
        "badge": "طريقة",
        "ar": "النظمات وتطبيقاتها",
        "fr": "Systèmes"
       },
       {
        "badge": "تطبيق",
        "ar": "مسائل من الحياة اليومية والاقتصاد",
        "fr": "Problèmes concrets"
       }
      ]
     }
    ]
   },
   {
    "id": "L3",
    "ar": "عموميات حول الدوال",
    "fr": "Généralités sur les fonctions",
    "h": 8,
    "w": "7 – 11",
    "capacities": [
     "تحديد مجموعة تعريف دالة ودراسة زوجيتها ورتابتها وقيمها القصوى",
     "تمثيل الدوال المرجعية مبيانيا واستغلال التمثيل في الحل المبياني"
    ],
    "capacitiesFR": [
     "Étudier domaine, parité, monotonie et extremums",
     "Représenter les fonctions de référence et résoudre graphiquement"
    ],
    "sections": [
     {
      "ar": "I. مفاهيم أساسية",
      "fr": "I. Notions de base",
      "items": [
       {
        "badge": "تعريف",
        "ar": "الدالة العددية، مجموعة التعريف والتمثيل المبياني",
        "fr": "Fonction, domaine, courbe"
       },
       {
        "badge": "تعريف",
        "ar": "الدالة الزوجية والدالة الفردية",
        "fr": "Parité"
       },
       {
        "badge": "تعريف",
        "ar": "رتابة دالة وجدول التغيرات",
        "fr": "Monotonie, tableau de variations"
       },
       {
        "badge": "تعريف",
        "ar": "القيم القصوى والدنيا",
        "fr": "Extremums"
       }
      ]
     },
     {
      "ar": "II. دوال مرجعية",
      "fr": "II. Fonctions de référence",
      "items": [
       {
        "badge": "خاصية",
        "ar": "الدوال $x\\mapsto ax+b$ و$x\\mapsto ax^2$ و$x\\mapsto\\frac{a}{x}$",
        "fr": "Fonctions affines, carré, inverse"
       },
       {
        "badge": "تطبيق",
        "ar": "الحل المبياني لمعادلات ومتراجحات",
        "fr": "Résolution graphique"
       }
      ]
     }
    ]
   },
   {
    "id": "L4",
    "ar": "المتتاليات العددية",
    "fr": "Suites numériques",
    "h": 5,
    "w": "12 – 14",
    "capacities": [
     "التعرف على متتالية حسابية أو هندسية وتحديد حدها العام ومجموع حدودها",
     "توظيف المتتاليات في مسائل الفائدة البسيطة والمركبة"
    ],
    "capacitiesFR": [
     "Reconnaître une suite arithmétique/géométrique, terme général et somme",
     "Utiliser les suites pour les intérêts simples et composés"
    ],
    "sections": [
     {
      "ar": "I. المتتاليات",
      "fr": "I. Suites",
      "items": [
       {
        "badge": "تعريف",
        "ar": "متتالية عددية، الحد العام والرتابة",
        "fr": "Suite, terme général, monotonie"
       },
       {
        "badge": "تعريف",
        "ar": "المتتالية الحسابية: الحد العام ومجموع حدود متتابعة",
        "fr": "Suite arithmétique"
       },
       {
        "badge": "تعريف",
        "ar": "المتتالية الهندسية: الحد العام ومجموع حدود متتابعة",
        "fr": "Suite géométrique"
       },
       {
        "badge": "تطبيق",
        "ar": "الفائدة البسيطة والفائدة المركبة وتطبيقات اقتصادية",
        "fr": "Intérêts simples et composés"
       }
      ]
     }
    ]
   }
  ]
 },
 "1BSE_S1": {
  "key": "1BSE_S1",
  "trackCode": "1BSE",
  "semester": 1,
  "weeklyHours": 5,
  "chapters": [
   {
    "id": "L1",
    "ar": "مبادئ في المنطق",
    "fr": "Notions de Logique",
    "h": 7,
    "w": "1 – 2",
    "capacities": [
     "استعمال المكممات والروابط المنطقية ونفي عبارة رياضية",
     "توظيف أنواع الاستدلال الرياضي المناسبة (المثال المضاد، الخلف، فصل الحالات، المضاد للعكس، الترجع)"
    ],
    "capacitiesFR": [
     "Utiliser quantificateurs, connecteurs et négation de propositions",
     "Choisir et appliquer le raisonnement adapté (absurde, contraposée, récurrence)"
    ],
    "sections": [
     {
      "ar": "I. العبارات والعمليات المنطقية",
      "fr": "I. Propositions et connecteurs",
      "items": [
       {
        "badge": "نشاط بنائي",
        "ar": "نشاط تمهيدي: تمييز العبارات الرياضية وتحديد قيم حقيقتها",
        "fr": "Activité : distinction de propositions et valeurs de vérité",
        "weight": 0.5
       },
       {
        "badge": "تعريف",
        "ar": "العبارة، الدالة العبارية، والمكممات ($\\forall, \\exists$)",
        "fr": "Proposition, fonction propositionnelle, quantificateurs $\\forall,\\exists$"
       },
       {
        "badge": "تعريف",
        "ar": "نفي عبارة، العطف والفصل المنطقيان",
        "fr": "Négation, conjonction, disjonction"
       },
       {
        "badge": "تعريف",
        "ar": "الاستلزام والتكافؤ المنطقي",
        "fr": "Implication $\\Rightarrow$ et équivalence $\\Leftrightarrow$"
       },
       {
        "badge": "خاصية",
        "ar": "القوانين المنطقية: قانونا موركان، الاستلزام المضاد للعكس",
        "fr": "Lois logiques : De Morgan, contraposée"
       }
      ]
     },
     {
      "ar": "II. أنواع الاستدلالات",
      "fr": "II. Types de raisonnement",
      "items": [
       {
        "badge": "طريقة",
        "ar": "الاستدلال بالمثال المضاد والاستدلال بالخلف",
        "fr": "Contre-exemple, raisonnement par l'absurde"
       },
       {
        "badge": "طريقة",
        "ar": "فصل الحالات والتكافؤات المتتالية والاستلزام المضاد للعكس",
        "fr": "Disjonction des cas, équivalences, contraposée"
       },
       {
        "badge": "طريقة",
        "ar": "الاستدلال بالترجع وتطبيقات",
        "fr": "Raisonnement par récurrence et applications",
        "weight": 1.5
       }
      ]
     }
    ]
   },
   {
    "id": "L2",
    "ar": "عموميات حول الدوال",
    "fr": "Généralités sur les Fonctions",
    "h": 15,
    "w": "2 – 5",
    "capacities": [
     "مقارنة دالتين وتحديد المطاريف والرتابة والدورية",
     "دراسة مركب دالتين والتمثيل المبياني للدوال المرجعية وحل معادلات ومتراجحات مبيانيا"
    ],
    "capacitiesFR": [
     "Comparer deux fonctions, déterminer extremums, monotonie et périodicité",
     "Étudier composée de fonctions, fonctions usuelles et résolution graphique"
    ],
    "sections": [
     {
      "ar": "I. مفاهيم أساسية والرتابة والمطاريف",
      "fr": "I. Notions de base, monotonie et extremums",
      "items": [
       {
        "badge": "تذكير",
        "ar": "مجموعة تعريف دالة، الزوجية والفردية والتأويل المبياني",
        "fr": "Domaine, parité et symétries",
        "weight": 1.5
       },
       {
        "badge": "تعريف",
        "ar": "الدالة المكبورة، المصغورة والمحدودة — المطاريف المطلقة والنسبية",
        "fr": "Fonctions majorées, minorées, bornées et extremums",
        "weight": 1.5
       },
       {
        "badge": "تعريف",
        "ar": "رتابة دالة ومعدل التغير ومقارنة دالتين جبريا ومبيانيا",
        "fr": "Monotonie, taux de variation et comparaison",
        "weight": 1.5
       },
       {
        "badge": "تعريف",
        "ar": "الدالة الدورية — دور دالة",
        "fr": "Fonction périodique — période d'une fonction"
       }
      ]
     },
     {
      "ar": "II. الدوال المرجعية ومركب دالتين",
      "fr": "II. Fonctions de référence et composée",
      "items": [
       {
        "badge": "خاصية",
        "ar": "الدوال المرجعية: $ax^2+bx+c$، $\\frac{ax+b}{cx+d}$، $\\sqrt{x+a}$، $ax^3$ وتمثيلها",
        "fr": "Fonctions de référence et représentations graphiques",
        "weight": 2
       },
       {
        "badge": "تعريف",
        "ar": "مركب دالتين $g\\circ f$، مجموعة تعريفه ورتابته",
        "fr": "Composée g∘f : domaine et sens de variation",
        "weight": 1.5
       },
       {
        "badge": "تطبيق",
        "ar": "التمثيل المبياني لدوال مرتبطة بدالة مرجعية (إزاحة وانعكاس)",
        "fr": "Courbes déduites par translation/symétrie"
       },
       {
        "badge": "TICE",
        "ar": "استعمال GeoGebra للحل المبياني للمعادلات والمتراجحات",
        "fr": "Résolution graphique avec GeoGebra"
       }
      ]
     }
    ]
   },
   {
    "id": "L3",
    "ar": "المرجح في المستوى",
    "fr": "Barycentre dans le Plan",
    "h": 6,
    "w": "6 – 7",
    "capacities": [
     "إنشاء مرجح نقطتين أو أكثر وتوظيف التجميعية والخاصية المميزة في الاستقامية وتلاقي المستقيمات"
    ],
    "capacitiesFR": [
     "Construire le barycentre et démontrer alignement, concours et lieux"
    ],
    "sections": [
     {
      "ar": "I. مرجح نقطتين وعدة نقط",
      "fr": "I. Barycentre de points pondérés",
      "items": [
       {
        "badge": "نشاط بنائي",
        "ar": "نشاط تمهيدي: توازن رافعة ومفهوم مركز الكتلة (المرجح)",
        "fr": "Activité : équilibre et centre de masse",
        "weight": 0.75
       },
       {
        "badge": "تعريف",
        "ar": "مرجح نقطتين متزنتين — الوجود والوحدانية والخاصية المميزة",
        "fr": "Barycentre de 2 points : existence, unicité, caractérisation",
        "weight": 1.25
       },
       {
        "badge": "خاصية",
        "ar": "ثبات المرجح وإحداثيات المرجح في معلم",
        "fr": "Homogénéité et coordonnées du barycentre"
       },
       {
        "badge": "تعريف",
        "ar": "مرجح ثلاث وأربع نقط وتجميعية المرجح",
        "fr": "Barycentre de 3 ou 4 points et associativité",
        "weight": 1.5
       },
       {
        "badge": "تطبيق",
        "ar": "إثبات الاستقامية وتلاقي المستقيمات وتحديد مجموعات النقط",
        "fr": "Alignement, concours et lieux géométriques",
        "weight": 1.5
       }
      ]
     }
    ]
   },
   {
    "id": "L4",
    "ar": "الجداء السلمي وتطبيقاته",
    "fr": "Produit Scalaire et Applications",
    "h": 14,
    "w": "7 – 10",
    "capacities": [
     "توظيف مبرهنة الكاشي والصيغة التحليلية للجداء السلمي والمتجهة المنظمية ومسافة نقطة عن مستقيم",
     "تحديد معادلة ديكارتية وتمثيل بارامتري لدائرة ودراسة الأوضاع النسبية لمستقيم ودائرة"
    ],
    "capacitiesFR": [
     "Appliquer Al-Kashi, formule analytique, vecteur normal et distance point-droite",
     "Déterminer équations du cercle et étudier positions relatives droite-cercle"
    ],
    "sections": [
     {
      "ar": "I. الجداء السلمي والعلاقات المترية",
      "fr": "I. Produit scalaire et relations métriques",
      "items": [
       {
        "badge": "تذكير",
        "ar": "تعريف الجداء السلمي وخاصياته والتعامد",
        "fr": "Produit scalaire, propriétés et orthogonalité",
        "weight": 1.5
       },
       {
        "badge": "خاصية",
        "ar": "مبرهنة الكاشي، مبرهنة المتوسط وقانون الجيوب في مثلث",
        "fr": "Théorème d’Al-Kashi, médiane et loi des sinus",
        "weight": 2
       }
      ]
     },
     {
      "ar": "II. تحليلية الجداء السلمي والدائرة",
      "fr": "II. Étude analytique et cercle",
      "items": [
       {
        "badge": "خاصية",
        "ar": "الصيغة التحليلية للجداء السلمي وحساب $\\cos(\\vec{u},\\vec{v})$ و$\\sin(\\vec{u},\\vec{v})$",
        "fr": "Expression analytique, cos et sin d’un angle orienté",
        "weight": 2
       },
       {
        "badge": "خاصية",
        "ar": "المتجهة المنظمية لمستقيم ومسافة نقطة عن مستقيم",
        "fr": "Vecteur normal et distance point-droite",
        "weight": 2
       },
       {
        "badge": "تعريف",
        "ar": "معادلة ديكارتية وتمثيل بارامتري لدائرة ودراسة $x^2+y^2+ax+by+c=0$",
        "fr": "Équations du cercle et ensembles de points",
        "weight": 3
       },
       {
        "badge": "طريقة",
        "ar": "الوضع النسبي لمستقيم ودائرة ومعادلة المماس والحل المبياني لمتراجحات",
        "fr": "Intersection droite-cercle, tangente et régions du plan",
        "weight": 3.5
       }
      ]
     }
    ]
   },
   {
    "id": "L5",
    "ar": "المتتاليات العددية",
    "fr": "Suites Numériques",
    "h": 10,
    "w": "11 – 13",
    "capacities": [
     "دراسة رتابة ومحدودية متتالية وتحديد الحد العام والمجموع للمتتاليات الحسابية والهندسية"
    ],
    "capacitiesFR": [
     "Étudier monotonie, suites bornées, arithmétiques et géométriques"
    ],
    "sections": [
     {
      "ar": "I. عموميات والمتتاليات الحسابية والهندسية",
      "fr": "I. Généralités, suites arithmétiques et géométriques",
      "items": [
       {
        "badge": "نشاط بنائي",
        "ar": "أنشطة تمهيدية للنمذجة بمتتالية ترجعية",
        "fr": "Activité : modélisation par suite récurrente",
        "weight": 0.75
       },
       {
        "badge": "تعريف",
        "ar": "الحد العام، المتتالية الترجعية، المحدودية، الرتابة والاستدلال بالترجع",
        "fr": "Terme général, récurrence, monotonie et bornes",
        "weight": 2.25
       },
       {
        "badge": "تعريف",
        "ar": "المتتالية الحسابية والهندسية: الحد العام والمجموع",
        "fr": "Suites arithmétiques et géométriques : terme et somme",
        "weight": 3
       },
       {
        "badge": "تطبيق",
        "ar": "دراسة متتاليات من نوع $u_{n+1}=au_n+b$ باستعمال متتالية مساعدة",
        "fr": "Suites $u_{n+1}=au_n+b$ via suite auxiliaire",
        "weight": 2.5
       },
       {
        "badge": "TICE",
        "ar": "تمثيل حدود متتالية عددية واستكشاف سلوكها بالمجدول / GeoGebra",
        "fr": "Exploration numérique des suites (tableur/GeoGebra)",
        "weight": 1.5
       }
      ]
     }
    ]
   },
   {
    "id": "L6",
    "ar": "الحساب المثلثي",
    "fr": "Calcul Trigonométrique",
    "h": 8,
    "w": "13 – 15",
    "capacities": [
     "تطبيق صيغ التحويل وحل المعادلات والمتراجحات المثلثية"
    ],
    "capacitiesFR": [
     "Appliquer les formules de transformation et résoudre équations/inéquations"
    ],
    "sections": [
     {
      "ar": "I. صيغ التحويل والمعادلات المثلثية",
      "fr": "I. Transformations et équations trigonométriques",
      "items": [
       {
        "badge": "خاصية",
        "ar": "صيغ الجمع $\\cos(a\\pm b)$ و$\\sin(a\\pm b)$ و$\\tan(a\\pm b)$ وصيغ الضعف",
        "fr": "Formules d’addition et de duplication",
        "weight": 2.5
       },
       {
        "badge": "خاصية",
        "ar": "تحويل مجموع إلى جداء وجداء إلى مجموع، وتحويل $a\\cos x+b\\sin x$",
        "fr": "Transformation somme↔produit et a cos x + b sin x",
        "weight": 2.5
       },
       {
        "badge": "طريقة",
        "ar": "حل معادلات ومتراجحات مثلثية وتوظيف الدائرة المثلثية",
        "fr": "Équations et inéquations trigonométriques",
        "weight": 3
       }
      ]
     }
    ]
   }
  ]
 },
 "1BSE_S2": {
  "key": "1BSE_S2",
  "trackCode": "1BSE",
  "semester": 2,
  "weeklyHours": 5,
  "chapters": [
   {
    "id": "L1",
    "ar": "نهاية دالة عددية",
    "fr": "Limite d'une Fonction Numérique",
    "h": 10,
    "w": "1 – 2",
    "capacities": [
     "حساب نهايات الدوال الحدودية والجذرية واللاجذرية والمثلثية وإزالة الأشكال غير المحددة"
    ],
    "capacitiesFR": [
     "Calculer les limites et lever les formes indéterminées"
    ],
    "sections": [
     {
      "ar": "I. النهاية في نقطة وعند اللانهاية",
      "fr": "I. Limites en un point et à l’infini",
      "items": [
       {
        "badge": "نشاط بنائي",
        "ar": "نشاط عددي ومبياني حول سلوك دالة بجوار نقطة أو عند اللانهاية",
        "fr": "Activité : comportement d’une fonction près d’un point/infini"
       },
       {
        "badge": "تعريف",
        "ar": "النهاية المنتهية واللامنتهية في نقطة (على اليمين واليسار) وعند $\\pm\\infty$",
        "fr": "Limites finies et infinies",
        "weight": 2
       },
       {
        "badge": "خاصية",
        "ar": "نهايات الدوال المرجعية والحدودية والجذرية، والعمليات على النهايات",
        "fr": "Limites de référence et opérations",
        "weight": 2.5
       },
       {
        "badge": "طريقة",
        "ar": "إزالة الأشكال غير المحددة (التعميل، المرافق)، النهايات المثلثية والمقارنة",
        "fr": "Levée d’indétermination, trigonométrie et comparaison",
        "weight": 4.5
       }
      ]
     }
    ]
   },
   {
    "id": "L2",
    "ar": "الدوران في المستوى",
    "fr": "La Rotation dans le Plan",
    "h": 6,
    "w": "3 – 4",
    "capacities": [
     "تعرف الدوران وخاصياته المميزة وتوظيفه في حل مسائل هندسية"
    ],
    "capacitiesFR": [
     "Caractériser la rotation et l’utiliser en géométrie plane"
    ],
    "sections": [
     {
      "ar": "I. تعريف وخاصيات الدوران",
      "fr": "I. Définition et propriétés",
      "items": [
       {
        "badge": "تعريف",
        "ar": "الدوران ذو المركز والزاوية الموجهة — الخاصية المميزة",
        "fr": "Définition de la rotation et propriété caractéristique",
        "weight": 2
       },
       {
        "badge": "خاصية",
        "ar": "الحفاظ على المسافة، قياس الزوايا، الاستقامية والمرجح",
        "fr": "Conservation des distances, angles et barycentre",
        "weight": 2
       },
       {
        "badge": "تطبيق",
        "ar": "صور الأشكال الاعتيادية ومسائل هندسية في المثلثات والمضلعات",
        "fr": "Images des figures usuelles et exercices",
        "weight": 2
       }
      ]
     }
    ]
   },
   {
    "id": "L3",
    "ar": "الاشتقاق وتطبيقاته",
    "fr": "Dérivation et Applications",
    "h": 14,
    "w": "5 – 8",
    "capacities": [
     "دراسة قابلية الاشتقاق في نقطة وتحديد معادلة المماس وأنصاف المماس",
     "حساب الدالة المشتقة وتحديد رتابة دالة ومطاريفها باستعمال إشارة المشتقة"
    ],
    "capacitiesFR": [
     "Étudier dérivabilité, tangentes, variations et extremums"
    ],
    "sections": [
     {
      "ar": "I. الاشتقاق في نقطة وعلى مجال",
      "fr": "I. Dérivabilité en un point et sur un intervalle",
      "items": [
       {
        "badge": "تعريف",
        "ar": "العدد المشتق في نقطة، معادلة المماس، والتقريب التآلفي",
        "fr": "Nombre dérivé, tangente et approximation affine",
        "weight": 2.5
       },
       {
        "badge": "تعريف",
        "ar": "الاشتقاق على اليمين واليسار — أنصاف المماس",
        "fr": "Dérivabilité à droite/gauche — demi-tangentes",
        "weight": 2
       },
       {
        "badge": "خاصية",
        "ar": "الدالة المشتقة، العمليات ومشتقات الدوال الاعتيادية و$f(ax+b)$",
        "fr": "Opérations et tableau des dérivées",
        "weight": 4
       }
      ]
     },
     {
      "ar": "II. تطبيقات الاشتقاق",
      "fr": "II. Applications de la dérivation",
      "items": [
       {
        "badge": "مبرهنة",
        "ar": "إشارة المشتقة ورتابة دالة — المطاريف المحلية والمطلقة",
        "fr": "Sens de variation et extremums",
        "weight": 3.5
       },
       {
        "badge": "تطبيق",
        "ar": "مسائل الاستمثال (Optimisation) والمشتقة الثانية",
        "fr": "Problèmes d'optimisation et dérivée seconde",
        "weight": 2
       }
      ]
     }
    ]
   },
   {
    "id": "L4",
    "ar": "دراسة الدوال وتمثيلها المبياني",
    "fr": "Étude et Représentation Graphique",
    "h": 12,
    "w": "8 – 11",
    "capacities": [
     "تحديد المقاربات وعناصر التماثل والتقعر وتمثيل الدوال الحدودية والجذرية واللاجذرية"
    ],
    "capacitiesFR": [
     "Déterminer asymptotes, symétries, concavité et tracer les courbes"
    ],
    "sections": [
     {
      "ar": "I. الفروع اللانهائية والتمثيل المبياني",
      "fr": "I. Branches infinies et courbes",
      "items": [
       {
        "badge": "طريقة",
        "ar": "المقاربات الأفقية والعمودية والمائلة والفروع الشلجمية",
        "fr": "Asymptotes et branches paraboliques",
        "weight": 3.5
       },
       {
        "badge": "خاصية",
        "ar": "التقعر، نقط الانعطاف وعناصر التماثل (محور ومركز التماثل)",
        "fr": "Concavité, inflexion et éléments de symétrie",
        "weight": 2.5
       },
       {
        "badge": "تطبيق",
        "ar": "دراسة شاملة لدوال حدودية، متخاطة وجذرية وتمثيلها",
        "fr": "Études complètes de fonctions rationnelles/irrationnelles",
        "weight": 4
       },
       {
        "badge": "TICE",
        "ar": "التحقق المبياني والحلول البارامترية باستعمال GeoGebra",
        "fr": "Vérification et exploration graphique avec GeoGebra",
        "weight": 2
       }
      ]
     }
    ]
   },
   {
    "id": "L5",
    "ar": "المتجهات في الفضاء وتحليلية الفضاء",
    "fr": "Vecteurs et Géométrie Analytique dans l'Espace",
    "h": 13,
    "w": "11 – 14",
    "capacities": [
     "دراسة استقامية واستوائية المتجهات والتمثيلات البارامترية والديكارتية للمستقيم والمستوى"
    ],
    "capacitiesFR": [
     "Colinéarité, coplanarité et représentations analytiques dans l’espace"
    ],
    "sections": [
     {
      "ar": "I. المتجهات والتحليلية في الفضاء",
      "fr": "I. Vecteurs et étude analytique",
      "items": [
       {
        "badge": "تعريف",
        "ar": "المتجهات في الفضاء، الاستقامية واستوائية ثلاث متجهات",
        "fr": "Vecteurs, colinéarité et coplanarité",
        "weight": 3
       },
       {
        "badge": "خاصية",
        "ar": "الإحداثيات في معلم، التمثيل البارامتري لمستقيم ولمستوى",
        "fr": "Repère et représentations paramétriques",
        "weight": 3.5
       },
       {
        "badge": "خاصية",
        "ar": "المعادلة الديكارتية لمستوى والأوضاع النسبية لمستقيمين ومستويين",
        "fr": "Équation cartésienne de plan et intersections",
        "weight": 4
       },
       {
        "badge": "TICE",
        "ar": "تصور الأوضاع النسبية في الفضاء عبر GeoGebra 3D",
        "fr": "Visualisation 3D avec GeoGebra 3D",
        "weight": 2.5
       }
      ]
     }
    ]
   }
  ]
 },
 "1BSM_S1": {
  "key": "1BSM_S1",
  "trackCode": "1BSM",
  "semester": 1,
  "weeklyHours": 7,
  "chapters": [
   {
    "id": "L1",
    "ar": "مبادئ في المنطق",
    "fr": "Notions de Logique",
    "h": 12,
    "w": "1 – 2",
    "capacities": [
     "استعمال المكممات الكونية والوجودية وترجمة عبارات رياضية ونفيها",
     "التمييز بين أنواع الاستدلال الرياضي (الخلف، فصل الحالات، المضاد للعكس، المثال المضاد، الترجع) وتوظيفها بدقة"
    ],
    "capacitiesFR": [
     "Manipuler les quantificateurs, connecteurs et négation de propositions",
     "Maîtriser les raisonnements (absurde, contraposée, disjonction des cas, récurrence)"
    ],
    "sections": [
     {
      "ar": "I. العبارات والعمليات المنطقية والمكممات",
      "fr": "I. Propositions, connecteurs et quantificateurs",
      "items": [
       {
        "badge": "نشاط بنائي",
        "ar": "أنشطة استكشافية حول صحة العبارات واستعمال المكممات في الرياضيات",
        "fr": "Activité : vérité des propositions et quantificateurs"
       },
       {
        "badge": "تعريف",
        "ar": "العبارة، الدالة العبارية، المكمم الكوني $\\forall$ والمكمم الوجودي $\\exists$ و$\\exists!$",
        "fr": "Proposition, fonction propositionnelle, $\\forall, \\exists, \\exists!$",
        "weight": 1.5
       },
       {
        "badge": "خاصية",
        "ar": "العمليات المنطقية (النفي، العطف، الفصل، الاستلزام، التكافؤ) وجداول الحقيقة",
        "fr": "Connecteurs logiques et tables de vérité",
        "weight": 1.5
       },
       {
        "badge": "خاصية",
        "ar": "القوانين المنطقية (موركان، التجميعية، التوزيعية، التكافؤ والاستلزام المضاد للعكس)",
        "fr": "Lois logiques : De Morgan, contraposée",
        "weight": 1.5
       }
      ]
     },
     {
      "ar": "II. أنماط الاستدلال الرياضي",
      "fr": "II. Modes de raisonnement mathématique",
      "items": [
       {
        "badge": "طريقة",
        "ar": "الاستدلال الاستنتاجي، الاستدلال بالمثال المضاد، وفصل الحالات",
        "fr": "Déduction, contre-exemple et disjonction des cas",
        "weight": 1.5
       },
       {
        "badge": "طريقة",
        "ar": "الاستدلال بالخلف والاستدلال بالتكافؤات المتتالية",
        "fr": "Raisonnement par l'absurde et par équivalences successives",
        "weight": 1.5
       },
       {
        "badge": "طريقة",
        "ar": "مبدأ الاستدلال بالترجع (الترجع البسيط والترجع القوي) وتطبيقات",
        "fr": "Raisonnement par récurrence simple et forte",
        "weight": 2
       }
      ]
     }
    ]
   },
   {
    "id": "L2",
    "ar": "المجموعات والتطبيقات",
    "fr": "Ensembles et Applications",
    "h": 16,
    "w": "3 – 5",
    "capacities": [
     "إتقان العمليات على المجموعات (التقاطع، الاتحاد، المتمم، الفرق التماثلي، الجداء الديكارتي) وقوانين موركان",
     "تحديد طبيعة تطبيق (تبايني، شمولي، تقابلي)، وتحديد التطبيق العكسي ومركب تطبيقين والصورة المباشرة والعكسية"
    ],
    "capacitiesFR": [
     "Maîtriser les opérations sur les ensembles et les lois de De Morgan",
     "Étudier injectivité, surjectivité, bijectivité, réciproque et composition"
    ],
    "sections": [
     {
      "ar": "I. المجموعات والعمليات عليها",
      "fr": "I. Ensembles et opérations",
      "items": [
       {
        "badge": "تعريف",
        "ar": "تحديد مجموعة بالإدراك أو بالتفصيل، التضمن والتساوي، ومجموعة الأجزاء $\\mathcal{P}(E)$",
        "fr": "Inclusion, égalité et ensemble des parties $\\mathcal{P}(E)$",
        "weight": 1.5
       },
       {
        "badge": "خاصية",
        "ar": "التقاطع، الاتحاد، المتمم، الفرق $A\\setminus B$، الفرق التماثلي $A\\Delta B$ والجداء الديكارتي",
        "fr": "Intersection, réunion, complémentaire, différence symétrique",
        "weight": 2
       },
       {
        "badge": "تطبيق",
        "ar": "البراهين في نظرية المجموعات وقوانين التوزيعية وموركان",
        "fr": "Démonstrations sur les ensembles",
        "weight": 1.5
       }
      ]
     },
     {
      "ar": "II. التطبيقات: التباين والشمول والتقابل",
      "fr": "II. Applications : injection, surjection, bijection",
      "items": [
       {
        "badge": "تعريف",
        "ar": "التطبيق، التساوي، القصور والتمديد، والصورة المباشرة والصورة العكسية لمجموعة",
        "fr": "Application, restriction, image directe et réciproque",
        "weight": 2
       },
       {
        "badge": "تعريف",
        "ar": "التطبيق التبايني، التطبيق الشمولي، التطبيق التقابلي والتطبيق العكسي $f^{-1}$",
        "fr": "Injection, surjection, bijection et réciproque",
        "weight": 2.5
       },
       {
        "badge": "خاصية",
        "ar": "مركب تطبيقين $g\\circ f$، وخاصيات التباين والشمول والتقابل مع التركيب",
        "fr": "Composition $g\\circ f$ et propriétés",
        "weight": 2
       }
      ]
     }
    ]
   },
   {
    "id": "L3",
    "ar": "عموميات حول الدوال العددية",
    "fr": "Généralités sur les Fonctions Numériques",
    "h": 16,
    "w": "5 – 7",
    "capacities": [
     "دراسة الدوال المكبورة والمصغورة والمحدودة والدورية والرتابة والمطاريف",
     "تحديد رتابة مركب دالتين والجزء الصحيح $E(x)$ ودراسة الدوال المرجعية وتمثيلها وحل معادلات ومتراجحات مبيانيا"
    ],
    "capacitiesFR": [
     "Étudier fonctions bornées, périodiques, monotonie et extremums",
     "Étudier composée de fonctions, partie entière E(x) et résolutions graphiques"
    ],
    "sections": [
     {
      "ar": "I. الخاصيات العامة للدوال",
      "fr": "I. Propriétés générales des fonctions",
      "items": [
       {
        "badge": "تذكير",
        "ar": "مجموعة التعريف، الزوجية، الفردية وعناصر التماثل لمبيان دالة",
        "fr": "Domaine, parité et éléments de symétrie",
        "weight": 1.5
       },
       {
        "badge": "تعريف",
        "ar": "الدوال المكبورة، المصغورة، المحدودة — المطاريف المطلقة والنسبية",
        "fr": "Fonctions majorées, minorées, bornées et extremums",
        "weight": 2
       },
       {
        "badge": "تعريف",
        "ar": "الدالة الدورية — دالة الجزء الصحيح $x\\mapsto E(x)$ وخاصياتها ومنحناها",
        "fr": "Périodicité et fonction partie entière E(x)",
        "weight": 2
       }
      ]
     },
     {
      "ar": "II. الرتابة ومركب دالتين والدوال المرجعية",
      "fr": "II. Monotonie, composition et fonctions usuelles",
      "items": [
       {
        "badge": "خاصية",
        "ar": "تغيرات ورتابة $f+\\lambda$، $\\lambda f$، $g\\circ f$ ومقارنة دالتين",
        "fr": "Variations des opérations et composée g∘f",
        "weight": 2
       },
       {
        "badge": "تطبيق",
        "ar": "دراسة وتمثيل $ax^3$، $\\sqrt{x+a}$، والدوال المرتبطة بالجزء الصحيح والقيمة المطلقة",
        "fr": "Représentation des fonctions usuelles et partie entière",
        "weight": 2
       },
       {
        "badge": "TICE",
        "ar": "استغلال GeoGebra لتحديد صورة مجال وحل معادلات ومتراجحات بارامترية مبيانيا",
        "fr": "Exploitation graphique avec GeoGebra",
        "weight": 1.5
       }
      ]
     }
    ]
   },
   {
    "id": "L4",
    "ar": "المرجح في المستوى",
    "fr": "Barycentre dans le Plan",
    "h": 8,
    "w": "8",
    "capacities": [
     "إنشاء مرجح نقط متزنة واستعمال خاصيتي الثبات والتجميعية وإحداثيات المرجح",
     "توظيف المرجح في إثبات استقامية نقط وتلاقي مستقيمات وتحديد مجموعات نقط هندسية"
    ],
    "capacitiesFR": [
     "Construire le barycentre et utiliser homogénéité et associativité",
     "Démontrer alignement, concours et déterminer des lieux géométriques"
    ],
    "sections": [
     {
      "ar": "I. مرجح نقطتين وعدة نقط وتطبيقاته",
      "fr": "I. Barycentre et applications géométriques",
      "items": [
       {
        "badge": "تعريف",
        "ar": "مرجح نقطتين، الخاصية المميزة، الثبات، الإحداثيات ومركز الثقل",
        "fr": "Barycentre de 2 points, caractérisation et coordonnées",
        "weight": 2
       },
       {
        "badge": "خاصية",
        "ar": "تعميم لـ n نقطة، التجميعية، إثبات الاستقامية وتلاقي المستقيمات ومجموعات النقط",
        "fr": "Associativité, alignement, concours et ensembles de points",
        "weight": 3
       }
      ]
     }
    ]
   },
   {
    "id": "L5",
    "ar": "الجداء السلمي في المستوى وتطبيقاته",
    "fr": "Produit Scalaire dans le Plan",
    "h": 16,
    "w": "9 – 11",
    "capacities": [
     "توظيف الصيغة التحليلية للجداء السلمي والمتجهة المنظمية لحساب مسافة نقطة عن مستقيم وزوايا مثلث",
     "تحديد معادلة ديكارتية وتمثيل بارامتري لدائرة ودراسة تقاطع دائرة ومستقيم ومعادلة المماس"
    ],
    "capacitiesFR": [
     "Utiliser produit scalaire analytique, vecteur normal et distance point-droite",
     "Déterminer équations cartésienne et paramétrique d’un cercle et tangentes"
    ],
    "sections": [
     {
      "ar": "I. الجداء السلمي التحليلي والمستقيم",
      "fr": "I. Produit scalaire analytique et droite",
      "items": [
       {
        "badge": "تذكير",
        "ar": "الجداء السلمي، مبرهنة الكاشي، مبرهنة المتوسط وقانون الجيوب",
        "fr": "Produit scalaire, Al-Kashi, médiane",
        "weight": 2
       },
       {
        "badge": "خاصية",
        "ar": "الصيغة التحليلية للجداء السلمي و$\\det(\\vec{u},\\vec{v})$، حساب $\\cos\\theta$ و$\\sin\\theta$ ومساحة مثلث",
        "fr": "Expression analytique, cosθ, sinθ et aire",
        "weight": 2
       },
       {
        "badge": "خاصية",
        "ar": "المتجهة المنظمية على مستقيم، التعامد، ومسافة نقطة عن مستقيم",
        "fr": "Vecteur normal et distance point-droite",
        "weight": 2
       }
      ]
     },
     {
      "ar": "II. الدراسة التحليلية للدائرة",
      "fr": "II. Étude analytique du cercle",
      "items": [
       {
        "badge": "تعريف",
        "ar": "معادلة ديكارتية لدائرة (بمركز وشعاع أو بقطر)، وتمثيل بارامتري لدائرة",
        "fr": "Équation cartésienne et représentation paramétrique du cercle",
        "weight": 2.5
       },
       {
        "badge": "طريقة",
        "ar": "دراسة المجموعة $x^2+y^2+ax+by+c=0$ والأوضاع النسبية لدائرة ومستقيم",
        "fr": "Ensemble de points et intersection droite-cercle",
        "weight": 2.5
       },
       {
        "badge": "تطبيق",
        "ar": "معادلة المماس لدائرة والحل المبياني لمتراجحات تحددها دائرة",
        "fr": "Tangente au cercle et régions du plan",
        "weight": 2
       }
      ]
     }
    ]
   },
   {
    "id": "L6",
    "ar": "الحساب المثلثي",
    "fr": "Calcul Trigonométrique",
    "h": 10,
    "w": "11 – 13",
    "capacities": [
     "البرهان على صيغ التحويل باستعمال الجداء السلمي وتوظيفها في التبسيط",
     "حل معادلات ومتراجحات مثلثية ومعادلات من الشكل a cos x + b sin x = c"
    ],
    "capacitiesFR": [
     "Démontrer et appliquer les formules d’addition, duplication et factorisation",
     "Résoudre équations et inéquations trigonométriques"
    ],
    "sections": [
     {
      "ar": "I. صيغ التحويل والمعادلات المثلثية",
      "fr": "I. Formules de transformation et équations",
      "items": [
       {
        "badge": "خاصية",
        "ar": "صيغ الجمع $\\cos(a\\pm b)$، $\\sin(a\\pm b)$، $\\tan(a\\pm b)$ وصيغ الضعف",
        "fr": "Formules d’addition et de duplication",
        "weight": 2
       },
       {
        "badge": "خاصية",
        "ar": "تحويل جداء إلى مجموع، ومجموع إلى جداء، وتعبير $\\cos x, \\sin x$ بدلالة $\\tan\\frac{x}{2}$",
        "fr": "Transformation produit↔somme et tangente de l’arc moitié",
        "weight": 2
       },
       {
        "badge": "طريقة",
        "ar": "تحويل $a\\cos x+b\\sin x$ وحل المعادلات والمتراجحات المثلثية في مجالات معطاة",
        "fr": "Équations a cos x + b sin x = c et inéquations",
        "weight": 2.5
       }
      ]
     }
    ]
   },
   {
    "id": "L7",
    "ar": "المتتاليات العددية",
    "fr": "Suites Numériques",
    "h": 12,
    "w": "13 – 15",
    "capacities": [
     "دراسة رتابة ومحدودية متتالية باستعمال الترجع وتحديد الحد العام والمجموع",
     "دراسة متتاليات حسابية وهندسية ومتتاليات تؤول إليها (أو متجانسة) في مسائل رياضية"
    ],
    "capacitiesFR": [
     "Étudier monotonie et bornes par récurrence",
     "Maîtriser suites arithmétiques, géométriques et arithmético-géométriques"
    ],
    "sections": [
     {
      "ar": "I. عموميات والرتابة والمحدودية",
      "fr": "I. Généralités, monotonie et bornes",
      "items": [
       {
        "badge": "تعريف",
        "ar": "طرق تعريف متتالية (صيغة صريحة، ترجعية)، الرتابة والمحدودية باستعمال الترجع",
        "fr": "Définition d’une suite, monotonie et suites bornées",
        "weight": 2.5
       }
      ]
     },
     {
      "ar": "II. المتتاليات الحسابية والهندسية",
      "fr": "II. Suites arithmétiques et géométriques",
      "items": [
       {
        "badge": "خاصية",
        "ar": "المتتالية الحسابية والمتتالية الهندسية: الحد العام، خاصية الوسط والمجموع",
        "fr": "Terme général et sommes de termes consécutifs",
        "weight": 2.5
       },
       {
        "badge": "تطبيق",
        "ar": "المتتاليات الترجعية $u_{n+1}=au_n+b$ و $u_{n+1}=\\frac{au_n+b}{cu_n+d}$ باستعمال متتالية مساعدة",
        "fr": "Suites récurrentes et homographiques via suite auxiliaire",
        "weight": 3
       }
      ]
     }
    ]
   }
  ]
 },
 "1BSM_S2": {
  "key": "1BSM_S2",
  "trackCode": "1BSM",
  "semester": 2,
  "weeklyHours": 7,
  "chapters": [
   {
    "id": "L1",
    "ar": "نهاية دالة عددية",
    "fr": "Limite d'une Fonction Numérique",
    "h": 14,
    "w": "1 – 2",
    "capacities": [
     "إتقان حساب النهايات باستعمال التعميل، المرافق، التغيير، والنهايات المثلثية والمقارنة"
    ],
    "capacitiesFR": [
     "Calculer les limites et utiliser comparaison et limites trigonométriques"
    ],
    "sections": [
     {
      "ar": "I. النهاية في نقطة وعند اللانهاية",
      "fr": "I. Limites en un point et à l’infini",
      "items": [
       {
        "badge": "تعريف",
        "ar": "التعريف بالكممات (مقاربة أولية) للنهاية المنتهية واللامنتهية واليمين واليسار",
        "fr": "Limites finies/infinies, à droite et à gauche",
        "weight": 2
       },
       {
        "badge": "خاصية",
        "ar": "العمليات على النهايات والأشكال غير المحددة وتقنيات إزالتها",
        "fr": "Opérations et levée des formes indéterminées",
        "weight": 3
       },
       {
        "badge": "خاصية",
        "ar": "النهايات بالترتيب والمقارنة والتأطير والنهايات المثلثية ($\\frac{\\sin x}{x}$, $\\frac{1-\\cos x}{x^2}$)",
        "fr": "Comparaison, encadrement et limites trigonométriques",
        "weight": 3
       }
      ]
     }
    ]
   },
   {
    "id": "L2",
    "ar": "الدوران في المستوى",
    "fr": "La Rotation dans le Plan",
    "h": 8,
    "w": "3",
    "capacities": [
     "التعرف على الدوران ومركب دورانات واستعماله في الإثبات الهندسي وإنشاء أشكال"
    ],
    "capacitiesFR": [
     "Maîtriser la rotation, sa composée et ses applications géométriques"
    ],
    "sections": [
     {
      "ar": "I. الدوران وخاصياته المميزة",
      "fr": "I. Rotation et propriétés caractéristiques",
      "items": [
       {
        "badge": "تعريف",
        "ar": "الدوران، الخاصية المميزة، الحفاظ على المسافات والزوايا الموجهة والمرجح",
        "fr": "Rotation, conservation des distances, angles et barycentre",
        "weight": 2.5
       },
       {
        "badge": "تطبيق",
        "ar": "صور الأشكال الاعتيادية (مستقيم، قطعة، دائرة) وحل مسائل هندسية",
        "fr": "Images des figures usuelles et géométrie plane",
        "weight": 2.5
       }
      ]
     }
    ]
   },
   {
    "id": "L3",
    "ar": "الاشتقاق ودراسة الدوال وتمثيلها",
    "fr": "Dérivation et Étude des Fonctions",
    "h": 22,
    "w": "4 – 7",
    "capacities": [
     "دراسة قابلية الاشتقاق في نقطة وتحديد معادلة المماس وأنصاف المماس والمشتقة الأولى والثانية",
     "إنجاز دراسة شاملة لدوال حدودية، جذرية، لاجذرية ومثلثية وإنشاء منحنياتها"
    ],
    "capacitiesFR": [
     "Étudier dérivabilité, tangentes, variations, branches infinies et courbes"
    ],
    "sections": [
     {
      "ar": "I. الاشتقاق والعمليات",
      "fr": "I. Dérivation et opérations",
      "items": [
       {
        "badge": "تعريف",
        "ar": "الاشتقاق في نقطة، على اليمين واليسار، التأويل الهندسي والتقريب التآلفي",
        "fr": "Dérivabilité, demi-tangentes et approximation affine",
        "weight": 2.5
       },
       {
        "badge": "خاصية",
        "ar": "مشتقات الدوال الاعتيادية، العمليات، ومشتقة مركب دالتين $g(ax+b)$",
        "fr": "Dérivées usuelles et opérations",
        "weight": 3
       }
      ]
     },
     {
      "ar": "II. تطبيقات الاشتقاق والفروع اللانهائية",
      "fr": "II. Applications, branches infinies et courbes",
      "items": [
       {
        "badge": "مبرهنة",
        "ar": "الرتابة والمطاريف، التقعر ونقط الانعطاف باستعمال المشتقة الثانية",
        "fr": "Monotonie, extremums, concavité et inflexion",
        "weight": 3
       },
       {
        "badge": "طريقة",
        "ar": "الفروع اللانهائية (المقاربات المائلة، الفروع الشلجمية) وعناصر التماثل",
        "fr": "Asymptotes obliques, branches paraboliques et symétries",
        "weight": 3
       },
       {
        "badge": "TICE",
        "ar": "دراسة شاملة لدوال مثلثية ولاجذرية وتمثيلها باستعمال GeoGebra",
        "fr": "Étude complète de fonctions et GeoGebra",
        "weight": 3
       }
      ]
     }
    ]
   },
   {
    "id": "L4",
    "ar": "مبادئ في الحسابيات في ℤ",
    "fr": "Arithmétique dans ℤ",
    "h": 12,
    "w": "8 – 10",
    "capacities": [
     "توظيف قابلية القسمة في ℤ، خوارزمية إقليدس، الأعداد الأولية والموافقات بترديد n في حل مسائل"
    ],
    "capacitiesFR": [
     "Utiliser divisibilité dans ℤ, PGCD, PPCM, décomposition et congruences"
    ],
    "sections": [
     {
      "ar": "I. قابلية القسمة، الأعداد الأولية والموافقات",
      "fr": "I. Divisibilité, nombres premiers et congruences",
      "items": [
       {
        "badge": "تعريف",
        "ar": "قابلية القسمة في $\\mathbb{Z}$ والقسمة الإقليدية في $\\mathbb{Z}$",
        "fr": "Divisibilité et division euclidienne dans ℤ",
        "weight": 2.5
       },
       {
        "badge": "خاصية",
        "ar": "الأعداد الأولية، التفكيك إلى عوامل أولية، القاسم المشترك الأكبر والمضاعف المشترك الأصغر",
        "fr": "Nombres premiers, PGCD et PPCM",
        "weight": 3
       },
       {
        "badge": "تعريف",
        "ar": "الموافقة بترديد $n$ ($\\equiv [n]$)، الخاصيات، وحل المعادلات في $\\mathbb{Z}/n\\mathbb{Z}$",
        "fr": "Congruence modulo n et résolution d’équations",
        "weight": 3.5
       }
      ]
     }
    ]
   },
   {
    "id": "L5",
    "ar": "التعداد",
    "fr": "Dénombrement",
    "h": 10,
    "w": "10 – 12",
    "capacities": [
     "تحديد رئيسي مجموعة منتهية وتطبيق المبدأ الأساسي للتعداد والترتيبات والتبديلات والتأليفات وصيغة الحدانية"
    ],
    "capacitiesFR": [
     "Calculer cardinaux, arrangements, permutations, combinaisons et formule du binôme"
    ],
    "sections": [
     {
      "ar": "I. المجموعات المنتهية وصيغ التعداد",
      "fr": "I. Ensembles finis et formules de dénombrement",
      "items": [
       {
        "badge": "خاصية",
        "ar": "رئيسي مجموعة منتهية، مبدأ الضم والاختزال، والمبدأ الأساسي للتعداد",
        "fr": "Cardinal d’un ensemble fini et principe multiplicatif",
        "weight": 2.5
       },
       {
        "badge": "تعريف",
        "ar": "الترتيبات بتكرار وبدون تكرار $A_n^p$، التبديلات $n!$، والتأليفات $C_n^p$ ومثلث باسكال",
        "fr": "Arrangements, permutations, combinaisons et Pascal",
        "weight": 3
       },
       {
        "badge": "مبرهنة",
        "ar": "صيغة الحدانية لنيوتن وتطبيقاتها ومسائل السحب",
        "fr": "Formule du binôme de Newton et applications",
        "weight": 2.5
       }
      ]
     }
    ]
   },
   {
    "id": "L6",
    "ar": "المتجهات وتحليلية الفضاء والجداء السلمي في الفضاء",
    "fr": "Géométrie dans l'Espace",
    "h": 17,
    "w": "12 – 14",
    "capacities": [
     "دراسة الاستقامية والاستوائية والتمثيل البارامتري والمعادلة الديكارتية لمستقيم ومستوى",
     "توظيف الجداء السلمي في الفضاء لحساب المسافات ومعادلة مستوى ومعادلة فلكة"
    ],
    "capacitiesFR": [
     "Colinéarité, coplanarité, représentations et produit scalaire dans l’espace"
    ],
    "sections": [
     {
      "ar": "I. المتجهات والتحليلية في الفضاء",
      "fr": "I. Vecteurs et géométrie analytique",
      "items": [
       {
        "badge": "تعريف",
        "ar": "الحساب المتجهي في الفضاء، استقامية واستوائية المتجهات والمحددة في الفضاء",
        "fr": "Vecteurs, colinéarité, coplanarité et déterminant",
        "weight": 3
       },
       {
        "badge": "خاصية",
        "ar": "التمثيل البارامتري لمستقيم ومستوى، المعادلة الديكارتية لمستوى والأوضاع النسبية",
        "fr": "Représentations paramétriques, équation de plan et intersections",
        "weight": 3.5
       }
      ]
     },
     {
      "ar": "II. الجداء السلمي في الفضاء",
      "fr": "II. Produit scalaire dans l’espace",
      "items": [
       {
        "badge": "تعريف",
        "ar": "الجداء السلمي في الفضاء، المنظم، المتجهة المنظمية ومسافة نقطة عن مستوى",
        "fr": "Produit scalaire, vecteur normal et distance point-plan",
        "weight": 3
       },
       {
        "badge": "تعريف",
        "ar": "تقديم الفلكة ومعادلتها الديكارتية وتقاطعها مع مستوى ومستقيم",
        "fr": "Introduction à la sphère et positions relatives",
        "weight": 3
       }
      ]
     }
    ]
   }
  ]
 },
 "2BECO_S1": {
  "key": "2BECO_S1",
  "trackCode": "2BECO",
  "semester": 1,
  "weeklyHours": 4,
  "chapters": [
   {
    "id": "L1",
    "ar": "الاتصال والاشتقاق ودراسة الدوال",
    "fr": "Continuité, Dérivation et Étude de Fonctions",
    "h": 18,
    "w": "1 – 5",
    "capacities": [
     "دراسة الاتصال ومبرهنة القيم الوسيطية وتحديد الدالة العكسية ودالة الجذر من الرتبة n",
     "توظيف الاشتقاق والتقعر والفروع اللانهائية في دراسة دوال اقتصادية (التكلفة الحدية، الربح الأقصى)"
    ],
    "capacitiesFR": [
     "Étudier continuité, T.V.I., réciproque et racine n-ième",
     "Appliquer dérivation et concavité aux fonctions économiques (coût marginal, profit)"
    ],
    "sections": [
     {
      "ar": "I. الاتصال ومبرهنة القيم الوسيطية والدالة العكسية",
      "fr": "I. Continuité, T.V.I. et bijection réciproque",
      "items": [
       {
        "badge": "تذكير",
        "ar": "النهايات الاعتيادية والأشكال غير المحددة",
        "fr": "Rappels sur les limites",
        "weight": 2
       },
       {
        "badge": "تعريف",
        "ar": "الاتصال في نقطة وعلى مجال وصورة مجال بدالة متصلة",
        "fr": "Continuité et image d'un intervalle",
        "weight": 2
       },
       {
        "badge": "مبرهنة",
        "ar": "مبرهنة القيم الوسيطية وتطبيقاتها على حل المعادلات",
        "fr": "T.V.I. et résolution d’équations",
        "weight": 2
       },
       {
        "badge": "مبرهنة",
        "ar": "الدالة العكسية ودالة الجذر من الرتبة $n$",
        "fr": "Fonction réciproque et $\\sqrt[n]{x}$",
        "weight": 2
       }
      ]
     },
     {
      "ar": "II. الاشتقاق ودراسة الدوال وتطبيقاتها الاقتصادية",
      "fr": "II. Dérivation, étude de fonctions et économie",
      "items": [
       {
        "badge": "خاصية",
        "ar": "مشتقة مركب دالتين ومشتقة الدالة العكسية والجذر النوني",
        "fr": "Dérivées composées et réciproque",
        "weight": 2.5
       },
       {
        "badge": "طريقة",
        "ar": "التقعر ونقط الانعطاف، الفروع اللانهائية والتمثيل المبياني",
        "fr": "Concavité, asymptotes et courbes",
        "weight": 3.5
       },
       {
        "badge": "تطبيق",
        "ar": "تطبيقات اقتصادية: دالة التكلفة، التكلفة الحدية، المرونة والربح الأقصى",
        "fr": "Applications économiques : coût marginal et profit optimal",
        "weight": 4
       }
      ]
     }
    ]
   },
   {
    "id": "L2",
    "ar": "المتتاليات العددية",
    "fr": "Suites Numériques",
    "h": 12,
    "w": "6 – 9",
    "capacities": [
     "دراسة تقارب متتالية عددية وحساب نهايتها وتوظيف المتتاليات المساعدة",
     "نمذجة وضعيات مالية واقتصادية بمتتاليات ترجعية (الفوائد المركبة، الاستهلاك، الإنتاج)"
    ],
    "capacitiesFR": [
     "Étudier la convergence des suites récurrentes",
     "Modéliser des situations financières (intérêts composés, amortissement)"
    ],
    "sections": [
     {
      "ar": "I. نهاية متتالية والمتتاليات الترجعية",
      "fr": "I. Limites et suites récurrentes",
      "items": [
       {
        "badge": "تذكير",
        "ar": "المتتاليات الحسابية والهندسية، الرتابة والاستدلال بالترجع",
        "fr": "Rappels : suites arithmétiques, géométriques, récurrence",
        "weight": 2
       },
       {
        "badge": "خاصية",
        "ar": "نهايات $n^r$ و $q^n$ ومصاديق التقارب (المقارنة والتأطير والرتابة)",
        "fr": "Limites de référence et critères de convergence",
        "weight": 3
       },
       {
        "badge": "مبرهنة",
        "ar": "المتتالية الترجعية $u_{n+1}=f(u_n)$ ودراستها بمتتالية مساعدة",
        "fr": "Suites récurrentes et suites auxiliaires",
        "weight": 3.5
       },
       {
        "badge": "تطبيق",
        "ar": "مسائل اقتصادية ومالية (الفوائد المركبة وتطور الرأسمال والإنتاج)",
        "fr": "Applications financières : capitalisation et évolution",
        "weight": 3.5
       }
      ]
     }
    ]
   },
   {
    "id": "L3",
    "ar": "الدوال الأصلية والدوال اللوغاريتمية",
    "fr": "Primitives et Fonctions Logarithmiques",
    "h": 15,
    "w": "10 – 15",
    "capacities": [
     "تحديد الدوال الأصلية للدوال الاعتيادية والمركبة وحل معادلات ومتراجحات لوغاريتمية",
     "دراسة دوال لوغاريتمية وتمثيلها المبياني وتطبيق اللوغاريتم العشري"
    ],
    "capacitiesFR": [
     "Déterminer les primitives usuelles et résoudre équations/inéquations avec ln",
     "Étudier des fonctions logarithmiques et le logarithme décimal"
    ],
    "sections": [
     {
      "ar": "I. الدوال الأصلية",
      "fr": "I. Fonctions primitives",
      "items": [
       {
        "badge": "تعريف",
        "ar": "الدالة الأصلية، جدول الدوال الأصلية الاعتيادية والأشكال المركبة",
        "fr": "Définition, tableau et formes composées",
        "weight": 3
       }
      ]
     },
     {
      "ar": "II. الدوال اللوغاريتمية",
      "fr": "II. Fonctions logarithmiques",
      "items": [
       {
        "badge": "تعريف",
        "ar": "تعريف $\\ln$، الخاصيات الجبرية، ومعادلات ومتراجحات تتضمن $\\ln$",
        "fr": "Définition de $\\ln$, propriétés, équations et inéquations",
        "weight": 3.5
       },
       {
        "badge": "خاصية",
        "ar": "النهايات الاعتيادية لـ $\\ln$، مشتقة $\\ln|u|$، والدوال الأصلية لـ $\\frac{u'}{u}$",
        "fr": "Limites usuelles, dérivée de $\\ln|u|$ et primitives",
        "weight": 3.5
       },
       {
        "badge": "تطبيق",
        "ar": "دراسة دوال لوغاريتمية واللوغاريتم العشري $\\log$ (نماذج وطنية اقتصاد)",
        "fr": "Études complètes et logarithme décimal (sujets Bac Éco)",
        "weight": 5
       }
      ]
     }
    ]
   }
  ]
 },
 "2BECO_S2": {
  "key": "2BECO_S2",
  "trackCode": "2BECO",
  "semester": 2,
  "weeklyHours": 4,
  "chapters": [
   {
    "id": "L1",
    "ar": "الدوال الأسية",
    "fr": "Fonctions Exponentielles",
    "h": 14,
    "w": "1 – 4",
    "capacities": [
     "حل معادلات ومتراجحات أسية وتوظيف النهايات الاعتيادية ودراسة دوال أسية وتطبيقها اقتصاديا"
    ],
    "capacitiesFR": [
     "Résoudre équations/inéquations exponentielles et étudier des fonctions économiques"
    ],
    "sections": [
     {
      "ar": "I. الدالة الأسية النبيرية وتطبيقاتها",
      "fr": "I. Fonction exponentielle et applications",
      "items": [
       {
        "badge": "تعريف",
        "ar": "تعريف $\\exp$، الخاصيات الجبرية، وحل معادلات ومتراجحات أسية",
        "fr": "Définition, propriétés, équations et inéquations",
        "weight": 3
       },
       {
        "badge": "خاصية",
        "ar": "النهايات الاعتيادية، مشتقة $e^u$، والدوال الأصلية لـ $u'e^u$",
        "fr": "Limites usuelles, dérivée et primitives",
        "weight": 3.5
       },
       {
        "badge": "تطبيق",
        "ar": "دراسة دوال أسية وتطبيقات اقتصادية (النمو والتضخم والطلب)",
        "fr": "Étude complète et applications économiques",
        "weight": 4.5
       }
      ]
     }
    ]
   },
   {
    "id": "L2",
    "ar": "الحساب التكاملي",
    "fr": "Calcul Intégral",
    "h": 12,
    "w": "5 – 8",
    "capacities": [
     "حساب التكاملات وتوظيف المكاملة بالأجزاء وحساب المساحات والقيمة المتوسطة لدالة"
    ],
    "capacitiesFR": [
     "Calculer intégrales, IPP, aires planes et valeur moyenne"
    ],
    "sections": [
     {
      "ar": "I. التكامل، المكاملة بالأجزاء والمساحات",
      "fr": "I. Intégrale, IPP et aires",
      "items": [
       {
        "badge": "تعريف",
        "ar": "التكامل، الخطانية، علاقة شال، الترتيب والقيمة المتوسطة",
        "fr": "Définition, propriétés et valeur moyenne",
        "weight": 3
       },
       {
        "badge": "طريقة",
        "ar": "المكاملة بالأجزاء وتطبيقاتها",
        "fr": "Intégration par parties",
        "weight": 3.5
       },
       {
        "badge": "تطبيق",
        "ar": "حساب المساحات وتطبيقات اقتصادية (فائض المستهلك والمنتج)",
        "fr": "Aires planes et surplus économique",
        "weight": 3.5
       }
      ]
     }
    ]
   },
   {
    "id": "L3",
    "ar": "حساب الاحتمالات",
    "fr": "Calcul des Probabilités",
    "h": 15,
    "w": "9 – 14",
    "capacities": [
     "توظيف التعداد، الاحتمال الشرطي، الاستقلالية، المتغيرات العشوائية والقانون الحداني في مواضيع الامتحان الوطني"
    ],
    "capacitiesFR": [
     "Maîtriser dénombrement, conditionnement, variables aléatoires et loi binomiale"
    ],
    "sections": [
     {
      "ar": "I. التعداد والاحتمال الشرطي",
      "fr": "I. Dénombrement et probabilités conditionnelles",
      "items": [
       {
        "badge": "تعريف",
        "ar": "التعداد (الترتيبات، التبديلات، التأليفات) ونمذجة السحبات",
        "fr": "Dénombrement et types de tirages",
        "weight": 3.5
       },
       {
        "badge": "خاصية",
        "ar": "تساوي الاحتمالات، الاحتمال الشرطي، شجرة الاحتمالات والاستقلالية",
        "fr": "Équiprobabilité, conditionnement et indépendance",
        "weight": 4
       }
      ]
     },
     {
      "ar": "II. المتغيرات العشوائية والقانون الحداني",
      "fr": "II. Variables aléatoires et loi binomiale",
      "items": [
       {
        "badge": "تعريف",
        "ar": "قانون الاحتمال، الأمل الرياضي، المغايرة والانحراف الطرازي",
        "fr": "Loi de probabilité, espérance, variance et écart-type",
        "weight": 3.5
       },
       {
        "badge": "مبرهنة",
        "ar": "القانون الحداني + مواضيع الامتحان الوطني لعلوم الاقتصاد والتدبير",
        "fr": "Loi binomiale et sujets du Bac Éco",
        "weight": 4
       }
      ]
     }
    ]
   }
  ]
 },
 "2BSE_S1": {
  "key": "2BSE_S1",
  "trackCode": "2BSE",
  "semester": 1,
  "weeklyHours": 5,
  "chapters": [
   {
    "id": "L1",
    "ar": "النهايات والاتصال",
    "fr": "Limites et Continuité",
    "h": 15,
    "w": "1 – 3",
    "capacities": [
     "دراسة اتصال دالة في نقطة وعلى مجال باستعمال حساب النهايات والعمليات والتركيب",
     "تحديد صورة قطعة أو مجال بدالة متصلة أو بدالة متصلة ورتيبة قطعا",
     "تطبيق مبرهنة القيم الوسيطية لإثبات وجود ووحدانية حل معادلة وتأطيره بالتفرع الثنائي",
     "تحديد الدالة العكسية لدالة متصلة ورتيبة قطعا وحساب نهايات وحل معادلات تتضمن جذورا من الرتبة n"
    ],
    "capacitiesFR": [
     "Étudier la continuité en un point et sur un intervalle (opérations et composition)",
     "Déterminer l'image d'un segment ou intervalle par une fonction continue",
     "Appliquer le T.V.I. et la méthode de dichotomie pour encadrer une solution",
     "Déterminer la bijection réciproque et calculer des limites avec racines n-ièmes"
    ],
    "sections": [
     {
      "ar": "I. الاتصال في نقطة والاتصال على مجال",
      "fr": "I. Continuité en un point et sur un intervalle",
      "items": [
       {
        "badge": "تذكير",
        "ar": "تذكير حول حساب النهايات (النهايات الاعتيادية، الأشكال غير المحددة والعمليات)",
        "fr": "Rappels sur les limites usuelles, formes indéterminées et opérations",
        "weight": 1.5
       },
       {
        "badge": "نشاط بنائي",
        "ar": "نشاط تمهيدي: مقاربة مبيانية لمفهوم الاتصال في نقطة",
        "fr": "Activité : approche graphique de la continuité en un point",
        "weight": 0.5
       },
       {
        "badge": "تعريف",
        "ar": "الاتصال في نقطة $x_0$ : $\\lim_{x\\to x_0} f(x)=f(x_0)$ — أمثلة وأمثلة مضادة",
        "fr": "Continuité en $x_0$ — exemples et contre-exemples"
       },
       {
        "badge": "خاصية",
        "ar": "الاتصال على اليمين وعلى اليسار في نقطة",
        "fr": "Continuité à droite et à gauche en $x_0$"
       },
       {
        "badge": "تطبيق",
        "ar": "دراسة اتصال دالة معرفة بأجزاء عند نقطة الربط",
        "fr": "Application : fonction définie par morceaux"
       },
       {
        "badge": "تعريف",
        "ar": "الاتصال على مجال — قصور دالة — اتصال الدوال الاعتيادية",
        "fr": "Continuité sur un intervalle, restriction, fonctions usuelles"
       },
       {
        "badge": "خاصية",
        "ar": "العمليات على الدوال المتصلة",
        "fr": "Opérations : $f+g$, $fg$, $\\frac{f}{g}$, $|f|$"
       },
       {
        "badge": "خاصية",
        "ar": "اتصال مركب دالتين ونهاية مركب دالتين",
        "fr": "Continuité et limite de $g\\circ f$"
       }
      ]
     },
     {
      "ar": "II. صورة مجال ومبرهنة القيم الوسيطية",
      "fr": "II. Image d'un intervalle et T.V.I.",
      "items": [
       {
        "badge": "خاصية",
        "ar": "صورة قطعة ومجال بدالة متصلة، وبدالة متصلة ورتيبة قطعا",
        "fr": "Image d'un segment / intervalle par une fonction continue",
        "weight": 1.5
       },
       {
        "badge": "مبرهنة",
        "ar": "مبرهنة القيم الوسيطية ونتائجها على المعادلة $f(x)=0$ (الوجود والوحدانية)",
        "fr": "T.V.I. : existence et unicité d'une solution de $f(x)=0$",
        "weight": 1.5
       },
       {
        "badge": "طريقة",
        "ar": "طريقة التفرع الثنائي لتأطير حل معادلة وتوظيف الحاسبة/المجدول",
        "fr": "Méthode de dichotomie pour encadrer $\\alpha$"
       }
      ]
     },
     {
      "ar": "III. الدالة العكسية ودالة الجذر من الرتبة $n$",
      "fr": "III. Fonction réciproque et racine $n$-ième",
      "items": [
       {
        "badge": "مبرهنة",
        "ar": "الدالة العكسية لدالة متصلة ورتيبة قطعا: اتصالها، رتابتها، والتماثل المبياني",
        "fr": "Bijection réciproque $f^{-1}$ : continuité, monotonie, symétrie",
        "weight": 1.5
       },
       {
        "badge": "تعريف",
        "ar": "دالة الجذر من الرتبة $n$ وخاصياتها، والعمليات على الجذور",
        "fr": "Fonction $\\sqrt[n]{x}$, propriétés et opérations"
       },
       {
        "badge": "خاصية",
        "ar": "اتصال ونهاية الدالة $x\\mapsto\\sqrt[n]{u(x)}$",
        "fr": "Continuité et limite de $\\sqrt[n]{u}$"
       },
       {
        "badge": "تعريف",
        "ar": "القوة الجذرية لعدد حقيقي موجب قطعا وخاصياتها",
        "fr": "Puissances rationnelles d'un réel strictement positif",
        "weight": 0.75
       },
       {
        "badge": "تطبيق",
        "ar": "حساب نهايات وحل معادلات ومتراجحات تتضمن جذورا من الرتبة $n$",
        "fr": "Applications : limites, équations et inéquations",
        "weight": 1.75
       }
      ]
     }
    ]
   },
   {
    "id": "L2",
    "ar": "الاشتقاق",
    "fr": "Dérivation",
    "h": 6,
    "w": "4 – 5",
    "capacities": [
     "دراسة قابلية اشتقاق دالة في نقطة وعلى اليمين واليسار وتأويلها هندسيا (مماس، نصف مماس، نقطة مزواة)",
     "حساب مشتقة مركب دالتين ومشتقة الدالة العكسية ومشتقات الجذور النونية والقوى الجذرية"
    ],
    "capacitiesFR": [
     "Étudier la dérivabilité en un point et interpréter géométriquement (tangentes, demi-tangentes)",
     "Calculer la dérivée d'une composée, d'une réciproque et des puissances rationnelles"
    ],
    "sections": [
     {
      "ar": "I. الاشتقاق في نقطة",
      "fr": "I. Dérivabilité en un point",
      "items": [
       {
        "badge": "تذكير",
        "ar": "الاشتقاق في نقطة والتأويل الهندسي: معادلة المماس والتقريب التآلفي",
        "fr": "Dérivabilité en $x_0$, tangente et approximation affine"
       },
       {
        "badge": "تعريف",
        "ar": "الاشتقاق على اليمين وعلى اليسار — نصف المماس (الأفقي، المائل والعمودي)",
        "fr": "Dérivabilité à droite / à gauche — demi-tangentes"
       },
       {
        "badge": "خاصية",
        "ar": "كل دالة قابلة للاشتقاق في نقطة متصلة فيها — مثال مضاد ($|x|$ أو $\\sqrt{x}$)",
        "fr": "Dérivabilité implique continuité — contre-exemple",
        "weight": 0.5
       }
      ]
     },
     {
      "ar": "II. الاشتقاق على مجال",
      "fr": "II. Dérivabilité sur un intervalle",
      "items": [
       {
        "badge": "خاصية",
        "ar": "الدالة المشتقة، العمليات، ومشتقات الدوال الاعتيادية",
        "fr": "Fonction dérivée, opérations et dérivées usuelles"
       },
       {
        "badge": "مبرهنة",
        "ar": "مشتقة مركب دالتين $(g\\circ f)'$",
        "fr": "Dérivée d'une fonction composée"
       },
       {
        "badge": "مبرهنة",
        "ar": "قابلية اشتقاق الدالة العكسية ومشتقتها $(f^{-1})'$",
        "fr": "Dérivabilité et dérivée de la fonction réciproque"
       },
       {
        "badge": "تطبيق",
        "ar": "مشتقة الدالة $\\sqrt[n]{u}$ والدالة $u^r$ ($r\\in\\mathbb{Q}^*$)",
        "fr": "Dérivée de $\\sqrt[n]{u}$ et de $u^r$"
       },
       {
        "badge": "تعريف",
        "ar": "المشتقة الثانية والمشتقات المتتالية",
        "fr": "Dérivée seconde et dérivées successives",
        "weight": 0.5
       }
      ]
     }
    ]
   },
   {
    "id": "L3",
    "ar": "دراسة الدوال",
    "fr": "Étude des Fonctions",
    "h": 4,
    "w": "5 – 6",
    "capacities": [
     "تحديد رتابة دالة ومطاريفها وتقعر منحناها ونقط الانعطاف باستعمال المشتقة الأولى والثانية",
     "تحديد الفروع اللانهائية وعناصر التماثل وإنشاء المنحنى واستغلاله مبيانيا (مع توظيف GeoGebra)"
    ],
    "capacitiesFR": [
     "Déterminer variations, extremums, concavité et points d’inflexion",
     "Étudier branches infinies, symétries et résoudre graphiquement"
    ],
    "sections": [
     {
      "ar": "I. تطبيقات الاشتقاق",
      "fr": "I. Applications de la dérivation",
      "items": [
       {
        "badge": "مبرهنة",
        "ar": "رتابة دالة قابلة للاشتقاق على مجال، ومطاريفها",
        "fr": "Sens de variation et extremums",
        "weight": 0.75
       },
       {
        "badge": "تعريف",
        "ar": "تقعر وتحدب منحنى ونقطة الانعطاف باستعمال $f''$",
        "fr": "Concavité, convexité et point d'inflexion",
        "weight": 0.75
       }
      ]
     },
     {
      "ar": "II. الفروع اللانهائية وعناصر التماثل",
      "fr": "II. Branches infinies et éléments de symétrie",
      "items": [
       {
        "badge": "طريقة",
        "ar": "المقاربات الأفقية والعمودية والمائلة، والاتجاهات المقاربة (فروع شلجمية)",
        "fr": "Asymptotes et branches paraboliques"
       },
       {
        "badge": "خاصية",
        "ar": "محور تماثل ومركز تماثل منحنى دالة",
        "fr": "Axe et centre de symétrie d'une courbe",
        "weight": 0.5
       },
       {
        "badge": "طريقة",
        "ar": "الوضع النسبي لمنحنى ومستقيم أو منحنيين",
        "fr": "Position relative d'une courbe et d'une droite",
        "weight": 0.5
       }
      ]
     },
     {
      "ar": "III. دراسة دوال وتمثيلها المبياني",
      "fr": "III. Étude et représentation graphique",
      "items": [
       {
        "badge": "تطبيق",
        "ar": "دراسة شاملة لدوال حدودية وجذرية ولاجذرية ومثلثية وتمثيلها",
        "fr": "Étude complète de fonctions usuelles et irrationnelles",
        "weight": 1.5
       },
       {
        "badge": "TICE",
        "ar": "استغلال المنحنى (وبرنام GeoGebra) لحل معادلات ومتراجحات مبيانيا",
        "fr": "Résolution graphique et vérification par GeoGebra"
       }
      ]
     }
    ]
   },
   {
    "id": "L4",
    "ar": "المتتاليات العددية",
    "fr": "Suites Numériques",
    "h": 10,
    "w": "7 – 8",
    "capacities": [
     "استعمال الاستدلال بالترجع ومصاديق التقارب (المتتاليات الرتيبة والمحدودة، المقارنة والتأطير) لحساب نهاية متتالية",
     "دراسة متتاليات ترجعية من نوع $u_{n+1}=f(u_n)$ وتحديد نهايتها باستعمال الاتصال والمتتالية المساعدة"
    ],
    "capacitiesFR": [
     "Utiliser récurrence et critères de convergence (monotonie/bornes, comparaison, encadrement)",
     "Étudier les suites récurrentes $u_{n+1}=f(u_n)$ et suites auxiliaires"
    ],
    "sections": [
     {
      "ar": "I. تذكير",
      "fr": "I. Rappels",
      "items": [
       {
        "badge": "تذكير",
        "ar": "الاستدلال بالترجع، المتتاليات المكبورة والمصغورة والمحدودة، والرتابة",
        "fr": "Récurrence, suites bornées et monotonie"
       },
       {
        "badge": "تذكير",
        "ar": "المتتاليات الحسابية والهندسية: الحد العام ومجموع حدود متتابعة",
        "fr": "Suites arithmétiques et géométriques : terme général et somme"
       }
      ]
     },
     {
      "ar": "II. نهاية متتالية عددية",
      "fr": "II. Limite d'une suite numérique",
      "items": [
       {
        "badge": "نشاط بنائي",
        "ar": "نشاط تمهيدي: مقاربة حدسية وعددية لتقارب متتالية",
        "fr": "Activité : approche numérique de la convergence",
        "weight": 0.75
       },
       {
        "badge": "تعريف",
        "ar": "المتتالية المتقاربة والمتتالية المتباعدة",
        "fr": "Suite convergente, suite divergente"
       },
       {
        "badge": "خاصية",
        "ar": "نهايات المتتاليات المرجعية: $n^r$ ($r\\in\\mathbb{Q}^*$) و $q^n$ حسب قيم $q$",
        "fr": "Limites de référence : $n^r$ et $q^n$",
        "weight": 1.25
       },
       {
        "badge": "خاصية",
        "ar": "العمليات على النهايات ومصاديق التقارب (المقارنة والتأطير)",
        "fr": "Opérations sur les limites, comparaison et encadrement",
        "weight": 1.5
       },
       {
        "badge": "مبرهنة",
        "ar": "تقارب كل متتالية تزايدية ومكبورة أو تناقصية ومصغورة",
        "fr": "Convergence des suites monotones bornées"
       }
      ]
     },
     {
      "ar": "III. المتتاليات من نوع $v_n=f(u_n)$ و $u_{n+1}=f(u_n)$",
      "fr": "III. Suites $f(u_n)$ et suites récurrentes",
      "items": [
       {
        "badge": "خاصية",
        "ar": "نهاية المتتالية $v_n=f(u_n)$ حيث $f$ متصلة",
        "fr": "Limite de $f(u_n)$ pour $f$ continue"
       },
       {
        "badge": "مبرهنة",
        "ar": "المتتالية $u_{n+1}=f(u_n)$: إذا تقاربت نحو $\\ell$ فإن $f(\\ell)=\\ell$",
        "fr": "Suites récurrentes : la limite vérifie $f(\\ell)=\\ell$",
        "weight": 1.25
       },
       {
        "badge": "تطبيق",
        "ar": "دراسة متتاليات ترجعية باستعمال متتالية مساعدة (نماذج وطنية)",
        "fr": "Étude de suites récurrentes à l'aide d'une suite auxiliaire",
        "weight": 2
       }
      ]
     }
    ]
   },
   {
    "id": "L5",
    "ar": "الدوال الأصلية",
    "fr": "Fonctions Primitives",
    "h": 2,
    "w": "9",
    "capacities": [
     "تحديد الدوال الأصلية للدوال الاعتيادية والأشكال المركبة على مجال",
     "تحديد الدالة الأصلية التي تحقق شرطا بدئيا معطى"
    ],
    "capacitiesFR": [
     "Déterminer les primitives des fonctions usuelles et composées",
     "Déterminer la primitive vérifiant une condition initiale"
    ],
    "sections": [
     {
      "ar": "I. تعريف وخاصيات",
      "fr": "I. Définition et propriétés",
      "items": [
       {
        "badge": "تعريف",
        "ar": "الدالة الأصلية لدالة على مجال، ووجودها لكل دالة متصلة",
        "fr": "Primitive sur un intervalle — existence",
        "weight": 0.5
       },
       {
        "badge": "خاصية",
        "ar": "مجموعة الدوال الأصلية $F+c$، والدالة الأصلية التي تحقق $F(x_0)=y_0$",
        "fr": "Ensemble des primitives et condition initiale",
        "weight": 0.5
       }
      ]
     },
     {
      "ar": "II. العمليات والجدول",
      "fr": "II. Opérations et tableau",
      "items": [
       {
        "badge": "خاصية",
        "ar": "الدالة الأصلية لـ $f+g$ و $\\lambda f$، وجدول الدوال الأصلية الاعتيادية",
        "fr": "Linéarité et tableau des primitives usuelles",
        "weight": 0.5
       },
       {
        "badge": "تطبيق",
        "ar": "الأشكال المركبة: $u'u^r$، $\\frac{u'}{u^2}$، $\\frac{u'}{\\sqrt{u}}$، $u'\\cdot(v'\\circ u)$",
        "fr": "Formes composées usuelles",
        "weight": 0.75
       }
      ]
     }
    ]
   },
   {
    "id": "L6",
    "ar": "الدوال اللوغاريتمية",
    "fr": "Fonctions Logarithmiques",
    "h": 10,
    "w": "9 – 11",
    "capacities": [
     "التمكن من الحساب الجبري على اللوغاريتم وحل معادلات ومتراجحات ونظمات لوغاريتمية",
     "توظيف النهايات الاعتيادية ودراسة دوال لوغاريتمية وتمثيلها المبياني وتحديد الدوال الأصلية لـ u'/u"
    ],
    "capacitiesFR": [
     "Maîtriser le calcul logarithmique, équations et inéquations",
     "Étudier des fonctions comportant ln et déterminer les primitives de u'/u"
    ],
    "sections": [
     {
      "ar": "I. دالة اللوغاريتم النبيري",
      "fr": "I. Fonction logarithme népérien",
      "items": [
       {
        "badge": "تعريف",
        "ar": "$\\ln$ هي الدالة الأصلية لـ $x\\mapsto\\frac{1}{x}$ على $]0,+\\infty[$ التي تنعدم في 1",
        "fr": "Définition de $\\ln$"
       },
       {
        "badge": "خاصية",
        "ar": "الخاصيات الجبرية: $\\ln(ab)$، $\\ln\\frac{a}{b}$، $\\ln(a^r)$ — العدد $e$",
        "fr": "Propriétés algébriques — le nombre e",
        "weight": 1.5
       },
       {
        "badge": "طريقة",
        "ar": "حل معادلات ومتراجحات ونظمات تتضمن $\\ln$",
        "fr": "Équations, inéquations et systèmes",
        "weight": 1.5
       }
      ]
     },
     {
      "ar": "II. دراسة الدالة $\\ln$",
      "fr": "II. Étude de la fonction $\\ln$",
      "items": [
       {
        "badge": "خاصية",
        "ar": "النهايات الاعتيادية: $\\lim_{x\\to 0^+}x\\ln x$، $\\lim_{x\\to+\\infty}\\frac{\\ln x}{x}$، $\\lim_{x\\to 0}\\frac{\\ln(1+x)}{x}$",
        "fr": "Limites usuelles de ln",
        "weight": 1.5
       },
       {
        "badge": "تطبيق",
        "ar": "التغيرات والفروع اللانهائية والتمثيل المبياني للدالة $\\ln$",
        "fr": "Variations, branches infinies et courbe de $\\ln$"
       },
       {
        "badge": "خاصية",
        "ar": "مشتقة $\\ln|u|$ والدوال الأصلية لدالة من الشكل $\\frac{u'}{u}$",
        "fr": "Dérivée de $\\ln|u|$ et primitives de $\\frac{u'}{u}$",
        "weight": 1.25
       },
       {
        "badge": "تطبيق",
        "ar": "دراسة دوال لوغاريتمية وتمثيلها المبياني (مسائل توليفية)",
        "fr": "Étude complète de fonctions logarithmiques",
        "weight": 2
       }
      ]
     },
     {
      "ar": "III. دالة اللوغاريتم للأساس $a$",
      "fr": "III. Logarithme de base $a$",
      "items": [
       {
        "badge": "تعريف",
        "ar": "الدالة $\\log_a$ واللوغاريتم العشري $\\log$، وخاصياتهما وتطبيقاتهما",
        "fr": "Fonction $\\log_a$ et logarithme décimal"
       }
      ]
     }
    ]
   },
   {
    "id": "L7",
    "ar": "الأعداد العقدية",
    "fr": "Nombres Complexes",
    "h": 13,
    "w": "12 – 15",
    "capacities": [
     "التمكن من الحساب الجبري والمثلثي والأسي في مجموعة الأعداد العقدية وحل معادلات من الدرجة الثانية",
     "ترجمة المفاهيم الهندسية (الاستقامية، التعامد، التداور، طبيعة مثلث) والتعرف على الإزاحة والتحاكي والدوران عقديا"
    ],
    "capacitiesFR": [
     "Maîtriser les formes algébrique, trigonométrique et exponentielle dans C",
     "Traduire les configurations géométriques et transformations usuelles en complexes"
    ],
    "sections": [
     {
      "ar": "I. الشكل الجبري والتمثيل الهندسي",
      "fr": "I. Forme algébrique et représentation géométrique",
      "items": [
       {
        "badge": "تعريف",
        "ar": "المجموعة $\\mathbb{C}$، الشكل الجبري، الجزء الحقيقي والتخيلي، تساوي عددين عقديين",
        "fr": "L'ensemble $\\mathbb{C}$, forme algébrique, égalité"
       },
       {
        "badge": "تعريف",
        "ar": "التمثيل الهندسي: لحق نقطة، لحق متجهة، لحق منتصف قطعة",
        "fr": "Affixe d'un point, d'un vecteur, du milieu"
       },
       {
        "badge": "خاصية",
        "ar": "العمليات في $\\mathbb{C}$ وتأويلها الهندسي، واستقامية ثلاث نقط",
        "fr": "Opérations, interprétation géométrique, alignement",
        "weight": 1.25
       }
      ]
     },
     {
      "ar": "II. المرافق والمعيار",
      "fr": "II. Conjugué et module",
      "items": [
       {
        "badge": "خاصية",
        "ar": "مرافق عدد عقدي وخاصياته الجبرية والهندسية",
        "fr": "Conjugué et propriétés"
       },
       {
        "badge": "خاصية",
        "ar": "معيار عدد عقدي وخاصياته، والمسافة $AB=|z_B-z_A|$",
        "fr": "Module, propriétés et distance",
        "weight": 1.25
       }
      ]
     },
     {
      "ar": "III. الشكل المثلثي والشكل الأسي",
      "fr": "III. Formes trigonométrique et exponentielle",
      "items": [
       {
        "badge": "تعريف",
        "ar": "عمدة عدد عقدي غير منعدم، والشكل المثلثي",
        "fr": "Argument et forme trigonométrique",
        "weight": 1.5
       },
       {
        "badge": "خاصية",
        "ar": "عمدة جداء وخارج وقوة، وصيغة موافر",
        "fr": "Arguments, opérations et formule de Moivre",
        "weight": 1.25
       },
       {
        "badge": "تعريف",
        "ar": "الترميز الأسي $e^{i\\theta}$ وصيغتا أولير، وتطبيقات (الإخطاط)",
        "fr": "Notation exponentielle, formules d'Euler, linéarisation",
        "weight": 1.5
       }
      ]
     },
     {
      "ar": "IV. المعادلات والتحويلات",
      "fr": "IV. Équations et transformations",
      "items": [
       {
        "badge": "طريقة",
        "ar": "المعادلة من الدرجة الثانية ذات المعاملات الحقيقية في $\\mathbb{C}$",
        "fr": "Équation du second degré à coefficients réels"
       },
       {
        "badge": "خاصية",
        "ar": "الكتابة العقدية للإزاحة والتحاكي والدوران",
        "fr": "Écriture complexe : translation, homothétie, rotation",
        "weight": 1.5
       },
       {
        "badge": "تطبيق",
        "ar": "التأويل الهندسي لـ $\\frac{z_C-z_A}{z_B-z_A}$: الاستقامية، التعامد، طبيعة مثلث، التداور",
        "fr": "Interprétation de $\\frac{c-a}{b-a}$ : alignement, orthogonalité, cocyclicité",
        "weight": 2
       }
      ]
     }
    ]
   }
  ]
 },
 "2BSE_S2": {
  "key": "2BSE_S2",
  "trackCode": "2BSE",
  "semester": 2,
  "weeklyHours": 5,
  "chapters": [
   {
    "id": "L1",
    "ar": "الدوال الأسية",
    "fr": "Fonctions Exponentielles",
    "h": 10,
    "w": "1 – 2",
    "capacities": [
     "التمكن من الحساب الجبري على الدالة الأسية وحل معادلات ومتراجحات ونظمات أسية",
     "توظيف النهايات الاعتيادية (التزايدات المقارنة) ودراسة دوال أسية وتمثيلها المبياني",
     "حساب مشتقة $e^u$ وتحديد الدوال الأصلية لدالة من الشكل $u'e^u$ والتعرف على الدالة الأسية للأساس $a$"
    ],
    "capacitiesFR": [
     "Résoudre équations, inéquations et systèmes comportant exp",
     "Utiliser les limites usuelles (croissances comparées) et étudier des fonctions exponentielles",
     "Déterminer les primitives de $u'e^u$ et étudier $x \\mapsto a^x$"
    ],
    "sections": [
     {
      "ar": "I. الدالة الأسية النبيرية وخاصياتها الجبرية",
      "fr": "I. Fonction exponentielle népérienne et propriétés algébriques",
      "items": [
       {
        "badge": "نشاط بنائي",
        "ar": "نشاط تمهيدي: وجود ووحدانية الدالة العكسية لـ $\\ln$ على $\\mathbb{R}$",
        "fr": "Activité : bijection réciproque de $\\ln$",
        "weight": 0.75
       },
       {
        "badge": "تعريف",
        "ar": "تعريف الدالة $\\exp$، الترميز $e^x$، الإشارة والرتابة والمنحنى",
        "fr": "Définition de $\\exp$, notation $e^x$, signe et monotonie"
       },
       {
        "badge": "خاصية",
        "ar": "الخاصيات الجبرية: $e^{a+b}$، $e^{a-b}$، $(e^a)^r$، $\\ln(e^x)=x$ و $e^{\\ln y}=y$",
        "fr": "Propriétés algébriques fondamentales"
       },
       {
        "badge": "طريقة",
        "ar": "حل معادلات ومتراجحات ونظمات تتضمن $e^x$ (مع تغيير المتغير $X=e^x$)",
        "fr": "Équations, inéquations et systèmes exponentiels",
        "weight": 1.25
       }
      ]
     },
     {
      "ar": "II. النهايات والاشتقاق ودراسة دوال أسية",
      "fr": "II. Limites, dérivation et étude de fonctions",
      "items": [
       {
        "badge": "خاصية",
        "ar": "النهايات الاعتيادية: $\\lim_{+\\infty}\\frac{e^x}{x^n}$، $\\lim_{-\\infty}x^ne^x$، $\\lim_{0}\\frac{e^x-1}{x}$",
        "fr": "Limites usuelles et croissances comparées",
        "weight": 1.5
       },
       {
        "badge": "خاصية",
        "ar": "مشتقة الدالة $e^{u(x)}$ والدوال الأصلية لدالة من الشكل $u'e^u$",
        "fr": "Dérivée de $e^u$ et primitives de $u'e^u$",
        "weight": 1.25
       },
       {
        "badge": "تطبيق",
        "ar": "دراسة شاملة لدوال أسية وتمثيلها المبياني (مع توظيف نماذج وطنية)",
        "fr": "Étude complète de fonctions exponentielles (sujets Bac)",
        "weight": 2
       },
       {
        "badge": "TICE",
        "ar": "تمثيل ومقارنة سرعة تزايد الدوال $\\ln x$، $x^n$، $e^x$ بواسطة GeoGebra",
        "fr": "Comparaison graphique des croissances avec GeoGebra",
        "weight": 0.5
       }
      ]
     },
     {
      "ar": "III. الدالة الأسية للأساس $a$",
      "fr": "III. Fonction exponentielle de base $a$",
      "items": [
       {
        "badge": "تعريف",
        "ar": "تعريف $a^x = e^{x\\ln a}$ ($a>0$)، خاصياتها، مشتقتها وتغيراتها",
        "fr": "Définition de $x\\mapsto a^x$, dérivée et variations",
        "weight": 0.75
       }
      ]
     }
    ]
   },
   {
    "id": "L2",
    "ar": "المعادلات التفاضلية",
    "fr": "Équations Différentielles",
    "h": 4,
    "w": "3",
    "capacities": [
     "حل المعادلة التفاضلية y'=ay+b وتحديد الحل الموافق لشرط بدئي معطى",
     "حل المعادلة التفاضلية y''+ay'+by=0 باستعمال المعادلة المميزة وتحديد الحل الموافق لشرطين بدئيين"
    ],
    "capacitiesFR": [
     "Résoudre y'=ay+b et déterminer la solution vérifiant une condition initiale",
     "Résoudre y''+ay'+by=0 via l'équation caractéristique et conditions initiales"
    ],
    "sections": [
     {
      "ar": "I. المعادلة التفاضلية من الرتبة الأولى $y'=ay+b$",
      "fr": "I. Équation différentielle du 1er ordre $y'=ay+b$",
      "items": [
       {
        "badge": "تعريف",
        "ar": "مفهوم المعادلة التفاضلية وحل المعادلة $y'=ay$",
        "fr": "Notion d'EDO et résolution de $y'=ay$",
        "weight": 0.75
       },
       {
        "badge": "مبرهنة",
        "ar": "الحل العام للمعادلة $y'=ay+b$ والحل الوحيد الذي يحقق $y(x_0)=y_0$",
        "fr": "Solution générale de $y'=ay+b$ et condition initiale",
        "weight": 0.75
       }
      ]
     },
     {
      "ar": "II. المعادلة التفاضلية من الرتبة الثانية $y''+ay'+by=0$",
      "fr": "II. Équation différentielle du 2nd ordre $y''+ay'+by=0$",
      "items": [
       {
        "badge": "مبرهنة",
        "ar": "المعادلة المميزة $r^2+ar+b=0$ ومناقشة الحلول حسب إشارة $\\Delta$ ($\\Delta>0$, $\\Delta=0$, $\\Delta<0$)",
        "fr": "Équation caractéristique et discussion selon le signe de Δ",
        "weight": 1.5
       },
       {
        "badge": "تطبيق",
        "ar": "تحديد الحل الموافق لشرطين بدئيين وتطبيقات فيزيائية (التذبذبات / الشحن)",
        "fr": "Conditions initiales et applications en physique"
       }
      ]
     }
    ]
   },
   {
    "id": "L3",
    "ar": "الحساب التكاملي",
    "fr": "Calcul Intégral",
    "h": 10,
    "w": "4 – 6",
    "capacities": [
     "حساب تكامل دالة متصلة باستعمال الدوال الأصلية وخاصيات التكامل (الخطانية، علاقة شال، الترتيب)",
     "استعمال تقنية المكاملة بالأجزاء وتوظيف التكامل لحساب المساحات وحجوم مجسمات الدوران",
     "تأطير تكامل وتحديد القيمة المتوسطة ودراسة متتاليات معرفة بتكامل"
    ],
    "capacitiesFR": [
     "Calculer des intégrales à l’aide des primitives et propriétés (Chasles, linéarité)",
     "Appliquer l’intégration par parties (IPP) et calculer des aires et volumes",
     "Encadrer des intégrales et étudier des suites définies par intégrale"
    ],
    "sections": [
     {
      "ar": "I. تعريف وخاصيات التكامل",
      "fr": "I. Définition et propriétés de l'intégrale",
      "items": [
       {
        "badge": "نشاط بنائي",
        "ar": "نشاط تمهيدي: مقاربة المساحة تحت منحنى دالة موجبة ومفهوم التكامل",
        "fr": "Activité : aire sous une courbe et notion d'intégrale",
        "weight": 0.75
       },
       {
        "badge": "تعريف",
        "ar": "تكامل دالة متصلة على قطعة: $\\int_a^b f(x)\\,dx = F(b)-F(a)$",
        "fr": "Définition de $\\int_a^b f(x)\\,dx$"
       },
       {
        "badge": "خاصية",
        "ar": "علاقة شال، الخطانية، والتكامل على قطعة منعدمة أو معكوسة",
        "fr": "Relation de Chasles et linéarité"
       },
       {
        "badge": "خاصية",
        "ar": "المكاملة والترتيب (الإيجابية، المقارنة، القيمة المطلقة) والقيمة المتوسطة",
        "fr": "Positivité, comparaison, encadrement et valeur moyenne",
        "weight": 1.25
       }
      ]
     },
     {
      "ar": "II. تقنيات حساب التكامل",
      "fr": "II. Techniques de calcul intégral",
      "items": [
       {
        "badge": "تطبيق",
        "ar": "حساب تكاملات باستعمال جدول الدوال الأصلية والتفكيك إلى عناصر بسيطة",
        "fr": "Calcul via primitives usuelles et décomposition"
       },
       {
        "badge": "طريقة",
        "ar": "تقنية المكاملة بالأجزاء: $\\int_a^b u'v = [uv]_a^b - \\int_a^b uv'$ (تطبيقات متتالية)",
        "fr": "Intégration par parties (IPP simple et double)",
        "weight": 1.75
       }
      ]
     },
     {
      "ar": "III. التطبيقات الهندسية والمتتاليات التكاملية",
      "fr": "III. Applications géométriques et suites intégrales",
      "items": [
       {
        "badge": "خاصية",
        "ar": "حساب مساحة حيز مستو محصور بين منحنى ومحور الأفاصيل أو بين منحنيين (بوحدة المساحة)",
        "fr": "Calcul d'aires planes (en unité d'aire)",
        "weight": 1.5
       },
       {
        "badge": "خاصية",
        "ar": "حساب حجم مجسم مولّد بدوران منحنى حول محور الأفاصيل: $V=\\pi\\int_a^b (f(x))^2\\,dx$",
        "fr": "Volume d’un solide de révolution autour de (Ox)",
        "weight": 0.75
       },
       {
        "badge": "TICE",
        "ar": "دراسة متتاليات معرفة بتكامل وتقريب المساحات بطريقة المستطيلات (GeoGebra)",
        "fr": "Suites intégrales et approximation (GeoGebra)"
       }
      ]
     }
    ]
   },
   {
    "id": "L4",
    "ar": "الهندسة الفضائية",
    "fr": "Géométrie dans l'Espace",
    "h": 14,
    "w": "7 – 10",
    "capacities": [
     "التعبير تحليليا عن الجداء السلمي والمنظم والمسافة والتعامد وتحديد معادلة ديكارتية لمستوى ومسافة نقطة عن مستوى",
     "تحديد معادلة ديكارتية لفلكة (بمركز وشعاع أو بقطر) ودراسة الأوضاع النسبية لفلكة مع مستوى أو مستقيم",
     "حساب الجداء المتجهي وتوظيفه لتحديد متجهة منظمية، مساحة مثلث، استقامية نقط، ومسافة نقطة عن مستقيم"
    ],
    "capacitiesFR": [
     "Utiliser le produit scalaire analytique, équation cartésienne d’un plan et distance point-plan",
     "Déterminer l’équation d’une sphère et étudier les intersections sphère-plan / sphère-droite",
     "Utiliser le produit vectoriel pour vecteur normal, aire d’un triangle et distance point-droite"
    ],
    "sections": [
     {
      "ar": "I. الجداء السلمي في الفضاء وتطبيقاته",
      "fr": "I. Produit scalaire dans l'espace",
      "items": [
       {
        "badge": "تعريف",
        "ar": "الجداء السلمي في الفضاء وخاصياته، والصيغة التحليلية في معلم متعامد ممنظم",
        "fr": "Produit scalaire, expression analytique et norme",
        "weight": 1.25
       },
       {
        "badge": "خاصية",
        "ar": "التعامد، المسافة بين نقطتين، ومعادلة ديكارتية لمستوى معرف بنقطة ومتجهة منظمية",
        "fr": "Orthogonalité, distance AB et équation cartésienne d'un plan",
        "weight": 1.5
       },
       {
        "badge": "خاصية",
        "ar": "توازي وتعامد مستويين، ومسافة نقطة عن مستوى $d(A,(P))$",
        "fr": "Parallélisme/orthogonalité de plans et distance point-plan",
        "weight": 1.25
       }
      ]
     },
     {
      "ar": "II. دراسة الفلكة والأوضاع النسبية",
      "fr": "II. Étude de la sphère et positions relatives",
      "items": [
       {
        "badge": "تعريف",
        "ar": "معادلة ديكارتية لفلكة معرفة بمركز وشعاع، وفلكة معرفة بقطر $[AB]$",
        "fr": "Équation cartésienne d’une sphère (centre-rayon, diamètre)",
        "weight": 1.25
       },
       {
        "badge": "طريقة",
        "ar": "تحديد طبيعة المجموعة $x^2+y^2+z^2+ax+by+cz+d=0$",
        "fr": "Identification du centre et rayon par forme canonique",
        "weight": 1.25
       },
       {
        "badge": "طريقة",
        "ar": "الوضع النسبي لفلكة ومستوى (التقاطع دائرة، المستوى المماس في نقطة)",
        "fr": "Intersection sphère-plan et plan tangent",
        "weight": 1.75
       },
       {
        "badge": "طريقة",
        "ar": "الوضع النسبي لفلكة ومستقيم معرف بتمثيل بارامتري",
        "fr": "Intersection sphère-droite (représentation paramétrique)",
        "weight": 1.25
       }
      ]
     },
     {
      "ar": "III. الجداء المتجهي في الفضاء وتطبيقاته",
      "fr": "III. Produit vectoriel dans l’espace et applications",
      "items": [
       {
        "badge": "تعريف",
        "ar": "توجيه الفضاء وتعريف الجداء المتجهي $\\vec{u}\\wedge\\vec{v}$ وخاصياته",
        "fr": "Orientation et définition de $\\vec{u}\\wedge\\vec{v}$",
        "weight": 1.25
       },
       {
        "badge": "خاصية",
        "ar": "الصيغة التحليلية للجداء المتجهي وتطبيقها لتحديد معادلة مستوى $(ABC)$",
        "fr": "Coordonnées de u∧v et équation du plan (ABC)",
        "weight": 1.25
       },
       {
        "badge": "خاصية",
        "ar": "استقامية ثلاث نقط، مساحة مثلث $\\frac{1}{2}\\|\\vec{AB}\\wedge\\vec{AC}\\|$، ومسافة نقطة عن مستقيم",
        "fr": "Alignement, aire d'un triangle et distance point-droite",
        "weight": 1.5
       },
       {
        "badge": "TICE",
        "ar": "تصور تقاطع فلكة ومستوى ومستقيم ثلاثي الأبعاد عبر GeoGebra 3D + تمارين وطنية",
        "fr": "Visualisation 3D (GeoGebra 3D) et exercices du Bac",
        "weight": 1.5
       }
      ]
     }
    ]
   },
   {
    "id": "L5",
    "ar": "حساب الاحتمالات",
    "fr": "Calcul des Probabilités",
    "h": 12,
    "w": "10 – 13",
    "capacities": [
     "توظيف التعداد (المبدأ الأساسي، الترتيبات، التبديلات، التأليفات) ونمذجة أنواع السحبات",
     "حساب الاحتمالات في حالة تساوي الاحتمالات وتوظيف الاحتمال الشرطي وشجرة الاحتمالات والاستقلالية",
     "تحديد قانون احتمال متغير عشوائي، الأمل الرياضي، المغايرة، والانحراف الطرازي وتطبيق القانون الحداني"
    ],
    "capacitiesFR": [
     "Maîtriser le dénombrement et la modélisation des tirages",
     "Utiliser équiprobabilité, probabilités conditionnelles, arbres pondérés et indépendance",
     "Déterminer loi de probabilité, espérance, variance, écart-type et loi binomiale"
    ],
    "sections": [
     {
      "ar": "I. التعداد ونمذجة السحبات",
      "fr": "I. Dénombrement et types de tirages",
      "items": [
       {
        "badge": "تذكير",
        "ar": "المبدأ الأساسي للتعداد (مبدأ الجداء) وعدد التطبيقات",
        "fr": "Principe fondamental du dénombrement"
       },
       {
        "badge": "تعريف",
        "ar": "الترتيبات بتكرار $n^p$، الترتيبات بدون تكرار $A_n^p$، التبديلات $n!$، والتأليفات $C_n^p$",
        "fr": "Arrangements, permutations et combinaisons",
        "weight": 1.5
       },
       {
        "badge": "طريقة",
        "ar": "نمذجة السحبات: تآنيا، بالتتابع وبإحلال، بالتتابع وبدون إحلال (مع معامل الترتيب)",
        "fr": "Modélisation des tirages (simultanés, successifs avec/sans remise)",
        "weight": 1.5
       }
      ]
     },
     {
      "ar": "II. الاحتمال، الاحتمال الشرطي والاستقلالية",
      "fr": "II. Probabilités, conditionnement et indépendance",
      "items": [
       {
        "badge": "تعريف",
        "ar": "مصطلحات التجربة العشوائية، فرضية تساوي الاحتمالات، وخاصيات الاحتمال ($P(\\bar{A}), P(A\\cup B)$)",
        "fr": "Vocabulaire, équiprobabilité et propriétés",
        "weight": 1.25
       },
       {
        "badge": "تعريف",
        "ar": "الاحتمال الشرطي $P_A(B)$، شجرة الاحتمالات، وصيغة الاحتمالات الكلية",
        "fr": "Probabilité conditionnelle, arbre pondéré et probabilités totales",
        "weight": 1.75
       },
       {
        "badge": "خاصية",
        "ar": "استقلالية حدثين واستقلالية الاختبارات المتكررة",
        "fr": "Indépendance de deux événements et épreuves répétées",
        "weight": 1.25
       }
      ]
     },
     {
      "ar": "III. المتغيرات العشوائية والقانون الحداني",
      "fr": "III. Variables aléatoires et loi binomiale",
      "items": [
       {
        "badge": "تعريف",
        "ar": "المتغير العشوائي وقانون احتماله (التحقق من $\\sum p_i = 1$)",
        "fr": "Variable aléatoire et loi de probabilité",
        "weight": 1.25
       },
       {
        "badge": "تعريف",
        "ar": "الأمل الرياضي $E(X)$، المغايرة $V(X)$ والانحراف الطرازي $\\sigma(X)$",
        "fr": "Espérance E(X), variance V(X) et écart-type σ(X)"
       },
       {
        "badge": "مبرهنة",
        "ar": "القانون الحداني $\\mathcal{B}(n,p)$: الصيغة، الأمل $np$، والمغايرة $np(1-p)$ + تمارين وطنية",
        "fr": "Loi binomiale B(n,p) et sujets du Bac National",
        "weight": 1.5
       }
      ]
     }
    ]
   },
   {
    "id": "L6",
    "ar": "مراجعة وتحضير للامتحان الوطني",
    "fr": "Révision et Préparation au Bac National",
    "h": 5,
    "w": "13 – 14",
    "capacities": [
     "حل مواضيع كاملة للامتحان الوطني الموحد وفق الأطر المرجعية مع إدارة الوقت ومنهجية التحرير الرياضي"
    ],
    "capacitiesFR": [
     "Résoudre des sujets complets du Bac National selon les cadres référentiels"
    ],
    "sections": [
     {
      "ar": "I. مواضيع تجريبية وتوليفية شاملة",
      "fr": "I. Examens blancs et synthèses nationales",
      "items": [
       {
        "badge": "تطبيق",
        "ar": "مسألة توليفية شاملة: دراسة دالة (لوغاريتمية/أسية) + متتالية + تكامل",
        "fr": "Problème de synthèse : fonction (ln/exp) + suite + intégrale",
        "weight": 2
       },
       {
        "badge": "تطبيق",
        "ar": "تمارين وطنية: الأعداد العقدية والتحويلات الهندسية + الهندسة الفضائية",
        "fr": "Synthèse : nombres complexes et géométrie dans l’espace",
        "weight": 1.5
       },
       {
        "badge": "تطبيق",
        "ar": "امتحان تجريبي مصحح مع شبكة التنقيط الرسمية ومنهجية تفادي الأخطاء الشائعة",
        "fr": "Examen blanc corrigé avec barème officiel",
        "weight": 1.5
       }
      ]
     }
    ]
   }
  ]
 },
 "2BSM_S1": {
  "key": "2BSM_S1",
  "trackCode": "2BSM",
  "semester": 1,
  "weeklyHours": 7,
  "chapters": [
   {
    "id": "L1",
    "ar": "النهايات والاتصال",
    "fr": "Limites et Continuité",
    "h": 15,
    "w": "1 – 2",
    "capacities": [
     "دراسة الاتصال والتمديد بالاتصال وتحديد صورة مجال وتطبيق مبرهنة القيم الوسيطية",
     "دراسة الدالة العكسية ودالة الجذر النوني ودالة arctan وحساب نهايات ومعادلات مرتبطة بها"
    ],
    "capacitiesFR": [
     "Étudier continuité, prolongement par continuité, image d’un intervalle et T.V.I.",
     "Maîtriser bijection réciproque, racine n-ième et fonction arctan"
    ],
    "sections": [
     {
      "ar": "I. الاتصال، التمديد بالاتصال ومبرهنة القيم الوسيطية",
      "fr": "I. Continuité, prolongement et T.V.I.",
      "items": [
       {
        "badge": "تعريف",
        "ar": "الاتصال في نقطة وعلى مجال — التمديد بالاتصال في نقطة",
        "fr": "Continuité et prolongement par continuité",
        "weight": 1.5
       },
       {
        "badge": "خاصية",
        "ar": "العمليات على الدوال المتصلة ومركب دالتين متصلتين",
        "fr": "Opérations et composition de fonctions continues",
        "weight": 1.5
       },
       {
        "badge": "مبرهنة",
        "ar": "صورة قطعة ومجال — مبرهنة القيم الوسيطية وطريقة التفرع الثنائي",
        "fr": "Image d’un intervalle, T.V.I. et dichotomie",
        "weight": 2
       }
      ]
     },
     {
      "ar": "II. الدالة العكسية، الجذر النوني ودالة $\\arctan$",
      "fr": "II. Bijection réciproque, racine $n$-ième et $\\arctan$",
      "items": [
       {
        "badge": "مبرهنة",
        "ar": "الدالة العكسية لدالة متصلة ورتيبة قطعا (التقابل والاتصال والرتابة)",
        "fr": "Théorème de la bijection réciproque",
        "weight": 1.5
       },
       {
        "badge": "تعريف",
        "ar": "دالة الجذر من الرتبة $n$ والقوى الجذرية $x^r$ وحساب النهايات",
        "fr": "Racine $n$-ième et puissances rationnelles",
        "weight": 2
       },
       {
        "badge": "تعريف",
        "ar": "الدالة $\\arctan$: التعريف، النهايات، الخاصيات الجبرية ($\\arctan x + \\arctan\\frac{1}{x}$)",
        "fr": "Fonction $\\arctan$ : définition, propriétés et limites",
        "weight": 2.5
       },
       {
        "badge": "تطبيق",
        "ar": "تمارين معمقة حول الاتصال وT.V.I والدالة $\\arctan$",
        "fr": "Exercices approfondis (T.V.I., arctan)",
        "weight": 2
       }
      ]
     }
    ]
   },
   {
    "id": "L2",
    "ar": "الاشتقاق ودراسة الدوال — مبرهنة التزايدات المنتهية",
    "fr": "Dérivation, Étude de Fonctions et T.A.F.",
    "h": 18,
    "w": "3 – 5",
    "capacities": [
     "إثبات قابلية اشتقاق المركب والعكسية وحساب مشتقة arctan(u) والمشتقات من الرتبة n (صيغة لايبنيتز)",
     "تطبيق مبرهنة رول، مبرهنة التزايدات المنتهية (T.A.F)، ومتفاوتة التزايدات المنتهية (I.A.F) في إثبات متفاوتات ودراسة الدوال"
    ],
    "capacitiesFR": [
     "Calculer dérivées composées, réciproque, arctan(u) et dérivées d'ordre n",
     "Appliquer Rolle, T.A.F. et I.A.F. pour établir des inégalités et étudier des fonctions"
    ],
    "sections": [
     {
      "ar": "I. الاشتقاق ومشتقات الدوال العكسية والمركبة",
      "fr": "I. Dérivation, composée et réciproque",
      "items": [
       {
        "badge": "خاصية",
        "ar": "الاشتقاق في نقطة، نصف المماس، ومشتقة مركب دالتين",
        "fr": "Dérivabilité, demi-tangentes et composée",
        "weight": 2
       },
       {
        "badge": "مبرهنة",
        "ar": "مشتقة الدالة العكسية ومشتقة $\\sqrt[n]{u}$ و $\\arctan(u)$",
        "fr": "Dérivée de $f^{-1}$, $\\sqrt[n]{u}$ et $\\arctan(u)$",
        "weight": 2.5
       },
       {
        "badge": "خاصية",
        "ar": "المشتقات المتتالية من الرتبة $n$ (الاستدلال بالترجع)",
        "fr": "Dérivées successives d’ordre n",
        "weight": 1.5
       }
      ]
     },
     {
      "ar": "II. مبرهنة رول، التزايدات المنتهية ودراسة الدوال",
      "fr": "II. Théorème de Rolle, T.A.F., I.A.F. et courbes",
      "items": [
       {
        "badge": "مبرهنة",
        "ar": "مبرهنة رول وتأويلها الهندسي وتطبيقاتها على انعدام المشتقة",
        "fr": "Théorème de Rolle et applications",
        "weight": 2
       },
       {
        "badge": "مبرهنة",
        "ar": "مبرهنة التزايدات المنتهية (T.A.F) ومتفاوتة التزايدات المنتهية (I.A.F)",
        "fr": "Théorème et inégalité des accroissements finis",
        "weight": 3
       },
       {
        "badge": "طريقة",
        "ar": "تطبيقات T.A.F في حساب النهايات وإثبات المتفاوتات ودراسة الرتابة",
        "fr": "Applications du T.A.F. (limites, inégalités)",
        "weight": 2.5
       },
       {
        "badge": "تطبيق",
        "ar": "دراسة شاملة لدوال معقدة، التقعر، الفروع اللانهائية والتمثيل المبياني",
        "fr": "Étude complète et représentation graphique",
        "weight": 2.5
       }
      ]
     }
    ]
   },
   {
    "id": "L3",
    "ar": "المتتاليات العددية",
    "fr": "Suites Numériques",
    "h": 14,
    "w": "6 – 8",
    "capacities": [
     "استعمال مصاديق التقارب والمتتاليات المحاذية في دراسة تقارب متتاليات عددية",
     "توظيف متفاوتة التزايدات المنتهية لدراسة تقارب متتاليات ترجعية $u_{n+1}=f(u_n)$ وتقدير سرعة التقارب"
    ],
    "capacitiesFR": [
     "Utiliser les critères de convergence et les suites adjacentes",
     "Appliquer l'I.A.F. aux suites récurrentes $u_{n+1}=f(u_n)$"
    ],
    "sections": [
     {
      "ar": "I. التقارب والمتتاليات المحاذية",
      "fr": "I. Convergence et suites adjacentes",
      "items": [
       {
        "badge": "تذكير",
        "ar": "النهايات المرجعية، العمليات، المقارنة والتأطير والرتابة والمحدودية",
        "fr": "Critères de convergence usuels",
        "weight": 2
       },
       {
        "badge": "تعريف",
        "ar": "المتتاليتان المحاذيتان ومبرهنة تقاربهما نحو نفس النهاية",
        "fr": "Suites adjacentes et théorème de convergence",
        "weight": 2.5
       },
       {
        "badge": "تطبيق",
        "ar": "تطبيقات: متتاليات المجاميع $\\sum \\frac{1}{k^2}$ وتقريب العدد $e$",
        "fr": "Applications : sommes partielles et approximation de e",
        "weight": 2
       }
      ]
     },
     {
      "ar": "II. المتتاليات الترجعية وتوظيف I.A.F",
      "fr": "II. Suites récurrentes et application de l'I.A.F.",
      "items": [
       {
        "badge": "مبرهنة",
        "ar": "المتتاليات $v_n=f(u_n)$ و $u_{n+1}=f(u_n)$ (اتصال $f$ والنقطة الصامدة)",
        "fr": "Image d’une suite par f continue et point fixe",
        "weight": 2
       },
       {
        "badge": "طريقة",
        "ar": "توظيف متفاوتة التزايدات المنتهية ($|f'(x)|\\le k < 1$) لإثبات التقارب وتحديد النهاية",
        "fr": "Utilisation de l'I.A.F. pour la convergence et majoration d'erreur",
        "weight": 3
       },
       {
        "badge": "تطبيق",
        "ar": "مسائل وطنية ع.ر حول المتتاليات المرتبطة بدوال",
        "fr": "Problèmes du Bac SM (suites et fonctions)",
        "weight": 2.5
       }
      ]
     }
    ]
   },
   {
    "id": "L4",
    "ar": "الدوال اللوغاريتمية والأسية والمعادلات التفاضلية",
    "fr": "Logarithmes, Exponentielles et Équations Différentielles",
    "h": 22,
    "w": "9 – 11",
    "capacities": [
     "إتقان دراسة الدوال اللوغاريتمية والأسية (النبيرية وللأساس a) ودوال القوى $x^{\\alpha}$ والتزايدات المقارنة",
     "حل المعادلات التفاضلية الخطية من الرتبتين 1 و 2 وتوظيفها في مسائل التحليل"
    ],
    "capacitiesFR": [
     "Maîtriser $\\ln$, $\\exp$, $\\log_a$, $a^x$, fonctions puissances et croissances comparées",
     "Résoudre les équations différentielles linéaires du 1er et 2nd ordre"
    ],
    "sections": [
     {
      "ar": "I. الدوال الأصلية واللوغاريتمية",
      "fr": "I. Primitives et fonctions logarithmiques",
      "items": [
       {
        "badge": "تذكير",
        "ar": "الدوال الأصلية وجدول الدوال الأصلية الاعتيادية والمركبة",
        "fr": "Primitives usuelles et composées",
        "weight": 2
       },
       {
        "badge": "تعريف",
        "ar": "دالة اللوغاريتم النبيري $\\ln$، الخاصيات، النهايات، ومشتقة $\\ln|u|$",
        "fr": "Fonction $\\ln$, propriétés, limites et dérivée",
        "weight": 3
       },
       {
        "badge": "تعريف",
        "ar": "اللوغاريتم للأساس $a$ ودراسة دوال لوغاريتمية معمقة",
        "fr": "Logarithme de base $a$ et études approfondies",
        "weight": 3
       }
      ]
     },
     {
      "ar": "II. الدوال الأسية ودوال القوى",
      "fr": "II. Fonctions exponentielles et fonctions puissances",
      "items": [
       {
        "badge": "تعريف",
        "ar": "الدالة الأسية $\\exp$، التزايدات المقارنة، ومشتقة $e^u$",
        "fr": "Fonction $\\exp$, croissances comparées et dérivée",
        "weight": 3
       },
       {
        "badge": "تعريف",
        "ar": "الدالة الأسية للأساس $a$ ودوال من نوع $u(x)^{v(x)}$",
        "fr": "Fonctions $a^x$ et $u(x)^{v(x)}$",
        "weight": 2.5
       },
       {
        "badge": "تطبيق",
        "ar": "مسائل شاملة (دوال بارامترية $f_n$ ومتتاليات مرتبطة بها)",
        "fr": "Familles de fonctions $f_n$ et suites associées",
        "weight": 3.5
       }
      ]
     },
     {
      "ar": "III. المعادلات التفاضلية",
      "fr": "III. Équations différentielles",
      "items": [
       {
        "badge": "مبرهنة",
        "ar": "حل المعادلة $y'=ay+b$ والمعادلة $y''+ay'+by=0$ (الشروط البدئية)",
        "fr": "Résolution des EDO du 1er et 2nd ordre",
        "weight": 3
       },
       {
        "badge": "تطبيق",
        "ar": "تمارين تطبيقية حول المعادلات التفاضلية وتغيير الدالة المجهولة",
        "fr": "Applications et changement de fonction inconnue",
        "weight": 2
       }
      ]
     }
    ]
   },
   {
    "id": "L5",
    "ar": "الأعداد العقدية",
    "fr": "Nombres Complexes",
    "h": 21,
    "w": "12 – 15",
    "capacities": [
     "إتقان الحساب الجبري والمثلثي والأسي، صيغتا موافر وأولير، واستخراج الجذور من الرتبة n لعدد عقدي",
     "حل معادلات الدرجة الثانية ذات معاملات عقدية ومعادلات تؤول إليها",
     "التعرف على الإزاحة والتحاكي والدوران والتشابه المباشر عقديا وتوظيف العقدية في الهندسة المستوية"
    ],
    "capacitiesFR": [
     "Maîtriser calcul complexe, Moivre, Euler et racines n-ièmes",
     "Résoudre les équations du 2nd degré à coefficients complexes",
     "Caractériser translation, homothétie, rotation et similitude directe"
    ],
    "sections": [
     {
      "ar": "I. الأشكال الجبرية والمثلثية والأسية",
      "fr": "I. Formes algébrique, trigonométrique et exponentielle",
      "items": [
       {
        "badge": "تعريف",
        "ar": "المجموعة $\\mathbb{C}$، المرافق، المعيار، العمدة، والشكلان المثلثي والأسي",
        "fr": "Formes algébrique, trigonométrique et exponentielle",
        "weight": 3
       },
       {
        "badge": "خاصية",
        "ar": "صيغة موافر وصيغتا أولير (الإخطاط وتطبيقات في الحساب المثلثي)",
        "fr": "Moivre, Euler et linéarisation",
        "weight": 2.5
       }
      ]
     },
     {
      "ar": "II. الجذور من الرتبة $n$ والمعادلات في $\\mathbb{C}$",
      "fr": "II. Racines $n$-ièmes et équations dans $\\mathbb{C}$",
      "items": [
       {
        "badge": "مبرهنة",
        "ar": "الجذور من الرتبة $n$ للوحدة ($\\mathbb{U}_n$) ولعدد عقدي غير منعدم وتأويلها الهندسي",
        "fr": "Racines $n$-ièmes de l'unité et d'un complexe",
        "weight": 3.5
       },
       {
        "badge": "طريقة",
        "ar": "حساب الجذرين المربعين لعدد عقدي وحل المعادلة $az^2+bz+c=0$ بمعاملات عقدية",
        "fr": "Racines carrées et équation du 2nd degré à coefficients complexes",
        "weight": 3.5
       }
      ]
     },
     {
      "ar": "III. التطبيقات الهندسية والتحويلات",
      "fr": "III. Géométrie complexe et transformations",
      "items": [
       {
        "badge": "خاصية",
        "ar": "الاستقامية، التعامد، التداور، ومجموعات النقط في المستوى العقدي",
        "fr": "Alignement, orthogonalité, cocyclicité et lieux géométriques",
        "weight": 3
       },
       {
        "badge": "مبرهنة",
        "ar": "الكتابة العقدية $z'=az+b$: الإزاحة، التحاكي، الدوران، والتشابه المباشر",
        "fr": "Écriture z'=az+b : transformations et similitudes directes",
        "weight": 3
       },
       {
        "badge": "تطبيق",
        "ar": "تمارين توليفية من الامتحانات الوطنية ع.ر",
        "fr": "Exercices de synthèse (Bac SM)",
        "weight": 2.5
       }
      ]
     }
    ]
   }
  ]
 },
 "2BSM_S2": {
  "key": "2BSM_S2",
  "trackCode": "2BSM",
  "semester": 2,
  "weeklyHours": 7,
  "chapters": [
   {
    "id": "L1",
    "ar": "الحساب التكاملي",
    "fr": "Calcul Intégral",
    "h": 22,
    "w": "1 – 3",
    "capacities": [
     "توظيف المكاملة بالأجزاء وتقنية تغيير المتغير في حساب التكاملات وحساب المساحات والحجوم",
     "تأطير التكاملات واستعمال مجاميع ريمان لحساب نهايات متتاليات ودراسة الدوال المعرفة بتكامل"
    ],
    "capacitiesFR": [
     "Maîtriser IPP, changement de variable, aires et volumes",
     "Utiliser les sommes de Riemann et étudier les fonctions définies par une intégrale"
    ],
    "sections": [
     {
      "ar": "I. تقنيات حساب التكامل",
      "fr": "I. Techniques de calcul intégral",
      "items": [
       {
        "badge": "تعريف",
        "ar": "تعريف التكامل، الخطانية، علاقة شال، الرتابة والقيمة المتوسطة",
        "fr": "Définition, propriétés et valeur moyenne",
        "weight": 2.5
       },
       {
        "badge": "طريقة",
        "ar": "المكاملة بالأجزاء وتقنية تغيير المتغير (الاستبدال)",
        "fr": "Intégration par parties et changement de variable",
        "weight": 4
       }
      ]
     },
     {
      "ar": "II. الدوال المعرفة بتكامل ومجاميع ريمان",
      "fr": "II. Fonctions définies par intégrale et sommes de Riemann",
      "items": [
       {
        "badge": "مبرهنة",
        "ar": "دراسة الدالة $F(x)=\\int_a^{u(x)} f(t)\\,dt$ (الاتصال، الاشتقاق، النهايات والتغيرات)",
        "fr": "Étude de $x\\mapsto\\int_a^{u(x)} f(t)\\,dt$",
        "weight": 4.5
       },
       {
        "badge": "مبرهنة",
        "ar": "مجاميع ريمان: $\\lim_{n\\to+\\infty}\\frac{b-a}{n}\\sum_{k=0}^{n-1}f(a+k\\frac{b-a}{n})=\\int_a^b f(x)\\,dx$",
        "fr": "Sommes de Riemann et calcul de limites de suites",
        "weight": 4
       },
       {
        "badge": "تطبيق",
        "ar": "حساب المساحات والحجوم ومتتاليات التكامل (مسائل وطنية ع.ر)",
        "fr": "Aires, volumes et suites intégrales (Bac SM)",
        "weight": 4
       }
      ]
     }
    ]
   },
   {
    "id": "L2",
    "ar": "الحسابيات في ℤ",
    "fr": "Arithmétique dans ℤ",
    "h": 24,
    "w": "4 – 7",
    "capacities": [
     "توظيف خوارزمية إقليدس، مبرهنة بيزو، مبرهنة غوص، ومبرهنة فيرما الصغرى في البراهين الحسابية",
     "حل المعادلات الديوفنتية ax+by=c ونظمات الموافقات والتمثيل في نظمة العد ذات الأساس b"
    ],
    "capacitiesFR": [
     "Utiliser Euclide, Bézout, Gauss et le petit théorème de Fermat",
     "Résoudre équations diophantiennes, congruences et bases de numération"
    ],
    "sections": [
     {
      "ar": "I. قابلية القسمة، بيزو وغوص",
      "fr": "I. Divisibilité, Bézout et Gauss",
      "items": [
       {
        "badge": "تذكير",
        "ar": "القسمة الإقليدية، الموافقات بترديد n، وPGCD وPPCM وخوارزمية إقليدس",
        "fr": "Division euclidienne, congruences, PGCD/PPCM",
        "weight": 3
       },
       {
        "badge": "مبرهنة",
        "ar": "الأعداد الأولية فيما بينها، مبرهنة بيزو، ومبرهنة غوص ونتائجهما",
        "fr": "Théorèmes de Bézout et de Gauss",
        "weight": 4
       },
       {
        "badge": "طريقة",
        "ar": "حل المعادلة الديوفنتية $ax+by=c$ في $\\mathbb{Z}^2$",
        "fr": "Résolution de l’équation diophantienne ax+by=c",
        "weight": 3.5
       }
      ]
     },
     {
      "ar": "II. الأعداد الأولية، فيرما ونظمات العد",
      "fr": "II. Nombres premiers, Fermat et numération",
      "items": [
       {
        "badge": "مبرهنة",
        "ar": "التفكيك إلى عوامل أولية والمبرهنة الأساسية في الحسابيات",
        "fr": "Théorème fondamental de l’arithmétique",
        "weight": 3
       },
       {
        "badge": "مبرهنة",
        "ar": "مبرهنة فيرما الصغرى وتطبيقاتها في الموافقات و$\\mathbb{Z}/p\\mathbb{Z}$",
        "fr": "Petit théorème de Fermat et applications",
        "weight": 4
       },
       {
        "badge": "طريقة",
        "ar": "نظمات العد ذات الأساس $b$ ومصاديق قابلية القسمة + مسائل وطنية ع.ر",
        "fr": "Systèmes de numération en base b et exercices Bac SM",
        "weight": 4
       }
      ]
     }
    ]
   },
   {
    "id": "L3",
    "ar": "البنيات الجبرية",
    "fr": "Structures Algébriques",
    "h": 24,
    "w": "8 – 11",
    "capacities": [
     "التعرف على قوانين التركيب الداخلي والتشاكلات وبنية الزمرة والزمرة الجزئية",
     "التعرف على بنية الحلقة والجسم (وخاصة في مصفوفات $\\mathcal{M}_2(\\mathbb{R})$ و $\\mathbb{Z}/n\\mathbb{Z}$)",
     "إثبات بنية فضاء متجهي حقيقي وتحديد أسرته المولدة، الحرة، الأساس والبعد"
    ],
    "capacitiesFR": [
     "Étudier LCI, morphismes, groupes et sous-groupes",
     "Reconnaître anneaux, corps, matrices $\\mathcal{M}_2(\\mathbb{R})$ et $\\mathbb{Z}/n\\mathbb{Z}$",
     "Démontrer une structure d’espace vectoriel réel, base et dimension"
    ],
    "sections": [
     {
      "ar": "I. قوانين التركيب الداخلي والزمر",
      "fr": "I. Lois de composition interne et groupes",
      "items": [
       {
        "badge": "تعريف",
        "ar": "قانون التركيب الداخلي: التجميعية، التبادلية، العنصر المحايد، المماثل والجزء المستقر",
        "fr": "LCI : propriétés, neutre, symétrique, partie stable",
        "weight": 3
       },
       {
        "badge": "تعريف",
        "ar": "بنية الزمرة، الزمرة الجزئية، والتشاكل (التماثل) بين زمرتين",
        "fr": "Groupe, sous-groupe et morphisme de groupes",
        "weight": 4.5
       }
      ]
     },
     {
      "ar": "II. الحلقات والأجسام والمصفوفات",
      "fr": "II. Anneaux, corps et matrices",
      "items": [
       {
        "badge": "تعريف",
        "ar": "بنية الحلقة، الحلقة الواحدية، قواسم الصفر، وبنية الجسم التبادلي",
        "fr": "Anneau, diviseurs de zéro et corps commutatif",
        "weight": 4
       },
       {
        "badge": "تطبيق",
        "ar": "دراسة البنيات في $(\\mathbb{Z}/n\\mathbb{Z},+,\\times)$ وفي مجموعة المصفوفات $\\mathcal{M}_2(\\mathbb{R})$",
        "fr": "Exemples fondamentaux : $\\mathbb{Z}/n\\mathbb{Z}$ et $\\mathcal{M}_2(\\mathbb{R})$",
        "weight": 4.5
       }
      ]
     },
     {
      "ar": "III. الفضاءات المتجهية الحقيقية",
      "fr": "III. Espaces vectoriels réels",
      "items": [
       {
        "badge": "تعريف",
        "ar": "قانون التركيب الخارجي، الفضاء المتجهي الحقيقي، والفضاء المتجهي الجزئي",
        "fr": "LCE, espace vectoriel et sous-espace vectoriel",
        "weight": 4
       },
       {
        "badge": "خاصية",
        "ar": "التأليفة الخطية، الأسرة الحرة، الأسرة المولدة، الأساس، البعد والإحداثيات",
        "fr": "Familles libres, génératrices, bases et dimension",
        "weight": 4
       }
      ]
     }
    ]
   },
   {
    "id": "L4",
    "ar": "حساب الاحتمالات",
    "fr": "Calcul des Probabilités",
    "h": 13,
    "w": "12 – 14",
    "capacities": [
     "توظيف التعداد، الاحتمال الشرطي، الاستقلالية، المتغيرات العشوائية والقانون الحداني في مسائل وطنية ع.ر"
    ],
    "capacitiesFR": [
     "Maîtriser dénombrement, conditionnement, variables aléatoires et loi binomiale"
    ],
    "sections": [
     {
      "ar": "I. التعداد، الاحتمال الشرطي والمتغيرات العشوائية",
      "fr": "I. Dénombrement, conditionnement et variables aléatoires",
      "items": [
       {
        "badge": "تذكير",
        "ar": "التعداد، فرضية تساوي الاحتمالات، وخاصيات الاحتمال",
        "fr": "Dénombrement et équiprobabilité",
        "weight": 2.5
       },
       {
        "badge": "تعريف",
        "ar": "الاحتمال الشرطي، الاحتمالات الكلية واستقلالية الأحداث والاختبارات",
        "fr": "Conditionnement, probabilités totales et indépendance",
        "weight": 3.5
       },
       {
        "badge": "مبرهنة",
        "ar": "المتغير العشوائي، الأمل، المغايرة، الانحراف الطرازي والقانون الحداني",
        "fr": "Variable aléatoire, espérance, variance et loi binomiale",
        "weight": 3.5
       },
       {
        "badge": "تطبيق",
        "ar": "مسائل شاملة من الامتحانات الوطنية للعلوم الرياضية",
        "fr": "Problèmes de synthèse (Bac SM)",
        "weight": 3.5
       }
      ]
     }
    ]
   }
  ]
 },
 "TCLSH_S1": {
  "key": "TCLSH_S1",
  "trackCode": "TCLSH",
  "semester": 1,
  "weeklyHours": 2,
  "chapters": [
   {
    "id": "L1",
    "ar": "العمليات في ℝ",
    "fr": "Opérations dans ℝ",
    "h": 4,
    "w": "1 – 2",
    "capacities": [
     "التمييز بين مجموعات الأعداد وإنجاز العمليات على الكسور والقوى والجذور المربعة",
     "توظيف المتطابقات الهامة في النشر والتعميل"
    ],
    "capacitiesFR": [
     "Distinguer les ensembles de nombres et calculer avec fractions, puissances et racines",
     "Utiliser les identités remarquables pour développer et factoriser"
    ],
    "sections": [
     {
      "ar": "I. مجموعات الأعداد والعمليات",
      "fr": "I. Ensembles de nombres et opérations",
      "items": [
       {
        "badge": "تذكير",
        "ar": "مجموعات الأعداد ℕ و ℤ و 𝔻 و ℚ و ℝ",
        "fr": "Les ensembles de nombres"
       },
       {
        "badge": "خاصية",
        "ar": "العمليات على الأعداد الحقيقية والكسور وخاصياتها",
        "fr": "Opérations et fractions"
       },
       {
        "badge": "خاصية",
        "ar": "القوى والجذور المربعة وخاصياتها",
        "fr": "Puissances et racines carrées"
       },
       {
        "badge": "خاصية",
        "ar": "المتطابقات الهامة، النشر والتعميل",
        "fr": "Identités remarquables, développement, factorisation"
       }
      ]
     }
    ]
   },
   {
    "id": "L2",
    "ar": "الترتيب في ℝ",
    "fr": "Ordre dans ℝ",
    "h": 4,
    "w": "3 – 4",
    "capacities": [
     "مقارنة عددين حقيقيين وتوظيف خاصيات الترتيب والعمليات",
     "التعبير عن مجموعات بالمجالات واستعمال القيمة المطلقة والتأطير"
    ],
    "capacitiesFR": [
     "Comparer deux réels et utiliser ordre et opérations",
     "Utiliser intervalles, valeur absolue et encadrements"
    ],
    "sections": [
     {
      "ar": "I. الترتيب والقيمة المطلقة",
      "fr": "I. Ordre et valeur absolue",
      "items": [
       {
        "badge": "خاصية",
        "ar": "الترتيب والعمليات — مقارنة عددين",
        "fr": "Ordre et opérations, comparaison"
       },
       {
        "badge": "تعريف",
        "ar": "المجالات في ℝ",
        "fr": "Intervalles"
       },
       {
        "badge": "تعريف",
        "ar": "القيمة المطلقة لعدد حقيقي وخاصياتها",
        "fr": "Valeur absolue"
       },
       {
        "badge": "تعريف",
        "ar": "التأطير والقيمة المقربة لعدد",
        "fr": "Encadrement et valeurs approchées"
       }
      ]
     }
    ]
   },
   {
    "id": "L3",
    "ar": "المعادلات والمتراجحات",
    "fr": "Équations et inéquations",
    "h": 5,
    "w": "5 – 7",
    "capacities": [
     "حل معادلات ومتراجحات من الدرجتين الأولى والثانية بمجهول واحد",
     "ترييض مسائل من الحياة اليومية تؤول إلى معادلات أو متراجحات"
    ],
    "capacitiesFR": [
     "Résoudre équations et inéquations du 1er et 2nd degré",
     "Modéliser des problèmes concrets"
    ],
    "sections": [
     {
      "ar": "I. الدرجة الأولى",
      "fr": "I. Premier degré",
      "items": [
       {
        "badge": "طريقة",
        "ar": "المعادلات من الدرجة الأولى بمجهول واحد ومعادلات الجداء المنعدم",
        "fr": "Équations du 1er degré, produit nul"
       },
       {
        "badge": "طريقة",
        "ar": "المتراجحات من الدرجة الأولى بمجهول واحد وإشارة الحدانية $ax+b$",
        "fr": "Inéquations du 1er degré, signe de $ax+b$"
       }
      ]
     },
     {
      "ar": "II. الدرجة الثانية",
      "fr": "II. Second degré",
      "items": [
       {
        "badge": "طريقة",
        "ar": "المعادلات من الدرجة الثانية بمجهول واحد (المميز $\\Delta$)",
        "fr": "Équations du second degré"
       },
       {
        "badge": "طريقة",
        "ar": "إشارة ثلاثية الحدود والمتراجحات من الدرجة الثانية",
        "fr": "Signe du trinôme, inéquations"
       },
       {
        "badge": "تطبيق",
        "ar": "مسائل تؤول إلى معادلات أو متراجحات",
        "fr": "Problèmes"
       }
      ]
     }
    ]
   },
   {
    "id": "L4",
    "ar": "النظمات",
    "fr": "Systèmes",
    "h": 2,
    "w": "8 – 9",
    "capacities": [
     "حل نظمة معادلتين من الدرجة الأولى بمجهولين بطرق مختلفة",
     "ترييض وضعيات تؤول إلى نظمات"
    ],
    "capacitiesFR": [
     "Résoudre un système linéaire 2×2 par différentes méthodes",
     "Modéliser des situations par des systèmes"
    ],
    "sections": [
     {
      "ar": "I. نظمة معادلتين بمجهولين",
      "fr": "I. Systèmes de deux équations",
      "items": [
       {
        "badge": "طريقة",
        "ar": "حل نظمة معادلتين من الدرجة الأولى بمجهولين: التعويض، التأليفة الخطية، المحددة",
        "fr": "Substitution, combinaison, déterminant"
       },
       {
        "badge": "تطبيق",
        "ar": "مسائل تؤول إلى نظمات",
        "fr": "Problèmes"
       }
      ]
     }
    ]
   },
   {
    "id": "L5",
    "ar": "الإحصاء",
    "fr": "Statistiques",
    "h": 9,
    "w": "10 – 14",
    "capacities": [
     "تنظيم معطيات إحصائية في جداول وتمثيلها مبيانيا",
     "حساب مقاييس الوضع والتشتت وتأويلها لمقارنة سلاسل إحصائية"
    ],
    "capacitiesFR": [
     "Organiser et représenter des données statistiques",
     "Calculer et interpréter les paramètres de position et de dispersion"
    ],
    "sections": [
     {
      "ar": "I. التنظيم والتمثيل",
      "fr": "I. Organisation et représentation",
      "items": [
       {
        "badge": "تعريف",
        "ar": "المصطلحات الإحصائية: الساكنة، الوحدة، الميزة الكمية والكيفية",
        "fr": "Vocabulaire statistique"
       },
       {
        "badge": "طريقة",
        "ar": "الجداول الإحصائية: الحصيص، التردد، الحصيص والتردد المتراكمان",
        "fr": "Effectifs, fréquences, cumuls"
       },
       {
        "badge": "طريقة",
        "ar": "التمثيلات المبيانية: المخطط بالعصي، المدراج، المضلع، المخطط الدائري",
        "fr": "Représentations graphiques"
       }
      ]
     },
     {
      "ar": "II. المقاييس",
      "fr": "II. Paramètres",
      "items": [
       {
        "badge": "تعريف",
        "ar": "مقاييس الوضع: المنوال، المعدل الحسابي، الوسيط",
        "fr": "Mode, moyenne, médiane"
       },
       {
        "badge": "تعريف",
        "ar": "مقاييس التشتت: المدى، الانحراف المتوسط، المغايرة والانحراف الطرازي",
        "fr": "Étendue, écart moyen, variance, écart-type"
       },
       {
        "badge": "تطبيق",
        "ar": "دراسة سلسلة إحصائية ومقارنة سلسلتين",
        "fr": "Étude et comparaison de séries"
       }
      ]
     }
    ]
   }
  ]
 },
 "TCLSH_S2": {
  "key": "TCLSH_S2",
  "trackCode": "TCLSH",
  "semester": 2,
  "weeklyHours": 2,
  "chapters": [
   {
    "id": "L1",
    "ar": "المعلم في المستوى ومعادلة مستقيم",
    "fr": "Repère dans le Plan et Équation d'une Droite",
    "h": 7,
    "w": "1 – 4",
    "capacities": [
     "تحديد إحداثيتي نقطة ومتجهة ومنتصف قطعة وحساب المسافة بين نقطتين في معلم متعامد ممنظم",
     "تحديد المعادلة الديكارتية والمختصرة لمستقيم وتوظيف التوازي والتعامد"
    ],
    "capacitiesFR": [
     "Calculer coordonnées, milieu et distance dans un repère orthonormé",
     "Déterminer les équations de droites et étudier parallélisme et orthogonalité"
    ],
    "sections": [
     {
      "ar": "I. المعلم والإحداثيات في المستوى",
      "fr": "I. Repère et coordonnées dans le plan",
      "items": [
       {
        "badge": "تذكير",
        "ar": "إحداثيتا نقطة، إحداثيتا متجهة، منتصف قطعة، والمسافة بين نقطتين",
        "fr": "Coordonnées, milieu et distance entre deux points",
        "weight": 2
       },
       {
        "badge": "خاصية",
        "ar": "شرط استقامية متجهتين (المحددة) وتوازي مستقيمين",
        "fr": "Colinéarité de deux vecteurs et parallélisme",
        "weight": 1.5
       }
      ]
     },
     {
      "ar": "II. معادلة مستقيم وتقاطع مستقيمين",
      "fr": "II. Équation d'une droite et intersection",
      "items": [
       {
        "badge": "تعريف",
        "ar": "المعادلة الديكارتية والمعادلة المختصرة $y=mx+p$، المعامل الموجه والتعامد",
        "fr": "Équations cartésienne et réduite, pente et orthogonalité",
        "weight": 2
       },
       {
        "badge": "تطبيق",
        "ar": "تقاطع مستقيمين والتأويل الهندسي لحل نظمة معادلتين",
        "fr": "Intersection de droites et interprétation d’un système",
        "weight": 1.5
       }
      ]
     }
    ]
   },
   {
    "id": "L2",
    "ar": "عموميات حول الدوال العددية والدوال الاعتيادية",
    "fr": "Généralités sur les Fonctions Numériques",
    "h": 9,
    "w": "5 – 10",
    "capacities": [
     "تحديد مجموعة تعريف دالة عددية ودراسة زوجيتها ورتابتها انطلاقا من صيغتها أو منحناها",
     "تمثيل ودراسة الدالتين $x \\mapsto ax^2$ و $x \\mapsto \\frac{a}{x}$ وتوظيف التمثيل المبياني لحل معادلات ومتراجحات"
    ],
    "capacitiesFR": [
     "Déterminer domaine, parité et monotonie d’une fonction numérique",
     "Représenter $ax^2$ et $a/x$ et résoudre graphiquement équations/inéquations"
    ],
    "sections": [
     {
      "ar": "I. التعريف، الزوجية، الرتابة والمطاريف",
      "fr": "I. Définition, parité, monotonie et extremums",
      "items": [
       {
        "badge": "تعريف",
        "ar": "مفهوم الدالة العددية، مجموعة التعريف، جدول القيم والمنحنى المبياني",
        "fr": "Fonction numérique, domaine et courbe représentative",
        "weight": 2
       },
       {
        "badge": "تعريف",
        "ar": "الدالة الزوجية والدالة الفردية وتناظر منحنييهما",
        "fr": "Fonctions paires/impaires et symétries de la courbe",
        "weight": 2
       },
       {
        "badge": "تعريف",
        "ar": "تغيرات دالة، التزايد والتناقص ومعدل التغير والقيم القصوى والدنيا",
        "fr": "Variations, taux de variation et extremums",
        "weight": 2
       }
      ]
     },
     {
      "ar": "II. الدوال المرجعية والحل المبياني",
      "fr": "II. Fonctions de référence et résolution graphique",
      "items": [
       {
        "badge": "خاصية",
        "ar": "دراسة وتمثيل الدوال $x\\mapsto ax^2$ (الشلجم) و$x\\mapsto \\frac{a}{x}$ (الهذلول)",
        "fr": "Étude des fonctions x ↦ ax² et x ↦ a/x",
        "weight": 3
       }
      ]
     }
    ]
   },
   {
    "id": "L3",
    "ar": "الحل المبياني للمتراجحات والبرمجة الخطية",
    "fr": "Résolution Graphique et Programmation Linéaire",
    "h": 6,
    "w": "11 – 14",
    "capacities": [
     "الحل المبياني لمتراجحات ونظمات متراجحات من الدرجة الأولى بمجهولين",
     "توظيف التمثيل المبياني والبرمجة الخطية في حل وضعيات اقتصادية واجتماعية مبسطة"
    ],
    "capacitiesFR": [
     "Résoudre graphiquement des inéquations et systèmes à deux inconnues",
     "Appliquer la programmation linéaire à des situations concrètes"
    ],
    "sections": [
     {
      "ar": "I. تجزيء المستوى والحل المبياني",
      "fr": "I. Régions du plan et résolution graphique",
      "items": [
       {
        "badge": "طريقة",
        "ar": "تحديد نصفي المستوى المحددين بمستقيم والحل المبياني لمتراجحة $ax+by+c\\le 0$",
        "fr": "Demi-plans et résolution graphique de ax+by+c≤0",
        "weight": 3
       },
       {
        "badge": "تطبيق",
        "ar": "الحل المبياني لنظمة متراجحات وتطبيقات في البرمجة الخطية",
        "fr": "Systèmes d’inéquations et initiation à la programmation linéaire",
        "weight": 3
       }
      ]
     }
    ]
   }
  ]
 },
 "TCS_S1": {
  "key": "TCS_S1",
  "trackCode": "TCS",
  "semester": 1,
  "weeklyHours": 5,
  "chapters": [
   {
    "id": "L1",
    "ar": "الحسابيات في ℕ",
    "fr": "Arithmétique dans ℕ",
    "h": 7,
    "w": "1 – 2",
    "capacities": [
     "توظيف الزوجية والقواسم والمضاعفات والتفكيك إلى عوامل أولية وPGCD وPPCM في حل مسائل"
    ],
    "capacitiesFR": [
     "Utiliser parité, divisibilité, décomposition en facteurs premiers, PGCD et PPCM"
    ],
    "sections": [
     {
      "ar": "I. الزوجية والقواسم والأعداد الأولية",
      "fr": "I. Parité, diviseurs et nombres premiers",
      "items": [
       {
        "badge": "تعريف",
        "ar": "المجموعة $\\mathbb{N}$، الأعداد الزوجية والأعداد الفردية وخاصياتها",
        "fr": "Ensemble $\\mathbb{N}$, nombres pairs et impairs",
        "weight": 1.5
       },
       {
        "badge": "خاصية",
        "ar": "مضاعفات وقواسم عدد صحيح طبيعي ومصاديق قابلية القسمة",
        "fr": "Multiples, diviseurs et critères de divisibilité",
        "weight": 1.5
       },
       {
        "badge": "تعريف",
        "ar": "الأعداد الأولية وطريقة التعرف على عدد أولي (التقسيم المتتالي)",
        "fr": "Nombres premiers et test de primalité"
       },
       {
        "badge": "مبرهنة",
        "ar": "التفكيك إلى جداء عوامل أولية وتحديد PGCD و PPCM",
        "fr": "Décomposition en facteurs premiers, PGCD et PPCM",
        "weight": 2
       },
       {
        "badge": "تطبيق",
        "ar": "تطبيقات حسابية في حل مسائل وتبسيط الجذور والكسور",
        "fr": "Applications arithmétiques"
       }
      ]
     }
    ]
   },
   {
    "id": "L2",
    "ar": "الحساب المتجهي في المستوى",
    "fr": "Calcul Vectoriel dans le Plan",
    "h": 5,
    "w": "2 – 3",
    "capacities": [
     "إنشاء نقط معرفة بعلاقات متجهية وإثبات الاستقامية والتوازي باستعمال الحساب المتجهي"
    ],
    "capacitiesFR": [
     "Construire des points et démontrer alignement et parallélisme vectoriellement"
    ],
    "sections": [
     {
      "ar": "I. المتجهات والعمليات والاستقامية",
      "fr": "I. Vecteurs, opérations et colinéarité",
      "items": [
       {
        "badge": "تذكير",
        "ar": "المتجهة، مجموع متجهتين وعلاقة شال، وتساوي متجهتين",
        "fr": "Vecteur, somme, relation de Chasles",
        "weight": 1.5
       },
       {
        "badge": "تعريف",
        "ar": "ضرب متجهة في عدد حقيقي وخاصياته",
        "fr": "Multiplication d’un vecteur par un réel"
       },
       {
        "badge": "خاصية",
        "ar": "استقامية متجهتين، استقامية ثلاث نقط، وخاصية منتصف قطعة",
        "fr": "Colinéarité, alignement et milieu d’un segment",
        "weight": 1.5
       },
       {
        "badge": "تطبيق",
        "ar": "إنشاءات وإثباتات هندسية باستعمال الحساب المتجهي",
        "fr": "Constructions et démonstrations vectorielles"
       }
      ]
     }
    ]
   },
   {
    "id": "L3",
    "ar": "الإسقاط في المستوى",
    "fr": "La Projection dans le Plan",
    "h": 5,
    "w": "3 – 4",
    "capacities": [
     "توظيف الإسقاط ومبرهنة طاليس المباشرة والعكسية والحفاظ على معامل الاستقامية"
    ],
    "capacitiesFR": [
     "Utiliser projection, Thalès et conservation du coefficient de colinéarité"
    ],
    "sections": [
     {
      "ar": "I. الإسقاط ومبرهنة طاليس",
      "fr": "I. Projection et Thalès",
      "items": [
       {
        "badge": "تعريف",
        "ar": "الإسقاط على مستقيم بتواز مع مستقيم (والإسقاط العمودي)",
        "fr": "Projection parallèlement à une droite et orthogonale",
        "weight": 1.5
       },
       {
        "badge": "مبرهنة",
        "ar": "مبرهنة طاليس المباشرة والعكسية ومسقط منتصف قطعة",
        "fr": "Théorème de Thalès et projection du milieu",
        "weight": 1.5
       },
       {
        "badge": "خاصية",
        "ar": "الحفاظ على معامل استقامية متجهتين وتطبيقات في الإنشاء",
        "fr": "Conservation du coefficient de colinéarité",
        "weight": 2
       }
      ]
     }
    ]
   },
   {
    "id": "L4",
    "ar": "مجموعات الأعداد",
    "fr": "Ensembles de Nombres",
    "h": 5,
    "w": "4 – 5",
    "capacities": [
     "التمييز بين المجموعات N, Z, D, Q, R وإتقان القوى والجذور والمتطابقات الهامة"
    ],
    "capacitiesFR": [
     "Distinguer N, Z, D, Q, R et simplifier des expressions algébriques"
    ],
    "sections": [
     {
      "ar": "I. المجموعات والعمليات في ℝ",
      "fr": "I. Ensembles et calculs dans ℝ",
      "items": [
       {
        "badge": "تعريف",
        "ar": "المجموعات $\\mathbb{N}\\subset\\mathbb{Z}\\subset\\mathbb{D}\\subset\\mathbb{Q}\\subset\\mathbb{R}$ والتمييز بينها",
        "fr": "Ensembles $\\mathbb{N}\\subset\\mathbb{Z}\\subset\\mathbb{D}\\subset\\mathbb{Q}\\subset\\mathbb{R}$",
        "weight": 1.5
       },
       {
        "badge": "خاصية",
        "ar": "الحساب في ℝ: المتطابقات الهامة من الدرجة 2 و 3 والتعميل",
        "fr": "Identités remarquables de degrés 2 et 3 et factorisation",
        "weight": 2
       },
       {
        "badge": "طريقة",
        "ar": "القوى الصحيحة النسبية، الجذور المربعة، الكتابة العلمية ورتبة القدر",
        "fr": "Puissances, racines carrées, écriture scientifique",
        "weight": 1.5
       }
      ]
     }
    ]
   },
   {
    "id": "L5",
    "ar": "الترتيب في ℝ",
    "fr": "Ordre dans ℝ",
    "h": 6,
    "w": "6 – 7",
    "capacities": [
     "المقارنة والتأطير واستعمال المجالات والقيمة المطلقة والقيم المقربة"
    ],
    "capacitiesFR": [
     "Comparer, encadrer et manipuler intervalles et valeur absolue"
    ],
    "sections": [
     {
      "ar": "I. الترتيب والمجالات والقيمة المطلقة",
      "fr": "I. Ordre, intervalles et valeur absolue",
      "items": [
       {
        "badge": "خاصية",
        "ar": "المقارنة والترتيب والعمليات في ℝ (الجمع، الضرب، المقلوب، المربع والجذر)",
        "fr": "Ordre et opérations dans ℝ",
        "weight": 1.5
       },
       {
        "badge": "تعريف",
        "ar": "المجالات في ℝ (المحدودة وغير المحدودة)، التقاطع والاتحاد",
        "fr": "Intervalles, intersection et réunion",
        "weight": 1.5
       },
       {
        "badge": "تعريف",
        "ar": "القيمة المطلقة، المسافة على المستقيم، المعادلات والمتراجحات بـ $|x-a|\\le r$",
        "fr": "Valeur absolue, distance et inéquations",
        "weight": 1.5
       },
       {
        "badge": "طريقة",
        "ar": "التأطير والقيم المقربة (بتفريط وبإفراط) والدقة",
        "fr": "Encadrements et valeurs approchées",
        "weight": 1.5
       }
      ]
     }
    ]
   },
   {
    "id": "L6",
    "ar": "المستقيم في المستوى",
    "fr": "La Droite dans le Plan",
    "h": 5,
    "w": "7 – 8",
    "capacities": [
     "استعمال المحددة والتمثيل البارامتري والمعادلة الديكارتية وتحديد تقاطع مستقيمين"
    ],
    "capacitiesFR": [
     "Utiliser déterminant, équations paramétrique et cartésienne"
    ],
    "sections": [
     {
      "ar": "I. المعلم ومعادلات مستقيم",
      "fr": "I. Repère et équations d'une droite",
      "items": [
       {
        "badge": "تذكير",
        "ar": "المعلم، إحداثيات نقطة ومتجهة، ومحددة متجهتين $\\det(\\vec{u},\\vec{v})$",
        "fr": "Repère et déterminant de deux vecteurs",
        "weight": 1.5
       },
       {
        "badge": "تعريف",
        "ar": "المتجهة الموجهة، التمثيل البارامتري لمستقيم، والمعادلة الديكارتية",
        "fr": "Vecteur directeur, équations paramétrique et cartésienne",
        "weight": 2
       },
       {
        "badge": "خاصية",
        "ar": "توازي وتقاطع مستقيمين (الأوضاع النسبية)",
        "fr": "Parallélisme et intersection de deux droites",
        "weight": 1.5
       }
      ]
     }
    ]
   },
   {
    "id": "L7",
    "ar": "الحدوديات",
    "fr": "Les Polynômes",
    "h": 4,
    "w": "8 – 9",
    "capacities": [
     "إنجاز القسمة الإقليدية وتقنية هورنر وتعميل حدودية باستعمال جذورها"
    ],
    "capacitiesFR": [
     "Effectuer la division euclidienne et factoriser un polynôme"
    ],
    "sections": [
     {
      "ar": "I. الحدوديات والقسمة الإقليدية",
      "fr": "I. Polynômes et division euclidienne",
      "items": [
       {
        "badge": "تعريف",
        "ar": "تعريف حدودية، درجتها، تساوي حدوديتين والعمليات على الحدوديات",
        "fr": "Polynôme, degré, égalité et opérations",
        "weight": 1.5
       },
       {
        "badge": "طريقة",
        "ar": "جذر حدودية، القسمة على $x-a$، القسمة الإقليدية وخوارزمية هورنر والتعميل",
        "fr": "Racine, division euclidienne, Horner et factorisation",
        "weight": 2.5
       }
      ]
     }
    ]
   },
   {
    "id": "L8",
    "ar": "المعادلات والمتراجحات والنظمات",
    "fr": "Équations, Inéquations et Systèmes",
    "h": 8,
    "w": "10 – 11",
    "capacities": [
     "حل معادلات ومتراجحات من الدرجة الثانية باستعمال المميز وحل النظمات بطريقة المحددة"
    ],
    "capacitiesFR": [
     "Résoudre second degré (discriminant) et systèmes 2×2"
    ],
    "sections": [
     {
      "ar": "I. المعادلات والمتراجحات من الدرجة الثانية",
      "fr": "I. Équations et inéquations du second degré",
      "items": [
       {
        "badge": "تعريف",
        "ar": "الشكل القانوني لثلاثية الحدود والمميز $\\Delta$، وحل المعادلة $ax^2+bx+c=0$",
        "fr": "Forme canonique, discriminant Δ et équation du 2nd degré",
        "weight": 2
       },
       {
        "badge": "خاصية",
        "ar": "تعميل ثلاثية الحدود، مجموع وجداء الجذرين، وإشارة ثلاثية الحدود",
        "fr": "Factorisation, somme/produit des racines et signe",
        "weight": 2.5
       }
      ]
     },
     {
      "ar": "II. النظمات والحل المبياني للمتراجحات",
      "fr": "II. Systèmes 2×2 et régions du plan",
      "items": [
       {
        "badge": "طريقة",
        "ar": "حل نظمة معادلتين بمجهولين بطريقة المحددة (كرامر)",
        "fr": "Résolution de systèmes 2×2 par déterminant",
        "weight": 2
       },
       {
        "badge": "تطبيق",
        "ar": "الحل المبياني لنظمة متراجحات من الدرجة 1 بمجهولين (البرمجة الخطية)",
        "fr": "Résolution graphique d’inéquations à 2 inconnues",
        "weight": 1.5
       }
      ]
     }
    ]
   },
   {
    "id": "L9",
    "ar": "الحساب المثلثي (الجزء 1)",
    "fr": "Calcul Trigonométrique (Partie 1)",
    "h": 10,
    "w": "12 – 14",
    "capacities": [
     "تحديد الأفصول المنحني الرئيسي والزوايا الموجهة وحل المعادلات والمتراجحات المثلثية الأساسية"
    ],
    "capacitiesFR": [
     "Abscisse curviligne principale, angles orientés et équations"
    ],
    "sections": [
     {
      "ar": "I. الدائرة المثلثية والنسب المثلثية",
      "fr": "I. Cercle trigonométrique et rapports",
      "items": [
       {
        "badge": "تعريف",
        "ar": "وحدات قياس الزوايا (الدرجة، الغراد، الراديان)، الدائرة المثلثية والأفصول المنحني الرئيسي",
        "fr": "Radian, cercle trigonométrique et abscisse curviligne principale",
        "weight": 3
       },
       {
        "badge": "تعريف",
        "ar": "الزوايا الموجهة لمتجهتين وخاصية شال",
        "fr": "Angles orientés et relation de Chasles",
        "weight": 2
       },
       {
        "badge": "خاصية",
        "ar": "النسب المثلثية $\\cos x, \\sin x, \\tan x$ والزوايا المترابطة",
        "fr": "Rapports trigonométriques et angles associés",
        "weight": 2.5
       },
       {
        "badge": "طريقة",
        "ar": "المعادلات المثلثية الأساسية وتمثيلها على الدائرة المثلثية",
        "fr": "Équations trigonométriques élémentaires",
        "weight": 2.5
       }
      ]
     }
    ]
   },
   {
    "id": "L10",
    "ar": "الإحصاء",
    "fr": "Statistiques",
    "h": 5,
    "w": "14 – 15",
    "capacities": [
     "حساب وتأويل مقاييس الوضع والتشتت وتمثيل المتسلسلات الإحصائية باستعمال المجدول"
    ],
    "capacitiesFR": [
     "Calculer paramètres de position/dispersion et représenter des séries"
    ],
    "sections": [
     {
      "ar": "I. الإحصاء الوصفي",
      "fr": "I. Statistique descriptive",
      "items": [
       {
        "badge": "تذكير",
        "ar": "الساكنة، الميزة، الحصيص والتردد والمخططات الإحصائية",
        "fr": "Population, caractère, effectifs, fréquences et diagrammes",
        "weight": 1.5
       },
       {
        "badge": "تعريف",
        "ar": "مقاييس الوضع (المنوال، المعدل الحسابي، القيمة الوسطية)",
        "fr": "Paramètres de position (mode, moyenne, médiane)",
        "weight": 1.5
       },
       {
        "badge": "تعريف",
        "ar": "مقاييس التشتت (الانحراف المتوسط، المغايرة، الانحراف الطرازي)",
        "fr": "Paramètres de dispersion (variance, écart-type)",
        "weight": 1.5
       },
       {
        "badge": "TICE",
        "ar": "استثمار المجدول (Excel/Calc) لمعالجة سلاسل إحصائية",
        "fr": "Exploitation d’un tableur pour séries statistiques",
        "weight": 0.5
       }
      ]
     }
    ]
   }
  ]
 },
 "TCS_S2": {
  "key": "TCS_S2",
  "trackCode": "TCS",
  "semester": 2,
  "weeklyHours": 5,
  "chapters": [
   {
    "id": "L1",
    "ar": "الحساب المثلثي (الجزء 2)",
    "fr": "Calcul Trigonométrique (Partie 2)",
    "h": 8,
    "w": "1 – 2",
    "capacities": [
     "حل المعادلات والمتراجحات المثلثية باستعمال الدائرة المثلثية وتطبيق العلاقات المترية"
    ],
    "capacitiesFR": [
     "Résoudre équations/inéquations trigonométriques et relations métriques"
    ],
    "sections": [
     {
      "ar": "I. المعادلات والمتراجحات المثلثية والعلاقات المترية",
      "fr": "I. Équations, inéquations et triangle",
      "items": [
       {
        "badge": "طريقة",
        "ar": "حل المعادلات المثلثية $\\cos x=a$, $\\sin x=b$, $\\tan x=c$ والمتراجحات في $[-\\pi,\\pi]$ و$[0,2\\pi]$",
        "fr": "Équations et inéquations trigonométriques sur un intervalle",
        "weight": 4
       },
       {
        "badge": "خاصية",
        "ar": "العلاقات المترية في مثلث: المساحة وقانون الجيوب ومبرهنة الكاشي",
        "fr": "Relations métriques dans un triangle",
        "weight": 4
       }
      ]
     }
    ]
   },
   {
    "id": "L2",
    "ar": "عموميات حول الدوال العددية",
    "fr": "Généralités sur les Fonctions Numériques",
    "h": 16,
    "w": "3 – 6",
    "capacities": [
     "تحديد مجموعة التعريف والزوجية والرتابة والمطاريف",
     "دراسة وتمثيل الشلجم ax²+bx+c والهذلول (ax+b)/(cx+d) والدوال الدورية والحل المبياني"
    ],
    "capacitiesFR": [
     "Déterminer domaine, parité, monotonie et extremums",
     "Étudier parabole, hyperbole et résoudre graphiquement"
    ],
    "sections": [
     {
      "ar": "I. مفاهيم أساسية والرتابة",
      "fr": "I. Notions de base et monotonie",
      "items": [
       {
        "badge": "نشاط بنائي",
        "ar": "أنشطة للربط بين الصيغة الجبرية والجدول والمنحنى المبياني",
        "fr": "Activité : expression algébrique, tableau et courbe"
       },
       {
        "badge": "تعريف",
        "ar": "مجموعة تعريف دالة، تساوي دالتين، التمثيل المبياني، الزوجية والفردية",
        "fr": "Domaine, égalité, courbe représentative et parité",
        "weight": 3
       },
       {
        "badge": "تعريف",
        "ar": "رتابة دالة، معدل التغير، القيم القصوى والدنيا (المطاريف)",
        "fr": "Monotonie, taux de variation et extremums",
        "weight": 3
       }
      ]
     },
     {
      "ar": "II. دراسة الدوال الاعتيادية والحل المبياني",
      "fr": "II. Fonctions usuelles et résolution graphique",
      "items": [
       {
        "badge": "خاصية",
        "ar": "دراسة الدالة $x\\mapsto ax^2+bx+c$ (الشكل القانوني، رأس الشلجم ومحور التماثل)",
        "fr": "Étude de la parabole ax²+bx+c",
        "weight": 3.5
       },
       {
        "badge": "خاصية",
        "ar": "دراسة الدالة المتخاطة $\\frac{ax+b}{cx+d}$ (الهذلول ومركز التماثل والمقاربان)",
        "fr": "Étude de la fonction homographique (hyperbole)",
        "weight": 3.5
       },
       {
        "badge": "TICE",
        "ar": "الحل المبياني للمعادلات والمتراجحات وتقاطع منحنيين عبر GeoGebra",
        "fr": "Résolution graphique avec GeoGebra",
        "weight": 2
       }
      ]
     }
    ]
   },
   {
    "id": "L3",
    "ar": "التحويلات الاعتيادية في المستوى",
    "fr": "Transformations Usuelles dans le Plan",
    "h": 8,
    "w": "6 – 8",
    "capacities": [
     "تعرف الإزاحة والتحاكي والتماثل المحوري والمركزي وتوظيف الحفاظ على المعامل المتجهي"
    ],
    "capacitiesFR": [
     "Maîtriser symétries, translation et homothétie et leurs invariants"
    ],
    "sections": [
     {
      "ar": "I. التماثلات، الإزاحة والتحاكي",
      "fr": "I. Symétries, translation et homothétie",
      "items": [
       {
        "badge": "تذكير",
        "ar": "التماثل المركزي، التماثل المحوري والإزاحة: التعاريف والخاصيات المميزة",
        "fr": "Symétries et translation : caractérisations",
        "weight": 2.5
       },
       {
        "badge": "تعريف",
        "ar": "التحاكي ذو المركز والنسبة: التعريف المتجهي، الصيغة، والإنشاء",
        "fr": "Homothétie : définition vectorielle et construction",
        "weight": 3
       },
       {
        "badge": "خاصية",
        "ar": "الحفاظ على استقامية النقط، التوازي، الزوايا، وصور الأشكال الاعتيادية",
        "fr": "Conservation et images des figures usuelles",
        "weight": 2.5
       }
      ]
     }
    ]
   },
   {
    "id": "L4",
    "ar": "الجداء السلمي في المستوى",
    "fr": "Produit Scalaire dans le Plan",
    "h": 10,
    "w": "9 – 11",
    "capacities": [
     "حساب الجداء السلمي وتوظيف مبرهنة الكاشي ومبرهنة المتوسط في حل مسائل هندسية"
    ],
    "capacitiesFR": [
     "Calculer le produit scalaire et appliquer Al-Kashi et médiane"
    ],
    "sections": [
     {
      "ar": "I. الجداء السلمي والعلاقات المترية",
      "fr": "I. Produit scalaire et relations métriques",
      "items": [
       {
        "badge": "تعريف",
        "ar": "الصيغة المثلثية وصيغة الإسقاط العمودي للجداء السلمي، والخاصيات الجبرية",
        "fr": "Définition du produit scalaire et propriétés",
        "weight": 3.5
       },
       {
        "badge": "مبرهنة",
        "ar": "التعامد، مبرهنة الكاشي، مبرهنة المتوسط، ومساحة المثلث",
        "fr": "Orthogonalité, Al-Kashi, médiane et aire du triangle",
        "weight": 4
       },
       {
        "badge": "تطبيق",
        "ar": "تمارين تطبيقية حول حساب الأطوال والزوايا في المثلث والمضلعات",
        "fr": "Applications métriques dans les figures planes",
        "weight": 2.5
       }
      ]
     }
    ]
   },
   {
    "id": "L5",
    "ar": "الهندسة الفضائية",
    "fr": "Géométrie dans l'Espace",
    "h": 13,
    "w": "12 – 14",
    "capacities": [
     "تحديد الأوضاع النسبية للمستقيمات والمستويات والتوازي والتعامد وحساب الحجوم والمساحات"
    ],
    "capacitiesFR": [
     "Étudier positions relatives, parallélisme, orthogonalité, aires et volumes"
    ],
    "sections": [
     {
      "ar": "I. الأوضاع النسبية والتوازي والتعامد في الفضاء",
      "fr": "I. Positions relatives, parallélisme et orthogonalité",
      "items": [
       {
        "badge": "تعريف",
        "ar": "تحديد مستوى في الفضاء، والأوضاع النسبية لمستقيمين ومستقيم ومستوى ومستويين",
        "fr": "Détermination d’un plan et positions relatives",
        "weight": 3.5
       },
       {
        "badge": "خاصية",
        "ar": "التوازي في الفضاء (مبرهنة سقف السقف / التقاطع)",
        "fr": "Parallélisme dans l’espace (théorème du toit)",
        "weight": 3.5
       },
       {
        "badge": "خاصية",
        "ar": "التعامد في الفضاء: مستقيم عمودي على مستوى ومستويان متعامدان",
        "fr": "Orthogonalité droite-plan et plans perpendiculaires",
        "weight": 3.5
       },
       {
        "badge": "تطبيق",
        "ar": "حساب المساحات والحجوم للمجسمات الاعتيادية (الهرم، المخروط، الموشور)",
        "fr": "Aires et volumes des solides usuels",
        "weight": 2.5
       }
      ]
     }
    ]
   }
  ]
 },
 "TCT_S1": {
  "key": "TCT_S1",
  "trackCode": "TCT",
  "semester": 1,
  "weeklyHours": 5,
  "chapters": [
   {
    "id": "L1",
    "ar": "الحسابيات في ℕ",
    "fr": "Arithmétique dans ℕ",
    "h": 7,
    "w": "1 – 2",
    "capacities": [
     "توظيف الزوجية والقواسم والمضاعفات والتفكيك إلى عوامل أولية وPGCD وPPCM في حل مسائل"
    ],
    "capacitiesFR": [
     "Utiliser parité, divisibilité, décomposition en facteurs premiers, PGCD et PPCM"
    ],
    "sections": [
     {
      "ar": "I. الزوجية والقواسم والأعداد الأولية",
      "fr": "I. Parité, diviseurs et nombres premiers",
      "items": [
       {
        "badge": "تعريف",
        "ar": "المجموعة $\\mathbb{N}$، الأعداد الزوجية والأعداد الفردية وخاصياتها",
        "fr": "Ensemble $\\mathbb{N}$, nombres pairs et impairs",
        "weight": 1.5
       },
       {
        "badge": "خاصية",
        "ar": "مضاعفات وقواسم عدد صحيح طبيعي ومصاديق قابلية القسمة",
        "fr": "Multiples, diviseurs et critères de divisibilité",
        "weight": 1.5
       },
       {
        "badge": "تعريف",
        "ar": "الأعداد الأولية وطريقة التعرف على عدد أولي (التقسيم المتتالي)",
        "fr": "Nombres premiers et test de primalité"
       },
       {
        "badge": "مبرهنة",
        "ar": "التفكيك إلى جداء عوامل أولية وتحديد PGCD و PPCM",
        "fr": "Décomposition en facteurs premiers, PGCD et PPCM",
        "weight": 2
       },
       {
        "badge": "تطبيق",
        "ar": "تطبيقات حسابية في حل مسائل وتبسيط الجذور والكسور",
        "fr": "Applications arithmétiques"
       }
      ]
     }
    ]
   },
   {
    "id": "L2",
    "ar": "الحساب المتجهي في المستوى",
    "fr": "Calcul Vectoriel dans le Plan",
    "h": 5,
    "w": "2 – 3",
    "capacities": [
     "إنشاء نقط معرفة بعلاقات متجهية وإثبات الاستقامية والتوازي باستعمال الحساب المتجهي"
    ],
    "capacitiesFR": [
     "Construire des points et démontrer alignement et parallélisme vectoriellement"
    ],
    "sections": [
     {
      "ar": "I. المتجهات والعمليات والاستقامية",
      "fr": "I. Vecteurs, opérations et colinéarité",
      "items": [
       {
        "badge": "تذكير",
        "ar": "المتجهة، مجموع متجهتين وعلاقة شال، وتساوي متجهتين",
        "fr": "Vecteur, somme, relation de Chasles",
        "weight": 1.5
       },
       {
        "badge": "تعريف",
        "ar": "ضرب متجهة في عدد حقيقي وخاصياته",
        "fr": "Multiplication d’un vecteur par un réel"
       },
       {
        "badge": "خاصية",
        "ar": "استقامية متجهتين، استقامية ثلاث نقط، وخاصية منتصف قطعة",
        "fr": "Colinéarité, alignement et milieu d’un segment",
        "weight": 1.5
       },
       {
        "badge": "تطبيق",
        "ar": "إنشاءات وإثباتات هندسية باستعمال الحساب المتجهي",
        "fr": "Constructions et démonstrations vectorielles"
       }
      ]
     }
    ]
   },
   {
    "id": "L3",
    "ar": "الإسقاط في المستوى",
    "fr": "La Projection dans le Plan",
    "h": 5,
    "w": "3 – 4",
    "capacities": [
     "توظيف الإسقاط ومبرهنة طاليس المباشرة والعكسية والحفاظ على معامل الاستقامية"
    ],
    "capacitiesFR": [
     "Utiliser projection, Thalès et conservation du coefficient de colinéarité"
    ],
    "sections": [
     {
      "ar": "I. الإسقاط ومبرهنة طاليس",
      "fr": "I. Projection et Thalès",
      "items": [
       {
        "badge": "تعريف",
        "ar": "الإسقاط على مستقيم بتواز مع مستقيم (والإسقاط العمودي)",
        "fr": "Projection parallèlement à une droite et orthogonale",
        "weight": 1.5
       },
       {
        "badge": "مبرهنة",
        "ar": "مبرهنة طاليس المباشرة والعكسية ومسقط منتصف قطعة",
        "fr": "Théorème de Thalès et projection du milieu",
        "weight": 1.5
       },
       {
        "badge": "خاصية",
        "ar": "الحفاظ على معامل استقامية متجهتين وتطبيقات في الإنشاء",
        "fr": "Conservation du coefficient de colinéarité",
        "weight": 2
       }
      ]
     }
    ]
   },
   {
    "id": "L4",
    "ar": "مجموعات الأعداد",
    "fr": "Ensembles de Nombres",
    "h": 5,
    "w": "4 – 5",
    "capacities": [
     "التمييز بين المجموعات N, Z, D, Q, R وإتقان القوى والجذور والمتطابقات الهامة"
    ],
    "capacitiesFR": [
     "Distinguer N, Z, D, Q, R et simplifier des expressions algébriques"
    ],
    "sections": [
     {
      "ar": "I. المجموعات والعمليات في ℝ",
      "fr": "I. Ensembles et calculs dans ℝ",
      "items": [
       {
        "badge": "تعريف",
        "ar": "المجموعات $\\mathbb{N}\\subset\\mathbb{Z}\\subset\\mathbb{D}\\subset\\mathbb{Q}\\subset\\mathbb{R}$ والتمييز بينها",
        "fr": "Ensembles $\\mathbb{N}\\subset\\mathbb{Z}\\subset\\mathbb{D}\\subset\\mathbb{Q}\\subset\\mathbb{R}$",
        "weight": 1.5
       },
       {
        "badge": "خاصية",
        "ar": "الحساب في ℝ: المتطابقات الهامة من الدرجة 2 و 3 والتعميل",
        "fr": "Identités remarquables de degrés 2 et 3 et factorisation",
        "weight": 2
       },
       {
        "badge": "طريقة",
        "ar": "القوى الصحيحة النسبية، الجذور المربعة، الكتابة العلمية ورتبة القدر",
        "fr": "Puissances, racines carrées, écriture scientifique",
        "weight": 1.5
       }
      ]
     }
    ]
   },
   {
    "id": "L5",
    "ar": "الترتيب في ℝ",
    "fr": "Ordre dans ℝ",
    "h": 6,
    "w": "6 – 7",
    "capacities": [
     "المقارنة والتأطير واستعمال المجالات والقيمة المطلقة والقيم المقربة"
    ],
    "capacitiesFR": [
     "Comparer, encadrer et manipuler intervalles et valeur absolue"
    ],
    "sections": [
     {
      "ar": "I. الترتيب والمجالات والقيمة المطلقة",
      "fr": "I. Ordre, intervalles et valeur absolue",
      "items": [
       {
        "badge": "خاصية",
        "ar": "المقارنة والترتيب والعمليات في ℝ (الجمع، الضرب، المقلوب، المربع والجذر)",
        "fr": "Ordre et opérations dans ℝ",
        "weight": 1.5
       },
       {
        "badge": "تعريف",
        "ar": "المجالات في ℝ (المحدودة وغير المحدودة)، التقاطع والاتحاد",
        "fr": "Intervalles, intersection et réunion",
        "weight": 1.5
       },
       {
        "badge": "تعريف",
        "ar": "القيمة المطلقة، المسافة على المستقيم، المعادلات والمتراجحات بـ $|x-a|\\le r$",
        "fr": "Valeur absolue, distance et inéquations",
        "weight": 1.5
       },
       {
        "badge": "طريقة",
        "ar": "التأطير والقيم المقربة (بتفريط وبإفراط) والدقة",
        "fr": "Encadrements et valeurs approchées",
        "weight": 1.5
       }
      ]
     }
    ]
   },
   {
    "id": "L6",
    "ar": "المستقيم في المستوى",
    "fr": "La Droite dans le Plan",
    "h": 5,
    "w": "7 – 8",
    "capacities": [
     "استعمال المحددة والتمثيل البارامتري والمعادلة الديكارتية وتحديد تقاطع مستقيمين"
    ],
    "capacitiesFR": [
     "Utiliser déterminant, équations paramétrique et cartésienne"
    ],
    "sections": [
     {
      "ar": "I. المعلم ومعادلات مستقيم",
      "fr": "I. Repère et équations d'une droite",
      "items": [
       {
        "badge": "تذكير",
        "ar": "المعلم، إحداثيات نقطة ومتجهة، ومحددة متجهتين $\\det(\\vec{u},\\vec{v})$",
        "fr": "Repère et déterminant de deux vecteurs",
        "weight": 1.5
       },
       {
        "badge": "تعريف",
        "ar": "المتجهة الموجهة، التمثيل البارامتري لمستقيم، والمعادلة الديكارتية",
        "fr": "Vecteur directeur, équations paramétrique et cartésienne",
        "weight": 2
       },
       {
        "badge": "خاصية",
        "ar": "توازي وتقاطع مستقيمين (الأوضاع النسبية)",
        "fr": "Parallélisme et intersection de deux droites",
        "weight": 1.5
       }
      ]
     }
    ]
   },
   {
    "id": "L7",
    "ar": "الحدوديات",
    "fr": "Les Polynômes",
    "h": 4,
    "w": "8 – 9",
    "capacities": [
     "إنجاز القسمة الإقليدية وتقنية هورنر وتعميل حدودية باستعمال جذورها"
    ],
    "capacitiesFR": [
     "Effectuer la division euclidienne et factoriser un polynôme"
    ],
    "sections": [
     {
      "ar": "I. الحدوديات والقسمة الإقليدية",
      "fr": "I. Polynômes et division euclidienne",
      "items": [
       {
        "badge": "تعريف",
        "ar": "تعريف حدودية، درجتها، تساوي حدوديتين والعمليات على الحدوديات",
        "fr": "Polynôme, degré, égalité et opérations",
        "weight": 1.5
       },
       {
        "badge": "طريقة",
        "ar": "جذر حدودية، القسمة على $x-a$، القسمة الإقليدية وخوارزمية هورنر والتعميل",
        "fr": "Racine, division euclidienne, Horner et factorisation",
        "weight": 2.5
       }
      ]
     }
    ]
   },
   {
    "id": "L8",
    "ar": "المعادلات والمتراجحات والنظمات",
    "fr": "Équations, Inéquations et Systèmes",
    "h": 8,
    "w": "10 – 11",
    "capacities": [
     "حل معادلات ومتراجحات من الدرجة الثانية باستعمال المميز وحل النظمات بطريقة المحددة"
    ],
    "capacitiesFR": [
     "Résoudre second degré (discriminant) et systèmes 2×2"
    ],
    "sections": [
     {
      "ar": "I. المعادلات والمتراجحات من الدرجة الثانية",
      "fr": "I. Équations et inéquations du second degré",
      "items": [
       {
        "badge": "تعريف",
        "ar": "الشكل القانوني لثلاثية الحدود والمميز $\\Delta$، وحل المعادلة $ax^2+bx+c=0$",
        "fr": "Forme canonique, discriminant Δ et équation du 2nd degré",
        "weight": 2
       },
       {
        "badge": "خاصية",
        "ar": "تعميل ثلاثية الحدود، مجموع وجداء الجذرين، وإشارة ثلاثية الحدود",
        "fr": "Factorisation, somme/produit des racines et signe",
        "weight": 2.5
       }
      ]
     },
     {
      "ar": "II. النظمات والحل المبياني للمتراجحات",
      "fr": "II. Systèmes 2×2 et régions du plan",
      "items": [
       {
        "badge": "طريقة",
        "ar": "حل نظمة معادلتين بمجهولين بطريقة المحددة (كرامر)",
        "fr": "Résolution de systèmes 2×2 par déterminant",
        "weight": 2
       },
       {
        "badge": "تطبيق",
        "ar": "الحل المبياني لنظمة متراجحات من الدرجة 1 بمجهولين (البرمجة الخطية)",
        "fr": "Résolution graphique d’inéquations à 2 inconnues",
        "weight": 1.5
       }
      ]
     }
    ]
   },
   {
    "id": "L9",
    "ar": "الحساب المثلثي (الجزء 1)",
    "fr": "Calcul Trigonométrique (Partie 1)",
    "h": 10,
    "w": "12 – 14",
    "capacities": [
     "تحديد الأفصول المنحني الرئيسي والزوايا الموجهة وحل المعادلات والمتراجحات المثلثية الأساسية"
    ],
    "capacitiesFR": [
     "Abscisse curviligne principale, angles orientés et équations"
    ],
    "sections": [
     {
      "ar": "I. الدائرة المثلثية والنسب المثلثية",
      "fr": "I. Cercle trigonométrique et rapports",
      "items": [
       {
        "badge": "تعريف",
        "ar": "وحدات قياس الزوايا (الدرجة، الغراد، الراديان)، الدائرة المثلثية والأفصول المنحني الرئيسي",
        "fr": "Radian, cercle trigonométrique et abscisse curviligne principale",
        "weight": 3
       },
       {
        "badge": "تعريف",
        "ar": "الزوايا الموجهة لمتجهتين وخاصية شال",
        "fr": "Angles orientés et relation de Chasles",
        "weight": 2
       },
       {
        "badge": "خاصية",
        "ar": "النسب المثلثية $\\cos x, \\sin x, \\tan x$ والزوايا المترابطة",
        "fr": "Rapports trigonométriques et angles associés",
        "weight": 2.5
       },
       {
        "badge": "طريقة",
        "ar": "المعادلات المثلثية الأساسية وتمثيلها على الدائرة المثلثية",
        "fr": "Équations trigonométriques élémentaires",
        "weight": 2.5
       }
      ]
     }
    ]
   },
   {
    "id": "L10",
    "ar": "الإحصاء",
    "fr": "Statistiques",
    "h": 5,
    "w": "14 – 15",
    "capacities": [
     "حساب وتأويل مقاييس الوضع والتشتت وتمثيل المتسلسلات الإحصائية باستعمال المجدول"
    ],
    "capacitiesFR": [
     "Calculer paramètres de position/dispersion et représenter des séries"
    ],
    "sections": [
     {
      "ar": "I. الإحصاء الوصفي",
      "fr": "I. Statistique descriptive",
      "items": [
       {
        "badge": "تذكير",
        "ar": "الساكنة، الميزة، الحصيص والتردد والمخططات الإحصائية",
        "fr": "Population, caractère, effectifs, fréquences et diagrammes",
        "weight": 1.5
       },
       {
        "badge": "تعريف",
        "ar": "مقاييس الوضع (المنوال، المعدل الحسابي، القيمة الوسطية)",
        "fr": "Paramètres de position (mode, moyenne, médiane)",
        "weight": 1.5
       },
       {
        "badge": "تعريف",
        "ar": "مقاييس التشتت (الانحراف المتوسط، المغايرة، الانحراف الطرازي)",
        "fr": "Paramètres de dispersion (variance, écart-type)",
        "weight": 1.5
       },
       {
        "badge": "TICE",
        "ar": "استثمار المجدول (Excel/Calc) لمعالجة سلاسل إحصائية",
        "fr": "Exploitation d’un tableur pour séries statistiques",
        "weight": 0.5
       }
      ]
     }
    ]
   }
  ]
 },
 "TCT_S2": {
  "key": "TCT_S2",
  "trackCode": "TCT",
  "semester": 2,
  "weeklyHours": 5,
  "chapters": [
   {
    "id": "L1",
    "ar": "الحساب المثلثي (الجزء 2)",
    "fr": "Calcul Trigonométrique (Partie 2)",
    "h": 8,
    "w": "1 – 2",
    "capacities": [
     "حل المعادلات والمتراجحات المثلثية باستعمال الدائرة المثلثية وتطبيق العلاقات المترية"
    ],
    "capacitiesFR": [
     "Résoudre équations/inéquations trigonométriques et relations métriques"
    ],
    "sections": [
     {
      "ar": "I. المعادلات والمتراجحات المثلثية والعلاقات المترية",
      "fr": "I. Équations, inéquations et triangle",
      "items": [
       {
        "badge": "طريقة",
        "ar": "حل المعادلات المثلثية $\\cos x=a$, $\\sin x=b$, $\\tan x=c$ والمتراجحات في $[-\\pi,\\pi]$ و$[0,2\\pi]$",
        "fr": "Équations et inéquations trigonométriques sur un intervalle",
        "weight": 4
       },
       {
        "badge": "خاصية",
        "ar": "العلاقات المترية في مثلث: المساحة وقانون الجيوب ومبرهنة الكاشي",
        "fr": "Relations métriques dans un triangle",
        "weight": 4
       }
      ]
     }
    ]
   },
   {
    "id": "L2",
    "ar": "عموميات حول الدوال العددية",
    "fr": "Généralités sur les Fonctions Numériques",
    "h": 16,
    "w": "3 – 6",
    "capacities": [
     "تحديد مجموعة التعريف والزوجية والرتابة والمطاريف",
     "دراسة وتمثيل الشلجم ax²+bx+c والهذلول (ax+b)/(cx+d) والدوال الدورية والحل المبياني"
    ],
    "capacitiesFR": [
     "Déterminer domaine, parité, monotonie et extremums",
     "Étudier parabole, hyperbole et résoudre graphiquement"
    ],
    "sections": [
     {
      "ar": "I. مفاهيم أساسية والرتابة",
      "fr": "I. Notions de base et monotonie",
      "items": [
       {
        "badge": "نشاط بنائي",
        "ar": "أنشطة للربط بين الصيغة الجبرية والجدول والمنحنى المبياني",
        "fr": "Activité : expression algébrique, tableau et courbe"
       },
       {
        "badge": "تعريف",
        "ar": "مجموعة تعريف دالة، تساوي دالتين، التمثيل المبياني، الزوجية والفردية",
        "fr": "Domaine, égalité, courbe représentative et parité",
        "weight": 3
       },
       {
        "badge": "تعريف",
        "ar": "رتابة دالة، معدل التغير، القيم القصوى والدنيا (المطاريف)",
        "fr": "Monotonie, taux de variation et extremums",
        "weight": 3
       }
      ]
     },
     {
      "ar": "II. دراسة الدوال الاعتيادية والحل المبياني",
      "fr": "II. Fonctions usuelles et résolution graphique",
      "items": [
       {
        "badge": "خاصية",
        "ar": "دراسة الدالة $x\\mapsto ax^2+bx+c$ (الشكل القانوني، رأس الشلجم ومحور التماثل)",
        "fr": "Étude de la parabole ax²+bx+c",
        "weight": 3.5
       },
       {
        "badge": "خاصية",
        "ar": "دراسة الدالة المتخاطة $\\frac{ax+b}{cx+d}$ (الهذلول ومركز التماثل والمقاربان)",
        "fr": "Étude de la fonction homographique (hyperbole)",
        "weight": 3.5
       },
       {
        "badge": "TICE",
        "ar": "الحل المبياني للمعادلات والمتراجحات وتقاطع منحنيين عبر GeoGebra",
        "fr": "Résolution graphique avec GeoGebra",
        "weight": 2
       }
      ]
     }
    ]
   },
   {
    "id": "L3",
    "ar": "التحويلات الاعتيادية في المستوى",
    "fr": "Transformations Usuelles dans le Plan",
    "h": 8,
    "w": "6 – 8",
    "capacities": [
     "تعرف الإزاحة والتحاكي والتماثل المحوري والمركزي وتوظيف الحفاظ على المعامل المتجهي"
    ],
    "capacitiesFR": [
     "Maîtriser symétries, translation et homothétie et leurs invariants"
    ],
    "sections": [
     {
      "ar": "I. التماثلات، الإزاحة والتحاكي",
      "fr": "I. Symétries, translation et homothétie",
      "items": [
       {
        "badge": "تذكير",
        "ar": "التماثل المركزي، التماثل المحوري والإزاحة: التعاريف والخاصيات المميزة",
        "fr": "Symétries et translation : caractérisations",
        "weight": 2.5
       },
       {
        "badge": "تعريف",
        "ar": "التحاكي ذو المركز والنسبة: التعريف المتجهي، الصيغة، والإنشاء",
        "fr": "Homothétie : définition vectorielle et construction",
        "weight": 3
       },
       {
        "badge": "خاصية",
        "ar": "الحفاظ على استقامية النقط، التوازي، الزوايا، وصور الأشكال الاعتيادية",
        "fr": "Conservation et images des figures usuelles",
        "weight": 2.5
       }
      ]
     }
    ]
   },
   {
    "id": "L4",
    "ar": "الجداء السلمي في المستوى",
    "fr": "Produit Scalaire dans le Plan",
    "h": 10,
    "w": "9 – 11",
    "capacities": [
     "حساب الجداء السلمي وتوظيف مبرهنة الكاشي ومبرهنة المتوسط في حل مسائل هندسية"
    ],
    "capacitiesFR": [
     "Calculer le produit scalaire et appliquer Al-Kashi et médiane"
    ],
    "sections": [
     {
      "ar": "I. الجداء السلمي والعلاقات المترية",
      "fr": "I. Produit scalaire et relations métriques",
      "items": [
       {
        "badge": "تعريف",
        "ar": "الصيغة المثلثية وصيغة الإسقاط العمودي للجداء السلمي، والخاصيات الجبرية",
        "fr": "Définition du produit scalaire et propriétés",
        "weight": 3.5
       },
       {
        "badge": "مبرهنة",
        "ar": "التعامد، مبرهنة الكاشي، مبرهنة المتوسط، ومساحة المثلث",
        "fr": "Orthogonalité, Al-Kashi, médiane et aire du triangle",
        "weight": 4
       },
       {
        "badge": "تطبيق",
        "ar": "تمارين تطبيقية حول حساب الأطوال والزوايا في المثلث والمضلعات",
        "fr": "Applications métriques dans les figures planes",
        "weight": 2.5
       }
      ]
     }
    ]
   },
   {
    "id": "L5",
    "ar": "الهندسة الفضائية",
    "fr": "Géométrie dans l'Espace",
    "h": 13,
    "w": "12 – 14",
    "capacities": [
     "تحديد الأوضاع النسبية للمستقيمات والمستويات والتوازي والتعامد وحساب الحجوم والمساحات"
    ],
    "capacitiesFR": [
     "Étudier positions relatives, parallélisme, orthogonalité, aires et volumes"
    ],
    "sections": [
     {
      "ar": "I. الأوضاع النسبية والتوازي والتعامد في الفضاء",
      "fr": "I. Positions relatives, parallélisme et orthogonalité",
      "items": [
       {
        "badge": "تعريف",
        "ar": "تحديد مستوى في الفضاء، والأوضاع النسبية لمستقيمين ومستقيم ومستوى ومستويين",
        "fr": "Détermination d’un plan et positions relatives",
        "weight": 3.5
       },
       {
        "badge": "خاصية",
        "ar": "التوازي في الفضاء (مبرهنة سقف السقف / التقاطع)",
        "fr": "Parallélisme dans l’espace (théorème du toit)",
        "weight": 3.5
       },
       {
        "badge": "خاصية",
        "ar": "التعامد في الفضاء: مستقيم عمودي على مستوى ومستويان متعامدان",
        "fr": "Orthogonalité droite-plan et plans perpendiculaires",
        "weight": 3.5
       },
       {
        "badge": "تطبيق",
        "ar": "حساب المساحات والحجوم للمجسمات الاعتيادية (الهرم، المخروط، الموشور)",
        "fr": "Aires et volumes des solides usuels",
        "weight": 2.5
       }
      ]
     }
    ]
   }
  ]
 }
};
