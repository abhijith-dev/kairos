import {
  Transaction,
  Workout,
  WorkoutSet,
  Meal,
  Note,
  Goal,
  Habit,
  HabitLog,
  FoodItem,
  ActiveSet,
  ActiveExercise,
  WorkoutHistory,
  PersonalRecord,
  GymExercise,
  MuscleGroup,
} from '@/types';

// ─── Money ────────────────────────────────────────────────────────────────────

export const DUMMY_TRANSACTIONS: Transaction[] = [
  { id: 't1',  amount: 4500,   category: 'Salary',        description: 'Monthly salary',           date: '2026-06-01', type: 'income'  },
  { id: 't2',  amount: 89.99,  category: 'Groceries',     description: 'Weekly grocery run',        date: '2026-06-02', type: 'expense' },
  { id: 't3',  amount: 15.50,  category: 'Transport',     description: 'Uber to office',            date: '2026-06-03', type: 'expense' },
  { id: 't4',  amount: 500,    category: 'Freelance',     description: 'Logo design project',       date: '2026-06-04', type: 'income'  },
  { id: 't5',  amount: 199.99, category: 'Shopping',      description: 'New running shoes',         date: '2026-06-05', type: 'expense' },
  { id: 't6',  amount: 45,     category: 'Entertainment', description: 'Cinema & dinner',           date: '2026-06-06', type: 'expense' },
  { id: 't7',  amount: 12.99,  category: 'Subscriptions', description: 'Netflix monthly',           date: '2026-06-07', type: 'expense' },
  { id: 't8',  amount: 1200,   category: 'Freelance',     description: 'Web dev contract — Phase 1',date: '2026-06-08', type: 'income'  },
  { id: 't9',  amount: 78.50,  category: 'Dining',        description: 'Dinner with friends',       date: '2026-06-09', type: 'expense' },
  { id: 't10', amount: 55,     category: 'Fitness',       description: 'Gym membership',            date: '2026-06-10', type: 'expense' },
  { id: 't11', amount: 250,    category: 'Savings',       description: 'Emergency fund deposit',    date: '2026-06-10', type: 'expense' },
  { id: 't12', amount: 34.99,  category: 'Utilities',     description: 'Phone bill',                date: '2026-06-11', type: 'expense' },
  { id: 't13', amount: 4200,   category: 'Rent',          description: 'Monthly rent payment',         date: '2026-06-24', type: 'expense' },
  { id: 't14', amount: 89,     category: 'Groceries',     description: 'Fruits & vegetables',          date: '2026-06-24', type: 'expense' },
];

// ─── Gym ──────────────────────────────────────────────────────────────────────

export const DUMMY_WORKOUT_SETS: WorkoutSet[] = [
  { id: 'ws1',  workoutId: 'w1', exercise: 'Bench Press',    reps: 8,  weight: 80, sets: 4 },
  { id: 'ws2',  workoutId: 'w1', exercise: 'Incline DB Press',reps: 10, weight: 30, sets: 3 },
  { id: 'ws3',  workoutId: 'w1', exercise: 'Cable Fly',       reps: 12, weight: 20, sets: 3 },
  { id: 'ws4',  workoutId: 'w2', exercise: 'Squat',           reps: 6,  weight: 100,sets: 5 },
  { id: 'ws5',  workoutId: 'w2', exercise: 'Leg Press',       reps: 12, weight: 120,sets: 3 },
  { id: 'ws6',  workoutId: 'w2', exercise: 'Romanian Deadlift',reps:10, weight: 70, sets: 3 },
  { id: 'ws7',  workoutId: 'w3', exercise: 'Pull-up',         reps: 8,  weight: 0,  sets: 4 },
  { id: 'ws8',  workoutId: 'w3', exercise: 'Barbell Row',     reps: 8,  weight: 70, sets: 4 },
  { id: 'ws9',  workoutId: 'w4', exercise: 'Overhead Press',  reps: 8,  weight: 60, sets: 4 },
  { id: 'ws10', workoutId: 'w4', exercise: 'Lateral Raise',   reps: 15, weight: 12, sets: 3 },
  { id: 'ws11', workoutId: 'w5', exercise: 'Deadlift',        reps: 5,  weight: 120,sets: 4 },
  { id: 'ws12', workoutId: 'w6', exercise: 'Bicep Curl',      reps: 12, weight: 20, sets: 3 },
];

