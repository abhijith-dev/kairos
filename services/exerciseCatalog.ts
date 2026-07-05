import type { GymExercise, MuscleGroup } from '@/types';

const API_BASE = 'https://wger.de/api/v2';
const PAGE_SIZE = 100;
const MAX_EXERCISES = 200;

type PaginatedResponse<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

type WgerTranslation = {
  language: number;
  name: string;
};

type WgerExerciseInfo = {
  id: number;
  muscles: number[];
  muscles_secondary: number[];
  equipment: number[];
  translations: WgerTranslation[];
};

type WgerMuscle = {
  id: number;
  name: string;
  name_en: string;
};

type WgerEquipment = {
  id: number;
  name: string;
};

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json() as Promise<T>;
}

async function fetchPaged<T>(path: string, params: string[] = []): Promise<T[]> {
  const items: T[] = [];

  for (let offset = 0; items.length < MAX_EXERCISES; offset += PAGE_SIZE) {
    const query = params.concat([`limit=${PAGE_SIZE}`, `offset=${offset}`]).join('&');
    const page = await fetchJson<PaginatedResponse<T>>(`${API_BASE}/${path}/?${query}`);
    items.push(...page.results);

    if (!page.next || page.results.length === 0) {
      break;
    }
  }

  return items.slice(0, MAX_EXERCISES);
}

function pickTranslation(translations: WgerTranslation[]): string {
  const translated = translations.find((translation) => translation.name.trim().length > 0);
  return translated?.name.trim() ?? '';
}

function normalize(text: string): string {
  return text.toLowerCase();
}

function classifyMuscleGroup(muscleNames: string[], exerciseName: string): MuscleGroup {
  const searchable = normalize([exerciseName, ...muscleNames].join(' '));

  if (/chest|pectoral|pec/.test(searchable)) return 'Chest';
  if (/shoulder|deltoid|rear delt/.test(searchable)) return 'Shoulders';
  if (/biceps|triceps|arm|curl|pushdown/.test(searchable)) return 'Arms';
  if (/quad|hamstring|glute|calf|leg|squat|lunge|hip/.test(searchable)) return 'Legs';
  if (/back|lat|row|deadlift|trapezius|spine|pull up/.test(searchable)) return 'Back';

  return 'Core';
}

function buildNameIndex<T extends { id: number; name: string }>(items: T[]): Map<number, string> {
  return new Map(items.map((item) => [item.id, item.name]));
}

function buildEquipmentIndex(items: WgerEquipment[]): Map<number, string> {
  return new Map(items.map((item) => [item.id, item.name]));
}

export async function fetchGymExerciseCatalog(): Promise<GymExercise[]> {
  const [exerciseInfos, muscles, equipment] = await Promise.all([
    fetchPaged<WgerExerciseInfo>('exerciseinfo'),
    fetchPaged<WgerMuscle>('muscle'),
    fetchPaged<WgerEquipment>('equipment'),
  ]);

  const muscleNames = buildNameIndex(muscles);
  const equipmentNames = buildEquipmentIndex(equipment);

  return exerciseInfos
    .map<GymExercise | null>((exercise) => {
      const name = pickTranslation(exercise.translations);
      if (!name) return null;

      const primaryMuscleNames = exercise.muscles
        .map((muscleId) => muscleNames.get(muscleId))
        .filter((value): value is string => Boolean(value));
      const secondaryMuscleNames = exercise.muscles_secondary
        .map((muscleId) => muscleNames.get(muscleId))
        .filter((value): value is string => Boolean(value));
      const equipmentName = exercise.equipment
        .map((equipmentId) => equipmentNames.get(equipmentId))
        .filter((value): value is string => Boolean(value))
        .join(', ');

      return {
        id: String(exercise.id),
        name,
        muscleGroup: classifyMuscleGroup(
          [...primaryMuscleNames, ...secondaryMuscleNames],
          name,
        ),
        equipment: equipmentName || 'Bodyweight',
      };
    })
    .filter((exercise): exercise is GymExercise => exercise !== null)
    .sort((a, b) => a.name.localeCompare(b.name));
}