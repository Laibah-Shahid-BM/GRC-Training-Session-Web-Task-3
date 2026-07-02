import { Component, inject } from '@angular/core';
import { AsyncPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  BehaviorSubject,
  Observable,
  Subject,
  catchError,
  map,
  of,
  startWith,
  switchMap,
} from 'rxjs';

import { Priority, Task, TaskInput } from '../models/task.model';
import { TaskService } from '../task.service';
import { TaskItem } from '../task-item/task-item';

interface TaskFormModel {
  title: string;
  description: string;
  priority: Priority;
  dueDate: string;
}

function emptyForm(): TaskFormModel {
  return { title: '', description: '', priority: 'Medium', dueDate: '' };
}

function toTaskInput(form: TaskFormModel, completed: boolean): TaskInput {
  return {
    title: form.title.trim(),
    description: form.description.trim() || null,
    completed,
    priority: form.priority,
    dueDate: form.dueDate || null,
  };
}

interface TaskListState {
  tasks: Task[];
  loading: boolean;
}

@Component({
  selector: 'app-task-list',
  imports: [FormsModule, DatePipe, AsyncPipe, TaskItem],
  templateUrl: './task-list.html',
  styleUrl: './task-list.scss',
})
export class TaskList {
  private readonly taskService = inject(TaskService);

  protected readonly priorities: Priority[] = ['Low', 'Medium', 'High'];

  private readonly refresh$ = new Subject<void>();
  protected readonly error$ = new BehaviorSubject<string | null>(null);

  protected readonly state$: Observable<TaskListState> = this.refresh$.pipe(
    startWith(undefined),
    switchMap(() => {
      this.error$.next(null);
      return this.taskService.getTasks().pipe(
        map((tasks): TaskListState => ({ tasks, loading: false })),
        catchError(() => {
          this.error$.next('Failed to load tasks. Please try again.');
          return of<TaskListState>({ tasks: [], loading: false });
        }),
        startWith<TaskListState>({ tasks: [], loading: true }),
      );
    }),
  );

  protected newTask = emptyForm();

  private readonly viewTaskId$ = new BehaviorSubject<number | null>(null);
  protected readonly viewError$ = new BehaviorSubject<string | null>(null);

  protected readonly viewedTask$: Observable<Task | null> = this.viewTaskId$.pipe(
    switchMap((id) => {
      if (id === null) {
        return of<Task | null>(null);
      }
      return this.taskService.getTask(id).pipe(
        catchError(() => {
          this.viewError$.next(`Failed to load task ${id}.`);
          return of<Task | null>(null);
        }),
      );
    }),
  );

  addTask(): void {
    if (!this.newTask.title.trim()) {
      return;
    }

    this.error$.next(null);

    this.taskService
      .createTask(toTaskInput(this.newTask, false))
      .pipe(
        catchError(() => {
          this.error$.next('Failed to create task. Please try again.');
          return of(null);
        }),
      )
      .subscribe((task) => {
        if (task) {
          this.newTask = emptyForm();
          this.refresh$.next();
        }
      });
  }

  deleteTask(task: Task): void {
    this.error$.next(null);

    this.taskService
      .deleteTask(task.id)
      .pipe(
        map(() => true),
        catchError(() => {
          this.error$.next('Failed to delete task. Please try again.');
          return of(false);
        }),
      )
      .subscribe((success) => {
        if (!success) {
          return;
        }
        this.refresh$.next();
        if (this.viewTaskId$.value === task.id) {
          this.closeView();
        }
      });
  }

  toggleTask(task: Task): void {
    this.error$.next(null);

    this.taskService
      .toggleTask(task)
      .pipe(
        catchError(() => {
          this.error$.next('Failed to update task. Please try again.');
          return of(null);
        }),
      )
      .subscribe((updated) => {
        if (updated) {
          this.applyUpdate(updated);
        }
      });
  }

  saveTask(event: { task: Task; input: TaskInput }): void {
    this.error$.next(null);

    this.taskService
      .updateTask(event.task.id, event.input)
      .pipe(
        catchError(() => {
          this.error$.next('Failed to update task. Please try again.');
          return of(null);
        }),
      )
      .subscribe((updated) => {
        if (updated) {
          this.applyUpdate(updated);
        }
      });
  }

  viewTask(task: Task): void {
    this.viewError$.next(null);
    this.viewTaskId$.next(task.id);
  }

  closeView(): void {
    this.viewTaskId$.next(null);
  }

  private applyUpdate(updated: Task): void {
    this.refresh$.next();
    if (this.viewTaskId$.value === updated.id) {
      this.viewTaskId$.next(updated.id);
    }
  }
}