export const DUMMY_WORKOUTS: Workout[] = [
  { id: 'w1', name: 'Push Day — Chest & Shoulders', date: '2026-06-01', duration: 55, sets: DUMMY_WORKOUT_SETS.filter(s => s.workoutId === 'w1'), notes: 'Felt strong, PB on bench press' },
  { id: 'w2', name: 'Leg Day — Quads & Hamstrings', date: '2026-06-02', duration: 65, sets: DUMMY_WORKOUT_SETS.filter(s => s.workoutId === 'w2'), notes: 'Legs are toasted' },
  { id: 'w3', name: 'Pull Day — Back & Biceps',     date: '2026-06-04', duration: 50, sets: DUMMY_WORKOUT_SETS.filter(s => s.workoutId === 'w3') },
  { id: 'w4', name: 'Push Day — Shoulders Focus',   date: '2026-06-06', duration: 45, sets: DUMMY_WORKOUT_SETS.filter(s => s.workoutId === 'w4') },
  { id: 'w5', name: 'Full Body Strength',           date: '2026-06-07', duration: 70, sets: DUMMY_WORKOUT_SETS.filter(s => s.workoutId === 'w5'), notes: 'New deadlift PB — 120 kg' },
  { id: 'w6', name: 'Arms & Core',                  date: '2026-06-09', duration: 40, sets: DUMMY_WORKOUT_SETS.filter(s => s.workoutId === 'w6') },
  { id: 'w7', name: 'Leg Day — Glutes & Calves',    date: '2026-06-10', duration: 55, sets: [], notes: 'Added calf raises and hip thrusts' },
  { id: 'w8', name: 'Upper Body Hypertrophy',       date: '2026-06-11', duration: 60, sets: [] },
  { id: 'w9', name: 'Active Recovery — Yoga',       date: '2026-06-05', duration: 30, sets: [], notes: 'Light stretching, felt great' },
  { id: 'w10',name: 'HIIT — Cardio Blast',          date: '2026-06-03', duration: 25, sets: [], notes: '10 rounds, sprints + burpees' },
];

// ─── Food ─────────────────────────────────────────────────────────────────────

export const DUMMY_MEALS: Meal[] = [
  { id: 'm1',  name: 'Greek Yogurt & Berries',   calories: 280,  protein: 18, carbs: 35, fat: 5,  date: '2026-06-11', mealType: 'breakfast' },
  { id: 'm2',  name: 'Chicken Rice Bowl',        calories: 650,  protein: 45, carbs: 72, fat: 12, date: '2026-06-11', mealType: 'lunch'     },
  { id: 'm3',  name: 'Salmon & Asparagus',       calories: 520,  protein: 42, carbs: 18, fat: 28, date: '2026-06-11', mealType: 'dinner'    },
  { id: 'm4',  name: 'Protein Shake',            calories: 180,  protein: 30, carbs: 12, fat: 3,  date: '2026-06-11', mealType: 'snack'     },
  { id: 'm5',  name: 'Oat Porridge with Banana', calories: 380,  protein: 12, carbs: 68, fat: 6,  date: '2026-06-10', mealType: 'breakfast' },
  { id: 'm6',  name: 'Turkey Wrap',              calories: 480,  protein: 38, carbs: 45, fat: 10, date: '2026-06-10', mealType: 'lunch'     },
  { id: 'm7',  name: 'Beef Stir Fry',            calories: 590,  protein: 40, carbs: 55, fat: 18, date: '2026-06-10', mealType: 'dinner'    },
  { id: 'm8',  name: 'Almonds & Apple',          calories: 220,  protein: 6,  carbs: 28, fat: 12, date: '2026-06-10', mealType: 'snack'     },
  { id: 'm9',  name: 'Avocado Toast & Eggs',     calories: 450,  protein: 20, carbs: 38, fat: 24, date: '2026-06-09', mealType: 'breakfast' },
  { id: 'm10', name: 'Quinoa Salad',             calories: 420,  protein: 16, carbs: 58, fat: 14, date: '2026-06-09', mealType: 'lunch'     },
  { id: 'm11', name: 'Grilled Chicken & Broccoli',calories: 490, protein: 48, carbs: 22, fat: 16, date: '2026-06-09', mealType: 'dinner'    },
  { id: 'm12', name: 'Cottage Cheese',           calories: 160,  protein: 22, carbs: 8,  fat: 4,  date: '2026-06-09', mealType: 'snack'     },
  { id: 'm13', name: 'Smoothie Bowl',            calories: 340,  protein: 14, carbs: 55, fat: 8,  date: '2026-06-08', mealType: 'breakfast' },
  { id: 'm14', name: 'Tuna Salad Sandwich',      calories: 410,  protein: 34, carbs: 40, fat: 12, date: '2026-06-08', mealType: 'lunch'     },
  { id: 'm15', name: 'Pasta Bolognese',          calories: 680,  protein: 36, carbs: 82, fat: 18, date: '2026-06-08', mealType: 'dinner'    },
  { id: 'm16', name: 'Oatmeal & Berries',         calories: 340,  protein: 12, carbs: 60, fat: 6,  date: '2026-06-24', mealType: 'breakfast' },
  { id: 'm17', name: 'Grilled Chicken Rice Bowl', calories: 680,  protein: 48, carbs: 72, fat: 14, date: '2026-06-24', mealType: 'lunch'     },
];

// ─── Notes ────────────────────────────────────────────────────────────────────

