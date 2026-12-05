import React, { useState, useMemo } from 'react';
import {
  X,
  FileCheck2,
  Printer,
  Layers,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2
} from 'lucide-react';

export interface ExamFrameworkModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialClass?: string;
}

interface SkillDistribution {
  directApplication: number; // تطبيق مباشر
  familiarSituation: number; // وضعية مألوفة
  complexReasoning: number;  // استدلال وتركيب
}

interface ExerciseItem {
  id: string;
  order: number;
  title: string;
  domain: string;
  points: number;
  skills: SkillDistribution;
  competencies: string;
}

const PRESET_LEVELS: Record<string, {
  name: string;
  stream: string;
  coef: number;
  duration: string;
  domains: { name: string; defaultPoints: number; weightPct: number }[];
  defaultExercises: Omit<ExerciseItem, 'id'>[];
}> = {
  '2BAC_PC': {
    name: 'الثانية باكالوريا علوم تجريبية (PC / SVT)',
    stream: 'مسلك العلوم الفيزيائية وعلوم الحياة والأرض',
    coef: 7,
    duration: 'ساعتان (2h)',
    domains: [
      { name: 'التحليل: النهايات، الاتصال، والاشتقاق ودراسة الدوال', defaultPoints: 10, weightPct: 50 },
      { name: 'المتتاليات العددية', defaultPoints: 3.5, weightPct: 17.5 },
      { name: 'الأعداد العقدية', defaultPoints: 3.5, weightPct: 17.5 },
      { name: 'الهندسة الفضائية وحساب الاحتمالات', defaultPoints: 3, weightPct: 15 }
    ],
    defaultExercises: [
      {
        order: 1,
        title: 'التمرين الأول: دراسة المتتاليات العددية والتقارب',
        domain: 'المتتاليات العددية',
        points: 4,
        skills: { directApplication: 2, familiarSituation: 1.5, complexReasoning: 0.5 },
        competencies: 'البرهان بالترجع، دراسة الرتابة والمتتاليات الهندسية المساعدة وحساب النهايات.'
      },
      {
        order: 2,
        title: 'التمرين الثاني: الأعداد العقدية في المستوى العقدي',
        domain: 'الأعداد العقدية',
        points: 4,
        skills: { directApplication: 2, familiarSituation: 1.5, complexReasoning: 0.5 },
        competencies: 'حل معادلة من الدرجة 2، الشكل المثلثي والأس، وتحديد طبيعة المثلثات والتحويلات.'
      },
      {
        order: 3,
        title: 'التمرين الثالث: دراسة دالة لوغاريتمية / أسية وتمثيلها المبياني',
        domain: 'التحليل: النهايات، الاتصال، والاشتقاق ودراسة الدوال',
        points: 9,
        skills: { directApplication: 3.5, familiarSituation: 3.5, complexReasoning: 2 },
        competencies: 'حساب النهايات، الفروع اللانهائية، إشارة المشتقة، جدول التغيرات، والإنشاء الهندسي لـ (Cf).'
      },
      {
        order: 4,
        title: 'التمرين الرابع: الهندسة الفضائية والجداء السلمي والمتجهي',
        domain: 'الهندسة الفضائية وحساب الاحتمالات',
        points: 3,
        skills: { directApplication: 1.5, familiarSituation: 1, complexReasoning: 0.5 },
        competencies: 'معادلة الفلكة، تقاطع مستوى وفلكة، والمسافة بين نقطة ومستوى تحليلياً.'
      }
    ]
  },
  '2BAC_SM': {
    name: 'الثانية باكالوريا علوم رياضية (أ و ب)',
    stream: 'شعبة العلوم الرياضية',
    coef: 9,
    duration: 'ساعتان (2h)',
    domains: [
      { name: 'التحليل وحساب التكامل والمعادلات التفاضلية', defaultPoints: 10, weightPct: 50 },
      { name: 'البنيات الجبرية والحسابيات في Z', defaultPoints: 3.5, weightPct: 17.5 },
      { name: 'الأعداد العقدية والتحويلات الهندسية', defaultPoints: 3.5, weightPct: 17.5 },
      { name: 'حساب الاحتمالات والمتغيرات العشوائية', defaultPoints: 3, weightPct: 15 }
    ],
    defaultExercises: [
      {
        order: 1,
        title: 'التمرين الأول: البنيات الجبرية (الزمر والحلقات والأجسام)',
        domain: 'البنيات الجبرية والحسابيات في Z',
        points: 3.5,
        skills: { directApplication: 1.5, familiarSituation: 1, complexReasoning: 1 },
        competencies: 'التحقق من قانون تركيب داخلي، التشاكل، الاستقرار، والزمرة الجزئية.'
      },
      {
        order: 2,
        title: 'التمرين الثاني: الأعداد العقدية والحساب الهندسي التوليفي',
        domain: 'الأعداد العقدية والتحويلات الهندسية',
        points: 3.5,
        skills: { directApplication: 1, familiarSituation: 1.5, complexReasoning: 1 },
        competencies: 'الجذور النونية، التدوير والتحاكي، والحل الجبري في C.'
      },
      {
        order: 3,
        title: 'التمرين الثالث: الحسابيات والتعداد ونظرية الأعداد الأولية',
        domain: 'البنيات الجبرية والحسابيات في Z',
        points: 3,
        skills: { directApplication: 1, familiarSituation: 1, complexReasoning: 1 },
        competencies: 'مبرهنة فيرما ومبرهنة غوص، ونظام العد والموافقات بترديد n.'
      },
      {
        order: 4,
        title: 'التمرين الرابع: مسألة التحليل، الاتصال والاشتقاق، التكامل والتفرع',
        domain: 'التحليل وحساب التكامل والمعادلات التفاضلية',
        points: 10,
        skills: { directApplication: 3, familiarSituation: 4, complexReasoning: 3 },
        competencies: 'مبرهنة التزايدات المنتهية، المتتاليات المعرفة بتكامل، والدوال الأصلية.'
      }
    ]
  },
  '1BAC_SM': {
    name: 'الأولى باكالوريا علوم رياضية',
    stream: 'شعبة العلوم الرياضية',
    coef: 9,
    duration: 'ساعتان (2h)',
    domains: [
      { name: 'المنطق الرياضي والمجموعات والتطبيقات', defaultPoints: 5, weightPct: 25 },
      { name: 'عموميات حول الدوال العددية والنهايات والاشتقاق', defaultPoints: 8, weightPct: 40 },
      { name: 'المتتاليات العددية', defaultPoints: 3.5, weightPct: 17.5 },
      { name: 'الهندسة المستوية والدوران والحساب المثلثي', defaultPoints: 3.5, weightPct: 17.5 }
    ],
    defaultExercises: [
      {
        order: 1,
        title: 'التمرين الأول: مبادئ في المنطق الرياضي وأنواع الاستدلال',
        domain: 'المنطق الرياضي والمجموعات والتطبيقات',
        points: 4,
        skills: { directApplication: 2, familiarSituation: 1.5, complexReasoning: 0.5 },
        competencies: 'الاستدلال بالخلف، بفصل الحالات، بالاستلزام المضاد للعكس وبالترجع.'
      },
      {
        order: 2,
        title: 'التمرين الثاني: المجموعات والتطبيقات (التباين والشمول والتقابل)',
        domain: 'المنطق الرياضي والمجموعات والتطبيقات',
        points: 3,
        skills: { directApplication: 1.5, familiarSituation: 1, complexReasoning: 0.5 },
        competencies: 'الصورة المباشرة والضمنية، والتطبيق التقابلي والتقابل العكسي.'
      },
      {
        order: 3,
        title: 'التمرين الثالث: دراسة دالة عددية والاشتقاق والمماسات',
        domain: 'عموميات حول الدوال العددية والنهايات والاشتقاق',
        points: 8.5,
        skills: { directApplication: 3.5, familiarSituation: 3.5, complexReasoning: 1.5 },
        competencies: 'الاشتقاق في نقطة وعلى مجال، مطاريف دالة، نقط الانعطاف وتغيرات الدوال.'
      },
      {
        order: 4,
        title: 'التمرين الرابع: الدوران في المستوى والحساب المثلثي',
        domain: 'الهندسة المستوية والدوران والحساب المثلثي',
        points: 4.5,
        skills: { directApplication: 2, familiarSituation: 1.5, complexReasoning: 1 },
        competencies: 'صيغ التحويل، المعادلات والمتراجحات المثلثية، والتحويلات الهندسية.'
      }
    ]
  },
  '1BAC_EXP': {
    name: 'الأولى باكالوريا علوم تجريبية',
    stream: 'مسلك العلوم التجريبية',
    coef: 7,
    duration: 'ساعتان (2h)',
    domains: [
      { name: 'مبادئ في المنطق والحساب العددي', defaultPoints: 4, weightPct: 20 },
      { name: 'عموميات حول الدوال ونهايات الدوال', defaultPoints: 8, weightPct: 40 },
      { name: 'المتتاليات العددية', defaultPoints: 4, weightPct: 20 },
      { name: 'الجداء السلمي والحساب المثلثي', defaultPoints: 4, weightPct: 20 }
    ],
    defaultExercises: [
      {
        order: 1,
        title: 'التمرين الأول: المنطق الرياضي والاستدلال',
        domain: 'مبادئ في المنطق والحساب العددي',
        points: 3.5,
        skills: { directApplication: 2, familiarSituation: 1.5, complexReasoning: 0 },
        competencies: 'العبارات، الاستلزام، التكافؤ، ومثال مضاد.'
      },
      {
        order: 2,
        title: 'التمرين الثاني: المتتاليات الحسابية والهندسية',
        domain: 'المتتاليات العددية',
        points: 4.5,
        skills: { directApplication: 2.5, familiarSituation: 1.5, complexReasoning: 0.5 },
        competencies: 'الحد العام، حساب المجموع، والرتابة.'
      },
      {
        order: 3,
        title: 'التمرين الثالث: دراسة الدوال العددية والاشتقاق',
        domain: 'عموميات حول الدوال ونهايات الدوال',
        points: 8,
        skills: { directApplication: 3.5, familiarSituation: 3.5, complexReasoning: 1 },
        competencies: 'مجموعة التعريف، النهايات عند المحدات، جدول التغيرات والمستقيمات المقاربة.'
      },
      {
        order: 4,
        title: 'التمرين الرابع: الجداء السلمي وتطبيقاته',
        domain: 'الجداء السلمي والحساب المثلثي',
        points: 4,
        skills: { directApplication: 2, familiarSituation: 1.5, complexReasoning: 0.5 },
        competencies: 'مبرهنة المتوسط، حساب الأطوال والزوايا في المستوى.'
      }
    ]
  },
  '1BAC_LSH': {
    name: 'الأولى باكالوريا آداب وعلوم إنسانية (1BAC SH / 1BAC LSH)',
    stream: 'شعبة الآداب والعلوم الإنسانية والتعليم الأصيل',
    coef: 1,
    duration: 'ساعة واحدة (1h)',
    domains: [
      { name: 'المجال الأول: الحساب العددي والتناسبية والنسب المئوية والمعادلات والنظمات', defaultPoints: 5, weightPct: 25 },
      { name: 'المجال الثاني: المتتاليات العددية (الحسابية والهندسية)', defaultPoints: 3, weightPct: 15 },
      { name: 'المجال الثالث: التعداد (المبدأ الأساسي، الترتيبات، التبديلات، التأليفات)', defaultPoints: 4, weightPct: 20 },
      { name: 'المجال الرابع: الدوال العددية (النهايات، الاشتقاق، ودراسة وتمثيل الدوال)', defaultPoints: 8, weightPct: 40 }
    ],
    defaultExercises: [
      {
        order: 1,
        title: 'التمرين الأول: الحساب العددي والنسب المئوية وحل المعادلات والنظمات',
        domain: 'المجال الأول: الحساب العددي والتناسبية والنسب المئوية والمعادلات والنظمات',
        points: 5,
        skills: { directApplication: 3, familiarSituation: 2, complexReasoning: 0 },
        competencies: 'تطبيق النسب المئوية والتخفيض/الزيادة، حل معادلات ومتراجحات من الدرجة الأولى والثانية ونظمات بمجهولين.'
      },
      {
        order: 2,
        title: 'التمرين الثاني: المتتاليات الحسابية والهندسية',
        domain: 'المجال الثاني: المتتاليات العددية (الحسابية والهندسية)',
        points: 3,
        skills: { directApplication: 2, familiarSituation: 1, complexReasoning: 0 },
        competencies: 'تحديد الأساس والحد الأول، كتابة الحد العام بدلالة n، وحساب مجموع حدود متتابعة.'
      },
      {
        order: 3,
        title: 'التمرين الثالث: مبادئ التعداد والتأليفات والترتيبات',
        domain: 'المجال الثالث: التعداد (المبدأ الأساسي، الترتيبات، التبديلات، التأليفات)',
        points: 4,
        skills: { directApplication: 2.5, familiarSituation: 1.5, complexReasoning: 0 },
        competencies: 'استعمال المبدأ الأساسي للتعداد، الترتيبات بتكرار وبدون تكرار والتأليفات في وضعيات السحب.'
      },
      {
        order: 4,
        title: 'التمرين الرابع: دراسة دالة عددية (حدودية أو متخاطة) وتمثيلها المبياني',
        domain: 'المجال الرابع: الدوال العددية (النهايات، الاشتقاق، ودراسة وتمثيل الدوال)',
        points: 8,
        skills: { directApplication: 4.5, familiarSituation: 3.5, complexReasoning: 0 },
        competencies: 'حساب النهايات عند المحدات، إشارة المشتقة وجدول التغيرات، معادلة المماس، والإنشاء المبياني لـ (Cf).'
      }
    ]
  },
  '2BAC_LSH': {
    name: 'الثانية باكالوريا آداب وعلوم إنسانية وتعليم أصيل (2BAC LSH)',
    stream: 'مسلك الآداب والعلوم الإنسانية والتعليم الأصيل',
    coef: 1,
    duration: 'ساعة واحدة (1h)',
    domains: [
      { name: 'المتتاليات العددية ونهاية متتالية (حسابية، هندسية، ترجعية)', defaultPoints: 4, weightPct: 20 },
      { name: 'دراسة الدوال العددية والدوال اللوغاريتمية النبيرية والأسية', defaultPoints: 11, weightPct: 55 },
      { name: 'حساب الاحتمالات والمتغيرات العشوائية', defaultPoints: 5, weightPct: 25 }
    ],
    defaultExercises: [
      {
        order: 1,
        title: 'التمرين الأول: المتتاليات العددية ونهايتها',
        domain: 'المتتاليات العددية ونهاية متتالية (حسابية، هندسية، ترجعية)',
        points: 4,
        skills: { directApplication: 2.5, familiarSituation: 1.5, complexReasoning: 0 },
        competencies: 'حساب الحدود، المتتالية الهندسية المساعدة، الحد العام، ونهاية متتالية.'
      },
      {
        order: 2,
        title: 'التمرين الثاني: حساب الاحتمالات',
        domain: 'حساب الاحتمالات والمتغيرات العشوائية',
        points: 5,
        skills: { directApplication: 3, familiarSituation: 2, complexReasoning: 0 },
        competencies: 'حساب احتمالات الأحداث في تساوي الاحتمالات، الاحتمال الشرطي، والأمل الرياضي لمتغير عشوائي.'
      },
      {
        order: 3,
        title: 'التمرين الثالث: دراسة دالة لوغاريتمية أو أسية وتمثيلها المبياني',
        domain: 'دراسة الدوال العددية والدوال اللوغاريتمية النبيرية والأسية',
        points: 11,
        skills: { directApplication: 6.5, familiarSituation: 4.5, complexReasoning: 0 },
        competencies: 'حل معادلات ومتراجحات لوغاريتمية/أسية، النهايات، المشتقة وجدول التغيرات، وإنشاء المنحنى (Cf).'
      }
    ]
  },
  '1BAC_ARTS': {
    name: 'الأولى باكالوريا فنون تطبيقية (1BAC Arts Appliqués)',
    stream: 'شعبة الفنون التطبيقية (المذكرة 142-08 - الجدول 7)',
    coef: 4,
    duration: 'ساعة واحدة (1h)',
    domains: [
      { name: 'المجال الأول: مبادئ في المنطق والحساب العددي والمتتاليات', defaultPoints: 8, weightPct: 40 },
      { name: 'المجال الثاني: عموميات الدوال، النهايات، الاشتقاق ودراسة وتمثيل الدوال', defaultPoints: 7, weightPct: 35 },
      { name: 'المجال الثالث: الهندسة المستوية والهندسة الفضائية', defaultPoints: 5, weightPct: 25 }
    ],
    defaultExercises: [
      {
        order: 1,
        title: 'التمرين الأول: مبادئ في المنطق الرياضي',
        domain: 'المجال الأول: مبادئ في المنطق والحساب العددي والمتتاليات',
        points: 6,
        skills: { directApplication: 3.5, familiarSituation: 2.5, complexReasoning: 0 },
        competencies: 'العبارات المنطقية، الروابط، المكممات وأنماط الاستدلال البسيطة.'
      },
      {
        order: 2,
        title: 'التمرين الثاني: الحساب العددي والتناسبية والمعادلات والنظمات',
        domain: 'المجال الأول: مبادئ في المنطق والحساب العددي والمتتاليات',
        points: 8,
        skills: { directApplication: 5, familiarSituation: 3, complexReasoning: 0 },
        competencies: 'السلم والنسب المئوية، حل المعادلات والمتراجحات من الدرجة الثانية والنظمات.'
      },
      {
        order: 3,
        title: 'التمرين الثالث: عموميات حول الدوال العددية والتمثيل المبياني',
        domain: 'المجال الثاني: عموميات الدوال، النهايات، الاشتقاق ودراسة وتمثيل الدوال',
        points: 6,
        skills: { directApplication: 3.5, familiarSituation: 2.5, complexReasoning: 0 },
        competencies: 'مجموعة التعريف، الزوجية، جدول التغيرات والإنشاء المبياني للدوال المرجعية.'
      }
    ]
  },
  '2BAC_ARTS': {
    name: 'الثانية باكالوريا فنون تطبيقية (2BAC Arts Appliqués)',
    stream: 'شعبة الفنون التطبيقية (المذكرة 142-08 - الجدول 12)',
    coef: 4,
    duration: 'ساعة واحدة (1h)',
    domains: [
      { name: 'المجال الأول: التعداد وحساب الاحتمالات', defaultPoints: 7, weightPct: 35 },
      { name: 'المجال الثاني: الاشتقاق ودراسة الدوال العددية', defaultPoints: 6, weightPct: 30 },
      { name: 'المجال الثالث: الدالة اللوغاريتمية النبيرية والدالة الأسية النبيرية', defaultPoints: 7, weightPct: 35 }
    ],
    defaultExercises: [
      {
        order: 1,
        title: 'التمرين الأول: التعداد والترتيبات والتأليفات',
        domain: 'المجال الأول: التعداد وحساب الاحتمالات',
        points: 8,
        skills: { directApplication: 5, familiarSituation: 3, complexReasoning: 0 },
        competencies: 'المبدأ الأساسي للتعداد، الترتيبات والتبديلات والتأليفات في وضعيات السحب.'
      },
      {
        order: 2,
        title: 'التمرين الثاني: حساب الاحتمالات',
        domain: 'المجال الأول: التعداد وحساب الاحتمالات',
        points: 6,
        skills: { directApplication: 3.5, familiarSituation: 2.5, complexReasoning: 0 },
        competencies: 'تساوي الاحتمالات، الاحتمال الشرطي واستقلالية حدثين.'
      },
      {
        order: 3,
        title: 'التمرين الثالث: الاشتقاق ودراسة الدوال (أو ln / exp)',
        domain: 'المجال الثاني: الاشتقاق ودراسة الدوال العددية',
        points: 6,
        skills: { directApplication: 3.5, familiarSituation: 2.5, complexReasoning: 0 },
        competencies: 'حساب النهايات والمشتقات وجدول التغيرات والتمثيل المبياني.'
      }
    ]
  },
  '1BAC_ECO': {
    name: 'الأولى باكالوريا علوم اقتصادية وتدبير (1BAC SEG)',
    stream: 'شعبة العلوم الاقتصادية والتدبير',
    coef: 4,
    duration: 'ساعتان (2h)',
    domains: [
      { name: 'الجبر: المنطق، المعادلات والنظمات، المصفوفات، والتعداد', defaultPoints: 9, weightPct: 45 },
      { name: 'التحليل: عموميات الدوال، المتتاليات المالية، النهايات، والاشتقاق ودراسة الدوال', defaultPoints: 11, weightPct: 55 }
    ],
    defaultExercises: [
      {
        order: 1,
        title: 'التمرين الأول: المنطق الرياضي والمعادلات والنظمات أو المصفوفات',
        domain: 'الجبر: المنطق، المعادلات والنظمات، المصفوفات، والتعداد',
        points: 4.5,
        skills: { directApplication: 2, familiarSituation: 2, complexReasoning: 0.5 },
        competencies: 'الاستدلال بالترجع، العمليات على المصفوفات المربعة، وحل النظمات الخطية في وضعيات اقتصادية.'
      },
      {
        order: 2,
        title: 'التمرين الثاني: المتتاليات العددية والرياضيات المالية أو التعداد',
        domain: 'التحليل: عموميات الدوال، المتتاليات المالية، النهايات، والاشتقاق ودراسة الدوال',
        points: 4.5,
        skills: { directApplication: 2, familiarSituation: 2, complexReasoning: 0.5 },
        competencies: 'المتتاليات الحسابية والهندسية وحساب الفوائد البسيطة والمركبة والمجاميع.'
      },
      {
        order: 3,
        title: 'التمرين الثالث: النهايات والاشتقاق ودراسة دالة عددية وتأويلها الاقتصادي',
        domain: 'التحليل: عموميات الدوال، المتتاليات المالية، النهايات، والاشتقاق ودراسة الدوال',
        points: 11,
        skills: { directApplication: 5, familiarSituation: 4, complexReasoning: 2 },
        competencies: 'حساب النهايات والمشتقة، جدول التغيرات، الفروع اللانهائية، والتمثيل المبياني لدالة الكلفة/الربح.'
      }
    ]
  },
  '2BAC_ECO': {
    name: 'الثانية باكالوريا علوم اقتصادية وتدبير (2BAC SEG)',
    stream: 'شعبة العلوم الاقتصادية والتدبير',
    coef: 4,
    duration: 'ساعتان (2h)',
    domains: [
      { name: 'التحليل: الاتصال والاشتقاق ودراسة الدوال اللوغاريتمية والأسية والتكامل', defaultPoints: 10, weightPct: 50 },
      { name: 'المتتاليات العددية وتطبيقاتها الاقتصادية والمالية', defaultPoints: 3, weightPct: 15 },
      { name: 'حساب الاحتمالات والمتغيرات العشوائية والقانون الحدي', defaultPoints: 7, weightPct: 35 }
    ],
    defaultExercises: [
      {
        order: 1,
        title: 'التمرين الأول: المتتاليات العددية وتطبيقاتها المالية',
        domain: 'المتتاليات العددية وتطبيقاتها الاقتصادية والمالية',
        points: 3,
        skills: { directApplication: 1.5, familiarSituation: 1, complexReasoning: 0.5 },
        competencies: 'البرهان بالترجع، الرتابة والتقارب، والمتتاليات المرتبطة بالتوظيفات المالية.'
      },
      {
        order: 2,
        title: 'التمرين الثاني: حساب الاحتمالات والمتغيرات العشوائية',
        domain: 'حساب الاحتمالات والمتغيرات العشوائية والقانون الحدي',
        points: 7,
        skills: { directApplication: 3, familiarSituation: 3, complexReasoning: 1 },
        competencies: 'الاحتمال الشرطي، شجرة الاحتمالات، صيغة الاحتمالات الكلية، والمتغير العشوائي والقانون الحدي.'
      },
      {
        order: 3,
        title: 'التمرين الثالث: مسألة دراسة دالة لوغاريتمية/أسية وحساب التكامل',
        domain: 'التحليل: الاتصال والاشتقاق ودراسة الدوال اللوغاريتمية والأسية والتكامل',
        points: 10,
        skills: { directApplication: 3.5, familiarSituation: 5, complexReasoning: 1.5 },
        competencies: 'النهايات، المشتقة، جدول التغيرات، التكامل بالأجزاء، وتطبيقات الكلفة الحدية والربح الأقصى.'
      }
    ]
  },
  'TCS': {
    name: 'الجذع المشترك العلمي والتكنولوجي',
    stream: 'التعليم الثانوي التأهيلي المشترك',
    coef: 4,
    duration: 'ساعتان (2h)',
    domains: [
      { name: 'الحسابيات في IN والمجموعات', defaultPoints: 5, weightPct: 25 },
      { name: 'الحساب المتجهي والإسقاط في المستوى', defaultPoints: 5, weightPct: 25 },
      { name: 'المجموعات والحساب العددي والترتيب في IR', defaultPoints: 5, weightPct: 25 },
      { name: 'المستقيم في المستوى والهندسة التحليلية والإحصاء', defaultPoints: 5, weightPct: 25 }
    ],
    defaultExercises: [
      {
        order: 1,
        title: 'التمرين الأول: الحسابيات في مجموعة الأعداد الصحيحة الطبيعية IN',
        domain: 'الحسابيات في IN والمجموعات',
        points: 4.5,
        skills: { directApplication: 2.5, familiarSituation: 1.5, complexReasoning: 0.5 },
        competencies: 'الأعداد الأولية، الزوجية، القواسم والمضاعفات، و PGCD و PPCM.'
      },
      {
        order: 2,
        title: 'التمرين الثاني: الحساب المتجهي في المستوى وعلاقة شال',
        domain: 'الحساب المتجهي والإسقاط في المستوى',
        points: 4.5,
        skills: { directApplication: 2.5, familiarSituation: 1.5, complexReasoning: 0.5 },
        competencies: 'الاستقامية، تساوي متجهتين، منتصف قطعة وتوازي المستقيمات.'
      },
      {
        order: 3,
        title: 'التمرين الثالث: الترتيب في IR والمجالات والقيمة المطلقة والتأطير',
        domain: 'المجموعات والحساب العددي والترتيب في IR',
        points: 6,
        skills: { directApplication: 3, familiarSituation: 2.5, complexReasoning: 0.5 },
        competencies: 'المتطابقات الهامة، الجذور المربعة، الحصر والتأطير والمسافة.'
      },
      {
        order: 4,
        title: 'التمرين الرابع: الهندسة التحليلية للمستقيم في المستوى',
        domain: 'المستقيم في المستوى والهندسة التحليلية والإحصاء',
        points: 5,
        skills: { directApplication: 2.5, familiarSituation: 2, complexReasoning: 0.5 },
        competencies: 'المعادلة الديكارتية لمستقيم، المعامل الموجه، وشرط التوازي والتعامد.'
      }
    ]
  },
  'TCL': {
    name: 'الجذع المشترك للآداب والعلوم الإنسانية',
    stream: 'شعبة الآداب والعلوم الإنسانية',
    coef: 2,
    duration: 'ساعة واحدة (1h)',
    domains: [
      { name: 'الحساب العددي والنسب المئوية والمعادلات', defaultPoints: 8, weightPct: 40 },
      { name: 'الإحصاء وسلاسل المتغيرات الإحصائية', defaultPoints: 7, weightPct: 35 },
      { name: 'عموميات حول الدوال والمخططات البيانية', defaultPoints: 5, weightPct: 25 }
    ],
    defaultExercises: [
      {
        order: 1,
        title: 'التمرين الأول: الحساب العددي والنسب المئوية',
        domain: 'الحساب العددي والنسب المئوية والمعادلات',
        points: 7,
        skills: { directApplication: 4, familiarSituation: 3, complexReasoning: 0 },
        competencies: 'حساب النسب المئوية، حل معادلات ومتراجحات من الدرجة الأولى والثانية.'
      },
      {
        order: 2,
        title: 'التمرين الثاني: المتسلسلات الإحصائية والمؤشرات',
        domain: 'الإحصاء وسلاسل المتغيرات الإحصائية',
        points: 8,
        skills: { directApplication: 5, familiarSituation: 3, complexReasoning: 0 },
        competencies: 'حساب الترددات، الترددات المتراكمة، القيمة المتوسطة والمنوال، والتمثيل بالعصي.'
      },
      {
        order: 3,
        title: 'التمرين الثالث: قراءة مبيان دالة عددية',
        domain: 'عموميات حول الدوال والمخططات البيانية',
        points: 5,
        skills: { directApplication: 3, familiarSituation: 2, complexReasoning: 0 },
        competencies: 'تحديد الصور والسوابق ومجموعة التعريف وإشارة الدالة من التمثيل المبياني.'
      }
    ]
  }
};

