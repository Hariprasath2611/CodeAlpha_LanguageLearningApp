import { initializeDatabase, type DatabaseClient } from '../database';
import { SqliteCourseRepository, SqliteLanguageRepository } from '../repositories';
import {
  ConflictError,
  DatabaseError,
  NotFoundError,
  ValidationError,
} from '../utils';
import { createNodeSqliteClient } from './helpers/nodeSqliteAdapter';

describe('SqliteCourseRepository', () => {
  let db: DatabaseClient;
  let languageRepo: SqliteLanguageRepository;
  let courseRepo: SqliteCourseRepository;

  beforeEach(async () => {
    db = createNodeSqliteClient(':memory:');
    await initializeDatabase({ client: db, skipSeed: true });
    languageRepo = new SqliteLanguageRepository(db);
    courseRepo = new SqliteCourseRepository(db);

    await languageRepo.create({
      id: 'lang-es',
      code: 'es',
      name: 'Spanish',
      nativeName: 'Español',
    });
    await languageRepo.create({
      id: 'lang-fr',
      code: 'fr',
      name: 'French',
      nativeName: 'Français',
    });
  });

  afterEach(async () => {
    await db.closeAsync();
  });

  it('supports full CRUD lifecycle and existence checks', async () => {
    const created = await courseRepo.createCourse({
      languageId: 'lang-es',
      title: 'Spanish Basics',
      description: 'Core greetings and phrases.',
      level: 'beginner',
      estimatedMinutes: 90,
      sortOrder: 1,
    });

    expect(created.id).toBe('course-es-spanish-basics');
    expect(created.isActive).toBe(true);
    expect(created.isPublished).toBe(true);
    expect(await courseRepo.courseExists(created.id)).toBe(true);
    expect(await courseRepo.getCourseById(created.id)).toEqual(created);

    const updated = await courseRepo.updateCourse(created.id, {
      title: 'Spanish Foundations',
      level: 'intermediate',
      estimatedMinutes: 150,
      isActive: false,
      sortOrder: 4,
    });

    expect(updated.title).toBe('Spanish Foundations');
    expect(updated.level).toBe('intermediate');
    expect(updated.estimatedMinutes).toBe(150);
    expect(updated.isActive).toBe(false);
    expect(updated.sortOrder).toBe(4);

    expect(await courseRepo.getCoursesByLanguage('lang-es')).toHaveLength(0);
    expect(
      await courseRepo.getCoursesByLanguage('lang-es', { includeInactive: true }),
    ).toHaveLength(1);
    expect(await courseRepo.getAllCourses({ includeInactive: true })).toHaveLength(1);
    expect(await courseRepo.getActiveCourses()).toHaveLength(0);

    expect(await courseRepo.deleteCourse(created.id)).toBe(true);
    expect(await courseRepo.deleteCourse(created.id)).toBe(false);
    expect(await courseRepo.courseExists(created.id)).toBe(false);
    expect(await courseRepo.getCourseById(created.id)).toBeNull();
  });

  it('filters courses by language, active status, and difficulty level', async () => {
    await courseRepo.createCourse({
      id: 'c-es-beg',
      languageId: 'lang-es',
      title: 'Spanish A1',
      level: 'beginner',
      sortOrder: 1,
    });
    await courseRepo.createCourse({
      id: 'c-es-int',
      languageId: 'lang-es',
      title: 'Spanish B1',
      level: 'intermediate',
      sortOrder: 2,
    });
    await courseRepo.createCourse({
      id: 'c-es-adv-inactive',
      languageId: 'lang-es',
      title: 'Spanish C1',
      level: 'advanced',
      isActive: false,
      sortOrder: 3,
    });
    await courseRepo.createCourse({
      id: 'c-fr-beg',
      languageId: 'lang-fr',
      title: 'French A1',
      level: 'beginner',
      sortOrder: 1,
    });

    const spanishActive = await courseRepo.getActiveCourses('lang-es');
    expect(spanishActive.map((c) => c.id)).toEqual(['c-es-beg', 'c-es-int']);

    const allBeginner = await courseRepo.getCoursesByLevel('beginner');
    expect(allBeginner.map((c) => c.id)).toEqual(['c-fr-beg', 'c-es-beg']);

    const spanishBeginner = await courseRepo.getCoursesByLevel('beginner', {
      languageId: 'lang-es',
    });
    expect(spanishBeginner.map((c) => c.id)).toEqual(['c-es-beg']);

    const activeAdvanced = await courseRepo.getCoursesByLevel('advanced');
    expect(activeAdvanced).toEqual([]);

    const allAdvanced = await courseRepo.getCoursesByLevel('advanced', {
      includeInactive: true,
    });
    expect(allAdvanced.map((c) => c.id)).toEqual(['c-es-adv-inactive']);
  });

  it('searches by title/description, escapes LIKE wildcards, and resists SQL injection', async () => {
    await courseRepo.createCourse({
      id: 'c-travel',
      languageId: 'lang-es',
      title: 'Travel Phrases',
      description: 'Order food and save 100% stress on trips.',
      level: 'beginner',
      sortOrder: 1,
    });
    await courseRepo.createCourse({
      id: 'c-biz',
      languageId: 'lang-es',
      title: 'Business Spanish',
      description: 'Meetings, negotiations, and formal writing.',
      level: 'advanced',
      sortOrder: 2,
    });
    await courseRepo.createCourse({
      id: 'c-fr-travel',
      languageId: 'lang-fr',
      title: 'Travel French',
      description: 'Airport and hotel essentials.',
      level: 'beginner',
      sortOrder: 1,
    });

    const travelEs = await courseRepo.searchCourses('travel', {
      languageId: 'lang-es',
    });
    expect(travelEs.map((c) => c.id)).toEqual(['c-travel']);

    const negotiations = await courseRepo.searchCourses('negotiations', {
      languageId: 'lang-es',
      level: 'advanced',
    });
    expect(negotiations.map((c) => c.id)).toEqual(['c-biz']);

    // Literal percent wildcard should only match the course containing "100%".
    const literalPercent = await courseRepo.searchCourses('100%');
    expect(literalPercent.map((c) => c.id)).toEqual(['c-travel']);

    // SQL injection payload must return empty results without harming table data.
    const injected = await courseRepo.searchCourses("' OR '1'='1'; DROP TABLE courses; --");
    expect(injected).toEqual([]);
    expect(await courseRepo.getAllCourses()).toHaveLength(3);
  });

  it('rejects duplicate course ids and case-insensitive duplicate titles per language', async () => {
    await courseRepo.createCourse({
      id: 'c-es-1',
      languageId: 'lang-es',
      title: 'Everyday Spanish',
      level: 'beginner',
    });

    // Same title within same language (different casing) -> ConflictError
    await expect(
      courseRepo.createCourse({
        id: 'c-es-2',
        languageId: 'lang-es',
        title: 'everyday spanish',
        level: 'intermediate',
      }),
    ).rejects.toBeInstanceOf(ConflictError);

    // Same id -> ConflictError
    await expect(
      courseRepo.createCourse({
        id: 'c-es-1',
        languageId: 'lang-fr',
        title: 'Different Title',
        level: 'beginner',
      }),
    ).rejects.toBeInstanceOf(ConflictError);

    // Same title in a DIFFERENT language is allowed
    const frCourse = await courseRepo.createCourse({
      id: 'c-fr-1',
      languageId: 'lang-fr',
      title: 'Everyday Spanish',
      level: 'beginner',
    });
    expect(frCourse.id).toBe('c-fr-1');
  });

  it('validates course data and reports missing courses accurately', async () => {
    await expect(
      courseRepo.createCourse({
        languageId: 'lang-es',
        title: '   ',
        level: 'beginner',
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      courseRepo.createCourse({
        languageId: 'lang-es',
        title: 'Bad Duration',
        level: 'beginner',
        estimatedMinutes: -10,
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      courseRepo.createCourse({
        languageId: 'lang-es',
        title: 'Bad Order',
        level: 'beginner',
        sortOrder: -2,
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      courseRepo.updateCourse('course-does-not-exist', { title: 'Nope' }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('enforces foreign-key constraints and cascades deletion from languages', async () => {
    await expect(
      courseRepo.createCourse({
        languageId: 'lang-unknown',
        title: 'Orphan Course',
        level: 'beginner',
      }),
    ).rejects.toMatchObject({ code: 'FOREIGN_KEY_ERROR' });

    await expect(
      courseRepo.createCourse({
        languageId: 'lang-unknown',
        title: 'Orphan Course 2',
        level: 'beginner',
      }),
    ).rejects.toBeInstanceOf(DatabaseError);

    await courseRepo.createCourse({
      id: 'c-es-cascade',
      languageId: 'lang-es',
      title: 'Cascade Me',
      level: 'beginner',
    });
    await languageRepo.delete('lang-es');

    expect(await courseRepo.getCourseById('c-es-cascade')).toBeNull();
  });
});