export const DUMMY_NOTES: Note[] = [
  { id: 'n1',  title: 'Q3 Goals Review',          content: 'Reflecting on the past quarter: hit 2 of 3 revenue targets. Need to double down on outbound.', tags: ['work', 'goals'],     createdAt: '2026-06-11T09:00:00Z', updatedAt: '2026-06-11T09:30:00Z' },
  { id: 'n2',  title: 'Book Notes: Atomic Habits', content: 'Key insight: 1% better every day = 37x better in a year. Focus on systems, not goals. Identity-based habits.', tags: ['books', 'growth'],  createdAt: '2026-06-10T20:00:00Z', updatedAt: '2026-06-10T21:00:00Z' },
  { id: 'n3',  title: 'Meal Prep Ideas',           content: '- Overnight oats\n- Chicken rice bowls\n- Egg muffins\n- Protein smoothies',                tags: ['food', 'health'],    createdAt: '2026-06-09T18:00:00Z', updatedAt: '2026-06-09T18:15:00Z' },
  { id: 'n4',  title: 'App Ideas — Kairos v2',     content: 'AI-powered daily brief. Sleep tracking integration. Social accountability features.',          tags: ['ideas', 'tech'],     createdAt: '2026-06-09T10:00:00Z', updatedAt: '2026-06-10T08:00:00Z' },
  { id: 'n5',  title: 'Morning Routine Tweaks',    content: 'Wake at 6am. No phone for 1st hour. Journal 10 min. Cold shower. Coffee after workout.',       tags: ['routine', 'health'], createdAt: '2026-06-08T07:00:00Z', updatedAt: '2026-06-08T07:20:00Z' },
  { id: 'n6',  title: 'Investment Research',       content: 'Index funds: VOO, VXUS. DCA monthly. Target 20% savings rate. Emergency fund = 6 months.',    tags: ['money', 'finance'],  createdAt: '2026-06-07T15:00:00Z', updatedAt: '2026-06-07T16:00:00Z' },
  { id: 'n7',  title: 'Workout Programme Notes',   content: 'PPL 6x/week. Progressive overload: +2.5 kg per week on compound lifts. Deload every 8 weeks.', tags: ['gym', 'health'],     createdAt: '2026-06-06T12:00:00Z', updatedAt: '2026-06-06T12:30:00Z' },
  { id: 'n8',  title: 'Travel Plans — Bali',       content: 'September 2026. Stay in Canggu. Book flights by July. Estimated budget: $3,000.',              tags: ['travel', 'goals'],   createdAt: '2026-06-05T20:00:00Z', updatedAt: '2026-06-05T20:45:00Z' },
  { id: 'n9',  title: 'Learning: TypeScript Generics', content: 'Infer, Conditional types, Mapped types. Practice building a type-safe API client.',        tags: ['tech', 'learning'],  createdAt: '2026-06-04T14:00:00Z', updatedAt: '2026-06-04T15:30:00Z' },
  { id: 'n10', title: 'Podcast Summary: Huberman', content: 'Morning sunlight = 5–10 min within 30 min of waking. Boosts cortisol at the right time.',       tags: ['health', 'science'], createdAt: '2026-06-03T08:00:00Z', updatedAt: '2026-06-03T08:20:00Z' },
  { id: 'n11', title: 'Side Project Checklist',    content: '[ ] Design MVP screens\n[ ] Build auth flow\n[ ] Ship to TestFlight\n[ ] Get 10 beta users',   tags: ['work', 'ideas'],     createdAt: '2026-06-02T11:00:00Z', updatedAt: '2026-06-02T11:45:00Z' },
  { id: 'n12', title: 'Gratitude Log — June',      content: 'Health, freedom to build, great friends, coffee, sunshine.',                                    tags: ['personal'],          createdAt: '2026-06-01T22:00:00Z', updatedAt: '2026-06-01T22:10:00Z' },
];

// ─── Goals ────────────────────────────────────────────────────────────────────

