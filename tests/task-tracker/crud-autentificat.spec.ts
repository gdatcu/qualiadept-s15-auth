import { test, expect } from '../fixtures/auth';

test.describe('Suita A – CRUD cu sesiunea activă', () => {
  test('adaugă un task urgent cu sesiunea activă', async ({
    tracker,
    verifica,
  }) => {
    const nume = `Task autentificat ${Date.now()}`;
    await tracker.addTask(nume, 'high');

    await verifica(nume, { prioritate: 'Ridicată', finalizat: false });
    await expect(tracker.rows).toHaveCount(6);
  });

  test('două task-uri adăugate la rând apar amândouă', async ({
    tracker,
  }) => {
    const primul = `Primul task ${Date.now()}`;
    const alDoilea = `Al doilea task ${Date.now()}`;

    await tracker.addTask(primul);
    // Salvează se reactivează abia după răspunsul POST
    await expect(tracker.taskRow(primul)).toBeVisible();
    await tracker.addTask(alDoilea);

    await expect(tracker.taskRow(alDoilea)).toBeVisible();
    await expect(tracker.rows).toHaveCount(7);
  });

  test('creează, finalizează și șterge propriul task', async ({
    tracker,
    verifica,
  }) => {
    const nume = `Ciclu complet ${Date.now()}`;
    await tracker.addTask(nume);
    await expect(tracker.taskRow(nume)).toBeVisible();

    await tracker.completeTask(nume);
    await verifica(nume, { finalizat: true });

    await tracker.deleteTask(nume);
    await expect(tracker.taskRow(nume)).toHaveCount(0);
    await expect(tracker.rows).toHaveCount(5);
  });
});