export const ExamFrameworkModal: React.FC<ExamFrameworkModalProps> = ({
  isOpen,
  onClose,
  initialClass = '2BAC_PC'
}) => {
  const [selectedLevel, setSelectedLevel] = useState<string>(() => {
    const raw = (initialClass || '').toUpperCase().replace(/_/g, ' ');
    if (raw.includes('TCL') || raw.includes('TCO')) return 'TCL';
    if (raw.includes('TCS') || raw.includes('TCT')) return 'TCS';
    const isArtRaw = /\b(?:1B?|2B?)?ARTS?\b/i.test(raw) || raw.includes('فنون تطبيقية') || raw.includes('الفنون التطبيقية');
    if (raw.includes('1BAC') || raw.includes('1 BAC') || raw.includes('1B') || raw.includes('أولى') || raw.includes('اولى')) {
      if (raw.includes('SM')) return '1BAC_SM';
      if (raw.includes('ECO') || raw.includes('SEG') || raw.includes('SGC') || raw.includes('اقتصاد')) return '1BAC_ECO';
      if (isArtRaw) return '1BAC_ARTS';
      if (raw.includes('LSH') || raw.includes('SH') || raw.includes('LET') || raw.includes('LIT') || raw.includes('آداب') || raw.includes('إنسانية')) return '1BAC_LSH';
      return '1BAC_EXP';
    }
    if (raw.includes('2BAC') || raw.includes('2 BAC') || raw.includes('2B') || raw.includes('ثانية') || raw.includes('الثانية')) {
      if (raw.includes('SM')) return '2BAC_SM';
      if (raw.includes('ECO') || raw.includes('SEG') || raw.includes('SGC') || raw.includes('اقتصاد')) return '2BAC_ECO';
      if (isArtRaw) return '2BAC_ARTS';
      if (raw.includes('LSH') || raw.includes('SH') || raw.includes('LET') || raw.includes('LIT') || raw.includes('آداب') || raw.includes('إنسانية')) return '2BAC_LSH';
      return '2BAC_PC';
    }
    if (isArtRaw) return '1BAC_ARTS';
    if (raw.includes('LSH') || raw.includes('SH') || raw.includes('آداب') || raw.includes('إنسانية')) return '1BAC_LSH';
    return '2BAC_PC';
  });
  const [examNumber, setExamNumber] = useState<'1' | '2' | '3' | '4'>('1');
  const [semester, setSemester] = useState<'s1' | 's2'>('s1');
  const [schoolYear, setSchoolYear] = useState<string>(() => {
    const winAny = typeof window !== 'undefined' ? (window as any) : {};
    const profileYear = winAny.db?.teacherProfile?.academicYear;
    if (profileYear) return String(profileYear);
    const now = typeof winAny.getAppNow === 'function' ? winAny.getAppNow() : new Date();
    const y = now.getFullYear();
    const m = now.getMonth() + 1;
    const startYear = m >= 9 ? y : y - 1;
    return `${startYear} / ${startYear + 1}`;
  });
  const [establishment, setEstablishment] = useState<string>('الثانوية التأهيلية');
  const [teacherName, setTeacherName] = useState<string>('');

  const currentPreset = PRESET_LEVELS[selectedLevel] || PRESET_LEVELS['2BAC_PC'];

  const [exercises, setExercises] = useState<ExerciseItem[]>(() => {
    return currentPreset.defaultExercises.map((ex, i) => ({
      ...ex,
      id: `ex_${Date.now()}_${i}`
    }));
  });

  const isLiteraryPreset = selectedLevel === 'TCL' || selectedLevel === '1BAC_LSH' || selectedLevel === '2BAC_LSH' || selectedLevel === '1BAC_ARTS' || selectedLevel === '2BAC_ARTS';

  // Official Note 142-08 blueprint lookup from MOROCCAN_SECONDARY_MATH_CURRICULUM
  const activeNote142Station = useMemo(() => {
    if (typeof window === 'undefined') return null;
    const currMap = (window as any).MOROCCAN_SECONDARY_MATH_CURRICULUM;
    if (!currMap) return null;
    const currKey = selectedLevel === '2BAC_PC' ? '2BAC_EXP' : selectedLevel;
    const track = currMap[currKey];
    const sched: any[] = track?.semesters?.[semester]?.examSchedule || [];
    const examIdx = Math.max(0, Number(examNumber) - 1);
    return sched[examIdx] || sched[0] || null;
  }, [selectedLevel, semester, examNumber]);

  const applyOfficialNote142Blueprint = () => {
    if (!activeNote142Station || !activeNote142Station.officialWeights) return;
    const rawWeights = String(activeNote142Station.officialWeights);
    const segments = rawWeights.split('+').map(s => s.trim()).filter(Boolean);
    const parsedSegments: { title: string; pct: number }[] = [];
    segments.forEach(seg => {
      const m = seg.match(/^(.*?)\s*\(\s*(\d+(?:\.\d+)?)\s*%\s*\)\s*$/);
      if (m) {
        parsedSegments.push({ title: m[1].trim(), pct: parseFloat(m[2]) });
      }
    });
    if (parsedSegments.length === 0) return;

    const roundQuarter = (v: number) => Math.round(v * 4) / 4;
    let remaining = 20;
    const generated: ExerciseItem[] = parsedSegments.map((seg, idx) => {
      const pts = idx === parsedSegments.length - 1
        ? roundQuarter(Math.max(0.5, remaining))
        : roundQuarter((seg.pct / 100) * 20);
      remaining -= pts;

      let direct = 0;
      let familiar = 0;
      let complex = 0;
      if (isLiteraryPreset) {
        direct = roundQuarter(pts * 0.6);
        familiar = roundQuarter(pts - direct);
        complex = 0;
      } else {
        direct = roundQuarter(pts * 0.4);
        complex = roundQuarter(pts * 0.15);
        familiar = roundQuarter(Math.max(0, pts - direct - complex));
      }

      const matchedDomain = currentPreset.domains.find(d =>
        d.name.includes(seg.title.split(' ')[0]) || seg.title.includes(d.name.split(' ')[0])
      )?.name || currentPreset.domains[idx % currentPreset.domains.length]?.name || '';

      return {
        id: `ex_n142_${Date.now()}_${idx}`,
        order: idx + 1,
        title: `التمرين ${idx + 1}: ${seg.title} (${seg.pct}%)`,
        domain: matchedDomain,
        points: pts,
        skills: {
          directApplication: direct,
          familiarSituation: familiar,
          complexReasoning: complex
        },
        competencies: `تقويم مكتسبات محور «${seg.title}» وفق نسبة الأهمية الرسمية (${seg.pct}%) بالمذكرة الوزارية رقم 142-08.`
      };
    });
    setExercises(generated);
  };

  // Keep exercises in sync if preset changes
  const handleLevelChange = (newLevel: string) => {
    setSelectedLevel(newLevel);
    const isLitOrArt = newLevel === 'TCL' || newLevel === '1BAC_LSH' || newLevel === '2BAC_LSH' || newLevel === '1BAC_ARTS' || newLevel === '2BAC_ARTS';
    const maxExamsForLevel = newLevel.includes('SM') ? 4 : isLitOrArt ? 2 : 3;
    if (Number(examNumber) > maxExamsForLevel) {
      setExamNumber('1');
    }
    const p = PRESET_LEVELS[newLevel] || PRESET_LEVELS['2BAC_PC'];
    setExercises(p.defaultExercises.map((ex, i) => ({
      ...ex,
      id: `ex_${Date.now()}_${i}`
    })));
  };

  // Populate teacher profile name and institution from window.db if available
  React.useEffect(() => {
    if (typeof window !== 'undefined' && (window as any).db) {
      const db = (window as any).db;
      if (db.teacherProfile) {
        if (db.teacherProfile.name) setTeacherName(db.teacherProfile.name);
        if (db.teacherProfile.academicYear) setSchoolYear(String(db.teacherProfile.academicYear));
        if (db.teacherProfile.schoolName || db.teacherProfile.school) {
          setEstablishment(db.teacherProfile.schoolName || db.teacherProfile.school);
        }
      }
    }
  }, []);

  // Compute Totals
  const totalPoints = useMemo(() => {
    return parseFloat(exercises.reduce((sum, ex) => sum + (Number(ex.points) || 0), 0).toFixed(2));
  }, [exercises]);

  const skillTotals = useMemo(() => {
    let direct = 0;
    let familiar = 0;
    let complex = 0;
    exercises.forEach(ex => {
      direct += Number(ex.skills.directApplication) || 0;
      familiar += Number(ex.skills.familiarSituation) || 0;
      complex += Number(ex.skills.complexReasoning) || 0;
    });
    const total = direct + familiar + complex || 1;
    return {
      direct: parseFloat(direct.toFixed(2)),
      familiar: parseFloat(familiar.toFixed(2)),
      complex: parseFloat(complex.toFixed(2)),
      directPct: Math.round((direct / total) * 100),
      familiarPct: Math.round((familiar / total) * 100),
      complexPct: Math.round((complex / total) * 100)
    };
  }, [exercises]);

  const domainTotals = useMemo(() => {
    const map: Record<string, number> = {};
    exercises.forEach(ex => {
      map[ex.domain] = (map[ex.domain] || 0) + (Number(ex.points) || 0);
    });
    return map;
  }, [exercises]);

  // Update exercise field
  const updateExercise = (id: string, updates: Partial<ExerciseItem>) => {
    setExercises(prev => prev.map(ex => (ex.id === id ? { ...ex, ...updates } : ex)));
  };

  const updateExerciseSkill = (id: string, skillKey: keyof SkillDistribution, val: number) => {
    setExercises(prev => prev.map(ex => {
      if (ex.id !== id) return ex;
      const nextSkills = { ...ex.skills, [skillKey]: val };
      // auto-rebalance points if desired or let user adjust
      return { ...ex, skills: nextSkills };
    }));
  };

  const addExercise = () => {
    const nextOrder = exercises.length + 1;
    const newEx: ExerciseItem = {
      id: `ex_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      order: nextOrder,
      title: `التمرين ${nextOrder}: مسألة إضافية`,
      domain: currentPreset.domains[0]?.name || 'التحليل ودراسة الدوال',
      points: 2.0,
      skills: { directApplication: 1, familiarSituation: 0.75, complexReasoning: 0.25 },
      competencies: 'تطبيق مباشر وتوظيف القواعد الرياضية المستهدفة.'
    };
    setExercises(prev => [...prev, newEx]);
  };

  const removeExercise = (id: string) => {
    if (exercises.length <= 1) return;
    setExercises(prev => prev.filter(ex => ex.id !== id).map((ex, idx) => ({ ...ex, order: idx + 1 })));
  };

  // Safe Print Execution via sandboxed iframe
  const handlePrintOfficialGrid = () => {
    const esc = (s: any) =>
      String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    const nowObj = typeof window !== 'undefined' && typeof (window as any).getAppNow === 'function' ? (window as any).getAppNow() : new Date();
    const printDate = nowObj.toLocaleDateString('ar-MA');
    const printDoc = `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <title>شبكة توصيف وتنقيط الفرض المحروس رقم ${esc(examNumber)} — ${esc(currentPreset.name)}</title>
  <style>
    @page { size: A4 portrait; margin: 10mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: 'Cairo', Arial, sans-serif; direction: rtl; margin: 0; padding: 12px; color: #0f172a; font-size: 11pt; line-height: 1.5; }
    .header-table { width: 100%; border-collapse: collapse; margin-bottom: 12px; border-bottom: 2px solid #1e3a8a; padding-bottom: 8px; }
    .header-table td { vertical-align: middle; }
    .title-banner { text-align: center; margin: 10px 0; padding: 10px; background: #f0fdf4; border: 1.5px solid #86efac; border-radius: 8px; }
    .title-banner h2 { margin: 0; font-size: 14pt; color: #166534; }
    .title-banner p { margin: 4px 0 0 0; font-size: 10pt; color: #475569; }
    .grid-table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 10pt; }
    .grid-table th, .grid-table td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: right; }
    .grid-table th { background: #f8fafc; font-weight: bold; color: #1e293b; text-align: center; }
    .stat-badge { font-weight: bold; color: #1e3a8a; }
    .summary-box { margin-top: 14px; padding: 10px; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; font-size: 9.5pt; }
    .sign-table { width: 100%; margin-top: 24px; border-collapse: collapse; page-break-inside: avoid; }
    .sign-table td { width: 50%; vertical-align: top; border: 1px solid #cbd5e1; padding: 10px; height: 90px; font-size: 9.5pt; background: #fafafa; }
  </style>
</head>
<body>
  <table class="header-table">
    <tr>
      <td style="width: 35%;">
        <strong>المملكة المغربية</strong><br>
        وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل<br>
        المؤسسة: ${esc(establishment || 'الثانوية التأهيلية')}<br>
        الأستاذ(ة): ${esc(teacherName || 'أستاذ مادة الرياضيات')}
      </td>
      <td style="width: 30%; text-align: center;">
        <div style="font-size: 16pt; font-weight: 900; color: #1e3a8a;">📐 مادة الرياضيات</div>
        <div style="font-size: 9pt; color: #64748b; margin-top: 3px;">السلك الثانوي التأهيلي</div>
      </td>
      <td style="width: 35%; text-align: left;">
        الموسم الدراسي: ${esc(schoolYear)}<br>
        المستوى: <strong>${esc(currentPreset.name)}</strong><br>
        الدورة: ${semester === 's1' ? 'الدورة الأولى (S1)' : 'الدورة الثانية (S2)'}<br>
        المدة: ${esc(currentPreset.duration)} | المعامل: ${esc(currentPreset.coef)}
      </td>
    </tr>
  </table>

  <div class="title-banner">
    <h2>بطاقة الإطار المرجعي وشبكة تنقيط الفرض المحروس رقم (${esc(examNumber)})</h2>
    <p>وفق التوجيهات التربوية الرسمية ومذكرات التقويم والمراقبة المستمرة لوزارة التربية الوطنية</p>
  </div>

  <table class="grid-table">
    <thead>
      <tr>
        <th style="width: 8%;">رقم التمرين</th>
        <th style="width: 32%;">الموضوع والمجال الرياضي المستهدف</th>
        <th style="width: 30%;">القدرات والمهارات المكتسبة المستهدفة</th>
        <th style="width: 10%;">تطبيق مباشر</th>
        <th style="width: 10%;">وضعية مألوفة</th>
        <th style="width: 10%;">استدلال وتركيب</th>
        <th style="width: 8%;">النقطة /20</th>
      </tr>
    </thead>
    <tbody>
      ${exercises.map(ex => `
        <tr>
          <td style="text-align: center; font-weight: bold;">${ex.order}</td>
          <td>
            <strong>${esc(ex.title)}</strong><br>
            <span style="font-size: 8.5pt; color: #475569;">مجال: ${esc(ex.domain)}</span>
          </td>
          <td style="font-size: 9pt;">${esc(ex.competencies)}</td>
          <td style="text-align: center; font-family: monospace;">${ex.skills.directApplication} ن</td>
          <td style="text-align: center; font-family: monospace;">${ex.skills.familiarSituation} ن</td>
          <td style="text-align: center; font-family: monospace;">${ex.skills.complexReasoning} ن</td>
          <td style="text-align: center; font-weight: 900; font-family: monospace; background: #f0fdf4; color: #166534;">${ex.points} ن</td>
        </tr>
      `).join('')}
      <tr style="background: #f8fafc; font-weight: bold;">
        <td colspan="3" style="text-align: center;">المجموع الكلي ونسب المهارات المستهدفة:</td>
        <td style="text-align: center; color: #0284c7; font-family: monospace;">${skillTotals.direct} ن (${skillTotals.directPct}%)</td>
        <td style="text-align: center; color: #16a34a; font-family: monospace;">${skillTotals.familiar} ن (${skillTotals.familiarPct}%)</td>
        <td style="text-align: center; color: #9333ea; font-family: monospace;">${skillTotals.complex} ن (${skillTotals.complexPct}%)</td>
        <td style="text-align: center; font-size: 12pt; color: #1e3a8a; font-family: monospace;">${totalPoints} / 20</td>
      </tr>
    </tbody>
  </table>

  <div class="summary-box">
    <strong>📌 مؤشرات المطابقة البيداغوجية للإطار المرجعي:</strong><br>
    • مجالات المعارف الرياضية: ${Object.entries(domainTotals).map(([k, v]) => `${esc(k)}: ${v} ن`).join(' | ')}<br>
    • التوازن المعرفي: نسبة الاسترداد والتطبيق المباشر (${skillTotals.directPct}%)، حل الوضعيات المألوفة (${skillTotals.familiarPct}%)، الاستدلال التوليفي والتركيب (${skillTotals.complexPct}%).
  </div>

  <table class="sign-table">
    <tr>
      <td>
        <strong>توقيع أستاذ(ة) مادة الرياضيات:</strong><br>
        <div style="margin-top: 30px; font-size: 9pt; color: #64748b;">حرر بالمؤسسة في: ${esc(printDate)}</div>
      </td>
      <td>
        <strong>تأشيرة ومصادقة السيد(ة) المفتش(ة) التربوي(ة):</strong><br>
        <div style="margin-top: 30px; font-size: 9pt; color: #64748b;">الملاحظات والتوجيهات البيداغوجية: ..............................</div>
      </td>
    </tr>
  </table>
</body>
</html>`;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.setAttribute('sandbox', 'allow-modals allow-same-origin allow-scripts');
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document || iframe.contentDocument;
    if (doc) {
      doc.open();
      doc.write(printDoc);
      doc.close();
      setTimeout(() => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch (e) {
          console.warn('Print frame error:', e);
        }
        setTimeout(() => {
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        }, 3000);
      }, 400);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[1200] flex items-center justify-center p-3 bg-slate-900/65 backdrop-blur-xs overflow-y-auto" dir="rtl">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Top Header */}
        <div className="bg-gradient-to-l from-slate-900 via-blue-900 to-indigo-950 text-white p-5 flex items-center justify-between border-b border-white/10 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-300">
              <FileCheck2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-black flex items-center gap-2">
                <span>الإطار المرجعي التفاعلي وشبكة توصيف وتنقيط الفروض المحروسة</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-mono">
                  معايير وزارة التربية الوطنية
                </span>
              </h2>
              <p className="text-xs text-blue-200/80 mt-0.5">
                توليد شبكات تنقيط معيارية مطابقة للمذكرات المنظمة للمراقبة المستمرة لمادة الرياضيات بالثانوي التأهيلي
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintOfficialGrid}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md cursor-pointer transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة الشبكة الرسمية (A4)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-800">
          {/* Controls Bar: Level & Exam Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">المستوى والشعبة الدراسية:</label>
              <select
                value={selectedLevel}
                onChange={e => handleLevelChange(e.target.value)}
                className="w-full text-xs font-bold p-2.5 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-blue-500 outline-none"
              >
                {Object.entries(PRESET_LEVELS).map(([k, p]) => (
                  <option key={k} value={k}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">الدورة الدراسية:</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSemester('s1')}
                  className={`py-2 px-3 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                    semester === 's1'
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  الدورة 1 (S1)
                </button>
                <button
                  type="button"
                  onClick={() => setSemester('s2')}
                  className={`py-2 px-3 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                    semester === 's2'
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  الدورة 2 (S2)
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">رقم الفرض المحروس:</label>
              <div className={`grid ${selectedLevel.includes('SM') ? 'grid-cols-4' : isLiteraryPreset ? 'grid-cols-2' : 'grid-cols-3'} gap-1.5`}>
                {(selectedLevel.includes('SM') ? (['1', '2', '3', '4'] as const) : isLiteraryPreset ? (['1', '2'] as const) : (['1', '2', '3'] as const)).map(num => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setExamNumber(num)}
                    className={`py-2 px-2 text-xs font-bold rounded-lg border text-center transition-all cursor-pointer ${
                      examNumber === num
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    الفرض {num}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">المعامل والمدة الزمنية:</label>
              <div className="p-2 rounded-lg bg-white border border-slate-200 text-xs font-mono font-bold text-slate-700 flex items-center justify-between">
                <span>المعامل: <strong className="text-blue-700">{currentPreset.coef}</strong></span>
                <span>المدة: <strong className="text-emerald-700">{currentPreset.duration}</strong></span>
              </div>
            </div>
          </div>

          {/* Official Note 142-08 Blueprint Strip */}
          {activeNote142Station && (
            <div className="p-3.5 rounded-xl bg-gradient-to-l from-indigo-50 via-blue-50 to-sky-50 border border-indigo-200/90 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-black text-indigo-950">
                  <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px]">المذكرة 142-08</span>
                  <span>{activeNote142Station.title || `الفرض المحروس رقم ${examNumber}`}</span>
                  <span className="text-[11px] font-bold text-indigo-700 bg-white/80 px-2 py-0.5 rounded-md border border-indigo-100">
                    📅 الإنجاز: {activeNote142Station.week} • التصحيح: {activeNote142Station.correctionWeek}
                  </span>
                  {activeNote142Station.homeworkWeek && (
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                      🏠 المنزلي: {activeNote142Station.homeworkWeek} (تصحيح {activeNote142Station.homeworkCorrectionWeek})
                    </span>
                  )}
                </div>
                <div className="text-xs font-bold text-slate-700">
                  المكونات الرسمية ونسب الأهمية: <span className="text-indigo-900">{activeNote142Station.officialWeights || activeNote142Station.topics}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={applyOfficialNote142Blueprint}
                className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs cursor-pointer transition-colors"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>توليد التمارين حسب المذكرة 142-08</span>
              </button>
            </div>
          )}

          {/* Points & Skill Real-time Verification Bar */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className={`p-4 rounded-xl border flex items-center justify-between ${
              totalPoints === 20
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-amber-50 border-amber-300 text-amber-900'
            }`}>
              <div>
                <span className="text-[11px] font-bold block">مجموع نقط الفرض:</span>
                <span className="text-2xl font-black font-mono mt-0.5 inline-block">
                  {totalPoints} / 20.00
                </span>
              </div>
              <div>
                {totalPoints === 20 ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>مطابق تماماً</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                    <AlertCircle className="w-4 h-4 text-amber-600" />
                    <span>فارق: {(20 - totalPoints).toFixed(2)}ن</span>
                  </span>
                )}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-sky-200 bg-sky-50 text-sky-950">
              <span className="text-[11px] font-bold block text-sky-700">
                تطبيق مباشر للمعارف ({isLiteraryPreset ? 'المذكرة 142-08: ~60%' : 'المذكرة 142-08: 40%-45%'}):
              </span>
              <div className="flex items-center justify-between mt-1">
                <span className="text-xl font-black font-mono">{skillTotals.direct} ن</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-sky-200/80 text-sky-800 font-mono">
                  {skillTotals.directPct}%
                </span>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-950">
              <span className="text-[11px] font-bold block text-emerald-700">
                حل وضعيات مألوفة ({isLiteraryPreset ? 'المذكرة 142-08: ~40%' : 'المذكرة 142-08: 40%-45%'}):
              </span>
              <div className="flex items-center justify-between mt-1">
                <span className="text-xl font-black font-mono">{skillTotals.familiar} ن</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-200/80 text-emerald-800 font-mono">
                  {skillTotals.familiarPct}%
                </span>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-purple-200 bg-purple-50 text-purple-950">
              <span className="text-[11px] font-bold block text-purple-700">
                استدلال ووضعيات مركبة ({isLiteraryPreset ? '0% (مذكرة 142-08 ص 9)' : 'المذكرة 142-08: 10%-20%'}):
              </span>
              <div className="flex items-center justify-between mt-1">
                <span className="text-xl font-black font-mono">{skillTotals.complex} ن</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-purple-200/80 text-purple-800 font-mono">
                  {skillTotals.complexPct}%
                </span>
              </div>
            </div>
          </div>

          {/* Exercises & Assessment Table */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-600" />
                <span>هيكلة التمارين وسلالم التنقيط التفصيلية</span>
              </h3>
              <button
                type="button"
                onClick={addExercise}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة تمرين</span>
              </button>
            </div>

            <div className="space-y-3">
              {exercises.map(ex => (
                <div
                  key={ex.id}
                  className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 transition-colors space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                    <div className="flex items-center gap-2 flex-1">
                      <span className="w-6 h-6 rounded-full bg-slate-900 text-white font-mono text-xs font-black flex items-center justify-center flex-shrink-0">
                        {ex.order}
                      </span>
                      <input
                        type="text"
                        value={ex.title}
                        onChange={e => updateExercise(ex.id, { title: e.target.value })}
                        className="font-bold text-xs text-slate-900 flex-1 p-1.5 rounded-md border border-slate-200 focus:border-blue-500 outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5">
                        <label className="text-xs font-bold text-slate-500">النقطة الإجمالية:</label>
                        <input
                          type="number"
                          step="0.25"
                          min="0"
                          max="20"
                          value={ex.points}
                          onChange={e => updateExercise(ex.id, { points: parseFloat(e.target.value) || 0 })}
                          className="w-16 p-1.5 text-center font-mono font-black text-xs rounded-md border border-emerald-300 bg-emerald-50 text-emerald-900 outline-none"
                        />
                        <span className="text-xs font-bold text-slate-400">ن</span>
                      </div>

                      {exercises.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeExercise(ex.id)}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-md cursor-pointer transition-colors"
                          title="حذف هذا التمرين"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">المجال الرياضي:</label>
                      <select
                        value={ex.domain}
                        onChange={e => updateExercise(ex.id, { domain: e.target.value })}
                        className="w-full p-2 rounded-lg border border-slate-200 bg-white font-bold outline-none text-slate-800"
                      >
                        {currentPreset.domains.map(d => (
                          <option key={d.name} value={d.name}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-3">
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">القدرات والمهارات المستهدفة من التمرين:</label>
                      <input
                        type="text"
                        value={ex.competencies}
                        onChange={e => updateExercise(ex.id, { competencies: e.target.value })}
                        placeholder="مثال: حساب النهايات، الفروع اللانهائية، إشارة المشتقة..."
                        className="w-full p-2 rounded-lg border border-slate-200 bg-white outline-none text-slate-800"
                      />
                    </div>
                  </div>

                  {/* Skills Sub-breakdown per exercise */}
                  {(() => {
                    const exSkillSum = parseFloat(((Number(ex.skills.directApplication) || 0) + (Number(ex.skills.familiarSituation) || 0) + (Number(ex.skills.complexReasoning) || 0)).toFixed(2));
                    const isBalanced = Math.abs(exSkillSum - (Number(ex.points) || 0)) < 0.01;
                    return (
                      <div className={`p-2.5 rounded-lg border flex flex-wrap items-center justify-between gap-3 text-xs ${isBalanced ? 'bg-slate-50 border-slate-100' : 'bg-amber-50 border-amber-300'}`}>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold text-slate-600">توزيع مهارات التمرين:</span>
                          {!isBalanced && (
                            <button
                              type="button"
                              onClick={() => updateExercise(ex.id, { points: exSkillSum })}
                              className="px-2 py-0.5 rounded-md bg-amber-200 hover:bg-amber-300 text-amber-950 text-[10px] font-extrabold cursor-pointer transition-colors"
                              title="مزامنة نقطة التمرين مع مجموع مهاراته"
                            >
                              مجموع المهارات ({exSkillSum}ن) ≠ {ex.points}ن — مواءمة
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-4 flex-wrap">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sky-700 font-bold">تطبيق مباشر:</span>
                            <input
                              type="number"
                              step="0.25"
                              min="0"
                              max={ex.points}
                              value={ex.skills.directApplication}
                              onChange={e => updateExerciseSkill(ex.id, 'directApplication', parseFloat(e.target.value) || 0)}
                              className="w-14 p-1 text-center font-mono text-xs rounded border border-slate-300 bg-white"
                            />
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-emerald-700 font-bold">وضعية مألوفة:</span>
                            <input
                              type="number"
                              step="0.25"
                              min="0"
                              max={ex.points}
                              value={ex.skills.familiarSituation}
                              onChange={e => updateExerciseSkill(ex.id, 'familiarSituation', parseFloat(e.target.value) || 0)}
                              className="w-14 p-1 text-center font-mono text-xs rounded border border-slate-300 bg-white"
                            />
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-purple-700 font-bold">استدلال وتركيب:</span>
                            <input
                              type="number"
                              step="0.25"
                              min="0"
                              max={ex.points}
                              value={ex.skills.complexReasoning}
                              onChange={e => updateExerciseSkill(ex.id, 'complexReasoning', parseFloat(e.target.value) || 0)}
                              className="w-14 p-1 text-center font-mono text-xs rounded border border-slate-300 bg-white"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between flex-shrink-0">
          <div className="text-xs text-slate-500">
            💡 تضمن هذه الشبكة التوازن البيداغوجي وفق مذكرات التقويم الإشهادي والتوجيهات التربوية الرسمية للمغرب.
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintOfficialGrid}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs cursor-pointer transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>معاينة وطباعة رسمية (A4)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs cursor-pointer transition-colors"
            >
              إغلاق
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExamFrameworkModal;