export const DUMMY_GOALS: Goal[] = [
  {
    id: 'g1', title: 'Ship Kairos to App Store', description: 'Build and launch the personal life OS app to production.',
    targetDate: '2026-09-01', progress: 15, category: 'Tech', completed: false,
    milestones: [
      { id: 'ms1', goalId: 'g1', title: 'Complete scaffold & foundation', completed: true  },
      { id: 'ms2', goalId: 'g1', title: 'Build all 6 modules',            completed: false },
      { id: 'ms3', goalId: 'g1', title: 'Beta test with 10 users',        completed: false },
      { id: 'ms4', goalId: 'g1', title: 'Submit to App Store',            completed: false },
    ],
  },
  {
    id: 'g2', title: 'Reach 85 kg Body Weight', description: 'Lean bulk with structured diet and progressive overload.',
    targetDate: '2026-08-31', progress: 60, category: 'Fitness', completed: false,
    milestones: [
      { id: 'ms5', goalId: 'g2', title: 'Hit 78 kg milestone',  completed: true  },
      { id: 'ms6', goalId: 'g2', title: 'Hit 82 kg milestone',  completed: true  },
      { id: 'ms7', goalId: 'g2', title: 'Hit 85 kg milestone',  completed: false },
    ],
  },
  {
    id: 'g3', title: 'Save $10,000 Emergency Fund', description: 'Build a 6-month safety net with consistent monthly contributions.',
    targetDate: '2026-12-31', progress: 45, category: 'Finance', completed: false,
    milestones: [
      { id: 'ms8',  goalId: 'g3', title: 'Save first $2,500', completed: true  },
      { id: 'ms9',  goalId: 'g3', title: 'Reach $5,000',      completed: false },
      { id: 'ms10', goalId: 'g3', title: 'Hit $10,000 target', completed: false },
    ],
  },
  {
    id: 'g4', title: 'Read 24 Books This Year', description: 'Two books a month across business, health, and personal development.',
    targetDate: '2026-12-31', progress: 42, category: 'Learning', completed: false,
    milestones: [
      { id: 'ms11', goalId: 'g4', title: 'Read 6 books (Q1)',  completed: true  },
      { id: 'ms12', goalId: 'g4', title: 'Read 12 books (H1)', completed: false },
      { id: 'ms13', goalId: 'g4', title: 'Read 24 books (H2)', completed: false },
    ],
  },
  {
    id: 'g5', title: 'Run a Half Marathon', description: 'Train consistently to complete a 21K run under 2 hours.',
    targetDate: '2026-10-15', progress: 30, category: 'Fitness', completed: false,
    milestones: [
      { id: 'ms14', goalId: 'g5', title: 'Run 5K without stopping',  completed: true  },
      { id: 'ms15', goalId: 'g5', title: 'Run 10K under 55 min',     completed: false },
      { id: 'ms16', goalId: 'g5', title: 'Complete 21K race',        completed: false },
    ],
  },
  {
    id: 'g6', title: 'Earn $5K/month Freelancing', description: 'Scale freelance income through client referrals and niche positioning.',
    targetDate: '2026-09-30', progress: 68, category: 'Finance', completed: false,
    milestones: [
      { id: 'ms17', goalId: 'g6', title: 'Land first $2K client',    completed: true  },
      { id: 'ms18', goalId: 'g6', title: 'Consistently earn $3K/mo', completed: true  },
      { id: 'ms19', goalId: 'g6', title: 'Reach $5K/mo target',      completed: false },
    ],
  },
  {
    id: 'g7', title: 'Learn Spanish — B1 Level', description: 'Reach conversational fluency through daily practice and immersion.',
    targetDate: '2027-01-01', progress: 20, category: 'Learning', completed: false,
    milestones: [
      { id: 'ms20', goalId: 'g7', title: 'Complete A1 course',        completed: true  },
      { id: 'ms21', goalId: 'g7', title: 'Complete A2 course',        completed: false },
      { id: 'ms22', goalId: 'g7', title: 'Pass B1 exam',              completed: false },
    ],
  },
  {
    id: 'g8', title: 'Travel to Japan', description: 'Two-week trip to Tokyo, Kyoto, and Osaka. Fully planned and funded.',
    targetDate: '2026-11-01', progress: 85, category: 'Travel', completed: false,
    milestones: [
      { id: 'ms23', goalId: 'g8', title: 'Book flights',          completed: true  },
      { id: 'ms24', goalId: 'g8', title: 'Book accommodation',    completed: true  },
      { id: 'ms25', goalId: 'g8', title: 'Plan daily itinerary',  completed: true  },
      { id: 'ms26', goalId: 'g8', title: 'Save travel budget',    completed: false },
    ],
  },
];

// ─── Routine (Habits) ─────────────────────────────────────────────────────────

export const DUMMY_HABITS: Habit[] = [
  { id: 'h1', name: 'Morning Sunlight',  description: '10 min outside within 30 min of waking',  frequency: 'daily',  color: '#F97316', icon: 'sunny',           createdAt: '2026-05-01T00:00:00Z' },
  { id: 'h2', name: 'Workout',           description: 'Hit the gym or do a structured home session', frequency: 'daily',  color: '#F97316', icon: 'barbell',         createdAt: '2026-05-01T00:00:00Z' },
  { id: 'h3', name: 'Read 30 Minutes',   description: 'Non-fiction or skill-building content',    frequency: 'daily',  color: '#FACC15', icon: 'book',            createdAt: '2026-05-01T00:00:00Z' },
  { id: 'h4', name: 'Meditate',          description: '10 min mindfulness using Waking Up app',   frequency: 'daily',  color: '#A78BFA', icon: 'leaf',            createdAt: '2026-05-01T00:00:00Z' },
  { id: 'h5', name: 'No Social Media',   description: 'Zero mindless scrolling — intentional use only', frequency: 'daily',  color: '#38BDF8', icon: 'phone-portrait', createdAt: '2026-05-01T00:00:00Z' },
  { id: 'h6', name: 'Weekly Review',     description: 'Review goals, wins, and lessons from the week', frequency: 'weekly', color: '#7C6FF7', icon: 'clipboard',       createdAt: '2026-05-01T00:00:00Z' },
];

