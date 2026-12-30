import { test, expect } from '@playwright/test';
import { TodoPage } from '../pages/todomvc/TodoPage';

// Datele inițiale vin din fișier, nu din clicuri
test.use({ storageState: 'tests/data/todomvc-stare.json' });

test.describe('TodoMVC – stare inițială din storageState', () => {
  let todo: TodoPage;
  const lapte = 'Cumpără lapte';
  const banca = 'Sună la bancă';

  test.beforeEach(async ({ page }) => {
    todo = new TodoPage(page);
    await todo.goto();
  });

  test('lista pornește cu cele două todo-uri din fișier', async () => {
    await expect(todo.items).toHaveCount(2);
    await expect(todo.todoItem(lapte)).toBeVisible();
    await expect(todo.todoItem(banca)).toBeVisible();
  });

  test('todo-ul marcat completed în fișier apare bifat', async () => {
    await expect(todo.todoItem(lapte)).toHaveClass(/completed/);
    await expect(todo.todoItem(banca)).not.toHaveClass(/completed/);
  });

  test('filtrul Active arată doar todo-ul deschis', async () => {
    await todo.filterBy('Active');

    await expect(todo.items).toHaveCount(1);
    await expect(todo.todoItem(banca)).toBeVisible();
    await expect(todo.counter).toContainText('1');
  });

  test('un todo nou se adaugă după cele din fișier', async () => {
    await todo.addTodo('Plătește facturile');

    await expect(todo.items).toHaveCount(3);
    await expect(todo.todoItem('Plătește facturile')).toBeVisible();
  });

  test('Clear completed lasă doar todo-ul deschis', async () => {
    await todo.clearCompleted();

    await expect(todo.todoItem(lapte)).toHaveCount(0);
    await expect(todo.items).toHaveCount(1);
  });
});
