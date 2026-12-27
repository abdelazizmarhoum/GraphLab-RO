import { computePertCpm, SAMPLE_PERT_TASKS } from '../algorithms/pertCpm';

describe('computePertCpm', () => {
  test('calcule ES, EF, LS, LF, marges et chemin critique sur l’exemple du cours', () => {
    const res = computePertCpm(SAMPLE_PERT_TASKS);
    expect(res.ok).toBe(true);
    // A(3) -> B(4) -> D(5) -> F(2) = 14
    expect(res.projectDuration).toBe(14);
    expect(res.criticalPath).toEqual(['A', 'B', 'D', 'F']);

    const taskC = res.tasks.find((t) => t.id === 'C');
    expect(taskC.es).toBe(3);
    expect(taskC.ef).toBe(5);
    expect(taskC.totalSlack).toBeGreaterThan(0);
    expect(taskC.isCritical).toBe(false);
  });

  test('détecte une dépendance circulaire', () => {
    const res = computePertCpm([
      { id: 'A', duration: 2, predecessors: ['B'] },
      { id: 'B', duration: 3, predecessors: ['A'] },
    ]);
    expect(res.ok).toBe(false);
    expect(res.error.code).toBe('CYCLE_DETECTED');
  });
});