export const DUMMY_HABIT_LOGS: HabitLog[] = [
  { id: 'hl1',  habitId: 'h1', date: '2026-06-11', completed: true  },
  { id: 'hl2',  habitId: 'h2', date: '2026-06-11', completed: true  },
  { id: 'hl3',  habitId: 'h3', date: '2026-06-11', completed: false },
  { id: 'hl4',  habitId: 'h4', date: '2026-06-11', completed: true  },
  { id: 'hl5',  habitId: 'h5', date: '2026-06-11', completed: false },
  { id: 'hl6',  habitId: 'h1', date: '2026-06-10', completed: true  },
  { id: 'hl7',  habitId: 'h2', date: '2026-06-10', completed: true  },
  { id: 'hl8',  habitId: 'h3', date: '2026-06-10', completed: true  },
  { id: 'hl9',  habitId: 'h4', date: '2026-06-10', completed: true  },
  { id: 'hl10', habitId: 'h5', date: '2026-06-10', completed: true  },
  { id: 'hl11', habitId: 'h1', date: '2026-06-09', completed: true  },
  { id: 'hl12', habitId: 'h2', date: '2026-06-09', completed: false },
  { id: 'hl13', habitId: 'h3', date: '2026-06-09', completed: true  },
  { id: 'hl14', habitId: 'h6', date: '2026-06-07', completed: true  },
  { id: 'hl15', habitId: 'h1', date: '2026-06-24', completed: true  },
  { id: 'hl16', habitId: 'h2', date: '2026-06-24', completed: true  },
  { id: 'hl17', habitId: 'h3', date: '2026-06-24', completed: true  },
  { id: 'hl18', habitId: 'h4', date: '2026-06-24', completed: false },
  { id: 'hl19', habitId: 'h5', date: '2026-06-24', completed: false },
];

// ─── Food Items (searchable) ──────────────────────────────────────────────────

export const DUMMY_FOOD_ITEMS: FoodItem[] = [
  { id: 'fi1',  name: 'Chicken Breast (grilled)',  calories: 165, protein: 31,  carbs: 0,  fat: 3.6,  serving: '100g'         },
  { id: 'fi2',  name: 'Brown Rice (cooked)',        calories: 216, protein: 5,   carbs: 45, fat: 1.8,  serving: '1 cup'        },
  { id: 'fi3',  name: 'Whole Eggs',                 calories: 155, protein: 13,  carbs: 1,  fat: 11,   serving: '2 large'      },
  { id: 'fi4',  name: 'Oats (dry)',                 calories: 307, protein: 11,  carbs: 55, fat: 5,    serving: '80g'          },
  { id: 'fi5',  name: 'Whey Protein Shake',         calories: 120, protein: 25,  carbs: 3,  fat: 1.5,  serving: '1 scoop 30g'  },
  { id: 'fi6',  name: 'Banana',                     calories: 89,  protein: 1,   carbs: 23, fat: 0.3,  serving: '1 medium'     },
  { id: 'fi7',  name: 'Greek Yogurt (plain)',        calories: 100, protein: 17,  carbs: 6,  fat: 0.7,  serving: '170g'         },
  { id: 'fi8',  name: 'Almonds',                    calories: 164, protein: 6,   carbs: 6,  fat: 14,   serving: '28g (1 oz)'   },
  { id: 'fi9',  name: 'Sweet Potato (baked)',        calories: 103, protein: 2,   carbs: 24, fat: 0.1,  serving: '130g medium'  },
  { id: 'fi10', name: 'Salmon (baked)',              calories: 208, protein: 28,  carbs: 0,  fat: 10,   serving: '100g'         },
  { id: 'fi11', name: 'Avocado',                    calories: 160, protein: 2,   carbs: 9,  fat: 15,   serving: '100g (half)'  },
  { id: 'fi12', name: 'Cottage Cheese',             calories: 98,  protein: 11,  carbs: 3,  fat: 4,    serving: '100g'         },
  { id: 'fi13', name: 'Broccoli (steamed)',          calories: 34,  protein: 3,   carbs: 7,  fat: 0.4,  serving: '100g'         },
  { id: 'fi14', name: 'Pasta (cooked)',              calories: 158, protein: 6,   carbs: 31, fat: 1,    serving: '100g'         },
  { id: 'fi15', name: 'Beef Mince 5% fat',          calories: 137, protein: 22,  carbs: 0,  fat: 5,    serving: '100g'         },
  { id: 'fi16', name: 'Whole Milk',                 calories: 61,  protein: 3.2, carbs: 5,  fat: 3.3,  serving: '100ml'        },
  { id: 'fi17', name: 'Apple',                      calories: 52,  protein: 0.3, carbs: 14, fat: 0.2,  serving: '182g medium'  },
  { id: 'fi18', name: 'Quinoa (cooked)',             calories: 120, protein: 4,   carbs: 21, fat: 2,    serving: '100g'         },
  { id: 'fi19', name: 'Tuna (canned in water)',      calories: 116, protein: 26,  carbs: 0,  fat: 1,    serving: '100g'         },
  { id: 'fi20', name: 'Peanut Butter',              calories: 188, protein: 8,   carbs: 6,  fat: 16,   serving: '32g (2 tbsp)' },
];

// ─── Gym Exercises ────────────────────────────────────────────────────────────

export const DUMMY_GYM_EXERCISES: GymExercise[] = [
  // Chest
  { id: 'ex1',  name: 'Bench Press',             muscleGroup: 'Chest',     equipment: 'Barbell'    },
  { id: 'ex2',  name: 'Incline Dumbbell Press',  muscleGroup: 'Chest',     equipment: 'Dumbbells'  },
  { id: 'ex3',  name: 'Cable Fly',               muscleGroup: 'Chest',     equipment: 'Cable'      },
  { id: 'ex4',  name: 'Push Up',                 muscleGroup: 'Chest',     equipment: 'Bodyweight' },
  // Back
  { id: 'ex5',  name: 'Deadlift',                muscleGroup: 'Back',      equipment: 'Barbell'    },
  { id: 'ex6',  name: 'Pull Up',                 muscleGroup: 'Back',      equipment: 'Bodyweight' },
  { id: 'ex7',  name: 'Barbell Row',             muscleGroup: 'Back',      equipment: 'Barbell'    },
  { id: 'ex8',  name: 'Lat Pulldown',            muscleGroup: 'Back',      equipment: 'Cable'      },
  { id: 'ex9',  name: 'Seated Cable Row',        muscleGroup: 'Back',      equipment: 'Cable'      },
  // Shoulders
  { id: 'ex10', name: 'Overhead Press',          muscleGroup: 'Shoulders', equipment: 'Barbell'    },
  { id: 'ex11', name: 'Lateral Raise',           muscleGroup: 'Shoulders', equipment: 'Dumbbells'  },
  { id: 'ex12', name: 'Face Pull',               muscleGroup: 'Shoulders', equipment: 'Cable'      },
  // Arms
  { id: 'ex13', name: 'Barbell Curl',            muscleGroup: 'Arms',      equipment: 'Barbell'    },
  { id: 'ex14', name: 'Tricep Pushdown',         muscleGroup: 'Arms',      equipment: 'Cable'      },
  { id: 'ex15', name: 'Hammer Curl',             muscleGroup: 'Arms',      equipment: 'Dumbbells'  },
  { id: 'ex16', name: 'Skull Crusher',           muscleGroup: 'Arms',      equipment: 'Barbell'    },
  // Legs
  { id: 'ex17', name: 'Squat',                   muscleGroup: 'Legs',      equipment: 'Barbell'    },
  { id: 'ex18', name: 'Romanian Deadlift',       muscleGroup: 'Legs',      equipment: 'Barbell'    },
  { id: 'ex19', name: 'Leg Press',               muscleGroup: 'Legs',      equipment: 'Machine'    },
  { id: 'ex20', name: 'Leg Curl',                muscleGroup: 'Legs',      equipment: 'Machine'    },
  { id: 'ex21', name: 'Calf Raise',              muscleGroup: 'Legs',      equipment: 'Machine'    },
  // Core
  { id: 'ex22', name: 'Plank',                   muscleGroup: 'Core',      equipment: 'Bodyweight' },
  { id: 'ex23', name: 'Cable Crunch',            muscleGroup: 'Core',      equipment: 'Cable'      },
  { id: 'ex24', name: 'Hanging Leg Raise',       muscleGroup: 'Core',      equipment: 'Bodyweight' },
  { id: 'ex25', name: 'Russian Twist',           muscleGroup: 'Core',      equipment: 'Bodyweight' },
];

// ─── Workout History ──────────────────────────────────────────────────────────

function ms(id: string, n: number, w: number, r: number): ActiveSet {
  return { id, setNumber: n, weight: w, reps: r, completed: true };
}
function mex(
  id: string, exerciseId: string, name: string,
  muscleGroup: MuscleGroup, sets: ActiveSet[],
): ActiveExercise {
  return { id, exerciseId, name, muscleGroup, sets };
}

export const DUMMY_WORKOUT_HISTORY: WorkoutHistory[] = [
  {
    id: 'wh1', name: 'Push Day A', date: '2026-06-22', durationSeconds: 3840, totalVolume: 6720,
    exercises: [
      mex('whe1', 'ex1',  'Bench Press',       'Chest',     [ms('ws1',1,85,8), ms('ws2',2,90,6), ms('ws3',3,95,5), ms('ws4',4,100,4)]),
      mex('whe2', 'ex10', 'Overhead Press',    'Shoulders', [ms('ws5',1,52.5,10), ms('ws6',2,57.5,8), ms('ws7',3,62.5,6)]),
      mex('whe3', 'ex14', 'Tricep Pushdown',   'Arms',      [ms('ws8',1,42.5,12), ms('ws9',2,47.5,10), ms('ws10',3,52.5,8)]),
    ],
  },
  {
    id: 'wh2', name: 'Pull Day A', date: '2026-06-20', durationSeconds: 4200, totalVolume: 8100,
    exercises: [
      mex('whe4', 'ex5',  'Deadlift',          'Back',  [ms('ws11',1,120,5), ms('ws12',2,130,4), ms('ws13',3,140,3)]),
      mex('whe5', 'ex6',  'Pull Up',           'Back',  [ms('ws14',1,17.5,8), ms('ws15',2,20,7), ms('ws16',3,22.5,6)]),
      mex('whe6', 'ex13', 'Barbell Curl',      'Arms',  [ms('ws17',1,37.5,10), ms('ws18',2,40,8), ms('ws19',3,42.5,6)]),
    ],
  },
  {
    id: 'wh3', name: 'Leg Day', date: '2026-06-18', durationSeconds: 4500, totalVolume: 9600,
    exercises: [
      mex('whe7', 'ex17', 'Squat',             'Legs',  [ms('ws20',1,100,8), ms('ws21',2,110,6), ms('ws22',3,120,5), ms('ws23',4,125,4)]),
      mex('whe8', 'ex18', 'Romanian Deadlift', 'Legs',  [ms('ws24',1,80,10), ms('ws25',2,85,8), ms('ws26',3,90,6)]),
      mex('whe9', 'ex21', 'Calf Raise',        'Legs',  [ms('ws27',1,100,15), ms('ws28',2,110,12), ms('ws29',3,120,10)]),
    ],
  },
  {
    id: 'wh4', name: 'Push Day B', date: '2026-06-16', durationSeconds: 3600, totalVolume: 5400,
    exercises: [
      mex('whe10', 'ex2',  'Incline Dumbbell Press', 'Chest',     [ms('ws30',1,35,12), ms('ws31',2,37.5,10), ms('ws32',3,40,8)]),
      mex('whe11', 'ex11', 'Lateral Raise',          'Shoulders', [ms('ws33',1,12.5,15), ms('ws34',2,15,12), ms('ws35',3,17.5,10)]),
      mex('whe12', 'ex16', 'Skull Crusher',          'Arms',      [ms('ws36',1,32.5,12), ms('ws37',2,35,10), ms('ws38',3,37.5,8)]),
    ],
  },
  {
    id: 'wh5', name: 'Pull Day B', date: '2026-06-14', durationSeconds: 3900, totalVolume: 6300,
    exercises: [
      mex('whe13', 'ex7',  'Barbell Row',   'Back',  [ms('ws39',1,70,10), ms('ws40',2,75,8), ms('ws41',3,80,6)]),
      mex('whe14', 'ex8',  'Lat Pulldown',  'Back',  [ms('ws42',1,65,12), ms('ws43',2,70,10), ms('ws44',3,75,8)]),
      mex('whe15', 'ex15', 'Hammer Curl',   'Arms',  [ms('ws45',1,22.5,12), ms('ws46',2,25,10), ms('ws47',3,27.5,8)]),
    ],
  },
  {
    id: 'wh6', name: 'Full Body', date: '2026-06-12', durationSeconds: 5400, totalVolume: 7800,
    exercises: [
      mex('whe16', 'ex1',  'Bench Press', 'Chest',  [ms('ws48',1,80,8), ms('ws49',2,85,6), ms('ws50',3,90,5)]),
      mex('whe17', 'ex17', 'Squat',       'Legs',   [ms('ws51',1,100,8), ms('ws52',2,110,6), ms('ws53',3,115,5)]),
      mex('whe18', 'ex5',  'Deadlift',    'Back',   [ms('ws54',1,120,5), ms('ws55',2,130,4), ms('ws56',3,135,3)]),
    ],
  },
  {
    id: 'wh7', name: 'Push Day A', date: '2026-06-10', durationSeconds: 3720, totalVolume: 6150,
    exercises: [
      mex('whe19', 'ex1',  'Bench Press',     'Chest',     [ms('ws57',1,80,8), ms('ws58',2,85,6), ms('ws59',3,90,5), ms('ws60',4,95,4)]),
      mex('whe20', 'ex10', 'Overhead Press',  'Shoulders', [ms('ws61',1,50,10), ms('ws62',2,55,8), ms('ws63',3,60,6)]),
      mex('whe21', 'ex14', 'Tricep Pushdown', 'Arms',      [ms('ws64',1,40,12), ms('ws65',2,45,10), ms('ws66',3,50,8)]),
    ],
  },
  {
    id: 'wh8', name: 'Pull Day A', date: '2026-06-08', durationSeconds: 4080, totalVolume: 7650,
    exercises: [
      mex('whe22', 'ex5',  'Deadlift',     'Back',  [ms('ws67',1,110,5), ms('ws68',2,120,4), ms('ws69',3,130,3)]),
      mex('whe23', 'ex6',  'Pull Up',      'Back',  [ms('ws70',1,15,8), ms('ws71',2,17.5,6), ms('ws72',3,20,5)]),
      mex('whe24', 'ex13', 'Barbell Curl', 'Arms',  [ms('ws73',1,35,10), ms('ws74',2,37.5,8), ms('ws75',3,40,6)]),
    ],
  },
];

// ─── Personal Records ─────────────────────────────────────────────────────────

export const DUMMY_PERSONAL_RECORDS: PersonalRecord[] = [
  {
    exerciseId: 'ex1', exerciseName: 'Bench Press', muscleGroup: 'Chest',
    bestWeight: 100, bestReps: 4, date: '2026-06-22',
    history: [
      { date: '2026-05-04', weight: 70,   reps: 8 },
      { date: '2026-05-11', weight: 75,   reps: 8 },
      { date: '2026-05-18', weight: 80,   reps: 7 },
      { date: '2026-05-25', weight: 85,   reps: 6 },
      { date: '2026-06-01', weight: 87.5, reps: 6 },
      { date: '2026-06-08', weight: 90,   reps: 5 },
      { date: '2026-06-15', weight: 95,   reps: 5 },
      { date: '2026-06-22', weight: 100,  reps: 4 },
    ],
  },
  {
    exerciseId: 'ex17', exerciseName: 'Squat', muscleGroup: 'Legs',
    bestWeight: 125, bestReps: 4, date: '2026-06-22',
    history: [
      { date: '2026-05-04', weight: 90,  reps: 8 },
      { date: '2026-05-11', weight: 95,  reps: 7 },
      { date: '2026-05-18', weight: 100, reps: 6 },
      { date: '2026-05-25', weight: 105, reps: 6 },
      { date: '2026-06-01', weight: 110, reps: 5 },
      { date: '2026-06-08', weight: 115, reps: 5 },
      { date: '2026-06-15', weight: 120, reps: 5 },
      { date: '2026-06-22', weight: 125, reps: 4 },
    ],
  },
  {
    exerciseId: 'ex5', exerciseName: 'Deadlift', muscleGroup: 'Back',
    bestWeight: 140, bestReps: 3, date: '2026-06-20',
    history: [
      { date: '2026-05-04', weight: 100, reps: 5 },
      { date: '2026-05-11', weight: 110, reps: 5 },
      { date: '2026-05-18', weight: 115, reps: 4 },
      { date: '2026-05-25', weight: 120, reps: 4 },
      { date: '2026-06-01', weight: 125, reps: 3 },
      { date: '2026-06-08', weight: 130, reps: 3 },
      { date: '2026-06-14', weight: 135, reps: 3 },
      { date: '2026-06-20', weight: 140, reps: 3 },
    ],
  },
  {
    exerciseId: 'ex10', exerciseName: 'Overhead Press', muscleGroup: 'Shoulders',
    bestWeight: 62.5, bestReps: 6, date: '2026-06-22',
    history: [
      { date: '2026-05-04', weight: 45,   reps: 8 },
      { date: '2026-05-11', weight: 47.5, reps: 8 },
      { date: '2026-05-18', weight: 50,   reps: 7 },
      { date: '2026-05-25', weight: 52.5, reps: 7 },
      { date: '2026-06-01', weight: 55,   reps: 6 },
      { date: '2026-06-08', weight: 57.5, reps: 6 },
      { date: '2026-06-15', weight: 60,   reps: 6 },
      { date: '2026-06-22', weight: 62.5, reps: 6 },
    ],
  },
  {
    exerciseId: 'ex6', exerciseName: 'Pull Up', muscleGroup: 'Back',
    bestWeight: 22.5, bestReps: 6, date: '2026-06-20',
    history: [
      { date: '2026-05-04', weight: 10,   reps: 8 },
      { date: '2026-05-11', weight: 12.5, reps: 8 },
      { date: '2026-05-18', weight: 15,   reps: 7 },
      { date: '2026-05-25', weight: 15,   reps: 8 },
      { date: '2026-06-01', weight: 17.5, reps: 7 },
      { date: '2026-06-08', weight: 20,   reps: 6 },
      { date: '2026-06-14', weight: 20,   reps: 7 },
      { date: '2026-06-20', weight: 22.5, reps: 6 },
    ],
  },
  {
    exerciseId: 'ex13', exerciseName: 'Barbell Curl', muscleGroup: 'Arms',
    bestWeight: 42.5, bestReps: 6, date: '2026-06-20',
    history: [
      { date: '2026-05-04', weight: 30,   reps: 10 },
      { date: '2026-05-11', weight: 32.5, reps: 9  },
      { date: '2026-05-18', weight: 32.5, reps: 10 },
      { date: '2026-05-25', weight: 35,   reps: 9  },
      { date: '2026-06-01', weight: 37.5, reps: 8  },
      { date: '2026-06-08', weight: 40,   reps: 8  },
      { date: '2026-06-14', weight: 40,   reps: 9  },
      { date: '2026-06-20', weight: 42.5, reps: 6  },
    ],
  },
];
